// (GalStrike perf) Static city geometry lives twice: once in JS typed arrays, once in GPU buffers. three keeps the JS copy
// for raycasts, wireframes and re-uploads; the game does none of these on the city (collision has its own solids), so each
// array is dropped right after its first upload. Tiles that were never drawn keep theirs: it is their only copy.
//   releaseAfterUpload(root)   call once, after the city is built and before the first frame
//   uploadNow(renderer, root)  behind the loading screen: every one of those arrays goes to the GPU now, so tiles that were
//                              not drawn yet do not wait in the JS heap (they were ~1.7 GB)
//                              batchMB: wait for the GPU after every so many MB (phones: the data waiting on its way to
//                              the GPU is a second copy, so it is kept small); 0 = no waiting. ?upbatch= overrides
//   ?keepgeo                   keeps every array (A/B memory measurements)
import * as THREE from 'three';
import { freeArray } from '../world/growbuf.js';

const CITY = /^(roofs|roofAO|roofStreaks|detail|facade|facadeLod) (\d+|super)$/; // tilebatch.js meshes: their arrays have no other reader
const MIN_BYTES = 65536; // small meshes are not worth it (and some are cloned later by the game systems)

export function releaseAfterUpload(root) {
  if (new URLSearchParams(location.search).has('keepgeo')) return 0;
  const seen = new Set(), keep = new Set(), own = new Set(); let bytes = 0;
  const drop = function () { if (keep.has(this)) return; const a = this.array; this.array = null; if (a && own.has(this)) freeArray(a); }; // own: freed now, not at the next garbage collection // (tiles share their super-tile's buffers)
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return; // instance data and skinned models change while playing
    const g = o.geometry;
    if (g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || [].concat(o.material).some(m => m.wireframe)) return;
    if (!g.boundingSphere) g.computeBoundingSphere(); // culling needs these, and they are computed from the arrays
    if (!g.boundingBox) g.computeBoundingBox();
    // csm.js (_collectBig) reads the vertices of casters wider than 512 m, possibly long after the first upload: those keep
    // their positions (measured in the mesh's own frame, with a margin for rotation)
    const bb = g.boundingBox, wide = Math.hypot(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) > 500 && !g.userData.packed; // packed (world/pack.js): one city tile, never that wide
    for (let a of [...Object.values(g.attributes), g.index]) {
      if (g.userData.packed && a?.isInterleavedBufferAttribute) a = a.data;
      if (wide && a === g.attributes.position) { keep.add(a); continue; }
      if (!a || seen.has(a) || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage || !(a.array?.byteLength >= MIN_BYTES)) continue;
      seen.add(a); if (CITY.test(o.name)) own.add(a); bytes += a.array.byteLength; a.onUpload(drop);
    }
  });
  return bytes;
}

export async function uploadNow(renderer, root, batchMB = 0, onStep) {
  if (/[?&](keepgeo|nouploadnow)\b/.test(location.search)) return 0;
  const done = new Set(), cam = new THREE.PerspectiveCamera(), scene = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(1, 1), list = [];
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }), old = renderer.getRenderTarget();
  root.traverse(o => { if (o.isMesh && CITY.test(o.name) && !done.has(o.geometry.attributes.position)) { done.add(o.geometry.attributes.position); list.push(o.geometry); } }); // tiles that share their super-tile's buffers: once
  const t0 = performance.now(); let t = t0, mb = 0;
  const ask = new URLSearchParams(location.search).get('upbatch'), batch = ask === null ? batchMB : +ask, gl = renderer.getContext();
  const size = (g) => { let b = g.index?.array?.byteLength ?? 0; const seen = new Set(); for (const a of Object.values(g.attributes)) { const v = (a.data ?? a).array; if (v && !seen.has(v)) { seen.add(v); b += v.byteLength; } } return b / 1048576; };
  const drained = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), end = performance.now() + 500; gl.flush(); do await new Promise(r => setTimeout(r)); while (!gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < end); gl.deleteSync(f); };
  const m = new THREE.Mesh(list[0], mat); m.frustumCulled = false; scene.add(m);
  for (let i = 0; i < list.length; i++) { // an empty draw range: three uploads the geometry's buffers and draws nothing
    const g = list[i], r = { ...g.drawRange }; if (batch) mb += size(g); m.geometry = g; g.setDrawRange(0, 0);
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old);
    g.setDrawRange(r.start, r.count);
    if (batch && mb >= batch) { mb = 0; await drained(); }
    if (performance.now() - t > 40) { onStep?.(i / list.length); await new Promise(f => setTimeout(f)); t = performance.now(); }
  }
  rt.dispose(); mat.dispose();
  return performance.now() - t0;
}
