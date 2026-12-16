import { Vehicles } from './vehicle.js?v=11';
import { STATUS, progress } from './devstatus.js?v=11';
import { TRACKS, setTrack, currentTrack } from './audio.js?v=11';
import { Extras } from './extras.js?v=11';
import { openWardrobe, defaultLook } from './wardrobe.js?v=11';
// Boots the game: scene, world, people, UI, main loop, save/load.
import * as THREE from 'three';
import { TIME_SCALE, DEPTS } from './data.js?v=11';
import { newState, dayOf, todOf } from './state.js?v=11';
import { Game } from './game.js?v=11';
import { createWorld } from './world.js?v=11';
import { Player } from './player.js?v=11';
import { NPCSystem } from './npc.js?v=11';
import { Traffic } from './vehicles.js?v=11';
import { Environment } from './weather.js?v=11';
import { Input } from './input.js?v=11';
import { animateHuman } from './models.js?v=11';
import { createUI, buildStart } from './ui.js?v=11';
import { setupPhone, drawCampusMap } from './smartphone.js?v=11';
import { OPEN_POIS } from './data.js?v=11';
import { POIS, POI_BY_ID } from './nav.js?v=11';
import { openPoi, talkNpc, canEnter } from './actions.js?v=11';
import { buildInterior, disposeInterior, IX } from './interior.js?v=11';
import { startMusic, toggleMusic } from './audio.js?v=11';
import { hasSave, saveGame, loadGame, clearSave } from './save-system.js?v=11';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SITE = params.get('site') || '';

const ui = createUI();
let renderer, scene, camera, world, env, traffic, input, player, npcs, game = null;

let extras = null, vehicles = null, quality = 'low';
function fail(msg) { const s = $('start'); s.hidden = false; $('startBox').innerHTML = '<h2>Cannot start the game</h2><p class="mtext">' + msg + '</p>'; }

