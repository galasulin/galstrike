// (GalStrike perf) A reload builds the new city while the browser still holds the old page: its arrays wait for a garbage
// collection and its GPU objects for the old document to go, so both cities are in memory at once (Safari: 5 GB became
// 9.6 GB and more; a phone closes the tab long before that). When the page is left, everything large goes at once:
//   GPU objects                              deleted one by one (every live one is known, see watch). The holders go first: a
//                                            buffer stays alive in its vertex array, a texture in its framebuffer
//   typed arrays                             emptied with ArrayBuffer.transfer: freed now, not at a garbage collection
//   decoded pictures and canvases            closed
// Only on pagehide: a page that got beforeunload can still stay. A page that comes back from the back / forward cache has
// nothing left to show, so it loads again. The context is not "lost" on purpose: contextloss.js would take that for a broken
// GPU and lower the quality.   ?keepleave = off (A/B memory measurements)
const KINDS = ['VertexArray', 'Framebuffer', 'Buffer', 'Texture', 'Renderbuffer', 'Program', 'Shader'];
const MAX_MS = 400; // the next page waits for this

// every live GPU object of this context, by kind
export function watch(gl) {
  const live = {};
  for (const k of KINDS) {
    const set = live[k] = new Set(), make = gl['create' + k], del = gl['delete' + k];
    gl['create' + k] = function (type) { const o = make.call(gl, type); if (o) set.add(o); return o; };
    gl['delete' + k] = function (o) { set.delete(o); return del.call(gl, o); };
  }
  return live;
}

const empty = typeof ArrayBuffer.prototype.transfer === 'function' ? b => { b.transfer(0); } : b => { structuredClone(b, { transfer: [b] }); };
const plain = v => v === null || (typeof v !== 'object' && typeof v !== 'function');

// empties every array buffer that can be reached from the roots; returns { bytes, seen, done } (done: false = out of time)
export function emptyArrays(roots, maxMs = MAX_MS, now = () => performance.now()) {
  const end = now() + maxMs, seen = new Set(roots), todo = [...roots], buffers = new Set(); let n = 0, done = true;
  const add = v => { if (!plain(v) && !seen.has(v)) { seen.add(v); todo.push(v); } };
  for (let i = 0; i < todo.length; i++) {
    if ((++n & 1023) === 0 && now() > end) { done = false; break; }
    const o = todo[i];
    try {
      if (ArrayBuffer.isView(o)) { if (o.buffer instanceof ArrayBuffer) buffers.add(o.buffer); continue; }
      if (o instanceof ArrayBuffer) { buffers.add(o); continue; }
      if (o === globalThis || typeof o.then === 'function') continue;
      if (typeof ImageBitmap !== 'undefined' && o instanceof ImageBitmap) { o.close(); continue; }
      if (o.nodeType) { if (o.localName === 'canvas') o.width = o.height = 0; continue; }
      if (Array.isArray(o)) { if (!plain(o[0]) || !plain(o[o.length - 1])) for (const v of o) add(v); continue; } // lists of numbers hold no buffers
      if (o instanceof Map) { for (const [k, v] of o) { add(k); add(v); } continue; }
      if (o instanceof Set) { for (const v of o) add(v); continue; }
      for (const k of Object.keys(o)) add(o[k]);
    } catch { /* a getter that needs the running game */ }
  }
  let bytes = 0;
  for (const b of buffers) { const s = b.byteLength; try { empty(b); bytes += s; } catch { /* WebAssembly memory cannot be moved */ } }
  return { bytes, seen: n, done };
}

// getRoots: what holds the game's data at that moment. Returns last(): call it once the game systems have added their own
// pagehide listeners (they write the save, which may read arrays), so that this one runs after them
export function freeOnLeave(renderer, getRoots) {
  if (/[?&]keepleave\b/.test(location.search)) return () => {};
  const gl = renderer.getContext(), live = watch(gl); let gone = false;
  const leave = () => {
    if (gone) return; gone = true;
    const t0 = performance.now(); let objects = 0;
    renderer.setAnimationLoop(null);
    for (const k of KINDS) for (const o of [...live[k]]) { gl['delete' + k](o); objects++; }
    gl.flush();
    const r = emptyArrays(getRoots().filter(Boolean));
    // the console of a page being left is not shown everywhere: kept for the next one (this tab only)
    try { sessionStorage.setItem('gs.left', `${objects} GPU objects, ${(r.bytes / 1048576).toFixed(0)} MB of arrays (${r.seen} looked at${r.done ? '' : ', out of time'}) freed in ${(performance.now() - t0).toFixed(0)} ms`); } catch { /* blocked */ }
  };
  addEventListener('pagehide', leave);
  addEventListener('pageshow', e => { if (e.persisted && gone) location.reload(); });
  return () => { removeEventListener('pagehide', leave); addEventListener('pagehide', leave); };
}
