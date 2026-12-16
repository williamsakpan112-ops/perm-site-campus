// Core simulation: clock, needs, days, semesters, lectures, exams, money.
// Talks to the screen only through the `ui` object and the `hooks` object.
import { DIFFICULTIES, SEM_DAYS, FEES, SLOT_STARTS, DEPTS } from './data.js?v=11';
import { clamp, naira, fmtClock, DAYS, rint, mulberry32 } from './util.js?v=11';
import { dayOf, todOf, weekdayOf, semDayOf, semStartDay, levelOf, rngFor, cgpaOf, degreeClass, semLabel } from './state.js?v=11';
import * as A from './academic.js?v=11';
import * as M from './missions.js?v=11';
import * as E from './events.js?v=11';

export class Game {
  constructor(state, ui, hooks = {}) {
    this.s = state; this.ui = ui; this.hooks = hooks;
    this.rng = Math.random;
    this.D = DIFFICULTIES[state.difficulty];
    if (!state.sem.courses.length) this.startSemester(true);
    if (!state.power.outages.length && state.t < 24 * 60) this.planDay();
  }

  // ----- clock helpers -----
  get day() { return dayOf(this.s); }
  get tod() { return todOf(this.s); }
  get wd() { return weekdayOf(this.s); }
  get semDay() { return semDayOf(this.s); }
  clockText() { return DAYS[this.wd] + ' ' + fmtClock(this.tod); }
  isNight() { return this.tod >= 19 * 60 || this.tod < 6 * 60; }

  // ----- UI helpers -----
  toast(m, k) { this.ui.toast(m, k || 'info'); }
  refresh() { if (this.ui.refresh) this.ui.refresh(); }
  msg(from, text) {
    const s = this.s;
    s.messages.unshift({ from, text, t: s.t, read: false });
    if (s.messages.length > 60) s.messages.pop();
    this.toast('New message from ' + from);
    this.refresh();
  }

  // ----- stats and money -----
  mod(k, d) { this.s[k] = clamp(this.s[k] + d, 0, 100); }
  price(base) { return Math.max(10, Math.round(base * this.D.prices * this.s.prices.mult / 10) * 10); }
  total() { return this.s.cash + this.s.bank; }
  canPay(n) { return this.s.cash >= n || this.s.bank >= n + 20; }
  pay(n, label) {
    const s = this.s;
    if (n <= 0) return true;
    if (s.cash >= n) { s.cash -= n; }
    else if (s.bank >= n + 20) { s.bank -= n + 20; this.toast('Paid by transfer (fee ' + naira(20) + ')'); }
    else { this.toast('You cannot afford ' + naira(n) + '.', 'bad'); return false; }
    s.stats.spent += n; this.refresh();
    return true;
  }
  earn(n, why) { this.s.cash += n; this.s.stats.earned += n; this.toast('+' + naira(n) + (why ? ' ' + why : ''), 'good'); this.refresh(); }

  // ----- power and water -----
  powerOn(place) {
    const s = this.s;
    if (place === 'campus') return !s.power.campusOut;
    if (s.hostel.type === 'vip') return !s.power.genDown;
    if (!s.power.outages.some((o) => s.t >= o.s && s.t < o.e)) return true;
    return !!(s.power.genTonight && this.tod >= 18 * 60 && this.tod < 23.5 * 60);
  }
  waterAvailable() { return this.s.hostel.type === 'vip' ? true : this.s.waterOn; }

