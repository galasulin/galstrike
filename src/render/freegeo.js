// (GalStrike perf) Static city geometry lives twice: once in JS typed arrays, once in GPU buffers. three keeps the JS copy
// for raycasts, wireframes and re-uploads; the game does none of these on the city (collision has its own solids), so each
// array is dropped right after its first upload. Tiles that were never drawn keep theirs: it is their only copy.
//   releaseAfterUpload(root)   call once, after the city is built and before the first frame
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
