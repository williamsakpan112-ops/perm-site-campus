// Campus people with their own daily routines. Simple schedules plus road-graph walking.
import * as THREE from 'three';
import { makeHuman, animateHuman, makeCar, SKINS, HAIRS } from './models.js?v=11';
import { STUDENT_NAMES, LECTURER_NAMES, DIFFICULTIES } from './data.js?v=11';
import { POI_BY_ID, buildNav } from './nav.js?v=11';
import { mulberry32, rint, pick, shuffle } from './util.js?v=11';
import { todOf, weekdayOf, dayOf, rngFor } from './state.js?v=11';

const NAV = buildNav();
const SHIRTS = ['#f2f2f2', '#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed', '#0891b2', '#e11d48', '#475569'];
const CAR_COLORS = ['#1f2933', '#c0392b', '#e5e7eb', '#2563eb', '#111827'];

export class NPCSystem {
  constructor(scene, game) {
    this.scene = scene; this.game = game; this.list = [];
    const rng = mulberry32(game.s.seed);
    const names = shuffle(STUDENT_NAMES, rng);
    const mkStudent = (cls, home, i) => ({ role: 'student', cls, home, name: names[i % names.length], speed: cls === 'poor' ? 5.4 : 6, car: false });
    const specs = [];
    for (let i = 0; i < 7; i++) specs.push(mkStudent('poor', i % 2 ? 'hostelA' : 'hostelB', i));
    for (let i = 0; i < 7; i++) specs.push(mkStudent('mid', i % 3 ? 'hostelB' : 'gate', 7 + i));
    for (let i = 0; i < 4; i++) specs.push(mkStudent('rich', 'vip', 14 + i));
    shuffle(LECTURER_NAMES, rng).slice(0, 4).forEach((n) => specs.push({ role: 'lecturer', name: n, home: 'gate', speed: 5.6 }));
    for (let i = 0; i < 2; i++) specs.push({ role: 'security', name: 'Officer ' + ['Ekong', 'Umoh'][i], home: 'gate', speed: 5, off: i * 12 });
    specs.push({ role: 'cleaner', name: 'Mama Idara', home: 'gate', speed: 4.4 });
    specs.push({ role: 'vendor', name: 'Mama Fresh', home: 'canteen', speed: 4.4 });
    specs.forEach((sp, i) => this.add(sp, i, rng));
    this.snap();
  }
  add(sp, i, rng) {
    const rich = sp.cls === 'rich';
    const mesh = makeHuman({
      skin: pick(SKINS, rng), hair: pick(HAIRS, rng),
      shirt: sp.role === 'security' ? '#3b4a3a' : sp.role === 'lecturer' ? '#e8e2d0' : sp.role === 'cleaner' ? '#2563eb' : sp.role === 'vendor' ? '#d9a441' : pick(SHIRTS, rng),
      pants: sp.role === 'security' ? '#2f3b2e' : pick(['#2b3a55', '#3b3b3b', '#5a4630'], rng),
      bag: sp.role === 'student' ? pick(['#1f2933', '#7c2d12', '#1e3a8a'], rng) : null, scale: 0.84 + rng() * 0.1
    });
    this.scene.add(mesh);
    let car = null;
    if (sp.car) { car = makeCar(pick(CAR_COLORS, rng)); car.visible = false; this.scene.add(car); }
    const npc = Object.assign({}, sp, {
      id: 'n' + i, mesh, carMesh: car, loc: sp.home, target: null, path: [], inside: true, away: false, driving: false,
      x: 0, z: 0, jx: (rng() - 0.5) * 3, jz: (rng() - 0.5) * 3, plan: [], planDay: -1,
      blurb: sp.role === 'student' ? ({ poor: 'Walks everywhere to save money.', mid: 'An average student.', rich: 'Lives in the VIP lodge.' })[sp.cls] : sp.role === 'lecturer' ? 'A lecturer.' : sp.role === 'security' ? 'Campus security.' : sp.role === 'cleaner' ? 'Keeps the campus clean.' : 'Runs the food court.'
    });
    const d = POI_BY_ID[sp.home]; npc.x = d.x; npc.z = d.z;
    mesh.visible = false;
    this.list.push(npc);
  }

