// Tiny generated music (no files). Starts on the first tap or key; press M to mute.
let ctx = null, on = true, timer = null, i = 0;
const NOTES = [261.6, 293.7, 329.6, 392, 440, 392, 329.6, 293.7, 261.6, 329.6, 392, 523.3, 440, 392, 329.6, 293.7];
export function startMusic() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  timer = setInterval(() => {
    if (!on || ctx.state !== 'running') return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle'; o.frequency.value = NOTES[i++ % NOTES.length] * (i % 32 < 16 ? 1 : 0.75);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1);
  }, 700);
}
export function toggleMusic() { on = !on; return on; }
