// Toolest games: what the three games (js/tools/arcade.js) and their live cubes (js/faces.js) share.
// Toolest's own designs: the shapes are plain geometry (squares joined edge to edge, two to six of them);
// the set, the palette, the block's look, the firefly, the reeds and every name here are drawn for Toolest.

// ——— Blok Yağmuru (14.01) ———
// Eleven shapes of 2 to 6 squares, each in a box of at most 3×3 (it turns inside it):
// ikili, üçlü çubuk, üçlü köşe, kare, tepe, bayrak, kova, artı, büyük köşe, tuğla, merdiven
const BASE = [
  [2, [[0, 0], [1, 0]]],
  [3, [[0, 1], [1, 1], [2, 1]]],
  [2, [[0, 0], [0, 1], [1, 1]]],
  [2, [[0, 0], [1, 0], [0, 1], [1, 1]]],
  [3, [[1, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]]],
  [3, [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]],
  [3, [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]],
  [3, [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 2]]],
];
// colours by shape (the first seven are shared with the other games)
export const PAL = ['#FF6B6B', '#3DD6C4', '#FFB547', '#A78BFF', '#B5E655', '#FF7AC6', '#5AB0FF', '#FF8A4C', '#34C77B', '#FFE066', '#D79BFF'];
export const BOX = BASE.map(b => b[0]);
// ROT[shape][turn] = the cells, turned clockwise inside the shape's own box
export const ROT = BASE.map(([n, c]) => { const out = [c]; for (let r = 1; r < 4; r++) out.push(out[r - 1].map(([x, y]) => [n - 1 - y, x])); return out; });
// how many of the four turns look different (the square: one, the bars and the brick: two)
const shapeKey = c => { const x0 = Math.min(...c.map(p => p[0])), y0 = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => (x - x0) + ',' + (y - y0)).sort().join(' '); };
export const TURNS = ROT.map(rs => { const k0 = shapeKey(rs[0]); for (let r = 1; r < 4; r++) if (shapeKey(rs[r]) === k0) return r; return 4; });
// the top row a shape uses (the bar sits in its box's middle row)
export const TOP = ROT.map(rs => Math.min(...rs[0].map(p => p[1])));

export function fits(B, C, R, cells, x, y) {
  for (const [cx, cy] of cells) {
    const X = x + cx, Y = y + cy;
    if (X < 0 || X >= C || Y >= R) return false;
    if (Y >= 0 && B[Y * C + X]) return false;
  }
  return true;
}
export const landY = (B, C, R, cells, x, y) => { while (fits(B, C, R, cells, x, y + 1)) y++; return y; };
// each round of fifteen holds every shape, the small ones (ikili, çubuk, köşe, tepe) twice, shuffled:
// four squares a piece on average, no long droughts, no floods
const ROUND = [0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9, 10];
export function bag(rand = Math.random) {
  let q = [];
  return () => { if (!q.length) { q = ROUND.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } } return q.pop(); };
}
export function fullRows(B, C, R) {
  const out = [];
  for (let y = 0; y < R; y++) { let f = true; for (let x = 0; x < C; x++) if (!B[y * C + x]) { f = false; break; } if (f) out.push(y); }
  return out;
}
export function collapse(B, C, R, rows) {
  const keep = [];
  for (let y = 0; y < R; y++) if (!rows.includes(y)) keep.push(B.slice(y * C, y * C + C));
  B.fill(0); const off = R - keep.length; keep.forEach((row, i) => B.set(row, (i + off) * C));
}
// The cube's autopilot: tries every turn and column and keeps the flattest result
export function bestMove(B, C, R, k) {
  let best = null; const T = new Uint8Array(B.length);
  for (let r = 0; r < TURNS[k]; r++) {
    const cells = ROT[k][r];
    for (let x = -2; x < C; x++) {
      if (!fits(B, C, R, cells, x, 0)) continue;
      const y = landY(B, C, R, cells, x, 0);
      T.set(B); let top = false;
      for (const [cx, cy] of cells) { if (y + cy < 0) top = true; else T[(y + cy) * C + x + cx] = 1; }
      if (top) continue;
      const rows = fullRows(T, C, R); if (rows.length) collapse(T, C, R, rows);
      let agg = 0, holes = 0, bump = 0, prev = -1;
      for (let X = 0; X < C; X++) {
        let hgt = 0, seen = false;
        for (let Y = 0; Y < R; Y++) { if (T[Y * C + X]) { if (!seen) { hgt = R - Y; seen = true; } } else if (seen) holes++; }
        agg += hgt; if (prev >= 0) bump += Math.abs(hgt - prev); prev = hgt;
      }
      const s = -.51 * agg + .76 * rows.length - .36 * holes - .18 * bump;
      if (!best || s > best.s) best = { s, r, x, y };
    }
  }
  return best;
}

