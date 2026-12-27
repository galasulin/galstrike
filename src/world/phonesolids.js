// (GalStrike) phone tier: small wall and roof pieces are not drawn (geom.js, rooftops.js), so their collision goes too: the
// player must not bump into something that is not there. Which bodies that is takes seconds to work out (every drawn
// triangle against every body), so it is done once: tools/phone-solids.mjs writes one bit per body, in the order the city
// is built. Run it again after a change to the buildings or roofs. ?allsolids = ignore the file
// Another browser may place the equipment of a roof or two differently (its sin / cos end in other digits), and every later body
// then has another number. So the file also has a fingerprint for each run of RUN bodies: a run that does not fit keeps all its bodies
// (an unseen obstacle is better than a hole in a wall), and the runs after it are found again up to SHIFT bodies away
import { isPhone } from '../render/quality.js';

export const HEAD = 16; // bytes: number of bodies, sum of types and kinds, sum of all box values (float64)
export function fingerprint(S, n) {
  let k = 0, sum = 0;
  for (let i = 0; i < n; i++) k = (Math.imul(k, 31) + S.t[i] * 32 + S.k[i]) >>> 0;
  for (let i = 0; i < n * 6; i++) sum += Math.abs(S.b[i]);
  return { n, k, sum };
}
export const RUN = 256, SHIFT = 96, ROW = 12; // a row of the table after the bits: types and kinds (uint32), box values weighted by place (float64)
export function runPrint(S, a, e) {
  let k = 0, sum = 0;
  for (let i = a, w = 1; i < e; i++, w += 1 / 97) { k = (Math.imul(k, 31) + S.t[i] * 32 + S.k[i]) >>> 0; for (let j = i * 6; j < i * 6 + 6; j++) sum += Math.abs(S.b[j]) * w; }
  return { k, sum };
}
export function matchRuns(S, n, h, m) { // m = bodies in the file; for each run its shift, or null
  const T = HEAD + Math.ceil(m / 8), out = []; let d = 0;
  if (h.byteLength < T + Math.ceil(m / RUN) * ROW) return out;
  for (let a = 0, q = T; a < m; a += RUN, q += ROW) {
    const len = Math.min(RUN, m - a), k = h.getUint32(q, true), sum = h.getFloat64(q + 4, true);
    const fits = (s) => { if (a + s < 0 || a + s + len > n) return false; const p = runPrint(S, a + s, a + s + len); return p.k === k && Math.abs(p.sum - sum) < 0.5; };
    let at = fits(d) ? d : null; for (let s = 1; at === null && s <= SHIFT; s++) at = fits(d + s) ? d + s : fits(d - s) ? d - s : null;
    out.push(at); if (at !== null) d = at;
  }
  return out;
}
export async function loadPhoneMask() {
  if (!isPhone() || /[?&]allsolids\b/.test(location.search)) return null;
  try { const r = await fetch(import.meta.env.BASE_URL + 'assets/city/phone-solids.bin'); return r.ok ? await r.arrayBuffer() : null; } catch (e) { return null; }
}
export function applyPhoneMask(S, n, buf) {
  if (!isPhone()) return 0;
  const f = fingerprint(S, n); S.boxSum = f.sum;
  if (/[?&]allsolids\b/.test(location.search)) return 0;
  const h = buf?.byteLength >= HEAD ? new DataView(buf) : null;
  // the sum may differ in the last digits between browsers (sin / cos), by far less than one changed body would
  const m = h ? h.getUint32(0, true) : 0, whole = h && m === f.n && h.getUint32(4, true) === f.k && Math.abs(h.getFloat64(8, true) - f.sum) <= 0.05;
  const runs = whole || !h ? null : matchRuns(S, n, h, m), lost = runs ? runs.filter(d => d === null).length : 0;
  if (!whole && (!runs?.length || lost > runs.length / 20)) { console.warn('[city] phone-solids.bin does not fit this city: all collision bodies kept'); return 0; }
  const bits = new Uint8Array(buf, HEAD), drop = []; let c = 0;
  for (let i = 0; i < m; i++) if (bits[i >> 3] >> (i & 7) & 1) { const d = whole ? 0 : runs[i / RUN | 0]; if (d !== null) drop.push(i + d); }
  for (const i of drop) { S.remove(i); c++; }
  S.maskLost = lost;
  console.log(`[city] phone tier: ${c} bodies without a drawn piece removed${lost ? `, ${lost} of ${runs.length} runs kept whole` : ''}`);
  return c;
}