  // ---- daily plan ----
  makePlan(n, day) {
    const rng = rngFor(this.game.s, 5000 + day * 31 + parseInt(n.id.slice(1), 10));
    const wk = ((day - 1) % 7) < 5, p = [], R = (a, b) => rint(a, b, rng), O = () => rng() < 0.5;
    const P = (t, poi, out, away) => p.push({ t, poi, out: !!out, away: !!away });
    if (n.role === 'student') {
      const wake = (wk ? 6 * 60 : 8 * 60) + R(0, 60);
      P(0, n.home, false, n.home === 'gate');
      if (n.cls === 'poor' && g_water(this)) { P(wake, 'borehole'); P(wake + 45, n.home, false, n.home === 'gate'); }
      if (wk) {
        P(7 * 60 + 10 + R(0, 35), 'lt', O()); P(12 * 60 + 30, 'canteen', O());
        P(13 * 60 + 40, rng() < 0.5 ? 'lt' : 'library', O());
        const pm = ['pitch', 'library', 'cyber', 'sug', 'chapel', 'shop'];
        const pick1 = pm[R(0, pm.length - 1)];
        P(16 * 60 + R(0, 45), pick1, true);
        P(18 * 60 + 30 + R(0, 30), 'canteen', O());
        if (n.cls === 'poor' && rng() < 0.6) { P(19 * 60 + 40, 'borehole'); P(20 * 60 + 20, n.home, false, n.home === 'gate'); }
        else P(20 * 60 + R(0, 90), n.home, false, n.home === 'gate');
      } else {
        const wkend = ['pitch', 'canteen', 'chapel', 'library', 'shop', 'cyber'];
        P(wake + 90, wkend[R(0, 5)], true); P(14 * 60 + R(0, 60), wkend[R(0, 5)], true); P(17 * 60 + R(0, 60), 'pitch', true); P(21 * 60, n.home, false, n.home === 'gate');
      }
    } else if (n.role === 'lecturer') {
      P(0, 'gate', false, true);
      if (wk) { P(7 * 60 + 20, 'admin'); P(7 * 60 + 55, 'lt'); P(11 * 60 + 40, 'admin'); P(13 * 60, 'canteen'); P(14 * 60, 'lt'); P(16 * 60 + 30, 'admin'); P(17 * 60 + 30, 'gate', false, true); }
    } else if (n.role === 'security') {
      const route = ['gate', 'hostelA', 'lt', 'library', 'vip', 'admin', 'canteen', 'bank'];
      P(0, 'gate', true);
      const off = n.off || 0;
      for (let t = 25, k = off; t < 1440; t += 25, k++) P(t, route[k % route.length], true);
    } else if (n.role === 'cleaner') {
      P(0, 'gate', false, true);
      if (wk) { P(7 * 60, 'hostelA', true); P(8 * 60 + 40, 'lt', true); P(10 * 60 + 20, 'library', true); P(12 * 60, 'admin', true); P(13 * 60 + 40, 'canteen', true); P(16 * 60 + 30, 'gate', false, true); }
    } else if (n.role === 'vendor') {
      P(0, 'canteen', false); P(6 * 60 + 30, 'canteen', true); P(21 * 60, 'canteen', false);
    }
    return p.sort((a, b) => a.t - b.t);
  }
  entry(n, tod) {
    const day = dayOf(this.game.s);
    if (n.planDay !== day) { n.plan = this.makePlan(n, day); n.planDay = day; }
    let e = n.plan[0];
    for (const x of n.plan) { if (x.t <= tod) e = x; else break; }
    return e;
  }

  // ---- placement ----
  place(n, e) {
    const poi = POI_BY_ID[e.poi];
    n.loc = e.poi; n.target = e.poi; n.targetOut = e.out; n.path = []; n.stroll = null; n.driving = false;
    n.home0 = null; n.x = poi.x + (e.out ? n.jx : 0); n.z = poi.z + (e.out ? n.jz : 0);
    this.visual(n, e, true);
  }
  visual(n, e, arrived) {
    const poi = POI_BY_ID[e.poi];
    n.away = !!e.away;
    n.inside = arrived && (poi.interior && !e.out);
    const show = !n.away && !n.inside;
    n.mesh.visible = show && !n.driving;
    if (n.carMesh) n.carMesh.visible = n.driving;
    n.mesh.position.set(n.x, 0, n.z);
  }
  snap() {
    const tod = todOf(this.game.s);
    this.list.forEach((n) => this.place(n, this.entry(n, tod)));
  }
  route(n, e) {
    const poi = POI_BY_ID[e.poi];
    const from = NAV.nearest(n.x, n.z), to = NAV.poiNode[e.poi];
    const pts = NAV.route(from, to) || [];
    n.path = pts.map((q) => ({ x: q.x, z: q.z }));
    n.path.push({ x: poi.x + (e.out ? n.jx : 0), z: poi.z + (e.out ? n.jz : 0) });
    n.inside = false; n.away = false;
    const len = NAV.length(pts);
    n.driving = !!n.car && len > 55;
    n.mesh.visible = !n.driving; if (n.carMesh) n.carMesh.visible = n.driving;
  }

