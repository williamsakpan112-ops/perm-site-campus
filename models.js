// Low-poly models built from boxes: people, cars, keke, bus. Needs Three.js only (no DOM).
import * as THREE from 'three';

const cache = new Map();
let pix = null;
export function mat(color, opts) {
  const k = color + (opts ? JSON.stringify(opts) : '');
  if (!cache.has(k)) cache.set(k, new THREE.MeshLambertMaterial(Object.assign({ color: new THREE.Color(color).offsetHSL(0, 0.08, 0.03) }, opts || {})));
  return cache.get(k);
}
// shiny paint and glass for vehicles
export function shiny(color, opts) {
  const k = 's' + color + (opts ? JSON.stringify(opts) : '');
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhongMaterial(Object.assign({ color, shininess: 90, specular: 0x666666 }, opts || {})));
  return cache.get(k);
}
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

export const SKINS = ['#5a3825', '#7b4a2e', '#3d2416', '#8d5a3b', '#a4693f', '#4a2d1c'];
export const HAIRS = ['#111111', '#1b1410', '#0d0d0d', '#2a1c14'];

const G = {};
const geo = (k, f) => G[k] || (G[k] = f());
export function makeHuman(o = {}) {
  const g = new THREE.Group();
  const skin = mat(o.skin || SKINS[0]), shirt = mat(o.shirt || '#ffffff'), pants = mat(o.pants || '#2b3a55'), hair = mat(o.hair || HAIRS[0]), shoe = mat('#1a1a1a'), dark = mat('#111111');
  const add = (geom, m, x, y, z, parent = g, sx = 1, sy = 1, sz = 1) => { const p = new THREE.Mesh(geom, m); p.position.set(x, y, z); p.scale.set(sx, sy, sz); parent.add(p); return p; };
  const cap = (r, l) => geo('cap' + r + l, () => new THREE.CapsuleGeometry(r, l, 4, 10));
  const legL = new THREE.Group(), legR = new THREE.Group();
  [[legL, -0.15], [legR, 0.15]].forEach(([p, x]) => { add(cap(0.125, 0.58), pants, 0, -0.42, 0, p); add(geo('shoe', () => new THREE.SphereGeometry(0.16, 10, 8)), shoe, 0, -0.84, 0.06, p, 1, 0.6, 1.5); p.position.set(x, 0.9, 0); g.add(p); });
  add(cap(0.3, 0.34), shirt, 0, 1.3, 0, g, 1.1, 1, 0.68);                       // torso
  add(geo('hip', () => new THREE.SphereGeometry(0.3, 12, 8)), pants, 0, 0.95, 0, g, 1.05, 0.55, 0.7);
  add(cap(0.09, 0.08), skin, 0, 1.78, 0);                                         // neck
  const armL = new THREE.Group(), armR = new THREE.Group();
  [[armL, -0.46], [armR, 0.46]].forEach(([p, x]) => { add(cap(0.085, 0.5), shirt, 0, -0.34, 0, p); add(geo('hand', () => new THREE.SphereGeometry(0.09, 8, 6)), skin, 0, -0.74, 0, p); p.position.set(x, 1.62, 0); g.add(p); });
  const head = add(geo('head', () => new THREE.SphereGeometry(0.26, 18, 14)), skin, 0, 2.02, 0, g, 0.95, 1.08, 1);
  const hairCap = add(geo('hcap', () => new THREE.SphereGeometry(0.275, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), hair, 0, 2.05, -0.01, g, 0.97, 1.08, 1.02);
  const eye = geo('eye', () => new THREE.SphereGeometry(0.035, 6, 6));
  [-0.09, 0.09].forEach((x) => add(eye, dark, x, 2.05, 0.235));
  add(geo('smile', () => new THREE.CapsuleGeometry(0.012, 0.09, 2, 4)), dark, 0, 1.94, 0.245, g, 1, 1, 0.5).rotation.z = Math.PI / 2;
  const style = o.style || (o.female ? 'long' : 'low');
  if (style === 'long') add(cap(0.2, 0.42), hair, 0, 1.85, -0.2, g, 1.25, 1, 0.8);
  if (style === 'braids') [-0.18, -0.06, 0.06, 0.18].forEach((x) => add(cap(0.045, 0.62), hair, x, 1.78, -0.24));
  if (style === 'dreads') [-0.26, 0.26, -0.13, 0.13].forEach((x) => add(cap(0.05, 0.36), hair, x, 1.95, -0.15));
  if (style === 'puff') add(geo('puff', () => new THREE.SphereGeometry(0.26, 12, 10)), hair, 0, 2.3, -0.04);
  if (style === 'tall') add(geo('tall', () => new THREE.CylinderGeometry(0.2, 0.24, 0.3, 12)), hair, 0, 2.36, 0);
  const cone = geo('skirt', () => new THREE.CylinderGeometry(0.3, 0.5, 1, 14, 1, true));
  if (o.skirt) add(cone, pants, 0, o.long ? 0.55 : 0.7, 0, g, 1, o.long ? 0.8 : 0.45, 0.8);
  else if (o.long) add(cone, shirt, 0, 0.7, 0, g, 1, 0.5, 0.8);
  const gold = mat('#ffc400');
  if (o.acc === 'cape') add(new THREE.PlaneGeometry(0.72, 1.05), mat('#dc2626', { side: THREE.DoubleSide }), 0, 1.2, -0.27);
  if (o.acc === 'crown') { add(new THREE.CylinderGeometry(0.25, 0.22, 0.14, 12), gold, 0, 2.36, 0); [0, 1, 2, 3, 4].forEach((i) => add(new THREE.ConeGeometry(0.05, 0.16, 5), gold, Math.sin(i * 1.26) * 0.2, 2.5, Math.cos(i * 1.26) * 0.2)); }
  if (o.acc === 'antenna') { add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), mat('#64748b'), 0, 2.5, 0); add(new THREE.SphereGeometry(0.08, 8, 6), mat('#ef4444'), 0, 2.74, 0); }
  if (o.acc === 'helmet') add(new THREE.SphereGeometry(0.4, 16, 12), mat('#bfe6ff', { transparent: true, opacity: 0.35 }), 0, 2.03, 0);
  if (o.acc === 'headband') add(new THREE.TorusGeometry(0.27, 0.03, 6, 16), mat('#ef4444'), 0, 2.15, 0).rotation.x = Math.PI / 2;
  if (o.acc === 'hat') { add(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 16), mat('#92400e'), 0, 2.3, 0); add(new THREE.CylinderGeometry(0.25, 0.28, 0.22, 12), mat('#92400e'), 0, 2.42, 0); }
  if (o.bag && o.hand) add(cap(0.09, 0.18), mat(o.bag), 0.62, 0.85, 0.02);
  else if (o.bag) add(cap(0.2, 0.2), mat(o.bag), 0, 1.35, -0.28, g, 1, 1, 0.55);
  const buckets = new THREE.Group();
  [-0.58, 0.58].forEach((x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 8), mat('#2c6fb5')); b.position.set(x, 0.55, 0.1); buckets.add(b); });
  buckets.visible = false; g.add(buckets);
  g.userData = { legL, legR, armL, armR, buckets, phase: 0 };
  g.scale.setScalar(0.92);
  return g;
}
export function animateHuman(g, dist, moving) {
  const u = g.userData;
  if (moving) u.phase += dist * 2.4; else u.phase *= 0.8;
  const a = moving ? 0.8 : 0.05;
  u.legL.rotation.x = Math.sin(u.phase) * a; u.legR.rotation.x = -Math.sin(u.phase) * a;
  const carrying = u.buckets.visible;
  u.armL.rotation.x = carrying ? 0 : -Math.sin(u.phase) * a * 0.7;
  u.armR.rotation.x = carrying ? 0 : Math.sin(u.phase) * a * 0.7;
}

