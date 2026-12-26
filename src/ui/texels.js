// A few texels of a big canvas, copied to a tiny one and read there in one go: reading the big canvas again and again
// makes the browser move it off the graphics card (and warn about it). points = [[x, y], ...] -> RGBA bytes, 4 per point.
export function texels(canvas, points) {
  if (!points.length) return new Uint8ClampedArray(0);
  const c = document.createElement('canvas'); c.width = points.length; c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true });
  points.forEach(([x, y], i) => g.drawImage(canvas, Math.floor(x), Math.floor(y), 1, 1, i, 0, 1, 1));
  return g.getImageData(0, 0, c.width, 1).data;
}
