// All DOM: HUD, menus, toasts, practical mini-game, start screen, pause menu, ending.
import { esc, naira, fmtClock, DAYS } from './util.js?v=11';
import { DEPTS, DIFFICULTIES } from './data.js?v=11';
import { dayOf, todOf, weekdayOf, semDayOf, semLabel, cgpaOf } from './state.js?v=11';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function createUI() {
  const ui = { game: null, stack: 0, phoneOpen: false, pauseOpen: false, startOpen: true, stepsOpen: false, endingOpen: false };
  ui.blocking = () => ui.stack > 0 || ui.phoneOpen || ui.pauseOpen || ui.startOpen || ui.stepsOpen || ui.endingOpen;

  // ----- toasts -----
  ui.toast = (text, kind) => {
    const box = $('toasts'); if (!box) return;
    const t = el('div', 'toast ' + (kind || 'info')); t.textContent = text; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3600);
  };

  // ----- fade for time skips -----
  ui.fade = () => { const f = $('fade'); if (!f) return; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 420); };

  // ----- menus -----
  let current = null;
  ui.menu = (cfg) => {
    closeMenu(false);
    const root = $('modal'), box = $('modalBox');
    const opts = (cfg.options || []).slice();
    box.innerHTML = '';
    box.appendChild(el('h2', '', esc(cfg.title || '')));
    if (cfg.text) box.appendChild(el('p', 'mtext', esc(cfg.text)));
    const list = el('div', 'mopts');
    opts.forEach((o, i) => {
      const b = el('button', 'mopt' + (o.disabled ? ' dis' : ''));
      b.type = 'button';
      b.innerHTML = '<span class="mk">' + (i < 9 ? i + 1 : '') + '</span><span class="ml">' + esc(o.label) + (o.note ? '<small>' + esc(o.note) + '</small>' : '') + '</span>';
      if (!o.disabled) b.addEventListener('click', () => pick(o));
      list.appendChild(b);
    });
    box.appendChild(list);
    const close = el('button', 'mclose', 'Close'); close.type = 'button'; close.addEventListener('click', () => closeMenu(true));
    box.appendChild(close);
    root.hidden = false; ui.stack = 1; current = { opts, cfg };
    (list.querySelector('button:not(.dis)') || close).focus();
  };
  function pick(o) { closeMenu(false); try { o.run && o.run(); } finally { ui.refresh(); } }
  function closeMenu(user) { const r = $('modal'); if (r) r.hidden = true; ui.stack = 0; current = null; }
  ui.closeMenu = () => closeMenu(true);
  window.addEventListener('keydown', (e) => {
    if (!current) return;
    if (e.key === 'Escape') { closeMenu(true); e.stopPropagation(); return; }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9 && current.opts[n - 1] && !current.opts[n - 1].disabled) { e.preventDefault(); pick(current.opts[n - 1]); }
  }, true);

  // ----- practical mini-game: put the steps in the right order -----
  ui.steps = ({ title, course, steps, onDone }) => {
    const root = $('steps'), box = $('stepsBox');
    ui.stepsOpen = true; root.hidden = false; box.innerHTML = '';
    box.appendChild(el('h2', '', esc(title)));
    box.appendChild(el('p', 'mtext', esc((course ? course + ': ' : '') + 'tap the steps in the correct order.')));
    const order = steps.map((s, i) => ({ s, i }));
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let next = 0, mistakes = 0;
    const log = el('ol', 'slog'); const list = el('div', 'mopts');
    order.forEach((o) => {
      const b = el('button', 'mopt'); b.type = 'button'; b.innerHTML = '<span class="ml">' + esc(o.s) + '</span>';
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (o.i === next) {
          b.disabled = true; b.classList.add('okstep'); log.appendChild(el('li', '', esc(o.s))); next++;
          if (next === steps.length) {
            const score = Math.max(0, 1 - mistakes * 0.2);
            const done = el('button', 'mclose primary', 'Finish (' + Math.round(score * 100) + '%)'); done.type = 'button';
            done.addEventListener('click', () => { root.hidden = true; ui.stepsOpen = false; onDone(score); });
            box.appendChild(done); done.focus();
          }
        } else { mistakes++; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 400); ui.toast('Wrong step. That costs marks.', 'warn'); }
      });
      list.appendChild(b);
    });
    box.appendChild(list); box.appendChild(log);
  };

  // ----- ending -----
  ui.ending = (info) => {
    const g = ui.game; if (!g) return;
    ui.endingOpen = true;
    const s = g.s, box = $('endBox'); $('ending').hidden = false;
    const grad = info.type === 'graduated';
    box.innerHTML = '<h2>' + (grad ? 'You graduated!' : 'Your journey ends here') + '</h2>' +
      '<p class="mtext">' + (grad ? 'Class of degree: <b>' + esc(info.cls) + '</b>.' : 'You were withdrawn for poor academic performance.') + ' Final CGPA <b>' + info.cgpa.toFixed(2) + '</b>.</p>' +
      '<ul class="endlist"><li>Semesters: ' + s.history.length + '</li><li>Lectures attended: ' + s.stats.lectures + '</li><li>Hours studied: ' + Math.round(s.stats.studyMin / 60) + '</li><li>Hustles done: ' + s.stats.hustles + '</li><li>Total earned: ' + naira(s.stats.earned) + '</li></ul>';
    const a = el('button', 'mclose', 'Keep exploring'); a.type = 'button';
    a.addEventListener('click', () => { $('ending').hidden = true; ui.endingOpen = false; s.flags.sandbox = true; });
    const b = el('button', 'mclose primary', 'New student'); b.type = 'button';
    b.addEventListener('click', () => { $('ending').hidden = true; ui.endingOpen = false; ui.onNewStudent && ui.onNewStudent(); });
    box.appendChild(b); box.appendChild(a);
  };

  // ----- HUD -----
  const bars = [['energy', 'Energy'], ['hunger', 'Food'], ['hygiene', 'Clean'], ['stress', 'Stress'], ['phone', 'Phone']];
  ui.refresh = () => {
    const g = ui.game; if (!g) return;
    const s = g.s;
    const set = (id, v) => { const e = $(id); if (e) e.innerHTML = v; };
    set('hudMoney', '<b>' + naira(s.cash) + '</b> cash <span class="sub">' + naira(s.bank) + ' in bank</span>');
    set('hudClock', '<b>' + DAYS[weekdayOf(s)] + ' ' + fmtClock(todOf(s)) + '</b><span class="sub">' + semLabel(s) + ' \u00b7 Day ' + Math.min(21, semDayOf(s)) + '/21</span>');
    bars.forEach(([k, label]) => {
      const v = Math.round(s[k]), bad = k === 'stress' ? v > 70 : v < 25;
      const f = $('bar_' + k); if (f) { f.style.width = v + '%'; f.parentNode.classList.toggle('low', bad); }
    });
    const power = g.powerOn('hostel'), w = g.waterAvailable();
    const rain = g.rainingNow();
    set('hudStatus',
      '<span class="chip ' + (power ? 'ok' : 'bad') + '">Light ' + (power ? 'on' : 'OFF') + '</span>' +
      '<span class="chip ' + (w ? 'ok' : 'bad') + '">Water ' + (s.hostel.type === 'vip' ? 'on' : s.hostel.tank + ' bkt') + '</span>' +
      (s.carryWater ? '<span class="chip warn">Carrying ' + s.carryWater + '</span>' : '') +
      (s.sick ? '<span class="chip bad">Sick</span>' : '') +
      '<span class="chip">' + (rain ? 'Rain' : s.weather.type === 'cloud' ? 'Cloudy' : 'Clear') + '</span>');
    const unread = s.messages.filter((m) => !m.read).length;
    const pb = $('btnPhone'); if (pb) pb.dataset.badge = unread ? String(unread) : '';
  };
  ui.setPrompt = (t) => { const p = $('prompt'); if (!p) return; p.hidden = !t; if (t) p.textContent = t; const a = $('btnAct'); if (a) a.classList.toggle('ready', !!t); };

  // ----- pause -----
  ui.openPause = () => { $('pause').hidden = false; ui.pauseOpen = true; };
  ui.closePause = () => { $('pause').hidden = true; ui.pauseOpen = false; };

  return ui;
}

