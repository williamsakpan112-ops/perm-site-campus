// The player's character, movement, collisions and the third-person camera.
import * as THREE from 'three';
import { makeHuman, animateHuman, SKINS } from './models.js?v=10';
import { BOUNDS } from './data.js?v=10';

export class Player {
  constructor(scene, world, look = {}) {
    this.world = world;
    this.mesh = makeHuman({ skin: look.skin || SKINS[1], shirt: look.shirt || '#F59E0B', pants: '#1f2f4a', bag: '#102A43' });
    scene.add(this.mesh);
    this.pos = this.mesh.position;
    this.cam = { yaw: 0, pitch: 0.42, dist: 11, tx: 0, ty: 0, tz: 0 };
    this.speed = 0;
    this.indoor = null;
  }
  setLook(l) {
    const old = this.mesh, m = makeHuman({ skin: l.skin, shirt: l.shirt, pants: l.pants, bag: l.bag, female: l.gender === 'female', skirt: l.skirt, long: l.long, style: l.hair, hand: l.bagKind === 'hand', acc: l.acc });
    m.position.copy(old.position); m.rotation.copy(old.rotation);
    old.parent.add(m); old.parent.remove(old);
    this.mesh = m; this.pos = m.position;
  }
  setPosition(x, z, yaw) {
    this.pos.set(x, 0, z);
    if (yaw !== undefined) this.cam.yaw = yaw;
  }
  blocked(x, z) {
    if (!this.indoor && this.traffic && this.traffic.at(x, z) && !this.traffic.at(this.pos.x, this.pos.z)) return true;
    const r = 0.6, c = this.indoor ? this.indoor.colliders : this.world.colliders;
    for (let i = 0; i < c.length; i++) { const b = c[i]; if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return true; }
    return false;
  }
  update(dt, input, game) {
    const c = this.cam;
    c.yaw -= input.lookDX * 0.006; c.pitch = Math.max(0.12, Math.min(1.25, c.pitch + input.lookDY * 0.005));
    c.dist = Math.max(5, Math.min(18, c.dist + input.zoom));
    input.lookDX = 0; input.lookDY = 0; input.zoom = 0;

    let mx = input.mx, mz = input.mz;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    let moved = 0;
    const ox = this.pos.x, oz = this.pos.z;
    if (len > 0.08) {
      const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
      let dx = fx * mz + rx * mx, dz = fz * mz + rz * mx;
      const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
      const s = game.s;
      let v = input.run ? 12 : 8;
      if (s.carryWater > 0) v *= 0.7;
      if (s.sick) v *= 0.85;
      if (s.energy < 15) v *= 0.8;
      const f = this.floodFactor(game);
      v *= f;
      const step = v * Math.min(1, len) * dt;
      let nx = this.pos.x + dx * step, nz = this.pos.z + dz * step;
      const B = this.indoor ? this.indoor.bounds : { x0: BOUNDS.x0 + 1, x1: BOUNDS.x1 - 1, z0: BOUNDS.z0 + 1, z1: BOUNDS.z1 - 1 };
      nx = Math.max(B.x0, Math.min(B.x1, nx)); nz = Math.max(B.z0, Math.min(B.z1, nz));
      if (!this.blocked(nx, this.pos.z)) this.pos.x = nx;
      if (!this.blocked(this.pos.x, nz)) this.pos.z = nz;
      moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
      const target = Math.atan2(dx, dz);
      let d = target - this.mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.mesh.rotation.y += d * Math.min(1, dt * 12);
    }
    this.speed = moved / Math.max(dt, 1e-4);
    this.mesh.userData.buckets.visible = game.s.carryWater > 0;
    animateHuman(this.mesh, moved, moved > 0);
  }
  floodFactor(game) {
    if (!(game.s.flooded || game.rainingNow())) return 1;
    for (const f of this.world.floods) {
      if (Math.hypot(this.pos.x - f.x, this.pos.z - f.z) < f.r) { game.s.flags.wet = true; return 0.6; }
    }
    return 1;
  }
  updateCamera(camera, dt) {
    const c = this.cam, p = this.pos;
    const dist = this.indoor ? Math.min(c.dist, 6) : c.dist;
    const cx = p.x + Math.sin(c.yaw) * Math.cos(c.pitch) * dist;
    const cy = p.y + 1.6 + Math.sin(c.pitch) * dist;
    const cz = p.z + Math.cos(c.yaw) * Math.cos(c.pitch) * dist;
    const k = 1 - Math.pow(0.00000001, dt);
    camera.position.x += (cx - camera.position.x) * k;
    camera.position.y += (Math.max(1.2, cy) - camera.position.y) * k;
    camera.position.z += (cz - camera.position.z) * k;
    if (this.indoor) { const b = this.indoor.bounds; camera.position.x = Math.max(b.x0 - 0.6, Math.min(b.x1 + 0.6, camera.position.x)); camera.position.z = Math.max(-7.4, Math.min(7.4, camera.position.z)); camera.position.y = Math.min(4.4, camera.position.y); }
    camera.lookAt(p.x, p.y + 1.5, p.z);
  }
}
