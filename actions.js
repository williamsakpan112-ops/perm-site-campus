// What happens when the player uses a place or talks to someone.
import { DEPTS, MENU, SHOP, FARES, FEES, DIALOGUE, SLOT_STARTS, PERSONAS } from './data.js?v=10';
import { naira, fmtClock, pick, rint, DAYS } from './util.js?v=10';
import { POIS, POI_BY_ID, buildNav } from './nav.js?v=10';
import { semDayOf, dayOf, cgpaOf, rngFor } from './state.js?v=10';
import * as A from './academic.js?v=10';
import * as M from './missions.js?v=10';
import { hostelDoor, courseMenu } from './hostel.js?v=10';

const NAV = buildNav();
const OPEN = {
  library: [8, 22], admin: [8, 16, true], bank: [8, 16, true], canteen: [7, 21], shop: [8, 20], cyber: [8, 21],
  science: [8, 17, true], workshop: [8, 17, true], lt: [7, 18], chapel: [5, 22], sug: [9, 19]
};
function isOpen(g, kind) {
  const o = OPEN[kind];
  if (!o) return true;
  const h = g.tod / 60;
  if (o[2] && g.wd > 4) return false;
  return h >= o[0] && h < o[1];
}
const hoursText = (kind) => { const o = OPEN[kind]; return fmtClock(o[0] * 60) + ' to ' + fmtClock(o[1] * 60) + (o[2] ? ' (weekdays)' : ''); };
const fade = (g) => g.ui.fade && g.ui.fade();

export function canEnter(g, poi) { return !(OPEN[poi.kind] && !isOpen(g, poi.kind)); }
export function openPoi(g, poi) {
  M.notify(g, 'arrive', { poi: poi.id });
  if (OPEN[poi.kind] && !isOpen(g, poi.kind)) {
    g.ui.menu({ title: poi.name, text: 'Closed right now. Open ' + hoursText(poi.kind) + '.', options: [] });
    return;
  }
  const f = HANDLERS[poi.kind];
  if (f) f(g, poi);
}

