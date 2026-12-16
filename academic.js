// Academic system: courses, timetable, tests, exams, grades. Pure logic.
import { DEPTS, GST, LEVEL_WORD, PERSONAS, LECTURER_NAMES, SLOT_STARTS } from './data.js?v=11';
import { clamp, pick, rint, shuffle, mulberry32 } from './util.js?v=11';
import { dayOf, todOf, weekdayOf, semDayOf, levelOf, rngFor, gradeOf, cgpaOf } from './state.js?v=11';

export const EXAM_STARTS = [8 * 60, 11 * 60, 14 * 60];
export const CLASS_MIN = 90;

export function newCourse(code, title, credit, rng, resit = false) {
  return {
    id: code.replace(/\s+/g, ''), code, title, credit, resit,
    lecturer: { name: pick(LECTURER_NAMES, rng), persona: pick(PERSONAS, rng).id },
    sessions: [], examAt: null, hard: 0.88 + rng() * 0.12,
    kn: 8 + rint(0, 8, rng), att: 0, held: 0,
    ca: { test: null, a1: false, a2: false, pop: 0, prac: [] },
    examScore: null, absent: false, grade: null, total: null
  };
}

export function makeCourses(s) {
  const rng = rngFor(s, 100 + s.sem.index);
  const dept = DEPTS[s.dept];
  const lvl = levelOf(s);
  const ld = lvl / 100, sd = (s.sem.index % 2) + 1;
  const courses = [];
  if (s.sem.index < 8) {
    courses.push(newCourse('GST ' + ld + sd + '1', GST[(s.sem.index) % GST.length], 2, rng));
    for (let i = 0; i < 4; i++) {
      const topic = dept.topics[(s.sem.index % 2) * 4 + i];
      courses.push(newCourse(dept.prefix + ' ' + ld + sd + (i + 1), LEVEL_WORD[lvl] + ' ' + topic, 2 + (i % 2), rng));
    }
  }
  s.carry.slice(0, 3).forEach((c) => {
    const r = newCourse(c.code, c.title, c.credit, rng, true);
    r.kn = 14 + rint(0, 8, rng);
    courses.push(r);
  });
  // timetable: two sessions per course on different weekdays, unique day/slot pairs
  const used = new Set();
  courses.forEach((c) => {
    const days = shuffle([0, 1, 2, 3, 4], rng).slice(0, 2);
    days.forEach((wd) => {
      let slot = rint(0, 3, rng), tries = 0;
      while (used.has(wd + ':' + slot) && tries < 8) { slot = (slot + 1) % 4; tries++; }
      used.add(wd + ':' + slot);
      c.sessions.push({ wd, slot });
    });
  });
  // exam timetable: unique (day, slot) among 5 weekdays x 3 slots
  const ex = shuffle(Array.from({ length: 15 }, (_, i) => i), rng);
  courses.forEach((c, i) => { const v = ex[i % 15]; c.examAt = { semDay: 15 + Math.floor(v / 3), slot: v % 3 }; });
  return courses;
}

// how well prepared you are right now, 0..1
export function condition(s) {
  return clamp(0.35 * (s.energy / 100) + 0.25 * Math.min(1, s.hunger / 70) + 0.25 * (1 - s.stress / 100) + 0.15 * (s.sick ? 0 : 1), 0, 1);
}
export const persona = (c) => PERSONAS.find((p) => p.id === c.lecturer.persona) || PERSONAS[0];

export function gainKnowledge(c, base, mult = 1) {
  const g = base * mult * (1 - c.kn / 150);
  c.kn = clamp(c.kn + g, 0, 100);
  return g;
}

export function sessionsNow(s) {
  const tod = todOf(s), wd = weekdayOf(s), out = [];
  if (wd > 4) return out;
  const sd = semDayOf(s);
  if (sd > 14) return out;
  s.sem.courses.forEach((c) => c.sessions.forEach((se) => {
    const st = SLOT_STARTS[se.slot];
    if (se.wd === wd && tod >= st - 30 && tod <= st + 30) out.push({ course: c, start: st, slot: se.slot });
  }));
  return out;
}
export function sessionsToday(s) {
  const wd = weekdayOf(s), out = [];
  if (wd > 4 || semDayOf(s) > 14) return out;
  s.sem.courses.forEach((c) => c.sessions.forEach((se) => { if (se.wd === wd) out.push({ course: c, start: SLOT_STARTS[se.slot], slot: se.slot }); }));
  return out.sort((a, b) => a.start - b.start);
}
export function examsToday(s) {
  const sd = semDayOf(s), out = [];
  s.sem.courses.forEach((c) => { if (c.examAt && c.examAt.semDay === sd) out.push({ course: c, start: EXAM_STARTS[c.examAt.slot] }); });
  return out.sort((a, b) => a.start - b.start);
}
export function examNow(s) {
  const tod = todOf(s);
  return examsToday(s).filter((e) => tod >= e.start - 30 && tod <= e.start + 20 && e.course.examScore == null && !e.course.absent);
}

export function scoreTest(s, c, rng = Math.random) {
  const f = clamp((c.kn / 100) * 0.8 + condition(s) * 0.25 + (rng() - 0.5) * 0.16, 0, 1) * c.hard;
  return Math.round(15 * clamp(f, 0, 1) * 10) / 10;
}
export function scoreExam(s, c, rng = Math.random) {
  const f = clamp((c.kn / 100) * 0.85 + condition(s) * 0.2 + (rng() - 0.5) * 0.14, 0, 1) * c.hard;
  return Math.round(70 * clamp(f, 0, 1) * 10) / 10;
}
export function caTotal(c) {
  const att = Math.min(1, c.att / 4);
  const prac = c.ca.prac.length ? c.ca.prac.reduce((a, b) => a + b, 0) / c.ca.prac.length : att;
  const part = 5 * (0.5 * att + 0.5 * prac);
  const t = (c.ca.test || 0) + (c.ca.a1 ? 5 : 0) + (c.ca.a2 ? 5 : 0) + part + Math.min(2, c.ca.pop);
  return Math.min(30, Math.round(t * 10) / 10);
}

// Grades the semester. Returns a summary and updates cgpa/history/carry.
export function releaseResults(s) {
  let units = 0, pts = 0;
  const rows = s.sem.courses.map((c) => {
    const ca = caTotal(c);
    const exam = c.examScore == null ? 0 : c.examScore;
    c.total = Math.round((ca + exam) * 10) / 10;
    const gr = gradeOf(c.total);
    c.grade = gr.g;
    units += c.credit; pts += c.credit * gr.p;
    return { code: c.code, title: c.title, credit: c.credit, ca, exam, total: c.total, grade: gr.g, resit: c.resit };
  });
  s.cgpa.units += units; s.cgpa.points += pts;
  const gpa = units ? pts / units : 0;
  const failed = s.sem.courses.filter((c) => c.grade === 'F');
  s.carry = s.carry.filter((c) => !s.sem.courses.some((x) => x.code === c.code && x.grade !== 'F'));
  failed.forEach((c) => { if (!s.carry.some((x) => x.code === c.code)) s.carry.push({ code: c.code, title: c.title, credit: c.credit }); });
  const sum = { index: s.sem.index, level: levelOf(s), gpa, cgpa: cgpaOf(s), rows, failed: failed.map((c) => c.code) };
  s.history.push(sum);
  s.sem.last = sum;
  s.sem.resultsOut = true;
  return sum;
}
