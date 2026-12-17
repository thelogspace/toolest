// Styled QR codes: shapes, colours and a centre logo over the plain module matrix of lib/qr.js.
// One geometry, in module units (SVG path data), two outputs: an SVG file and a canvas (Path2D reads the same
// path data), so the preview, the PNG and the SVG are always the same picture. Runs on the device only.

// module shapes · corner (finder) frame shapes · corner centre shapes
export const DOTS = [['square', 'Kare'], ['soft', 'Yumuşak'], ['dot', 'Nokta'], ['liquid', 'Akışkan'], ['diamond', 'Elmas'], ['bars', 'Çizgi']];
export const EYES = [['square', 'Kare'], ['soft', 'Yumuşak'], ['round', 'Yuvarlak'], ['leaf', 'Yaprak']];
export const STYLE = { dots: 'square', eye: 'square', pupil: 'square', fg: '#000000', fg2: '#1d4ed8', grad: 'none', eyeC: null, bg: '#ffffff', clear: false, margin: 4 };
export const PRESETS = [
  ['Klasik', {}],
  ['Yumuşak', { dots: 'soft', eye: 'soft', pupil: 'soft', fg: '#1e293b' }],
  ['Nokta', { dots: 'dot', eye: 'round', pupil: 'round', fg: '#111827' }],
  ['Akışkan', { dots: 'liquid', eye: 'soft', pupil: 'round', fg: '#0f172a' }],
  ['Okyanus', { dots: 'dot', eye: 'round', pupil: 'round', fg: '#0369a1', fg2: '#1e3a8a', grad: 'linear' }],
  ['Gün batımı', { dots: 'liquid', eye: 'leaf', pupil: 'leaf', fg: '#ea580c', fg2: '#be185d', grad: 'linear', bg: '#fff7ed' }],
  ['Orman', { dots: 'bars', eye: 'soft', pupil: 'soft', fg: '#166534', eyeC: '#14532d', bg: '#f0fdf4' }],
  ['Mor', { dots: 'soft', eye: 'leaf', pupil: 'round', fg: '#6d28d9', fg2: '#c026d3', grad: 'radial' }],
];

const f = n => +n.toFixed(3);
// a rectangle with its own radius at each corner: [top-left, top-right, bottom-right, bottom-left]
export function rr(x, y, w, h, r) {
  const [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]).map(v => Math.max(0, Math.min(v, w / 2, h / 2)));
  const arc = (k, ex, ey) => k ? `A${f(k)} ${f(k)} 0 0 1 ${f(ex)} ${f(ey)}` : '';
  return `M${f(x + a)} ${f(y)}H${f(x + w - b)}${arc(b, x + w, y + b)}V${f(y + h - c)}${arc(c, x + w - c, y + h)}H${f(x + d)}${arc(d, x, y + h - d)}V${f(y + a)}${arc(a, x + a, y)}Z`;
}
const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;

// One corner eye at (X, Y), 7 modules wide. tip: the corner that faces the code's centre (0 tl, 1 tr, 2 br, 3 bl);
// a leaf keeps that corner sharp. Returns the frame (fill it even-odd: an outer and an inner outline) and the centre.
export function eyePaths(X, Y, eye, pupil, tip = 2) {
  const leaf = (R, k) => [0, 1, 2, 3].map(i => i === tip ? k : R);
  const frame = eye === 'round' ? circ(X + 3.5, Y + 3.5, 3.5) + circ(X + 3.5, Y + 3.5, 2.5)
    : eye === 'soft' ? rr(X, Y, 7, 7, 2.1) + rr(X + 1, Y + 1, 5, 5, 1.2)
    : eye === 'leaf' ? rr(X, Y, 7, 7, leaf(3.2, .4)) + rr(X + 1, Y + 1, 5, 5, leaf(2.2, .2))
    : rr(X, Y, 7, 7, 0) + rr(X + 1, Y + 1, 5, 5, 0);
  const c = pupil === 'round' ? circ(X + 3.5, Y + 3.5, 1.5)
    : pupil === 'soft' ? rr(X + 2, Y + 2, 3, 3, .9)
    : pupil === 'leaf' ? rr(X + 2, Y + 2, 3, 3, leaf(1.4, .15))
    : rr(X + 2, Y + 2, 3, 3, eye === 'round' ? .75 : 0);   // in a round frame a sharp square nearly touches the ring: scanners miss it
  return { frame, pupil: c };
}

