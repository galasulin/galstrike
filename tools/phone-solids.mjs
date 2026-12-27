// Writes public/assets/city/phone-solids.bin: the collision bodies that lose everything drawn on them in the phone tier
// (src/world/phonesolids.js). Run after a change to the buildings or roofs:   node --max-old-space-size=7000 tools/phone-solids.mjs
//   node tools/phone-solids.mjs --check   writes nothing and fails when the file no longer fits the city (run before every deploy)
// It builds the city twice in Node with a stand-in for the browser (no GPU): with every small piece, and as a phone does.
// A body goes when it had something drawn on it and
//   - less than 25 % of that is left (counted two ways: the area inside the body without its lowest 12 cm, and the whole
//     triangles centred in it, down to 3 cm), and
//   - at most 100 cm2 of what is drawn inside it now is not covered by a body that stays, and
//   - it is shorter than 4 m (a wall never opens).
import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url))), OUT = root + '/public/assets/city/phone-solids.bin', CHECK = process.argv.includes('--check'), step = process.argv[2] === '--check' ? undefined : process.argv[2], TMP = process.argv[3];
if (!step) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-solids-'));
  for (const s of ['full', 'phone']) { const r = spawnSync(process.execPath, ['--max-old-space-size=7000', fileURLToPath(import.meta.url), s, dir, ...(CHECK ? ['--check'] : [])], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
  fs.rmSync(dir, { recursive: true }); process.exit(0);
}
const query = step === 'full' ? '?lite=1&evenslices' : '?lite=2&allsolids';
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
def('window', globalThis); def('self', globalThis); def('location', { search: query, href: 'http://127.0.0.1/' + query, origin: 'http://127.0.0.1', pathname: '/' });
def('innerWidth', 1280); def('innerHeight', 720); def('devicePixelRatio', 1); def('matchMedia', () => ({ matches: false, addEventListener() {} })); def('localStorage', { getItem: () => null, setItem() {} });
def('addEventListener', () => {}); def('requestAnimationFrame', f => setTimeout(f, 0));
const ctx2d = c => new Proxy({ canvas: c, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
  createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({}) }, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => (t[k] = v, true) });
