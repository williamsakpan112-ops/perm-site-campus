// The player's character, movement, collisions and the third-person camera.
import * as THREE from 'three';
import { makeHuman, animateHuman, SKINS } from './models.js';
import { BOUNDS } from './data.js';

export class Player {
  constructor(scene, world, look = {}) {
    this.world = world;
    this.mesh = makeHuman({ skin: look.skin || SKINS[1], shirt: look.shirt || '#F59E0B', pants: '#1f2f4a', bag: '#102A43' });
    scene.add(this.mesh);
    this.pos = this.mesh.position;
    this.cam = { yaw: 0, pitch: 0.42, dist: 11, tx: 0, ty: 0, tz: 0 };
    this.speed = 0;
  }
  setPosition(x, z, yaw) {
    this.pos.set(x, 0, z);
    if (yaw !== undefined) this.cam.yaw = yaw;
  }
  blocked(x, z) {
    const r = 0.6, c = this.world.colliders;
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
      nx = Math.max(BOUNDS.x0 + 1, Math.min(BOUNDS.x1 - 1, nx)); nz = Math.max(BOUNDS.z0 + 1, Math.min(BOUNDS.z1 - 1, nz));
      if (!this.blocked(nx, this.pos.z)) this.pos.x = nx;
      if (!this.blocked(this.pos.x, nz)) this.pos.z = nz;
      moved = step;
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
    const cx = p.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist;
    const cy = p.y + 1.6 + Math.sin(c.pitch) * c.dist;
    const cz = p.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist;
    const k = 1 - Math.pow(0.001, dt);
    camera.position.x += (cx - camera.position.x) * k;
    camera.position.y += (Math.max(1.2, cy) - camera.position.y) * k;
    camera.position.z += (cz - camera.position.z) * k;
    camera.lookAt(p.x, p.y + 1.5, p.z);
  }
}
