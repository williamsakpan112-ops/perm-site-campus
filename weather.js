// Sky, sun, rain, flooding and the lights that depend on power.
import * as THREE from 'three';

const KEYS = [[0, '#070d18'], [5, '#0b1426'], [6, '#d98a5a'], [7.5, '#9fd3f5'], [17, '#9fd3f5'], [18.5, '#f08a4b'], [20, '#101a30'], [22, '#070d18'], [24, '#070d18']];
const nightAmt = (h) => (h < 5 || h >= 20.5 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h < 18 ? 0 : (h - 18) / 2.5);

export class Environment {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    this.hemi = new THREE.HemisphereLight('#ffffff', '#7fae5a', 1.15); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff3d6', 1); this.sun.position.set(60, 100, 40); scene.add(this.sun);
    scene.background = new THREE.Color('#9fd3f5'); scene.fog = new THREE.Fog('#9fd3f5', 90, 320);
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 70; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 70; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfe3f5', size: 0.14, transparent: true, opacity: 0.65 }));
    this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    this.tmpA = new THREE.Color(); this.tmpB = new THREE.Color();
    this.acc = 1; this.wet = 0;
  }
  skyColor(h) {
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) if (h >= KEYS[i][0] && h <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = (h - a[0]) / Math.max(0.0001, b[0] - a[0]);
    return this.tmpA.set(a[1]).lerp(this.tmpB.set(b[1]), t);
  }
  update(dt, game, camera) {
    const s = game.s, h = game.tod / 60, night = nightAmt(h);
    const raining = game.rainingNow(), cloudy = raining || s.weather.type === 'cloud';
    this.wet += ((raining ? 1 : 0) - this.wet) * Math.min(1, dt * 0.6);
    const sky = this.skyColor(h).clone();
    if (cloudy) sky.lerp(new THREE.Color(night > 0.5 ? '#0c121c' : '#7b8794'), raining ? 0.6 : 0.3);
    this.scene.background.copy(sky); this.scene.fog.color.copy(sky);
    this.scene.fog.near = raining ? 40 : 90; this.scene.fog.far = raining ? 190 : 320;
    this.hemi.intensity = 0.3 + 0.65 * (1 - night) - (raining ? 0.1 : 0);
    this.sun.intensity = 1.05 * (1 - night) * (cloudy ? 0.55 : 1);
    const ang = ((h - 6) / 12) * Math.PI;
    this.sun.position.set(Math.cos(ang) * 120, Math.max(10, Math.sin(ang) * 120), 40);
    this.rain.visible = this.wet > 0.05;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position, c = camera.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - 38 * dt;
        if (y < 0) { y = 30; p.setX(i, c.x + (Math.random() - 0.5) * 70); p.setZ(i, c.z + (Math.random() - 0.5) * 70); }
        p.setY(i, y);
      }
      p.needsUpdate = true; this.rain.material.opacity = 0.65 * this.wet;
    }
    const showFlood = s.flooded || raining;
    this.world.puddles.forEach((m) => { m.visible = showFlood; });
    this.acc += dt;
    if (this.acc > 0.5) {
      this.acc = 0;
      this.world.setLights(night, game.powerOn('hostel') || s.hostel.type === 'vip', !s.power.genDown, game.powerOn('campus'));
    }
  }
}
