// The phone tier draws the city only to phoneFar() (render/quality.js), but a few meshes span the whole map in one piece:
// they would be sent to the GPU complete, in every frame. Nothing is rebuilt and no draw call is added:
//   merged meshes      their triangles are sorted into strips along z, and each pass draws one range: from the first strip
//                      it can see to the last (shadows: the strips around the camera)
//   instanced meshes   only the instances around the camera are in the buffer; it is refilled every 40 m
//   small props        benches, reeds, lamps, sign frames: a pixel or two at the haze, so their own shorter range (SMALL)
//   hinterland         starts kilometres beyond the haze: hidden
//   city tiles         the ones beyond the haze leave the scene graph (checked every 40 m): they were never drawn, but
//                      every pass still walked over each of them
// Call it before the geometry's first upload.
import * as THREE from 'three';

const STRIP = 128, SHADOW = 90;
const MERGED = /^(farCity|farCityRoofs|farCityMass|farBulkheads|sidewalks|markings|streetGrime|seawall\+parkwall|bridgeStone|bridgeSteel|bridgeCables)$/;
const INSTANCED = { neonTubes: ['iO', 0, 2, 260], 'park-canopy-shade': ['aTree', 0, 1, 500] }; // attribute with the place, where its x and z are, how far it is drawn (m)

const SMALL = { 'park-path-furniture': 220, 'park-wall-benches': 220, 'park-reeds': 220, 'park-lamps': 260, 'park-path-globes': 400, 'park-setpieces': 450, tsFrames: 280 }; // merged: how far they are drawn (m)
const NEAR = { backpacks: 150, tsBollards: 180, tsPlanters: 220, tsHedges: 220, tsTrash: 180 }; // instanced, whole meshes: a backpack mesh is a 400 m cell

const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _p = new THREE.Vector3();

// triangle indices sorted by strip: { index, strips: [{ box, start, count }] }
export function sortStrips(pos, index) {
  const n = index.count / 3, key = new Int32Array(n), S = new Map();
  for (let t = 0; t < n; t++) {
    let z = 0; for (let k = 0; k < 3; k++) z += pos.getZ(index.getX(t * 3 + k));
    const s = key[t] = Math.floor(z / 3 / STRIP);
    let e = S.get(s); if (!e) S.set(s, (e = { s, count: 0, start: 0, at: 0, box: new THREE.Box3() }));
    e.count += 3; for (let k = 0; k < 3; k++) e.box.expandByPoint(_p.fromBufferAttribute(pos, index.getX(t * 3 + k)));
  }
  const strips = [...S.values()].sort((a, b) => a.s - b.s);
  let at = 0; for (const e of strips) { e.start = e.at = at; at += e.count; }
  const out = new index.array.constructor(index.count);
  for (let t = 0; t < n; t++) { const e = S.get(key[t]); for (let k = 0; k < 3; k++) out[e.at++] = index.getX(t * 3 + k); }
  return { index: out, strips };
}

// [start, count] from the first to the last strip that passes
export function stripRange(strips, test) {
  let a = -1, b = -1;
  for (let i = 0; i < strips.length; i++) if (test(strips[i].box)) { if (a < 0) a = i; b = i; }
  return a < 0 ? [0, 0] : [strips[a].start, strips[b].start + strips[b].count - strips[a].start];
}

const dist = (b, p) => Math.hypot(Math.max(0, b.min.x - p.x, p.x - b.max.x), Math.max(0, b.min.z - p.z, p.z - b.max.z));

function merged(mesh, far) {
  const g = mesh.geometry, { index, strips } = sortStrips(g.attributes.position, g.index);
  g.index.array.set(index);
  mesh.updateWorldMatrix(true, false);
  for (const s of strips) s.box.applyMatrix4(mesh.matrixWorld);
  const full = g.index.count, main = mesh.onBeforeRender, eye = new THREE.Vector3();
  mesh.onBeforeRender = function (r, sc, cam, ...rest) {
    eye.setFromMatrixPosition(cam.matrixWorld);
    _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    g.setDrawRange(...stripRange(strips, b => dist(b, eye) < far && _f.intersectsBox(b)));
    main.call(this, r, sc, cam, ...rest);
  };
  mesh.onBeforeShadow = (r, o, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); g.setDrawRange(...stripRange(strips, b => dist(b, eye) < SHADOW)); };
  mesh.onAfterRender = mesh.onAfterShadow = () => g.setDrawRange(0, full);
}