  // ---- per frame ----
  update(dt, player, traffic) {
    const tod = todOf(this.game.s), hurt = this.game.s.casualties || {};
    this.list.forEach((n) => {
      const h = hurt[n.id];
      if (h) {
        if (!h.dead && this.game.s.t >= h.until) { delete hurt[n.id]; n.mesh.rotation.x = 0; this.place(n, this.entry(n, tod)); }
        else {
          n.downT = (n.downT || 0) - dt;
          n.mesh.visible = n.downT > 0; if (n.carMesh) n.carMesh.visible = false;
          return;
        }
      }
      const e = this.entry(n, tod);
      if (n.target !== e.poi || n.targetOut !== e.out) {
        n.target = e.poi; n.targetOut = e.out; n.stroll = null; n.home0 = null;
        if (n.loc !== e.poi || n.inside || n.away) {
          if (n.away) { const d = POI_BY_ID[n.loc]; n.x = d.x; n.z = d.z; }
          this.route(n, e);
        }
      }
      if (n.path.length) {
        const q = n.path[0], dx = q.x - n.x, dz = q.z - n.z, d = Math.hypot(dx, dz);
        const v = (n.driving ? 14 : n.speed) * dt;
        if (d <= v) { n.x = q.x; n.z = q.z; n.path.shift(); if (!n.path.length) { n.loc = e.poi; n.driving = false; this.visual(n, e, true); } }
        else if (n.driving && this.personAhead(n, dx / d, dz / d, player)) { /* brake and wait */ }
        else if (!n.driving && traffic && traffic.at(n.x + dx / d * v, n.z + dz / d * v, 0)) {
          const m = traffic.at(n.x + dx / d * v, n.z + dz / d * v, 0).mesh, s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y);
          const side = (n.x - m.position.x) * c - (n.z - m.position.z) * s >= 0 ? 1 : -1;   // step around it
          n.x += c * side * v; n.z -= s * side * v;
        }
        else { n.x += dx / d * v; n.z += dz / d * v; const ang = Math.atan2(dx, dz); const m = n.driving ? n.carMesh : n.mesh; m.rotation.y = ang; }
        if (n.driving) { n.carMesh.position.set(n.x, 0, n.z); animateHuman(n.mesh, 0, false); }
        else { n.mesh.position.set(n.x, 0, n.z); animateHuman(n.mesh, v, true); }
        if (n.cls === 'poor' && n.target === 'home') n.mesh.userData.buckets.visible = false;
      } else if (n.mesh.visible) this.idle(n, dt, player);
    });
  }
  // People waiting outdoors take short strolls around their spot instead of standing frozen.
  idle(n, dt, player) {
    if (!n.home0) { n.home0 = { x: n.x, z: n.z }; n.wait = 1 + Math.random() * 5; }
    const close = player && Math.hypot(n.x - player.x, n.z - player.z) < 3.5;   // stop so the player can talk
    if (close) { animateHuman(n.mesh, 0, false); return; }
    if (!n.stroll) {
      animateHuman(n.mesh, 0, false);
      n.wait -= dt;
      if (n.wait <= 0) n.stroll = { x: n.home0.x + (Math.random() - 0.5) * 5, z: n.home0.z + Math.random() * 3 };
      return;
    }
    const dx = n.stroll.x - n.x, dz = n.stroll.z - n.z, d = Math.hypot(dx, dz), v = 1.6 * dt;
    if (d <= v) { n.stroll = null; n.wait = 2 + Math.random() * 5; return; }
    n.x += dx / d * v; n.z += dz / d * v;
    n.mesh.position.set(n.x, 0, n.z); n.mesh.rotation.y = Math.atan2(dx, dz);
    animateHuman(n.mesh, v, true);
  }
  personAhead(n, ux, uz, player) {
    const ahead = (p) => { const f = (p.x - n.x) * ux + (p.z - n.z) * uz; return f > 0 && f < 4.5 && Math.abs((p.x - n.x) * uz - (p.z - n.z) * ux) < 1.5; };
    return (player && ahead(player)) || this.list.some((o) => o !== n && !o.driving && o.mesh.visible && ahead(o));
  }
  // knocked down by a vehicle: a day in hospital, or death after a very hard hit
  hit(n, speed) {
    const s = this.game.s, dead = speed >= 10;
    (s.casualties || (s.casualties = {}))[n.id] = { dead, until: s.t + 1440 };
    n.downT = 4; n.path = []; n.mesh.rotation.x = -Math.PI / 2; n.mesh.position.y = 0.25;
    this.game.toast(dead ? n.name + ' was hit by a vehicle and did not survive.' : n.name + ' was hit and taken to the Medical Centre.', 'bad');
  }
  nearest(pos, max = 3.4) {
    let best = null, bd = max;
    this.list.forEach((n) => {
      if (!n.mesh.visible) return;
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d < bd) { bd = d; best = n; }
    });
    return best;
  }
}
function g_water(sys) { return !sys.game.s.waterOn; }