export function makeCar(color = '#c0392b') {
  const g = new THREE.Group(), paint = shiny(color), glass = shiny('#1d2b3a', { shininess: 140 });
  const body = new THREE.Mesh(geo('carBody', () => new THREE.CapsuleGeometry(0.9, 2.5, 6, 16)), paint); body.rotation.x = Math.PI / 2; body.scale.set(1.1, 1, 0.55); body.position.y = 0.72; g.add(body);
  const cab = new THREE.Mesh(geo('carCab', () => new THREE.SphereGeometry(1, 16, 12)), glass); cab.scale.set(0.88, 0.48, 1.25); cab.position.set(0, 1.17, -0.2); g.add(cab);
  const roof = new THREE.Mesh(geo('carRoof', () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), paint); roof.scale.set(0.9, 0.3, 1.1); roof.position.set(0, 1.45, -0.25); g.add(roof);
  const wheels = [];
  [[-1.02, 1.4], [1.02, 1.4], [-1.02, -1.4], [1.02, -1.4]].forEach(([x, z]) => {
    const w = new THREE.Mesh(geo('wheel', () => new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16)), mat('#15171a')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w); wheels.push(w);
    const hub = new THREE.Mesh(geo('hub', () => new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10)), shiny('#c9ced6')); hub.rotation.z = Math.PI / 2; hub.position.set(x, 0.42, z); g.add(hub);
  });
  [-0.6, 0.6].forEach((x) => { const l = new THREE.Mesh(geo('lamp', () => new THREE.SphereGeometry(0.15, 8, 6)), mat('#fff7c2', { emissive: '#ffe58a' })); l.position.set(x, 0.85, 2.15); g.add(l); const t = new THREE.Mesh(geo('lamp', () => new THREE.SphereGeometry(0.15, 8, 6)), mat('#b91c1c', { emissive: '#7f1d1d' })); t.position.set(x, 0.85, -2.15); g.add(t); });
  g.userData.wheels = wheels;
  return g;
}
export function makeKeke() {
  const g = new THREE.Group();
  const body = box(1.5, 0.9, 2.4, mat('#f2c230')); body.position.set(0, 0.9, 0); g.add(body);
  const roof = box(1.6, 0.12, 2.6, mat('#1d1d1d')); roof.position.set(0, 1.8, 0); g.add(roof);
  [[-0.7, -0.9], [0.7, -0.9]].forEach(([x, z]) => { const p = box(0.08, 0.9, 0.08, mat('#1d1d1d')); p.position.set(x, 1.35, z); g.add(p); });
  [[-0.75, -0.9], [0.75, -0.9], [0, 1.3]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 10), mat('#111')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.33, z); g.add(w); });
  return g;
}
export function makeBus() {
  const g = new THREE.Group();
  const body = box(2.6, 2.4, 9, mat('#2a6fb8')); body.position.y = 1.7; g.add(body);
  const stripe = box(2.62, 0.4, 9.02, mat('#f59e0b')); stripe.position.y = 1.6; g.add(stripe);
  const win = box(2.64, 0.8, 7.6, mat('#bcd6ea')); win.position.y = 2.3; g.add(win);
  [[-1.2, 3], [1.2, 3], [-1.2, -3], [1.2, -3]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), mat('#111')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); });
  return g;
}