// ---------- places ----------
const HANDLERS = {
  hostel: (g, p) => hostelDoor(g, p),
  vip: (g, p) => hostelDoor(g, p),

  borehole(g) {
    const s = g.s;
    if (s.carryWater > 0) { g.toast('You are already carrying water. Take it to your hostel.'); return; }
    if (s.hostel.type === 'vip') { g.toast('Your lodge has constant water. This queue is not for you.'); return; }
    const h = Math.floor(g.tod / 60), busy = [6, 7, 17, 18, 19].includes(h) ? 1.6 : 1;
    const queue = Math.max(10, Math.round(rint(15, 45) * busy * (g.D.water < 0.5 ? 1.3 : 1) / 5) * 5);
    g.ui.menu({
      title: 'Borehole queue', text: 'A long queue of buckets. Expect about ' + queue + ' minutes. Carrying water will slow you down.',
      options: [
        { label: 'Queue for 2 buckets (' + queue + ' min)', run: () => { fade(g); g.advance(queue, 'work'); g.mod('energy', -10); s.carryWater = 2; g.toast('You have 2 buckets. Walk carefully to your hostel.', 'good'); } },
        { label: 'Queue for 1 bucket (' + Math.round(queue * 0.6) + ' min)', run: () => { fade(g); g.advance(Math.round(queue * 0.6), 'work'); g.mod('energy', -5); s.carryWater = 1; g.toast('You have 1 bucket.', 'good'); } },
        { label: 'Pay a boy ' + naira(300) + ' to queue for you', run: () => { if (g.pay(300)) { fade(g); g.advance(15); s.carryWater = 2; g.toast('He brings 2 buckets.', 'good'); } } }
      ]
    });
  },

  canteen(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Mama Fresh Kitchen', text: 'Hunger ' + Math.round(s.hunger) + '%. Prices change daily.',
      options: [
        ...MENU.map((m) => ({
          label: m.label, note: naira(g.price(m.price)), run: () => {
            const price = g.price(m.price);
            if (!g.pay(price)) return;
            fade(g); g.advance(25); g.mod('hunger', m.hunger); g.mod('energy', m.energy); g.mod('stress', m.stress);
            g.toast('Tasty. Hunger +' + m.hunger, 'good'); M.notify(g, 'meal', { price });
          }
        })),
        {
          label: 'Work a serving shift (2 hours)', note: '+' + naira(1800), run: () => {
            if (s.energy < 20) { g.toast('You are too tired to work.'); return; }
            fade(g); g.advance(120, 'work'); g.mod('energy', -16); g.earn(1800, 'for the shift'); s.stats.hustles++;
          }
        }
      ]
    });
  },

  shop(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Provision Store', text: 'Buy supplies for your room.',
      options: SHOP.map((it) => ({
        label: it.label, note: naira(g.price(it.price)) + ' · ' + it.note,
        disabled: it.once && s.items[it.id], run: () => {
          const price = g.price(it.price);
          if (!g.pay(price)) return;
          if (it.id === 'food') s.items.food += 5;
          else if (it.id === 'sachet') s.hostel.tank += 1;
          else s.items[it.id] = true;
          g.toast('Bought: ' + it.label, 'good');
        }
      }))
    });
  },

  library(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Library', text: 'Quiet, powered by the generator. Open ' + hoursText('library') + '.',
      options: [
        { label: 'Study (90 min)', run: () => courseMenu(g, 'Study in the library', null, (c) => g.study(c, 'library')) },
        {
          label: 'Read past questions (60 min)', note: 'Knowledge boost for one course', run: () => courseMenu(g, 'Past questions for which course?', null, (c) => {
            if (s.energy < 12) { g.toast('Too tired.'); return; }
            fade(g); g.advance(60, 'work'); g.mod('energy', -4);
            const gk = A.gainKnowledge(c, 5, 1 + A.condition(s) * 0.5); s.stats.studyMin += 60;
            g.toast(c.code + ': past questions +' + gk.toFixed(1), 'good'); M.notify(g, 'study', { code: c.code, where: 'library' });
          })
        },
        {
          label: 'Tutor a junior student (1 hour)', note: '+' + naira(1500), run: () => {
            const key = 'tutor:' + dayOf(s);
            if (s.cool[key]) { g.toast('You already tutored today.'); return; }
            if (!s.sem.courses.some((c) => c.kn >= 35)) { g.toast('You need stronger knowledge in a course first.', 'warn'); return; }
            if (s.energy < 15) { g.toast('Too tired.'); return; }
            s.cool[key] = true; fade(g); g.advance(60, 'work'); g.mod('energy', -8); g.earn(1500, 'tutoring'); s.stats.hustles++; M.notify(g, 'tutor');
          }
        },
        {
          label: 'Do an assignment for a coursemate (2 hours)', note: '+' + naira(3000), run: () => {
            const key = 'asg:' + Math.floor(dayOf(s) / 2);
            if (s.cool[key]) { g.toast('You have done one recently. Take a break.'); return; }
            if (s.energy < 20) { g.toast('Too tired.'); return; }
            s.cool[key] = true; fade(g); g.advance(120, 'work'); g.mod('energy', -14); g.mod('stress', 5); g.earn(3000, 'for the assignment'); s.stats.hustles++; M.notify(g, 'hustle_assignment');
          }
        }
      ]
    });
  },

  admin(g) {
    const s = g.s;
    const fee = FEES + 2000 * s.carry.length;
    const half = Math.round(fee / 2);
    const balance = fee - s.sem.paid;
    const register = (amount, full) => {
      if (!g.canPay(amount)) { g.toast('You cannot afford that. Get some money first.', 'bad'); return; }
      const q = rint(30, 120);
      g.ui.menu({
        title: 'The queue', text: 'The line at the bursary is long. About ' + q + ' minutes.', options: [
          { label: 'Join the queue', run: () => {
            if (!g.pay(amount)) return;
            fade(g); g.advance(q); s.sem.paid += amount; s.sem.registered = true; s.sem.fees = s.sem.paid >= fee; g.mod('stress', 6);
            g.toast(s.sem.fees ? 'Fees paid and courses registered.' : 'Provisional registration done. Clear the balance before exams.', 'good');
          } }
        ]
      });
    };
    const opts = [];
    if (!s.sem.registered) {
      opts.push({ label: 'Pay full fees and register (' + naira(fee) + ')', run: () => register(fee, true) });
      opts.push({ label: 'Pay half and register provisionally (' + naira(half) + ')', note: 'Balance must be cleared before exams', run: () => register(half, false) });
    } else if (!s.sem.fees) {
      opts.push({ label: 'Pay the balance (' + naira(balance) + ')', run: () => register(balance, true) });
    } else opts.push({ label: 'Fees paid and registered', disabled: true, run: () => {} });
    opts.push({ label: 'Check the results board', run: () => g.ui.openPhone && g.ui.openPhone('portal') });
    g.ui.menu({
      title: 'Admin Block',
      text: s.sem.registered ? (s.sem.fees ? 'You are registered and fully paid for this semester.' : 'Provisionally registered. Balance ' + naira(balance) + '.') : 'Long queues, as always. School fees: ' + naira(fee) + '.',
      options: opts
    });
  },

  lt(g) {
    const s = g.s, opts = [];
    const now = A.sessionsNow(s), ex = A.examNow(s);
    ex.forEach((e) => opts.push({ label: 'Write exam: ' + e.course.code, note: 'Starts ' + fmtClock(e.start) + ', 2 hours', run: () => g.writeExam(e) }));
    now.forEach((e) => {
      const late = g.tod > e.start + 15;
      opts.push({ label: 'Attend lecture: ' + e.course.code, note: e.course.lecturer.name + ' · ' + fmtClock(e.start) + (late ? ' (you are late)' : ''), run: () => g.attendLecture({ ...e, late }) });
    });
    if (DEPTS[s.dept].venue === 'lt') opts.push({ label: 'Tutorial / seminar practical (' + DEPTS[s.dept].practical.title + ')', run: () => practicalMenu(g) });
    if (s.items.handout > 0 && s.missions.some((m) => !m.done && !m.failed && m.type === 'notes')) {
      opts.push({ label: 'Hand the notes to your coursemate', run: () => { M.notify(g, 'arrive', { poi: 'lt' }); } });
    }
    opts.push({ label: 'Look at the timetable board', run: () => timetableToast(g) });
    g.ui.menu({ title: 'Lecture Theatres', text: (opts.length > 1 ? 'Classes available now are listed. ' : 'No class or exam right now. ') + 'Today is ' + DAYS[g.wd] + '.', options: opts });
  },

  science: (g) => labVenue(g, 'science', 'Science Complex'),
  workshop: (g) => labVenue(g, 'workshop', 'Engineering Workshop'),

  cyber(g) {
    const s = g.s, dept = DEPTS[s.dept];
    const opts = [];
    if (dept.venue === 'cyber') opts.push({ label: 'Practical: ' + dept.practical.title, run: () => practicalMenu(g) });
    opts.push({
      label: 'Print and photocopy notes', note: naira(g.price(300)), run: () => { if (g.pay(g.price(300))) { s.items.handout++; g.toast('You have a set of printed notes.', 'good'); M.notify(g, 'print'); } }
    });
    opts.push({
      label: 'Charge your phone (1 hour)', note: naira(100), run: () => { if (g.pay(100)) { g.advance(60); g.mod('phone', 45); g.toast('Phone charged to ' + Math.round(s.phone) + '%.', 'good'); M.notify(g, 'charge'); } }
    });
    opts.push({
      label: 'Typing and printing shift (2 hours)', note: '+' + naira(1500), run: () => { if (s.energy < 20) { g.toast('Too tired.'); return; } fade(g); g.advance(120, 'work'); g.mod('energy', -12); g.earn(1500, 'for the shift'); s.stats.hustles++; }
    });
    opts.push({
      label: 'Gig: ' + dept.hustle.name, note: '+' + naira(dept.hustle.pay) + ' · ' + Math.round(dept.hustle.mins / 60 * 10) / 10 + ' h', run: () => {
        const key = 'gig:' + Math.floor(dayOf(s) / 2);
        if (s.cool[key]) { g.toast('No new gigs right now. Check again in a day or two.'); return; }
        if (s.energy < 25) { g.toast('Too tired.'); return; }
        s.cool[key] = true; fade(g); g.advance(dept.hustle.mins, 'work'); g.mod('energy', -16); g.earn(dept.hustle.pay, 'for the gig'); s.stats.hustles++;
      }
    });
    g.ui.menu({ title: 'Cyber and Print', text: 'Internet, printing and a generator that never sleeps.', options: opts });
  },

  bank(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Campus Bank and ATM', text: 'Cash ' + naira(s.cash) + ' · Account ' + naira(s.bank) + (s.loan ? ' · Loan owed ' + naira(s.loan) : ''),
      options: [
        {
          label: 'Withdraw cash', run: () => g.ui.menu({
            title: 'Withdraw', text: 'Account ' + naira(s.bank), options: [2000, 5000, 10000, 20000].map((n) => ({
              label: naira(n), disabled: s.bank < n, run: () => { s.bank -= n; s.cash += n; g.refresh(); g.toast('Withdrew ' + naira(n)); }
            })).concat([{ label: 'Everything', disabled: s.bank < 100, run: () => { s.cash += s.bank; s.bank = 0; g.refresh(); } }])
          })
        },
        { label: 'Deposit all cash', disabled: s.cash < 100, run: () => { s.bank += s.cash; s.cash = 0; g.refresh(); g.toast('Cash deposited.'); } },
        {
          label: 'Take a student loan (' + naira(10000) + ', repay ' + naira(12000) + ')', disabled: s.loan > 0, note: 'Due in 21 days. Late repayment adds interest.', run: () => {
            s.bank += 10000; s.loan = 12000; s.loanDue = dayOf(s) + 21; g.refresh(); g.toast('Loan approved. Repay on time.', 'warn');
          }
        },
        {
          label: 'Repay loan', disabled: s.loan <= 0, note: s.loan ? naira(s.loan) : '', run: () => {
            if (!g.canPay(s.loan)) { g.toast('You do not have enough to repay.', 'bad'); return; }
            const owed = s.loan; if (g.pay(owed)) { s.loan = 0; g.toast('Loan fully repaid.', 'good'); }
          }
        }
      ]
    });
  },

  clinic(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Medical Centre', text: s.sick ? 'You are unwell.' : 'Open day and night.',
      options: [
        { label: 'See a doctor (' + naira(1500) + ')', disabled: !s.sick, run: () => { if (g.pay(1500)) { fade(g); g.advance(90); s.sick = false; g.toast('You are on medication and feeling better.', 'good'); } } },
        { label: 'Rest on a bed (2 hours, ' + naira(500) + ')', run: () => { if (g.pay(500)) { fade(g); g.advance(120, 'sleep'); g.toast('You feel rested.'); } } }
      ]
    });
  },

  chapel(g) {
    g.ui.menu({
      title: 'Chapel and Fellowship Hall', text: 'A calm place to reset.',
      options: [{ label: 'Pray or join fellowship (1 hour)', run: () => { fade(g); g.advance(60); g.mod('stress', -16); g.toast('You feel at peace.', 'good'); } }]
    });
  },

  sug(g) {
    const s = g.s, hr = g.tod / 60;
    g.ui.menu({
      title: 'Students Union Building', text: 'Notice board and study groups.',
      options: [
        {
          label: 'Join the study group (90 min)', note: 'Available 4 PM to 7 PM', disabled: !(hr >= 16 && hr < 19), run: () => courseMenu(g, 'Group study', null, (c) => g.study(c, 'group'))
        },
        {
          label: 'Read the notice board', run: () => g.ui.menu({
            title: 'Notice Board', text: 'Inter-faculty football holds on Saturdays. Study groups meet daily from 4 PM. Hostel cleaning is every Saturday morning. The shuttle runs from 6:30 AM to 6:30 PM.', options: []
          })
        }
      ]
    });
  },

  pitch(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Football Pitch', text: g.wd === 5 ? 'Saturday: inter-faculty match day.' : 'Some students are kicking a ball.',
      options: [
        { label: 'Play a real match (2 min, win coins)', run: () => g.extras.startMatch() },
        { label: 'Play football (1 hour)', run: () => { if (s.energy < 30) { g.toast('Too tired to play.'); return; } fade(g); g.advance(60, 'work'); g.mod('energy', -20); g.mod('stress', -20); g.mod('hygiene', -12); g.mod('hunger', -8); g.toast('Great game!', 'good'); } },
        { label: 'Watch the game (45 min)', run: () => { fade(g); g.advance(45); g.mod('stress', -9); } }
      ]
    });
  },

  gate(g) {
    const s = g.s;
    g.ui.menu({
      title: 'Main Gate', text: pick(DIALOGUE.security),
      options: [
        {
          label: 'Go to the town market (' + naira(300) + ' transport, 90 min)', note: 'Raw food is cheaper there', run: () => {
            if (!g.pay(300)) return;
            fade(g); g.advance(90);
            g.ui.menu({
              title: 'Town market', text: 'Prices are lower here.', options: [
                { label: 'Raw food pack (5 meals)', note: naira(g.price(1900)), run: () => { if (g.pay(g.price(1900))) { s.items.food += 5; g.toast('Bought raw food.', 'good'); } } },
                { label: 'Two bags of sachet water', note: naira(g.price(600)), run: () => { if (g.pay(g.price(600))) { s.hostel.tank += 2; g.toast('Bought water.', 'good'); } } }
              ]
            });
          }
        }
      ]
    });
  },

  keke: (g, p) => transport(g, p, 'keke'),
  bus: (g, p) => transport(g, p, 'bus')
};

