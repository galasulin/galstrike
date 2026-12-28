// OWNER: systems engineer. Street-crime actors: thugs + civilians built from public/assets/thug.glb (same skeleton as
// Spider-Man, so the clips of spiderman.glb play on it directly, see public/assets/SPIDERMAN.md).
//   const A = createActors(ctx); await A.ready();  const a = A.spawn({ pos, yaw, variant: 'a'|'b'|'c', role: 'thug'|'victim' })
//   a.play('thugIdle') · a.face(vec3) · a.runTo(vec3, speed) · a.hit() · a.knockDown() · a.dispose()
// Actors are plain objects so the combat module can take them over (crime.enemies[i].actor / .object):
//   set actor.external = true and drive actor.root / actor.mixer yourself; this module then only ticks the mixer.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { withPrefetched } from '../../world/prefetch.js'; // (load)
import { liteModelTextures, phoneNum, isPhone } from '../../render/quality.js'; import { lightShadow, useLight } from '../../render/phonelight.js';

const VARIANT_TEX = { b: import.meta.env.BASE_URL + 'assets/tex/thug_basecolor_b.webp', c: import.meta.env.BASE_URL + 'assets/tex/thug_basecolor_c.webp' };
const LOOPS = new Set(['idle', 'idleLook', 'walk', 'jog', 'run', 'sprint', 'fightIdle', 'jumpCrouch', 'thugIdle', 'thugWebbedStruggle', 'thugGunAim']);
// thug.glb's own clips whose hips travel (stumbles, knockdown, get-up): the played copy is IN PLACE (hips X/Z pinned at
// the standing offset) and the travel is handed to the owner as root motion (a.rootDelta), so the body moves with the
// feet instead of sliding and never snaps back when the next clip cross-fades in
const ROOT_MOTION = new Set(['thugStumbleBack', 'thugStumbleLeft', 'thugStumbleRight', 'thugKnockdown', 'thugGetUp']);
const SPEED = { walk: 1.25, jog: 3.2, run: 5.8, sprint: 9.0 };

// phones: a figure is 56k triangles, drawn again for its shadow, and up to six stand in one fight. It gets about a quarter of
// them, chosen once at load: the points, their skinning and the texture coordinates stay, so clips and clothes are the same
export async function lightFigure(geo, keep) {
  const { MeshoptSimplifier: S } = await import('three/addons/libs/meshopt_simplifier.module.js'); await S.ready;
  const { position: P, normal: N, uv: U } = geo.attributes, n = P.count, pos = new Float32Array(n * 3), att = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { pos.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3); att.set([N.getX(i), N.getY(i), N.getZ(i), U.getX(i), U.getY(i)], i * 5); }
  const [ix, err] = S.simplifyWithAttributes(new Uint32Array(geo.index.array), pos, 3, att, 5, [.3, .3, .3, .5, .5], null, Math.round(geo.index.count * keep / 3) * 3, .02);
  geo.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix) : ix, 1)); return err;
}

