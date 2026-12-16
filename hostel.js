// Hostel life: room actions, water, cooking, sleeping, rent and the manager.
import { naira, fmtClock } from './util.js?v=11';
import { DEPTS, FEES } from './data.js?v=11';
import { semDayOf } from './state.js?v=11';
import * as M from './missions.js?v=11';

export function useWater(g, n) {
  const s = g.s;
  if (s.hostel.type === 'vip' && g.waterAvailable()) return true;
  if (s.hostel.tank >= n) { s.hostel.tank = Math.round((s.hostel.tank - n) * 10) / 10; return true; }
  g.toast('There is no water in the drum. Fetch some at the borehole.', 'warn');
  return false;
}
export function pourWater(g) {
  const s = g.s;
  if (s.carryWater <= 0) return;
  s.hostel.tank += s.carryWater;
  g.toast('You poured ' + s.carryWater + ' buckets into the drum.', 'good');
  s.carryWater = 0;
  M.notify(g, 'water');
  g.refresh();
}

function courseMenu(g, title, filter, cb, note) {
  const list = g.s.sem.courses.filter(filter || (() => true));
  if (!list.length) { g.toast('No course available for that.'); return; }
  g.ui.menu({
    title, text: 'Choose a course.',
    options: list.map((c) => ({ label: c.code + ' ' + c.title, note: 'Knowledge ' + Math.round(c.kn) + (note ? note(c) : ''), run: () => cb(c) }))
  });
}
export { courseMenu };

export function sleepMenu(g) {
  g.ui.menu({
    title: 'Sleep', text: 'Energy ' + Math.round(g.s.energy) + '%. It is ' + g.clockText() + '.',
    options: [
      { label: 'Take a nap (2 hours)', run: () => { (g.bedSequence || ((f) => f()))(() => g.sleep(2, 'You took a nap.')); } },
      { label: 'Sleep until morning', run: () => { (g.bedSequence || ((f) => f()))(() => { g.sleep('morning'); g.event('morning'); }); } }
    ]
  });
}

export function roomMenu(g) {
  const s = g.s, h = s.hostel, vip = h.type === 'vip';
  if (h.locked) { g.toast('Your room is locked for unpaid rent. See the hostel manager.', 'bad'); return; }
  const power = g.powerOn('hostel');
  const info = (vip ? 'Executive Lodge. ' : 'Shared room. ') + (power ? 'Light is on. ' : 'No electricity. ') +
    (g.waterAvailable() ? '' : 'Taps are dry. ') + (vip ? '' : 'Water drum: ' + h.tank + ' buckets. ') + 'Raw food: ' + s.items.food + '.';
  const opts = [];
  if (s.carryWater > 0) opts.push({ label: 'Pour the ' + s.carryWater + ' buckets of water into the drum', run: () => { pourWater(g); roomMenu(g); } });
  opts.push({ label: 'Sleep', note: 'Energy ' + Math.round(s.energy) + '%', run: () => sleepMenu(g) });
  opts.push({
    label: 'Cook and eat', note: 'Needs raw food and water', run: () => {
      if (s.items.food < 1) { g.toast('You have no raw food. Buy a pack at the Provision Store.', 'warn'); return; }
      if (!useWater(g, 0.5)) return;
      g.ui.fade && g.ui.fade();
      s.items.food--; g.advance(45); g.mod('hunger', 38); g.mod('energy', -3); g.mod('stress', -1);
      g.toast('You cooked and ate. Hunger +38.', 'good'); M.notify(g, 'meal', { price: 250 });
    }
  });
  opts.push({
    label: 'Take a bath', note: vip ? 'Private bathroom' : 'Uses 1 bucket', run: () => {
      if (!useWater(g, 1)) return;
      g.ui.fade && g.ui.fade(); g.advance(25); g.mod('hygiene', 70); g.mod('stress', -3); g.toast('You feel fresh.', 'good');
    }
  });
  opts.push({
    label: 'Wash clothes', note: vip ? '' : 'Uses 1 bucket', run: () => {
      if (!useWater(g, 1)) return;
      g.ui.fade && g.ui.fade(); g.advance(60, 'work'); g.mod('energy', -6); g.mod('hygiene', 12); g.toast('Clothes washed.');
    }
  });
  opts.push({
    label: 'Clean the room', note: 'Room ' + Math.round(h.clean) + '% clean', run: () => {
      if (!useWater(g, 0.5)) return;
      g.ui.fade && g.ui.fade(); g.advance(45, 'work'); g.mod('energy', -6); h.clean = 100; g.mod('stress', -3); g.toast('The room is clean.', 'good');
    }
  });
  opts.push({
    label: 'Charge your phone', note: power ? 'Phone ' + Math.round(s.phone) + '%' : 'No electricity', run: () => {
      if (!power) { g.toast('There is no electricity. Try Cyber and Print, which has a generator.', 'warn'); return; }
      g.advance(60); g.mod('phone', 40); g.toast('Phone charged to ' + Math.round(s.phone) + '%.', 'good'); M.notify(g, 'charge');
    }
  });
  opts.push({
    label: 'Study here', note: power || s.items.lamp ? 'Light available' : 'Dark', run: () => courseMenu(g, 'Study in your room', null, (c) => g.study(c, 'room'))
  });
  opts.push({
    label: 'Do an assignment', run: () => courseMenu(g, 'Which assignment?', (c) => !c.ca.a1 || !c.ca.a2, (c) => {
      const n = !c.ca.a1 ? 1 : 2;
      g.doAssignment(c, n);
    }, (c) => (c.ca.a1 ? ' · A1 done' : '') + (c.ca.a2 ? ' · A2 done' : ''))
  });
  if (!vip && !h.locked && s.hostel.type === 'regular' && g.tod >= 18 * 60 && !s.power.genTonight && !power) {
    opts.push({ label: 'Pay for the shared generator tonight (' + naira(300) + ')', run: () => { if (g.pay(300)) { s.power.genTonight = true; g.toast('The generator is on until 11:30 PM.', 'good'); } } });
  }
  if (vip) opts.push({ label: 'Relax with the AC and TV (1 hour)', run: () => { g.advance(60); g.mod('stress', -15); g.mod('energy', 2); g.toast('You relax in comfort.'); } });
  if (h.roommate) {
    opts.push({
      label: 'Talk to ' + h.roommate, note: 'Friendship ' + Math.round(h.rm) + '%', run: () => {
        g.ui.menu({
          title: h.roommate, text: 'Your roommate. Friendship ' + Math.round(h.rm) + '%.',
          options: [
            { label: 'Chat for a while', run: () => { g.advance(30); g.mod('stress', -5); h.rm = Math.min(100, h.rm + 3); g.toast('A good chat.'); } },
            { label: 'Share a meal with him', note: 'Uses 1 raw food', run: () => { if (s.items.food < 1) { g.toast('You have no food to share.'); return; } s.items.food--; h.rm = Math.min(100, h.rm + 8); g.mod('stress', -4); g.mod('hunger', 20); } },
            { label: 'Study together (90 min)', run: () => courseMenu(g, 'Study together', null, (c) => { if (g.study(c, 'room')) { A_bonus(g, c); h.rm = Math.min(100, h.rm + 4); } }) }
          ]
        });
      }
    });
  }
  g.ui.menu({ title: 'Your room', text: info, options: opts });
}
function A_bonus(g, c) { c.kn = Math.min(100, c.kn + 1); }

