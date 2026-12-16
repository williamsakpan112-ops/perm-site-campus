// Generated music (no files). Pick a track from the pause menu. Press M to mute.
let ctx = null, on = true, timer = null, step = 0, noise = null, current = 'chill';
try { current = localStorage.getItem('permsite-music') || 'chill'; } catch (e) { /* default */ }
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
export const TRACKS = {
  chill: { name: 'Campus Chill', bpm: 100, kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [], hat: [], bass: [], lead: [60, 0, 64, 0, 67, 0, 64, 0, 62, 0, 65, 0, 69, 0, 65, 0], wave: 'triangle' },
  afro: { name: 'Afrobeat Groove', bpm: 104, kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], bass: [43, 0, 0, 43, 0, 0, 46, 0, 0, 0, 48, 0, 0, 46, 0, 0], lead: [67, 0, 70, 0, 72, 0, 70, 67, 0, 0, 65, 0, 67, 0, 0, 0], wave: 'sawtooth' },
  highlife: { name: 'Highlife Sunshine', bpm: 118, kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], bass: [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 50, 0, 57, 0], lead: [72, 74, 76, 0, 79, 0, 76, 74, 72, 0, 69, 0, 72, 0, 0, 0], wave: 'square' },
  hiphop: { name: 'Hip-hop Beat', bpm: 88, kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1], bass: [36, 0, 0, 0, 0, 0, 39, 0, 0, 0, 34, 0, 0, 0, 0, 0], lead: [60, 0, 0, 63, 0, 0, 67, 0, 0, 0, 65, 0, 0, 0, 0, 0], wave: 'sine' }
};
const tone = (f, t, len, type, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); };
const drum = (t, kind) => {
  if (kind === 'kick') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.25); return; }
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = kind === 'hat' ? 7000 : 1500;
  g.gain.setValueAtTime(kind === 'hat' ? 0.05 : 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.05 : 0.15)); s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.2);
};
function schedule() {
  if (!on || !ctx || ctx.state !== 'running') return;
  const T = TRACKS[current], i = step++ % 16, t = ctx.currentTime + 0.02;
  if (T.kick[i]) drum(t, 'kick'); if (T.snare[i]) drum(t, 'snare'); if (T.hat[i]) drum(t, 'hat');
  if (T.bass[i]) tone(N(T.bass[i]), t, 0.3, 'sine', 0.16);
  if (T.lead[i]) tone(N(T.lead[i]), t, 0.35, T.wave, 0.05);
}
function loop() { clearInterval(timer); timer = setInterval(schedule, 60000 / TRACKS[current].bpm / 4); }
export function startMusic() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  loop();
}
export function setTrack(id) { if (id === 'off') { on = false; } else { current = id; on = true; step = 0; loop(); } try { localStorage.setItem('permsite-music', id); } catch (e) { /* not saved */ } startMusic(); }
export function currentTrack() { return on ? current : 'off'; }
export function toggleMusic() { on = !on; return on; }
