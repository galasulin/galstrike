// Phone tier: the same picture with fewer draw calls and triangles.
//   mergeByMaterial(group)   parts that share a material become one mesh; only the biggest casts a shadow
//   lightShadow(mesh, keep)  the shadow of a skinned figure is drawn with a share of its triangles; the figure itself is untouched
//   bigPartsFar(mesh)        far away only the connected parts longer than `size` metres are drawn (the rest is a pixel or two)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeByMaterial(g, shadow = true) {
  const by = new Map(), size = new THREE.Vector3();
  for (const m of [...g.children]) {
    if (!m.isMesh) continue; m.updateMatrix();
    if (!by.has(m.material)) by.set(m.material, []);
    by.get(m.material).push(m.geometry.applyMatrix4(m.matrix)); g.remove(m);
  }
  let big = null, most = 0;
  for (const [mat, L] of by) {
    const geo = L.length > 1 ? mergeGeometries(L) : L[0], m = new THREE.Mesh(geo, mat); if (L.length > 1) for (const q of L) q.dispose();
    m.receiveShadow = true; g.add(m); geo.computeBoundingBox(); const s = geo.boundingBox.getSize(size), v = s.x * s.y * s.z; if (v > most) { most = v; big = m; }
  }
  if (shadow && big) big.castShadow = true;
  return g;
}

export async function lightShadow(mesh, keep) {
  const { MeshoptSimplifier: S } = await import('three/addons/libs/meshopt_simplifier.module.js'); await S.ready;
  const g = mesh.geometry, full = g.index, P = g.attributes.position, pos = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) pos.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3);
  const [ix] = S.simplify(new Uint32Array(full.array), pos, 3, Math.round(full.count * keep / 3) * 3, .02);
  g.userData.light = new THREE.BufferAttribute(P.count < 65536 ? new Uint16Array(ix) : ix, 1); useLight(mesh);
  return [full.count / 3, ix.length / 3];
}
export function useLight(mesh) { // (a clone shares the geometry but not the callbacks)
  const g = mesh.geometry, full = g.index, light = g.userData.light, before = mesh.onBeforeShadow, after = mesh.onAfterShadow; if (!light) return;
  mesh.onBeforeShadow = function (...a) { before.apply(this, a); g.index = light; };
  mesh.onAfterShadow = function (...a) { g.index = full; after.apply(this, a); };
}

// index with the triangles of the big parts first: { index, big }
export function bigFirst(pos, index, size) {
  const n = pos.count, id = new Map(), at = new Int32Array(n), up = [];
  for (let i = 0; i < n; i++) { const k = `${Math.round(pos.getX(i) * 100)},${Math.round(pos.getY(i) * 100)},${Math.round(pos.getZ(i) * 100)}`; let q = id.get(k); if (q === undefined) { id.set(k, q = up.length); up.push(q); } at[i] = q; }
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const N = index ? index.count : n, V = i => (index ? index.getX(i) : i);
  for (let t = 0; t < N; t += 3) { const a = top(at[V(t)]); up[top(at[V(t + 1)])] = a; up[top(at[V(t + 2)])] = a; }
  const box = new Map(); for (let i = 0; i < n; i++) { const k = top(at[i]); let b = box.get(k); if (!b) box.set(k, b = new THREE.Box3()); b.expandByPoint(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))); }
  const ok = new Map([...box].map(([k, b]) => [k, Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) >= size]));
  const out = n < 65536 ? new Uint16Array(N) : new Uint32Array(N); let k = 0, big = 0;
  for (const pass of [true, false]) { for (let t = 0; t < N; t += 3) if (ok.get(top(at[V(t)])) === pass) { out[k++] = V(t); out[k++] = V(t + 1); out[k++] = V(t + 2); } if (pass) big = k; }
  return { index: out, big };
}

export function bigPartsFar(mesh, { from = 250, size = 1.5 } = {}) {
  const g = mesh.geometry, { index, big } = bigFirst(g.attributes.position, g.index, size), eye = new THREE.Vector3(), box = new THREE.Box3().setFromBufferAttribute(g.attributes.position).applyMatrix4(mesh.matrixWorld);
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const main = mesh.onBeforeRender, after = mesh.onAfterRender;
  mesh.onBeforeRender = function (r, s, cam, ...rest) { main.call(this, r, s, cam, ...rest); if (box.distanceToPoint(eye.setFromMatrixPosition(cam.matrixWorld)) > from) g.setDrawRange(0, big); };
  mesh.onAfterRender = function (...a) { g.setDrawRange(0, Infinity); after.apply(this, a); };
  return [index.length / 3, big / 3];
}

