// Walkable 3D rooms. Each building opens into a blocky room far away from the campus; the old menu opens at its counter/bed.
import * as THREE from 'three';
import { mat, makeHuman, animateHuman, SKINS } from './models.js?v=10';
export const IX = 1000, HX = 11, HZ = 7;
const PAL = { hostel: ['#c9b48a', '#e8dcc0'], vip: ['#8a7a9a', '#e6e0ee'], lt: ['#9aa7b5', '#dfe6ee'], library: ['#8a6a4a', '#d8c8a8'], clinic: ['#cfe3e8', '#f2f8fa'], bank: ['#a0b08a', '#e4ecd8'], canteen: ['#d7a76a', '#f4e2c0'] };
const box = (w, h, d, c, x, y, z, grp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); grp.add(m); return m; };

export function buildInterior(scene, poi) {
  const g = new THREE.Group(), cols = [], hot = [], seats = [], walkers = [];
  const [fl, wl] = PAL[poi.kind] || ['#b8b0a0', '#ece6da'];
  box(HX * 2 + 1, 0.4, HZ * 2 + 1, fl, IX, -0.2, 0, g);
  box(HX * 2 + 1, 0.4, HZ * 2 + 1, '#6b7280', IX, 5.2, 0, g);
  box(HX * 2 + 1, 5, 0.5, wl, IX, 2.5, -HZ - 0.25, g);
  box(0.5, 5, HZ * 2 + 1, wl, IX - HX - 0.25, 2.5, 0, g); box(0.5, 5, HZ * 2 + 1, wl, IX + HX + 0.25, 2.5, 0, g);
  box(HX - 1.5, 5, 0.5, wl, IX - (HX + 1.5) / 2 - 0.25 + 0.5, 2.5, HZ + 0.25, g); box(HX - 1.5, 5, 0.5, wl, IX + (HX + 1.5) / 2 + 0.25 - 0.5, 2.5, HZ + 0.25, g);
  box(3, 1, 0.5, wl, IX, 4.5, HZ + 0.25, g);
  box(3, 0.1, 0.8, '#ef4444', IX, 0.02, HZ - 0.2, g);              // door mat
  const furn = (w, h, d, c, x, z) => { box(w, h, d, c, IX + x, h / 2, z, g); cols.push({ minX: IX + x - w / 2 - 0.5, maxX: IX + x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 }); };
  if (poi.kind === 'hostel' || poi.kind === 'vip') {
    furn(2.2, 0.8, 4.2, '#3b82f6', -7.5, -4.5); furn(2.2, 0.8, 4.2, '#ef4444', 7.5, -4.5);
    furn(2, 3.2, 1.2, '#7c5a36', -3, -6.2); furn(3, 1.1, 1.4, '#a47a4a', 3.5, -6.2);
    hot.push({ x: IX - 7.5, z: -1.8, r: 3.2, label: 'Your room' });
  } else if (poi.kind === 'lt') {
    for (let r = 0; r < 3; r++) furn(14, 0.9, 1.2, '#8a5a2b', 0, -1 - r * 2.3);
    furn(5, 1.1, 1.4, '#374151', 0, -6.2); hot.push({ x: IX, z: 0.6, r: 4, label: poi.name });
  } else if (poi.kind === 'shop' || poi.kind === 'canteen') {
    const person = (x, z, shirt, i, yaw = 0) => { const p = makeHuman({ skin: SKINS[i % SKINS.length], shirt, female: i % 2 === 1 }); p.position.set(IX + x, 0, z); p.rotation.y = yaw; g.add(p); return p; };
    furn(7, 1.1, 1.2, '#6b4423', 0, -3.5); person(0, -5, '#16a34a', 1);
    const C = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#f2f2f2', '#7c3aed'];
    if (poi.kind === 'shop') {
      const shelf = (x, z, w) => { furn(w, 0.2, 0.9, '#7c5a36', x, z); [0.7, 1.6, 2.5].forEach((y, r) => { box(w, 0.1, 0.9, '#a47a4a', IX + x, y, z, g); for (let k = 0; k < w * 2 - 1; k++) box(0.34, 0.3 + (k % 3) * 0.12, 0.4, C[(k + r) % 6], IX + x - w / 2 + 0.5 + k * 0.5, y + 0.25, z, g); }); };
      shelf(-7, -6.3, 6); shelf(7, -6.3, 6); shelf(-7, -1, 5); shelf(7, -1, 5); shelf(-7, 3, 5); shelf(7, 3, 5);
      for (let k = 0; k < 6; k++) box(0.8, 0.7, 0.8, k % 2 ? '#c9a46a' : '#e8e2c0', IX - 3 + k * 0.5 * (k % 2 ? 1 : -1), 0.35, -6.2, g);
    } else {
      [[-6, -2], [6, -2], [-6, 3], [6, 3]].forEach(([x, z], t) => {
        furn(2.2, 0.9, 1.4, '#a47a4a', x, z);
        [-1.7, 1.7].forEach((o, k) => { box(0.7, 0.55, 0.7, '#7c2d12', IX + x + o, 0.28, z, g); seats.push({ x: IX + x + o, z, y: 0.55, yaw: k ? -Math.PI / 2 : Math.PI / 2 }); box(0.5, 0.08, 0.5, '#f2f2f2', IX + x + o / 3, 0.95, z, g); box(0.3, 0.15, 0.3, C[(t + k) % 2], IX + x + o / 3, 1.05, z, g); });
        if (t < 3) { const d = person(x - 1.7, z, C[t], t, Math.PI / 2), u = d.userData; d.position.y = -0.2; u.legL.rotation.x = u.legR.rotation.x = -Math.PI / 2; }
      });
      [-2.5, -1, 0.5, 2.2].forEach((x, k) => box(0.8, 0.5, 0.8, k % 2 ? '#374151' : '#9ca3af', IX + x, 1.35, -3.5, g));
    }
    [[-3, 1], [3, 0], [0, 3]].forEach(([x, z], k) => walkers.push({ m: person(x, z, C[k + 2], k + 2), x: IX + x, z, t: k * 2, r: 2 }));
    hot.push({ x: IX, z: -1.6, r: 3.6, label: poi.name });
  } else {
    furn(9, 1.2, 1.4, '#6b4423', 0, -3.5); furn(2, 1, 4, '#9ca3af', -8, -1); furn(2, 1, 4, '#9ca3af', 8, -1);
    hot.push({ x: IX, z: -1.6, r: 3.6, label: poi.name });
  }
  const lamp = new THREE.PointLight('#fff4dd', 1.4, 40); lamp.position.set(IX, 4.4, 0); g.add(lamp);
  g.add(new THREE.AmbientLight('#ffffff', 0.9));
  scene.add(g);
  const tick = (dt) => walkers.forEach((w) => { w.t += dt * 0.6; const z = w.z + Math.sin(w.t) * w.r, d = z - w.m.position.z; w.m.position.z = z; w.m.rotation.y = d > 0 ? 0 : Math.PI; animateHuman(w.m, Math.abs(d), true); });
  return { seats, tick, group: g, colliders: cols, hot, bounds: { x0: IX - HX + 1, x1: IX + HX - 1, z0: -HZ + 1, z1: HZ - 0.4 }, exit: { x: IX, z: HZ - 1.2, r: 2.4 }, poi };
}
export function disposeInterior(scene, room) { if (room) scene.remove(room.group); }
