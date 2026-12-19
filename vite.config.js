// GH_PAGES=1 builds for https://galasulin.github.io/galstrike/ (assets are resolved through import.meta.env.BASE_URL)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

// (GalStrike) writes dist/sw.js = the offline asset cache (src/sw.template.js) + a content hash per built file, so a
// returning visitor downloads only the files a deploy actually changed
function serviceWorker() {
  let outDir = 'dist', base = '/';
  return {
    name: 'galstrike-sw', apply: 'build',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); base = c.base; },
    closeBundle() {
      const rev = {};
      const walk = (d) => {
        for (const n of readdirSync(d)) {
          const p = join(d, n);
          if (statSync(p).isDirectory()) { walk(p); continue; }
          const rel = relative(outDir, p).split(sep).join('/');
          if (rel === 'sw.js' || rel === 'index.html') continue;
          rev[base + rel] = createHash('sha1').update(readFileSync(p)).digest('hex').slice(0, 12);
        }
      };
      walk(outDir);
      const tpl = readFileSync(resolve(import.meta.dirname, 'src/sw.template.js'), 'utf8');
      writeFileSync(join(outDir, 'sw.js'), `self.__REV = ${JSON.stringify(rev)};\n${tpl}`);
    },
  };
}

export default {
  base: process.env.GH_PAGES ? '/galstrike/' : '/',
  build: { target: 'esnext', chunkSizeWarningLimit: 2500 },
  plugins: [serviceWorker()],
};
