// Coins, golden books, skins, story chapters and the playable football match.
import * as THREE from 'three';
import { POIS } from './nav.js?v=10';
import { makeHuman, animateHuman } from './models.js?v=10';
import { dayOf } from './state.js?v=10';

export const SKINPACKS = {
  hero: { name: 'Superhero', cost: 60, shirt: '#2563eb', pants: '#dc2626', acc: 'cape' },
  ninja: { name: 'Ninja', cost: 80, shirt: '#111827', pants: '#111827', acc: 'headband' },
  robot: { name: 'Robot', cost: 100, shirt: '#94a3b8', pants: '#64748b', acc: 'antenna', skin: '#cbd5e1' },
  astro: { name: 'Astronaut', cost: 150, shirt: '#f8fafc', pants: '#f8fafc', acc: 'helmet' },
  king: { name: 'Golden King', cost: 250, shirt: '#facc15', pants: '#ca8a04', acc: 'crown' },
  pro: { name: 'Pro Footballer', cost: -1, shirt: '#16a34a', pants: '#f8fafc', acc: null },
  explorer: { name: 'Explorer', cost: -1, shirt: '#92400e', pants: '#78350f', acc: 'hat' }
};
const CHAPTERS = [
  { title: 'First Day Hustle', goal: 'Pick up 10 coins around campus.', val: (s) => Math.min(10, s.coinTotal), max: 10, reward: '+50 coins', give: (s) => { s.coins += 50; } },
  { title: 'Field Star', goal: 'Score 3 goals at the Football Pitch.', val: (s) => Math.min(3, s.goals), max: 3, reward: 'Pro Footballer skin', give: (s) => { s.skinsOwned.pro = 1; } },
  { title: 'Treasure Hunt', goal: 'Find 3 golden books hidden near the Library, the Pitch and the Chapel.', val: (s) => s.story.books.length, max: 3, reward: 'Explorer skin and 40 coins', give: (s) => { s.skinsOwned.explorer = 1; s.coins += 40; } },
  { title: 'Campus Legend', goal: 'Earn 300 coins in total.', val: (s) => Math.min(300, s.coinTotal), max: 300, reward: '₦20,000 and 100 coins', give: (s, g) => { g.s.cash += 20000; s.coins += 100; } }
];
const PITCH = { x0: -80, x1: -20, z0: -100, z1: -72, cz: -86 };

export class Extras {
  constructor(scene, player) { this.scene = scene; this.player = player; this.g = null; this.root = new THREE.Group(); scene.add(this.root); this.m = null; this.t = 0; this.sec = 0; }