  // ----- time -----
  advance(min, mode = 'awake') {
    const steps = Math.ceil(min / 5);
    for (let i = 0; i < steps && !this.s.ended; i++) this.step(Math.min(5, min - i * 5), mode);
    this.refresh();
  }
  sleepRate() {
    const s = this.s;
    let r = 0.2 * (s.hostel.type === 'vip' ? 1.12 : 0.88);
    if (!this.powerOn('hostel')) r *= 0.9;
    if (s.sick) r *= 0.7;
    if (s.hostel.clean < 30) r *= 0.9;
    r *= 1 - (s.flags.sleepPenalty || 0);
    return r;
  }
  step(dt, mode) {
    const s = this.s, before = s.t, sl = mode === 'sleep';
    s.t += dt;
    s.hunger = clamp(s.hunger - dt * (sl ? 0.03 : 0.085), 0, 100);
    s.hygiene = clamp(s.hygiene - dt * (sl ? 0.01 : 0.03), 0, 100);
    if (sl) { s.energy = clamp(s.energy + dt * this.sleepRate(), 0, 100); s.stress = clamp(s.stress - dt * 0.04, 0, 100); }
    else s.energy = clamp(s.energy - dt * (mode === 'work' ? 0.09 : 0.06), 0, 100);
    if (s.hunger < 15) s.stress = clamp(s.stress + dt * 0.04, 0, 100);
    if (s.energy < 15) s.stress = clamp(s.stress + dt * 0.03, 0, 100);
    s.phone = clamp(s.phone - dt * (s.items.powerbank ? 0.02 : 0.05), 0, 100);
    // rain starts and stops
    const w = s.weather;
    if (w.type === 'rain') {
      if (before < w.s && s.t >= w.s) this.toast('It has started to rain.', 'warn');
      if (before < w.e && s.t >= w.e) { this.toast('The rain has stopped.'); if (w.e - w.s >= 90) s.flooded = true; }
    }
    if (Math.floor(before / 1440) < Math.floor(s.t / 1440)) this.newDay();
    if (Math.floor(before / 60) < Math.floor(s.t / 60)) this.onHour(Math.floor(s.t / 60) % 24);
    if (s.energy <= 0 && !this.fainting) this.faint();
  }
  rainingNow() { const w = this.s.weather; return w.type === 'rain' && this.s.t >= w.s && this.s.t < w.e; }

  faint() {
    this.fainting = true;
    const s = this.s;
    this.toast('You fainted from exhaustion and were taken to the Medical Centre.', 'bad');
    if (this.hooks.teleport) this.hooks.teleport('clinic');
    const fee = 1500;
    if (!this.pay(fee)) { s.stress = clamp(s.stress + 10, 0, 100); }
    s.energy = 25; s.hunger = Math.max(s.hunger, 30);
    this.advance(480, 'sleep');
    this.fainting = false;
    this.msg('Medical Centre', 'You were treated for exhaustion. Please rest and eat on time.');
  }