function labVenue(g, kind, name) {
  const dept = DEPTS[g.s.dept];
  const opts = [];
  if (dept.venue === kind) opts.push({ label: 'Practical: ' + dept.practical.title, run: () => practicalMenu(g) });
  g.ui.menu({
    title: name, text: dept.venue === kind ? 'Your department practicals hold here.' : 'Not your department\u2019s lab. Nothing for you here today.',
    options: opts
  });
}
function practicalMenu(g) {
  courseMenu(g, 'Practical session', (c) => c.code.indexOf('GST') !== 0, (c) => g.doPractical(c), (c) => ' · Practicals ' + c.ca.prac.length + '/3');
}
function timetableToast(g) {
  const list = A.sessionsToday(g.s);
  const ex = A.examsToday(g.s);
  const lines = list.map((x) => fmtClock(x.start) + '  ' + x.course.code).concat(ex.map((x) => fmtClock(x.start) + '  EXAM ' + x.course.code));
  g.ui.menu({ title: 'Today\u2019s timetable', text: lines.length ? lines.join('\n') : 'No classes or exams today.', options: [] });
}

// ---------- transport ----------
function transport(g, poi, mode) {
  const s = g.s, hr = g.tod / 60;
  if (mode === 'bus' && (hr < 6.5 || hr >= 18.5)) { g.ui.menu({ title: poi.name, text: 'The shuttle does not run now. It operates 6:30 AM to 6:30 PM.', options: [] }); return; }
  const fare = mode === 'bus' ? g.price(FARES.bus) : g.price(hr >= 19 || hr < 6 ? FARES.kekeNight : FARES.keke);
  const from = NAV.poiNode[poi.id];
  const list = POIS.filter((p) => p.id !== poi.id && !(mode === 'bus' && p.kind === 'bus') && p.kind !== 'keke' && p.kind !== 'bus');
  g.ui.menu({
    title: mode === 'bus' ? 'Campus Shuttle' : 'Keke Napep', text: 'Fare ' + naira(fare) + (mode === 'bus' ? '. Expect a short wait.' : '. Fast, and bumpy.'),
    options: list.map((p) => {
      const d = NAV.length(NAV.route(from, NAV.poiNode[p.id]));
      const mins = mode === 'bus' ? Math.round(d / 12 + rint(8, 20)) : Math.round(d / 18 + 3);
      return { label: p.name, note: mins + ' min', run: () => { if (!g.pay(fare)) return; fade(g); g.advance(mins); if (g.hooks.teleport) g.hooks.teleport(p.id); g.toast('You arrived at ' + p.name + '.'); } };
    })
  });
}

