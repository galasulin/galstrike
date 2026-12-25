// OWNER: city agent. Small immediate-mode mesh builder (positions/normals/colors/uv + optional per-vertex "part").
import * as THREE from 'three';
import { GrowBuf } from './growbuf.js';
import { packVerts, RowTable } from './pack.js';
import { smallPiece } from '../render/quality.js';

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();
// (GalStrike perf) the normal matrix (a 3x3 inverse) was recomputed for every vertex; it is now recomputed only when
// the transform changes (same matrix object with the same 16 elements -> same _nm, bit for bit)
let _nmSrc = null; const _nmEl = new Float64Array(16);
function nmFor(m) {
  const e = m.elements;
  if (m === _nmSrc) { let same = true; for (let k = 0; k < 16; k++) if (e[k] !== _nmEl[k]) { same = false; break; } if (same) return; }
  _nm.getNormalMatrix(m); _nmSrc = m; for (let k = 0; k < 16; k++) _nmEl[k] = e[k];
}

export class MB {
  constructor() { const F = () => new GrowBuf(Float32Array, 256); this.p = F(); this.n = F(); this.c = F(); this.uv = F(); this.part = F(); this.i = new GrowBuf(Uint32Array, 256); this.v = 0; this.color = [1, 1, 1]; this.curPart = 0; this.xf = null; }
  setColor(c) { this.color = Array.isArray(c) ? c : [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map(s => Math.pow(s, 2.2)); return this; }
  setPart(k) { this.curPart = k; return this; }
  setXf(m) { this.xf = m; return this; }
  vert(x, y, z, nx, ny, nz, u = 0, v = 0) {
    if (this.xf) {
      _v.set(x, y, z).applyMatrix4(this.xf); x = _v.x; y = _v.y; z = _v.z;
      nmFor(this.xf); _n.set(nx, ny, nz).applyMatrix3(_nm).normalize(); nx = _n.x; ny = _n.y; nz = _n.z;
    }
    const col = this.color;
    this.p.push(x, y, z); this.n.push(nx, ny, nz); if (col.length === 3) this.c.push(col[0], col[1], col[2]); else this.c.push(...col); this.uv.push(u, v); this.part.push(this.curPart);
    return this.v++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // box from min/max (axis aligned in local frame)
  // (GalStrike perf) same faces / vertex order / uvs as before, without the per-call nested arrays and closures
  box(x0, y0, z0, x1, y1, z1, faces = 63) {
    const f = (nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) => {
      const a = this.vert(ax, ay, az, nx, ny, nz, 0, 0), b = this.vert(bx, by, bz, nx, ny, nz, 1, 0);
      const c = this.vert(cx, cy, cz, nx, ny, nz, 1, 1), d = this.vert(dx, dy, dz, nx, ny, nz, 0, 1);
      this.quad(a, b, c, d);
    };
    if (faces & 1) f(1, 0, 0, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
    if (faces & 2) f(-1, 0, 0, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    if (faces & 4) f(0, 1, 0, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0);
    if (faces & 8) f(0, -1, 0, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
    if (faces & 16) f(0, 0, 1, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
    if (faces & 32) f(0, 0, -1, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
    return this;
  }
  boxC(cx, cy, cz, sx, sy, sz, faces) { return this.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, faces); }
  // cylinder / frustum along Y
  cyl(cx, y0, cz, r0, r1, h, seg = 8, caps = true, smooth = true) {
    const ring0 = [], ring1 = [];
    const slope = (r0 - r1) / h;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nl = Math.hypot(1, slope);
      ring0.push(this.vert(cx + ca * r0, y0, cz + sa * r0, ca / nl, slope / nl, sa / nl, k / seg, 0));
      ring1.push(this.vert(cx + ca * r1, y0 + h, cz + sa * r1, ca / nl, slope / nl, sa / nl, k / seg, 1));
    }
    for (let k = 0; k < seg; k++) this.quad(ring0[k + 1], ring0[k], ring1[k], ring1[k + 1]);
    if (caps) {
      if (r1 > 0) { const c = this.vert(cx, y0 + h, cz, 0, 1, 0); const r = []; for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; r.push(this.vert(cx + Math.cos(a) * r1, y0 + h, cz + Math.sin(a) * r1, 0, 1, 0)); } for (let k = 0; k < seg; k++) this.tri(c, r[k + 1], r[k]); }
      if (r0 > 0) { const c = this.vert(cx, y0, cz, 0, -1, 0); const r = []; for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; r.push(this.vert(cx + Math.cos(a) * r0, y0, cz + Math.sin(a) * r0, 0, -1, 0)); } for (let k = 0; k < seg; k++) this.tri(c, r[k], r[k + 1]); }
    }
    void smooth;
    return this;
  }
  // cylinder between two points
  tube(a, b, r, seg = 6, caps = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A); const L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const m = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1));
    const prev = this.xf; this.xf = prev ? prev.clone().multiply(m) : m;
    this.cyl(0, 0, 0, r, r, L, seg, caps);
    this.xf = prev;
    return this;
  }
  // arbitrary transformed sub-build
  with(m, fn) { const prev = this.xf; this.xf = prev ? prev.clone().multiply(m) : m; fn(this); this.xf = prev; return this; }
  merge(other) {
    const off = this.v;
    for (const k of ['p', 'n', 'c', 'uv', 'part']) this[k].append(other[k]);
    for (let k = 0; k < other.i.length; k++) this.i.push(other.i.a[k] + off);
    this.v += other.v;
    return this;
  }
  build({ part = false } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.take(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.take(), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.take(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.take(), 2));
    if (part) g.setAttribute('aPart', new THREE.BufferAttribute(this.part.take(), 1));
    const ix = this.i.take(); g.setIndex(new THREE.BufferAttribute(this.v > 65535 ? ix : Uint16Array.from(ix), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// (GalStrike perf) MB for the wall / roof details of the city tiles (buildings.js createDetailMaterial): ~18 M vertices, the
// largest block of memory in the game. 28 bytes a vertex instead of 48, packed as they are added: normals and linear
// colours as normalised 16-bit integers; colour.a = part id (4 bits) + u (12 bits; the shader reads u for the timber staves).
const s16 = (v) => Math.round((v < -1 ? -1 : v > 1 ? 1 : v) * 32767), u16 = (v) => Math.round((v < 0 ? 0 : v > 1 ? 1 : v) * 65535);
// (GalStrike memory) 16 bytes a vertex once built (pack.js): the city uses ~8 K different detail colours, kept in one small table
const SMALL = smallPiece();
export const detailColors = new RowTable(), detailRows = { value: null }; // detailRows: the table's texture, made once every tile is built (city.js)
export class DetailMB extends MB {
  constructor(big = false) { super(); // (load) big: a city tile, starts at ~1.1 MB, a quarter of what a typical tile ends with: two or three doublings instead of eleven
    this.p = new GrowBuf(Float32Array, big ? 98304 : 256); this.i = new GrowBuf(Uint32Array, big ? 61440 : 256);
    this.c = new GrowBuf(Uint16Array, big ? 131072 : 256); this.n = new GrowBuf(Int16Array, big ? 131072 : 256); this.uv = this.part = null; }
  // (load) the same arithmetic as Vector3.applyMatrix4 / applyMatrix3 / normalize, written straight into the arrays
  vert(x, y, z, nx, ny, nz, u = 0) {
    const m = this.xf;
    if (m) {
      const e = m.elements, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      const X = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w, Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
      z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; x = X; y = Y;
      nmFor(m); const q = _nm.elements, a = q[0] * nx + q[3] * ny + q[6] * nz, b = q[1] * nx + q[4] * ny + q[7] * nz, c = q[2] * nx + q[5] * ny + q[8] * nz;
      const k = 1 / (Math.sqrt(a * a + b * b + c * c) || 1); nx = a * k; ny = b * k; nz = c * k;
    }
    const col = this.color, P = this.p, N = this.n, C = this.c;
    let o = P.room(3), A = P.a; A[o] = x; A[o + 1] = y; A[o + 2] = z;
    o = N.room(4); A = N.a; A[o] = s16(nx); A[o + 1] = s16(ny); A[o + 2] = s16(nz); A[o + 3] = 0;
    o = C.room(4); A = C.a; A[o] = u16(col[0]); A[o + 1] = u16(col[1]); A[o + 2] = u16(col[2]); A[o + 3] = this.curPart * 4096 + Math.round((u < 0 ? 0 : u > 1 ? 1 : u) * 4095);
    return this.v++;
  }
  quad(a, b, c, d) { const I = this.i, o = I.room(6), A = I.a; A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = a; A[o + 4] = c; A[o + 5] = d; }
  // (GalStrike) phone tier: small pieces are not built at all (their collision stays: it has its own solids)
  box(x0, y0, z0, x1, y1, z1, faces) { return SMALL && Math.max(x1 - x0, y1 - y0, z1 - z0) < SMALL ? this : super.box(x0, y0, z0, x1, y1, z1, faces); }
  cyl(cx, y0, cz, r0, r1, h, seg, caps, smooth) { return SMALL && Math.max(h, 2 * r0, 2 * r1) < SMALL ? this : super.cyl(cx, y0, cz, r0, r1, h, seg, caps, smooth); }
  merge() { throw new Error('DetailMB: merge is not supported'); }
  build() {
    const n = this.v, C = this.c.a, A = new Uint16Array(n), B = new Uint16Array(n);
    let c0 = -1, c1 = -1, c2 = -1, id = 0;
    for (let i = 0, q = 0; i < n; i++, q += 4) {
      if (C[q] !== c0 || C[q + 1] !== c1 || C[q + 2] !== c2) { c0 = C[q]; c1 = C[q + 1]; c2 = C[q + 2]; id = detailColors.of((c0 | c1 << 16) >>> 0, c2, 0); }
      A[i] = id; B[i] = C[q + 3];
    }
    if (detailColors.n > 65536) throw new Error('DetailMB: more than 65536 colours');
    this.c = null;
    const g = packVerts(this.p.a, this.n.a, n, A, B); this.p = this.n = null;
    const ix = this.i.takeAll(); g.setIndex(new THREE.BufferAttribute(this.v > 65535 ? ix : Uint16Array.from(ix), 1));
    return g;
  }
}

export const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
export const hexLin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map(s => Math.pow(s, 2.2));