  // ----- days -----
  planDay() {
    const s = this.s, rng = rngFor(s, 1000 + dayOf(s));
    const start = (dayOf(s) - 1) * 1440;
    s.power.outages = []; s.power.genTonight = false; s.power.genDown = false;
    const count = Math.round((1 - this.D.power) * 5);
    for (let i = 0; i < count; i++) {
      const st = start + rint(6 * 60, 22 * 60, rng), len = rint(60, 200, rng);
      s.power.outages.push({ s: st, e: st + len });
    }
    s.power.campusOut = rng() < 0.08;
    s.waterOn = s.hostel.type === 'vip' ? true : rng() < this.D.water;
    s.prices.mult = 0.95 + rng() * 0.2; s.prices.day = dayOf(s);
    const r = rng();
    s.flooded = s.flooded && rng() < 0.4;
    if (r < 0.34) {
      const st = start + rint(13 * 60, 18 * 60, rng);
      s.weather = { type: 'rain', s: st, e: st + rint(60, 240, rng) };
    } else s.weather = { type: r < 0.65 ? 'cloud' : 'clear', s: -1, e: -1 };
  }
  newDay() {
    const s = this.s;
    this.planDay();
    s.items.meal = Math.min(s.items.meal, 1);
    s.sem.courses.forEach((c) => { c.kn = clamp(c.kn - 0.4, 0, 100); });
    if (s.loan > 0 && dayOf(s) > s.loanDue) { s.loan = Math.round(s.loan * 1.03); this.toast('Your loan is overdue and growing.', 'warn'); }
    // allowance every 14 days
    if ((dayOf(s) - 1) % 14 === 1) {
      const delayed = this.rng() < this.D.delay;
      if (delayed) { s.pendingCash.push({ day: dayOf(s) + rint(1, 4), amt: this.D.allowance }); this.msg('Mum', 'My dear, the money is delayed. I will send it in a few days, hold on.'); }
      else this.creditAllowance(this.D.allowance);
    }
    s.pendingCash = s.pendingCash.filter((p) => { if (p.day <= dayOf(s)) { this.creditAllowance(p.amt); return false; } return true; });
    // semester calendar
    const end = semStartDay(s) + SEM_DAYS;
    if (dayOf(s) >= end && !s.ended) { s.sem.index++; this.startSemester(); return; }
    const sd = semDayOf(s);
    if (sd === 3) this.msg('Course Reps', 'First assignments have been posted for all courses. Deadline is end of week 2.');
    if (sd === 12 && s.sem.registered && !s.sem.fees) this.msg('Bursary', 'Your school fees balance must be cleared before exams or you will be barred.');
    if (sd === 7 && !s.sem.registered) this.msg('Admin Office', 'Reminder: you have not registered your courses. You cannot get credit for lectures until you do.');
    if (sd === 8) { this.msg('Course Reps', 'Second assignments are out. Continuous assessment tests hold this week. Do not miss lectures.'); this.msg('Hostel Manager', 'Hostel rent is due by Wednesday. After that, rooms will be locked.'); }
    if (sd === 10 && !s.hostel.rentPaid) { s.hostel.locked = true; this.msg('Hostel Manager', 'Your room has been locked for unpaid rent. See the manager at your hostel.'); }
    if (sd === 15) this.msg('Exams Office', 'Examinations begin today. Check the timetable on the Portal.');
    if (sd === 20) this.msg('Admin Office', 'Results will be released this morning.');
    if (this.hooks.newDay) this.hooks.newDay();
    this.hooks.save && this.hooks.save();
  }
  creditAllowance(n) {
    this.s.bank += n;
    this.msg('Bank Alert', 'Credit alert: ' + naira(n) + ' received. Narration: allowance.');
  }
  startSemester(first) {
    const s = this.s;
    s.sem.courses = A.makeCourses(s);
    s.sem.fees = false; s.sem.paid = 0; s.sem.registered = false; s.sem.resultsOut = false;
    s.hostel.rentPaid = false; s.hostel.locked = false;
    s.flags.attended = {};
    if (!first) this.planDay();
    this.msg('Admin Office', 'New semester (' + semLabel(s) + '). Pay ' + naira(FEES) + ' school fees and register your courses at the Admin Block.');
    this.msg('Hostel Manager', 'Hostel rent of ' + naira(s.hostel.rent) + ' is due this semester.');
    if (!first) this.toast('A new semester has begun!', 'good');
    this.hooks.save && this.hooks.save();
  }
  onHour(h) {
    const s = this.s;
    if (h === 6 && semDayOf(s) === 20 && !s.sem.resultsOut) this.results();
    if (h === 7) M.morning(this);
    if ([7, 9, 11, 13].includes(h) && s.phone > 0 && this.wd < 5) {
      const next = A.sessionsToday(s).find((x) => x.start >= this.tod + 30 && x.start <= this.tod + 150);
      if (next) this.toast('Reminder: ' + next.course.code + ' at ' + fmtClock(next.start) + '.');
    }
    M.hourly(this);
  }
  results() {
    const s = this.s;
    const sum = A.releaseResults(s);
    this.msg('Admin Office', 'Results are out! GPA ' + sum.gpa.toFixed(2) + ', CGPA ' + sum.cgpa.toFixed(2) + '. Open the Portal on your phone.');
    const cg = cgpaOf(s);
    if (s.sem.index >= 7 && s.carry.length === 0) s.ended = { type: 'graduated', cls: degreeClass(cg), cgpa: cg };
    else if (s.sem.index >= 9 || (cg < 1 && s.history.length >= 3)) s.ended = { type: 'withdrawn', cgpa: cg };
    else if (cg < 1.5) this.msg('Dean', 'Your CGPA is low. Please see your course adviser. You are on academic probation.');
    if (s.ended && !s.flags.sandbox && this.ui.ending) this.ui.ending(s.ended);
  }

