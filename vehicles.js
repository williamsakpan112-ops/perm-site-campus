// Ambient traffic: shuttle bus, kekes and cars driving along the roads. Visual only.
import * as THREE from 'three';
import { makeBus, makeKeke, makeCar } from './models.js';

export class Traffic {
  constructor(scene) {
    this.items = [];
    const add = (mesh, pts, speed, pingpong, hours) => {
      scene.add(mesh); mesh.position.set(pts[0][0], 0, pts[0][1]);
      this.items.push({ mesh, pts, i: 1, dir: 1, speed, pingpong, hours });
    };
    add(makeBus(), [[-98, -58], [98, -58], [98, 58], [-98, 58]], 9, false, [6.5, 18.5]);
    add(makeKeke(), [[-96, 2], [96, 2]], 11, true);
    add(makeKeke(), [[2, -96], [2, 96]], 10, true);
    add(makeKeke(), [[-96, 62], [96, 62]], 10, true);
    add(makeCar('#c0392b'), [[-2, 96], [-2, -96]], 12, true);
    add(makeCar('#2563eb'), [[96, -2], [-96, -2]], 12, true);
    add(makeCar('#e5e7eb'), [[-98, -62], [98, -62]], 12, true);
  }
  update(dt, hour) {
    this.items.forEach((it) => {
      if (it.hours) { const on = hour >= it.hours[0] && hour < it.hours[1]; it.mesh.visible = on; if (!on) return; }
      const q = it.pts[it.i], m = it.mesh;
      const dx = q[0] - m.position.x, dz = q[1] - m.position.z, d = Math.hypot(dx, dz), v = it.speed * dt;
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
