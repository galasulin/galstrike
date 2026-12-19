// (GalStrike) offline asset cache. NOT bundled: vite.config.js (plugin 'galstrike-sw') prepends the build's file list
// (self.__REV = { '/galstrike/assets/city/tex/brick_col.webp': '<content hash>', ... }) and writes it to dist/sw.js.
//
// First visit: every game file the page downloads (textures, models, audio, code) is also stored in CacheStorage. The
// files fetched before this worker took over are handed over by the page once the game is up (message 'keep', main.js).
// Later visits: those files come from the disk cache (0 bytes over the network, no 304 round trips), so the load is the
// city build + shaders only. A deploy changes the hashes: only the files that really changed are downloaded again,
// stale copies are dropped when the new worker activates. index.html is always network-first (fresh deploys show up
// at once; the cached copy is only used offline). ?nosw unregisters the worker and clears the cache (escape hatch).
/* global self, caches */
const REV = self.__REV || {};
const PREFIX = 'galstrike-', CACHE = PREFIX + 'v1'; // other sites on the same origin have caches of their own: never touch those
const keyOf = (path, rev) => path + '?rev=' + rev;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try {
      for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
      const c = await caches.open(CACHE);
      for (const req of await c.keys()) {
        const u = new URL(req.url), rev = u.searchParams.get('rev');
        if (u.pathname.endsWith('/index.html') && rev === 'page') continue;
        if (!rev || REV[u.pathname] !== rev) await c.delete(req); // file removed or changed by a deploy
      }
    } catch (err) { /* storage unavailable: the worker just passes requests through */ }
    await self.clients.claim();
  })());
});

async function fromCacheOrNet(req, path, rev) {
  const c = await caches.open(CACHE), key = keyOf(path, rev);
  const hit = await c.match(key);
  if (hit) return hit;
  const res = await fetch(req, { cache: 'no-cache' }); // revalidate: never store a stale HTTP-cache copy under a new hash
  if (res.ok && res.status === 200 && res.type === 'basic') c.put(key, res.clone()).catch(() => {}); // quota: skip
  return res;
}

async function page(req, base) {
  const c = await caches.open(CACHE), key = base + 'index.html?rev=page';
  try {
    const res = await fetch(req, { cache: 'no-cache' }); // revalidate: a deploy is visible on the next load
    if (res.ok && res.type === 'basic') c.put(key, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await c.match(key);
    if (hit) return hit;
    throw err;
  }
}

// the page and the files it loaded before the worker was in control, so the second visit already works offline
async function keep(paths, base) {
  const c = await caches.open(CACHE);
  for (const p of paths) {
    const rev = REV[p];
    if (!rev || await c.match(keyOf(p, rev))) continue;
    try { await fromCacheOrNet(new Request(p), p, rev); } catch (err) { /* offline or quota: the next visit tries again */ }
  }
  await page(new Request(base), base).catch(() => {});
}

self.addEventListener('message', (e) => {
  if (Array.isArray(e.data?.keep)) e.waitUntil(keep(e.data.keep, new URL('./', self.registration.scope).pathname));
});

let off = false; // a ?nosw page is loading: pass everything through, or the cache it has just cleared fills up again
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return; // media range requests go straight to the network
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  const base = new URL('./', self.registration.scope).pathname;
  if (req.mode === 'navigate') {
    off = u.searchParams.has('nosw');
    if (off) return;
    e.respondWith(page(req, base).catch(() => fetch(req)));
    return;
  }
  const rev = REV[u.pathname];
  if (off || !rev || u.pathname.endsWith('/sw.js')) return;
  e.respondWith(fromCacheOrNet(req, u.pathname, rev).catch(() => fetch(req)));
});