function init() {
  try {
    renderer = (window.__makeRenderer || ((c) => new THREE.WebGLRenderer({ canvas: c, antialias: !matchMedia('(pointer: coarse)').matches, powerPreference: 'high-performance' })))($('scene'));
  } catch (e) { fail('Your browser or device does not support 3D graphics (WebGL). Try Chrome or Firefox.'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.5, matchMedia('(pointer: coarse)').matches ? 260 : 380);
  world = createWorld(scene);
  env = new Environment(scene, world);
  traffic = new Traffic(scene);
  player = new Player(scene, world); player.traffic = traffic; extras = new Extras(scene, player); vehicles = new Vehicles(scene, player, world, traffic);
  setQuality(localStorage.getItem('permsite-gfx') || (matchMedia('(pointer: coarse)').matches ? 'low' : 'high'));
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
  seq = null; stand();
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
  ui.game = game; game.extras = extras; game.vehicles = vehicles; vehicles.attach(game); npcs0();
  npcs = new NPCSystem(scene, game); if (quality === 'high') setTimeout(() => setQuality('high'), 0);
  const home = POI_BY_ID[state.hostel.id] || POI_BY_ID.hostelA;
  if (extra && extra.x !== undefined) player.setPosition(extra.x, extra.z, extra.yaw || 0); else { player.setPosition(home.x, home.z + 4, 0); }
  camera.position.set(player.pos.x, 8, player.pos.z + 12);
  if (!extra) stepOutside(home);
  else if (player.blocked(player.pos.x, player.pos.z)) {
    const far = (p) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    stepOutside(POIS.filter((p) => p.interior).sort((a, b) => far(a) - far(b))[0]);
  }
  extras.attach(game);
  player.setLook(state.look || (state.look = defaultLook('male')));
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
  stand();
  seq = null;
  ui.fade(); room = buildInterior(scene, poi); player.indoor = room; player.setPosition(room.exit.x, room.exit.z - 2.5, 0);
  camera.position.set(player.pos.x, 3, player.pos.z + 5); npcs.snap();
}
function leaveRoom() {
  stand();
  const poi = room.poi; ui.fade(); disposeInterior(scene, room); room = null; player.indoor = null;
  stepOutside(poi); npcs.snap();
}
$('btnSit').addEventListener('click', () => setPose('sit'));
$('btnRest').addEventListener('click', () => setPose('rest'));
$('btnWard').addEventListener('click', wardrobe);
$('btnSleep').addEventListener('click', () => setPose('sleep'));
window.addEventListener('keydown', (e) => { if (e.key === 'c') setPose('sit'); if (e.key === 'z') setPose('sleep'); });
let mapOpen = false, talkTo = null;
const baseBlocking = ui.blocking.bind(ui);
ui.blocking = () => mapOpen || baseBlocking();
const showMap = (on) => { mapOpen = on && !!game; $('bigmap').hidden = !mapOpen; if (mapOpen) drawCampusMap($('bigMapCv'), game, player.pos, true); };
ui.openMap = () => { if (ui.phoneOpen) ui.closePhone(); showMap(true); };
$('miniMap').addEventListener('click', () => { if (!ui.blocking()) showMap(true); });
$('mapClose').addEventListener('click', () => showMap(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mapOpen) { showMap(false); if (input) input.take('menu'); } });
const setHidden = (h) => { document.body.classList.toggle('compact', h); $('btnHide').textContent = h ? 'Show' : 'Hide'; try { localStorage.setItem('permsite-compact', h ? '1' : ''); } catch (e) { /* not saved */ } };
$('btnHide').addEventListener('click', () => setHidden(!document.body.classList.contains('compact')));
try { setHidden(!!localStorage.getItem('permsite-compact')); } catch (e) { /* storage blocked */ }
const talk = () => { if (game && talkTo && !seq && !ui.blocking()) { stand(); talkNpc(game, talkTo); } };
$('btnTalk').addEventListener('click', talk);
window.addEventListener('keydown', (e) => { if (e.key === 't') talk(); });
function updateTalk() {
  talkTo = room || ui.blocking() ? null : npcs.nearest(player.pos, 4);
  if (talkTo && (game.s.casualties || {})[talkTo.id]) talkTo = null;
  const b = $('btnTalk'); b.hidden = !talkTo; if (talkTo) b.textContent = 'Talk to ' + talkTo.name;
}
$('btnCar').addEventListener('click', () => {
  if (!game || seq || ui.blocking()) return;
  if (vehicles.driving) vehicles.exit(); else { const c = vehicles.nearCar(); if (c) vehicles.enter(c); else if (vehicles.nearLot()) vehicles.market(game); }
});
$('pMusic').addEventListener('click', () => { ui.closePause(); ui.menu({ title: 'Music', text: 'Choose what plays while you explore.', options: Object.entries(TRACKS).map(([id, t]) => ({ label: (currentTrack() === id ? '▶ ' : '') + t.name, run: () => setTrack(id) })).concat([{ label: currentTrack() === 'off' ? '▶ Music off' : 'Music off', run: () => setTrack('off') }]) }); });
$('pGfx').addEventListener('click', () => { setQuality(quality === 'high' ? 'low' : 'high'); $('pGfx').firstChild.textContent = 'Graphics: ' + (quality === 'high' ? 'High (shadows)' : 'Low (faster)'); });
$('pGfx').firstChild.textContent = 'Graphics: ' + (quality === 'high' ? 'High (shadows)' : 'Low (faster)');
$('pDash').addEventListener('click', () => { ui.closePause(); const L = (a) => a.map((x) => '• ' + x).join('\n');
  ui.menu({ title: 'Development dashboard - v' + STATUS.version, text: 'Progress: ' + progress() + '% of planned features done.\nTested: ' + STATUS.tested + '\n\nCOMPLETED\n' + L(STATUS.completed) + '\n\nIN DEVELOPMENT\n' + L(STATUS.inProgress) + '\n\nUPCOMING\n' + L(STATUS.upcoming) + '\n\nKNOWN BUGS\n' + L(STATUS.bugs), options: [] }); });
