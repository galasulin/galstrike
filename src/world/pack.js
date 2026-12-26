// (GalStrike memory) Packed vertices for the city tiles' biggest meshes: roofs (15 M vertices) and wall details (18 M).
// One interleaved Int16 record of 16 bytes per vertex:
//   0-2  position, -1..1 in steps of ~7 mm. The mesh matrix turns it into metres, so shadow maps and every other pass work
//        unchanged
//   3    five more bits per axis: the drawn mesh is exact to ~0.2 mm, the step a 32-bit float has at the city's far edges
//   4-5  normal, octahedral
//   6-7  two free 16-bit values (roofs: row number in the face table; details: row number in the colour table, part + u)
// Direct3D has no 3 x 16-bit and no 'integer read as float' vertex formats (the browser would keep a second, converted copy):
// position is declared with 4 values, normals are normalised, and 3 and 6-7 are read as integers
import * as THREE from 'three';
import { bigData } from '../render/bigdata.js';
import { GrowBuf } from './growbuf.js';

const Q = 32767, int = (a) => { a.gpuType = THREE.IntType; return a; };
export function packVerts(P, N, n, A, B) { // P: xyz floats, N: Int16 x4, A / B: arrays of 16-bit values
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0, e = n * 3; i < e; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, s = Math.max(x1 - x0, y1 - y0, z1 - z0, 0.01) / 65532, k = 1 / s;
  const D = new Int16Array(n * 8); let r2 = 0, na = 0, nb = 0, nc = 0, nu = 0, nv = 0; // the last normal and its packed form: a face's corners share it
  for (let i = 0, p = 0, o = 0; i < n; i++, p += 3, o += 8) {
    const x = (P[p] - cx) * k, y = (P[p + 1] - cy) * k, z = (P[p + 2] - cz) * k;
    const X = (x + 32768.5 | 0) - 32768, Y = (y + 32768.5 | 0) - 32768, Z = (z + 32768.5 | 0) - 32768; // Math.round, faster
    let lx = (x - X) * 32 + 16.5 | 0, ly = (y - Y) * 32 + 16.5 | 0, lz = (z - Z) * 32 + 16.5 | 0; if (lx > 31) lx = 31; if (ly > 31) ly = 31; if (lz > 31) lz = 31;
    D[o] = X; D[o + 1] = Y; D[o + 2] = Z; D[o + 3] = lx | ly << 5 | lz << 10;
    const d = x * x + y * y + z * z; if (d > r2) r2 = d;
    const q = i * 4, a = N[q], b = N[q + 1], c = N[q + 2];
    if (a !== na || b !== nb || c !== nc) {
      na = a; nb = b; nc = c; const t = 32767 / ((a < 0 ? -a : a) + (b < 0 ? -b : b) + (c < 0 ? -c : c) || 1);
      let u = a * t, v = b * t;
      if (c < 0) { const w = u; u = (32767 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (32767 - Math.abs(w)) * (v < 0 ? -1 : 1); }
      nu = Math.round(u); nv = Math.round(v);
    }
    D[o + 4] = nu; D[o + 5] = nv; D[o + 6] = A[i]; D[o + 7] = B[i];
  }
  const g = new THREE.BufferGeometry(), I = new THREE.InterleavedBuffer(D, 8);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(I, 4, 0, true));
  g.setAttribute('aLow', int(new THREE.InterleavedBufferAttribute(I, 1, 3)));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(I, 2, 4, true));
  g.setAttribute('aRow', int(new THREE.InterleavedBufferAttribute(I, 2, 6)));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(x0 - cx, y0 - cy, z0 - cz).multiplyScalar(k).subScalar(1).divideScalar(Q), new THREE.Vector3(x1 - cx, y1 - cy, z1 - cz).multiplyScalar(k).addScalar(1).divideScalar(Q));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), (Math.sqrt(r2) + 2) / Q);
  g.userData.packed = { s: s * Q, cx, cy, cz };
  return g;
}
// tilebatch.js: the mesh that draws a packed geometry carries its scale and origin
export function placePacked(m) {
  const p = m.geometry.userData.packed; if (!p) return;
  m.position.set(p.cx, p.cy, p.cz); m.scale.setScalar(p.s); m.updateMatrix();
}