// Shadows on the phone reach 60 m, and only what falls on the screen counts. A prop whose shadow (a swept sphere from the
// prop to the ground, along the sun) is behind the camera or farther than that changes no pixel, so it is not sent.
const REACH = 62, GROUND = -4, SUN = new THREE.Vector3(0, 1, 0), VIEW = new THREE.Frustum(), EYE = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Matrix4(), I = new THREE.Matrix4();
let known = false;
export function shadowView(cam, sun) { // sun = towards the light
  SUN.copy(sun).normalize(); known = SUN.y > 0.05; EYE.setFromMatrixPosition(cam.matrixWorld);
  W.copy(cam.projectionMatrix); W.elements[0] *= 0.7; W.elements[5] *= 0.7; // wider: the map is one frame old at times, and the camera turns
  VIEW.setFromProjectionMatrix(W.multiply(cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
}
export function shadowSeen(x, y, z, r) {
  if (!known) return true;
  A.set(x, y, z); B.copy(A).addScaledVector(SUN, -Math.max(0, y + r - GROUND) / SUN.y); D.subVectors(B, A);
  const l = D.lengthSq(), t = l ? Math.min(1, Math.max(0, W0.subVectors(EYE, A).dot(D) / l)) : 0;
  if (W0.copy(A).addScaledVector(D, t).distanceTo(EYE) > REACH + r) return false;
  for (const p of VIEW.planes) if (p.distanceToPoint(A) < -r && p.distanceToPoint(B) < -r) return false;
  return true;
}
const W0 = new THREE.Vector3();
export function shadowOnlyIfSeen(mesh) { // instanced props: no instance with a visible shadow = no draw call
  const g = mesh.geometry, before = mesh.onBeforeShadow, after = mesh.onAfterShadow; let was = 0;
  mesh.onBeforeShadow = function (r, o, cam, sc, ...rest) {
    before.call(this, r, o, cam, sc, ...rest); was = this.count;
    shadowView(cam, D.setFromMatrixColumn(sc.matrixWorld, 2));
    if (!g.boundingSphere) g.computeBoundingSphere();
    const s = g.boundingSphere, m = this.instanceMatrix.array; let any = false;
    for (let i = 0; i < was && !any; i++) {
      I.fromArray(m, i * 16); const k = I.getMaxScaleOnAxis(); if (!k) continue;
      W0.copy(s.center).applyMatrix4(I).applyMatrix4(this.matrixWorld); any = shadowSeen(W0.x, W0.y, W0.z, s.radius * k + 1.5);
    }
    if (!any) this.count = 0;
  };
  mesh.onAfterShadow = function (...a) { this.count = was; after.apply(this, a); };
}
const SCREEN = new THREE.Frustum(), S = new THREE.Sphere();
export function drawOnlyIfSeen(mesh, most = 1500) { // the same for the picture itself: every instance outside the view = no draw call (the pools keep a wide margin around the view)
  const g = mesh.geometry, before = mesh.onBeforeRender, after = mesh.onAfterRender; let was = 0;
  mesh.onBeforeRender = function (r, sc, cam, ...rest) {
    before.call(this, r, sc, cam, ...rest); was = this.count; if (!was || was > most) return;
    SCREEN.setFromProjectionMatrix(W.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    if (!g.boundingSphere) g.computeBoundingSphere();
    const m = this.instanceMatrix.array; let any = false;
    for (let i = 0; i < was && !any; i++) {
      I.fromArray(m, i * 16); const k = I.getMaxScaleOnAxis(); if (!k) continue;
      S.center.copy(g.boundingSphere.center).applyMatrix4(I).applyMatrix4(this.matrixWorld); S.radius = g.boundingSphere.radius * k + 1.5; any = SCREEN.intersectsSphere(S);
    }
    if (!any) this.count = 0;
  };
  mesh.onAfterRender = function (...a) { this.count = was; after.apply(this, a); };
}
export function castersOf(mesh, cell = 16) { // merged props: () => does any part of it have a visible shadow
  const p = mesh.geometry.attributes.position, C = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); const k = `${Math.floor(v.x / cell)},${Math.floor(v.z / cell)}`; let b = C.get(k); if (!b) C.set(k, b = new THREE.Box3()); b.expandByPoint(v); }
  const S = [...C.values()].map(b => b.getBoundingSphere(new THREE.Sphere()));
  return () => S.some(({ center: c, radius: r }) => shadowSeen(c.x, c.y, c.z, r + 4)); // + 4: a triangle may cross into the next cell
}