const hex = c => { if (c[0] !== '#') return c.match(/[\d.]+/g).slice(0, 3).map(Number); const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
// ——— the theme: every game's background takes its colours from the app theme (html[data-skin], css/app.css) ———
// bg / glow: the theme's base and its lighter glow; light: a light theme, where lines and faint fills turn dark.
// Read once and kept until the theme changes (onTheme callbacks run then).
let themeNow = null; const themeFns = new Set();
export function onTheme(fn) {
  if (!themeFns.size && !onTheme.mo) { onTheme.mo = new MutationObserver(() => { themeNow = null; themeFns.forEach(f => f()); }); onTheme.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] }); }
  themeFns.add(fn); return () => themeFns.delete(fn);
}
export function theme() {
  if (!onTheme.mo) onTheme(() => {});
  if (themeNow) return themeNow;
  const r = document.documentElement, cs = getComputedStyle(r), v = (k, d) => { const x = cs.getPropertyValue(k).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : d; };
  const bg = v('--bg', '#16181e'), glow = v('--bg-glow', '#212732'), card = v('--card', '#1b1d22'), light = r.dataset.theme === 'light';
  return (themeNow = { bg, glow, card, light, key: bg + glow + card, ink: a => light ? `rgba(28,32,48,${Math.min(1, a * 1.8).toFixed(3)})` : `rgba(255,255,255,${a})` });
}
// a play field's CSS background: the theme's own glow at the top fading into its base, the same as every tool's page
// (tint, the game's colour, is no longer mixed in: a game looks like the rest of the app)
export const fieldBg = () => `radial-gradient(120% 90% at 50% 0%,var(--bg-glow),var(--bg) 74%)`;
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
export function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// A block is drawn once per colour and size, then stamped: a soft gem with a lit top edge and a glint
const sprites = new Map();
export function block(color, s) {
  const d = Math.min(2, devicePixelRatio || 1), px = Math.max(3, Math.round(s * d)), key = color + px;
  let c = sprites.get(key); if (c) return c;
  if (sprites.size > 80) sprites.clear();
  c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  const m = Math.max(.5, px * .05), r = px * .24;
  rrect(g, m, m, px - 2 * m, px - 2 * m, r);
  const lg = g.createLinearGradient(0, 0, px * .35, px); lg.addColorStop(0, mix(color, '#ffffff', .42)); lg.addColorStop(.5, color); lg.addColorStop(1, mix(color, '#000000', .32));
  g.fillStyle = lg; g.fill();
  g.save(); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, px * .07); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(px, px * .35); g.lineTo(px, px); g.lineTo(px * .35, px); g.closePath(); g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(px * .32, px * .27, px * .13, px * .07, -.5, 0, 7); g.fill();
  sprites.set(key, c); return c;
}