// Rows of three 32-bit numbers, each distinct row stored once (open addressing, no objects), read by the vertex shader
const W = 1024;
export class RowTable {
  constructor(bits = 16) { this.H = new Int32Array(1 << bits).fill(-1); this.r = new GrowBuf(Uint32Array, 4096); this.n = 0; }
  _slot(H, a, b, c) {
    let h = Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 13;
    const m = H.length - 1, R = this.r.a; h &= m;
    for (let i; (i = H[h]) >= 0; h = h + 1 & m) if (R[i * 3] === a && R[i * 3 + 1] === b && R[i * 3 + 2] === c) break;
    return h;
  }
  of(a, b, c) { // unsigned 32-bit numbers
    const h = this._slot(this.H, a, b, c), i = this.H[h]; if (i >= 0) return i;
    const o = this.r.room(3), R = this.r.a; R[o] = a; R[o + 1] = b; R[o + 2] = c; this.H[h] = this.n;
    if (++this.n * 2 > this.H.length) {
      const H = new Int32Array(this.H.length * 2).fill(-1);
      for (let k = 0; k < this.n; k++) H[this._slot(H, this.r.a[k * 3], this.r.a[k * 3 + 1], this.r.a[k * 3 + 2])] = k;
      this.H = H;
    }
    return this.n - 1;
  }
  texture() { // once, after the last row
    const h = Math.max(1, Math.ceil(this.n / W)), d = new Uint32Array(W * h * 4), R = this.r.a;
    for (let i = 0; i < this.n; i++) { d[i * 4] = R[i * 3]; d[i * 4 + 1] = R[i * 3 + 1]; d[i * 4 + 2] = R[i * 3 + 2]; }
    this.H = this.r = null;
    const t = bigData(new THREE.DataTexture(d, W, h, THREE.RGBAIntegerFormat, THREE.UnsignedIntType)); t.needsUpdate = true; // nearest, no mipmaps
    return t;
  }
}