// ----- start screen -----
export function buildStart(onStart, onContinue, hasSave) {
  const root = $('start'), box = $('startBox');
  box.innerHTML = '';
  box.appendChild(el('div', 'logo', 'PERM SITE <span>CAMPUS</span>'));
  box.appendChild(el('p', 'tag', 'Your Campus. Your Struggle. Your Story.'));
  box.appendChild(el('p', 'tag', 'Version 11: driving, smoother graphics, music'));
  box.appendChild(el('p', 'mtext', 'A Nigerian university life simulation inspired by the University of Uyo, Permanent Site. Fetch water, chase lectures, beat the power cuts and decide how your story goes.'));
  const home = el('div', 'mopts');
  const nb = el('button', 'mopt big', '<span class="ml">New student</span>'); nb.type = 'button';
  home.appendChild(nb);
  if (hasSave) { const cb = el('button', 'mopt big', '<span class="ml">Continue<small>Pick up where you stopped</small></span>'); cb.type = 'button'; cb.addEventListener('click', onContinue); home.appendChild(cb); }
  box.appendChild(home);
  nb.addEventListener('click', () => {
    box.innerHTML = '';
    box.appendChild(el('h2', '', 'Create your student'));
    const form = el('div', 'form');
    form.innerHTML = '<label>Your name<input id="fName" maxlength="16" value="" placeholder="e.g. Ekemini"></label>' +
      '<label>Department<select id="fDept">' + Object.keys(DEPTS).map((k) => '<option value="' + k + '">' + esc(DEPTS[k].name) + '</option>').join('') + '</select></label>';
    box.appendChild(form);
    let gender = 'male';
    const picks = el('div', 'diffs');
    [['male', 'Male', 'His own wardrobe and lifestyle'], ['female', 'Female', 'Her own wardrobe and lifestyle']].forEach(([k, label, blurb]) => {
      const c = el('button', 'diff' + (k === gender ? ' sel' : ''), '<b>' + label + '</b><small>' + blurb + '</small>'); c.type = 'button';
      c.addEventListener('click', () => { gender = k; [...picks.children].forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); });
      picks.appendChild(c);
    });
    form.firstElementChild.after(el('b', '', 'Gender'), picks);
    box.appendChild(el('p', 'mtext', 'Choose your starting circumstances:'));
    const diffs = el('div', 'diffs'); let chosen = 'normal';
    Object.keys(DIFFICULTIES).forEach((k) => {
      const d = DIFFICULTIES[k];
      const c = el('button', 'diff' + (k === chosen ? ' sel' : ''), '<b>' + d.label + '</b><small>' + esc(d.blurb) + '</small>'); c.type = 'button';
      c.addEventListener('click', () => { chosen = k; [...diffs.children].forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); });
      diffs.appendChild(c);
    });
    box.appendChild(diffs);
    const go = el('button', 'mclose primary', 'Start the semester'); go.type = 'button';
    go.addEventListener('click', () => onStart({ name: ($('fName').value || '').trim() || 'Student', dept: $('fDept').value, gender, difficulty: chosen }));
    box.appendChild(go);
  });
  box.appendChild(el('p', 'help', '<b>Controls</b> \u2014 Move: W A S D or arrow keys \u00b7 Run: Shift \u00b7 Look: drag with the mouse \u00b7 Use / talk: E \u00b7 Phone: P \u00b7 Menu: Esc. On a phone: left thumb to move, drag the right side to look, tap the big button to use things.'));
  root.hidden = false;
}
