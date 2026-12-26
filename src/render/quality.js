// OWNER: render agent. Quality presets selected with ?q=low|med|high (default high).
const PRESETS = {
  // (GalStrike) the phone tier only: one step below 'low' (not in the quality setting, see isPhone)
  phone: {
    name: 'phone',
    cascades: 1, shadowMapSize: 1024, shadowFar: 60, splits: [0.1, 60], shadowTaps: 5,
    ao: false, aoHalfRes: true, aoQuality: 'Performance',
    cloudSteps: 8, cloudLightSteps: 2, envSize: 64,
    taa: true, bloomLevels: 4, dofTaps: 16, mbSamples: 6, sharpen: 0.25,
    bloom: false, dof: false, motionBlur: false, // tone mapping only
    charShadow: 0, ssr: false, shafts: false, shaftSteps: 0,
    ssgi: false, wet: false,
  },
  low: {
    name: 'low',
    cascades: 2, shadowMapSize: 1024, shadowFar: 500, splits: [0.1, 30, 500], shadowTaps: 5,
    ao: false, aoHalfRes: true, aoQuality: 'Performance',
    cloudSteps: 10, cloudLightSteps: 2, envSize: 64,
    taa: true, bloomLevels: 5, dofTaps: 16, mbSamples: 6, sharpen: 0.25,
    charShadow: 0, ssr: false, shafts: false, shaftSteps: 0,
    ssgi: false, wet: false, // (lighting2 r1)
  },
  med: {
    name: 'med',
    cascades: 3, shadowMapSize: 2048, shadowFar: 900, splits: [0.1, 18, 90, 900], shadowTaps: 8,
    ao: true, aoHalfRes: true, aoQuality: 'Low',
    cloudSteps: 16, cloudLightSteps: 3, envSize: 128,
    taa: true, bloomLevels: 6, dofTaps: 22, mbSamples: 8, sharpen: 0.3,
    charShadow: 1024, ssr: true, ssrSteps: 20, shafts: true, shaftSteps: 12,
    ssgi: true, ssgiDirs: 4, ssgiSteps: 4, wet: true, // (lighting2 r1)
  },
  high: {
    name: 'high',
    // (foundation agent: a 5th, half-res cascade reaches 3 km so aerial views keep building / street-canyon shadows)
    cascades: 5, shadowMapSize: 2048, shadowFar: 3000, splits: [0.1, 14, 50, 200, 800, 3000], shadowTaps: 10,
    ao: true, aoHalfRes: false, aoQuality: 'Medium',
    cloudSteps: 22, cloudLightSteps: 3, envSize: 128,
    taa: true, bloomLevels: 6, dofTaps: 43, mbSamples: 10, sharpen: 0.35,
    charShadow: 2048, ssr: true, ssrSteps: 28, shafts: true, shaftSteps: 16,
    ssgi: true, ssgiDirs: 6, ssgiSteps: 4, wet: true, // (lighting2 r1) SSGI + wet-patch roughness
  },
};

