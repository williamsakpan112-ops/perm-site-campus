// Game state: creation, clock helpers, save versioning. No DOM, no Three.js.
import { DIFFICULTIES, SEM_DAYS } from './data.js';
import { mulberry32 } from './util.js';

export const dayOf = (s) => Math.floor(s.t / 1440) + 1;
export const todOf = (s) => ((s.t % 1440) + 1440) % 1440;
export const weekdayOf = (s) => (dayOf(s) - 1) % 7;               // 0 = Monday
export const semStartDay = (s) => 1 + SEM_DAYS * s.sem.index;
export const semDayOf = (s) => dayOf(s) - semStartDay(s) + 1;       // 1..21
export const levelOf = (s) => 100 + 100 * Math.min(3, Math.floor(s.sem.index / 2));
export const semLabel = (s) => (levelOf(s)) + 'L \u00b7 ' + (s.sem.index % 2 === 0 ? 'First' : 'Second') + ' semester';
export const rngFor = (s, salt) => mulberry32((s.seed ^ (salt * 2654435761)) >>> 0);

export function newState({ name, dept, difficulty, gender }) {
  const D = DIFFICULTIES[difficulty];
  const seed = Math.floor(Math.random() * 1e9);
  return {
    v: 1, seed, look: { gender: gender || 'male', skin: '#7b4a2e', shirt: '#F59E0B', pants: '#1f2f4a', bag: '#102A43', hair: 'low', skirt: gender === 'female' }, name: name || 'Student', dept, difficulty,
    t: 6 * 60 + 30,
    cash: D.cash, bank: D.bank, loan: 0, loanDue: 0,
    energy: 90, hunger: 70, hygiene: 80, stress: 20, phone: 90, sick: false,
    hostel: {
      type: D.hostel, id: D.hostel === 'vip' ? 'vip' : 'hostelA', rent: D.rent, rentPaid: false, rentDue: 10,
      locked: false, clean: 60, tank: 1, roommate: D.roommate ? 'Emem' : null, rm: 50
    },
    items: { lamp: false, powerbank: false, food: 3, handout: 0, meal: 0 },
    carryWater: 0,
    power: { outages: [], genTonight: false, genDown: false, campusOut: false },
    waterOn: true,
    weather: { type: 'clear', s: -1, e: -1 }, flooded: false,
    sem: { index: 0, fees: false, paid: 0, registered: false, courses: [], resultsOut: false, last: null },
    carry: [],                // carry-over (failed) courses
    cgpa: { points: 0, units: 0 },
    history: [],
    messages: [], missions: [],
    mlog: { done: 0, failed: 0 },
    pendingCash: [],          // delayed allowance
    cool: {},                 // cooldowns (abs day)
    flags: { surprise: null },
    rel: {},                  // npc relationship by id
    prices: { mult: 1, day: 0 },
    stats: { lectures: 0, studyMin: 0, earned: 0, spent: 0, hustles: 0, practicals: 0 },
    ended: null
  };
}

export function cgpaOf(s) { return s.cgpa.units ? s.cgpa.points / s.cgpa.units : 0; }
export function degreeClass(g) {
  if (g >= 4.5) return 'First Class';
  if (g >= 3.5) return 'Second Class Upper';
  if (g >= 2.4) return 'Second Class Lower';
  if (g >= 1.5) return 'Third Class';
  return 'Pass';
}
export function gradeOf(total) {
  if (total >= 70) return { g: 'A', p: 5 };
  if (total >= 60) return { g: 'B', p: 4 };
  if (total >= 50) return { g: 'C', p: 3 };
  if (total >= 45) return { g: 'D', p: 2 };
  if (total >= 40) return { g: 'E', p: 1 };
  return { g: 'F', p: 0 };
}