// ---------- people ----------
export function talkNpc(g, npc) {
  const s = g.s;
  const key = 'talk:' + npc.id + ':' + dayOf(s);
  const rel = s.rel[npc.id] || 0;
  const pool = DIALOGUE[npc.role === 'student' ? npc.cls : npc.role] || DIALOGUE.mid;
  const line = pick(pool);
  const opts = [];
  opts.push({
    label: 'Chat', run: () => {
      if (!s.cool[key]) { s.cool[key] = true; s.rel[npc.id] = rel + 1; g.mod('stress', -2); }
      g.advance(10);
      g.ui.menu({ title: npc.name, text: '\u201c' + line + '\u201d', options: [] });
    }
  });
  if (npc.role === 'student' && rel >= 2) {
    opts.push({
      label: 'Ask to borrow their notes', run: () => {
        const k2 = 'notes:' + npc.id + ':' + dayOf(s);
        if (s.cool[k2]) { g.toast(npc.name + ' says: I already gave you today.'); return; }
        s.cool[k2] = true;
        const c = pick(s.sem.courses.filter((x) => x.code.indexOf('GST') !== 0)) || s.sem.courses[0];
        if (c) { const gk = A.gainKnowledge(c, 4, 1); g.toast(npc.name + ' shares notes. ' + c.code + ' +' + gk.toFixed(1), 'good'); }
      }
    });
  }
  if (npc.role === 'student') {
    opts.push({
      label: 'Ask if they need help', run: () => {
        if (M.offer(g, null, npc.name)) return;
        g.toast(npc.name + ' says: not today, thanks.');
      }
    });
  }
  if (npc.role === 'lecturer') {
    const p = pick(PERSONAS);
    opts.push({ label: 'Ask about your courses', run: () => { const c = pick(s.sem.courses); if (c) g.ui.menu({ title: npc.name, text: c.code + ' is taught by ' + c.lecturer.name + ' (' + PERSONAS.find((x) => x.id === c.lecturer.persona).label + '). ' + PERSONAS.find((x) => x.id === c.lecturer.persona).bio, options: [] }); } });
  }
  g.ui.menu({ title: npc.name, text: npc.blurb || '', options: opts });
}