// (GalStrike) GPU tier from the renderer string: dedicated GPUs high, mid-range / APUs med, integrated + mobile low
export function gpuTierFromName(name) {
  name = String(name || '').toLowerCase();
  if (/nvidia|geforce|quadro|radeon rx|radeon pro|arc\(tm\) a|intel\(r\) arc a/.test(name)) return 'high';
  // iPad / iPhone: Safari reports a generic "Apple GPU" (so does Safari on a Mac, told apart by having no touch points)
  if (/ipad|iphone/.test(name) || (/apple gpu/.test(name) && navigator.maxTouchPoints > 1)) return 'low';
  if (/apple m\d|radeon|iris xe|arc\(tm\) graphics/.test(name)) return 'med';
  if (/intel|uhd|hd graphics|iris|mali|adreno|powervr|swiftshader|llvmpipe|basic render/.test(name)) return 'low';
  return 'high';
}
export function gpuName(gl) {
  try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { return ''; }
}
// (GalStrike) Lite mode for phones / tablets: the city is the same (same streets, rooftops, collision), but GPU textures
// are capped at 1024 px (renderer.capabilities.maxTextureSize: three.js downsizes bigger images on upload; ~250 MB less
// VRAM), the facade texture arrays are half size, the render resolution is capped at 1x, the preset is 'low' and the
// streets carry ~40 % fewer people and cars. Mobile browsers kill a tab that runs out of memory, so this is about
// staying alive as much as about frame rate.
//   auto (default): touch-only devices (coarse pointer and no mouse / trackpad) and most computers, see liteAuto; Settings >
//   Graphics 'Lite mode' or ?lite=1 / ?lite=0 force it on or off
const savedSettings = () => { try { return JSON.parse(localStorage.getItem('galstrike.save.v1') || 'null')?.settings || null; } catch (e) { return null; } };
// Lite tiers: 0 = off, 1 = Lite, 2 = phone (a phone browser closes a tab at ~1.5-2 GB: no small wall / roof pieces, smaller
// textures, fewer people and cars, short shadows)
//   ?lite=0 / 1 / 2 or Settings > Graphics choose one; auto: phones -> 2, tablets -> 1 (2 with little memory), a computer
//   with a mouse -> 1, or 0 when it reports 8 GB or more and has a strong GPU: high quality peaks at ~7 GB, and an 8 GB
//   laptop reports the same deviceMemory as a 32 GB one. In browsers without
//   deviceMemory (Firefox, Safari) the GPU name alone decides; Safari only says "Apple GPU", so it gets 1. Medium
//   or High picked by hand (or with ?q=) keeps a computer with more than 4 GB out of Lite mode
// a pen (or a paired mouse) does not make a tablet a computer: Android, an iPad (a Mac with a touch screen), and a tablet asking
// for desktop sites (X11; Linux) go by the main pointer alone
const touchOnly = () => { try { const mm = q => typeof matchMedia === 'function' && matchMedia(q).matches, ua = String(navigator.userAgent); return /Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (mm('(pointer: coarse)') && (/X11; Linux/.test(ua) || !mm('(any-pointer: fine)'))); } catch (e) { return false; } };
// every phone, strong ones too, held either way: by the browser's name (Android tablets leave out 'Mobile'), or a touch screen
// with a short side under 600 (a phone asking for desktop sites). Not by touchOnly: a phone with a pen reports a fine pointer
const phoneDevice = () => { try { const ua = String(navigator.userAgent); return /iPhone|iPod|Android.*Mobile/.test(ua) || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600 && matchMedia('(pointer: coarse)').matches); } catch (e) { return false; } };
// a dedicated or otherwise strong GPU. Not: integrated ones (Intel UHD / Iris, Radeon Graphics, Vega 8), plain Apple M, small
// laptop / office cards (GeForce MX, GT)
export const strongGpu = (name) => /nvidia|geforce|quadro|radeon(\(tm\))? (rx|pro)\b|apple m\d+ (pro|max|ultra)|arc\(tm\) [ab]\d{3}/i.test(name) && !/geforce (mx|gt )|vega ([2-9]|1[01]) graphics/i.test(name);
export const handheld = () => touchOnly() || phoneDevice(); // a phone or a tablet, with or without a pen
export function liteAuto({ phone = phoneDevice(), touch = touchOnly(), mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency, side = Math.min(screen.width, screen.height), gpu = () => probeGpu(), manual = false } = {}) {
  if (phone) return 2;
  if (!touch) return mem <= 4 ? 1 : manual || (!(mem < 8) && strongGpu(gpu())) ? 0 : 1; // deviceMemory: undefined outside Chromium
  if (side < 600 || mem <= 4 || cores <= 4) return 2;
  return /mali-(4|t|g[35]|g7[126])|adreno \(tm\) [3-6]\d\d|powervr/i.test(gpu()) ? 2 : 1;
}
let _probe = null;
function probeGpu() {
  if (_probe !== null) return _probe;
  try { const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); _probe = gl ? gpuName(gl) : ''; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { _probe = ''; }
  return _probe;
}

// Stepping down: after the browser took the GPU away or closed the page for lack of memory, the next load is one step
// lighter. Kept for a week on this device; picking a quality or Lite setting by hand clears it, and the URL wins over it
const LADDER = ['high', 'med', 'low', 'lite', 'phone'], CAP = 'galstrike.tierCap', WEEK = 7 * 864e5;
function tierCap() { try { const c = JSON.parse(localStorage.getItem(CAP) || 'null'); return c && Date.now() - c.at < WEEK ? LADDER.indexOf(c.tier) : -1; } catch (e) { return -1; } }
export const tierNow = () => (isPhone() ? 'phone' : isLite() ? 'lite' : getQuality().name);
export function stepDown(from = tierNow()) { // returns the new tier, or null at the bottom
  const i = LADDER.indexOf(from); if (i < 0 || i === LADDER.length - 1) return null;
  try { localStorage.setItem(CAP, JSON.stringify({ tier: LADDER[i + 1], at: Date.now() })); } catch (e) { return null; }
  return LADDER[i + 1];
}
export function clearStepDown() { try { localStorage.removeItem(CAP); } catch (e) { /* blocked */ } }
// A tab closed for lack of memory gets no event. A mark (the tier) is set while the game is in front and removed when it is
// left or hidden, so a mark that is still there on the next load means the last one was cut off. Phones and touch-only devices:
// on a computer a power cut or a killed browser would look the same
const ALIVE = 'galstrike.alive';
export function watchTabKill() {
  if (!touchOnly() && !phoneDevice()) return;
  const tier = tierNow(), clear = () => { try { localStorage.removeItem(ALIVE); } catch (e) { /* blocked */ } };
  const set = () => { if (!document.hidden) try { localStorage.setItem(ALIVE, JSON.stringify({ tier, at: Date.now() })); } catch (e) { /* blocked */ } };
  set();
  addEventListener('pagehide', clear); addEventListener('pageshow', set);
  document.addEventListener('visibilitychange', () => (document.hidden ? clear() : set()));
}
// before anything below reads the tier
try { const a = JSON.parse(localStorage.getItem(ALIVE) || 'null'); if (a) { localStorage.removeItem(ALIVE); if (Date.now() - a.at < 864e5) console.warn(`[mem] the last visit was cut off, next quality: ${stepDown(a.tier)}`); } } catch (e) { /* non-browser */ }
// the lighter of a preset and the step-down
export function capPreset(name) { const c = Math.min(tierCap(), 2); return PRESETS[name] && LADDER.indexOf(name) < c ? LADDER[c] : name; }

