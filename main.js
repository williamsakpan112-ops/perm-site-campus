// Boots the game: scene, world, people, UI, main loop, save/load.
import * as THREE from 'three';
import { TIME_SCALE, DEPTS } from './data.js';
import { newState, dayOf, todOf } from './state.js';
import { Game } from './game.js';
import { createWorld } from './world.js';
import { Player } from './player.js';
import { NPCSystem } from './npc.js';
import { Traffic } from './vehicles.js';
import { Environment } from './weather.js';
import { Input } from './input.js';
import { animateHuman } from './models.js';
import { createUI, buildStart } from './ui.js';
import { setupPhone } from './smartphone.js';
import { POIS, POI_BY_ID } from './nav.js';
import { openPoi, talkNpc, canEnter } from './actions.js';
import { buildInterior, disposeInterior, IX } from './interior.js';
import { startMusic, toggleMusic } from './audio.js';
import { hasSave, saveGame, loadGame, clearSave } from './save-system.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SITE = params.get('site') || '';

const ui = createUI();
let renderer, scene, camera, world, env, traffic, input, player, npcs, game = null;

function fail(msg) { const s = $('start'); s.hidden = false; $('startBox').innerHTML = '<h2>Cannot start the game</h2><p class="mtext">' + msg + '</p>'; }

