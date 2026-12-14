// Low-poly models built from boxes: people, cars, keke, bus. Needs Three.js only (no DOM).
import * as THREE from 'three';

const cache = new Map();
let pix = null;
function pixelTex() {   // 8x8 noise, nearest-neighbour: the chunky Minecraft look
  if (pix !== null) return pix;
  pix = false;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d');
    if (x) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 205 + Math.floor(Math.random() * 50); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(i, j, 1, 1); }
      pix = new THREE.CanvasTexture(c); pix.magFilter = pix.minFilter = THREE.NearestFilter; pix.generateMipmaps = false; pix.colorSpace = THREE.SRGBColorSpace; }
  } catch (e) { pix = false; }
  return pix;
}
export function mat(color, opts) {
  const k = color + (opts ? JSON.stringify(opts) : '');
  if (!cache.has(k)) cache.set(k, new THREE.MeshLambertMaterial(Object.assign({ color }, pixelTex() ? { map: pixelTex() } : {}, opts || {})));
  return cache.get(k);
}
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

export const SKINS = ['#5a3825', '#7b4a2e', '#3d2416', '#8d5a3b', '#a4693f', '#4a2d1c'];
export const HAIRS = ['#111111', '#1b1410', '#0d0d0d', '#2a1c14'];

export function makeHuman(o = {}) {
  const g = new THREE.Group();
  const skin = mat(o.skin || SKINS[0]);
  const shirt = mat(o.shirt || '#ffffff'), pants = mat(o.pants || '#2b3a55'), hair = mat(o.hair || HAIRS[0]);
  const legL = new THREE.Group(), legR = new THREE.Group();
  [[legL, -0.17], [legR, 0.17]].forEach(([p, x]) => { const m = box(0.3, 0.85, 0.32, pants); m.position.y = -0.42; p.add(m); p.position.set(x, 0.88, 0); g.add(p); });
  const torso = box(0.74, 0.82, 0.4, shirt); torso.position.y = 1.3; g.add(torso);
  const armL = new THREE.Group(), armR = new THREE.Group();
  [[armL, -0.5], [armR, 0.5]].forEach(([p, x]) => {
    const m = box(0.2, 0.72, 0.22, shirt); m.position.y = -0.34; p.add(m);
    const hand = box(0.18, 0.18, 0.2, skin); hand.position.y = -0.78; p.add(hand);
    p.position.set(x, 1.66, 0); g.add(p);
  });
  const head = box(0.52, 0.52, 0.52, skin); head.position.y = 2.02; g.add(head);
  const cap = box(0.55, 0.18, 0.55, hair); cap.position.y = 2.24; g.add(cap);
  if (o.female) { const h = box(0.56, 0.55, 0.16, hair); h.position.set(0, 1.9, -0.31); g.add(h); }
  if (o.skirt) { const k = box(0.8, 0.45, 0.48, pants); k.position.y = 0.72; g.add(k); }
  if (o.tall) { const t = box(0.4, 0.3, 0.4, hair); t.position.y = 2.45; g.add(t); }
  if (o.bag) { const b = box(0.5, 0.6, 0.22, mat(o.bag)); b.position.set(0, 1.35, -0.3); g.add(b); }
  const buckets = new THREE.Group();
  [-0.58, 0.58].forEach((x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 8), mat('#2c6fb5')); b.position.set(x, 0.55, 0.1); buckets.add(b); });
  buckets.visible = false; g.add(buckets);
  g.userData = { legL, legR, armL, armR, buckets, phase: 0 };
  g.scale.setScalar(o.scale || 0.86);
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
  const g = new THREE.Group();
  const body = box(2.1, 0.8, 4.4, mat(color)); body.position.y = 0.7; g.add(body);
  const cab = box(1.8, 0.7, 2.2, mat('#aab7c4')); cab.position.set(0, 1.4, -0.2); g.add(cab);
  [[-1.0, 1.4], [1.0, 1.4], [-1.0, -1.4], [1.0, -1.4]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), mat('#111')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.4, z); g.add(w); });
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