  attach(g) {
    this.g = g; const s = g.s;
    Object.assign(s, { coins: s.coins || 0, coinTotal: s.coinTotal || 0, goals: s.goals || 0, skinsOwned: s.skinsOwned || {}, taken: s.taken || {}, coinDay: s.coinDay || 0 });
    s.story = s.story || { books: [], done: [] };
    this.root.clear(); this.match = null; this.coins = []; this.books = [];
    const geo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 14), gold = new THREE.MeshLambertMaterial({ color: '#ffc400', emissive: '#a86b00' });
    const free = (x, z) => !this.player.blocked(x, z);
    const find = (x, z, offs) => { for (const [a, b] of offs) if (free(x + a, z + b)) return [x + a, z + b]; return null; };
    const around = [[5, 5], [-5, 5], [5, -5], [-5, -5], [0, 8], [8, 0], [-8, 0]];
    POIS.forEach((p, i) => {
      const c = find(p.x, p.z, around); if (c) this.addCoin(geo, gold, c);
      const q = POIS[i + 1]; if (!q) return;
      [0.25, 0.5, 0.75].forEach((k) => { const x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k; if (free(x, z)) this.addCoin(geo, gold, [x, z]); });
    });
    ['library', 'pitch', 'chapel'].forEach((id, i) => {
      const p = POIS.find((o) => o.id === id); if (!p) return;
      const c = find(p.x, p.z, [[-9, 9], [9, 9], [-9, -9], [9, -9], [0, 11], [12, 0]]); if (!c) return;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.3), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#c58a00' }));
      b.position.set(c[0], 1.4, c[1]); b.userData = { id: i, x: c[0], z: c[1] }; this.root.add(b); this.books.push(b);
    });
    this.resetCoins();
  }
  addCoin(geo, mat, c) { const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.position.set(c[0], 1.1, c[1]); m.userData.i = this.coins.length; this.root.add(m); this.coins.push(m); }
  resetCoins() { this.g.s.taken = {}; this.g.s.coinDay = dayOf(this.g.s); }

  // ---------- skins ----------
  skinMenu(back) {
    const g = this.g, s = g.s, L = s.look;
    const opts = Object.entries(SKINPACKS).map(([id, k]) => {
      const own = !!s.skinsOwned[id];
      if (!own && k.cost < 0) return { label: k.name + ' (story reward)', disabled: true, run: () => {} };
      return { label: (own ? 'Wear ' : 'Buy ') + k.name + (own ? '' : ' (' + k.cost + ' coins)'), run: () => {
        if (!own) { if (s.coins < k.cost) { g.toast('You need ' + k.cost + ' coins.'); return; } s.coins -= k.cost; s.skinsOwned[id] = 1; }
        Object.assign(L, { shirt: k.shirt, pants: k.pants, acc: k.acc, skirt: false, long: false, pack: id }); if (k.skin) L.skin = k.skin; back();
      } };
    });
    opts.push({ label: 'Remove special skin', run: () => { L.acc = null; L.pack = null; back(); } });
    g.ui.menu({ title: 'Skins - you have ' + s.coins + ' coins', text: 'Pick up coins around campus and win matches to unlock skins.', options: opts });
  }

  // ---------- story ----------
  hud() {
    const s = this.g.s, i = CHAPTERS.findIndex((_, k) => !s.story.done[k]);
    const coin = '<b>' + s.coins + '</b> coins';
    if (this.match) return coin + ' · Match ' + this.match.score + '-' + this.match.opp + ' · ' + Math.max(0, Math.ceil(this.match.time)) + 's';
    return i < 0 ? coin + ' · Story complete!' : coin + ' · ' + (i + 1) + '/4 ' + CHAPTERS[i].title + ' ' + CHAPTERS[i].val(s) + '/' + CHAPTERS[i].max;
  }
  storyMenu() {
    const s = this.g.s;
    this.g.ui.menu({ title: 'Story mode: The Golden Boot', text: CHAPTERS.map((c, i) => (s.story.done[i] ? '✔ ' : '• ') + c.title + ' - ' + c.goal + ' (' + c.val(s) + '/' + c.max + ') Reward: ' + c.reward).join('\n\n'),
      options: [{ label: 'Skins shop', run: () => this.skinMenu(() => this.storyMenu()) }, { label: 'Close', run: () => {} }] });
  }

  // ---------- football ----------
  startMatch() {
    const g = this.g, s = g.s;
    if (s.energy < 25) { g.toast('Too tired to play a match.'); return; }
    g.mod('energy', -15); g.mod('stress', -15);
    if (!this.ball) {
      this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), new THREE.MeshLambertMaterial({ color: '#ffffff' })); this.root.add(this.ball);
      const red = () => { const h = makeHuman({ shirt: '#dc2626', pants: '#111827' }); this.root.add(h); return h; };
      this.def = [red(), red()]; this.keeper = makeHuman({ shirt: '#facc15', pants: '#111827' }); this.root.add(this.keeper);
    }
    this.match = { time: 120, score: 0, opp: 0, pause: 1.5 };
    this.kickoff(); this.player.setPosition(-62, -86, Math.PI / 2);
    [this.ball, this.keeper, ...this.def].forEach((m) => { m.visible = true; });
    g.toast('Kick off! Walk into the ball to dribble, tap Shoot to kick.', 'good');
  }
  kickoff() {
    const b = this.ball; b.position.set(-50, 0.4, PITCH.cz); b.userData.v = new THREE.Vector3();
    this.def[0].position.set(-42, 0, -91); this.def[1].position.set(-42, 0, -81); this.keeper.position.set(-22.5, 0, PITCH.cz);
    this.match.pause = 1;
  }
  shoot() {
    if (!this.match || this.match.pause > 0) return;
    const p = this.player.pos, b = this.ball, y = this.player.mesh.rotation.y;
    if (Math.hypot(b.position.x - p.x, b.position.z - p.z) > 2) return;
    let dx = Math.sin(y), dz = Math.cos(y);
    const ax = PITCH.x1 - p.x, az = PITCH.cz - p.z, al = Math.hypot(ax, az) || 1;
    dx = dx * 0.7 + ax / al * 0.3; dz = dz * 0.7 + az / al * 0.3; const l = Math.hypot(dx, dz) || 1;
    b.userData.v.set(dx / l * 26, 0, dz / l * 26);
  }
  endMatch(msg) {
    const g = this.g, m = this.match; if (!m) return;
    const win = m.score > m.opp, bonus = win ? 30 : m.score === m.opp ? 10 : 0, earn = m.score * 10 + bonus;
    g.s.coins += earn; g.s.coinTotal += earn;
    g.toast((msg || (win ? 'You won ' : m.score === m.opp ? 'Draw ' : 'You lost ')) + m.score + '-' + m.opp + '. You earned ' + earn + ' coins.', win ? 'good' : 'info');
    this.match = null; [this.ball, this.keeper, ...this.def].forEach((o) => { o.visible = false; });
  }
  playMatch(dt) {
    const m = this.match, b = this.ball, v = b.userData.v, p = this.player.pos;
    if (Math.hypot(p.x + 50, p.z - PITCH.cz) > 48) { this.endMatch('You left the pitch. '); return; }
    if (m.pause > 0) { m.pause -= dt; return; }
    m.time -= dt; if (m.time <= 0) { this.endMatch(); return; }
    const d = (o) => Math.hypot(o.position.x - b.position.x, o.position.z - b.position.z);
    const pd = Math.hypot(p.x - b.position.x, p.z - b.position.z);
    const pv = this.pv || { x: 0, z: 0 };
    // players: the closest one controls the ball
    const nearDef = Math.min(d(this.def[0]), d(this.def[1]));
    if (pd < 1.1 && pd <= nearDef && Math.hypot(pv.x, pv.z) > 0.8) { v.x = pv.x * 1.2; v.z = pv.z * 1.2; }
    this.def.forEach((o, i) => {
      const chase = d(o) < 22 ? b.position : { x: -42, z: i ? -80 : -92 };
      const dx = chase.x - o.position.x, dz = chase.z - o.position.z, l = Math.hypot(dx, dz);
      if (l > 0.6) { o.position.x += dx / l * 4 * dt; o.position.z += dz / l * 4 * dt; o.rotation.y = Math.atan2(dx, dz); animateHuman(o, 4 * dt, true); } else animateHuman(o, 0, false);
      if (d(o) < 1.1 && pd > 1.1) { const gx = PITCH.x0 - o.position.x, gz = PITCH.cz - o.position.z, gl = Math.hypot(gx, gz); v.x = gx / gl * (o.position.x < -62 ? 18 : 7); v.z = gz / gl * (o.position.x < -62 ? 18 : 7); }
    });
    const k = this.keeper, kz = Math.max(-88.6, Math.min(-83.4, b.position.x > -48 ? b.position.z : PITCH.cz)), kd = kz - k.position.z;
    k.position.z += Math.sign(kd) * Math.min(Math.abs(kd), 4.2 * dt); animateHuman(k, Math.abs(kd) > 0.1 ? 4 * dt : 0, Math.abs(kd) > 0.1); k.rotation.y = -Math.PI / 2;
    if (d(k) < 1.3 && v.x > 0) { v.x = -Math.abs(v.x) * 0.6; v.z += (Math.random() - 0.5) * 8; }
    b.position.x += v.x * dt; b.position.z += v.z * dt; const f = Math.pow(0.3, dt); v.x *= f; v.z *= f;
    const inMouth = Math.abs(b.position.z - PITCH.cz) < 3;
    if (b.position.x > PITCH.x1 && inMouth) { m.score++; this.g.s.goals++; this.g.toast('GOAL! ' + m.score + '-' + m.opp, 'good'); this.kickoff(); return; }
    if (b.position.x < PITCH.x0 && inMouth) { m.opp++; this.g.toast('Reds score. ' + m.score + '-' + m.opp); this.kickoff(); return; }
    if (b.position.x > PITCH.x1 || b.position.x < PITCH.x0) { b.position.x = Math.max(PITCH.x0, Math.min(PITCH.x1, b.position.x)); v.x *= -0.5; }
    if (b.position.z > PITCH.z1 || b.position.z < PITCH.z0) { b.position.z = Math.max(PITCH.z0, Math.min(PITCH.z1, b.position.z)); v.z *= -0.6; }
  }

  update(dt, inRoom) {
    const g = this.g; if (!g) return; const s = g.s, p = this.player.pos; this.t += dt; this.sec += dt;
    this.root.visible = !inRoom;
    if (this.last) this.pv = { x: (p.x - this.last.x) / Math.max(dt, 0.001), z: (p.z - this.last.z) / Math.max(dt, 0.001) };
    this.last = { x: p.x, z: p.z };
    if (inRoom) { if (this.match) this.endMatch('You left the pitch. '); return; }
    if (s.coinDay !== dayOf(s)) this.resetCoins();
    this.coins.forEach((c) => {
      const hide = !!s.taken[c.userData.i]; c.visible = !hide; if (hide) return;
      c.rotation.z += dt * 3; c.position.y = 1.1 + Math.sin(this.t * 3 + c.userData.i) * 0.15;
      if (Math.hypot(c.position.x - p.x, c.position.z - p.z) < 1.8) { s.taken[c.userData.i] = 1; s.coins++; s.coinTotal++; g.toast('+1 coin', 'good'); }
    });
    this.books.forEach((b) => {
      b.rotation.y += dt * 2; b.position.y = 1.4 + Math.sin(this.t * 2) * 0.2;
      const got = s.story.books.includes(b.userData.id); b.visible = !got;
      if (!got && Math.hypot(b.position.x - p.x, b.position.z - p.z) < 2) { s.story.books.push(b.userData.id); s.coins += 5; s.coinTotal += 5; g.toast('You found a golden book! +5 coins', 'good'); }
    });
    if (this.match) this.playMatch(dt);
    if (this.sec > 1) { this.sec = 0; CHAPTERS.forEach((c, i) => { if (!s.story.done[i] && c.val(s) >= c.max) { s.story.done[i] = 1; c.give(s, g); g.toast('Chapter complete: ' + c.title + '! Reward: ' + c.reward, 'good'); } }); }
  }
}
