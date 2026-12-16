// Save and load with localStorage. Every call is wrapped: some browsers block storage inside iframes.
import { SAVE_KEY } from './data.js?v=11';

export function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
export function saveGame(state, extra) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ state, extra: extra || {}, at: Date.now() })); return true; } catch (e) { return false; }
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !d.state || d.state.v !== 1) return null;
    return d;
  } catch (e) { return null; }
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
