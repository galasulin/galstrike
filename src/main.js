// Integration entry. OWNER: orchestrator. Module contracts:
//  render/pipeline.js  createPipeline({renderer, scene, camera}) -> {render(dt), setSize(w,h), setFocus?(dist)}
//  render/lighting.js  createLighting({renderer, scene}) -> {sun, update(camera), timeOfDay}
//  world/city.js       buildCity({scene, renderer}) -> Promise<world>
//                      world = {raycast(origin:Vector3, dir:Vector3, max):{point,normal,distance}|null,
//                               groundHeight(x,z):number, spawn:Vector3, update(dt, camera)}
//  player/player.js    createPlayer({scene, world, camera, input, renderer}) -> Promise<player>
//                      player = {update(dt), object:Object3D, applyShot(name)->boolean}
//  ui/hud.js           createHud({player, world}) -> {update(dt), setVisible(b)}
//  shots.js            SHOTS[name] = {time?, apply(ctx)}  deterministic poses for screenshot/critique
import * as THREE from 'three';
import { startPrefetch, prefetchedPaths } from './world/prefetch.js'; // (load)
import { createPipeline } from './render/pipeline.js';
import { createLighting } from './render/lighting.js';
import { buildCity } from './world/city.js';
import { pickFacTable } from './world/pack.js';
import { createPlayer } from './player/player.js';
import { createInput } from './player/input.js';
import { createHud } from './ui/hud.js';
import { SHOTS } from './shots.js';
import { uploadLightData } from './render/citylights.js'; import { limitToPhone } from './world/phonefar.js'; import { castOnce } from './render/castonce.js'; import { uploadBigData } from './render/bigdata.js';
import { releaseAfterUpload, uploadNow } from './render/freegeo.js'; // (GalStrike perf)
import { watchContextLoss } from './render/contextloss.js';
import { createWarmup } from './render/warmup.js'; // (perf r3)
import { freeOnLeave } from './render/leave.js';
import { REFL_LAYER } from './world/water.js';
import { BIG_CASTER_LAYER } from './render/csm.js';
import { isLite, dprCap, LITE_TEX, isPhone, phoneFar, phoneNum, watchTabKill } from './render/quality.js'; // (GalStrike) Lite mode (phones / tablets)

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
startPrefetch(); // (load) the big downloads run in a worker while the city is built
// (GalStrike) offline asset cache (dist/sw.js, see src/sw.template.js): returning visitors load every texture / model /
// sound from disk. Production builds only; ?nosw removes it (and its cache) for this site.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  try {
    if (params.has('nosw')) {
      navigator.serviceWorker.getRegistrations().then(rs => rs.filter(r => r.scope === new URL(import.meta.env.BASE_URL, location.href).href).forEach(r => r.unregister())).catch(() => {});
      if (globalThis.caches) caches.keys().then(ks => ks.filter(k => k.startsWith('galstrike-')).forEach(k => caches.delete(k))).catch(() => {});
    } else navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(e => console.warn('[sw] not registered', e));
  } catch (e) { /* insecure context / blocked storage */ }
}
// once the game is up: hand the worker the files this page loaded before it took control (src/sw.template.js 'keep')
function keepOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || params.has('nosw')) return;
  const files = performance.getEntriesByType('resource').map(r => new URL(r.name)).filter(u => u.origin === location.origin).map(u => u.pathname);
  navigator.serviceWorker.ready.then(r => r.active?.postMessage({ keep: [...new Set([...files, ...prefetchedPaths()])] })).catch(() => {});
}
// loading screen (index.html): stage labels + progress; it fades out once the first frames and the game systems are up
const boot = window.__boot || { stage: async () => {}, sub() {}, done() {} };

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, reversedDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap()));
// three.js warns when a material's textures pass the limit of ONE shader stage (16), but counts both stages together. WebGL allows
// 16 in each and 32 (MAX_COMBINED_TEXTURE_IMAGE_UNITS) in all; the facades read 16 while shading and one, their row table, per vertex.
// A stage that really passes its own limit still fails to link and is reported as an error
renderer.capabilities.maxTextures = renderer.getContext().getParameter(0x8B4D);
pickFacTable(renderer.capabilities.maxVertexTextures, renderer.capabilities.maxTextures);
// a reload must not hold two cities: what this page holds goes when it is left
const leaveLast = freeOnLeave(renderer, () => [scene, window.__ctx, window.__sys, window.__cmb, window.__trav]);
// (GalStrike) Lite: three.js downsizes any image texture above this on upload (ad / sign / road atlases 2048-4096 px)
if (isLite()) { renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, LITE_TEX); uploadBigData(renderer); }
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !params.has('noshadow'); // ?noshadow: A/B measurements
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // tone mapping done in pipeline
// (zfix) three r186 negates only polygonOffsetFactor for the reversed depth buffer, so every decal's negative
// polygonOffsetUnits ("pull toward the camera") pushed it AWAY: face-on (no depth slope, the factor term ~0) coplanar
// decals lost / flickered against the surface below. Re-issue the offset with both terms negated.
if (renderer.capabilities.reversedDepthBuffer && !params.has('nozfix')) {
  const gl = renderer.getContext(), st = renderer.state, setMat = st.setMaterial;
  st.setMaterial = function (material, frontFaceCW, clip) {
    setMat.call(this, material, frontFaceCW, clip);
    if (material.polygonOffset) gl.polygonOffset(-material.polygonOffsetFactor, -material.polygonOffsetUnits);
  };
}
document.body.appendChild(renderer.domElement);
watchContextLoss(renderer.domElement, () => window.__ctx);
if (!shotName) watchTabKill();