export function createActors(ctx) {
  let gltf = null, loading = null, clips = new Map();
  const rootTracks = new Map(); // clip -> hips position track (original, for root motion)
  const twins = new WeakMap();   // clip -> a clone (a second mixer action for back-to-back replays)
  const tex = {}, texReady = {};
  const actors = new Set();
  let seq = 0;

  function clipList() {
    // Spider-Man's clips may animate helper bones the thug rig doesn't have (e.g. glutes): drop those tracks so
    // PropertyBinding doesn't warn, and keep one filtered copy per clip
    const src = ctx.player?.rig?.allClips || [];
    const names = new Set(); gltf.scene.traverse(o => names.add(o.name));
    for (const c of src) {
      const tracks = c.tracks.filter(t => names.has(THREE.PropertyBinding.parseTrackName(t.name).nodeName));
      clips.set(c.name, tracks.length === c.tracks.length ? c : new THREE.AnimationClip(c.name, c.duration, tracks));
    }
    // the thug's own clips (thugIdle, thugPunch1/2, thugKick, stumbles, knockdown, get-up, gun aim / fire, bruteSlam,
    // webbed struggle); SPIDERMAN.md "thug.glb clips"
    for (const c of gltf.animations) {
      if (!ROOT_MOTION.has(c.name)) { clips.set(c.name, c); continue; }
      const tracks = c.tracks.map(t => {
        if (t.name !== 'hips.position') return t;
        rootTracks.set(c.name, t);
        const v = t.values.slice(); for (let i = 0; i < v.length; i += 3) { v[i] = 0; v[i + 2] = -0.02; }
        return new THREE.VectorKeyframeTrack(t.name, t.times.slice(), v);
      });
      clips.set(c.name, new THREE.AnimationClip(c.name, c.duration, tracks));
    }
  }
  // hips X/Z of a root-motion clip at time t (clip space: +Z forward, +X his left)
  const _rm = new Float32Array(3);
  function rootXZ(name, t, out) {
    const tr = rootTracks.get(name); if (!tr) return null;
    const T = tr.times, V = tr.values; t = Math.max(T[0], Math.min(T[T.length - 1], t));
    let i = 1; while (i < T.length - 1 && T[i] < t) i++;
    const k = (t - T[i - 1]) / Math.max(1e-6, T[i] - T[i - 1]);
    for (let c = 0; c < 3; c++) _rm[c] = V[(i - 1) * 3 + c] + (V[i * 3 + c] - V[(i - 1) * 3 + c]) * k;
    out.x = _rm[0]; out.z = _rm[2]; return out;
  }
  function load() {
    if (loading) return loading;
    const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    loading = withPrefetched(import.meta.env.BASE_URL + 'assets/thug.glb', u => loader.loadAsync(u)).then(async g => {
      await liteModelTextures(g.scene); // (GalStrike) Lite mode
      const keep = phoneNum('figk', .24, 1);
      if (keep < 1) { const L = []; g.scene.traverse(o => { if (o.isMesh) L.push(o.geometry); }); for (const q of L) await lightFigure(q, keep).catch(e => console.warn('[crimes] full figures kept', e)); }
      gltf = g; clipList();
      g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      return true;
    }).catch(e => { console.warn('[crimes] thug.glb unavailable', e); return false; });
    return loading;
  }
  const _rmp = { x: 0, z: 0 };
  function variantMap(v) {
    if (!VARIANT_TEX[v]) return null;
    if (!tex[v]) { texReady[v] = new Promise(r => { tex[v] = new THREE.TextureLoader().load(VARIANT_TEX[v], r, undefined, r); }); tex[v].colorSpace = THREE.SRGBColorSpace; tex[v].flipY = false; tex[v].anisotropy = 4; }
    return tex[v];
  }

  // (GalStrike perf) The first crime (28 s into play) used to freeze the game for ~1 s: its actors' shaders were linked and
  // their textures uploaded in the frame they appeared. Everything they need is made ready behind the loading screen: one
  // hidden sample per variant stays in the scene, so render/warmup.js links its programs and they are never released.
  let samples = null;
  async function prepare() {
    if (samples || !await load()) return;
    samples = new THREE.Group(); samples.name = 'crime-samples'; samples.visible = false;
    gltf.scene.updateMatrixWorld(true);
    if (isPhone()) { const L = []; gltf.scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.index) L.push(o); }); for (const o of L) await lightShadow(o, .25).catch(e => console.warn('[crime] full shadow kept', e)); }
    gltf.scene.traverse(o => { if (o.isSkinnedMesh) o.computeBoundingSphere(); }); // copied by every clone (walks all the vertices)
    const maps = new Set();
    for (const v of ['a', ...Object.keys(VARIANT_TEX)]) {
      const m = variantMap(v); if (m) await texReady[v];
      const root = skeletonClone(gltf.scene);
      root.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); if (m) o.material.map = m; for (const t of Object.values(o.material)) if (t?.isTexture) maps.add(t); });
      samples.add(root);
    }
    for (const t of maps) if (t.image) ctx.renderer.initTexture(t);
    ctx.scene.add(samples);
  }
  // draw the samples for a few frames behind the loading screen (main.js): the shadow pass makes its own shader variant for
  // them, which only a real draw creates
  function show(v) { if (samples) { samples.visible = v; if (v) samples.position.copy(ctx.player.position); } }

  function spawn({ pos, yaw = 0, variant = 'a', role = 'thug' }) {
    if (!gltf) return null;
    const root = skeletonClone(gltf.scene); root.name = `crime-${role}-${++seq}`;
    root.traverse(o => {
      if (!o.isMesh) return;
      o.material = o.material.clone(); useLight(o);
      const m = variantMap(variant); if (m) { o.material.map = m; o.material.needsUpdate = true; }
    });
    const g = new THREE.Group(); g.add(root); g.position.copy(pos); g.rotation.y = yaw;
    ctx.scene.add(g);
    const mixer = new THREE.AnimationMixer(root);
    const a = {
      id: `${role}_${seq}`, role, root: g, object: g, mixer, alive: true, down: false, hp: 2, external: false,
      cur: null, curName: '', move: null, faceTarget: null, lastHit: 0,
      play(name, { fade = 0.25, timeScale = 1, once = !LOOPS.has(name), then = null } = {}) {
        let clip = clips.get(name); if (!clip) return null;
        if (a.curName === name && !once) { a.cur.timeScale = timeScale; return a.cur; }
        // replaying the clip that is playing (two stumbles in a row): three.js keeps ONE action per clip, so reset() would
        // snap it to frame 0 with no blend. Alternate with a twin copy of the clip so the new play cross-fades from the old.
        if (a.curName === name) { if (!twins.has(clip)) twins.set(clip, clip.clone()); clip = a.cur.getClip() === clip ? twins.get(clip) : clip; }
        const act = mixer.clipAction(clip); act.reset(); act.enabled = true; act.timeScale = timeScale;
        act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); act.clampWhenFinished = once;
        if (a.cur && a.cur !== act) { act.crossFadeFrom(a.cur, fade, false); }
        act.play(); a.cur = act; a.curName = name; a.then = then; a.clipDur = clip.duration / Math.max(0.01, timeScale); a.clipT = 0;
        a.rm = rootTracks.has(name) ? { name, act, prev: rootXZ(name, 0, { x: 0, z: 0 }) } : null;
        return act;
      },
      face(p, snap = false) { a.faceTarget = p.clone ? p.clone() : p; if (snap) { g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z); } },
      runTo(p, speed = 5.8, clip = speed > 7 ? 'sprint' : speed > 4 ? 'run' : speed > 2 ? 'jog' : 'walk') {
        a.move = { to: p.clone(), speed }; a.play(clip, { timeScale: speed / (SPEED[clip] || speed) });
      },
      stop(clip = 'thugIdle') { a.move = null; a.play(clip); },
      hit() {
        if (a.down) return false;
        a.hp--; a.lastHit = performance.now();
        if (a.hp <= 0) { a.knockDown(); return true; }
        a.play('thugStumbleBack', { fade: 0.08, then: 'thugIdle' });
        return false;
      },
      knockDown() { a.down = true; a.alive = false; a.move = null; a.play('thugKnockdown', { fade: 0.08 }); },
      // root motion since the last call (world X/Z, m) of the playing root-motion clip; consumed by the caller
      rootDelta(out) {
        out.set(0, 0, 0); const r = a.rm; if (!r) return out;
        const p = rootXZ(r.name, r.act.time, _rmp); if (!p) return out;
        const dx = p.x - r.prev.x, dz = p.z - r.prev.z; r.prev.x = p.x; r.prev.z = p.z;
        const w = r.act.getEffectiveWeight(), yaw = g.rotation.y, sc = g.scale.x * (root.scale?.x || 1);
        const c = Math.cos(yaw), sn = Math.sin(yaw);
        out.x = (dx * c + dz * sn) * w * sc; out.z = (-dx * sn + dz * c) * w * sc; // rotate clip X/Z by the yaw
        return out;
      },
      rootSync() { if (a.rm) rootXZ(a.rm.name, a.rm.act.time, a.rm.prev); }, // after seeking the playing clip
      update(dt) {
        mixer.update(dt);
        if (a.cur && a.then) { a.clipT += dt; if (a.clipT >= a.clipDur - 0.12) { const n = a.then; a.then = null; a.play(n, { fade: 0.2 }); } }
        if (a.external) return;
        if (a.move) {
          const d = new THREE.Vector3(a.move.to.x - g.position.x, 0, a.move.to.z - g.position.z); const L = d.length();
          if (L < 0.4) { a.move = null; a.onArrive?.(); }
          else {
            d.divideScalar(L); const st = Math.min(L, a.move.speed * dt);
            g.position.x += d.x * st; g.position.z += d.z * st;
            g.rotation.y = dampAngle(g.rotation.y, Math.atan2(d.x, d.z), 10, dt);
          }
        } else if (a.faceTarget && !a.down) {
          g.rotation.y = dampAngle(g.rotation.y, Math.atan2(a.faceTarget.x - g.position.x, a.faceTarget.z - g.position.z), 6, dt);
        }
        g.position.y = ctx.world.groundHeight(g.position.x, g.position.z, g.position.y + 1);
      },
      dispose() {
        actors.delete(a); ctx.scene.remove(g); mixer.stopAllAction();
        g.traverse(o => { if (o.isMesh) o.material.dispose(); });
      },
    };
    actors.add(a);
    a.play(role === 'victim' ? 'jumpCrouch' : 'thugIdle', { fade: 0 });
    return a;
  }

  // phones: a figure is ~59k triangles, and all of them were drawn wherever they stood, also behind the camera. Now only the
  // ones in view within FAR_FIG metres (there a man is 4 pixels tall), and only the two nearest cast a shadow
  const FAR_FIG = phoneNum('pfig', 160, 0), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), eye = new THREE.Vector3(), ball = new THREE.Sphere(new THREE.Vector3(), 5);
  function limitFigures(cam) {
    eye.setFromMatrixPosition(cam.matrixWorld); fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    const by = [...actors].map(a => ({ a, d: a.root.position.distanceTo(eye) })).sort((p, q) => p.d - q.d);
    by.forEach(({ a, d }, i) => {
      ball.center.copy(a.root.position); a.root.visible = d < 12 || d < FAR_FIG && fr.intersectsSphere(ball);
      const sh = i < 2 && d < 40; if (a.sh !== sh) { a.sh = sh; a.root.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
    });
  }

  return {
    ready: load, prepare, show, spawn, get loaded() { return !!gltf; }, actors,
    update(dt) { for (const a of actors) a.update(dt); if (FAR_FIG && actors.size && ctx.camera) limitFigures(ctx.camera); },
  };
}

function dampAngle(a, b, rate, dt) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * (1 - Math.exp(-rate * dt)); }
