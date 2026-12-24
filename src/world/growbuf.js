// (GalStrike perf) moved out of facade.js: geom.js (street / rooftop / wall details) stores its vertices the same way.
// (skyline r5) growable typed-array store: the city's facade builders hold ~2 M vertices x 27 attributes while the city
// is generated; plain JS number arrays cost 2-3x the memory (8-byte doubles + growth slack) and pushed the page's heap
// past Chromium's limit (renderer OOM crashes). Same push() API as an Array.
const grow = (n, L) => Math.max(Math.ceil(n * (n > 1048576 ? 1.4 : 2)), L); // big buffers: less slack
// ArrayBuffer.transfer resizes in place or moves and frees the old block at once, instead of leaving it to the garbage
// collector (which reacts late to memory outside its heap: tens of old copies added up to a GB while the city is built)
const MOVE = typeof ArrayBuffer.prototype.transfer === 'function';
const resize = (T, a, n) => { if (MOVE) return new T(a.buffer.transfer(n * T.BYTES_PER_ELEMENT)); const B = new T(n); B.set(n < a.length ? a.subarray(0, n) : a); return B; };
// free an array that nobody else reads any more
export const freeArray = (a) => { if (MOVE && a.buffer.byteLength === a.byteLength) a.buffer.transfer(0); };
export class GrowBuf {
  constructor(T = Float32Array, n = 2048) { this.T = T; this.a = new T(n); this.length = 0; }
  // (GalStrike perf) fixed-arity fast path up to 6 values (no rest-array per call); same contents as before
  push(a, b, c, d, e, f) {
    const n = arguments.length;
    if (n > 6) { for (let i = 0; i < n; i++) this.push(arguments[i]); return; }
    const L = this.length + n;
    if (L > this.a.length) this.a = resize(this.T, this.a, grow(this.a.length, L));
    const A = this.a, o = this.length;
    if (n > 0) A[o] = a; if (n > 1) A[o + 1] = b; if (n > 2) A[o + 2] = c; if (n > 3) A[o + 3] = d; if (n > 4) A[o + 4] = e; if (n > 5) A[o + 5] = f;
    this.length = L;
  }
  // (load) room for n more values; returns the write position. The caller writes this.a[o..o+n-1] itself
  room(n) {
    const o = this.length, L = o + n; if (L > this.a.length) this.a = resize(this.T, this.a, grow(this.a.length, L));
    this.length = L; return o;
  }
  append(o) { // another GrowBuf of the same type
    const L = this.length + o.length;
    if (L > this.a.length) this.a = resize(this.T, this.a, grow(this.a.length, L));
    this.a.set(o.a.subarray(0, o.length), this.length); this.length = L;
  }
  take() { return this.a.slice(0, this.length); }
  // the final array, without a second copy: the store is empty afterwards
  takeAll() { const a = resize(this.T, this.a, this.length); this.a = new this.T(8); this.length = 0; return a; }
}
