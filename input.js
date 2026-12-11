// Keyboard, mouse and touch controls (virtual joystick on phones).
export class Input {
  constructor(canvas) {
    this.mx = 0; this.mz = 0; this.run = false; this.lookDX = 0; this.lookDY = 0; this.zoom = 0;
    this.enabled = true; this.keys = {}; this.pressed = { act: false, phone: false, menu: false };
    this.joy = null; this.runToggle = false;
    const $ = (id) => document.getElementById(id);

    window.addEventListener('keydown', (e) => {
      if (/input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      // Enter / Space on a focused menu button already "clicks" that button, so it must not also count as the Use key.
      const onButton = /^(button|a)$/i.test((e.target && e.target.tagName) || '');
      if (k === 'e' || ((k === 'enter' || k === ' ') && !onButton)) { this.pressed.act = true; if (k === ' ') e.preventDefault(); }
      if (k === 'p') this.pressed.phone = true;
      if (k === 'escape') this.pressed.menu = true;
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });

    // mouse drag to turn the camera, wheel to zoom
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.4 && e.clientY > window.innerHeight * 0.4) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      this.lookDX += e.clientX - drag.x; this.lookDY += e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    });
    const end = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY) * 1.2; e.preventDefault(); }, { passive: false });

    // joystick
    const joy = $('joy'), knob = $('joyKnob');
    if (joy) {
      const R = 46;
      const setFrom = (e) => {
        const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        this.joy = { x: dx / R, y: dy / R };
      };
      joy.addEventListener('pointerdown', (e) => { joy.setPointerCapture(e.pointerId); this.joyId = e.pointerId; setFrom(e); e.preventDefault(); });
      joy.addEventListener('pointermove', (e) => { if (this.joyId === e.pointerId) setFrom(e); });
      const up = (e) => { if (this.joyId === e.pointerId) { this.joyId = null; this.joy = null; knob.style.transform = 'translate(0,0)'; } };
      joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
    }
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    bind('btnAct', () => { this.pressed.act = true; });
    bind('btnPhone', () => { this.pressed.phone = true; });
    bind('btnMenu', () => { this.pressed.menu = true; });
    bind('btnRun', () => { this.runToggle = !this.runToggle; const b = $('btnRun'); if (b) b.classList.toggle('on', this.runToggle); });
  }
  poll() {
    if (!this.enabled) { this.mx = 0; this.mz = 0; this.run = false; return; }
    const k = this.keys;
    let mx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
    let mz = (k['w'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0);
    if (this.joy) { mx = this.joy.x; mz = -this.joy.y; }
    this.mx = mx; this.mz = mz; this.run = !!k['shift'] || this.runToggle;
  }
  take(name) { const v = this.pressed[name]; this.pressed[name] = false; return v; }
}
