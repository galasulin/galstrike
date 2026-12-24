// OWNER: citygeo. Loads the baked city textures (tools/blender/city_textures.py) and builds array textures.
// Colour maps are sRGB, every data map (normal/roughness, height/AO/weathering, noise) is linear; max anisotropy.
import * as THREE from 'three';
import { isLite } from '../render/quality.js';
import { prefetched } from './prefetch.js'; // (load)

const BASE = import.meta.env.BASE_URL + 'assets/city/tex/';

// Retries with back-off: under load Chromium can refuse a request (net::ERR_INSUFFICIENT_RESOURCES), which must not
// abort the whole city build.
export function loadImageRetry(src, tries = 5) {
  return new Promise((res, rej) => {
    let n = 0;
    const attempt = () => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => (++n < tries ? setTimeout(attempt, 250 * 2 ** n) : rej(new Error('texture failed to load: ' + src)));
      im.src = src;
    };
    attempt();
  });
}

function loadImage(name, prog) { return prog ? loadImageProgress(BASE + name, prog) : loadImageRetry(BASE + name); }

// (GalStrike) fetch with byte progress (the city textures are ~50 MB: on a slow connection the loading screen must show
// that it is downloading, not look frozen). Falls back to the plain Image path if streaming is unavailable or fails.
async function loadImageProgress(src, prog) {
  let got = 0;
  try {
    // (load) already on its way in the download worker
    let sum = 0;
    const blob = await prefetched(src, j => { if (j.total && !sum) prog.add(sum = j.total); if (j.got > got) { prog.tick(j.got - got); got = j.got; } });
    if (blob) { const url = URL.createObjectURL(blob); try { return await loadImageRetry(url, 1); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); } }
    prog.add(-sum); prog.tick(-got); got = 0;
    const r = await fetch(src);
    if (!r.ok || !r.body) throw new Error(r.status + ' ' + src);
    prog.add(+r.headers.get('content-length') || 0);
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; prog.tick(value.length); }
    const url = URL.createObjectURL(new Blob(parts, { type: r.headers.get('content-type') || '' }));
    try { return await loadImageRetry(url, 1); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  } catch (e) {
    console.warn('[textures] streaming load failed, retrying plainly', src, e);
    prog.tick(-got);
    return loadImageRetry(src);
  }
}
function makeProgress() {
  const boot = globalThis.__boot, he = document.documentElement.classList.contains('lang-he');
  const p = { total: 0, done: 0, last: 0,
    add(n) { p.total += n; },
    tick(n) {
      p.done += n; const now = performance.now(); if (now - p.last < 120) return; p.last = now;
      const mb = v => (v / 1048576).toFixed(1);
      if (p.total) boot?.sub?.(Math.min(1, p.done / p.total));
      const num = `⁦${mb(p.done)} / ${mb(p.total)} MB⁩`; // LTR isolate: numbers read correctly inside Hebrew
      boot?.info?.(p.total ? (he ? `מוריד ${num}` : `Downloading ${num}`) : '');
    },
    end() { boot?.info?.(''); } };
  return p;
}

