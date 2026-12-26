// Lite and the phone tier cap pictures at 1024 / 512 px. three.js holds data textures (lookup tables, animation, the shore map) to
// the same cap: it cannot shrink them, uploads them whole and warns about each. They go up here instead, right before the first
// frame that could use them, without the cap
import { isLite } from './quality.js';
const waiting = [];
export const bigData = (t) => { if (isLite()) waiting.push(t); return t; };
export function uploadBigData(renderer) { // main.js, right after it sets the cap (max: the GPU's own limit)
  const c = renderer.capabilities, draw = renderer.render, max = renderer.getContext().getParameter(0x0D33);
  renderer.render = function (...a) {
    if (waiting.length) {
      const cap = c.maxTextureSize; c.maxTextureSize = max;
      try { for (const t of waiting.splice(0)) if (t.version > 0) renderer.initTexture(t); else waiting.push(t); } finally { c.maxTextureSize = cap; }
    }
    return draw.apply(this, a);
  };
}