function instanced(mesh, [name, ix, iz, range]) {
  const g = mesh.geometry, all = [], n = g.instanceCount, seen = new Set(), last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  for (const a of Object.values(g.attributes)) {
    const b = a.isInterleavedBufferAttribute ? a.data : a;
    if (!(b.isInstancedInterleavedBuffer || b.isInstancedBufferAttribute) || seen.has(b)) continue;
    seen.add(b); b.setUsage(THREE.DynamicDrawUsage); all.push({ b, src: b.array.slice(), w: b.stride ?? b.itemSize });
  }
  const P = g.attributes[name], X = new Float32Array(n), Z = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = P.getComponent(i, ix); Z[i] = P.getComponent(i, iz); }
  return (cam) => {
    eye.setFromMatrixPosition(cam.matrixWorld);
    if ((eye.x - last.x) ** 2 + (eye.z - last.z) ** 2 < 1600) return;
    last.copy(eye); const r2 = (range + 40) ** 2; let k = 0;
    for (let i = 0; i < n; i++) {
      if ((X[i] - eye.x) ** 2 + (Z[i] - eye.z) ** 2 > r2) continue;
      for (const { b, src, w } of all) for (let j = 0; j < w; j++) b.array[k * w + j] = src[i * w + j];
      k++;
    }
    g.instanceCount = k; mesh.visible = k > 0;
    for (const { b, w } of all) { b.clearUpdateRanges(); if (k) { b.addUpdateRange(0, k * w); b.needsUpdate = true; } }
  };
}

const TILE = /^(roofs|roofAO|roofStreaks|detail|facade|facadeLod) (\d+|super)$|^(signage$|coast-[mf]|farCanopy|(backpacks|tsBollards|tsPlanters|tsHedges|tsTrash)$)/;
export function farTiles(root, far, margin = 60) {
  const T = [], s = new THREE.Sphere();
  root.updateMatrixWorld();
  root.traverse(o => {
    if (!o.isMesh || !TILE.test(o.name) || o.children.length || !o.frustumCulled) return;
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); s.copy(o.boundingSphere); }
    else { if (!o.geometry.boundingSphere) return; s.copy(o.geometry.boundingSphere); }
    s.applyMatrix4(o.matrixWorld); T.push({ o, parent: o.parent, x: s.center.x, z: s.center.z, r: s.radius + (NEAR[o.name] ?? far) + margin, on: true });
  });
  const last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  return (cam) => {
    eye.setFromMatrixPosition(cam.matrixWorld);
    if ((eye.x - last.x) ** 2 + (eye.z - last.z) ** 2 < 1600) return;
    last.copy(eye);
    for (const t of T) {
      const on = Math.hypot(t.x - eye.x, t.z - eye.z) < t.r;
      if (on !== t.on) { t.on = on; if (on) t.parent.add(t.o); else t.parent.remove(t.o); }
    }
  };
}

// returns update(camera), once per frame
export function limitToPhone(root, far) {
  const each = [], jobs = [];
  root.traverse(o => {
    if (o.name === 'hinterland') o.visible = false;
    else if (INSTANCED[o.name] && o.geometry?.isInstancedBufferGeometry) jobs.push(() => each.push(instanced(o, INSTANCED[o.name])));
    else if (MERGED.test(o.name) && o.isMesh && !o.isInstancedMesh && o.geometry.index && !Array.isArray(o.material)) jobs.push(() => merged(o, far));
    else if (SMALL[o.name] && o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) jobs.push(() => { const g = o.geometry; if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); merged(o, SMALL[o.name]); });
  });
  for (const j of jobs) j();
  let tiles = null; // from the first frame on: until then the loading screen still uploads and compiles everything
  return (camera) => { (tiles ??= farTiles(root, far))(camera); for (const f of each) f(camera); };
}