// ——— Ateşböceği (14.03) ———
// The firefly: a dark head, a glowing tail and two quick wings. r is its body radius.
export function firefly(g, x, y, r, t, tilt = 0, glow = 1) {
  const R = r * 5.5, gr = g.createRadialGradient(x, y, 0, x, y, R);
  gr.addColorStop(0, `rgba(255,240,150,${.5 * glow})`); gr.addColorStop(.28, `rgba(196,255,120,${.2 * glow})`); gr.addColorStop(1, 'rgba(196,255,120,0)');
  g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.save(); g.translate(x, y); g.rotate(tilt);
  const f = Math.sin(t * 38);
  g.fillStyle = 'rgba(225,238,255,.5)';
  g.beginPath(); g.ellipse(-r * .15, -r * .62, r * .82, r * (.3 + .16 * f), -.75 - f * .35, 0, 7); g.fill();
  g.beginPath(); g.ellipse(r * .3, -r * .68, r * .72, r * (.28 + .16 * f), .35 + f * .35, 0, 7); g.fill();
  const tl = g.createRadialGradient(-r * .45, r * .1, 0, -r * .45, r * .1, r * .85);
  tl.addColorStop(0, '#fffbe0'); tl.addColorStop(.45, `rgba(214,255,110,${.75 + .25 * glow})`); tl.addColorStop(1, '#6f8f2a');
  g.fillStyle = tl; g.beginPath(); g.ellipse(-r * .4, r * .08, r * .72, r * .52, .12, 0, 7); g.fill();
  g.fillStyle = '#2f2a22'; g.beginPath(); g.ellipse(r * .42, -r * .04, r * .5, r * .42, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(r * .62, -r * .14, r * .14, 0, 7); g.fill();
  g.strokeStyle = '#2f2a22'; g.lineWidth = Math.max(.6, r * .1); g.lineCap = 'round';
  g.beginPath(); g.moveTo(r * .7, -r * .3); g.quadraticCurveTo(r * 1.1, -r * .9, r * 1.35, -r * .75); g.moveTo(r * .62, -r * .34); g.quadraticCurveTo(r * .9, -r * 1.05, r * 1.15, -r * 1.05); g.stroke();
  g.restore();
}
// One obstacle: hanging ivy from the top down to `top`, a clump of reeds from `bot` down to the ground.
// x, w: its left edge and width; floor: where the ground starts; t: time (the tips sway); k: a fixed seed.
export function reeds(g, x, w, top, bot, floor, t, k) {
  const sw = Math.sin(t * 1.6 + k) * w * .05, lw = Math.max(1, w * .12);
  g.lineCap = 'round';
  // the ivy: a dark mossy curtain, three strands with leaves, a pale bell at each strand's end
  g.fillStyle = '#163526';
  g.beginPath(); g.moveTo(x - w * .05, -4);
  g.lineTo(x - w * .05, top - w * .55); g.quadraticCurveTo(x + w * .2, top - w * .15, x + w * .5, top - w * .45); g.quadraticCurveTo(x + w * .8, top - w * .1, x + w * 1.05, top - w * .6);
  g.lineTo(x + w * 1.05, -4); g.closePath(); g.fill();
  [[.2, 0], [.55, .22], [.85, .1]].forEach(([f, short], i) => {
    const sx = x + w * f, ey = top - w * short, tx = sx + sw * (1 + i * .4);
    g.strokeStyle = '#2b5f43'; g.lineWidth = lw; g.beginPath(); g.moveTo(sx, -2); g.quadraticCurveTo(sx - w * .1, (ey) * .6, tx, ey); g.stroke();
    g.fillStyle = '#3f8a5c';
    for (let yy = ey - w * .5, s = i % 2 ? 1 : -1; yy > 0; yy -= w * .62, s = -s) {
      const lx = sx + (tx - sx) * (yy / ey); g.beginPath(); g.ellipse(lx + s * w * .16, yy, w * .17, w * .08, s * .6, 0, 7); g.fill();
    }
    g.fillStyle = i === 1 ? '#d8c6ff' : '#bfa8ff'; g.beginPath(); g.moveTo(tx - w * .1, ey - w * .02); g.quadraticCurveTo(tx, ey - w * .2, tx + w * .1, ey - w * .02); g.quadraticCurveTo(tx, ey + w * .06, tx - w * .1, ey - w * .02); g.fill();
  });
  // the reeds: a dark clump, four stalks, two of them with a brown head, two long leaves
  g.fillStyle = '#132e21';
  g.beginPath(); g.moveTo(x - w * .05, floor + 2); g.lineTo(x + w * .05, bot + w * .7); g.quadraticCurveTo(x + w * .5, bot + w * .35, x + w * .95, bot + w * .75); g.lineTo(x + w * 1.05, floor + 2); g.closePath(); g.fill();
  [[.18, .3], [.42, 0], [.66, .12], [.88, .42]].forEach(([f, short], i) => {
    const sx = x + w * f, ty = bot + w * short, tx = sx + sw * (i % 2 ? -1 : 1);
    g.strokeStyle = i % 2 ? '#3d7f55' : '#2f6a47'; g.lineWidth = lw; g.beginPath(); g.moveTo(sx, floor + 2); g.quadraticCurveTo(sx + w * .04, (ty + floor) / 2, tx, ty); g.stroke();
    if (i === 1 || i === 2) {
      g.fillStyle = '#6e4a2c'; rrect(g, tx - w * .1, ty + w * .02, w * .2, w * .62, w * .1); g.fill();
      g.fillStyle = 'rgba(255,220,170,.25)'; rrect(g, tx - w * .06, ty + w * .08, w * .05, w * .45, w * .03); g.fill();
    }
  });
  g.strokeStyle = '#3f8a5c'; g.lineWidth = lw * .8;
  g.beginPath(); g.moveTo(x + w * .3, floor); g.quadraticCurveTo(x - w * .1, bot + w * 1.6, x - w * .32 + sw, bot + w * 1.1); g.stroke();
  g.beginPath(); g.moveTo(x + w * .7, floor); g.quadraticCurveTo(x + w * 1.15, bot + w * 1.9, x + w * 1.3 - sw, bot + w * 1.4); g.stroke();
}

// ——— Yılancık (14.02) ———
const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function room(occ, C, R, x, y) {   // how many free cells can be reached from (x, y)
  const seen = new Uint8Array(C * R), q = [y * C + x]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % C, cy = (c / C) | 0; for (const [dx, dy] of D4) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= C || Y >= R) continue; const n = Y * C + X; if (occ[n] || seen[n]) continue; seen[n] = 1; q.push(n); } }
  return q.length;
}
// The autopilot (the cube and the game's menu): the shortest way to the berry, unless it would leave too little room.
// walls: a maze's cells (Uint8Array C*R), if any
export function snakeAuto(body, food, C, R, dir, walls = null) {
  const occ = walls ? walls.slice() : new Uint8Array(C * R); body.forEach(([x, y], i) => { if (i < body.length - 1) occ[y * C + x] = 1; });
  const [hx, hy] = body[0], start = hy * C + hx, goal = food[1] * C + food[0], prev = new Int32Array(C * R).fill(-1), q = [start]; prev[start] = start;
  for (let i = 0; i < q.length && prev[goal] < 0; i++) { const c = q[i], cx = c % C, cy = (c / C) | 0; for (const [dx, dy] of D4) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= C || Y >= R) continue; const n = Y * C + X; if (occ[n] || prev[n] >= 0) continue; prev[n] = c; q.push(n); } }
  if (prev[goal] >= 0) {
    let c = goal; while (prev[c] !== start) c = prev[c];
    const X = c % C, Y = (c / C) | 0;
    if (room(occ, C, R, X, Y) > body.length + 2) return [X - hx, Y - hy];
  }
  let best = null, bs = -1;
  for (const d of D4) { const X = hx + d[0], Y = hy + d[1]; if (X < 0 || Y < 0 || X >= C || Y >= R || occ[Y * C + X]) continue; const s = room(occ, C, R, X, Y); if (s > bs) { bs = s; best = d; } }
  return best || dir;
}
// A berry: round, with a light spot and a leaf
export function berry(g, x, y, r, gold = false) {
  const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  if (gold) { gr.addColorStop(0, '#fff6c8'); gr.addColorStop(.5, '#ffcf3f'); gr.addColorStop(1, '#c88a12'); }
  else { gr.addColorStop(0, '#ffb3c2'); gr.addColorStop(.45, '#ff4d6d'); gr.addColorStop(1, '#a3133a'); }
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = gold ? '#7bc96f' : '#58c46a'; g.beginPath(); g.ellipse(x + r * .38, y - r * .92, r * .42, r * .2, -.6, 0, 7); g.fill();
  g.strokeStyle = '#3d7a3a'; g.lineWidth = Math.max(.8, r * .14); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - r * .75); g.lineTo(x + r * .1, y - r * 1.1); g.stroke();
}
// The snake's colours, head to tail
export const SNAKE = ['#5BE7A9', '#2BB5C9'];

