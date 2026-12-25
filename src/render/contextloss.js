// (GalStrike perf) The browser can take the GPU away from the page (driver reset, laptop GPU switch, too many tabs). The
// city's arrays are released after their upload (freegeo.js), so the scene cannot be rebuilt in place: the page reloads.
// Before that: the game stops, progress / settings / position are written, the running mission is remembered for this tab,
// and the player sees a short message. At most MAX_RELOADS automatic reloads in WINDOW_MS; after that only the button
// reloads, so a GPU that keeps failing never puts the page in a reload loop.
import { t, isRtl } from '../ui/i18n.js';
import { stepDown } from './quality.js';

const LOG = 'gs.ctxLost', RESUME = 'gs.ctxResume'; // sessionStorage
export const MAX_RELOADS = 2, WINDOW_MS = 10 * 60000;
const READ_MS = 2000, GIVE_UP_MS = 7000; // time to read the message; how long to wait for the browser to give the GPU back

function readLog(now) {
  try { const a = JSON.parse(sessionStorage.getItem(LOG) || '[]'); return Array.isArray(a) ? a.filter(x => now - x >= 0 && now - x < WINDOW_MS) : []; } catch { return null; }
}
// true = this automatic reload is allowed (and is now counted). No sessionStorage: nothing can be counted, so never automatic
export function claimReload(now = Date.now()) {
  const log = readLog(now);
  if (!log || log.length >= MAX_RELOADS) return false;
  try { sessionStorage.setItem(LOG, JSON.stringify([...log, now])); return true; } catch { return false; }
}

// ?newgame would wipe the save that was just written, ?fresh would drop the position, ?q / ?lite would undo the step down
export function reloadUrl(href) {
  const u = new URL(href); for (const k of ['newgame', 'fresh', 'q', 'lite']) u.searchParams.delete(k); return u.toString();
}
function reload() { const u = reloadUrl(location.href); if (u !== location.href) location.replace(u); else location.reload(); }

// the running mission from before the reload, once (systems/index.js restarts it when the player presses Play)
export function takeResume(now = Date.now()) {
  try { const r = JSON.parse(sessionStorage.getItem(RESUME) || 'null'); sessionStorage.removeItem(RESUME); return r && now - r.at < WINDOW_MS ? r : null; } catch { return null; }
}

function message(auto) {
  const el = document.createElement('div');
  el.id = 'gs-ctx'; el.dir = isRtl() ? 'rtl' : 'ltr'; el.setAttribute('role', 'alert');
  el.style.cssText = 'position:fixed;inset:0;z-index:1001;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:rgba(4,8,20,.94);color:#fff;font:600 17px/1.6 "GalStrike Sans","Heebo Variable",sans-serif';
  const h = document.createElement('div'), p = document.createElement('div');
  h.style.cssText = 'font-size:26px;font-weight:800'; p.style.cssText = 'max-width:520px;color:#d7def0';
  h.textContent = t('gpu.lost'); p.textContent = t(auto ? 'gpu.reloading' : 'gpu.stopped');
  el.append(h, p);
  if (!auto) {
    const b = document.createElement('button');
    b.textContent = t('gpu.reload'); b.style.cssText = 'font:inherit;font-weight:800;color:#fff;background:#e3262f;border:0;padding:10px 22px;cursor:pointer';
    b.addEventListener('click', () => { try { sessionStorage.removeItem(LOG); } catch { /* blocked */ } reload(); });
    el.append(b); setTimeout(() => b.focus(), 0);
  }
  document.body.append(el);
}

// getCtx: the game context, or undefined while the game is still loading
export function watchContextLoss(canvas, getCtx) {
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); // allows the browser to restore it
    if (lost) return; lost = true;
    const ctx = getCtx(), sys = ctx?.sys;
    if (ctx) ctx.manualStep = true; // the main loop stops: nothing can hurt the player behind the message
    let mission = null;
    try { sys?.audio?.setPaused(true); } catch { /* sound is optional here */ }
    try { mission = sys?.missions?.snapshot() ?? null; sys?.saveNow?.(); } catch (err) { console.error('[gpu] saving before the reload failed', err); }
    try { if (mission) sessionStorage.setItem(RESUME, JSON.stringify({ at: Date.now(), mission })); } catch { /* blocked: the mission starts over */ }
    try { document.exitPointerLock?.(); } catch { /* not locked */ }
    const lighter = stepDown(), auto = claimReload(); // the next load is one quality step lighter
    console.warn(`[gpu] WebGL context lost: ${auto ? 'reloading' : 'reload limit reached'}${lighter ? `, next quality: ${lighter}` : ''}`);
    message(auto);
    if (!auto) return;
    // reload once the GPU is back (or after a while without it), and never in a hidden tab: the game cannot load there
    const at = performance.now(); let gone = false;
    const go = () => { if (gone) return; if (document.hidden) { document.addEventListener('visibilitychange', go, { once: true }); return; } gone = true; reload(); };
    canvas.addEventListener('webglcontextrestored', () => setTimeout(go, Math.max(0, READ_MS - (performance.now() - at))), { once: true });
    setTimeout(go, GIVE_UP_MS);
  });
}