let _lite = null;
function liteLevel() {
  if (_lite !== null) return _lite;
  _lite = 0;
  try {
    const q = new URLSearchParams(location.search), p = q.get('lite'), s = savedSettings();
    if (/^[012]$/.test(p ?? '')) return (_lite = +p);
    const pref = s?.lite;
    _lite = Math.max(pref === 'phone' ? 2 : pref === 'on' ? 1 : pref === 'off' ? 0 : liteAuto({ manual: /^(med|medium|high)$/.test(q.get('q') ?? (s?.qualityManual ? s.quality : '')) }), tierCap() - 2);
  } catch (e) { /* non-browser */ }
  return _lite;
}
export const isLite = () => liteLevel() > 0;
export const isPhone = () => liteLevel() > 1;
export const smallPiece = () => (isPhone() ? 2 : 0); // wall and roof pieces whose longest side is below this many metres are not built
export const LITE_TEX = isPhone() ? 512 : 1024; // largest texture side in Lite mode
// Lite: shrink a GLB's textures before their first upload. three's own downsizing draws them through a canvas without
// resetting the flip-Y unpack state for ImageBitmaps, so they could come out upside down; this also frees the 4K originals
export async function liteModelTextures(root) {
  if (!isLite() || typeof createImageBitmap !== 'function') return;
  const bySource = new Map();
  root.traverse(o => { for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture && t.image instanceof ImageBitmap) bySource.set(t.source, t); });
  await Promise.all([...bySource.values()].map(async t => {
    const img = t.image, k = LITE_TEX / Math.max(img.width, img.height);
    if (k >= 1) return;
    t.image = await createImageBitmap(img, { resizeWidth: Math.round(img.width * k), resizeHeight: Math.round(img.height * k), resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    t.needsUpdate = true; img.close();
  }));
}
const tune = (k, d) => { try { const v = parseFloat(new URLSearchParams(location.search).get(k)); return v >= 0 ? v : d; } catch (e) { return d; } }; // A/B measurements: ?dpr=0.7 ?pop=0
// a number that only the phone tier changes (others keep the second value); on a phone the URL can set it: ?pfar=700
export const phoneNum = (key, phone, other) => (isPhone() ? tune(key, phone) : other);
// how far a phone sees (m): the haze closes there and the camera ends just behind it. 0 = no limit (every other tier)
export const phoneFar = () => phoneNum('pfar', 900, 0);
export const dprCap = () => tune('dpr', isLite() ? 1 : 1.5); // max device pixels per CSS pixel (before Settings > Render Scale)
export const liteScale = (k) => tune('pop', isPhone() ? k * 0.5 : isLite() ? k : 1);

// preset for a load without ?q: the player's manual choice if any, otherwise probe the GPU with a throwaway context
function bootPreset() {
  const s = savedSettings();
  if (isPhone()) return 'phone';
  if (s?.qualityManual && PRESETS[s.quality]) return capPreset(s.quality);
  if (isLite()) return 'low';
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
    if (!gl) return 'low';
    const t = gpuTierFromName(gpuName(gl)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return capPreset(t);
  } catch (e) { return 'high'; }
}

let _q = null;
export function getQuality() {
  if (_q) return _q;
  let name = 'high';
  try {
    const p = new URLSearchParams(location.search).get('q');
    if (isPhone()) name = 'phone'; // the whole tier goes together
    else if (p && PRESETS[p]) name = p;
    else if (p === 'medium') name = 'med';
    else name = bootPreset(); // (GalStrike) no ?q: saved manual choice, else the GPU tier (no second load on weak GPUs)
  } catch (e) { /* non-browser */ }
  _q = { ...PRESETS[name] };
  // (perf) ?perfoff disables the perf agent's culling / batching changes (A/B measurements with tools/perf_probe.mjs)
  try { _q.perf = !new URLSearchParams(location.search).has('perfoff'); } catch (e) { _q.perf = true; }
  // (perf r2) ?qset=ao:0,ssr:0,shadowMapSize:1024 overrides single preset fields (GPU ablation with tools/perf_probe.mjs)
  try {
    const qs = new URLSearchParams(location.search).get('qset');
    if (qs) for (const kv of qs.split(',')) { const [k, v] = kv.split(':'); if (k in _q) _q[k] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; }
  } catch (e) { /* non-browser */ }
  return _q;
}