// The modules of a matrix as path data. dark(x, y): is that module drawn (outside the eyes and the logo).
export function dotPaths(n, dark, shape, m = 0) {
  let d = '';
  if (shape === 'bars') {            // vertical runs as capsules
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (dark(x, y)) { let e = y; while (e + 1 < n && dark(x, e + 1)) e++; d += rr(x + m + .12, y + m + .04, .76, e - y + .92, .38); y = e; }
    return d;
  }
  if (shape === 'square') {          // horizontal runs as one rectangle each: no seams between neighbours
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dark(x, y)) { let e = x; while (e + 1 < n && dark(e + 1, y)) e++; d += `M${x + m} ${y + m}h${e - x + 1}v1h${x - e - 1}Z`; x = e; }
    return d;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!dark(x, y)) continue;
    const X = x + m, Y = y + m;
    if (shape === 'dot') d += circ(X + .5, Y + .5, .44);
    else if (shape === 'soft') d += rr(X + .06, Y + .06, .88, .88, .3);
    else if (shape === 'diamond') d += `M${X + .5} ${Y - .02}L${X + 1.02} ${Y + .5}L${X + .5} ${Y + 1.02}L${X - .02} ${Y + .5}Z`;
    else {                           // liquid: a corner rounds where both of its sides are open
      const u = dark(x, y - 1), r = dark(x + 1, y), b = dark(x, y + 1), l = dark(x - 1, y);
      d += rr(X, Y, 1, 1, [!u && !l ? .5 : 0, !u && !r ? .5 : 0, !b && !r ? .5 : 0, !b && !l ? .5 : 0]);
    }
  }
  return d;
}

