// (GalStrike) phone tier: small wall and roof pieces are not drawn (geom.js, rooftops.js), so their collision goes too: the
// player must not bump into something that is not there. Which bodies that is takes seconds to work out (every drawn
// triangle against every body), so it is done once: tools/phone-solids.mjs writes one bit per body, in the order the city
// is built. Run it again after a change to the buildings or roofs. If the city no longer matches the file, nothing is
// removed: an unseen obstacle is better than a hole in a wall. ?allsolids = ignore the file
import { isPhone } from '../render/quality.js';

export const HEAD = 16; // bytes: number of bodies, sum of types and kinds, sum of all box values (float64)
export function fingerprint(S, n) {
  let k = 0, sum = 0;
  for (let i = 0; i < n; i++) k = (Math.imul(k, 31) + S.t[i] * 32 + S.k[i]) >>> 0;
  for (let i = 0; i < n * 6; i++) sum += Math.abs(S.b[i]);
  return { n, k, sum };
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
  if (!h || h.getUint32(0, true) !== f.n || h.getUint32(4, true) !== f.k || Math.abs(h.getFloat64(8, true) - f.sum) > 0.05) { console.warn('[city] phone-solids.bin does not fit this city: all collision bodies kept'); return 0; }
  const bits = new Uint8Array(buf, HEAD); let c = 0;
  for (let i = 0; i < n; i++) if (bits[i >> 3] >> (i & 7) & 1) { S.remove(i); c++; }
  console.log(`[city] phone tier: ${c} bodies without a drawn piece removed`);
  return c;
}
