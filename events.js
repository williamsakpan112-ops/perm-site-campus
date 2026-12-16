// Random hostel and campus events. Each event opens a short choice menu.
import { naira, pick } from './util.js?v=10';
import { dayOf, todOf, weekdayOf, semDayOf, rngFor } from './state.js?v=10';
import { examsToday } from './academic.js?v=10';

const regular = (g) => g.s.hostel.type === 'regular';

const EVENTS = [
  {
    id: 'nowater', trig: ['return'],
    w: (g) => (regular(g) && !g.s.waterOn && g.s.hostel.tank < 1 ? 5 : 0),
    run: (g) => g.ui.menu({
      title: 'No water', text: 'You return from lectures tired and the taps are dry. The drum is empty.',
      options: [
        { label: 'Go and fetch water at the borehole', run: () => { g.toast('Head to the Borehole Water Point.'); } },
        { label: 'Buy a bag of sachet water (' + naira(g.price(400)) + ')', run: () => { if (g.pay(g.price(400))) { g.s.hostel.tank += 1; g.toast('You now have a little water.'); } } },
        { label: 'Skip bathing today', run: () => { g.mod('hygiene', -10); g.mod('stress', 5); } }
      ]
    })
  },
  {
    id: 'ate', trig: ['return'],
    w: (g) => (g.s.hostel.roommate && g.s.items.food > 0 ? 1.6 : 0),
    run: (g) => g.ui.menu({
      title: 'Missing food', text: g.s.hostel.roommate + ' finished some of your food without asking.',
      options: [
        { label: 'Talk to him seriously', run: () => { g.s.items.food = Math.max(0, g.s.items.food - 1); g.mod('stress', 4); g.s.hostel.rm = Math.max(0, g.s.hostel.rm - 6); } },
        { label: 'Laugh it off', run: () => { g.s.items.food = Math.max(0, g.s.items.food - 1); g.mod('stress', -2); g.s.hostel.rm = Math.min(100, g.s.hostel.rm + 4); } },
        { label: 'Ask him to replace it (' + naira(700) + ')', run: () => { g.toast('He promises to pay you back.'); g.s.items.food = Math.max(0, g.s.items.food - 1); } }
      ]
    })
  },
  {
    id: 'leak', trig: ['return', 'night'],
    w: (g) => (regular(g) && g.s.weather.type === 'rain' && g.s.t > g.s.weather.s ? 4 : 0),
    run: (g) => g.ui.menu({
      title: 'Leaking roof', text: 'It rained heavily and water is dripping onto your bed.',
      options: [
        { label: 'Move your bed and mattress', run: () => { g.s.flags.sleepPenalty = 0.2; g.mod('energy', -5); } },
        { label: 'Pay a handyman (' + naira(1500) + ')', run: () => { if (g.pay(1500)) g.toast('The leak is patched for now.'); } },
        { label: 'Endure it', run: () => { g.s.flags.sleepPenalty = 0.5; g.mod('stress', 6); } }
      ]
    })
  },
  {
    id: 'noise', trig: ['night'],
    w: (g) => (regular(g) && todOf(g.s) >= 19 * 60 ? 3 : 0),
    run: (g) => g.ui.menu({
      title: 'Noise next door', text: 'Loud music is coming from the next room while you are trying to read.',
      options: [
        { label: 'Ask them politely to reduce it', run: () => { if (g.rng() < 0.55) g.toast('They turn it down. Peace.', 'good'); else { g.s.flags.noise = true; g.mod('stress', 4); g.toast('They ignore you.', 'warn'); } } },
        { label: 'Go to the library (until 10 PM)', run: () => g.toast('Walk to the Library.') },
        { label: 'Endure it', run: () => { g.s.flags.noise = true; g.mod('stress', 5); } }
      ]
    })
  },
  {
    id: 'borrow', trig: ['return'],
    w: (g) => (regular(g) && g.s.items.food >= 2 ? 1.4 : 0),
    run: (g) => g.ui.menu({
      title: 'A neighbour knocks', text: 'The girl next door needs a little rice and oil and says she will return it later.',
      options: [
        { label: 'Lend her some food', run: () => { g.s.items.food -= 1; g.mod('stress', -4); g.toast('She is grateful. Good neighbours matter.', 'good'); } },
        { label: 'Say you cannot help', run: () => { g.mod('stress', 1); } }
      ]
    })
  },
  {
    id: 'gendown', trig: ['night'],
    w: (g) => (g.s.hostel.type === 'vip' && !g.s.power.genDown && todOf(g.s) >= 18 * 60 ? 1 : 0),
    run: (g) => { g.s.power.genDown = true; g.ui.menu({
      title: 'Generator breakdown', text: 'The generator at the lodge has broken down and the whole building is dark.',
      options: [
        { label: 'Pay for a technician (' + naira(3000) + ')', run: () => { if (g.pay(3000)) { g.s.power.genDown = false; g.toast('Light is back.', 'good'); } } },
        { label: 'Use your phone torch', run: () => g.mod('stress', 3) },
        { label: 'Go to the library', run: () => g.toast('Walk to the Library.') }
      ]
    }); }
  },
  {
    id: 'cleaning', trig: ['morning'],
    w: (g) => (regular(g) && weekdayOf(g.s) === 5 ? 6 : 0),
    run: (g) => g.ui.menu({
      title: 'Hostel cleaning duty', text: 'It is Saturday and your block is doing general cleaning.',
      options: [
        { label: 'Join the cleaning', run: () => { g.advance(60); g.mod('energy', -10); g.s.hostel.clean = 90; g.s.hostel.rm = Math.min(100, g.s.hostel.rm + 3); } },
        { label: 'Pay a fine (' + naira(500) + ')', run: () => g.pay(500) },
        { label: 'Ignore it', run: () => { g.mod('stress', 3); g.s.hostel.rm = Math.max(0, g.s.hostel.rm - 4); } }
      ]
    })
  },
  {
    id: 'visitor', trig: ['return'],
    w: (g) => (g.s.energy > 30 ? 1 : 0),
    run: (g) => g.ui.menu({
      title: 'A friend visits', text: 'An old friend from secondary school stops by to say hello.',
      options: [
        { label: 'Chat for an hour', run: () => { g.advance(60); g.mod('stress', -10); } },
        { label: 'Buy snacks for both of you (' + naira(600) + ')', run: () => { if (g.pay(600)) { g.advance(60); g.mod('stress', -14); g.mod('hunger', 8); } } },
        { label: 'Say you are busy', run: () => { g.mod('stress', 1); } }
      ]
    })
  },
  {
    id: 'sick', trig: ['morning'],
    w: (g) => (g.s.hygiene < 25 ? 3 : 0) + (g.s.flags.wet ? 2 : 0),
    run: (g) => { g.s.sick = true; g.s.flags.wet = false; g.msg('Self', 'You wake up feeling feverish. You may have malaria or a cold. Visit the Medical Centre.'); }
  },
  {
    id: 'flood', trig: ['morning'],
    w: (g) => (g.s.flooded ? 4 : 0),
    run: (g) => g.ui.menu({
      title: 'Flooded road', text: 'Last night\u2019s rain flooded the roads. Walkways are under water and the drainage is blocked.',
      options: [
        { label: 'Wade through anyway', run: () => { g.s.flags.wet = true; g.toast('Expect wet feet and slow walking in the flooded spots.', 'warn'); } },
        { label: 'Wait an hour for it to drain', run: () => { g.advance(60); g.s.flooded = false; } },
        { label: 'Take a keke around (' + naira(300) + ')', run: () => { g.pay(300); g.s.flooded = false; } }
      ]
    })
  },
  {
    id: 'examnight', trig: ['night'],
    w: (g) => {
      const next = (dayOf(g.s) + 1); const s = g.s;
      const sd = semDayOf(s) + 1;
      return sd >= 15 && sd <= 19 && !g.powerOn('hostel') ? 6 : 0;
    },
    run: (g) => g.ui.menu({
      title: 'Exam tomorrow, no light', text: 'You have an exam tomorrow and the light has gone off. Reading time is running out.',
      options: [
        { label: 'Pay for the shared generator (' + naira(300) + ')', run: () => { if (g.pay(300)) { g.s.power.genTonight = true; g.toast('The generator is on until 11:30 PM.', 'good'); } } },
        { label: 'Read by phone torch', run: () => g.toast('Slow, but it works. Watch your battery.') },
        { label: 'Go to the library', run: () => g.toast('Walk to the Library. It closes at 10 PM.') }
      ]
    })
  }
];

export function trigger(g, kind) {
  const s = g.s, day = dayOf(s);
  s.flags.ev = s.flags.ev || {};
  const used = s.flags.ev[day] || 0;
  if (used >= 3 || g.rng() > Math.min(0.9, 0.45 * g.D.events)) return false;
  const pool = EVENTS.filter((e) => e.trig.includes(kind)).map((e) => ({ e, w: e.w(g) })).filter((x) => x.w > 0);
  if (!pool.length) return false;
  const sum = pool.reduce((a, b) => a + b.w, 0);
  let r = g.rng() * sum, chosen = pool[0].e;
  for (const x of pool) { r -= x.w; if (r <= 0) { chosen = x.e; break; } }
  s.flags.ev[day] = used + 1;
  chosen.run(g);
  return true;
}
export const EVENT_IDS = EVENTS.map((e) => e.id);
export function forceEvent(g, id) { const e = EVENTS.find((x) => x.id === id); if (e) e.run(g); }