function tex(im, { srgb = false, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.Texture(im);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Stack square images vertically in one tall image -> DataArrayTexture (layer i = i-th square)
export function arrayFromImages(images, size, { srgb, aniso }) {
  const layers = images.reduce((n, im) => n + Math.round(im.height / im.width), 0);
  const data = new Uint8Array(size * size * 4 * layers);
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  let L = 0;
  for (const im of images) {
    const n = Math.round(im.height / im.width);
    for (let i = 0; i < n; i++) {
      cx.clearRect(0, 0, size, size);
      cx.drawImage(im, 0, i * im.width, im.width, im.width, 0, 0, size, size);
      const d = cx.getImageData(0, 0, size, size).data;
      // flip Y so that v=0 is the bottom of the image (matches Texture.flipY behaviour)
      for (let y = 0; y < size; y++) {
        const src = (size - 1 - y) * size * 4;
        data.set(d.subarray(src, src + size * 4), (L * size * size + y * size) * 4);
      }
      L++;
    }
  }
  const t = new THREE.DataArrayTexture(data, size, size, layers);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; // (GalStrike perf) the GPU has it: drop the JS copy (~110 MB for the facade arrays)
  return t;
}

export async function loadCityTextures(renderer) {
  const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const names = ['asphalt_col', 'asphalt_nrm', 'asphalt_macro', 'sidewalk_col', 'sidewalk_nrm', 'walls_col.jpg', 'walls_nrm.webp', 'walls_hao.jpg', 'curb_col.webp', 'asphalt_decals.webp', // (textures r2) nrm: lossless webp (was a 20 MB png); granite curb; (textures r3) road repair decals
    'interiors', 'signs', 'markings', 'leaves', 'grass_col', 'grass_nrm', 'water_nrm', 'noise', 'detail_nrm'];
  const prog = makeProgress();
  const ims = Object.fromEntries(await Promise.all(names.map(async n => [n.replace(/\..*/, ''), await loadImage(n.includes('.') ? n : n + '.webp', prog)])));
  prog.end();
  const markRects = await (await fetch(BASE + 'markings.json')).json();
  const T = {
    asphaltCol: tex(ims.asphalt_col, { srgb: true, aniso }),
    asphaltNrm: tex(ims.asphalt_nrm, { aniso }),
    asphaltMacro: tex(ims.asphalt_macro, { aniso }),
    sidewalkCol: tex(ims.sidewalk_col, { srgb: true, aniso }),
    sidewalkNrm: tex(ims.sidewalk_nrm, { aniso }),
    interiors: tex(ims.interiors, { srgb: true, repeat: false, aniso: 4 }),
    signs: tex(ims.signs, { srgb: true, repeat: false, aniso }),
    markings: tex(ims.markings, { srgb: true, repeat: false, aniso }),
    leaves: tex(ims.leaves, { repeat: false, aniso: 4 }),
    grassCol: tex(ims.grass_col, { srgb: true, aniso }),
    grassNrm: tex(ims.grass_nrm, { aniso }),
    detailNrm: tex(ims.detail_nrm, { aniso }),
    waterNrm: tex(ims.water_nrm, { aniso }),
    noise: tex(ims.noise, { aniso: 4 }),
    markRects,
  };
  // facade layers 0..7 + roofs 8..12 + (textures r2) 13 terracotta, 14 stucco, 15 red brick 2; hao layer 16 = grime decals
  const LK = isLite() ? 2 : 1; // (GalStrike) Lite mode: half-size facade arrays (DataArrayTextures are not downsized by three.js)
  T.wallsCol = arrayFromImages([ims.walls_col], 1024 / LK, { srgb: true, aniso });
  // (GalStrike) layer 16 = detail_nrm (same 512 px, same filtering): one texture unit less in the facade shader, which needs
  // all 16 of ANGLE D3D11. Not in Lite mode: its layers are half size and it has units to spare (fewer shadow cascades)
  T.detailLayer = LK === 1 ? 16 : -1;
  T.wallsNrm = arrayFromImages(LK === 1 ? [ims.walls_nrm, ims.detail_nrm] : [ims.walls_nrm], 512 / LK, { srgb: false, aniso }); // (textures r2) 512/layer (webp, half the VRAM)
  T.asphaltDecals = tex(ims.asphalt_decals, { repeat: false, aniso }); // (textures r3) $imagegen asphalt repair decals (colour ratio x0.5, linear)
  T.curbCol = tex(ims.curb_col, { srgb: true, aniso }); // (textures r2) $imagegen granite curbstone (ground.js sidewalk material)
  T.wallsHao = arrayFromImages([ims.walls_hao], 512 / LK, { srgb: false, aniso });
  return T;
}
