// Ambient traffic: shuttle bus, kekes and cars driving along the roads. Visual only.
import * as THREE from 'three';
import { makeBus, makeKeke, makeCar } from './models.js?v=10';

export class Traffic {
  constructor(scene) {
    this.items = [];
    const add = (mesh, pts, speed, pingpong, hours) => {
      scene.add(mesh); mesh.position.set(pts[0][0], 0, pts[0][1]);
      const [half, wide] = speed === 9 ? [4.5, 1.4] : speed < 12 ? [1.65, 0.9] : [2.25, 1.15];
      this.items.push({ mesh, pts, i: 1, dir: 1, speed, pingpong, hours, half, wide, cur: speed });
    };
    add(makeBus(), [[-98, -58], [98, -58], [98, 58], [-98, 58]], 9, false, [6.5, 18.5]);
    add(makeKeke(), [[-96, 2], [96, 2]], 11, true);
    add(makeKeke(), [[2, -96], [2, 96]], 10, true);
    add(makeKeke(), [[-96, 62], [96, 62]], 10, true);
    add(makeCar('#c0392b'), [[-2, 96], [-2, -96]], 12, true);
    add(makeCar('#2563eb'), [[96, -2], [-96, -2]], 12, true);
    add(makeCar('#e5e7eb'), [[-98, -62], [98, -62]], 12, true);
  }
  // the vehicle covering this spot, if any
  at(x, z, pad = 0.35) {
    return this.items.find((it) => {
      if (!it.mesh.visible) return false;
      const m = it.mesh, s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y), dx = x - m.position.x, dz = z - m.position.z;
      return Math.abs(dx * s + dz * c) < it.half + pad && Math.abs(dx * c - dz * s) < it.wide + pad;
    });
  }
  // Final safety pass: anyone overlapping a vehicle is moved out to its side, so bodies never intersect.
  separate(people, extra = []) {
    const cars = this.items.filter((it) => it.mesh.visible).concat(extra);
    people.forEach((p) => cars.forEach((it) => {
      const m = it.mesh, s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y), dx = p.x - m.position.x, dz = p.z - m.position.z;
      const f = dx * s + dz * c, l = dx * c - dz * s, pad = p.pad || 0.55;
      if (Math.abs(f) >= it.half + pad || Math.abs(l) >= it.wide + pad) return;
      const out = (l < 0 ? -1 : 1) * (it.wide + pad);
      p.x = m.position.x + s * f + c * out; p.z = m.position.z + c * f - s * out;
      if (p.apply) p.apply(p.x, p.z);
    }));
  }
  update(dt, hour, people = [], onHit) {
    this.items.forEach((it) => {
      if (it.hours) { const on = hour >= it.hours[0] && hour < it.hours[1]; it.mesh.visible = on; if (!on) return; }
      const q = it.pts[it.i], m = it.mesh;
      const dx = q[0] - m.position.x, dz = q[1] - m.position.z, d = Math.hypot(dx, dz);
      const ux = d ? dx / d : 0, uz = d ? dz / d : 0;
      let gap = Infinity, who = null;                 // nearest person in this lane, measured from the front bumper
      people.forEach((p) => {
        const ax = p.x - m.position.x, az = p.z - m.position.z, f = ax * ux + az * uz;
        if (f > 0 && Math.abs(ax * uz - az * ux) < it.wide + 0.4 && f - it.half - 0.45 < gap) { gap = f - it.half - 0.45; who = p; }
      });
      const inside = (o, x, z) => { const om = o.mesh, s = Math.sin(om.rotation.y), c = Math.cos(om.rotation.y), ax = x - om.position.x, az = z - om.position.z; return Math.abs(ax * s + az * c) < o.half + 0.3 && Math.abs(ax * c - az * s) < o.wide + it.wide; };
      const sees = (a, b) => [0.5, 1.8, 3.2].some((k) => inside(b, a.mesh.position.x + Math.sin(a.mesh.rotation.y) * (a.half + k), a.mesh.position.z + Math.cos(a.mesh.rotation.y) * (a.half + k)));
      const queued = this.items.some((o, j) => o !== it && o.mesh.visible && sees(it, o) && (!sees(o, it) || j < this.items.indexOf(it)));
      if (who && who.npc && gap < 1.5) {              // whoever blocks the road steps out of the lane
        const side = (who.x - m.position.x) * uz - (who.z - m.position.z) * ux >= 0 ? 1 : -1, n = who.npc;
        n.x += uz * side * 3 * dt; n.z -= ux * side * 3 * dt; n.home0 = { x: n.x, z: n.z }; n.stroll = null; n.mesh.position.set(n.x, 0, n.z);
      }
      it.cur = gap < 3.5 ? Math.max(gap > 0.05 ? 2 : 0, it.cur - 14 * dt) : Math.min(it.speed, it.cur + 6 * dt);
      let v = it.cur * dt;
      if (queued) { v = 0; it.cur = 0; }
      if (who && v >= gap) {                          // contact: stop dead, never drive through
        if (it.cur > 3 && onHit) onHit(who, it.cur);
        v = Math.max(0, gap); it.cur = 0;
      }
      if (d <= v) {
        m.position.x = q[0]; m.position.z = q[1];
        if (it.pingpong) { if (it.i + it.dir < 0 || it.i + it.dir >= it.pts.length) it.dir *= -1; it.i += it.dir; }
        else it.i = (it.i + 1) % it.pts.length;
      } else {
        m.position.x += dx / d * v; m.position.z += dz / d * v;
        m.rotation.y = Math.atan2(dx, dz);
      }
    });
  }
}