function init() {
  try {
    renderer = (window.__makeRenderer || ((c) => new THREE.WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' })))($('scene'));
  } catch (e) { fail('Your browser or device does not support 3D graphics (WebGL). Try Chrome or Firefox.'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.5, 420);
  world = createWorld(scene);
  env = new Environment(scene, world);
  traffic = new Traffic(scene);
  player = new Player(scene, world);
  input = new Input($('scene'));
  setupPhone(ui, () => (player ? { x: player.pos.x, z: player.pos.z } : null), SITE);
  resize(); window.addEventListener('resize', resize);
  ui.onNewStudent = () => { clearSave(); showStart(); };
  wirePause();
  showStart();
  window.__permsiteBooted = true;
  let last = performance.now();
  const loop = (now) => { const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; frame(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function showStart() {
  if (room) { disposeInterior(scene, room); room = null; player.indoor = null; }
  ui.startOpen = true; $('hud').hidden = true; $('controls').hidden = true; game = null;
  buildStart(beginNew, beginContinue, hasSave());
}

function beginNew(opts) { start(newState(opts), null); }
function beginContinue() {
  const d = loadGame();
  if (!d) { clearSave(); showStart(); return; }
  start(d.state, d.extra);
}

function start(state, extra) {
  if (room) { disposeInterior(scene, room); room = null; if (player) player.indoor = null; }
  if (input) { input.take('menu'); input.take('phone'); input.take('act'); }
  if (npcs) npcs.list.forEach((n) => { scene.remove(n.mesh); if (n.carMesh) scene.remove(n.carMesh); });
  const hooks = {
    teleport: (id) => teleport(id),
    snap: () => npcs && npcs.snap(),
    save: () => doSave(),
    newDay: () => {}
  };
  game = new Game(state, ui, hooks);
  ui.game = game;
  npcs = new NPCSystem(scene, game);
  const home = POI_BY_ID[state.hostel.id] || POI_BY_ID.hostelA;
  if (extra && extra.x !== undefined) player.setPosition(extra.x, extra.z, extra.yaw || 0); else { player.setPosition(home.x, home.z + 4, 0); }
  camera.position.set(player.pos.x, 8, player.pos.z + 12);
  if (!extra) stepOutside(home);
  else if (player.blocked(player.pos.x, player.pos.z)) {
    const far = (p) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    stepOutside(POIS.filter((p) => p.interior).sort((a, b) => far(a) - far(b))[0]);
  }
  ui.startOpen = false; $('start').hidden = true; $('hud').hidden = false; $('controls').hidden = false;
  ui.refresh();
  if (!extra) welcome();
  else ui.toast('Welcome back, ' + state.name + '.');
}
function welcome() {
  const s = game.s, d = DEPTS[s.dept];
  ui.menu({
    title: 'Welcome to Perm Site Campus', text: 'You are ' + s.name + ', a ' + d.name + ' student. It is Monday, the first day of the semester.\n\nFirst things first:\n1. Go to the Admin Block, pay your school fees and register your courses.\n2. Pay your hostel rent before it is due.\n3. Check your timetable on the phone (P). Be at the Lecture Theatres on time.\n4. Eat, sleep, fetch water and watch your money.\n\nWalking takes time. Keke and the shuttle are faster but cost money.',
    options: [{ label: 'Open the campus map', run: () => ui.openPhone('map') }, { label: 'Let me get started', run: () => {} }]
  });
}
// Put the player on the street side of a building's door, whichever way the door faces.
function stepOutside(poi) {
  const dx = poi.x - poi.bld.x, dz = poi.z - poi.bld.z, side = Math.abs(dx) > Math.abs(dz);
  const ox = side ? Math.sign(dx) : 0, oz = side ? 0 : Math.sign(dz);
  player.setPosition(poi.x + ox * 3, poi.z + oz * 3, Math.atan2(ox, oz));
  camera.position.set(player.pos.x + ox * 10, 6, player.pos.z + oz * 10);
}
function teleport(id) {
  const p = POI_BY_ID[id]; if (!p) return;
  const off = p.interior ? { x: 0, z: p.z < (p.bld ? p.bld.z : p.z) ? -3 : 3 } : { x: 0, z: 3 };
  player.setPosition(p.x + off.x, p.z + off.z);
  camera.position.set(player.pos.x, 6, player.pos.z + 10);
  npcs && npcs.snap();
}
function doSave() {
  if (!game || game.s.ended && !game.s.flags.sandbox) return false;
  return saveGame(game.s, { x: player.pos.x, z: player.pos.z, yaw: player.cam.yaw });
}

function wirePause() {
  $('pResume').addEventListener('click', () => ui.closePause());
  $('pSave').addEventListener('click', () => { const ok = doSave(); ui.toast(ok ? 'Game saved.' : 'Could not save in this browser.', ok ? 'good' : 'bad'); });
  $('pQuit').addEventListener('click', () => { doSave(); ui.closePause(); showStart(); });
  window.addEventListener('visibilitychange', () => { if (document.hidden && game) doSave(); });
  window.addEventListener('pagehide', () => { if (game) doSave(); });
}

let room = null;
function enterRoom(poi) {
  seq = null;
  ui.fade(); room = buildInterior(scene, poi); player.indoor = room; player.setPosition(room.exit.x, room.exit.z - 2.5, 0);
  camera.position.set(player.pos.x, 3, player.pos.z + 5); npcs.snap();
}
function leaveRoom() {
  const poi = room.poi; ui.fade(); disposeInterior(scene, room); room = null; player.indoor = null;
  stepOutside(poi); npcs.snap();
}
window.addEventListener('pointerdown', startMusic); window.addEventListener('keydown', (e) => { startMusic(); if (e.key === 'm' || e.key === 'M') ui.toast(toggleMusic() ? 'Music on' : 'Music off'); });
let seq = null;
const BED = { x: IX - 7.5, z: -4 };
function bedSeq(fn) {      // walk to the bed, lie down, sleep (time advances), get up
  if (seq || !room || !['hostel', 'vip'].includes(room.poi.kind)) { fn(); return; }
  seq = { t: 0, fn, ran: false, fx: player.pos.x, fz: player.pos.z };
}
function stepSeq(dt) {
  const q = seq, p = player.pos, u = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  q.t += dt;
  if (q.t < 1) {                                   // 1. walk to the bedside
    p.x = u(q.fx, IX - 5.2, q.t); p.z = u(q.fz, -3.6, q.t); player.mesh.rotation.y = Math.atan2(-1, -0.1);
    animateHuman(player.mesh, dt * 4, true);
  } else if (q.t < 1.7) {                          // 2. climb onto the bed and lie down
    const t = (q.t - 1) / 0.7; p.x = u(IX - 5.2, BED.x, t); p.z = u(-3.6, BED.z, t); p.y = u(0, 1.0, t);
    player.mesh.rotation.y = 0; player.mesh.rotation.x = u(0, -Math.PI / 2, t); animateHuman(player.mesh, 0, false);
  } else if (q.t < 3.5) {                          // 3. asleep: Zzz, the clock runs
    if (!q.zz) { q.zz = true; ui.fade(); ui.toast('Zzz...'); }
    p.y = 1.0 + Math.sin(q.t * 3) * 0.02;
    if (q.t > 2.4 && !q.ran) { q.ran = true; q.fn(); }
  } else if (q.t < 4.3) {                          // 4. wake up and stand beside the bed
    const t = (q.t - 3.5) / 0.8; p.x = u(BED.x, IX - 5.2, t); p.z = u(BED.z, -2.6, t); p.y = u(1.0, 0, t); player.mesh.rotation.x = u(-Math.PI / 2, 0, t);
  } else { player.mesh.rotation.x = 0; p.y = 0; p.x = IX - 5.2; p.z = -2.6; if (!q.ran) q.fn(); seq = null; }
}
let hudT = 0, interact = null;
function frame(dt) {
  if (!game) { if (input) { input.take('menu'); input.take('phone'); input.take('act'); } renderer.render(scene, camera); return; }
  const s = game.s;
  if (!game.bedSequence) game.bedSequence = bedSeq;
  if (seq) { stepSeq(dt); player.updateCamera(camera, dt); renderer.render(scene, camera); return; }
  input.enabled = !ui.blocking();
  input.poll();
  if (input.take('menu')) {
    if (ui.phoneOpen) ui.closePhone(); else if (ui.stack) ui.closeMenu(); else if (ui.pauseOpen) ui.closePause(); else if (!ui.startOpen && !ui.stepsOpen) ui.openPause();
  }
  if (input.take('phone') && !ui.stack && !ui.pauseOpen && !ui.stepsOpen) ui.togglePhone();
  if (!ui.blocking()) {
    player.update(dt, input, game);
    game.step(dt * TIME_SCALE, 'awake');
    npcs.update(dt, player.pos);
    // what can the player use right now?
    interact = null;
    // places win over people unless someone is right next to you
    let best = null, bd = Infinity;
    if (room) {
      const ex = Math.hypot(room.exit.x - player.pos.x, room.exit.z - player.pos.z);
      const h = room.hot.find((q) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z) <= q.r);
      if (h) interact = { type: 'poi', poi: room.poi, text: h.label }; else if (ex <= room.exit.r) interact = { type: 'exit', text: 'Leave ' + room.poi.name };
    } else {
    POIS.forEach((p) => { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (d <= p.r && d < bd) { bd = d; best = p; } });
    const close = npcs.nearest(player.pos, best ? 1.5 : 3.4);
    if (close) interact = { type: 'npc', npc: close, text: 'Talk to ' + close.name };
    else if (best) interact = { type: 'poi', poi: best, text: best.interior && canEnter(game, best) ? 'Enter ' + best.name : best.name };
    }
    ui.setPrompt(interact ? 'E / tap the button: ' + interact.text : '');
    if (input.take('act') && interact) {
      if (interact.type === 'npc') talkNpc(game, interact.npc); else if (interact.type === 'exit') leaveRoom(); else if (interact.poi.interior && !room && canEnter(game, interact.poi)) enterRoom(interact.poi); else openPoi(game, interact.poi);
    }
  } else { input.take('act'); }
  traffic.update(dt, game.tod / 60);
  env.update(dt, game, camera);
  player.updateCamera(camera, dt);
  hudT += dt; if (hudT > 0.25) { hudT = 0; ui.refresh(); }
  renderer.render(scene, camera);
}

if (!window.__noAutoInit) init();
window.__permsite = { get game() { return game; }, get player() { return player; }, get npcs() { return npcs; }, ui, frame: (dt) => frame(dt), get input() { return input; }, get room() { return room; } };
