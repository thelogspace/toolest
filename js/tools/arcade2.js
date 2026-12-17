// 14 Oyun, second set: Işık Topu (a ball bounced off a paddle breaks glass tiles), Kat Kat (one tap stops a sliding
// floor on the tower; what hangs over is cut off) and Eşini Bul (turn two cards at a time to find the pairs).
// They share the frame of the first set (./arcade.js); the home-screen cubes play by themselves (js/faces.js).
import { h, css, segmented, clamp } from '../ui.js';
import { TOOLS } from '../registry.js';
import { TOOL_ICONS } from '../toolicons.js';
import { PAL, rrect, mix, brick, skyAt, slab, theme, fieldBg } from '../lib/arcade.js';
import { shell, playBtn, ghostBtn, rows, keyboard, n0, mmss } from './arcade.js';

css('arcade2', `
.mm-field{display:grid;place-items:center}
.mm-grid{display:grid;perspective:1000px}
.mm-card{all:unset;position:relative;display:block;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:mm-deal .45s cubic-bezier(.2,.9,.3,1.15) backwards}
.mm-card:focus-visible{outline:3px solid #fff;outline-offset:3px;border-radius:var(--r)}
.mm-in{position:absolute;inset:0;transition:transform .36s cubic-bezier(.3,.7,.3,1);transform-style:preserve-3d}
.mm-card.up .mm-in{transform:rotateY(180deg)}
.mm-back,.mm-face{position:absolute;inset:0;border-radius:var(--r);-webkit-backface-visibility:hidden;backface-visibility:hidden;display:grid;place-items:center}
.mm-back{background:repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 5px,transparent 5px 11px),linear-gradient(150deg,#7564ff,#3b2ca8);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.24),0 3px 10px rgba(0,0,0,.35)}
.mm-back svg{width:40%;height:40%;fill:none;stroke:rgba(255,255,255,.55);stroke-width:1.5;stroke-linejoin:round}
.mm-face{transform:rotateY(180deg);color:var(--c);background:linear-gradient(160deg,#272c52,#141731);box-shadow:inset 0 0 0 2px var(--c),0 3px 10px rgba(0,0,0,.35)}
.mm-face svg{width:58%;height:58%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mm-card.ok{cursor:default}
.mm-card.ok .mm-face{background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--c) 38%,#141731),#141731 78%);animation:mm-ok .5s ease-out}
.mm-card.no .mm-face{animation:mm-no .42s}
.mm-grid.win .mm-card{animation:mm-win .6s ease-in-out backwards;animation-delay:var(--d)}
@keyframes mm-deal{from{transform:translateY(28px) scale(.6);opacity:0}}
@keyframes mm-ok{45%{transform:rotateY(180deg) scale(1.13)}}
@keyframes mm-no{20%,60%{transform:rotateY(180deg) translateX(-6%)}40%,80%{transform:rotateY(180deg) translateX(6%)}}
@keyframes mm-win{40%{transform:translateY(-14%) scale(1.06)}}
.ga-ov .mm-stars{font-size:clamp(34px,6vh,52px);letter-spacing:.08em;color:#ffd45a;line-height:1}
.ga-ov .mm-stars i{font-style:normal;color:rgba(255,255,255,.2)}
`);

// a little random generator that repeats itself for a given seed (the same level always looks the same)
const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ————————————————————————————— 14.04 Işık Topu —————————————————————————————
// The field is 100 units wide; its height follows the screen (110–150). The paddle sits near the bottom.
const COLS = 10, TW = 9, TH = 4.2, TG = .8, TOP = 12, PH = 2.6, BR = 1.35;
const POWER = { wide: ['#5AB0FF', 'Geniş raket'], multi: ['#FF7AC6', 'Üç top'], slow: ['#3DD6C4', 'Yavaş top'], life: ['#FF6B6B', '+1 can'] };
const PATTERNS = [
  () => true,                                                             // a full wall
  (r, m, R) => m >= Math.floor((R - 1 - r) * 5 / R),                     // a pyramid
  (r, c) => (r + c) % 2 === 0,                                            // a chessboard
  (r, c) => r % 2 === 0 || c % 3 === 1,                                   // ladders
  (r, m, R) => Math.abs(r - (R - 1) / 2) / (R / 2) + (4 - m) / 5 < 1.05,  // a diamond
  null,                                                                   // a random, mirrored wall
];
function makeLevel(n) {
  const R = Math.min(8, 3 + Math.ceil(n / 1.5)), kind = (n - 1) % PATTERNS.length, rnd = seeded(n * 977 + 13), x0 = (100 - (COLS * TW + (COLS - 1) * TG)) / 2, out = [];
  const holes = Array.from({ length: R }, () => Array.from({ length: COLS / 2 }, () => rnd() < .72));
  const tough = Math.min(R - 2, Math.floor((n - 1) / 2));   // from level 3 the top rows take two hits
  for (let r = 0; r < R; r++) for (let c = 0; c < COLS; c++) {
    const m = c < COLS / 2 ? c : COLS - 1 - c, p = PATTERNS[kind];
    if (!(p ? p(r, kind === 2 || kind === 3 ? c : m, R) : holes[r][m])) continue;
    const hp = r < tough || (n >= 5 && rnd() < .15) ? 2 : 1;
    out.push({ x: x0 + c * (TW + TG), y: TOP + r * (TH + TG), w: TW, h: TH, hp, max: hp, c: PAL[r % PAL.length], hit: 0 });
  }
  if (!out.length) return makeLevel(1);
  return out;
}

