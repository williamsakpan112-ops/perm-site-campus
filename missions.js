// Dynamic missions. Each mission is plain data; progress is checked by notify() and hourly().
import { naira, pick } from './util.js?v=10';
import { dayOf, semDayOf } from './state.js?v=10';

let seq = 1;
const active = (s) => s.missions.filter((m) => !m.done && !m.failed);

const TEMPLATES = {
  water: {
    ok: (g) => g.s.hostel.type === 'regular' && g.s.hostel.tank < 3,
    make: (g) => ({ text: 'Fetch 2 buckets of water for the room before tonight.', reward: 600, hours: 14, params: { target: g.s.hostel.tank + 2 } }),
    from: 'Roommate'
  },
  notes: {
    ok: (g) => g.s.sem.registered,
    make: () => ({ text: 'Photocopy lecture notes at Cyber and Print, then deliver them to a coursemate at the Lecture Theatres.', reward: 1300, hours: 20, params: { need: 'handout', to: 'lt' } }),
    from: 'Coursemate'
  },
  hustle_assignment: {
    ok: (g) => g.s.sem.registered && semDayOf(g.s) >= 3 && semDayOf(g.s) <= 14,
    make: () => ({ text: 'A coursemate will pay you to do an assignment at the Library.', reward: 3000, hours: 30, params: {} }),
    from: 'Coursemate'
  },
  tutor: {
    ok: (g) => g.s.sem.courses.some((c) => c.kn >= 35),
    make: () => ({ text: 'Tutor a junior student at the Library for an hour.', reward: 1600, hours: 30, params: {} }),
    from: 'Junior student'
  },
  meal: {
    ok: () => true,
    make: () => ({ text: 'Eat a proper meal for under ' + naira(1000) + ' today.', reward: 0, bonus: 'stress', hours: 12, params: { max: 1000 } }),
    from: 'Self'
  },
  deliver: {
    ok: () => true,
    make: () => {
      const dest = pick([['admin', 'Admin Block'], ['bank', 'Campus Bank'], ['library', 'Library'], ['sug', 'Students Union Building']]);
      return { text: 'Deliver a parcel to the ' + dest[1] + '. Collect it at Cyber and Print first.', reward: 900, hours: 6, params: { to: dest[0], picked: false } };
    },
    from: 'Cyber attendant'
  }
};

function create(g, type, from) {
  const t = TEMPLATES[type];
  const d = t.make(g);
  const m = { id: seq++, type, text: d.text, reward: d.reward || 0, bonus: d.bonus || null, due: g.s.t + d.hours * 60, params: d.params || {}, from: from || t.from, done: false, failed: false };
  g.s.missions.push(m);
  g.msg(m.from, 'New task: ' + m.text + (m.reward ? ' Pays ' + naira(m.reward) + '.' : ''));
  return m;
}

export function offer(g, type, from) {
  const s = g.s;
  if (active(s).length >= 3) return null;
  let types = Object.keys(TEMPLATES).filter((k) => TEMPLATES[k].ok(g) && !active(s).some((m) => m.type === k));
  if (type) types = types.filter((k) => k === type);
  if (!types.length) return null;
  return create(g, pick(types, g.rng), from);
}

export function morning(g) { if (g.rng() < 0.8) offer(g); }

function finish(g, m) {
  const s = g.s;
  m.done = true; s.mlog.done++;
  if (m.reward) g.earn(m.reward, 'Task done');
  if (m.bonus === 'stress') g.mod('stress', -10);
  g.mod('stress', -3);
  g.toast('Task completed: ' + m.text.slice(0, 40) + '...', 'good');
}

export function hourly(g) {
  const s = g.s;
  s.missions.forEach((m) => {
    if (m.done || m.failed) return;
    if (m.type === 'water' && s.hostel.tank >= m.params.target) { finish(g, m); return; }
    if (s.t > m.due) { m.failed = true; s.mlog.failed++; g.mod('stress', 4); g.toast('Task expired: ' + m.text.slice(0, 40) + '...', 'warn'); }
  });
}

export function notify(g, evt, data = {}) {
  const s = g.s;
  s.missions.forEach((m) => {
    if (m.done || m.failed) return;
    if (m.type === 'water' && evt === 'water' && s.hostel.tank >= m.params.target) finish(g, m);
    else if (m.type === 'hustle_assignment' && evt === 'hustle_assignment') finish(g, m);
    else if (m.type === 'tutor' && evt === 'tutor') finish(g, m);
    else if (m.type === 'meal' && evt === 'meal' && data.price <= m.params.max) finish(g, m);
    else if (m.type === 'notes' && evt === 'arrive' && data.poi === m.params.to && s.items.handout > 0) { s.items.handout--; finish(g, m); }
    else if (m.type === 'deliver') {
      if (evt === 'arrive' && data.poi === 'cyber' && !m.params.picked) { m.params.picked = true; g.toast('Parcel collected. Now deliver it.'); }
      else if (evt === 'arrive' && data.poi === m.params.to && m.params.picked) finish(g, m);
    }
  });
}

export function describe(m) {
  if (m.type === 'deliver') return m.params.picked ? 'Parcel in hand. Take it to ' + m.params.to + '.' : 'Collect the parcel at Cyber and Print.';
  if (m.type === 'notes') return 'Print notes at Cyber and Print, then go to the Lecture Theatres.';
  return m.text;
}