class Cv { constructor() { this.width = 300; this.height = 150; this.style = {}; } getContext(k) { return k === '2d' ? (this._c ??= ctx2d(this)) : null; } addEventListener() {} setAttribute() {} remove() {} }
const el = () => new Proxy({ style: {}, classList: { contains: () => false, add() {}, remove() {} } }, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => (t[k] = v, true) });
const key = u => 'assets/' + String(u).split('?')[0].split('assets/')[1];
class Img { constructor() { this.L = {}; } addEventListener(k, f) { this.L[k] = f; } removeEventListener() {} set src(u) { this._s = u; this.width = this.naturalWidth = this.height = this.naturalHeight = 512; this.complete = true; setTimeout(() => { this.onload?.({}); this.L.load?.call(this, {}); }, 0); } get src() { return this._s; } }
def('HTMLImageElement', Img); def('Image', Img); def('HTMLCanvasElement', Cv); def('OffscreenCanvas', Cv);
def('document', { createElement: t => t === 'canvas' ? new Cv() : el(), createElementNS: (n, t) => t === 'img' ? new Img() : t === 'canvas' ? new Cv() : el(), documentElement: el(), body: el(), addEventListener() {}, getElementById: () => null, fonts: { load: async () => [], ready: Promise.resolve() } });
class Bm { constructor() { this.width = 2048; this.height = 2048; } close() {} } def('ImageBitmap', Bm); def('createImageBitmap', async () => new Bm()); def('ProgressEvent', class { constructor(t) { this.type = t; } });
const rf = globalThis.fetch; def('fetch', async u => { const s = typeof u === 'string' ? u : u.url || String(u); if (s.startsWith('blob:') || s.startsWith('data:')) return rf(s); const p = root + '/public/' + key(s); return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 }); });
def('Request', class { constructor(u) { this.url = String(u); } });
const { createServer } = await import(pathToFileURL(createRequire(root + '/package.json').resolve('vite')).href);
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, cacheDir: path.join(os.tmpdir(), 'phone-solids-vite') });
const say = console.log; console.log = console.warn = () => {};
const { buildCity } = await server.ssrLoadModule('/src/world/city.js'), THREE = await server.ssrLoadModule('three'), { HEAD, RUN, ROW, runPrint } = await server.ssrLoadModule('/src/world/phonesolids.js');
const scene = new THREE.Scene(), capabilities = { maxTextureSize: 16384, getMaxAnisotropy: () => 16, isWebGL2: true, maxTextures: 16 };
const renderer = new Proxy({ capabilities, getContext: () => ({ getExtension: () => null, getParameter: () => 16384 }), info: { render: {}, memory: {}, programs: [] }, shadowMap: {}, state: {}, getSize: v => v.set(1280, 720), getDrawingBufferSize: v => v.set(1280, 720), getPixelRatio: () => 1, getRenderTarget: () => null, domElement: new Cv() }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true });
const C = (await buildCity({ scene, renderer })).collision, end = C.built, b = C.bb;
const CELL = 3, EPS = 0.03, COVER = 0.04, long = (i) => { const j = i * 6; return Math.max(b[j + 3] - b[j], b[j + 4] - b[j + 1], b[j + 5] - b[j + 2]); };
// the lowest part of a body does not count: roof coverings and paving run through it
const floor = (i) => { const h = b[i * 6 + 4] - b[i * 6 + 1]; return b[i * 6 + 1] + Math.min(0.12, h / 3); };
const grid = (pick) => { const m = new Map(); for (let i = 0; i < end; i++) { if (!pick(i)) continue; const j = i * 6; for (let z = Math.floor((b[j + 2] - COVER) / CELL); z <= Math.floor((b[j + 5] + COVER) / CELL); z++) for (let x = Math.floor((b[j] - COVER) / CELL); x <= Math.floor((b[j + 3] + COVER) / CELL); x++) { const k = x * 100003 + z; const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } } return m; };
let P = new Float64Array(64), R = new Float64Array(64); const V = new Float64Array(9);
const clip = (n, a, v, up) => { let m = 0; for (let i = 0; i < n; i++) { const p = i * 3, q = (i + 1) % n * 3, dp = up ? P[p + a] - v : v - P[p + a], dq = up ? P[q + a] - v : v - P[q + a]; if (dp >= 0) { R[m++] = P[p]; R[m++] = P[p + 1]; R[m++] = P[p + 2]; } if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); for (let k = 0; k < 3; k++) R[m++] = P[p + k] + (P[q + k] - P[p + k]) * t; } } const w = P; P = R; R = w; return m / 3; };
const inside = (i) => { const j = i * 6; P.set(V); let n = 3; for (let a = 0; a < 3 && n > 2; a++) { n = clip(n, a, a === 1 ? floor(i) : b[j + a] - EPS, true); if (n > 2) n = clip(n, a, b[j + 3 + a] + EPS, false); } return n; };
const area = (n) => { let x = 0, y = 0, z = 0; for (let q = 3; q < n * 3 - 3; q += 3) { const ux = P[q] - P[0], uy = P[q + 1] - P[1], uz = P[q + 2] - P[2], wx = P[q + 3] - P[0], wy = P[q + 4] - P[1], wz = P[q + 5] - P[2]; x += uy * wz - uz * wy; y += uz * wx - ux * wz; z += ux * wy - uy * wx; } return Math.hypot(x, y, z) / 2; };
const A = new Float32Array(end), W = new Float32Array(end); // drawn area: inside the body, and of whole triangles centred in it
// calls f(body, corners) for every drawn triangle inside a picked body. Everything of the city that has its final place
// (not the far stand-ins, the shading overlays or the instanced props, whose bodies come later)
const eachInside = (cells, f) => {
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    const g = o.geometry, p = g?.attributes?.position; if (!o.isMesh || o.isInstancedMesh || !p || /Lod|roofAO|roofStreaks|streetGrime/.test(o.name)) return;
    const I = g.index?.array, N = I ? I.length : p.count, D = p.isInterleavedBufferAttribute ? p.data.array : p.array, st = p.isInterleavedBufferAttribute ? p.data.stride : p.itemSize, u = p.normalized ? 1 / 32767 : 1, e = o.matrixWorld.elements;
    for (let t = 0; t < N; t += 3) {
      let lx = Infinity, ly = Infinity, lz = Infinity, hx = -Infinity, hy = -Infinity, hz = -Infinity; const T = [];
      for (let q = 0; q < 3; q++) { const w = (I ? I[t + q] : t + q) * st, X = D[w] * u, Y = D[w + 1] * u, Z = D[w + 2] * u, x = e[0] * X + e[4] * Y + e[8] * Z + e[12], y = e[1] * X + e[5] * Y + e[9] * Z + e[13], z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; T.push(x, y, z); lx = Math.min(lx, x); hx = Math.max(hx, x); ly = Math.min(ly, y); hy = Math.max(hy, y); lz = Math.min(lz, z); hz = Math.max(hz, z); }
      if (hx - lx > 500 || hz - lz > 500) continue; // sea and ground sheets
      const zc = Math.floor(lz / CELL), xc = Math.floor(lx / CELL);
      for (let z = zc; z <= Math.floor(hz / CELL); z++) for (let x = xc; x <= Math.floor(hx / CELL); x++) for (const i of cells.get(x * 100003 + z) ?? []) {
        const j = i * 6; if (lx > b[j + 3] + EPS || hx < b[j] - EPS || lz > b[j + 5] + EPS || hz < b[j + 2] - EPS || ly > b[j + 4] + EPS || hy < b[j + 1]) continue;
        if (x > xc && Math.floor((b[j] - COVER) / CELL) < x || z > zc && Math.floor((b[j + 2] - COVER) / CELL) < z) continue; // seen in an earlier cell
        V.set(T); const n = inside(i); if (n > 2) f(i, n);
        const X = (T[0] + T[3] + T[6]) / 3, Y = (T[1] + T[4] + T[7]) / 3, Z = (T[2] + T[5] + T[8]) / 3;
        if (X > b[j] - EPS && X < b[j + 3] + EPS && Z > b[j + 2] - EPS && Z < b[j + 5] + EPS && Y < b[j + 4] + EPS && Y > b[j + 1] + Math.min(EPS, (b[j + 4] - b[j + 1]) / 2)) { P.set(V); W[i] += area(3); }
      }
    }
  });
};
if (step === 'full') { eachInside(grid(i => long(i) < 4), (i, n) => { A[i] += area(n); }); fs.writeFileSync(TMP + '/full.bin', Buffer.concat([Buffer.from(A.buffer), Buffer.from(W.buffer)])); }
else {
  const buf = fs.readFileSync(TMP + '/full.bin'), F = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)); if (F.length !== end * 2) throw new Error('the two cities differ');
  const hits = new Map(); eachInside(grid(i => long(i) < 4 && Math.max(F[i], F[end + i]) > 1e-3), (i, n) => { A[i] += area(n); let l = hits.get(i); if (!l) hits.set(i, l = []); l.push(P.slice(0, n * 3)); });
  const may = new Uint8Array(end); for (let i = 0; i < end; i++) may[i] = long(i) < 4 && Math.max(F[i], F[end + i]) > 1e-3 && A[i] <= 0.25 * F[i] && W[i] <= 0.25 * F[end + i] ? 1 : 0;
  const all = grid(() => true);
  const covered = (x, y, z) => { for (const i of all.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) ?? []) { if (may[i]) continue; const j = i * 6; if (x > b[j] - COVER && x < b[j + 3] + COVER && z > b[j + 2] - COVER && z < b[j + 5] + COVER && y > b[j + 1] - COVER && y < b[j + 4] + COVER) return true; } return false; };
  const bare = (i) => { let s = 0; for (const p of hits.get(i) ?? []) { const n = p.length / 3; let mx = 0, my = 0, mz = 0, c = 0; for (let q = 0; q < p.length; q += 3) { mx += p[q] / n; my += p[q + 1] / n; mz += p[q + 2] / n; } if (!covered(mx, my, mz)) c++; for (let q = 0; q < p.length; q += 3) if (!covered(p[q] * 0.9 + mx * 0.1, p[q + 1] * 0.9 + my * 0.1, p[q + 2] * 0.9 + mz * 0.1)) c++; if (c) { P.set(p); s += area(n) * c / (n + 1); } } return s; };
  // the worst first: a body that stays may cover what its neighbours still show
  const order = []; for (let i = 0; i < end; i++) if (may[i]) { const s = bare(i); if (s > 0.01) order.push([s, i]); } order.sort((x, y) => y[0] - x[0]);
  for (const [, i] of order) if (bare(i) > 0.01) may[i] = 0;
  let k = 0, c = 0; for (let i = 0; i < end; i++) k = (Math.imul(k, 31) + C.type[i] * 32 + C.kind[i]) >>> 0;
  const T = HEAD + Math.ceil(end / 8), bits = Buffer.alloc(T + Math.ceil(end / RUN) * ROW), S = { t: C.type, k: C.kind, b };
  for (let a = 0, q = T; a < end; a += RUN, q += ROW) { const p = runPrint(S, a, Math.min(end, a + RUN)); bits.writeUInt32LE(p.k, q); bits.writeDoubleLE(p.sum, q + 4); }
  for (let i = 0; i < end; i++) if (may[i]) { bits[HEAD + (i >> 3)] |= 1 << (i & 7); c++; }
  bits.writeUInt32LE(end, 0); bits.writeUInt32LE(k, 4); bits.writeDoubleLE(C.boxSum, 8); 
  if (CHECK) {
    const old = fs.existsSync(OUT) ? fs.readFileSync(OUT) : Buffer.alloc(HEAD); let diff = 0; for (let i = HEAD; i < Math.max(old.length, bits.length); i++) for (let x = (old[i] ?? 0) ^ (bits[i] ?? 0); x; x &= x - 1) diff++;
    if (old.readUInt32LE(0) !== end || old.readUInt32LE(4) !== k || !(Math.abs(old.readDoubleLE(8) - C.boxSum) < 0.05) || diff) { console.error(`public/assets/city/phone-solids.bin does not fit the city (${diff} bodies differ). Run: node tools/phone-solids.mjs`); process.exit(1); }
    say('phone-solids.bin fits the city'); await server.close(); process.exit(0);
  }
  fs.writeFileSync(OUT, bits);
  say(`${end} bodies, ${c} without a drawn piece on a phone; ${(bits.length / 1024).toFixed(0)} KB`);
}
await server.close(); process.exit(0);
