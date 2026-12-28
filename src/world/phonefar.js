// The phone tier draws the city only to phoneFar() (render/quality.js), but a few meshes span the whole map in one piece:
// they would be sent to the GPU complete, in every frame. Nothing is rebuilt and no draw call is added:
//   merged meshes      their triangles are sorted into strips along z, and each pass draws one range: from the first strip
//                      it can see to the last (shadows: the strips around the camera)
//   instanced meshes   only the instances around the camera are in the buffer; it is refilled every 40 m
//   small props        benches, reeds, lamps, sign frames: a pixel or two at the haze, so their own shorter range (SMALL)
//   hinterland         starts kilometres beyond the haze: hidden
//   far draw calls     a whole-map or far mesh with no triangle in its range is hidden (REACH), so it costs no draw call;
//                      boats are drawn only when one is near and not behind the camera
//   city tiles         the ones beyond the haze leave the scene graph (checked every 40 m): they were never drawn, but
//                      every pass still walked over each of them
// Call it before the geometry's first upload.
import * as THREE from 'three';
import { bigPartsFar, castersOf, drawOnlyIfSeen, shadowOnlyIfSeen } from '../render/phonelight.js';

const STRIP = 128, SHADOW = 90;
const MERGED = /^(farCity|farCityRoofs|farCityMass|farBulkheads|sidewalks|markings|streetGrime|seawall\+parkwall|bridgeStone|bridgeSteel|bridgeCables)$/;
const INSTANCED = { neonTubes: ['iO', 0, 2, 260], 'park-canopy-shade': ['aTree', 0, 1, 500] }; // attribute with the place, where its x and z are, how far it is drawn (m)

const SMALL = { 'park-path-furniture': 220, 'park-wall-benches': 220, 'park-reeds': 220, 'park-lamps': 260, 'park-path-globes': 400, 'park-setpieces': 450, tsFrames: 200 }; // merged: how far they are drawn (m)
const NEAR = { backpacks: 150, 'roof-trees': 400, tsBollards: 110, tsPlanters: 150, tsHedges: 150, tsTrash: 110, tsCafe: 110, tsGreens: 100, tsRoadDust: 150, 'park-blankets': 250, parkReeds: 280 }; // instanced, whole meshes: a backpack mesh is a 400 m cell

// what is smaller than a pixel on a phone long before the haze: paint and dirt on the ground, facade trim, stains on roofs (m)
const PAINT = { streetGrime: 300, markings: 550 };
const FINE = [[/^detail /, 320], [/^roofAO /, 400], [/^roofStreaks /, 300]];
const rangeOf = (name, far) => Math.min(far, NEAR[name] ?? FINE.find(([re]) => re.test(name))?.[1] ?? far);

// static merged meshes: hidden while their nearest triangle is farther than this (m); 0 = as far as the city is drawn
const REACH = [
  [/^ts(RoadWear\d*|CrossWear|RoadDust|Decals|Spill|Cafe|AO|Pavers)$/, 150], [/^(ts(Shops|TKTS|Glass|Ticker)|grandCentralGlow)$/, 300], [/^(tsHalo|wetBands)$/, 400], // paint and dirt on the ground, shop fronts
  [/^(park-(lamp-globes|blankets|hexpavers|water-shallows|ballfield-\w+|met-\w+|skylights)|parkReeds)$/, 280], [/^(park-drives|parkPaths)$/, 650],
  [/^(farLand-|palisadesCliff|coastLawn|bridge(Stone|Steel|Cables|Deck|Truss)|farBulkheads|farCity|highwayRoad|plazaPaving|billboard-ads|seawall|bladeFaces|park$|parkWater)/, 0],
];
const ROOF_ONLY = /^(roofAO|roofStreaks) |^(vents|hvac|dish)-(mid|far)$|^roofplants-/; // stains, small boxes and plants on the roofs: not seen from the street
const NO_SHADOW = /^((backpacks|pigeons|bags|trash|boats-)|(bridge(Deck|Steel|Stone|Truss)|park-blankets|park-reeds|parkReeds|dish|mast|post|shedjunk|doorman|hvac|vents|seawall\+parkwall|signpole|meter|ts(Greens|Bollards|Frames|Trash))$)/; // shadows of a few pixels; in Times Square the small ones were 100 thousand triangles of a fight's 2 million (its planters and hedges keep theirs)
const CELL = 64;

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