$('btnShoot').addEventListener('click', () => extras.shoot());
$('btnStory').addEventListener('click', () => { if (game && !ui.blocking()) extras.storyMenu(); });
const hideClock = (h) => { document.body.classList.toggle('noclock', h); $('btnHideClock').textContent = h ? 'Show time' : 'Hide time'; try { localStorage.setItem('permsite-noclock', h ? '1' : ''); } catch (e) { /* not saved */ } };
$('btnHideClock').addEventListener('click', () => hideClock(!document.body.classList.contains('noclock')));
try { hideClock(!!localStorage.getItem('permsite-noclock')); } catch (e) { /* storage blocked */ }
window.addEventListener('keydown', (e) => { if (e.key === 'f' && extras) extras.shoot(); });
window.addEventListener('pointerdown', startMusic); window.addEventListener('keydown', (e) => { startMusic(); if (e.key === 'm' || e.key === 'M') ui.toast(toggleMusic() ? 'Music on' : 'Music off'); });
let seq = null;
const BED = { x: IX - 7.5, z: -4 };
function bedSeq(fn) {      // walk to the bed, lie down, sleep (time advances), get up
  stand();
  if (seq || !room || !['hostel', 'vip'].includes(room.poi.kind)) { fn(); return; }
  seq = { t: 0, fn, ran: false, fx: player.pos.x, fz: player.pos.z };
}
function playerHit(speed) { stand(); seq = { t: 0, hit: speed }; game.toast('A vehicle hit you!', 'bad'); }
let pose = null;                                   // null, 'sit' or 'sleep'
const hasBed = () => room && ['hostel', 'vip'].includes(room.poi.kind);
const bedSide = () => (player.pos.x < IX ? -1 : 1);
const nearBed = () => hasBed() && Math.hypot(Math.abs(player.pos.x - IX) - 7.5, player.pos.z + 4.5) < 4;
function stand() {
  if (!pose) return;
  player.mesh.rotation.x = 0; player.pos.set(pose.x, 0, pose.z); pose = null;
}
function nearSeat() {
  const list = room ? room.seats : OPEN_POIS.filter((p) => p.kind === 'bus').map((p) => ({ x: p.x, z: p.z, y: 0.75, yaw: 0 }));
  return list.find((q) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 2.6);
}
const nearWardrobe = () => hasBed() && Math.hypot(player.pos.x - (IX - 3), player.pos.z + 6.2) < 2.8;
function wardrobe() {
  if (!nearWardrobe() || ui.blocking()) return;
  stand(); openWardrobe(game, player);
}
function contextButtons() {
  const show = (id, on, text) => { const b = $(id); b.hidden = !on; if (text) b.textContent = text; };
  const k = pose && pose.kind;
  show('btnSit', k === 'sit' || (!pose && (!!nearSeat() || !!nearBed())), k ? 'Stand up' : 'Sit');
  show('btnRest', k === 'rest' || (!pose && nearBed()), k ? 'Stand up' : 'Rest');
  show('btnSleep', k === 'sleep' || (!pose && nearBed()), k ? 'Wake up' : 'Sleep');
  show('btnWard', !pose && nearWardrobe());
  $('fade').style.opacity = k === 'sleep' ? '0.55' : '';
}
function setPose(kind) {
  if (!game || seq || ui.blocking()) return;
  if (pose) { const same = pose.kind === kind; stand(); if (same) return; }
  const seat = nearSeat(), bed = nearBed() ? bedSide() : 0;
  if (kind === 'sit' ? !(seat || bed) : !bed) return;
  pose = { kind, x: player.pos.x, z: player.pos.z, bed, seat };
  if (kind === 'sleep') ui.toast('Zzz... tap Wake up when you are ready.');
}
function applyPose(dt) {
  const u = player.mesh.userData, p = player.pos;
  if (pose.kind !== 'sit') {
    p.set(IX + pose.bed * 7.5, 1.0, -4); player.mesh.rotation.set(-Math.PI / 2, 0, 0);
    game.step(dt * (pose.kind === 'sleep' ? 20 : 1), 'sleep');
    return;
  }
  u.legL.rotation.x = u.legR.rotation.x = -Math.PI / 2; u.armL.rotation.x = u.armR.rotation.x = -0.35;
  if (pose.bed) { p.set(IX + pose.bed * 6.3, 0.1, -4); player.mesh.rotation.y = -pose.bed * Math.PI / 2; }
  else { p.set(pose.seat.x, pose.seat.y - 0.7, pose.seat.z); player.mesh.rotation.y = pose.seat.yaw; }
  game.mod('stress', -dt * 0.5);
}
function stepSeq(dt) {
  if (seq.hit) {
    seq.t += dt; player.mesh.rotation.x = -Math.PI / 2; player.pos.y = 0.25;
    if (seq.t < 2) return;
    const bad = seq.hit >= 10, fee = bad ? 5000 : 1500;
    seq = null; player.mesh.rotation.x = 0;
    if (room) return;
    ui.fade(); teleport('clinic');
    const paid = game.pay(fee);
    game.advance(bad ? 720 : 240, 'sleep'); game.s.energy = Math.max(game.s.energy, 30); game.mod('stress', bad ? 25 : 10);
    game.toast((bad ? 'You were badly injured' : 'You were injured') + ' and treated at the Medical Centre.' + (paid ? '' : ' You could not pay the bill.'), 'bad');
    return;
  }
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
// Graphics: High = soft sun shadows that follow the player (desktop). Low = no shadows (phones, weak laptops).
function setQuality(q) {
  quality = q; try { localStorage.setItem('permsite-gfx', q); } catch (e) { /* not saved */ }
  const on = q === 'high'; renderer.shadowMap.enabled = on; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sun = env.sun; sun.castShadow = on; if (!sun.target.parent) scene.add(sun.target); if (vehicles) vehicles.shadows = on;
  if (on) { sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 10; c.far = 320; sun.shadow.bias = -0.0005; }
  scene.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox && !o.geometry.boundingBox && o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, big = b && (b.max.x - b.min.x > 40 || b.max.z - b.min.z > 40); o.castShadow = on && !big; o.receiveShadow = on; o.material.needsUpdate = true; } });
}
const npcs0 = () => {};
function followSun() { if (quality !== 'high') return; const s = env.sun, p = player.pos; s.target.position.set(p.x, 0, p.z); s.target.updateMatrixWorld(); const d = s.position; if (!s.userData.off) s.userData.off = d.clone().sub(s.target.position); }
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
    if (pose && (Math.hypot(input.mx, input.mz) > 0.2 || input.pressed.act)) stand();
    if (pose) { input.mx = 0; input.mz = 0; }
    if (vehicles.driving) {
      input.lookDX = 0; input.lookDY = 0; vehicles.update(dt, input, npcs);
      if (input.take('act')) vehicles.exit();
    } else {
      player.update(dt, input, game);
      if (pose) applyPose(dt);
    }
    game.step(dt * TIME_SCALE, 'awake');
    extras.update(dt, !!room);
    npcs.update(dt, player.pos, traffic);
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
  if (!ui.blocking()) {                             // traffic waits while a menu is open
    const people = npcs.list.filter((n) => n.mesh.visible && !n.driving && !(s.casualties || {})[n.id]).map((n) => ({ x: n.x, z: n.z, npc: n }));
    if (!room && !vehicles.driving) people.push({ x: player.pos.x, z: player.pos.z });
    vehicles.asPeople().forEach((q) => people.push(q));
    traffic.update(dt, game.tod / 60, people, (p, speed) => { if (p.npc) npcs.hit(p.npc, speed); else if (!p.car && !seq) playerHit(speed); });
    const bodies = npcs.list.filter((n) => n.mesh.visible && !n.driving).map((n) => ({ x: n.x, z: n.z, pad: (s.casualties || {})[n.id] ? 1.7 : 0, apply: (x, z) => { n.x = x; n.z = z; n.mesh.position.x = x; n.mesh.position.z = z; } }));
    if (!room && !vehicles.driving) bodies.push({ x: player.pos.x, z: player.pos.z, apply: (x, z) => { player.pos.x = x; player.pos.z = z; } });
    traffic.separate(bodies, vehicles.bodies());
    followSun();
  }
  env.update(dt, game, camera);
  player.updateCamera(camera, dt);
  contextButtons(); if (room) room.tick(dt);
  updateTalk();
  { const b = $('btnCar'), near = !room && !pose && !vehicles.driving && vehicles.nearCar(), lot = !room && !pose && !vehicles.driving && vehicles.nearLot();
    b.hidden = !(vehicles.driving || near || lot); b.textContent = vehicles.driving ? 'Exit car' : near ? 'Drive' : 'Car market'; }
  { const sb = $('btnShoot'); if (sb) sb.hidden = !extras.match; }
  hudT += dt; if (hudT > 0.25) { hudT = 0; ui.refresh(); $('storyLine').innerHTML = vehicles.driving ? vehicles.hud() : extras.hud(); drawCampusMap($('miniMap'), game, room ? room.poi : player.pos, false); }
  renderer.render(scene, camera);
}

if (!window.__noAutoInit) init();
window.__permsite = { get game() { return game; }, get player() { return player; }, get npcs() { return npcs; }, ui, frame: (dt) => frame(dt), get input() { return input; }, get room() { return room; } };
