// Drivable, ownable cars: enter and exit, accelerate, brake, reverse, steer, park, buy.
import * as THREE from 'three';
import { makeCar } from './models.js?v=11';
import { BOUNDS } from './data.js?v=11';

export const CARS = {
  starlet: { name: 'Used Toyota Starlet', price: 60000, color: '#2563eb', top: 17, acc: 7, brake: 16 },
  corolla: { name: 'Toyota Corolla', price: 150000, color: '#e5e7eb', top: 23, acc: 9, brake: 18 },
  coupe: { name: 'Sports Coupe', price: 400000, color: '#dc2626', top: 31, acc: 12, brake: 22 }
};
const LOT = { x: 96, z: 106, r: 36 };
const L = 4.4, W = 2.1;

export class Vehicles {
  constructor(scene, player, world, traffic) { Object.assign(this, { scene, player, world, traffic, g: null, cars: [], cur: null }); this.root = new THREE.Group(); scene.add(this.root); this.markings(); }
  markings() {
    const line = new THREE.MeshLambertMaterial({ color: '#f4f4f0' });
    for (let i = 0; i <= 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 5), line); m.position.set(84 + i * 8, 0.1, 106); this.scene.add(m); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(48, 0.02, 0.2), line); bar.position.set(108, 0.1, 103.3); this.scene.add(bar);
  }
  attach(g) {
    this.g = g; this.cur = null; this.root.clear(); this.cars = [];
    (g.s.cars || (g.s.cars = [])).forEach((c) => this.spawn(c));
  }
  spawn(c) {
    const T = CARS[c.type], mesh = makeCar(T.color); mesh.position.set(c.x, 0, c.z); mesh.rotation.y = c.h; mesh.traverse((o) => { o.castShadow = !!this.shadows; });
    this.root.add(mesh);
    const car = { data: c, mesh, v: 0, steer: 0, col: null, T }; this.cars.push(car); this.park(car); return car;
  }
  park(car) {   // a parked car is solid for walking players
    const c = car.data, s = Math.abs(Math.sin(c.h)), k = Math.abs(Math.cos(c.h)), hw = (W * k + L * s) / 2 + 0.3, hd = (W * s + L * k) / 2 + 0.3;
    car.col = { minX: c.x - hw, maxX: c.x + hw, minZ: c.z - hd, maxZ: c.z + hd, car }; this.world.colliders.push(car.col);
  }
  unpark(car) { const i = this.world.colliders.indexOf(car.col); if (i >= 0) this.world.colliders.splice(i, 1); car.col = null; }
  get driving() { return !!this.cur; }
  nearCar(r = 4.5) { const p = this.player.pos; return this.cars.find((c) => Math.hypot(c.data.x - p.x, c.data.z - p.z) < r); }
  nearLot() { const p = this.player.pos; return Math.hypot(p.x - LOT.x, p.z - LOT.z) < LOT.r; }
  bodies() { return this.cars.map((c) => ({ mesh: c.mesh, half: L / 2, wide: W / 2 })); }

  // ---- buying ----
  market(g) {
    const s = g.s;
    g.ui.menu({ title: 'Car Market', text: 'Buy a car and park it in the campus parking lot. Walk up to it and tap Drive.', options: Object.entries(CARS).map(([id, T]) => ({
      label: T.name + ' - ₦' + T.price.toLocaleString(), run: () => {
        if (!g.pay(T.price)) { g.toast('You cannot afford that.'); return; }
        const spot = this.freeSpot(); if (!spot) { g.toast('The parking lot is full.'); return; }
        const c = { type: id, x: spot[0], z: spot[1], h: Math.PI / 2 }; s.cars.push(c); this.spawn(c); g.toast('You bought a ' + T.name + '! It is parked in the lot.', 'good');
      } })).concat([{ label: 'Leave', run: () => {} }]) });
  }
  freeSpot() {
    for (let i = 0; i < 6; i++) { const x = 88 + i * 8, z = 106; if (!this.cars.some((c) => Math.hypot(c.data.x - x, c.data.z - z) < 4) && !this.hit(x, z, 0)) return [x, z]; }
    return null;
  }

  // ---- enter, drive, exit ----
  enter(car) {
    if (this.cur) return; this.unpark(car); this.cur = car; car.v = 0;
    this.player.mesh.visible = false; this.player.driving = true;
    this.g.toast('Driving: stick up = go, down = brake and reverse, left/right = steer. Tap Exit to park.', 'info');
  }
  exit() {
    const car = this.cur; if (!car) return; const d = car.data, p = this.player.pos;
    const rx = Math.cos(d.h), rz = -Math.sin(d.h), fx = Math.sin(d.h), fz = Math.cos(d.h);
    const spots = [[-rx * 2.4, -rz * 2.4], [rx * 2.4, rz * 2.4], [-fx * 3.6, -fz * 3.6], [fx * 3.6, fz * 3.6]];
    const ok = spots.find(([a, b]) => !this.player.blocked(d.x + a, d.z + b)) || spots[0];
    p.set(d.x + ok[0], 0, d.z + ok[1]); this.player.mesh.rotation.y = d.h; this.player.mesh.visible = true; this.player.driving = false;
    car.v = 0; this.park(car); this.cur = null;
    this.g.toast(Math.hypot(d.x - LOT.x, d.z - LOT.z) < LOT.r ? 'Parked in the campus parking lot.' : 'Car parked.', 'good');
  }
  hit(x, z, pad = 0.2) {
    const c = this.world.colliders, B = BOUNDS;
    if (x < B.x0 + 2 || x > B.x1 - 2 || z < B.z0 + 2 || z > B.z1 - 2) return true;
    for (let i = 0; i < c.length; i++) { const b = c[i]; if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return true; }
    return !!(this.traffic && this.traffic.at(x, z, 0.1));
  }
  update(dt, input, npcs) {
    const car = this.cur; if (!car) return null; const d = car.data, T = car.T, thr = input.mz, st = input.mx;
    let v = car.v;
    if (thr > 0.1) v += (v < 0 ? T.brake : T.acc) * thr * dt; else if (thr < -0.1) v -= (v > 0 ? T.brake : T.acc * 0.6) * -thr * dt;
    else v -= Math.sign(v) * Math.min(Math.abs(v), 3.5 * dt);
    v = Math.max(-6, Math.min(T.top, v));
    car.steer += (st * 0.6 / (1 + Math.abs(v) / 9) - car.steer) * Math.min(1, dt * 8);
    const h = d.h + (v / 3) * Math.tan(car.steer) * dt, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
    const nx = d.x + fx * v * dt, nz = d.z + fz * v * dt;
    const pts = [[0, 2.2], [0, -2.2], [0.95, 1.9], [-0.95, 1.9], [0.95, -1.9], [-0.95, -1.9], [0.95, 0], [-0.95, 0]];
    if (pts.some(([a, b]) => this.hit(nx + rx * a + fx * b, nz + rz * a + fz * b))) { if (Math.abs(v) > 9) this.g.toast('Crash!', 'bad'); v = -v * 0.25; }
    else { d.x = nx; d.z = nz; d.h = h; }
    car.v = v; car.mesh.position.set(d.x, 0, d.z); car.mesh.rotation.y = d.h; car.mesh.rotation.z = -car.steer * v * 0.004;
    (car.mesh.userData.wheels || []).forEach((w) => { w.rotation.x += v * dt * 2.4; });
    if (Math.abs(v) > 3) npcs.list.forEach((n) => {
      if (!n.mesh.visible || n.driving || (this.g.s.casualties || {})[n.id]) return;
      const ax = n.x - d.x, az = n.z - d.z;
      if (Math.abs(ax * fx + az * fz) < L / 2 + 0.4 && Math.abs(ax * rx + az * rz) < W / 2 + 0.4) npcs.hit(n, Math.abs(v));
    });
    const p = this.player, c = p.cam; p.pos.set(d.x, 0, d.z);
    let dy = d.h + Math.PI - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw += dy * Math.min(1, dt * 2.5);
    c.dist += (14 - c.dist) * Math.min(1, dt * 2); c.pitch += (0.32 - c.pitch) * Math.min(1, dt * 2);
    return { x: d.x, z: d.z, v };
  }
  hud() { return this.cur ? 'Speed <b>' + Math.round(Math.abs(this.cur.v) * 3.6) + '</b> km/h' : ''; }
  asPeople() { return this.cur ? [0, 1.6, -1.6].map((o) => ({ x: this.cur.data.x + Math.sin(this.cur.data.h) * o, z: this.cur.data.z + Math.cos(this.cur.data.h) * o, car: true })) : []; }
}