// ——— Işık Topu (14.04) ———
// A glass tile: lit top, a sheen, a bright inner frame when it takes more than one hit, cracks once hit
const glass = new Map();
export function brick(color, w, h, hp = 1, max = 1) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.max(4, Math.round(w * d)), H = Math.max(3, Math.round(h * d)), key = `${color}|${W}|${H}|${hp}|${max}`;
  let c = glass.get(key); if (c) return c;
  if (glass.size > 160) glass.clear();
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = Math.min(H * .3, W * .2);
  rrect(g, .5, .5, W - 1, H - 1, r);
  const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, mix(color, '#ffffff', .38)); lg.addColorStop(.5, color); lg.addColorStop(1, mix(color, '#000000', .38));
  g.fillStyle = lg; g.fill();
  g.save(); g.clip();
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 0, W, H * .4);
  if (max > 1) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(1, H * .1); rrect(g, H * .2, H * .2, W - H * .4, H - H * .4, r * .5); g.stroke(); }
  if (hp < max) {
    g.strokeStyle = 'rgba(25,10,35,.6)'; g.lineWidth = Math.max(1, H * .07); g.beginPath();
    g.moveTo(W * .28, 0); g.lineTo(W * .36, H * .45); g.lineTo(W * .3, H * .72); g.lineTo(W * .4, H); g.moveTo(W * .36, H * .45); g.lineTo(W * .58, H * .38); g.lineTo(W * .7, H * .8); g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = Math.max(1, d * .8); rrect(g, .5, .5, W - 1, H - 1, r); g.stroke();
  glass.set(key, c); return c;
}

// ——— Kat Kat (14.05) ———
// One floor: body, a lit top edge, a darker underside, a glint on the left
export function slab(g, x, y, w, h, hue) {
  g.fillStyle = `hsl(${hue},62%,58%)`; g.fillRect(x, y, w, h);
  g.fillStyle = `hsl(${hue},72%,72%)`; g.fillRect(x, y, w, Math.max(1, h * .22));
  g.fillStyle = `hsl(${hue},55%,44%)`; g.fillRect(x, y + h * .8, w, h * .2);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, Math.max(1, Math.min(w, h * .35)), h);
}