export function managerMenu(g, poi) {
  const s = g.s, h = s.hostel;
  const mine = h.id === poi.id;
  const type = poi.id === 'vip' ? 'vip' : 'regular';
  const rent = poi.id === 'vip' ? 45000 : 12000;
  const opts = [];
  if (mine) {
    opts.push({
      label: h.rentPaid ? 'Rent is paid for this semester' : 'Pay hostel rent (' + naira(h.rent) + ')', disabled: h.rentPaid,
      run: () => { if (g.pay(h.rent)) { h.rentPaid = true; h.locked = false; g.msg('Hostel Manager', 'Rent received. Thank you.'); } }
    });
  } else {
    opts.push({
      label: 'Move into ' + poi.name + ' (' + naira(rent) + ')', note: type === 'vip' ? 'Air conditioning, constant water, generator' : 'Shared room',
      run: () => {
        if (!g.pay(rent)) return;
        s.hostel = { type, id: poi.id, rent, rentPaid: true, rentDue: 10, locked: false, clean: 70, tank: 1, roommate: type === 'vip' ? null : 'Emem', rm: 40 };
        g.toast('You moved into ' + poi.name + '.', 'good'); g.planDay();
      }
    });
  }
  g.ui.menu({ title: poi.name + ' - Manager', text: mine ? 'Your hostel. Rent due by Wednesday of week 2.' : 'Rooms are available here.', options: opts });
}

export function hostelDoor(g, poi) {
  const s = g.s, mine = s.hostel.id === poi.id;
  if (!mine) { managerMenu(g, poi); return; }
  g.ui.menu({
    title: poi.name, text: 'Your hostel.',
    options: [
      { label: 'Go to your room', run: () => { if (!s.hostel.locked && g.event(g.tod >= 19 * 60 ? 'night' : 'return')) return; roomMenu(g); } },
      { label: 'See the hostel manager', run: () => managerMenu(g, poi) },
      ...(s.carryWater > 0 ? [{ label: 'Pour your ' + s.carryWater + ' buckets of water', run: () => pourWater(g) }] : [])
    ]
  });
}
