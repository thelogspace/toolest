// Document scanning, Toolest's own: find the sheet in a photo, straighten it (a perspective warp), clean it up.

// The four corners of the sheet [TL, TR, BR, BL] in the picture's pixels, or null. Works on a small copy:
// the sheet is the largest bright region (paper is lighter than the table under it) that is not the whole frame.
export function findSheet(src) { // src: ImageBitmap | canvas
  const S = 360, k = Math.min(1, S / Math.max(src.width, src.height)), w = Math.max(8, Math.round(src.width * k)), h = Math.max(8, Math.round(src.height * k));
  const c = new OffscreenCanvasOr(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.filter = 'blur(1.5px)'; g.drawImage(src, 0, 0, w, h); g.filter = 'none';
  const px = g.getImageData(0, 0, w, h).data, L = new Uint8Array(w * h), hist = new Uint32Array(256);
  for (let i = 0; i < w * h; i++) { const v = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) >> 8; L[i] = v; hist[v]++; }
  // Otsu: the split between "sheet" and "background"
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
  // the largest bright region (4-neighbours), flood-filled
  const lab = new Int32Array(w * h).fill(-1), stack = new Int32Array(w * h); let bestN = 0, bestId = -1, id = 0;
  for (let s0 = 0; s0 < w * h; s0++) {
    if (L[s0] <= th || lab[s0] >= 0) continue;
    let sp = 0, n = 0; stack[sp++] = s0; lab[s0] = id;
    while (sp) { const p = stack[--sp]; n++; const x = p % w, y = (p / w) | 0;
      if (x > 0 && lab[p - 1] < 0 && L[p - 1] > th) { lab[p - 1] = id; stack[sp++] = p - 1; }
      if (x < w - 1 && lab[p + 1] < 0 && L[p + 1] > th) { lab[p + 1] = id; stack[sp++] = p + 1; }
      if (y > 0 && lab[p - w] < 0 && L[p - w] > th) { lab[p - w] = id; stack[sp++] = p - w; }
      if (y < h - 1 && lab[p + w] < 0 && L[p + w] > th) { lab[p + w] = id; stack[sp++] = p + w; } }
    if (n > bestN) { bestN = n; bestId = id; } id++;
  }
  if (bestN < w * h * .12 || bestN > w * h * .97) return null;
  // its corners: the points furthest out along the four diagonals
  const ext = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(() => ({ v: -Infinity, x: 0, y: 0 }));
  const dirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let p = 0; p < w * h; p++) { if (lab[p] !== bestId) continue; const x = p % w, y = (p / w) | 0;
    for (let i = 0; i < 4; i++) { const v = dirs[i][0] * x + dirs[i][1] * y; if (v > ext[i].v) { ext[i].v = v; ext[i].x = x; ext[i].y = y; } } }
  const q = ext.map(e => [(e.x + .5) / k, (e.y + .5) / k]);
  // a sliver or a triangle is no sheet
  if (quadArea(q) < src.width * src.height * .1) return null;
  return q;
}
function OffscreenCanvasOr(w, h) { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export const quadArea = q => Math.abs(q.reduce((a, p, i) => { const n = q[(i + 1) % 4]; return a + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;
export const defaultQuad = (w, h, m = .06) => [[w * m, h * m], [w * (1 - m), h * m], [w * (1 - m), h * (1 - m)], [w * m, h * (1 - m)]];

// the homography taking the unit square (0,0)(1,0)(1,1)(0,1) to the quad
function squareToQuad(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  let g = 0, hh = 0; if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) { const d = dx1 * dy2 - dx2 * dy1; g = (sx * dy2 - dx2 * sy) / d; hh = (dx1 * sy - sx * dy1) / d; }
  return [x1 - x0 + g * x1, x3 - x0 + hh * x3, x0, y1 - y0 + g * y1, y3 - y0 + hh * y3, y0, g, hh];
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// The sheet, straightened: a canvas of its own shape (the longer of each pair of edges), at most `max` px a side.
export function warp(src, q, max = 2400) {
  let W = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), H = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  const s = Math.min(1, max / Math.max(W, H)); W = Math.max(1, Math.round(W * s)); H = Math.max(1, Math.round(H * s));
  const sc = document.createElement('canvas'); sc.width = src.width; sc.height = src.height;
  const sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(src, 0, 0);
  const sw = src.width, sh = src.height, sp = sg.getImageData(0, 0, sw, sh).data;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const og = out.getContext('2d'), od = og.createImageData(W, H), o = od.data;
  const [a, b, c, d, e, f, g, hh] = squareToQuad(q);
  for (let y = 0; y < H; y++) { const v = (y + .5) / H;
    for (let x = 0; x < W; x++) { const u = (x + .5) / W, den = g * u + hh * v + 1, X = (a * u + b * v + c) / den - .5, Y = (d * u + e * v + f) / den - .5;
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(X))), y0 = Math.max(0, Math.min(sh - 1, Math.floor(Y))), x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1), fx = Math.max(0, Math.min(1, X - x0)), fy = Math.max(0, Math.min(1, Y - y0));
      const i00 = (y0 * sw + x0) * 4, i10 = (y0 * sw + x1) * 4, i01 = (y1 * sw + x0) * 4, i11 = (y1 * sw + x1) * 4, oi = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) o[oi + ch] = (sp[i00 + ch] * (1 - fx) + sp[i10 + ch] * fx) * (1 - fy) + (sp[i01 + ch] * (1 - fx) + sp[i11 + ch] * fx) * fy;
      o[oi + 3] = 255; } }
  og.putImageData(od, 0, 0);
  return out;
}