function breaker(ctx) {
  const sh = shell(ctx, [['score', 'Puan'], ['best', 'Rekor'], ['lvl', 'Bölüm'], ['lives', 'Can']], fieldBg('#3550b0'));
  const { cv, S, tone } = sh;
  let best = S.get('best', 0), state = 'ready', t = 0, ms = 0, HH = 130, u = 1, ox = 0, oy = 0, bg = null;
  let lvl = 1, score = 0, lives = 3, broken = 0, combo = 0, hits = 0, bricks = [], balls = [], caps = [], parts = [], pops = [], rings = [];
  let px = 50, pw = 18, wideT = 0, slowT = 0, stuck = true, clearT = 0, shake = 0, keyDir = 0, drag = null;
  const PY = () => HH - 10;
  const speed = () => (Math.min(88, 56 + lvl * 3) + Math.min(16, hits * .35)) * (slowT > 0 ? .66 : 1);

  function layout() {
    const W = cv.w, H = cv.h; HH = clamp(100 * H / W, 110, 185); u = Math.min(W / 100, H / HH); ox = (W - 100 * u) / 2; oy = (H - HH * u) / 2;
    const d = cv.dpr, c = document.createElement('canvas'); c.width = Math.round(W * d); c.height = Math.round(H * d); const g = c.getContext('2d'); g.scale(d, d);
    const T = theme();
    rrect(g, ox, oy, 100 * u, HH * u, 3 * u); g.fillStyle = T.ink(.035); g.fill();
    g.save(); g.clip(); g.fillStyle = T.light ? 'rgba(40,60,120,.1)' : 'rgba(160,190,255,.07)';
    for (let y = 4; y < HH; y += 6) for (let x = 3 + (y / 6 % 2) * 3; x < 100; x += 6) { g.beginPath(); g.arc(ox + x * u, oy + y * u, Math.max(.6, u * .22), 0, 7); g.fill(); }
    g.restore();
    const side = (x0, x1) => { const gr = g.createLinearGradient(ox + x0 * u, 0, ox + x1 * u, 0); gr.addColorStop(0, T.light ? 'rgba(40,90,200,.2)' : 'rgba(120,170,255,.22)'); gr.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = gr; g.fillRect(Math.min(ox + x0 * u, ox + x1 * u), oy, Math.abs(x1 - x0) * u, HH * u); };
    side(0, 2.5); side(100, 97.5);
    bg = c; px = clamp(px, pw / 2, 100 - pw / 2); if (stuck) park(); draw();
  }
  cv.onResize = layout; sh.onTheme(() => { if (bg) layout(); });
  const park = () => { balls = [{ x: px, y: PY() - BR - .2, dx: 0, dy: -1, tr: [] }]; };
  function build() { bricks = makeLevel(lvl); caps = []; stuck = true; hits = 0; combo = 0; wideT = slowT = 0; park(); }
  function launch() {
    if (state !== 'play' || !stuck) return;
    const a = clamp((drag ? drag.vx * .02 : keyDir * .3) + (Math.random() - .5) * .5, -.6, .6);
    for (const b of balls) { b.dx = Math.sin(a); b.dy = -Math.cos(a); }
    stuck = false; tone(700, .06, .1); tone(1050, .07, .08, .04); ctx.fb.tick();
  }
  function start() { score = 0; lives = 3; lvl = 1; broken = 0; ms = 0; parts = []; pops = []; rings = []; px = 50; pw = 18; build(); state = 'play'; sh.hide(); sh.pauseB.disabled = false; tone(523, .08, .1); tone(784, .1, .1, .07); ctx.fb.tick(true); }
  function lose() {
    lives--; wideT = slowT = 0; caps = []; tone(260, .14, .16, 0, 'triangle'); tone(180, .24, .16, .12, 'triangle'); ctx.fb.haptic([20, 50, 20]); shake = .25;
    if (lives <= 0) {
      state = 'over'; const rec = score > best; if (rec) { best = score; S.set('best', best); }
      S.set('games', S.get('games', 0) + 1); S.set('bricks', S.get('bricks', 0) + broken);
      ctx.later(() => { if (state === 'over') over(rec); }, 700); return;
    }
    stuck = true; combo = 0; park(); pops.push({ text: lives === 1 ? 'Son top!' : `${lives} can kaldı`, x: 50, y: HH * .6, t: 0, big: true });
  }
  const pause = () => { if (state !== 'play' && state !== 'clear') return; state = 'pause'; drag = null; keyDir = 0; sh.show('', h('h2', 'Duraklatıldı'), rows([['Puan', n0(score)], ['Bölüm', String(lvl)], ['Can', String(lives)]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = bricks.length ? 'play' : 'clear'; sh.hide(); ctx.fb.tick(); };
  function ready() {
    state = 'ready'; lvl = 1; build();
    sh.show('', h('h2', 'Işık Topu'), h('p', 'Raketi sürükle, topu düşürme. Cam karoların hepsini kır; düşen kapsülleri yakala.'), playBtn('Başla', start),
      h('p.ga-help', 'Sürükle: raket · Dokun: topu at · Klavye: ← → ve Boşluk'), best ? h('p.ga-help', `Rekor ${n0(best)}`) : null);
  }
  function over(rec) {
    sh.show('', h('h2', 'Işık söndü'), h('div.ga-big', n0(score)), rec && score ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${n0(best)}`),
      rows([['Bölüm', String(lvl)], ['Kırılan karo', n0(broken)], ['Süre', mmss(ms)]]), playBtn('Yeniden oyna', start), ghostBtn('Kapat', ready));
  }
  sh.pauseB.onclick = () => { if (state === 'play' || state === 'clear') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);

  function breakTile(b, i) {
    combo++; broken++; const pts = 10 + 5 * Math.min(combo - 1, 12); score += pts;
    bricks.splice(i, 1); shake = Math.max(shake, .06);
    for (let j = 0; j < 9; j++) parts.push({ x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: (Math.random() - .5) * 40, vy: (Math.random() - .3) * 30, a: Math.random() * 6, va: (Math.random() - .5) * 14, c: b.c, t: 0, max: .55 + Math.random() * .3 });
    if (combo >= 3 && combo % 2 === 1) pops.push({ text: `Kombo ×${combo}`, x: b.x + b.w / 2, y: b.y, t: 0 });
    tone(520 * Math.pow(1.06, Math.min(combo, 16)), .06, .11, 0, 'triangle');
    if (Math.random() < .12 && caps.length < 3) {
      const r = Math.random(), k = lives < 5 && r < .1 ? 'life' : r < .45 ? 'wide' : r < .78 ? 'multi' : 'slow';
      caps.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, k });
    }
    if (!bricks.length) {
      state = 'clear'; clearT = 0; const bonus = 250 * lvl + lives * 50; score += bonus;
      pops.push({ text: `Bölüm ${lvl} tamam! +${n0(bonus)}`, x: 50, y: HH * .45, t: 0, big: true });
      [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, .12, .12, .1 + k * .07)); ctx.fb.haptic([10, 40, 10]);
    }
  }
  function power(k) {
    const [c, name] = POWER[k]; pops.push({ text: name, x: px, y: PY() - 6, t: 0, c });
    rings.push({ x: px, y: PY(), c, t: 0 }); [880, 1175].forEach((f, i) => tone(f, .08, .1, i * .06)); ctx.fb.haptic(8);
    if (k === 'wide') wideT = 14;
    else if (k === 'slow') slowT = 10;
    else if (k === 'life') lives = Math.min(5, lives + 1);
    else if (k === 'multi') {
      const add = [];
      for (const b of balls) for (const a of [-.42, .42]) { if (balls.length + add.length >= 9) break; const ca = Math.cos(a), sa = Math.sin(a), dx = b.dx * ca - b.dy * sa, dy = b.dx * sa + b.dy * ca; add.push({ x: b.x, y: b.y, dx, dy: dy > -.2 && dy < .2 ? -.3 : dy, tr: [] }); }
      for (const b of add) { const l = Math.hypot(b.dx, b.dy); b.dx /= l; b.dy /= l; } balls.push(...add);
    }
  }
  // one small step of one ball: walls, paddle, then at most one tile
  function stepBall(b, d) {
    b.x += b.dx * d; b.y += b.dy * d;
    if (b.x < BR) { b.x = BR; b.dx = Math.abs(b.dx); tone(300, .02, .04); }
    else if (b.x > 100 - BR) { b.x = 100 - BR; b.dx = -Math.abs(b.dx); tone(300, .02, .04); }
    if (b.y < BR) { b.y = BR; b.dy = Math.abs(b.dy); tone(300, .02, .04); }
    const py = PY();
    if (b.dy > 0 && b.y + BR >= py && b.y - BR <= py + PH && Math.abs(b.x - px) <= pw / 2 + BR) {
      const off = clamp((b.x - px) / (pw / 2), -1, 1), a = Math.abs(off) < .1 ? (off < 0 || (off === 0 && b.dx < 0) ? -.1 : .1) : off * 1.05;   // never straight up: no endless loops
      b.dx = Math.sin(a); b.dy = -Math.cos(a); b.y = py - BR;
      combo = 0; hits++; tone(392 + Math.abs(off) * 60, .05, .1, 0, 'square'); ctx.fb.haptic(4);
    }
    for (let i = 0; i < bricks.length; i++) {
      const k = bricks[i], cx = clamp(b.x, k.x, k.x + k.w), cy = clamp(b.y, k.y, k.y + k.h), nx = b.x - cx, ny = b.y - cy;
      if (nx * nx + ny * ny >= BR * BR) continue;
      if (cx === b.x) b.dy = b.y < k.y + k.h / 2 ? -Math.abs(b.dy) : Math.abs(b.dy);
      else if (cy === b.y) b.dx = b.x < k.x + k.w / 2 ? -Math.abs(b.dx) : Math.abs(b.dx);
      else { const l = Math.hypot(nx, ny) || 1, ux = nx / l, uy = ny / l, dot = b.dx * ux + b.dy * uy; if (dot < 0) { b.dx -= 2 * dot * ux; b.dy -= 2 * dot * uy; } }
      if (Math.abs(b.dy) < .25) { b.dy = b.dy < 0 ? -.25 : .25; const l = Math.hypot(b.dx, b.dy); b.dx /= l; b.dy /= l; }
      if (--k.hp <= 0) breakTile(k, i); else { k.hit = .15; score += 5; tone(1300, .04, .07, 0, 'triangle'); }
      break;
    }
  }
  function update(dt) {
    ms += dt * 1000; wideT = Math.max(0, wideT - dt); slowT = Math.max(0, slowT - dt);
    pw += ((wideT > 0 ? 27 : 18) - pw) * Math.min(1, dt * 10);
    if (keyDir) px += keyDir * 115 * dt;
    px = clamp(px, pw / 2, 100 - pw / 2);
    if (stuck) { park(); return; }
    const sp = speed() * dt, n = Math.max(1, Math.ceil(sp / .7));
    for (let s = 0; s < n && state === 'play'; s++) for (const b of balls) stepBall(b, sp / n);
    for (const b of balls) { b.tr.push(b.x, b.y); if (b.tr.length > 16) b.tr.splice(0, 2); }
    balls = balls.filter(b => b.y - BR < HH + 2);
    if (!balls.length && state === 'play') lose();
    for (const c of caps) c.y += 24 * dt;
    caps = caps.filter(c => {
      if (c.y > PY() - 1.6 && c.y < PY() + PH + 1.6 && Math.abs(c.x - px) < pw / 2 + 3.5) { power(c.k); return false; }
      return c.y < HH + 4;
    });
  }

  function capsule(g, c, x, y) {
    const [col] = POWER[c.k], w = 7.5 * u, hh = 3.4 * u; rrect(g, x - w / 2, y - hh / 2, w, hh, hh / 2);
    const gr = g.createLinearGradient(0, y - hh / 2, 0, y + hh / 2); gr.addColorStop(0, mix(col, '#ffffff', .45)); gr.addColorStop(1, mix(col, '#000000', .2)); g.fillStyle = gr; g.fill();
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = Math.max(1, u * .45); g.lineCap = 'round'; g.lineJoin = 'round'; const q = u;
    g.beginPath();
    if (c.k === 'wide') { g.moveTo(x - 2.4 * q, y); g.lineTo(x + 2.4 * q, y); g.moveTo(x - 1.4 * q, y - .9 * q); g.lineTo(x - 2.4 * q, y); g.lineTo(x - 1.4 * q, y + .9 * q); g.moveTo(x + 1.4 * q, y - .9 * q); g.lineTo(x + 2.4 * q, y); g.lineTo(x + 1.4 * q, y + .9 * q); g.stroke(); }
    else if (c.k === 'multi') { for (const dx of [-1.6, 0, 1.6]) { g.moveTo(x + dx * q + .7 * q, y); g.arc(x + dx * q, y, .7 * q, 0, 7); } g.fill(); }
    else if (c.k === 'slow') { g.arc(x, y, 1.15 * q, 0, 7); g.moveTo(x, y - .6 * q); g.lineTo(x, y); g.lineTo(x + .5 * q, y + .3 * q); g.stroke(); }
    else { g.moveTo(x, y + 1.1 * q); g.bezierCurveTo(x - 2.2 * q, y - .2 * q, x - 1 * q, y - 1.7 * q, x, y - .6 * q); g.bezierCurveTo(x + 1 * q, y - 1.7 * q, x + 2.2 * q, y - .2 * q, x, y + 1.1 * q); g.fill(); }
  }
  function draw() {
    if (!bg) return;
    const g = cv.g, X = x => ox + x * u, Y = y => oy + y * u; g.clearRect(0, 0, cv.w, cv.h);
    g.save(); if (shake > 0) g.translate((Math.random() - .5) * shake * u * 6, (Math.random() - .5) * shake * u * 6);
    g.drawImage(bg, 0, 0, cv.w, cv.h);
    for (const k of bricks) {
      const x = X(k.x), y = Y(k.y), w = k.w * u, hh = k.h * u; g.drawImage(brick(k.c, w, hh, k.hp, k.max), x, y, w, hh);
      if (k.hit > 0) { g.fillStyle = `rgba(255,255,255,${k.hit * 4})`; rrect(g, x, y, w, hh, Math.min(hh * .3, w * .2)); g.fill(); }
    }
    for (const p of parts) { const a = Math.max(0, 1 - p.t / p.max); g.globalAlpha = a; g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-u * .7, -u * .45, u * 1.4, u * .9); g.restore(); }
    g.globalAlpha = 1;
    for (const c of caps) capsule(g, c, X(c.x), Y(c.y));
    for (const r of rings) { const k = r.t / .5; g.globalAlpha = Math.max(0, 1 - k); g.strokeStyle = r.c; g.lineWidth = Math.max(1, u * .5); g.beginPath(); g.ellipse(X(r.x), Y(r.y), u * (pw / 2 + k * 10), u * (2 + k * 5), 0, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
    // the paddle: a lit bar with a soft glow under it; it turns blue while it is wide
    const py = PY(), x0 = X(px - pw / 2), w = pw * u, y0 = Y(py), hh = PH * u, col = wideT > 0 ? '#7cc0ff' : '#9ef0ff';
    const glow = g.createRadialGradient(X(px), y0 + hh / 2, 0, X(px), y0 + hh / 2, w * .7); glow.addColorStop(0, 'rgba(140,230,255,.22)'); glow.addColorStop(1, 'rgba(140,230,255,0)'); g.fillStyle = glow; g.fillRect(x0 - w * .2, y0 - w * .5, w * 1.4, w);
    rrect(g, x0, y0, w, hh, hh / 2); const pg = g.createLinearGradient(0, y0, 0, y0 + hh); pg.addColorStop(0, '#ffffff'); pg.addColorStop(.5, col); pg.addColorStop(1, mix(col, '#000000', .35)); g.fillStyle = pg; g.fill(); if (theme().light) { g.strokeStyle = mix(col, '#000000', .45); g.lineWidth = 1; g.stroke(); }
    if (wideT > 0 && wideT < 3 && Math.sin(t * 20) > 0) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.stroke(); }
    // balls with their trails
    for (const b of balls) {
      for (let i = 0; i < b.tr.length; i += 2) { const k = i / b.tr.length; g.fillStyle = `rgba(150,235,255,${k * .35})`; g.beginPath(); g.arc(X(b.tr[i]), Y(b.tr[i + 1]), BR * u * (.4 + k * .6), 0, 7); g.fill(); }
      const bx = X(b.x), by = Y(b.y), r = BR * u, bgr = g.createRadialGradient(bx, by, 0, bx, by, r * 3); bgr.addColorStop(0, slowT > 0 ? 'rgba(120,255,220,.5)' : 'rgba(150,230,255,.5)'); bgr.addColorStop(1, 'rgba(150,230,255,0)');
      g.fillStyle = bgr; g.beginPath(); g.arc(bx, by, r * 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill(); if (theme().light) { g.strokeStyle = '#2a7fa8'; g.lineWidth = Math.max(1, r * .3); g.stroke(); }
    }
    if (state === 'play' && stuck && Math.sin(t * 5) > -.3) { g.font = `700 ${Math.max(12, u * 3.4)}px ${sh.font}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillStyle = theme().ink(.7); g.fillText('Dokun: topu at', X(px), Y(py) - u * 4); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of pops) { const a = p.t < .12 ? p.t / .12 : Math.max(0, 1 - (p.t - .8) / .5), z = Math.max(12, u * (p.big ? 5.2 : 3.6)); g.globalAlpha = a; g.font = `800 ${z}px ${sh.font}`; g.lineWidth = z * .2; g.strokeStyle = 'rgba(8,10,30,.8)';
      const y = Y(p.y) - p.t * u * 6; g.strokeText(p.text, clamp(X(p.x), ox + z * 3, ox + 100 * u - z * 3), y); g.fillStyle = p.c || (p.big ? '#ffe27a' : '#fff'); g.fillText(p.text, clamp(X(p.x), ox + z * 3, ox + 100 * u - z * 3), y); }
    g.globalAlpha = 1; g.restore();
  }
  ctx.loop(dt => {
    if (!cv.w || !bg) return;
    t += dt;
    if (state === 'play') update(dt);
    else if (state === 'clear') { clearT += dt; update(dt); if (clearT > 1.4) { lvl++; build(); state = 'play'; tone(659, .08, .1); } }
    for (const k of bricks) k.hit = Math.max(0, k.hit - dt);
    for (const p of parts) { p.t += dt; p.vy += 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; } parts = parts.filter(p => p.t < p.max);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 1.3); rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < .5); shake = Math.max(0, shake - dt);
    sh.set('score', n0(score)); sh.set('best', n0(Math.max(best, score))); sh.set('lvl', String(lvl)); sh.set('lives', String(Math.max(0, lives)));
    draw();
    return state === 'play' || state === 'clear' || parts.length > 0 || pops.length > 0;
  }, { fps: 0 });

  // touch: drag anywhere moves the paddle by as much as the finger moves; a mouse leads it directly; a tap launches
  const fieldX = e => { const r = cv.c.getBoundingClientRect(); return (e.clientX - r.left - ox) / u; };
  cv.c.addEventListener('pointerdown', e => {
    e.preventDefault(); if (state !== 'play' && state !== 'clear') return;
    try { cv.c.setPointerCapture(e.pointerId); } catch {}
    drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, t0: e.timeStamp, vx: 0, lt: e.timeStamp };
    if (e.pointerType === 'mouse') px = clamp(fieldX(e), pw / 2, 100 - pw / 2);
  });
  cv.c.addEventListener('pointermove', e => {
    if (state !== 'play' && state !== 'clear') return;
    if (e.pointerType === 'mouse') { px = clamp(fieldX(e), pw / 2, 100 - pw / 2); if (stuck) park(); return; }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = (e.clientX - drag.x) / u * 1.15; px = clamp(px + dx, pw / 2, 100 - pw / 2); if (stuck) park();
    const dt = Math.max(1, e.timeStamp - drag.lt); drag.vx = drag.vx * .5 + (e.clientX - drag.x) / dt * 50 * .5; drag.x = e.clientX; drag.lt = e.timeStamp;
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (e.type === 'pointerup' && stuck && (Math.abs(e.clientX - d.x0) < 12 || e.pointerType === 'mouse')) launch();
  };
  cv.c.addEventListener('pointerup', up); cv.c.addEventListener('pointercancel', up);
  keyboard(ctx, {
    ArrowLeft: [() => { keyDir = -1; }, false, () => { if (keyDir < 0) keyDir = 0; }], ArrowRight: [() => { keyDir = 1; }, false, () => { if (keyDir > 0) keyDir = 0; }],
    KeyA: [() => { keyDir = -1; }, false, () => { if (keyDir < 0) keyDir = 0; }], KeyD: [() => { keyDir = 1; }, false, () => { if (keyDir > 0) keyDir = 0; }],
    Space: [() => { if (state === 'play') launch(); else if (state === 'ready' || state === 'over') start(); }], ArrowUp: [launch],
    KeyP: [() => state === 'pause' ? resume() : pause()], Enter: [() => { if (state === 'ready' || state === 'over') start(); else if (state === 'pause') resume(); }],
  });
  ctx.share = () => ({ value: `${n0(score)} puan`, sub: 'Işık Topu', rows: [['Rekor', n0(best)], ['Bölüm', String(lvl)], ['Kırılan karo', n0(broken)]], image: cv.c });
  requestAnimationFrame(() => { if (!bg && cv.w) layout(); ready(); });
}

// ————————————————————————————— 14.05 Kat Kat —————————————————————————————
// The field is 100 units wide; a floor is 6 tall. A drop within about 4% of the floor below is exact and snaps in.
const SH = 6, W0 = 56;
function stacker(ctx) {
  const sh = shell(ctx, [['score', 'Puan'], ['best', 'Rekor'], ['floors', 'Kat']], 'var(--bg)');
  const { cv, S, tone } = sh;
  let best = S.get('best', 0), state = 'ready', t = 0, ms = 0, u = 1, cam = 0, zoom = 1, lift = 0, overT = 0;
  let tower = [], mv = null, debris = [], rings = [], pops = [], score = 0, perfN = 0, perfects = 0, streakMax = 0, hue0 = 0;
  const stars = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random() * 7, Math.random() * .9 + .4]);
  const clouds = Array.from({ length: 9 }, (_, i) => ({ y: 26 + i * 26 + Math.random() * 14, x: Math.random() * 140 - 20, s: .7 + Math.random() * .7, v: 1 + Math.random() * 2.5 }));
  const floors = () => tower.length - 1;
  const hueOf = i => (hue0 + i * 9) % 360;
  const speedOf = () => 36 + Math.min(54, floors() * 1.5);
  function newSlab() {
    const top = tower[tower.length - 1], fromLeft = tower.length % 2 === 1, lo = -14, hi = 114 - top.w;
    mv = { x: fromLeft ? lo : hi, w: top.w, dir: fromLeft ? 1 : -1, lo, hi };
  }
  function reset() { hue0 = Math.floor(Math.random() * 360); tower = [{ x: 50 - W0 / 2, w: W0 }]; debris = []; rings = []; pops = []; score = 0; perfN = 0; perfects = 0; streakMax = 0; cam = 0; zoom = 1; lift = 0; newSlab(); }
  function drop() {
    if (state !== 'play' || !mv) return;
    const top = tower[tower.length - 1], d = mv.x - top.x, y = tower.length * SH;
    if (Math.abs(d) <= Math.max(1.5, top.w * .04)) {   // exact: it snaps in; three in a row and the floors start to grow
      perfN++; perfects++; streakMax = Math.max(streakMax, perfN);
      let w = top.w, x = top.x; if (perfN >= 3 && w < W0 + 14) { const gr = Math.min(4, W0 + 14 - w); w += gr; x = clamp(x - gr / 2, -10, 110 - w); }
      tower.push({ x, w }); score += 2; rings.push({ x, w, y, t: 0 });
      const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319]; tone(scale[Math.min(perfN - 1, 7)], .12, .14); if (perfN >= 3) tone(scale[Math.min(perfN - 1, 7)] * 1.5, .12, .08, .06);
      pops.push({ text: perfN >= 3 ? `Tam isabet ×${perfN}` : 'Tam isabet!', y: y + SH * 2, t: 0, big: perfN >= 3 }); ctx.fb.haptic(perfN >= 3 ? [8, 30, 8] : 8);
    } else {
      const L = Math.max(mv.x, top.x), R = Math.min(mv.x + mv.w, top.x + top.w);
      if (R - L <= .3) { debris.push({ x: mv.x, w: mv.w, y, h: hueOf(tower.length), vx: mv.dir * 10, vy: 0, a: 0, va: mv.dir * 1.6 }); mv = null; return die(); }
      const cut = d > 0 ? { x: R, w: mv.x + mv.w - R } : { x: mv.x, w: L - mv.x };
      debris.push({ ...cut, y, h: hueOf(tower.length), vx: Math.sign(d) * (8 + Math.random() * 6), vy: 4, a: 0, va: Math.sign(d) * (1.5 + Math.random() * 2) });
      tower.push({ x: L, w: R - L }); score += 1; perfN = 0;
      tone(300 + Math.min(floors(), 40) * 6, .07, .14, 0, 'triangle'); ctx.fb.haptic(5);
    }
    newSlab();
  }
  function die() {
    state = 'dying'; overT = 0; tone(220, .2, .16, 0, 'triangle'); tone(147, .35, .16, .15, 'triangle'); ctx.fb.haptic([24, 50, 24]);
    const rec = score > best; if (rec) { best = score; S.set('best', best); }
    S.set('games', S.get('games', 0) + 1); S.set('floors', Math.max(S.get('floors', 0), floors()));
    ctx.later(() => { if (state === 'dying') { state = 'over'; over(rec); } }, 1300);
  }
  function start() { reset(); state = 'play'; ms = 0; sh.hide(); sh.pauseB.disabled = false; tone(523, .07, .1); tone(784, .09, .1, .06); ctx.fb.tick(true); }
  const pause = () => { if (state !== 'play') return; state = 'pause'; sh.show('', h('h2', 'Duraklatıldı'), rows([['Puan', n0(score)], ['Kat', String(floors())]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = 'play'; sh.hide(); ctx.fb.tick(); };
  function ready() {
    state = 'ready'; reset();
    sh.show('lite', h('h2', 'Kat Kat'), h('p', 'Kayan katı tam üstüne bırak. Taşan kısım kesilir; tam isabetler katı korur, üst üste üçü büyütür.'), playBtn('Başla', start), best ? h('p.ga-help', `Rekor ${n0(best)}`) : null);
  }
  function over(rec) {
    sh.show('lite', h('h2', `${floors()} kat`), h('div.ga-big', n0(score)), rec && score ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${n0(best)}`),
      rows([['Tam isabet', String(perfects)], ['En uzun seri', String(streakMax)]]), playBtn('Yeniden kur', start), ghostBtn('Kapat', ready));
  }
  sh.pauseB.onclick = () => { if (state === 'play') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);
  sh.ov.addEventListener('pointerdown', e => { if (state === 'ready' && !e.target.closest('button')) { e.preventDefault(); start(); } });

  let skyKey = '', skyGr = null;
  function draw() {
    const g = cv.g, W = cv.w, H = cv.h; u = Math.min(W / 100, H / 120);
    const k = u * zoom, gy = H - 13 * u + (H * .34 - (H - 13 * u)) * lift, SX = x => W / 2 + (x - 50) * k, SY = y => gy - (y - cam) * k;
    // the sky by height: day, sunset, night, then space with stars
    const alt = cam, [top, bot] = skyAt(alt), key = top + bot + H;
    if (key !== skyKey) { skyKey = key; skyGr = g.createLinearGradient(0, 0, 0, H); skyGr.addColorStop(0, top); skyGr.addColorStop(1, bot); }
    g.fillStyle = skyGr; g.fillRect(0, 0, W, H);
    const night = clamp((alt - 230) / 130, 0, 1);
    if (night > 0) for (const [sx, sy, ph, r] of stars) { const y = ((sy * H + cam * k * .15) % H + H) % H; g.fillStyle = `rgba(240,240,255,${night * (.4 + .4 * Math.sin(t * 2 + ph))})`; g.fillRect(sx * W, y, r, r); }
    const day = 1 - clamp((alt - 150) / 120, 0, 1);
    if (day > 0) for (const c of clouds) {
      const x = ((c.x + t * c.v) % 150 + 150) % 150 - 25, y = SY(c.y * 1) + (cam * k) * .4, s = 9 * k * c.s; if (y < -s * 2 || y > H + s) continue;
      g.fillStyle = `rgba(255,255,255,${.75 * day})`; g.beginPath(); g.ellipse(SX(x), y, s * 1.6, s * .55, 0, 0, 7); g.ellipse(SX(x) - s * .7, y + s * .1, s * .8, s * .45, 0, 0, 7); g.ellipse(SX(x) + s * .5, y - s * .3, s * .9, s * .6, 0, 0, 7); g.fill();
    }
    // the ground and its plinth
    const g0 = SY(0); if (g0 < H) { const gg = g.createLinearGradient(0, g0, 0, H); gg.addColorStop(0, '#5fbf62'); gg.addColorStop(.15, '#3f9a4c'); gg.addColorStop(1, '#2a6b3a'); g.fillStyle = gg; g.fillRect(0, g0, W, H - g0 + 2);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(W / 2, g0 + 1.5 * k, W0 * .62 * k, 2.2 * k, 0, 0, 7); g.fill(); }
    // the tower (only the floors on screen)
    const sk = SH * k, i0 = Math.max(0, Math.floor((cam - 4) / SH) - 1);
    for (let i = i0; i < tower.length; i++) { const f = tower[i], y = SY((i + 1) * SH); if (y > H) continue; if (y + sk < 0) break; slab(g, SX(f.x), y, f.w * k, sk + .5, hueOf(i)); }
    for (const r of rings) { const a = 1 - r.t / .45, e = r.t * 14 * k; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = Math.max(1.5, k * .7); g.strokeRect(SX(r.x) - e, SY(r.y + SH) - e, r.w * k + e * 2, sk + e * 2); }
    if (mv && (state === 'play' || state === 'ready')) {
      const top = tower[tower.length - 1], y = SY((tower.length + 1) * SH);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(SX(top.x), y); g.lineTo(SX(top.x), y + sk); g.moveTo(SX(top.x + top.w), y); g.lineTo(SX(top.x + top.w), y + sk); g.stroke(); g.setLineDash([]);
      slab(g, SX(mv.x), y, mv.w * k, sk, hueOf(tower.length));
    }
    for (const d of debris) { g.save(); g.translate(SX(d.x + d.w / 2), SY(d.y + SH / 2)); g.rotate(d.a); slab(g, -d.w * k / 2, -sk / 2, d.w * k, sk, d.h); g.restore(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of pops) { const a = p.t < .1 ? p.t / .1 : Math.max(0, 1 - (p.t - .6) / .4), z = Math.max(14, u * (p.big ? 6 : 4.6)); g.globalAlpha = a; g.font = `800 ${z}px ${sh.font}`; g.lineWidth = z * .2; g.strokeStyle = 'rgba(10,12,30,.55)';
      const y = SY(p.y) - p.t * u * 8; g.strokeText(p.text, W / 2, y); g.fillStyle = p.big ? '#ffe27a' : '#fff'; g.fillText(p.text, W / 2, y); }
    g.globalAlpha = 1;
    if (state === 'play' || state === 'dying') { const z = Math.max(30, u * 13); g.font = `800 ${z}px ${sh.font}`; g.textBaseline = 'top'; g.lineWidth = z * .1; g.strokeStyle = 'rgba(10,12,30,.35)'; g.strokeText(String(score), W / 2, u * 5); g.fillStyle = theme().light && cam < 300 ? '#1c2030' : '#fff'; g.fillText(String(score), W / 2, u * 5); }
  }
  ctx.loop(dt => {
    if (!cv.w) return;
    t += dt; u = Math.min(cv.w / 100, cv.h / 120);
    if (state === 'play') ms += dt * 1000;
    if (mv && (state === 'play' || state === 'ready')) { mv.x += mv.dir * (state === 'ready' ? 34 : speedOf()) * dt; if (mv.x > mv.hi) { mv.x = mv.hi; mv.dir = -1; } else if (mv.x < mv.lo) { mv.x = mv.lo; mv.dir = 1; } }
    // the camera keeps the top of the tower a little above the middle; at the end it steps back to show it all
    const H = cv.h, topY = (tower.length + 1) * SH, end = state === 'dying' || state === 'over';
    if (end) {
      overT += dt; const zl = Math.min(1, (H * .28) / Math.max(1, (topY + 8) * u)), lf = 1;
      zoom += (zl - zoom) * Math.min(1, dt * 3); lift += (lf - lift) * Math.min(1, dt * 3); cam += (0 - cam) * Math.min(1, dt * 3);
    } else {
      const want = Math.max(0, topY - (H - 13 * u - H * .42) / u); cam += (want - cam) * Math.min(1, dt * 5); zoom += (1 - zoom) * Math.min(1, dt * 5); lift += (0 - lift) * Math.min(1, dt * 5);
    }
    for (const d of debris) { d.vy -= 150 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt; } debris = debris.filter(d => d.y > cam - 120);
    rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < .45); pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 1);
    sh.set('score', n0(score)); sh.set('best', n0(Math.max(best, score))); sh.set('floors', String(floors()));
    draw();
    return state !== 'pause' && !(state === 'over' && overT > 3);
  }, { fps: 0 });
  cv.c.addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'ready') start(); else drop(); });
  keyboard(ctx, { Space: [() => { if (state === 'play') drop(); else if (state === 'ready' || state === 'over') start(); }], ArrowDown: [drop],
    KeyP: [() => state === 'play' ? pause() : resume()], Enter: [() => { if (state === 'ready' || state === 'over') start(); else if (state === 'pause') resume(); }] });
  ctx.share = () => ({ value: `${floors()} kat`, sub: 'Kat Kat', rows: [['Puan', n0(score)], ['Rekor', n0(best)], ['Tam isabet', String(perfects)]], image: cv.c });
  requestAnimationFrame(() => ready());
}

// ————————————————————————————— 14.06 Eşini Bul —————————————————————————————
const SIZES = { s: [3, 4], m: [4, 4], l: [4, 5] };
const CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9z"/><path d="M4.4 7.5L12 11.8l7.6-4.3M12 11.8v9"/></svg>';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// n different Toolest glyphs, from as many categories as possible (so the colours differ too)
export function pickIcons(n) {
  const by = {};
  for (const t of TOOLS) if (TOOL_ICONS[t.id] && t.sys.code !== '14') (by[t.sys.code] ||= []).push(t);
  const groups = shuffle(Object.values(by).map(shuffle)), out = [];
  for (let i = 0; out.length < n && i < 99; i++) { const g = groups[i % groups.length]; if (g.length) out.push(g.pop()); }
  return out.map(t => ({ id: t.id, svg: TOOL_ICONS[t.id], c: t.sys.color }));
}

function memory(ctx) {
  const grid = h('div.mm-grid'), field = h('div.cv-wrap.mm-field', grid);
  const sh = shell(ctx, [['moves', 'Hamle'], ['time', 'Süre'], ['pairs', 'Çift']], fieldBg('#4a3fb0'), field);
  const { S, tone } = sh;
  let size = S.get('size', 'm'), state = 'ready', cards = [], open = [], moves = 0, found = 0, ms = 0, started = false, streak = 0, closeTm = 0;
  const pairs = () => SIZES[size][0] * SIZES[size][1] / 2;
  const bestOf = () => S.get('best_' + size, 0);
  function fit() {
    const W = field.clientWidth - 20, H = field.clientHeight - 20; if (W <= 0 || H <= 0) return;
    const [a, b] = SIZES[size], c = W > H * 1.15 ? Math.max(a, b) : Math.min(a, b), r = a * b / c, gap = clamp(Math.min(W, H) * .02, 5, 12);
    let cw = (W - gap * (c - 1)) / c, ch = (H - gap * (r - 1)) / r;
    ch = Math.min(ch, cw * 1.32); cw = Math.min(cw, ch); cw = Math.floor(cw); ch = Math.floor(ch);
    Object.assign(grid.style, { gridTemplateColumns: `repeat(${c},${cw}px)`, gridTemplateRows: `repeat(${r},${ch}px)`, gap: `${gap}px` });
    grid.style.setProperty('--r', `${Math.round(cw * .14)}px`);
  }
  const ro = new ResizeObserver(fit); ro.observe(field); ctx.cleanup(() => ro.disconnect());
  function deal() {
    clearTimeout(closeTm); grid.classList.remove('win'); open = []; found = 0; moves = 0; ms = 0; started = false; streak = 0;
    const icons = pickIcons(pairs()), list = shuffle(icons.flatMap(ic => [ic, ic]));
    cards = list.map((ic, i) => {
      const el = h('button.mm-card', { type: 'button', 'aria-label': 'Kapalı kart', style: { animationDelay: `${i * 22}ms`, '--d': `${i * 40}ms` } },
        h('div.mm-in', h('div.mm-back', { html: CUBE }), h('div.mm-face', { html: `<svg viewBox="0 0 24 24" aria-hidden="true">${ic.svg}</svg>`, style: { '--c': ic.c } })));
      const card = { el, k: ic.id, up: false, ok: false };
      el.addEventListener('click', () => flip(card));
      return card;
    });
    grid.replaceChildren(...cards.map(c => c.el)); fit(); stats();
  }
  const stats = () => { sh.set('moves', String(moves)); sh.set('time', mmss(ms)); sh.set('pairs', `${found}/${pairs()}`); };
  const show = (c, up) => { c.up = up; c.el.classList.toggle('up', up); c.el.classList.remove('no'); c.el.setAttribute('aria-label', up ? 'Açık kart' : 'Kapalı kart'); };
  const closeOpen = () => { clearTimeout(closeTm); for (const c of open) show(c, false); open = []; };
  function flip(c) {
    if (state !== 'play' || c.ok || c.up) return;
    if (open.length === 2) closeOpen();   // a wrong pair still showing turns back at once
    started = true; show(c, true); open.push(c); tone(open.length === 1 ? 520 : 600, .04, .08, 0, 'triangle'); ctx.fb.tick();
    if (open.length < 2) return;
    moves++; const [a, b] = open;
    if (a.k === b.k) {
      a.ok = b.ok = true; a.el.classList.add('ok'); b.el.classList.add('ok'); open = []; found++; streak++;
      [784, 988, 1175].slice(0, Math.min(3, 1 + streak)).forEach((f, i) => tone(f, .09, .11, .05 + i * .06)); ctx.fb.haptic(streak > 1 ? [8, 30, 8] : 8);
      if (found === pairs()) finish();
    } else {
      streak = 0; a.el.classList.add('no'); b.el.classList.add('no'); tone(200, .08, .08, .05, 'triangle');
      closeTm = ctx.later(closeOpen, 850);
    }
    stats();
  }
  function finish() {
    state = 'done'; const n = pairs(), stars = moves <= n * 1.5 ? 3 : moves <= n * 2.2 ? 2 : 1, old = bestOf(), rec = !old || moves < old;
    if (rec) S.set('best_' + size, moves);
    const bt = S.get('bestT_' + size, 0); if (!bt || ms < bt) S.set('bestT_' + size, Math.round(ms));
    S.set('games', S.get('games', 0) + 1); S.set('best', Math.max(S.get('best', 0), stars));
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .12, .12, .25 + i * .08)); ctx.fb.haptic([10, 40, 10, 40, 10]);
    grid.classList.add('win'); stats();
    ctx.later(() => { if (state !== 'done') return;
      sh.show('', h('h2', 'Hepsini buldun!'), h('div.mm-stars', { 'aria-label': `${stars} yıldız` }, '★'.repeat(stars), h('i', '★'.repeat(3 - stars))), rec ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${old} hamle`),
        rows([['Hamle', String(moves)], ['Süre', mmss(ms)], ['En kısa süre', mmss(S.get('bestT_' + size, ms))]]), playBtn('Yeniden oyna', start), ghostBtn('Boyut seç', ready)); }, 900);
  }
  function start() { deal(); state = 'play'; sh.hide(); sh.pauseB.disabled = false; ctx.fb.tick(true); tone(523, .07, .1); tone(784, .09, .1, .06); }
  const pause = () => { if (state !== 'play') return; state = 'pause'; sh.show('', h('h2', 'Duraklatıldı'), rows([['Hamle', String(moves)], ['Çift', `${found}/${pairs()}`], ['Süre', mmss(ms)]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = 'play'; sh.hide(); ctx.fb.tick(); };
  function ready() {
    state = 'ready'; deal();
    const bl = h('p.ga-help'), showBest = () => { const b = bestOf(); bl.textContent = b ? `Rekor ${b} hamle` : ''; };
    const seg = segmented([['s', 'Kolay'], ['m', 'Orta'], ['l', 'Zor']], size, v => { size = v; S.set('size', v); showBest(); deal(); });
    showBest();
    sh.show('', h('h2', 'Eşini Bul'), h('p', 'Kartları ikişer çevir, aynı simgeleri eşleştir. Ne kadar az hamle, o kadar çok yıldız.'), seg.el, playBtn('Başla', start), bl);
  }
  sh.pauseB.onclick = () => { if (state === 'play') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);
  ctx.loop(dt => { if (state === 'play' && started) { ms += dt * 1000; sh.set('time', mmss(ms)); } return state === 'play'; }, { fps: 10 });
  keyboard(ctx, { KeyP: [() => state === 'play' ? pause() : resume()] });
  // Enter starts or resumes, but on a focused card it stays the card's own key
  ctx.listen(window, 'keydown', e => { if (e.code !== 'Enter' || e.target.closest?.('.mm-card, button, input, .sheet')) return; if (state === 'ready' || state === 'done') { e.preventDefault(); start(); } else if (state === 'pause') { e.preventDefault(); resume(); } });
  ctx.share = () => ({ value: `${moves} hamle`, sub: 'Eşini Bul', rows: [['Çift', `${found}/${pairs()}`], ['Süre', mmss(ms)], ['Rekor', bestOf() ? `${bestOf()} hamle` : '–']] });
  ready();
}

export default {
  '14.04': { mount: breaker, noDock: true },
  '14.05': { mount: stacker, noDock: true },
  '14.06': { mount: memory, noDock: true },
};