const scene = new THREE.Scene();
// far plane 150 km (foundation agent): the harbour, far shores and distant hinterland run out to the (fogged) true
// horizon instead of being clipped into a hard band at 6 km (reversed float depth keeps precision at this range)
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, phoneFar() ? phoneFar() * 1.1 : 150000);

const lighting = createLighting({ renderer, scene });
const world = await buildCity({ scene, renderer });
if (phoneFar()) { const limit = limitToPhone(scene, phoneFar()), update = world.update; world.update = function (dt, cam) { update.call(this, dt, cam); if (cam) limit(cam); }; }
console.log(`[mem] ${(releaseAfterUpload(scene) / 1048576).toFixed(0)} MB of static geometry leaves the JS heap once uploaded`);
// phones only: in Lite the whole city on the GPU costs more than the JS copies it frees (4.7 against 4.5 GB in total). ?uploadnow: anywhere
if (isPhone() || /[?&]uploadnow\b/.test(location.search)) console.log(`[mem] city tiles uploaded in ${(await uploadNow(renderer, scene, isPhone() ? 16 : 0)).toFixed(0)} ms`);
const input = createInput(renderer.domElement);
await boot.stage('player');
const player = await createPlayer({ scene, world, camera, input, renderer });
await boot.stage('shaders');
const hud = createHud({ player, world, camera });
const pipeline = createPipeline({ renderer, scene, camera, lighting });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); pipeline.setSize(innerWidth, innerHeight);
});

const ctx = { THREE, renderer, scene, camera, lighting, world, player, hud, pipeline, input };
ctx.systems = ctx.systems || []; // C5: game systems (src/game/**) push {update(dt)} here
window.__ctx = ctx;
// (perf r3) queue every shader program the game can draw (main pass + the river mirror's unshadowed variant + the
// post passes) before the first frame: they link in parallel on the driver's threads during the loading frame instead
// of one by one later, each freezing the game for 0.2-6 s the first time its material came into view
// (render/warmup.js). ?nowarm = old behaviour (A/B)
const warmup = (!shotName || params.has('warm')) && !params.has('nowarm') ? createWarmup(renderer, scene, camera, { mirrorLayers: phoneNum('pmirror', 0, 1) ? [REFL_LAYER, BIG_CASTER_LAYER] : null }) : null;
// first the state the first frame would set that is part of the program keys: the sky IBL (scene.environment, from the
// first lighting update) and the pipeline's NO_SSR material defines
if (warmup) { lighting.update(camera); pipeline.prepareMaterials?.(); warmup.rescan(); warmup.flush(); await warmup.settle(k => boot.sub(k)); }
await boot.stage('frame');
let framesDrawn = 0;
const systemsReady = shotName ? Promise.resolve() : import('./game/systems/index.js').then(m => m.initSystems(ctx)).catch(e => console.error('[systems] init failed', e)).finally(leaveLast) // open-world systems (C5)
  .then(() => import('./game/combat/index.js')).then(m => m.initCombat(ctx)).catch(e => console.error('[combat] init failed', e)) // combat (C5)
  // (GalStrike perf) the street-crime actors and chase cars too, or the first crime freezes the game; never holds the
  // loading screen for more than 6 s
  .then(() => warmup && Promise.race([ctx.sys?.crimes?.prepare?.(), new Promise(r => setTimeout(r, 6000))])).catch(e => console.warn('[crimes] prepare failed', e))
  .then(async () => { pipeline.prepareMaterials?.(); if (!warmup) return; warmup.rescan(); warmup.flush(); await warmup.settle(null, 4000); // linked before they are drawn
    const A = ctx.sys?.crimes?.actors, n = framesDrawn; A?.show(true); while (framesDrawn < n + 3) await new Promise(r => requestAnimationFrame(r)); A?.show(false); })
  // a failure here must not keep the loading screen up: the first crime only gets its hitch back
  .catch(e => { console.warn('[crimes] warm-up draw failed', e); ctx.sys?.crimes?.actors?.show?.(false); }); // (perf r3) + the meshes the systems / combat added (trickled by warmup.step)