// Looks: 'color' as taken; 'doc' evens the light (shadows, a yellow lamp) and makes the paper white;
// 'gray' the same in grey; 'bw' black ink on white paper.
export function look(src, kind) {
  const W = src.width, H = src.height, out = document.createElement('canvas'); out.width = W; out.height = H;
  const og = out.getContext('2d', { willReadFrequently: true }); og.drawImage(src, 0, 0);
  if (kind === 'color') return out;
  const img = og.getImageData(0, 0, W, H), p = img.data;
  // the paper's own light, everywhere: the picture shrunk, its ink taken out by a max filter, blurred and grown back
  const bw = Math.max(8, Math.round(W / 24)), bh = Math.max(8, Math.round(H / 24)), bc = document.createElement('canvas'); bc.width = bw; bc.height = bh;
  const bg = bc.getContext('2d', { willReadFrequently: true }); bg.imageSmoothingQuality = 'high'; bg.drawImage(src, 0, 0, bw, bh);
  const sm = bg.getImageData(0, 0, bw, bh), sp = sm.data, mx = new Uint8ClampedArray(sp.length);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let ch = 0; ch < 3; ch++) { let m = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const xx = Math.max(0, Math.min(bw - 1, x + i)), yy = Math.max(0, Math.min(bh - 1, y + j)); m = Math.max(m, sp[(yy * bw + xx) * 4 + ch]); } mx[(y * bw + x) * 4 + ch] = m; }
  for (let i = 3; i < mx.length; i += 4) mx[i] = 255;
  bg.putImageData(new ImageData(mx, bw, bh), 0, 0);
  const full = document.createElement('canvas'); full.width = W; full.height = H; const fg = full.getContext('2d', { willReadFrequently: true });
  fg.filter = `blur(${Math.max(2, Math.round(Math.min(W, H) / 60))}px)`; fg.imageSmoothingQuality = 'high'; fg.drawImage(bc, 0, 0, W, H); fg.filter = 'none';
  const L = fg.getImageData(0, 0, W, H).data;
  for (let i = 0; i < p.length; i += 4) {
    let r = Math.min(255, p[i] / Math.max(24, L[i]) * 255), g = Math.min(255, p[i + 1] / Math.max(24, L[i + 1]) * 255), b = Math.min(255, p[i + 2] / Math.max(24, L[i + 2]) * 255);
    // stretch: the paper at white, the ink at black
    r = (r - 70) * 1.4; g = (g - 70) * 1.4; b = (b - 70) * 1.4;
    if (kind === 'doc') { p[i] = r; p[i + 1] = g; p[i + 2] = b; continue; }
    const y = r * .299 + g * .587 + b * .114;
    if (kind === 'gray') p[i] = p[i + 1] = p[i + 2] = y;
    else p[i] = p[i + 1] = p[i + 2] = y < 150 ? 0 : 255;
  }
  og.putImageData(img, 0, 0);
  return out;
}

// a canvas → JPEG bytes
export const jpegBytes = (cv, q = .86) => new Promise((res, rej) => cv.toBlob(b => b ? b.arrayBuffer().then(a => res(new Uint8Array(a)), rej) : rej(new Error('JPEG yapılamadı')), 'image/jpeg', q));