// The far shores lie on both sides of the island in one mesh, so a strip across the map always counted as near: from the
// middle of the island both shores were drawn although each is beyond the haze. Two meshes over the same points, one per side.
const SHORES = /^(farCity|farCityRoofs|farCityMass|farBulkheads)$/;
export function splitShores(root) {
  const L = []; root.traverse(o => { if (o.isMesh && SHORES.test(o.name) && !o.isInstancedMesh && o.geometry.index && !Array.isArray(o.material) && !o.children.length) L.push(o); });
  for (const o of L) {
    const g = o.geometry, ix = g.index, p = g.attributes.position, side = [[], []]; o.updateWorldMatrix(true, false);
    for (let t = 0; t < ix.count; t += 3) {
      let x = 0; for (let k = 0; k < 3; k++) x += _p.fromBufferAttribute(p, ix.getX(t + k)).applyMatrix4(o.matrixWorld).x;
      side[x < 0 ? 0 : 1].push(ix.getX(t), ix.getX(t + 1), ix.getX(t + 2));
    }
    if (!side[0].length || !side[1].length) continue;
    const [a, b] = side.map(s => new THREE.BufferAttribute(new ix.array.constructor(s), 1)), h = new THREE.BufferGeometry();
    for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    g.setIndex(a); h.setIndex(b); h.boundingBox = g.boundingBox?.clone() ?? null; h.boundingSphere = g.boundingSphere?.clone() ?? null;
    const m = o.clone(); m.geometry = h; o.parent.add(m);
  }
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
  const casts = mesh.castShadow && SMALL[mesh.name] ? castersOf(mesh) : null;
  const mask = mesh.layers.mask, F = new THREE.Frustum(), W = new THREE.Matrix4(), at = new THREE.Vector3(); // nothing of it on the screen or in the shadows: no (empty) draw call. Layers, because reach() and the tiles own visible
  return (cam) => {
    if (casts) mesh.castShadow = casts();
    W.copy(cam.projectionMatrix); W.elements[0] *= 0.7; W.elements[5] *= 0.7; // a wider view: the camera may still turn before this frame is drawn
    at.setFromMatrixPosition(cam.matrixWorld); F.setFromProjectionMatrix(_m.multiplyMatrices(W, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    mesh.layers.mask = strips.some(({ box: b }) => { const d = dist(b, at); return d < far && F.intersectsBox(b) || mesh.castShadow && d < SHADOW; }) ? mask : 0;
  };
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

// hides a static mesh while none of its triangles is within range: returns update(eye), called when the camera moved
export function reach(mesh, range) {
  const g = mesh.geometry, pos = g.attributes.position, ix = g.index, n = (ix ?? pos).count, cells = new Set(), box = new THREE.Box3();
  mesh.updateWorldMatrix(true, false);
  for (let t = 0; t + 2 < n; t += 3) {
    box.makeEmpty();
    for (let k = 0; k < 3; k++) box.expandByPoint(_p.fromBufferAttribute(pos, ix ? ix.getX(t + k) : t + k).applyMatrix4(mesh.matrixWorld));
    const x0 = Math.floor(box.min.x / CELL), x1 = Math.floor(box.max.x / CELL), z0 = Math.floor(box.min.z / CELL), z1 = Math.floor(box.max.z / CELL);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4096) { // triangles kilometres long (land on the horizon): by its box
      const b = new THREE.Box3().setFromBufferAttribute(pos).applyMatrix4(mesh.matrixWorld);
      return (eye) => { mesh.visible = dist(b, eye) < range + 40; };
    }
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) cells.add((x + 32768) * 65536 + z + 32768);
  }
  const C = Float64Array.from([...cells].flatMap(c => [Math.floor(c / 65536) - 32768, c % 65536 - 32768])), r2 = (range + 40) ** 2; // 40 m: how far the camera may move until the next check
  return (eye) => {
    let on = false;
    for (let i = 0; i < C.length && !on; i += 2) {
      const x = C[i] * CELL, z = C[i + 1] * CELL, dx = Math.max(0, x - eye.x, eye.x - x - CELL), dz = Math.max(0, z - eye.z, eye.z - z - CELL);
      on = dx * dx + dz * dz < r2;
    }
    mesh.visible = on;
  };
}

// moving instances (boats): drawn when one of them is within range and not behind the camera
function moving(mesh, range) {
  const eye = new THREE.Vector3(), dir = new THREE.Vector3();
  return (cam) => {
    eye.setFromMatrixPosition(cam.matrixWorld); dir.setFromMatrixColumn(cam.matrixWorld, 2).negate();
    const a = mesh.instanceMatrix.array, l = Math.hypot(dir.x, dir.z); let on = false;
    for (let i = 0; i < mesh.count && !on; i++) {
      const x = a[i * 16 + 12] - eye.x, z = a[i * 16 + 14] - eye.z;
      on = x * x + z * z < range * range && (l < 0.5 || (x * dir.x + z * dir.z) / l > -80);
    }
    mesh.visible = on;
  };
}

const TILE = /^(roofs|roofAO|roofStreaks|detail|facade|facadeLod) (\d+|super)$|^(signage$|coast-[mf]|farCanopy|roof-trees$|(backpacks|tsBollards|tsPlanters|tsHedges|tsTrash|tsCafe|tsGreens|tsRoadDust|park-blankets|parkReeds)$)/;
export function farTiles(root, far, margin = 60) {
  const T = [], s = new THREE.Sphere();
  root.updateMatrixWorld();
  root.traverse(o => {
    if (!o.isMesh || !TILE.test(o.name) || o.children.length || !o.frustumCulled) return;
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); s.copy(o.boundingSphere); }
    else { if (!o.geometry.boundingSphere) return; s.copy(o.geometry.boundingSphere); }
    s.applyMatrix4(o.matrixWorld); T.push({ o, parent: o.parent, x: s.center.x, z: s.center.z, r: s.radius + rangeOf(o.name, far) + margin, on: true });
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
  const each = [], jobs = [], near = [], roof = [], trees = []; splitShores(root);
  root.traverse(o => {
    if (o.name === 'hinterland') o.visible = false;
    else if (INSTANCED[o.name] && o.geometry?.isInstancedBufferGeometry) jobs.push(() => each.push(instanced(o, INSTANCED[o.name])));
    else if (MERGED.test(o.name) && o.isMesh && !o.isInstancedMesh && o.geometry.index && !Array.isArray(o.material)) jobs.push(() => each.push(merged(o, Math.min(far, PAINT[o.name] ?? far))));
    else if (/^coast-[mf]/.test(o.name) && o.isMesh && o.geometry.index && !Array.isArray(o.material)) jobs.push(() => { each.push(merged(o, 650)); near.push(reach(o, 650)); }); // piers and railings
    else if (SMALL[o.name] && o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) jobs.push(() => { const g = o.geometry; if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); each.push(merged(o, SMALL[o.name])); });
    else if (/^boat(s-|Wakes$)/.test(o.name) && o.isInstancedMesh) each.push(moving(o, /ferry|barge|tour/.test(o.name) ? far : 500));
    if (o.isMesh && o.name === 'grandCentral') jobs.push(() => bigPartsFar(o)); // 95 thousand triangles, seen from half a kilometre
    if (o.isMesh && NO_SHADOW.test(o.name)) o.castShadow = false;
    if (o.isInstancedMesh && (o.userData.pool || /^(veh|people-[mf]_|highwayVeh)|^roof-trees$/.test(o.name))) drawOnlyIfSeen(o);
    if (o.isInstancedMesh && o.castShadow && (o.userData.pool || /^veh-|^roof-trees$|^ts(Greens|Hedges|Planters|Bollards|Trash|Cafe)$/.test(o.name))) shadowOnlyIfSeen(o);
    if (o.isMesh && o.material?.transparent && o.material.side === THREE.DoubleSide && /^ts(Spill|Halo)$/.test(o.name)) o.material.forceSinglePass = true; // light added to light: the order of the two sides does not matter
    if (o.isInstancedMesh && o.name === 'roof-trees') { if (!o.boundingSphere) o.computeBoundingSphere(); const s = o.boundingSphere.clone().applyMatrix4(o.matrixWorld); trees.push({ o, s, on: o.layers.mask }); }
    if (o.isMesh && ROOF_ONLY.test(o.name)) roof.push(o); // (also the tiles that are off right now)
    if (o.isMesh && !o.isInstancedMesh && o.visible && !o.geometry.isInstancedBufferGeometry) {
      const r = SMALL[o.name] ?? REACH.find(([re]) => re.test(o.name))?.[1];
      if (r !== undefined) jobs.push(() => { near.push(reach(o, r || far)); });
    }
  });
  for (const j of jobs) j();
  let tiles = null; // from the first frame on: until then the loading screen still uploads and compiles everything
  const last = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3(); let above = true;
  return (camera) => {
    (tiles ??= farTiles(root, far))(camera); for (const f of each) f(camera);
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (above !== eye.y > 8) { above = eye.y > 8; for (const o of roof) o.userData.on ??= o.layers.mask, o.layers.mask = above ? o.userData.on : 0; } // layers: the tiles set visible themselves
    for (const { o, s, on } of trees) o.layers.mask = above || Math.hypot(s.center.x - eye.x, s.center.z - eye.z) < s.radius + 120 ? on : 0; // from the street a tree on a roof is behind the edge of the roof, or behind the next house
    if ((eye.x - last.x) ** 2 + (eye.z - last.z) ** 2 >= 1600) { last.copy(eye); for (const f of near) f(eye); }
  };
}