// the loading screen goes once the game systems (HUD, save position) are in and a few frames have been drawn
// (phones) the people's and the dogs' own shadow shaders too: they compiled when the first one came close, 0.2 s in one frame
systemsReady.then(async () => { boot.sub(0.8); const undo = isPhone() ? castOnce(scene) : null, until = undo ? framesDrawn + 4 : 4; while (framesDrawn < until) await new Promise(r => requestAnimationFrame(r)); undo?.(); boot.done(); keepOffline(); });
ctx.timeScale = 1; // global game-time scale (combat hit-stop / slow-mo); ctx.realDt = unscaled frame time

if (shotName) {
  const shot = SHOTS[shotName];
  if (!shot) throw new Error('unknown shot ' + shotName);
  shot.apply(ctx);
  // Warm up: let shadows, TAA/accumulation, streaming settle.
  const dt = 1 / 60;
  for (let i = 0; i < (shot.frames ?? 90); i++) {
    shot.tick?.(ctx, dt, i);
    world.update(dt, camera); lighting.update(camera); hud.update(dt);
    if (isPhone()) uploadLightData(renderer);
    pipeline.render(dt);
    await new Promise(r => requestAnimationFrame(r));
  }
  window.__shotInfo = `${renderer.info.render.calls} calls, ${renderer.info.render.triangles} tris`;
  window.__shotReady = true;
} else {
  const clock = new THREE.Timer();
  // (GalStrike) dynamic resolution: when frames run slow for a while, drop the internal resolution in 10 % steps
  // (down to 55 %), and climb back when there is headroom. Resizes are rate-limited (render targets reallocate).
  // ?nodynres disables it.
  const dyn = { on: !params.has('nodynres'), scale: 1, acc: 0, n: 0, cool: 4 };
  ctx.dynRes = dyn;
  function dynRes(realDt) {
    if (!dyn.on || realDt > 0.25) return;
    dyn.acc += realDt; dyn.n++; dyn.cool -= realDt;
    if (dyn.acc < 2) return;
    const avg = dyn.acc / dyn.n; dyn.acc = 0; dyn.n = 0;
    if (dyn.cool > 0 || ctx.flow?.mode && ctx.flow.mode !== 'play') return;
    let next = dyn.scale;
    if (avg > 1 / 30) next = Math.max(0.55, dyn.scale - 0.1);
    else if (avg < 1 / 55) next = Math.min(1, dyn.scale + 0.1);
    if (Math.abs(next - dyn.scale) < 0.01) return;
    dyn.scale = next; dyn.cool = 4;
    const user = ctx.sys?.save?.state?.settings?.renderScale ?? 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap()) * user * dyn.scale);
    renderer.setSize(innerWidth, innerHeight); pipeline.setSize(innerWidth, innerHeight);
  }
  function frame(realDt) {
    dynRes(realDt);
    ctx.realDt = realDt;
    const dt = ctx.realDt * (ctx.timeScale ?? 1);
    player.update(dt); world.update(dt, camera); lighting.update(camera); hud.update(dt);
    for (const s of ctx.systems) s.update?.(dt);
    if (isPhone()) uploadLightData(renderer);
    pipeline.render(dt);
    warmup?.step(); // (perf r3)
    if (++framesDrawn === 1) boot.sub(0.4); // the first frame (remaining uploads / links) is in
  }
  // tools (tools/film.mjs): ctx.manualStep = true pauses the real-time loop; ctx.stepFrame(dt) then advances exactly one
  // frame of dt seconds (deterministic frame-by-frame captures of fast motion)
  ctx.stepFrame = dt => frame(dt);
  renderer.setAnimationLoop(() => {
    clock.update(); const d = Math.min(clock.getDelta(), 1 / 20);
    if (!ctx.manualStep) frame(d);
  });
}
