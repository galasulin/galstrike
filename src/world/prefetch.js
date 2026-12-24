// (load) starts every large download the loading screen waits for at once, in a worker, while the page builds the city.
// prefetched(url) -> the file as a Blob, or null: not in the list, no worker, or the download failed. The caller then
// loads the url itself exactly as before, so a failure here only costs the head start.
const B = import.meta.env.BASE_URL + 'assets/', C = B + 'city/', T = C + 'tex/';
const LIST = [
  // the city textures (textures.js), then what the later stages need, in the order they need it
  ...['asphalt_col.webp', 'asphalt_nrm.webp', 'asphalt_macro.webp', 'sidewalk_col.webp', 'sidewalk_nrm.webp', 'walls_col.jpg', 'walls_nrm.webp', 'walls_hao.jpg',
    'curb_col.webp', 'asphalt_decals.webp', 'interiors.webp', 'signs.webp', 'markings.webp', 'leaves.webp', 'grass_col.webp', 'grass_nrm.webp', 'water_nrm.webp',
    'noise.webp', 'detail_nrm.webp'].map(n => T + n),
  C + 'vehicles.glb', C + 'props.glb', C + 'npc/people.bin', C + 'npc/people_bake.webp', B + 'spiderman.glb', B + 'thug.glb',
];
const abs = u => new URL(u, location.href).href;
const jobs = new Map(); // absolute url -> { total, got, promise, resolve, onprogress }
let worker = null, left = 0;

export function startPrefetch() {
  if (worker || typeof Worker === 'undefined') return;
  try { worker = new Worker(new URL('./prefetch.worker.js', import.meta.url), { type: 'module' }); } catch (e) { console.warn('[prefetch] no worker', e); return; }
  for (const url of LIST) { const j = { total: 0, got: 0, onprogress: null }; j.promise = new Promise(r => { j.resolve = r; }); jobs.set(abs(url), j); }
  left = LIST.length;
  const end = () => { worker?.terminate(); for (const j of jobs.values()) j.resolve(null); }; // resolved ones keep their blob
  worker.onmessage = ({ data }) => {
    const j = jobs.get(data.url); if (!j) return;
    if (data.total) j.total = data.total; if (data.got) j.got = data.got;
    if (data.blob || data.error) { if (data.error) console.warn('[prefetch]', data.error); j.resolve(data.blob ?? null); if (--left === 0) end(); }
    j.onprogress?.(j);
  };
  worker.onerror = e => { console.warn('[prefetch] worker failed', e.message); end(); };
  worker.postMessage({ urls: [...jobs.keys()], parallel: 6 });
}

const files = new Set(); // taken files, for the offline cache: a worker's downloads are not in the page's resource list
export const prefetchedPaths = () => [...files];

export async function prefetched(url, onprogress = null) {
  const key = abs(url), j = jobs.get(key); if (!j) return null;
  j.onprogress = onprogress; onprogress?.(j);
  const blob = await j.promise; jobs.delete(key); // one reader per file; the blob is free once the caller drops it
  if (blob) files.add(new URL(key).pathname);
  return blob;
}

// for loaders that take a url: fn(url) runs with a blob: url when the file is already here
export async function withPrefetched(url, fn) {
  const blob = await prefetched(url); if (!blob) return fn(url);
  const u = URL.createObjectURL(blob);
  try { return await fn(u); } finally { URL.revokeObjectURL(u); }
}
