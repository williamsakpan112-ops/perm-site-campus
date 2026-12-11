// The in-game smartphone: home, messages, timetable, portal, tasks, bank, map, CampusVault.
import { esc, naira, fmtClock, DAYS } from './util.js';
import { DEPTS, SLOT_STARTS, BUILDINGS, ROADS, ROAD_HALF, BOUNDS, OPEN_POIS, FEES } from './data.js';
import { dayOf, todOf, weekdayOf, semDayOf, semLabel, cgpaOf, levelOf } from './state.js';
import * as A from './academic.js';
import * as M from './missions.js';
import { POI_BY_ID } from './nav.js';

const $ = (id) => document.getElementById(id);
const TABS = [['home', 'Home'], ['msg', 'Messages'], ['time', 'Timetable'], ['portal', 'Portal'], ['tasks', 'Tasks'], ['bank', 'Bank'], ['map', 'Map'], ['cv', 'CampusVault']];

export function setupPhone(ui, getPlayerPos, siteUrl) {
  let tab = 'home', mapTimer = null;
  const root = $('phone'), body = $('phoneBody'), nav = $('phoneTabs');

  function open(t) {
    const g = ui.game; if (!g) return;
    if (g.s.phone <= 0) { g.toast('Your phone is dead. Charge it.', 'bad'); return; }
    ui.phoneOpen = true; root.hidden = false; show(t || tab);
  }
  function close() { root.hidden = true; ui.phoneOpen = false; clearInterval(mapTimer); }
  ui.openPhone = open; ui.closePhone = close; ui.togglePhone = () => (ui.phoneOpen ? close() : open());
  $('phoneClose').addEventListener('click', close);

  function show(t) {
    tab = t; clearInterval(mapTimer);
    nav.innerHTML = TABS.map(([k, l]) => '<button type="button" class="' + (k === t ? 'on' : '') + '" data-t="' + k + '">' + l + '</button>').join('');
    [...nav.children].forEach((b) => b.addEventListener('click', () => show(b.dataset.t)));
    body.innerHTML = '';
    const f = VIEWS[t]; if (f) f(ui.game, body);
    body.scrollTop = 0;
  }

  const row = (a, b) => '<div class="prow"><span>' + a + '</span><span>' + b + '</span></div>';
  const VIEWS = {
    home(g, b) {
      const s = g.s, d = DEPTS[s.dept];
      let h = '<h3>' + esc(s.name) + '</h3><p class="psub">' + esc(d.name) + ' \u00b7 ' + semLabel(s) + '</p>';
      h += row('Time', DAYS[weekdayOf(s)] + ' ' + fmtClock(todOf(s)));
      h += row('Battery', Math.round(s.phone) + '%');
      h += row('Cash', naira(s.cash)) + row('Bank', naira(s.bank)) + (s.loan ? row('Loan owed', naira(s.loan)) : '');
      h += row('CGPA', s.cgpa.units ? cgpaOf(s).toFixed(2) : 'No results yet');
      h += row('Registration', s.sem.registered ? (s.sem.fees ? 'Paid in full' : 'Provisional') : '<b class="bad">Not registered</b>');
      h += row('Hostel rent', s.hostel.rentPaid ? 'Paid' : naira(s.hostel.rent) + ' due');
      const today = A.sessionsToday(s).concat(A.examsToday(s).map((x) => ({ course: x.course, start: x.start, exam: true })));
      h += '<h4>Today</h4>' + (today.length ? today.sort((a, c) => a.start - c.start).map((x) => row(fmtClock(x.start), (x.exam ? 'EXAM ' : '') + esc(x.course.code))).join('') : '<p class="psub">No classes today.</p>');
      b.innerHTML = h;
    },
    msg(g, b) {
      const s = g.s;
      b.innerHTML = s.messages.length ? s.messages.map((m) => '<div class="msg' + (m.read ? '' : ' new') + '"><b>' + esc(m.from) + '</b><small>' + DAYS[((Math.floor(m.t / 1440)) % 7)] + ' ' + fmtClock(m.t % 1440) + '</small><p>' + esc(m.text) + '</p></div>').join('') : '<p class="psub">No messages yet.</p>';
      s.messages.forEach((m) => { m.read = true; }); ui.refresh();
    },
    time(g, b) {
      const s = g.s; let h = '<h3>Lecture timetable</h3>';
      for (let wd = 0; wd < 5; wd++) {
        const items = [];
        s.sem.courses.forEach((c) => c.sessions.forEach((se) => { if (se.wd === wd) items.push([SLOT_STARTS[se.slot], c]); }));
        items.sort((a, c) => a[0] - c[0]);
        h += '<h4>' + DAYS[wd] + '</h4>' + (items.length ? items.map(([t, c]) => row(fmtClock(t), esc(c.code) + ' <small>' + esc(c.lecturer.name) + '</small>')).join('') : '<p class="psub">Free</p>');
      }
      h += '<h3>Exam timetable</h3><p class="psub">Exam week is days 15 to 19 of the semester.</p>';
      h += s.sem.courses.slice().sort((a, c) => a.examAt.semDay * 10 + a.examAt.slot - (c.examAt.semDay * 10 + c.examAt.slot)).map((c) => row('Day ' + c.examAt.semDay + ' \u00b7 ' + fmtClock(A.EXAM_STARTS[c.examAt.slot]), esc(c.code))).join('');
      b.innerHTML = h;
    },
    portal(g, b) {
      const s = g.s; let h = '<h3>Student portal</h3>';
      h += row('Level', levelOf(s) + 'L') + row('Semester day', Math.min(21, semDayOf(s)) + ' of 21') + row('Fees', s.sem.fees ? 'Paid' : s.sem.registered ? 'Balance owing' : 'Unpaid') + row('Registered', s.sem.registered ? 'Yes' : '<b class="bad">No (pay at Admin Block)</b>');
      h += '<h4>Courses</h4>';
      s.sem.courses.forEach((c) => {
        const p = A.persona(c);
        h += '<div class="course"><b>' + esc(c.code) + '</b> ' + esc(c.title) + (c.resit ? ' <em>(resit)</em>' : '') + '<small>' + esc(c.lecturer.name) + ' \u00b7 ' + p.label + ' \u00b7 ' + c.credit + ' units</small>' +
          '<div class="kbar"><i style="width:' + Math.round(c.kn) + '%"></i></div>' +
          '<small>Knowledge ' + Math.round(c.kn) + '% \u00b7 Attended ' + c.att + '/4 \u00b7 Assignments ' + (c.ca.a1 ? '\u2713' : '\u2013') + (c.ca.a2 ? '\u2713' : '\u2013') + ' \u00b7 Practicals ' + c.ca.prac.length + '/3 \u00b7 Test ' + (c.ca.test == null ? '\u2013' : c.ca.test + '/15') + '</small></div>';
      });
      h += '<h4>Results</h4>';
      if (!s.history.length) h += '<p class="psub">No results yet.</p>';
      s.history.slice().reverse().forEach((r) => {
        h += '<div class="course"><b>' + r.level + 'L, semester ' + ((r.index % 2) + 1) + '</b><small>GPA ' + r.gpa.toFixed(2) + ' \u00b7 CGPA ' + r.cgpa.toFixed(2) + '</small>' +
          r.rows.map((x) => row(esc(x.code), x.grade + ' <small>(' + x.total + ')</small>')).join('') + '</div>';
      });
      b.innerHTML = h;
    },
    tasks(g, b) {
      const list = g.s.missions.slice().reverse();
      b.innerHTML = '<h3>Tasks</h3>' + (list.length ? list.map((m) => '<div class="course' + (m.done ? ' done' : m.failed ? ' fail' : '') + '"><b>' + (m.done ? 'Done' : m.failed ? 'Missed' : 'Active') + '</b> from ' + esc(m.from) + '<p>' + esc(M.describe(m)) + '</p><small>' + (m.reward ? 'Pays ' + naira(m.reward) + ' \u00b7 ' : '') + (m.done || m.failed ? '' : 'Due ' + DAYS[Math.floor(m.due / 1440) % 7] + ' ' + fmtClock(m.due % 1440)) + '</small></div>').join('') : '<p class="psub">No tasks yet. Talk to students or check messages.</p>');
    },
    bank(g, b) {
      const s = g.s;
      b.innerHTML = '<h3>Bank</h3>' + row('Cash on hand', naira(s.cash)) + row('Account balance', naira(s.bank)) + row('Loan owed', naira(s.loan)) +
        (s.pendingCash.length ? row('Allowance on the way', naira(s.pendingCash.reduce((a, c) => a + c.amt, 0))) : '') +
        '<p class="psub">Allowance is paid into your account every 14 days. It can be late. Withdraw cash at the Campus Bank or pay by transfer when you have no cash (small fee).</p>' +
        row('Earned so far', naira(s.stats.earned)) + row('Spent so far', naira(s.stats.spent));
    },
    map(g, b) {
      b.innerHTML = '<h3>Campus map</h3><canvas id="mapCv" width="580" height="440"></canvas><p class="psub">Orange dot: you. Squares: places. Blue: roads.</p>';
      const draw = () => {
        const cv = $('mapCv'); if (!cv) return;
        const c = cv.getContext('2d'); if (!c) return;
        const W = cv.width, H = cv.height;
        const X = (x) => (x - BOUNDS.x0) / (BOUNDS.x1 - BOUNDS.x0) * W, Z = (z) => (z - BOUNDS.z0) / (BOUNDS.z1 - BOUNDS.z0) * H;
        c.fillStyle = '#dfeadb'; c.fillRect(0, 0, W, H);
        c.strokeStyle = '#8aa6c1'; c.lineWidth = ROAD_HALF * 2 * W / (BOUNDS.x1 - BOUNDS.x0);
        ROADS.forEach((r) => { c.beginPath(); if (r.a === 'h') { c.moveTo(X(r.from), Z(r.c)); c.lineTo(X(r.to), Z(r.c)); } else { c.moveTo(X(r.c), Z(r.from)); c.lineTo(X(r.c), Z(r.to)); } c.stroke(); });
        c.font = '11px sans-serif'; c.textAlign = 'center';
        BUILDINGS.forEach((bd) => {
          c.fillStyle = bd.id === g.s.hostel.id ? '#F59E0B' : '#102A43';
          c.fillRect(X(bd.x - bd.w / 2), Z(bd.z - bd.d / 2), bd.w * W / 290, bd.d * H / 220);
          c.fillStyle = '#102A43'; c.fillText(bd.name.split(' (')[0].replace('Students Union Building', 'Union').replace('Lecture Theatres', 'Lecture Th.').replace('Engineering Workshop', 'Workshop').replace('Campus Bank and ATM', 'Bank').replace('Chapel and Fellowship Hall', 'Chapel').replace('Mama Put Food Court', 'Canteen').replace('Executive Lodge', 'VIP Lodge'), X(bd.x), Z(bd.z - bd.d / 2) - 3);
        });
        OPEN_POIS.forEach((p) => { c.fillStyle = '#2a6fb8'; c.beginPath(); c.arc(X(p.x), Z(p.z), 4, 0, 7); c.fill(); });
        const pp = getPlayerPos();
        if (pp) { c.fillStyle = '#F59E0B'; c.strokeStyle = '#102A43'; c.lineWidth = 2; c.beginPath(); c.arc(X(pp.x), Z(pp.z), 7, 0, 7); c.fill(); c.stroke(); }
      };
      draw(); mapTimer = setInterval(draw, 500);
    },
    cv(g, b) {
      const base = siteUrl ? siteUrl.replace(/\/$/, '') : '';
      const links = [['Lecture Notes', 'Lecture%20Notes'], ['Past Questions', 'Past%20Questions'], ['Practical Manuals', 'Practical%20Manuals'], ['Course Materials', 'Course%20Materials'], ['Study Guides', 'Study%20Guides']];
      b.innerHTML = '<h3>CampusVault</h3><p class="psub">Real study resources for your courses, on the CampusVault website. Opens in a new tab.</p>' +
        (base ? links.map(([l, q]) => '<a class="plink" target="_blank" rel="noopener" href="' + base + '/search/label/' + q + '">' + l + '</a>').join('') + '<a class="plink" target="_blank" rel="noopener" href="' + base + '/">Open the website</a>' : '<p class="psub">The website link is not set for this copy of the game.</p>');
    }
  };
  return { open, close };
}
