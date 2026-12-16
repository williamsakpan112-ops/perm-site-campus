// Builds the 3D campus: ground, roads, buildings, trees, lamps, props, pitch, puddles.
import * as THREE from 'three';
import { BUILDINGS, ROADS, ROAD_HALF, BOUNDS, OPEN_POIS } from './data.js?v=11';
import { POIS, roadDistance } from './nav.js?v=11';
import { mat, makeCar, makeKeke } from './models.js?v=11';
import { mulberry32 } from './util.js?v=11';

const hasDOM = (() => { try { if (typeof document === 'undefined') return false; const c = document.createElement('canvas'); return !!(c.getContext && c.getContext('2d')); } catch (e) { return false; } })();
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function facade(color, cols, rows, emissive) {
  const c = canvas(256, 256), x = c.getContext('2d');
  x.fillStyle = emissive ? '#000' : color; x.fillRect(0, 0, 256, 256);
  const cw = 256 / cols, rh = 256 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    x.fillStyle = emissive ? '#fff' : '#33465f';
    x.fillRect(i * cw + cw * 0.22, j * rh + rh * 0.25, cw * 0.56, rh * 0.5);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTexture(text) {
  const c = canvas(512, 96), x = c.getContext('2d');
  x.fillStyle = 'rgba(16,42,67,0.92)'; x.fillRect(0, 0, 512, 96);
  x.strokeStyle = '#F59E0B'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 44; x.font = '700 ' + size + 'px sans-serif';
  while (x.measureText(text).width > 470 && size > 18) { size -= 2; x.font = '700 ' + size + 'px sans-serif'; }
  x.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createWorld(scene) {
  const colliders = [], lampBulbs = [], buildingMats = [];
  const W = { colliders, floods: [], buildingMats, lamps: null, puddles: [], pitch: null };
  const addCol = (x, z, w, d, pad = 0.4) => colliders.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad });

  // ground
  const grain = (base, rep, amp) => { if (!hasDOM) return mat(base); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1800; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + Math.random() * amp + ')'; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t }); };
  const roadMat = grain('#3a3e45', 40, 0.12);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), grain('#5f8a48', 120, 0.1)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.x1 * 2, (BOUNDS.z1 - BOUNDS.z0)), grain('#6b9a4f', 90, 0.1)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.01; scene.add(lawn);

  // roads
  ROADS.forEach((r) => {
    const len = r.to - r.from, w = ROAD_HALF * 2;
    const m = r.a === 'h' ? box(len, 0.06, w, roadMat) : box(w, 0.06, len, roadMat);
    m.position.set(r.a === 'h' ? (r.from + r.to) / 2 : r.c, 0.04, r.a === 'h' ? r.c : (r.from + r.to) / 2);
    scene.add(m);
  });
  // road dashes (one instanced mesh)
  {
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.02, 0.3), mat('#e8e2c0'), 700);
    const dummy = new THREE.Object3D(); let n = 0;
    ROADS.forEach((r) => { for (let p = r.from + 4; p < r.to - 4 && n < 700; p += 7) {
      dummy.position.set(r.a === 'h' ? p : r.c, 0.09, r.a === 'h' ? r.c : p);
      dummy.rotation.y = r.a === 'h' ? 0 : Math.PI / 2; dummy.updateMatrix(); dash.setMatrixAt(n++, dummy.matrix);
    } });
    dash.count = n; scene.add(dash);
  }
  // potholes
  const prng = mulberry32(42);
  for (let i = 0; i < 16; i++) {
    const r = ROADS[Math.floor(prng() * ROADS.length)];
    const p = r.from + 10 + prng() * (r.to - r.from - 20);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.7 + prng() * 0.7, 10), mat('#1b1d21')); m.rotation.x = -Math.PI / 2;
    m.position.set(r.a === 'h' ? p : r.c + (prng() - 0.5) * 5, 0.1, r.a === 'h' ? r.c + (prng() - 0.5) * 5 : p); scene.add(m);
  }

  // buildings
  BUILDINGS.forEach((b) => {
    const floors = Math.max(1, Math.round(b.h / 3.3)), cw = Math.max(3, Math.round(b.w / 5)), cd = Math.max(2, Math.round(b.d / 5));
    const mk = (cols, emissive) => hasDOM ? facade(b.color, cols, floors, emissive) : null;
    const sideMat = (cols) => {
      const o = { color: hasDOM ? '#ffffff' : b.color };
      if (hasDOM) { o.map = mk(cols, false); o.emissiveMap = mk(cols, true); o.emissive = new THREE.Color('#000000'); }
      return new THREE.MeshLambertMaterial(o);
    };
    const front = sideMat(cw), side = sideMat(cd), roof = mat('#6a7078');
    buildingMats.push({ id: b.id, kind: b.kind, mats: [front, side] });
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), [side, side, roof, roof, front, front]);
    m.position.set(b.x, b.h / 2, b.z); scene.add(m);
    const lip = box(b.w + 0.6, 0.5, b.d + 0.6, mat('#555b63')); lip.position.set(b.x, b.h + 0.25, b.z); scene.add(lip);
    // door
    const dx = b.door[0] - b.x, dz = b.door[1] - b.z;
    const zSide = Math.abs(dz) / (b.d / 2) >= Math.abs(dx) / (b.w / 2);
    const door = zSide ? box(3.2, 3.2, 0.5, mat('#2a2018')) : box(0.5, 3.2, 3.2, mat('#2a2018'));
    door.position.set(zSide ? b.door[0] : b.x + Math.sign(dx) * b.w / 2, 1.6, zSide ? b.z + Math.sign(dz) * b.d / 2 : b.door[1]); scene.add(door);
    if (hasDOM) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(b.name), transparent: true, depthWrite: false }));
      sp.scale.set(15, 2.8, 1); sp.position.set(b.x, b.h + 3.4, b.z); scene.add(sp);
    }
    addCol(b.x, b.z, b.w, b.d);
  });

  // open-air place signs
  const signAt = (name, x, y, z, w = 12) => {
    if (!hasDOM) return;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(name), transparent: true, depthWrite: false }));
    sp.scale.set(w, w * 0.19, 1); sp.position.set(x, y, z); scene.add(sp);
  };

  // borehole: tank on stand, shed, taps
  {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 14), mat('#2c6fb5')); tank.position.set(-12, 5.2, 72); scene.add(tank);
    [[-13.2, 71], [-10.8, 71], [-13.2, 73], [-10.8, 73]].forEach(([x, z]) => { const l = box(0.25, 4, 0.25, mat('#6b6f76')); l.position.set(x, 2, z); scene.add(l); });
    const shed = box(3, 2.4, 2.2, mat('#9aa0a8')); shed.position.set(-8.5, 1.2, 74); scene.add(shed);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 8), mat(['#2c6fb5', '#d9a441', '#c0392b'][i % 3])); b.position.set(-14 + (i % 3) * 1.1, 0.25, 66.5 - Math.floor(i / 3) * 1.1); scene.add(b); }
    addCol(-12, 72, 4, 4, 0.2); addCol(-8.5, 74, 3, 2.2, 0.2);
    signAt('Borehole Water Point', -12, 9, 72, 11);
  }
  // keke park
  {
    for (let i = 0; i < 3; i++) { const k = makeKeke(); k.position.set(6 + i * 3.2, 0, 76 - i); k.rotation.y = 0.2 * i; scene.add(k); addCol(6 + i * 3.2, 76 - i, 1.8, 2.6, 0.1); }
    signAt('Keke Park', 9, 4, 70, 8);
  }
  // bus stops
  OPEN_POIS.filter((p) => p.kind === 'bus').forEach((p) => {
    const roof = box(5, 0.2, 2.2, mat('#2a6fb8')); roof.position.set(p.x, 3, p.z); scene.add(roof);
    [[-2.3, -0.9], [2.3, -0.9], [-2.3, 0.9], [2.3, 0.9]].forEach(([x, z]) => { const pl = box(0.12, 3, 0.12, mat('#444')); pl.position.set(p.x + x, 1.5, p.z + z); scene.add(pl); });
    const bench = box(3.6, 0.3, 0.7, mat('#7a5230')); bench.position.set(p.x, 0.6, p.z); scene.add(bench);
    signAt('Shuttle Stop', p.x, 5, p.z, 6);
  });
  // gate, booth
  {
    [-7, 7].forEach((x) => { const post = box(1.4, 6, 1.4, mat('#b0b7c3')); post.position.set(x, 3, 108); scene.add(post); });
    const arch = box(16, 1.4, 1.2, mat('#102A43')); arch.position.set(0, 6.2, 108); scene.add(arch);
    signAt('PERM SITE CAMPUS', 0, 9, 108, 16);
    const booth = box(5, 3, 4, mat('#d9d4c7')); booth.position.set(12, 1.5, 103); scene.add(booth); addCol(12, 103, 5, 4, 0.2);
  }
  // perimeter wall with a gap at the gate
  {
    const wall = mat('#c7c1b2');
    const add = (x, z, w, d) => { const m = box(w, 2.6, d, wall); m.position.set(x, 1.3, z); scene.add(m); };
    add(0, BOUNDS.z0 - 1, 292, 1); add(BOUNDS.x0 - 1, 0, 1, 222); add(BOUNDS.x1 + 1, 0, 1, 222);
    add(-76, BOUNDS.z1 + 1, 138, 1); add(76, BOUNDS.z1 + 1, 138, 1);
  }
  // VIP extras: generator and parked cars
  {
    const gen = box(2.4, 1.4, 1.4, mat('#c0392b')); gen.position.set(92, 0.7, 92); scene.add(gen); addCol(92, 92, 2.4, 1.4, 0.2);
    ['#1f2933', '#c0392b', '#e5e7eb', '#2563eb'].forEach((c, i) => { const car = makeCar(c); car.position.set(56 + i * 8, 0, 106); car.rotation.y = Math.PI / 2; scene.add(car); addCol(56 + i * 8, 106, 4.4, 2.2, 0.1); });
  }
  // football pitch
  {
    const g = box(60, 0.05, 28, mat('#4e8f3d')); g.position.set(-50, 0.05, -86); scene.add(g);
    const lines = mat('#f4f4f0');
    [[0, -14, 60, 0.3], [0, 14, 60, 0.3], [-30, 0, 0.3, 28], [30, 0, 0.3, 28], [0, 0, 0.3, 28]].forEach(([x, z, w, d]) => { const l = box(w, 0.06, d, lines); l.position.set(-50 + x, 0.09, -86 + z); scene.add(l); });
    [-30, 30].forEach((x) => { const post = box(0.2, 2.4, 6, mat('#f4f4f0')); post.position.set(-50 + x, 1.2, -86); scene.add(post); });
    signAt('Football Pitch', -50, 6, -72, 12);
  }

  // trees
  {
    const rng = mulberry32(7), pts = [];
    const blocked = (x, z) => {
      if (roadDistance(x, z) < 5) return true;
      if (BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(z - b.z) < b.d / 2 + 4)) return true;
      if (POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 7)) return true;
      if (x > -82 && x < -18 && z > -100 && z < -72) return true;
      if (z > 60 && z < 80 && x > -20 && x < 20) return true;
      return false;
    };
    let tries = 0;
    while (pts.length < 150 && tries++ < 3000) {
      const x = BOUNDS.x0 + 4 + rng() * (BOUNDS.x1 - BOUNDS.x0 - 8), z = BOUNDS.z0 + 4 + rng() * (BOUNDS.z1 - BOUNDS.z0 - 12);
      if (!blocked(x, z)) pts.push([x, z, 0.8 + rng() * 0.8, rng()]);
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6), mat('#6b4a2f'), pts.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), pts.length);
    const d = new THREE.Object3D(), col = new THREE.Color();
    pts.forEach((p, i) => {
      d.position.set(p[0], 1.2 * p[2], p[1]); d.scale.setScalar(p[2]); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
      d.position.set(p[0], 3.4 * p[2], p[1]); d.updateMatrix(); crown.setMatrixAt(i, d.matrix);
      crown.setColorAt(i, col.setHSL(0.27 + p[3] * 0.06, 0.45, 0.28 + p[3] * 0.1));
      colliders.push({ minX: p[0] - 0.5, maxX: p[0] + 0.5, minZ: p[1] - 0.5, maxZ: p[1] + 0.5 });
    });
    scene.add(trunk); scene.add(crown);
  }

  // street lamps: only about 60% work, like a real campus
  {
    const spots = [];
    ROADS.forEach((r) => { for (let p = r.from + 14; p < r.to - 10; p += 30) spots.push(r.a === 'h' ? [p, r.c + 5.2] : [r.c + 5.2, p]); });
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 6, 5), mat('#555a62'), spots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), spots.length);
    const d = new THREE.Object3D(), r2 = mulberry32(11), working = [];
    spots.forEach((s, i) => {
      d.position.set(s[0], 3, s[1]); d.updateMatrix(); poles.setMatrixAt(i, d.matrix);
      d.position.set(s[0], 6.1, s[1]); d.updateMatrix(); bulbs.setMatrixAt(i, d.matrix);
      working.push(r2() < 0.6); bulbs.setColorAt(i, new THREE.Color('#444444'));
    });
    scene.add(poles); scene.add(bulbs);
    W.lamps = { bulbs, working, lit: null };
  }

  // flood zones (visible after heavy rain)
  [[-100, -30, 7], [0, 38, 8], [60, 0, 7], [-50, 60, 7], [100, 40, 8], [0, -60, 6]].forEach(([x, z, r]) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ color: '#4d7ea8', transparent: true, opacity: 0.55 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z); m.visible = false; scene.add(m);
    W.puddles.push(m); W.floods.push({ x, z, r });
  });

  // updates the lights on windows and lamps
  W.setLights = function (night, hostelPower, vipPower, campusPower) {
    const warm = new THREE.Color('#ffd27a');
    buildingMats.forEach((b) => {
      let on = night > 0.5;
      if (b.kind === 'hostel') on = on && hostelPower;
      else if (b.kind === 'vip') on = on && vipPower;
      else on = on && campusPower;
      b.mats.forEach((m) => { if (m.emissive) m.emissive.copy(on ? warm : new THREE.Color('#000000')); });
    });
    if (W.lamps) {
      const lit = night > 0.5;
      if (W.lamps.lit !== lit) {
        W.lamps.lit = lit; const c = new THREE.Color();
        W.lamps.working.forEach((w, i) => W.lamps.bulbs.setColorAt(i, c.set(lit && w ? '#fff0b3' : '#444444')));
        W.lamps.bulbs.instanceColor.needsUpdate = true;
      }
    }
  };
  return W;
}