// Everything a styled code is made of. o: STYLE fields; logo: { size: 0….3 } or null (a hole is left for it).
export function qrGeometry(qr, o, logo = null) {
  const n = qr.size, M = qr.modules, m = o.margin ?? 4, N = n + 2 * m;
  const inEye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let hole = null;
  if (logo && logo.size > 0) { let s = Math.round(n * logo.size); if ((n - s) % 2) s++; hole = { a: (n - s) / 2, s }; }
  const inHole = (x, y) => hole && x >= hole.a && x < hole.a + hole.s && y >= hole.a && y < hole.a + hole.s;
  const dark = (x, y) => x >= 0 && y >= 0 && x < n && y < n && M[y][x] && !inEye(x, y) && !inHole(x, y);
  const eyes = [[0, 0, 2], [n - 7, 0, 3], [0, n - 7, 1]].map(([x, y, tip]) => eyePaths(x + m, y + m, o.eye, o.pupil, tip));
  return { n, N, m, hole: hole && { x: hole.a + m, y: hole.a + m, s: hole.s }, dots: dotPaths(n, dark, o.dots, m), frames: eyes.map(e => e.frame).join(''), pupils: eyes.map(e => e.pupil).join('') };
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONT = '-apple-system, "Segoe UI", Roboto, system-ui, sans-serif';
// where the logo sits inside its hole: a plate in the background colour, the picture or text inside it
const logoBox = G => { const { x, y, s } = G.hole; return { px: x + .35, py: y + .35, ps: s - .7, ix: x + s * .16, iy: y + s * .16, is: s * .68 }; };

export function qrSvg(qr, o, logo = null) {
  const G = qrGeometry(qr, o, logo), N = G.N, grad = o.grad !== 'none' && o.fg2;
  const defs = grad ? (o.grad === 'radial'
    ? `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${N / 2}" cy="${N / 2}" r="${f(N * .62)}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${o.fg2}"/></radialGradient>`
    : `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${N}" y2="${N}"><stop offset="0" stop-color="${o.fg}"/><stop offset="1" stop-color="${o.fg2}"/></linearGradient>`) : '';
  const paint = grad ? 'url(#g)' : o.fg, eyeP = o.eyeC || paint;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${N * 16}" height="${N * 16}">${defs ? `<defs>${defs}</defs>` : ''}`;
  if (!o.clear) s += `<rect width="${N}" height="${N}" fill="${o.bg}"/>`;
  s += `<path d="${G.dots}" fill="${paint}"${o.dots === 'square' ? ' shape-rendering="crispEdges"' : ''}/>`;
  s += `<path d="${G.frames}" fill="${eyeP}" fill-rule="evenodd"/><path d="${G.pupils}" fill="${eyeP}"/>`;
  if (G.hole && logo) {
    const L = logoBox(G);
    if (!o.clear) s += `<path d="${rr(L.px, L.py, L.ps, L.ps, L.ps * .22)}" fill="${o.bg}"/>`;
    if (logo.img) s += `<image href="${logo.img}" x="${f(L.ix)}" y="${f(L.iy)}" width="${f(L.is)}" height="${f(L.is)}" preserveAspectRatio="xMidYMid meet"/>`;
    else if (logo.text) s += `<text x="${f(L.ix + L.is / 2)}" y="${f(L.iy + L.is / 2)}" font-family='${FONT}' font-weight="800" font-size="${f(textSize(logo.text, L.is))}" fill="${o.eyeC || o.fg}" text-anchor="middle" dominant-baseline="central">${esc(logo.text)}</text>`;
  }
  return s + '</svg>';
}
// a size that fits the text into the logo box (measured once on a scratch canvas)
let mg = null;
function textSize(t, box) {
  mg ||= document.createElement('canvas').getContext('2d'); mg.font = `800 100px ${FONT}`;
  const w = mg.measureText(t).width / 100 || 1;
  return Math.min(box * .78, box * .96 / w);
}

// Draw onto a canvas about px pixels wide (a whole number of pixels per module, so square modules stay crisp).
// img: a loaded HTMLImageElement for a picture logo.
export function qrCanvas(canvas, qr, o, logo = null, px = 600, img = null) {
  const G = qrGeometry(qr, o, logo), N = G.N, k = Math.max(1, Math.round(px / N));
  canvas.width = canvas.height = N * k;
  const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, N, N);
  if (!o.clear) { g.fillStyle = o.bg; g.fillRect(0, 0, N, N); }
  let paint = o.fg;
  if (o.grad !== 'none' && o.fg2) { paint = o.grad === 'radial' ? g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N * .62) : g.createLinearGradient(0, 0, N, N); paint.addColorStop(0, o.fg); paint.addColorStop(1, o.fg2); }
  g.fillStyle = paint; g.fill(new Path2D(G.dots));
  g.fillStyle = o.eyeC || paint; g.fill(new Path2D(G.frames), 'evenodd'); g.fill(new Path2D(G.pupils));
  if (G.hole && logo) {
    const L = logoBox(G);
    if (!o.clear) { g.fillStyle = o.bg; g.fill(new Path2D(rr(L.px, L.py, L.ps, L.ps, L.ps * .22))); }
    if (img && img.naturalWidth) { const r = Math.min(L.is / img.naturalWidth, L.is / img.naturalHeight), w = img.naturalWidth * r, h = img.naturalHeight * r; g.drawImage(img, L.ix + (L.is - w) / 2, L.iy + (L.is - h) / 2, w, h); }
    else if (logo.text) { g.fillStyle = o.eyeC || o.fg; g.font = `800 ${textSize(logo.text, L.is)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(logo.text, L.ix + L.is / 2, L.iy + L.is / 2); }
  }
  return canvas;
}