// Rows of 19 floats, each distinct row stored once: the facades' window grid, style and tint, the same for every corner of a wall
const FW = 2045; // 409 rows of 5 texels per texture line
export class FloatRows {
  constructor(bits = 17) { this.H = new Int32Array(1 << bits).fill(-1); this.r = new GrowBuf(Uint32Array, 20 << 14); this.n = 0; this.f = new Float32Array(20); this.u = new Uint32Array(this.f.buffer); }
  _slot(H, S, o) {
    let h = 0; for (let i = 0; i < 19; i++) h = Math.imul(h ^ S[o + i], 0x9E3779B1) ^ h >>> 15;
    const m = H.length - 1, R = this.r.a; h = (h ^ h >>> 13) & m;
    next: for (let i; (i = H[h]) >= 0; h = h + 1 & m) { for (let k = 0, q = i * 20; k < 19; k++) if (R[q + k] !== S[o + k]) continue next; break; }
    return h;
  }
  add() { // the row in this.f
    const h = this._slot(this.H, this.u, 0), i = this.H[h]; if (i >= 0) return i;
    const o = this.r.room(20); this.r.a.set(this.u, o); this.H[h] = this.n;
    if (++this.n * 2 > this.H.length) { const H = new Int32Array(this.H.length * 2).fill(-1); for (let k = 0; k < this.n; k++) H[this._slot(H, this.r.a, k * 20)] = k; this.H = H; }
    return this.n - 1;
  }
  texture() { // once, after the last row
    const h = Math.max(1, Math.ceil(this.n / 409)), d = new Uint32Array(FW * h * 4); d.set(this.r.a.subarray(0, this.r.length)); this.H = this.r = null;
    const t = bigData(new THREE.DataTexture(new Float32Array(d.buffer), FW, h, THREE.RGBAFormat, THREE.FloatType)); t.needsUpdate = true; // nearest, no mipmaps
    return t;
  }
}
export const FLOAT_ROWS = `#ifdef FAC_ATTRS
attribute vec4 aF; attribute vec4 aS; attribute vec4 aW; attribute vec4 aX; attribute vec3 aTint;
vec4 facRow(int k) { return k == 0 ? aF : k == 1 ? aS : k == 2 ? aW : k == 3 ? aX : vec4(aTint, 0.0); }
#else
attribute uint aRow; uniform highp sampler2D tFacRow;
vec4 facRow(int k) { int i = int(aRow); return texelFetch(tFacRow, ivec2((i % 409) * 5 + k, i / 409), 0); }
#endif`;
// The facades read their table with a 17th texture unit, in the vertex stage. A GPU without one gets the 19 values at every corner
// again (define FAC_ATTRS). WebGL 2 promises 16 vertex and 32 combined units, so this is only a safety net
export const facTable = { on: true };
export const pickFacTable = (vertexUnits, combinedUnits) => (facTable.on = vertexUnits >= 1 && combinedUnits >= 17);
export function rowAttributes(g, table, ids) { // row numbers -> the values themselves
  const R = new Float32Array(table.r.a.buffer);
  for (const [name, o, k] of [['aF', 0, 4], ['aS', 4, 4], ['aW', 8, 4], ['aX', 12, 4], ['aTint', 16, 3]]) {
    const D = new Float32Array(ids.length * k);
    for (let i = 0, w = 0; i < ids.length; i++) for (let j = 0, q = ids[i] * 20 + o; j < k; j++) D[w++] = R[q + j];
    g.setAttribute(name, new THREE.BufferAttribute(D, k));
  }
}
export function octNormals(N, n) { // floats xyz -> two 16-bit values, read back by packNormal()
  const D = new Int16Array(n * 2);
  for (let i = 0, q = 0; i < n * 2; i += 2, q += 3) {
    const a = N[q], b = N[q + 1], c = N[q + 2], t = 32767 / (Math.abs(a) + Math.abs(b) + Math.abs(c) || 1); let u = a * t, v = b * t;
    if (c < 0) { const w = u; u = (32767 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (32767 - Math.abs(w)) * (v < 0 ? -1 : 1); }
    D[i] = Math.round(u); D[i + 1] = Math.round(v);
  }
  return new THREE.BufferAttribute(D, 2, true);
}

// vertex shader side: PACK_PARS after <common>, packVertex() on the whole source
export const PACK_PARS = `
  attribute int aLow; attribute ivec2 aRow; uniform highp usampler2D tRow;
  uvec4 packRow(int i) { return texelFetch(tRow, ivec2(i % ${W}, i / ${W}), 0); }
  vec2 packHalves(uint v) { return vec2(float(v & 65535u), float(v >> 16)); }`;
export const packNormal = (vs) => vs
  .replace('#include <beginnormal_vertex>', `vec2 pkO = vec2(normal.xy);
    vec3 objectNormal = vec3(pkO, 1.0 - abs(pkO.x) - abs(pkO.y)); float pkT = max(-objectNormal.z, 0.0);
    objectNormal.xy += vec2(objectNormal.x >= 0.0 ? -pkT : pkT, objectNormal.y >= 0.0 ? -pkT : pkT); objectNormal = normalize(objectNormal);`);
export const packVertex = (vs) => packNormal(vs)
  .replace('#include <begin_vertex>', `vec3 transformed = vec3(position) + (vec3(float(aLow & 31), float((aLow >> 5) & 31), float((aLow >> 10) & 31)) - 16.0) / ${32 * Q}.0;`);