  // ----- sleeping -----
  sleep(hours, label) {
    const s = this.s;
    if (this.ui.fade) this.ui.fade();
    let min;
    if (hours === 'morning') { const wake = 6 * 60 + 30; min = (wake - this.tod + 1440) % 1440; if (min < 120) min = 120; }
    else min = hours * 60;
    this.advance(min, 'sleep');
    s.flags.sleepPenalty = 0;
    if (this.hooks.snap) this.hooks.snap();
    this.toast(label || 'You slept for ' + Math.round(min / 60) + ' hours.');
    this.hooks.save && this.hooks.save();
  }

  // ----- lectures, exams, practicals, study -----
  attendKey(c, slot) { return c.id + ':' + this.day + ':' + slot; }
  attendLecture(entry) {
    const s = this.s, c = entry.course, p = A.persona(c), r = this.rng;
    const key = this.attendKey(c, entry.slot);
    s.flags.attended = s.flags.attended || {};
    if (s.flags.attended[key]) { this.toast('You already attended this class.'); return; }
    if (!s.sem.registered) { this.toast('You are not registered. The lecturer sends you out.', 'bad'); return; }
    s.flags.attended[key] = true;
    if (this.ui.fade) this.ui.fade();
    let note = '';
    if (r() < p.cancel * (this.rng() < 0.2 ? 1.5 : 1)) {
      this.advance(20);
      this.msg('Course Rep', c.code + ' lecture was cancelled. ' + c.lecturer.name + ' is out of town.');
      this.toast('Class cancelled! You wasted the trip.', 'warn'); return;
    }
    if (r() < p.late) { this.advance(45); note = c.lecturer.name + ' came late (45 min wait). '; }
    c.held++; c.att++;
    const sd = this.semDay;
    if (sd >= 3 && sd <= 13 && r() < p.surprise) {
      const pts = Math.round(Math.min(2, A.condition(s) * c.kn / 40) * 10) / 10;
      c.ca.pop = Math.min(2, c.ca.pop + pts); note += 'Surprise quiz! +' + pts + ' CA. ';
    }
    let msg = '';
    if (sd >= 8 && sd <= 12 && c.ca.test == null) {
      c.ca.test = A.scoreTest(s, c, r); msg = 'CA test taken: ' + c.ca.test + '/15. ';
    }
    const mult = p.gain * (0.55 + A.condition(s)) * (s.power.campusOut ? 0.75 : 1);
    this.advance(entry.late ? 60 : 90, 'work');
    this.mod('energy', -6); this.mod('stress', 2 + (p.id === 'strict' || p.id === 'demanding' ? 2 : 0));
    const g = A.gainKnowledge(c, 5.5, mult);
    s.stats.lectures++;
    this.toast(note + msg + c.code + ': knowledge +' + g.toFixed(1) + (s.power.campusOut ? ' (projector down)' : ''), 'good');
    M.notify(this, 'lecture', { code: c.code });
  }
  writeExam(entry) {
    const s = this.s, c = entry.course;
    if (!s.sem.registered) { this.toast('You are not registered. You are barred from this exam.', 'bad'); return; }
    if (!s.sem.fees) { this.toast('Your school fees balance is unpaid. You are barred from the exam. Pay at the Admin Block.', 'bad'); return; }
    if (this.ui.fade) this.ui.fade();
    this.advance(120, 'work');
    c.examScore = A.scoreExam(s, c, this.rng);
    this.mod('energy', -12); this.mod('stress', 10);
    this.toast(c.code + ' paper written. Results come out at the end of the exam week.', 'good');
  }
  doPractical(c) {
    const s = this.s;
    const dept = DEPTS[s.dept];
    const key = 'prac:' + c.id + ':' + this.day;
    if (s.cool[key]) { this.toast('You already did a practical for this course today.'); return; }
    if (c.ca.prac.length >= 3) { this.toast('You have completed all practicals for this course.'); return; }
    this.ui.steps({
      title: dept.practical.title, course: c.code, steps: dept.practical.steps,
      onDone: (score) => {
        s.cool[key] = true; c.ca.prac.push(Math.round(score * 100) / 100);
        if (this.ui.fade) this.ui.fade();
        this.advance(120, 'work'); this.mod('energy', -10); this.mod('stress', 3);
        const g = A.gainKnowledge(c, 4, 0.6 + score);
        s.stats.practicals++;
        this.toast('Practical score ' + Math.round(score * 100) + '%. Knowledge +' + g.toFixed(1), score > 0.6 ? 'good' : 'warn');
        M.notify(this, 'practical');
      }
    });
  }
  studyLight(where) {
    if (where === 'library') return this.hasLibraryOpen() ? 'ok' : 'closed';
    if (this.powerOn('hostel')) return 'ok';
    if (this.s.items.lamp) return 'ok';
    return this.s.phone > 12 ? 'torch' : 'dark';
  }
  hasLibraryOpen() { return this.tod >= 8 * 60 && this.tod < 22 * 60; }
  study(c, where) {
    const s = this.s, light = this.studyLight(where);
    if (light === 'closed') { this.toast('The library is closed.', 'warn'); return false; }
    if (light === 'dark') { this.toast('It is too dark to read and your phone is almost dead.', 'bad'); return false; }
    if (s.energy < 12) { this.toast('You are too tired to read.', 'warn'); return false; }
    if (this.ui.fade) this.ui.fade();
    let mult = 0.6 + A.condition(s);
    if (where === 'library') mult *= 1.1;
    if (where === 'group') mult *= 1.3;
    if (light === 'torch') { mult *= 0.6; this.mod('phone', -12); }
    if (s.flags.noise) { mult *= 0.7; }
    this.advance(90, 'work');
    this.mod('energy', -6);
    this.mod('stress', where === 'library' ? 0 : 2);
    const g = A.gainKnowledge(c, 6, mult);
    s.stats.studyMin += 90;
    this.toast(c.code + ': knowledge +' + g.toFixed(1) + (light === 'torch' ? ' (phone torch, slower)' : ''), 'good');
    M.notify(this, 'study', { code: c.code, where });
    return true;
  }
  doAssignment(c, n) {
    const s = this.s, sd = this.semDay;
    if (n === 1 ? sd < 3 : sd < 8) { this.toast('That assignment has not been given yet.'); return false; }
    if (sd > 14) { this.toast('The deadline has passed.', 'warn'); return false; }
    if (this.studyLight('room') === 'dark') { this.toast('Too dark to work.', 'bad'); return false; }
    if (s.energy < 15) { this.toast('You are too tired to do an assignment.', 'warn'); return false; }
    if (this.ui.fade) this.ui.fade();
    this.advance(120, 'work'); this.mod('energy', -12); this.mod('stress', 4);
    if (n === 1) c.ca.a1 = true; else c.ca.a2 = true;
    const g = A.gainKnowledge(c, 3, 1);
    this.toast(c.code + ' assignment ' + n + ' submitted. Knowledge +' + g.toFixed(1), 'good');
    M.notify(this, 'assignment');
    return true;
  }

  // ----- hostel life / events -----
  event(trigger) { return E.trigger(this, trigger); }
}
