// 14 Oyun: three small games of Toolest's own. Blok Yağmuru (falling blocks: fill rows to clear them),
// Yılancık (a snake that grows with every berry) and Ateşböceği (tap to fly a firefly through the reeds).
// Each keeps its best score in its own store ('best'); the home-screen cubes play themselves (js/faces.js).
// Touch, on-screen keys and a keyboard all work; the game pauses itself when the page is hidden.
import { h, card, css, canvasBox, segmented, setText, fmt, clamp } from '../ui.js';
import { reduced } from '../motion.js';
import { PAL, BOX, ROT, TOP, fits, landY, bag, fullRows, collapse, block, rrect, mix, firefly, reeds, berry, SNAKE, snakeAuto, theme, onTheme, fieldBg } from '../lib/arcade.js';

css('arcade', `
.ga-card{display:flex;flex-direction:column;gap:8px;padding:10px}
.ga-hud{display:flex;align-items:stretch;gap:6px;flex:none}
.ga-st{flex:1 1 0;min-width:0;padding:5px 10px 6px;border-radius:14px;background:var(--fill2)}
.ga-st small{display:block;font-size:11px;font-weight:600;color:var(--dim);white-space:nowrap}
.ga-st b{display:block;font:700 19px/1.2 var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ga-ib{all:unset;flex:none;width:44px;border-radius:14px;background:var(--fill2);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ga-ib svg,.ga-dock svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.ga-ib:active{transform:scale(.92)}
.ga-ib.off{opacity:.55}
.ga-card .cv-wrap{position:relative;flex:1 1 auto;min-height:240px;aspect-ratio:auto!important;border-radius:18px;overflow:hidden;touch-action:none}
.ga-card canvas.cv{touch-action:none}
.ga-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;overflow:auto;text-align:center;color:#fff;
  background:rgba(6,8,20,.58);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);animation:ga-in .25s ease-out}
.ga-ov.lite{background:linear-gradient(transparent 30%,rgba(4,6,18,.55));-webkit-backdrop-filter:none;backdrop-filter:none;justify-content:flex-end;padding-bottom:28px}
.ga-ov[hidden]{display:none}
@keyframes ga-in{from{opacity:0}}
.ga-ov h2{margin:0;font-size:clamp(26px,4.6vh,40px);letter-spacing:-.03em;line-height:1.05}
.ga-ov .ga-big{font:800 clamp(44px,8.5vh,76px)/1 var(--mono);letter-spacing:-.03em}
.ga-ov p{margin:0;color:rgba(255,255,255,.8);font-size:15px;max-width:34ch;line-height:1.35}
.ga-ov .ga-help{font-size:13px;color:rgba(255,255,255,.62)}
.ga-ov .ga-rec{padding:4px 12px;border-radius:99px;background:#ffd45a;color:#3a2700;font-weight:800;font-size:13px;letter-spacing:.04em}
.ga-ov .ga-rows{display:grid;grid-template-columns:auto auto;gap:3px 22px;font-size:14px;color:rgba(255,255,255,.78)}
.ga-ov .ga-rows b{font-family:var(--mono);color:#fff;text-align:right}
.ga-ov .btn{min-width:min(220px,70vw)}
.ga-ov .btn.ghost{color:#fff;background:rgba(255,255,255,.1)}
.ga-ov .seg{min-width:min(280px,76vw);--ink:#fff;--fill2:rgba(255,255,255,.1);--line:rgba(255,255,255,.12);--thumb:rgba(255,255,255,.22);--card-rim:rgba(255,255,255,.25);--soft-sh:rgba(0,0,0,.3)}
.ga-dock{display:grid;gap:8px;max-width:760px;margin:0 auto}
.ga-dock .btn{padding:0;display:flex;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none}
.ga-dock .btn svg{width:26px;height:26px;stroke-width:2.3}
@media (max-height:600px){.ga-hud .ga-st{padding:3px 9px 4px}.ga-st b{font-size:16px}.ga-ov{gap:6px}.ga-ov .ga-opt{display:none}}
/* a phone on its side: the keys leave the bottom strip and sit at the thumbs, over the field's lower corners */
.ga-side{display:none}
@media (orientation:landscape) and (max-height:560px){
  .tool-dock:has(> .ga-dock){display:none}
  .tv-scroll:has(> .tool-dock > .ga-dock){padding-bottom:calc(var(--safe-b) + 10px)}
  .ga-card .cv-wrap{min-height:170px}
  .ga-side{display:flex;position:absolute;bottom:10px;gap:8px;z-index:1}
  .ga-side.l{left:10px}.ga-side.r{right:10px}
  .ga-side.cross{display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px);gap:2px}
  .ga-side.cross>:nth-child(1){grid-area:2/1}.ga-side.cross>:nth-child(2){grid-area:1/2}.ga-side.cross>:nth-child(3){grid-area:3/2}.ga-side.cross>:nth-child(4){grid-area:2/3}
  .ga-side .btn{width:52px;height:52px;min-height:0;padding:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;touch-action:none;-webkit-user-select:none;user-select:none}
  .ga-side.cross .btn{width:46px;height:46px}
  .ga-side svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
}
`);

export const I = {
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  snd: '<path d="M4 9.8v4.4h3.4L12 18V6L7.4 9.8z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  mute: '<path d="M4 9.8v4.4h3.4L12 18V6L7.4 9.8z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  up: '<path d="M5.5 15L12 8.5l6.5 6.5"/>', down: '<path d="M5.5 9L12 15.5 18.5 9"/>',
  rot: '<path d="M18.5 12.5a6.5 6.5 0 1 1-2-4.7"/><path d="M17.4 3.8v4.3h-4.3"/>',
  turnL: '<path d="M17 19v-6.5A4.5 4.5 0 0 0 12.5 8H6"/><path d="M9.5 4.5L6 8l3.5 3.5"/>', turnR: '<path d="M7 19v-6.5A4.5 4.5 0 0 1 11.5 8H18"/><path d="M14.5 4.5L18 8l-3.5 3.5"/>',
  soft: '<path d="M6 7l6 6 6-6M6 12.5l6 6 6-6"/>',
};
export const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const SIDE_Q = '(orientation: landscape) and (max-height: 560px)';
export const sideKeys = () => matchMedia(SIDE_Q).matches;
export const n0 = v => fmt(v, 0);
export const mmss = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The frame every game shares: a row of scores, the play field, an overlay for start / pause / end, sound on or off.
// field: a ready-made element to play in (a game drawn in HTML); without it, a canvas. bg: the field's CSS background,
// fieldBg() for the theme's own colours (the same as every tool's page).
export function shell(ctx, stats, bg, field = null) {
  ctx.fit = true;
  const S = ctx.store, cv = field ? null : canvasBox(ctx, 1, '', 2), wrap = field || cv.wrap, st = {}, hud = h('div.ga-hud');
  if (cv) cv.c.style.touchAction = 'none'; wrap.style.background = bg;
  for (const [k, lab] of stats) { const b = h('b', '0'); st[k] = b; hud.append(h('div.ga-st', h('small', lab), b)); }
  let sound = S.get('snd', true);
  const sndB = h('button.ga-ib', { type: 'button', html: ico(sound ? 'snd' : 'mute'), 'aria-label': 'Ses', 'aria-pressed': String(sound) });
  const pauseB = h('button.ga-ib', { type: 'button', html: ico('pause'), 'aria-label': 'Duraklat' });
  sndB.classList.toggle('off', !sound);
  hud.append(sndB, pauseB);
  const ov = h('div.ga-ov'); wrap.append(ov);
  const main = card(hud, wrap); main.classList.add('ga-card', 'grow'); ctx.el.append(main);
  sndB.onclick = () => { sound = !sound; S.set('snd', sound); sndB.innerHTML = ico(sound ? 'snd' : 'mute'); sndB.classList.toggle('off', !sound); sndB.setAttribute('aria-pressed', String(sound)); ctx.fb.tick(); if (sound) tone(660, .06, .12); };
  const tone = (f, d = .08, gain = .18, when = 0, type = 'sine') => { if (sound && !ctx.fb.micActive) ctx.fb.beep(f, d, gain, when, type); };
  return {
    cv, wrap, S, ov, pauseB, tone, font: getComputedStyle(document.body).fontFamily,
    set: (k, v) => setText(st[k], v),
    show(cls, ...kids) { ov.className = 'ga-ov' + (cls ? ' ' + cls : ''); ov.replaceChildren(...kids.filter(Boolean)); ov.hidden = false; const b = ov.querySelector('.btn.primary'); if (b && matchMedia('(pointer: fine)').matches) b.focus({ preventScroll: true }); },
    hide() { ov.hidden = true; ov.replaceChildren(); },
    // the game stops by itself when the app or the tab is left
    autoPause(fn) { ctx.listen(document, 'visibilitychange', () => { if (document.hidden) fn(); }); ctx.listen(window, 'blur', fn); },
    // the parts drawn once (well, grid, sky) are drawn again when the theme changes
    onTheme(fn) { ctx.cleanup(onTheme(fn)); },
  };
}
export const playBtn = (text, fn) => h('button.btn.primary.big', { type: 'button', onclick: e => { e.stopPropagation(); fn(); } }, text);
export const ghostBtn = (text, fn) => h('button.btn.ghost', { type: 'button', onclick: e => { e.stopPropagation(); fn(); } }, text);
export const rows = list => h('div.ga-rows', list.flatMap(([k, v]) => [h('span', k), h('b', v)]));

// Keyboard: binds = { code: [fn, repeat?, onRelease?] }. Held arrows repeat at the game's own pace, not the system's.
export function keyboard(ctx, binds) {
  const tms = {}, stop = c => { clearTimeout(tms[c]); delete tms[c]; };
  ctx.listen(window, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .sheet'))) return;
    const b = binds[e.code]; if (!b) return; e.preventDefault(); if (e.repeat) return;
    b[0](); if (b[1]) { stop(e.code); const go = d => { tms[e.code] = setTimeout(() => { b[0](); go(45); }, d); }; go(150); }
  });
  ctx.listen(window, 'keyup', e => { const b = binds[e.code]; if (!b) return; stop(e.code); b[2] && b[2](); });
  const all = () => { for (const c in tms) stop(c); };
  ctx.listen(window, 'blur', all); ctx.cleanup(all);
}
// An on-screen key: acts on touch-down (no click delay), repeats while held if asked
export function padKey(ctx, label, icon, fn, { repeat = false, up = null } = {}) {
  const b = h('button.btn', { type: 'button', 'aria-label': label, html: ico(icon) });
  let tm = 0, down = false;
  const stop = () => { clearTimeout(tm); tm = 0; if (down) { down = false; up && up(); } };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} down = true; fn();
    if (repeat) { const go = d => { tm = setTimeout(() => { fn(); go(50); }, d); }; go(165); }
  });
  b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', stop);
  b.addEventListener('click', e => { if (e.detail === 0) { fn(); up && up(); } });   // Enter / Space / a screen reader
  b.addEventListener('contextmenu', e => e.preventDefault());
  ctx.cleanup(stop);
  return b;
}

// ————————————————————————————— 14.01 Blok Yağmuru —————————————————————————————
const C1 = 9, R1 = 20;
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0]];
const fallTime = lv => Math.max(.04, .85 * Math.pow(.82, lv - 1));   // seconds per row
// the tallest shape is three rows, so three rows at once is the big clear
const CLEAR = [0, 100, 300, 600], CLEAR_NAME = ['', '', 'İkili', 'Üçlü!'], BIG = 3;

function blocks(ctx) {
  const sh = shell(ctx, [['score', 'Puan'], ['best', 'Rekor'], ['lvl', 'Seviye'], ['lines', 'Satır']], fieldBg('#3a44a8'));
  const { cv, S, tone } = sh, B = new Uint8Array(C1 * R1);
  let next = bag(), queue = [], cur = null, holdK = -1, canHold = true;
  let score = 0, lines = 0, level = 1, startLv = S.get('start', 1), chain = -1, b2b = false, best = S.get('best', 0);
  let state = 'ready', lock = 0, lockN = 0, soft = false, softT = 0, slam = null, slide = 0, clearing = null, parts = [], pops = [], streaks = [], glow = null, shake = 0, ms = 0, L = null, bg = null, t = 0;
  const cells = p => ROT[p.k][p.r];
  const live = () => state === 'play' && cur && !clearing && !slam;
  const grounded = () => !fits(B, C1, R1, cells(cur), cur.x, cur.y + 1);
  const touched = () => { if (grounded() && lockN < 15) { lock = 0; lockN++; } };

  function spawn(k) {
    while (queue.length < 4) queue.push(next());
    if (k == null) k = queue.shift();
    cur = { k, r: 0, x: Math.floor((C1 - BOX[k]) / 2), y: -TOP[k] };
    lock = lockN = slide = softT = 0;
    if (!fits(B, C1, R1, cells(cur), cur.x, cur.y)) { if (fits(B, C1, R1, cells(cur), cur.x, cur.y - 1)) cur.y--; else return gameOver(); }
    // Enter through the same gravity loop as every other row.
    cur.scoreFrom = cur.y;
    cur.y = -1 - Math.max(...cells(cur).map(([, y]) => y));
    cur.contact = null;
  }
  const move = dx => {
    if (!live() || !fits(B, C1, R1, cells(cur), cur.x + dx, cur.y)) return false;
    cur.x += dx; touched(); tone(330, .025, .05, 0, 'triangle'); return true;
  };
  const rotate = (d = 1) => {
    if (!live()) return;
    const r = (cur.r + d + 4) % 4, c = ROT[cur.k][r];
    for (const [kx, ky] of KICKS) if (fits(B, C1, R1, c, cur.x + kx, cur.y + ky)) { cur.r = r; cur.x += kx; cur.y += ky; touched(); tone(560, .04, .07, 0, 'triangle'); return; }
  };
  const down = () => { if (!live() || grounded()) return false; cur.y++; if (cur.y > cur.scoreFrom) score++; slide = 0; return true; };
  const hardDrop = () => {
    if (!live()) return;
    slam = { y0: cur.y, acc: slide }; soft = false; tone(240, .12, .06, 0, 'triangle');   // it falls fast but visibly, then locks
  };
  const hold = () => {
    if (!live() || !canHold) return;
    const k = cur.k; if (holdK < 0) { holdK = k; spawn(); } else { const o = holdK; holdK = k; spawn(o); }
    canHold = false; tone(440, .05, .08); tone(330, .06, .06, .04);
  };
  function lockPiece() {
    let above = false; const at = [];
    for (const [cx, cy] of cells(cur)) { const Y = cur.y + cy; if (Y < 0) above = true; else { B[Y * C1 + cur.x + cx] = cur.k + 1; at.push([cur.x + cx, Y]); } }
    glow = { at, t: 0, contact: cur.contact ?? ms, bottom: 1 + Math.max(...at.map(([, y]) => y)) }; canHold = true; ctx.fb.haptic(7);
    if (above) return gameOver();
    const full = fullRows(B, C1, R1); cur = null;
    if (!full.length) { chain = -1; tone(120, .07, .16, 0, 'triangle'); spawn(); return; }
    // a clear: score it, then the rows flash and burst before the rest falls in
    const n = full.length; chain++;
    let pts = CLEAR[n] * level;
    if (n === BIG) { if (b2b) pts = Math.round(pts * 1.5); b2b = true; } else b2b = false;
    if (chain > 0) pts += 50 * chain * level;
    const before = level; score += pts; lines += n; level = startLv + Math.floor(lines / 10);
    const empty = B.every((v, i) => v === 0 || full.includes(Math.floor(i / C1)));
    if (empty) { score += 2000 * level; pops.push({ text: 'Tertemiz! +' + n0(2000 * level), y: R1 * .3, t: 0, big: true }); }
    pops.push({ text: (CLEAR_NAME[n] ? CLEAR_NAME[n] + ' ' : '') + '+' + n0(pts), y: full[0] - .5, t: 0, big: n === BIG });
    if (chain > 0) pops.push({ text: `Zincir ×${chain + 1}`, y: full[0] + 1.2, t: -.12 });
    if (n === BIG && b2b && pts > CLEAR[BIG] * level) pops.push({ text: 'Art arda!', y: full[0] + 2.4, t: -.2 });
    if (level > before) { pops.push({ text: `Seviye ${level}`, y: R1 * .45, t: -.25, big: true }); [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, .12, .3 + i * .07)); }
    for (const y of full) for (let x = 0; x < C1; x++) for (let j = 0; j < 2; j++) parts.push({ x: x + .5, y: y + .5, vx: (Math.random() - .5) * 9, vy: -Math.random() * 7 - 2, c: PAL[B[y * C1 + x] - 1], t: 0, max: .6 + Math.random() * .4 });
    [392, 494, 587, 784].slice(0, n).forEach((f, i) => tone(f * (1 + chain * .06), .14, .14, i * .05));
    ctx.fb.haptic(n === BIG ? [14, 40, 14] : 12);
    clearing = { rows: full, t: 0 };
  }
  function gameOver() {
    state = 'over'; cur = null; clearing = null; soft = false; slam = null; slide = 0;
    // the stack crumbles: every block falls out of the well
    for (let y = 0; y < R1; y++) for (let x = 0; x < C1; x++) { const v = B[y * C1 + x]; if (v) parts.push({ x: x + .5, y: y + .5, vx: (Math.random() - .5) * 5, vy: -Math.random() * 5, c: PAL[v - 1], t: -Math.random() * .25 - (R1 - y) * .02, max: 1.6, blk: true, a: 0, va: (Math.random() - .5) * 8 }); }
    B.fill(0);
    const rec = score > best; if (rec) { best = score; S.set('best', best); }
    S.set('games', S.get('games', 0) + 1); S.set('allLines', S.get('allLines', 0) + lines);
    [392, 330, 262, 196].forEach((f, i) => tone(f, .2, .14, i * .12, 'triangle')); ctx.fb.haptic([20, 60, 20]);
    ctx.later(() => { if (state === 'over') over(rec); }, 1000);
  }
  function start() {
    B.fill(0); queue = []; next = bag(); holdK = -1; canHold = true; score = 0; lines = 0; level = startLv; chain = -1; b2b = false;
    parts = []; pops = []; streaks = []; glow = null; ms = 0; soft = false; slam = null; slide = 0; state = 'play'; sh.hide(); sh.pauseB.disabled = false; spawn();
    tone(523, .08, .1); tone(784, .1, .1, .07); ctx.fb.tick(true);
  }
  const pause = () => { if (state !== 'play') return; state = 'pause'; soft = false; sh.show('', h('h2', 'Duraklatıldı'), rows([['Puan', n0(score)], ['Seviye', String(level)], ['Satır', String(lines)]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = 'play'; sh.hide(); ctx.fb.tick(); };
  function ready() {
    state = 'ready';
    const lv = segmented([[1, 'Rahat'], [5, 'Orta'], [9, 'Hızlı']], startLv, v => { startLv = +v; S.set('start', startLv); });
    sh.show('', h('h2', 'Blok Yağmuru'), h('p', 'Düşen blokları yerleştir; dolan satır silinir. Yağmur hızlandıkça puan artar.'), lv.el, playBtn('Başla', start),
      h('p.ga-help', 'Dokun: döndür · Sürükle: kaydır · Aşağı fırlat: bırak · Yukarı fırlat: sakla'),
      best ? h('p.ga-help', `Rekor ${n0(best)}`) : null);
  }
  function over(rec) {
    sh.show('', h('h2', 'Yağmur dindi'), h('div.ga-big', n0(score)), rec ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${n0(best)}`),
      rows([['Satır', String(lines)], ['Seviye', String(level)], ['Süre', mmss(ms)]]), playBtn('Yeniden oyna', start), ghostBtn('Ayarlar', ready));
  }
  sh.pauseB.onclick = () => { if (state === 'play') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);

  // ——— layout: the well, and beside it what comes next and what is kept ———
  function layout() {
    const W = cv.w, H = cv.h, wide = W > H * 1.08, pad = 7, side = wide ? 8.4 : 3.9;
    const s = Math.max(6, Math.min((W - pad * 2) / (C1 + side), (H - pad * 2) / R1));
    const bw = s * C1, bh = s * R1, by = Math.round((H - bh) / 2);
    let bx, nx, hx, hy;
    if (wide) { bx = Math.round((W - bw) / 2); nx = bx + bw + s * .6; hx = bx - s * 4.2; hy = by; }
    else { bx = Math.round((W - bw - s * 3.9) / 2); nx = bx + bw + s * .5; hx = nx; hy = by + s * 7.4; }
    L = { s, bx, by, bw, bh, nx, ny: by, hx, hy, pw: s * 3.4 };
    // the parts that never move are drawn once
    const d = cv.dpr, c = document.createElement('canvas'); c.width = Math.round(W * d); c.height = Math.round(H * d);
    const g = c.getContext('2d'); g.scale(d, d);
    const T = theme();
    rrect(g, bx - 4, by - 4, bw + 8, bh + 8, s * .45); g.fillStyle = T.ink(.045); g.fill(); g.strokeStyle = T.ink(.1); g.lineWidth = 1; g.stroke();
    g.fillStyle = T.ink(.09);
    for (let y = 1; y < R1; y++) for (let x = 1; x < C1; x++) g.fillRect(bx + x * s - .75, by + y * s - .75, 1.5, 1.5);
    const box = (x, y, hh, label) => { rrect(g, x, y, L.pw, hh, s * .4); g.fillStyle = T.ink(.04); g.fill(); g.strokeStyle = T.ink(.08); g.stroke();
      g.fillStyle = T.light ? 'rgba(28,32,48,.62)' : 'rgba(220,225,255,.55)'; g.font = `700 ${Math.max(8, s * .36)}px ${sh.font}`; g.textAlign = 'center'; g.fillText(label, x + L.pw / 2, y + s * .78); };
    box(nx, by, s * 6.8, 'SIRADAKİ'); box(hx, hy, s * 3.2, 'SAKLI');
    bg = c;
  }
  cv.onResize = layout; sh.onTheme(() => { if (L) { layout(); draw(); } });

  // Compress toward the contact plane, then ease back without a bounce.
  function compression(contact) {
    if (contact == null || ms - contact >= 170 || reduced()) return 0;
    const u = (ms - contact) / 170;
    return .095 * Math.sin(Math.PI * Math.pow(u, .6));
  }
  const piece = (g, k, r, x, y, s, a = 1) => { g.globalAlpha = a; const im = block(PAL[k], s); for (const [cx, cy] of ROT[k][r]) g.drawImage(im, x + cx * s, y + cy * s, s, s); g.globalAlpha = 1; };
  const preview = (g, k, cx, cy, s, a = 1) => {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of ROT[k][0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    piece(g, k, 0, cx - (x1 - x0 + 1) * s / 2 - x0 * s, cy - (y1 - y0 + 1) * s / 2 - y0 * s, s, a);
  };
  function draw() {
    const g = cv.g, { s, bx, by, bw, bh } = L; g.clearRect(0, 0, cv.w, cv.h);
    g.save(); if (shake > 0) g.translate((Math.random() - .5) * shake * s * 2, shake * s * 1.5);
    g.drawImage(bg, 0, 0, cv.w, cv.h);
    // danger: the stack near the top tints the well
    let top = R1; for (let i = 0; i < B.length; i++) if (B[i]) { top = Math.floor(i / C1); break; }
    if (state === 'play' && top < 5) { const a = (.1 + .06 * Math.sin(t * 7)) * (5 - top) / 5, gr = g.createLinearGradient(0, by, 0, by + s * 6); gr.addColorStop(0, `rgba(255,70,90,${a})`); gr.addColorStop(1, 'rgba(255,70,90,0)'); g.fillStyle = gr; g.fillRect(bx, by, bw, s * 6); }
    g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
    const cl = clearing ? Math.min(1, clearing.t / .3) : 0;
    const impact = glow ? compression(glow.contact) : 0;
    for (let y = 0; y < R1; y++) {
      const gone = clearing && clearing.rows.includes(y), k = gone ? 1 - cl : 1;
      for (let x = 0; x < C1; x++) {
        const v = B[y * C1 + x]; if (!v) continue;
        const z = s * k;
        const press = impact && glow.at.some(([gx, gy]) => gx === x && gy === y) ? impact : 0;
        const offset = press ? (glow.bottom - y) * s * press : 0;
        g.drawImage(block(PAL[v - 1], s), bx + x * s + (s - z) / 2, by + y * s + (s - z) / 2 + offset, z, z * (1 - press));
      }
      if (gone) { g.fillStyle = `rgba(255,255,255,${.75 * (1 - cl)})`; g.fillRect(bx, by + y * s, bw, s); }
    }
    for (const q of streaks) { const a = Math.max(0, .35 - q.t * 1.4); if (a <= 0) continue; const gr = g.createLinearGradient(0, by + q.y0 * s, 0, by + (q.y1 + 1) * s); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, mix(q.c, '#ffffff', .3).replace('rgb', 'rgba').replace(')', `,${a})`)); g.fillStyle = gr; g.fillRect(bx + q.x * s + s * .15, by + q.y0 * s, s * .7, (q.y1 - q.y0 + 1) * s); }
    if (glow && glow.t < .2) {
      g.save();
      g.translate(0, (by + glow.bottom * s) * impact);
      g.scale(1, 1 - impact);
      g.fillStyle = `rgba(255,255,255,${.5 * (1 - glow.t / .2)})`; for (const [x, y] of glow.at) { rrect(g, bx + x * s + 1, by + y * s + 1, s - 2, s - 2, s * .22); g.fill(); }
      g.restore();
    }
    if (cur) {
      const ly = landY(B, C1, R1, cells(cur), cur.x, cur.y);
      if (ly > cur.y) {   // where it will land: a faint beam and the landing cells' corners
        const xs = cells(cur).map(([cx]) => cur.x + cx), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, yb = by + (Math.max(...cells(cur).map(([, cy]) => cur.y + cy)) + 1) * s, ye = by + (ly + Math.min(...cells(cur).map(([, cy]) => cy))) * s;
        if (ye > yb) { const gr = g.createLinearGradient(0, yb, 0, ye); gr.addColorStop(0, theme().ink(0)); gr.addColorStop(1, theme().ink(.07)); g.fillStyle = gr; g.fillRect(bx + x0 * s, yb, (x1 - x0) * s, ye - yb); }
        g.strokeStyle = PAL[cur.k]; g.fillStyle = PAL[cur.k]; g.lineWidth = Math.max(1.2, s * .08);
        for (const [cx, cy] of cells(cur)) { if (ly + cy < 0) continue; const x = bx + (cur.x + cx) * s, y = by + (ly + cy) * s, m = s * .16, e = s * .24;
          g.globalAlpha = .13; rrect(g, x + 2, y + 2, s - 4, s - 4, s * .22); g.fill(); g.globalAlpha = .7;
          g.beginPath(); g.moveTo(x + m, y + m + e); g.lineTo(x + m, y + m); g.lineTo(x + m + e, y + m); g.moveTo(x + s - m - e, y + m); g.lineTo(x + s - m, y + m); g.lineTo(x + s - m, y + m + e);
          g.moveTo(x + s - m, y + s - m - e); g.lineTo(x + s - m, y + s - m); g.lineTo(x + s - m - e, y + s - m); g.moveTo(x + m + e, y + s - m); g.lineTo(x + m, y + s - m); g.lineTo(x + m, y + s - m - e); g.stroke(); }
        g.globalAlpha = 1;
      }
      const press = compression(cur.contact);
      if (press) {
        const base = by + (cur.y + 1 + Math.max(...cells(cur).map(([, y]) => y))) * s;
        g.save(); g.translate(0, base * press); g.scale(1, 1 - press);
      }
      piece(g, cur.k, cur.r, bx + cur.x * s, by + (cur.y + slide) * s, s, grounded() ? 1 - .3 * Math.min(1, lock / .5) * (.5 + .5 * Math.sin(t * 30)) : 1);
      if (press) g.restore();
    }
    g.restore();
    // next three, and the kept one
    const { nx, ny, hx, hy, pw } = L;
    queue.slice(0, 3).forEach((k, i) => preview(g, k, nx + pw / 2, ny + s * (i ? 3.75 + (i - 1) * 1.75 : 2.05), s * (i ? .48 : .64), state === 'ready' ? .5 : 1));
    if (holdK >= 0) preview(g, holdK, hx + pw / 2, hy + s * 1.95, s * .58, canHold ? 1 : .35);
    // pieces of cleared rows, crumbling stacks, words
    for (const p of parts) { if (p.t < 0) continue; const a = Math.max(0, 1 - p.t / p.max), x = bx + p.x * s, y = by + p.y * s;
      if (p.blk) { g.save(); g.globalAlpha = Math.min(1, a * 1.5); g.translate(x, y); g.rotate(p.a); g.drawImage(block(p.c, s), -s / 2, -s / 2, s, s); g.restore(); }
      else { g.globalAlpha = a; g.fillStyle = p.c; const z = s * .28 * (.5 + a * .5); g.fillRect(x - z / 2, y - z / 2, z, z); } }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of pops) { if (p.t < 0) continue; const a = p.t < .15 ? p.t / .15 : Math.max(0, 1 - (p.t - .7) / .5), z = s * (p.big ? .95 : .7);
      g.globalAlpha = a; g.font = `800 ${z}px ${sh.font}`; g.lineWidth = z * .22; g.strokeStyle = 'rgba(10,12,30,.8)';
      const y = by + (p.y - p.t * 1.4) * s; g.strokeText(p.text, bx + bw / 2, y); g.fillStyle = p.big ? '#ffe27a' : '#fff'; g.fillText(p.text, bx + bw / 2, y); }
    g.globalAlpha = 1; g.restore();
  }
  ctx.loop(dt => {
    if (!cv.w || !L) return;
    t += dt;
    if (state === 'play') {
      ms += dt * 1000;
      if (clearing) { clearing.t += dt; if (clearing.t >= .3) { collapse(B, C1, R1, clearing.rows); clearing = null; spawn(); } }
      else if (cur && slam) {   // the hard drop: about 42 rows a second, drawn row by row
        slam.acc += dt * 42; slide = 0;
        while (slam.acc >= 1 && !grounded()) { slam.acc--; cur.y++; if (cur.y > cur.scoreFrom) score += 2; }
        if (grounded()) { const n = cur.y - slam.y0; for (const [cx, cy] of cells(cur)) streaks.push({ x: cur.x + cx, y0: slam.y0 + cy, y1: cur.y + cy, c: PAL[cur.k], t: 0 }); shake = Math.min(.16, .05 + n * .008); slam = null; lockPiece(); }
        else slide = slam.acc;
      }
      else if (cur) {
        if (grounded()) { lock += dt; slide = 0; if (lock >= .5) lockPiece(); }
        // held soft drop speeds up step by step: about 6 rows/s at first, ~35 rows/s after 0.8 s
        else {
          softT = soft ? softT + dt : 0;
          const ft = soft ? Math.min(fallTime(level), Math.max(.028, .16 / (1 + softT * 6))) : fallTime(level);
          // Keep progress in rows. A speed change affects only the next increment.
          slide += dt / ft;
          while (slide >= 1 && !grounded()) {
            slide--; cur.y++;
            if (soft && cur.y > cur.scoreFrom) score++;
          }
          if (grounded()) slide = 0;
        }
      }
      if (cur) cur.contact = grounded() ? (cur.contact ?? ms) : null;
    }
    for (const p of parts) { p.t += dt; if (p.t > 0) { p.vy += 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.a != null) p.a += p.va * dt; } }
    parts = parts.filter(p => p.t < p.max); pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 1.2); streaks.forEach(q => q.t += dt); streaks = streaks.filter(q => q.t < .3);
    if (glow) glow.t += dt; shake = Math.max(0, shake - dt);
    sh.set('score', n0(score)); sh.set('best', n0(Math.max(best, score))); sh.set('lvl', String(level)); sh.set('lines', String(lines));
    draw();
    return state === 'play' || parts.length > 0 || pops.length > 0;
  });

  // ——— touch on the well: tap turns, drag moves, a flick down drops, a flick up keeps ———
  let tg = null;
  const inHold = (x, y) => L && x >= L.hx && x <= L.hx + L.pw && y >= L.hy && y <= L.hy + L.s * 3.2;
  cv.c.addEventListener('pointerdown', e => {
    if (state !== 'play' || tg) return;
    const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (inHold(x, y)) { hold(); return; }
    try { cv.c.setPointerCapture(e.pointerId); } catch {}
    tg = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ax: e.clientX, ay: e.clientY, t0: e.timeStamp, moved: false, vy: 0, ly: e.clientY, lt: e.timeStamp, side: x < (L ? L.bx + L.bw / 2 : r.width / 2) ? -1 : 1 };
  });
  cv.c.addEventListener('pointermove', e => {
    if (!tg || e.pointerId !== tg.id || !L) return;
    const s = L.s, step = s * .9, dx = e.clientX - tg.x0, dy = e.clientY - tg.y0;
    while (e.clientX - tg.ax >= step) { tg.ax += step; if (move(1)) tg.moved = true; }
    while (tg.ax - e.clientX >= step) { tg.ax -= step; if (move(-1)) tg.moved = true; }
    if (dy > 0 && dy > Math.abs(dx) * 1.2) while (e.clientY - tg.ay >= s) { tg.ay += s; if (down()) tg.moved = true; }
    if (Math.hypot(dx, dy) > 10) tg.moved = tg.moved || Math.abs(dy) > s;
    const dt = Math.max(1, e.timeStamp - tg.lt); tg.vy = tg.vy * .5 + (e.clientY - tg.ly) / dt * .5; tg.ly = e.clientY; tg.lt = e.timeStamp;
  });
  const end = e => {
    if (!tg || e.pointerId !== tg.id) return; const g = tg; tg = null; if (!L) return;
    const s = L.s, dx = e.clientX - g.x0, dy = e.clientY - g.y0, dt = e.timeStamp - g.t0;
    if (e.type === 'pointercancel') return;
    if (dy > s * 1.5 && g.vy > .75 && dy > Math.abs(dx) * 1.4) hardDrop();
    else if (dy < -s * 2 && -dy > Math.abs(dx) * 1.4 && dt < 450) hold();
    else if (!g.moved && dt < 320 && Math.hypot(dx, dy) < 14) rotate(1);
  };
  cv.c.addEventListener('pointerup', end); cv.c.addEventListener('pointercancel', end);

  const keys = () => [padKey(ctx, 'Sola', 'left', () => move(-1), { repeat: true }), padKey(ctx, 'Sağa', 'right', () => move(1), { repeat: true }),
    padKey(ctx, 'Hızlı in', 'soft', () => { if (live() && !soft) { softT = 0; soft = true; } }, { up: () => { soft = false; } }), padKey(ctx, 'Döndür', 'rot', () => rotate(1))];
  const [kl, kr, ks, kt] = keys(), side = keys();
  ctx.dock(h('div.ga-dock', { style: { gridTemplateColumns: 'repeat(4,1fr)' } }, kl, kt, kr, ks));
  cv.wrap.append(h('div.ga-side.l', side[0], side[1]), h('div.ga-side.r', side[2], side[3]));
  keyboard(ctx, {
    ArrowLeft: [() => move(-1), true], ArrowRight: [() => move(1), true], ArrowUp: [() => rotate(1)], KeyX: [() => rotate(1)], KeyZ: [() => rotate(-1)],
    ArrowDown: [() => { if (live() && !soft) { softT = 0; soft = true; } }, false, () => { soft = false; }], Space: [() => { if (state === 'play') hardDrop(); else if (state !== 'pause') start(); }],
    KeyC: [hold], ShiftLeft: [hold], KeyP: [() => state === 'play' ? pause() : resume()], Enter: [() => { if (state === 'ready' || state === 'over') start(); else if (state === 'pause') resume(); }],
  });
  ctx.share = () => ({ value: `${n0(score)} puan`, sub: 'Blok Yağmuru', rows: [['Rekor', n0(best)], ['Satır', String(lines)], ['Seviye', String(level)]], image: cv.c });
  while (queue.length < 4) queue.push(next());
  ready();
}

// ————————————————————————————— 14.02 Yılancık —————————————————————————————
const PACE = { r: 5.2, n: 7, f: 9.5 };
// Mazes, drawn from the grid's own size so they fit every screen. The start row always stays open.
const MAZES = [['none', 'Açık'], ['frame', 'Çerçeve'], ['bars', 'Koridor'], ['pillars', 'Sütun'], ['corners', 'Köşe']];
function mazeOf(k, C, R) {
  const W = new Uint8Array(C * R), put = (x, y) => { if (x >= 0 && y >= 0 && x < C && y < R) W[y * C + x] = 1; };
  const line = (x0, y0, x1, y1) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) put(x, y); };
  const mx = C >> 1, my = R >> 1;
  if (k === 'frame') {   // a box with a door in the middle of each side
    line(2, 2, C - 3, 2); line(2, R - 3, C - 3, R - 3); line(2, 2, 2, R - 3); line(C - 3, 2, C - 3, R - 3);
    for (let d = -1; d <= 1; d++) { W[2 * C + mx + d] = W[(R - 3) * C + mx + d] = W[(my + d) * C + 2] = W[(my + d) * C + C - 3] = 0; }
  } else if (k === 'bars') { const a = Math.round(R / 4), b = R - 1 - a; line(3, a, C - 4, a); line(3, b, C - 4, b); }
  else if (k === 'pillars') { for (let y = 2; y < R - 2; y += 4) for (let x = 2; x < C - 2; x += 4) { put(x, y); put(x + 1, y); put(x, y + 1); put(x + 1, y + 1); } }
  else if (k === 'corners') {
    const lx = Math.max(3, Math.round(C / 4)), ly = Math.max(3, Math.round(R / 4));
    for (const [rx, ry] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = rx ? C - 3 : 2, y = ry ? R - 3 : 2; line(x, y, rx ? x - lx + 1 : x + lx - 1, y); line(x, y, x, ry ? y - ly + 1 : y + ly - 1); }
  }
  W.fill(0, my * C, my * C + C);
  return W;
}
function snake(ctx) {
  const sh = shell(ctx, [['score', 'Puan'], ['best', 'Rekor'], ['len', 'Boy']], fieldBg('#1f7a5a'));
  const { cv, S, tone } = sh;
  let mode = S.get('mode', 'wall'), pace = S.get('pace', 'n'), maze = S.get('maze', 'none'), walls = null;
  if (!MAZES.some(m => m[0] === maze)) maze = 'none';
  const bestKey = () => 'best_' + mode + (maze === 'none' ? '' : '_' + maze), bestOf = () => S.get(bestKey(), 0);
  const mazeName = () => MAZES.find(m => m[0] === maze)[1];
  let C = 15, R = 19, body = [], prev = [], dir = [1, 0], q = [], food = [0, 0], gold = null, grow = 0, acc = 0, rate = 7, score = 0, eaten = 0;
  let state = 'ready', dying = 0, parts = [], pops = [], t = 0, ms = 0, blink = 3, mouth = 0, mAng = 0, L = null, bg = null, gridKey = '';
  const ew = () => sideKeys() ? Math.max(cv.w * .5, cv.w - 160) : cv.w;   // the width left between the side keys
  const pickGrid = () => { const base = Math.min(ew(), cv.h) / 15.5; C = clamp(Math.floor(ew() / base), 11, 30); R = clamp(Math.floor(cv.h / base), 11, 36); walls = maze === 'none' ? null : mazeOf(maze, C, R); };
  const free = () => { const occ = new Set(body.map(([x, y]) => y * C + x)); if (gold) occ.add(gold.y * C + gold.x); const f = []; for (let i = 0; i < C * R; i++) if (!occ.has(i) && !(walls && walls[i]) && i !== food[1] * C + food[0]) f.push(i); return f; };
  const placeFood = () => { const f = free(); if (!f.length) return false; const i = f[Math.floor(Math.random() * f.length)]; food = [i % C, Math.floor(i / C)]; return true; };
  function reset() {
    const hx = Math.max(4, Math.floor(C * .32)), hy = Math.floor(R / 2);
    body = [[hx, hy], [hx - 1, hy], [hx - 2, hy], [hx - 3, hy]]; prev = body.map(p => p.slice()); dir = [1, 0]; q = []; gold = null; grow = 0; acc = 0; eaten = 0; score = 0;
    food = [-1, -1]; placeFood(); rate = PACE[pace];
  }
  // Two keys: the snake turns to its own left or right (y grows downwards: left of [dx, dy] is [dy, -dx])
  const turn = side => {
    if (state === 'ready' || state === 'over') { start(); return; }
    if (state !== 'play' || q.length >= 2) return;
    const [dx, dy] = q.length ? q[q.length - 1] : dir;
    q.push(side < 0 ? [dy, -dx] : [-dy, dx]); tone(side < 0 ? 520 : 600, .03, .05, 0, 'triangle');
  };
  function step(auto) {
    if (auto) dir = snakeAuto(body, food, C, R, dir, walls); else if (q.length) dir = q.shift();
    let nx = body[0][0] + dir[0], ny = body[0][1] + dir[1];
    if (mode === 'wrap' && !auto) { nx = (nx + C) % C; ny = (ny + R) % R; }
    else if (nx < 0 || ny < 0 || nx >= C || ny >= R) return die(auto);
    if (walls && walls[ny * C + nx]) return die(auto);
    const n = body.length - (grow > 0 ? 0 : 1);
    for (let i = 0; i < n; i++) if (body[i][0] === nx && body[i][1] === ny) return die(auto);
    prev = body.map(p => p.slice()); body.unshift([nx, ny]);
    if (grow > 0) { grow--; prev.push(prev[prev.length - 1].slice()); } else body.pop();
    if (nx === food[0] && ny === food[1]) {
      grow++; eaten++;
      if (!auto) { score++; rate = Math.min(16, PACE[pace] + eaten * .11); tone(660 + Math.min(eaten, 40) * 12, .07, .14); ctx.fb.haptic(6); pops.push({ text: '+1', x: nx, y: ny, t: 0 }); }
      for (let j = 0; j < 8; j++) parts.push({ x: nx + .5, y: ny + .5, vx: (Math.random() - .5) * 7, vy: (Math.random() - .5) * 7, c: '#ff5c7a', t: 0, max: .45 });
      if (!placeFood()) return win();
      if (!gold && !auto && eaten % 5 === 0 && Math.random() < .75) { const f = free(); if (f.length) { const i = f[Math.floor(Math.random() * f.length)]; gold = { x: i % C, y: Math.floor(i / C), t: 7, max: 7 }; tone(1175, .08, .1); } }
    }
    if (gold && nx === gold.x && ny === gold.y) {
      grow += 2; score += 5; gold = null; [988, 1319, 1760].forEach((f, i) => tone(f, .09, .12, i * .06)); ctx.fb.haptic([8, 30, 8]); pops.push({ text: '+5', x: nx, y: ny, t: 0, big: true });
      for (let j = 0; j < 14; j++) parts.push({ x: nx + .5, y: ny + .5, vx: (Math.random() - .5) * 10, vy: (Math.random() - .5) * 10, c: '#ffd34f', t: 0, max: .6 });
    }
  }
  function die(auto) {
    if (auto) { reset(); return; }
    state = 'dying'; dying = 0; q = [];
    tone(220, .15, .18, 0, 'triangle'); tone(150, .3, .18, .12, 'triangle'); ctx.fb.haptic([24, 50, 24]);
    const rec = score > bestOf(); if (rec) S.set(bestKey(), score);
    S.set('games', S.get('games', 0) + 1); S.set('best', Math.max(S.get('best', 0), score));
    ctx.later(() => { if (state === 'dying') { state = 'over'; over(rec); } }, 900);
  }
  function win() { state = 'over'; S.set(bestKey(), Math.max(bestOf(), score)); S.set('best', Math.max(S.get('best', 0), score)); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .14, .14, i * .1)); sh.show('', h('h2', 'Kusursuz!'), h('div.ga-big', n0(score)), h('p', 'Bütün alanı doldurdun.'), playBtn('Yeniden oyna', start)); }
  function start() { pickGrid(); fitGrid(); reset(); state = 'play'; ms = 0; parts = []; pops = []; sh.hide(); tone(523, .07, .1); tone(784, .09, .1, .06); ctx.fb.tick(true); }
  const pause = () => { if (state !== 'play') return; state = 'pause'; sh.show('', h('h2', 'Duraklatıldı'), rows([['Puan', n0(score)], ['Boy', String(body.length)]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = 'play'; sh.hide(); ctx.fb.tick(); };
  function ready() {
    state = 'ready'; pickGrid(); fitGrid(); reset();
    const bl = h('p.ga-help'), showBest = () => { const b = bestOf(); bl.textContent = b ? `Rekor ${n0(b)}` : ''; };
    const m = segmented([['wall', 'Duvarlı'], ['wrap', 'Geçişli']], mode, v => { mode = v; S.set('mode', v); showBest(); sh.set('best', n0(bestOf())); fitGrid(); });
    const p = segmented([['r', 'Yavaş'], ['n', 'Normal'], ['f', 'Hızlı']], pace, v => { pace = v; S.set('pace', v); });
    const z = segmented(MAZES, maze, v => { maze = v; S.set('maze', v); pickGrid(); reset(); fitGrid(); showBest(); sh.set('best', n0(bestOf())); });
    showBest();
    sh.show('', h('h2', 'Yılancık'), h('p', 'Meyveleri topla, uzadıkça hızlan. Duvara da kendi kuyruğuna da çarpma.'), m.el, p.el, h('p.ga-help.ga-opt', 'Labirent'), z.el, playBtn('Başla', start),
      h('p.ga-help.ga-opt', 'İki tuşla oynanır: yılan kendi soluna ya da sağına döner. Alanın sol ya da sağ yarısına dokunmak da olur. Altın meyve 5 puan.'), bl);
  }
  function over(rec) {
    sh.show('', h('h2', 'Yılancık yoruldu'), h('div.ga-big', n0(score)), rec && score ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${n0(bestOf())}`),
      rows([['Boy', String(body.length)], ['Meyve', String(eaten)], ['Süre', mmss(ms)], ['Kip', mode === 'wall' ? 'Duvarlı' : 'Geçişli'], ['Labirent', mazeName()]]), playBtn('Yeniden oyna', start), ghostBtn('Ayarlar', ready));
  }
  sh.pauseB.onclick = () => { if (state === 'play') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);

  function fitGrid() {
    if (!cv.w) return;
    const s = Math.floor(Math.min(ew() / C, cv.h / R)), ox = Math.round((cv.w - s * C) / 2), oy = Math.round((cv.h - s * R) / 2);
    L = { s, ox, oy };
    const d = cv.dpr, c = document.createElement('canvas'); c.width = Math.round(cv.w * d); c.height = Math.round(cv.h * d); const g = c.getContext('2d'); g.scale(d, d);
    const T = theme(), edge = T.light ? 'rgba(20,130,90,' : 'rgba(120,255,200,';
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { g.fillStyle = T.ink((x + y) % 2 ? .028 : .055); g.fillRect(ox + x * s, oy + y * s, s, s); }
    rrect(g, ox - 2, oy - 2, s * C + 4, s * R + 4, 6); g.lineWidth = 2;
    if (mode === 'wall') { g.strokeStyle = edge + '.45)'; g.stroke(); } else { g.setLineDash([6, 6]); g.strokeStyle = edge + '.3)'; g.stroke(); g.setLineDash([]); }
    if (walls) { g.fillStyle = edge + '.5)'; for (let i = 0; i < C * R; i++) if (walls[i]) { rrect(g, ox + (i % C) * s + 1, oy + ((i / C) | 0) * s + 1, s - 2, s - 2, s * .22); g.fill(); } }
    bg = c; gridKey = `${cv.w}x${cv.h}|${C}x${R}|${mode}|${maze}`;
  }
  cv.onResize = () => { if (state === 'ready') { pickGrid(); reset(); } fitGrid(); }; sh.onTheme(() => { if (L) { fitGrid(); draw(0); } });

  function draw(a) {
    const g = cv.g, { s, ox, oy } = L; g.clearRect(0, 0, cv.w, cv.h); g.drawImage(bg, 0, 0, cv.w, cv.h);
    const X = x => ox + (x + .5) * s, Y = y => oy + (y + .5) * s;
    // berries
    const bob = 1 + .07 * Math.sin(t * 6);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X(food[0]), Y(food[1]) + s * .34, s * .3, s * .09, 0, 0, 7); g.fill();
    berry(g, X(food[0]), Y(food[1]), s * .34 * bob);
    if (gold && (gold.t > 2 || Math.sin(t * 22) > 0)) {
      const gx = X(gold.x), gy = Y(gold.y), gr = g.createRadialGradient(gx, gy, 0, gx, gy, s * 1.1); gr.addColorStop(0, 'rgba(255,215,90,.45)'); gr.addColorStop(1, 'rgba(255,215,90,0)'); g.fillStyle = gr; g.fillRect(gx - s * 1.1, gy - s * 1.1, s * 2.2, s * 2.2);
      berry(g, gx, gy, s * .38 * bob, true);
      g.strokeStyle = 'rgba(255,225,120,.85)'; g.lineWidth = Math.max(1.5, s * .08); g.beginPath(); g.arc(gx, gy, s * .62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gold.t / gold.max); g.stroke();
    }
    // the snake: one smooth path through the cells, interpolated between steps
    const n = body.length, P = [];
    for (let i = 0; i < n; i++) {
      const b = body[i], p = prev[i] || b, jump = Math.abs(p[0] - b[0]) + Math.abs(p[1] - b[1]) > 1;
      P.push(jump ? [b[0], b[1], i] : [p[0] + (b[0] - p[0]) * a, p[1] + (b[1] - p[1]) * a, i]);
      if (i < n - 1) P.push([body[i + 1][0], body[i + 1][1], i + .5]);
    }
    const dead = state === 'dying' || state === 'over', flash = state === 'dying' && Math.sin(dying * 40) > 0;
    const segs = (w, col) => { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 0; i < P.length - 1; i++) { const A = P[i], Bp = P[i + 1]; if (Math.abs(A[0] - Bp[0]) + Math.abs(A[1] - Bp[1]) > 1.01) continue;
        g.strokeStyle = col(A[2] / Math.max(1, n - 1)); g.beginPath(); g.moveTo(X(A[0]), Y(A[1])); g.lineTo(X(Bp[0]), Y(Bp[1])); g.stroke(); } };
    const tone2 = f => dead ? mix('#8a9a96', '#4c5654', f) : mix(SNAKE[0], SNAKE[1], f);
    segs(s * .86, () => 'rgba(3,20,18,.55)');
    segs(s * .72, f => flash ? '#ffffff' : tone2(f));
    if (!dead) { g.globalAlpha = .28; segs(s * .16, () => '#ffffff'); g.globalAlpha = 1; }
    // scales: a darker dot every other cell
    g.fillStyle = 'rgba(0,40,40,.22)'; for (let i = 2; i < P.length; i += 4) { const [x, y] = P[i]; g.beginPath(); g.arc(X(x), Y(y), s * .12, 0, 7); g.fill(); }
    // the head: eyes that watch the berry, now and then a blink and a flick of the tongue
    const [hx, hy] = P[0], cx = X(hx), cy = Y(hy), [dx, dy] = dir;
    const ma = mAng, mo = dead ? 0 : mouth * .78;
    g.fillStyle = flash ? '#fff' : dead ? '#8a9a96' : SNAKE[0]; g.beginPath();
    if (mo > .03) { g.moveTo(cx, cy); g.arc(cx, cy, s * .46, ma + mo, ma - mo + Math.PI * 2); g.closePath(); } else g.arc(cx, cy, s * .46, 0, 7);
    g.fill();
    if (mo > .03) { g.fillStyle = '#5b1022'; g.beginPath(); g.moveTo(cx + dx * s * .06, cy + dy * s * .06); g.arc(cx, cy, s * .4, ma - mo * .92, ma + mo * .92); g.closePath(); g.fill(); }
    if (!dead && mo <= .03 && (t % 2.6) < .22) { g.strokeStyle = '#ff4d6d'; g.lineWidth = Math.max(1.2, s * .07); g.beginPath(); const tx = cx + dx * s * .78, ty = cy + dy * s * .78; g.moveTo(cx + dx * s * .4, cy + dy * s * .4); g.lineTo(tx, ty); g.lineTo(tx + (dx * .18 - dy * .14) * s, ty + (dy * .18 + dx * .14) * s); g.moveTo(tx, ty); g.lineTo(tx + (dx * .18 + dy * .14) * s, ty + (dy * .18 - dx * .14) * s); g.stroke(); }
    const fx = X(food[0]) - cx, fy = Y(food[1]) - cy, fl = Math.hypot(fx, fy) || 1, shut = dead || blink < .12;
    for (const sd of [-1, 1]) {
      const ex = cx + dx * s * .14 - dy * s * .22 * sd, ey = cy + dy * s * .14 + dx * s * .22 * sd;
      if (shut) { g.strokeStyle = '#06201c'; g.lineWidth = Math.max(1, s * .07); g.beginPath(); g.moveTo(ex - s * .1, ey); g.lineTo(ex + s * .1, ey); g.stroke(); continue; }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, s * .14, 0, 7); g.fill();
      g.fillStyle = '#0b1a1a'; g.beginPath(); g.arc(ex + fx / fl * s * .05, ey + fy / fl * s * .05, s * .075, 0, 7); g.fill();
    }
    for (const p of parts) { const k = 1 - p.t / p.max; g.globalAlpha = k; g.fillStyle = p.c; g.beginPath(); g.arc(ox + p.x * s, oy + p.y * s, s * .1 * (.4 + k), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of pops) { const k = 1 - p.t / .8; g.globalAlpha = Math.max(0, k); g.font = `800 ${s * (p.big ? .8 : .6)}px ${sh.font}`; g.fillStyle = p.big ? '#ffd84f' : '#fff'; g.fillText(p.text, X(p.x), Y(p.y) - s * (.6 + p.t * 1.6)); }
    g.globalAlpha = 1;
  }
  ctx.loop(dt => {
    if (!cv.w) return;
    if (!L || gridKey.split('|')[0] !== `${cv.w}x${cv.h}`) fitGrid();
    t += dt; blink -= dt; if (blink < -.05) blink = 2 + Math.random() * 3;
    // the mouth opens as the head comes up to a berry and snaps shut on it
    if (body.length) {
      const d = q.length && state === 'play' ? q[0] : dir, live = state !== 'over' && state !== 'dying';
      const at = k => { const ax = (body[0][0] + d[0] * k + C) % C, ay = (body[0][1] + d[1] * k + R) % R; return ax === food[0] && ay === food[1] || !!gold && ax === gold.x && ay === gold.y; };
      // a berry right next to the head (it may be about to turn onto it) opens the mouth wide, two ahead opens it a little
      const tgt = [[food[0], food[1]], gold ? [gold.x, gold.y] : null].filter(Boolean).find(([x, y]) => Math.abs(x - body[0][0]) + Math.abs(y - body[0][1]) === 1);
      if (tgt) mAng = Math.atan2(tgt[1] - body[0][1], tgt[0] - body[0][0]); else if (at(2)) mAng = Math.atan2(d[1], d[0]);
      const want = !live ? 0 : tgt ? 1 : at(2) ? .55 : 0;
      mouth += (want - mouth) * Math.min(1, dt * (want > mouth ? 16 : 24)); }
    if (state === 'play' || state === 'ready') {
      if (state === 'play') { ms += dt * 1000; if (gold && (gold.t -= dt) <= 0) gold = null; }
      acc += dt * (state === 'ready' ? 8 : rate);
      while (acc >= 1 && (state === 'play' || state === 'ready')) { acc -= 1; step(state === 'ready'); }
    }
    if (state === 'dying') dying += dt;
    parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .92; p.vy *= .92; }); parts = parts.filter(p => p.t < p.max);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < .8);
    sh.set('score', n0(score)); sh.set('best', n0(Math.max(bestOf(), score))); sh.set('len', String(body.length));
    draw(state === 'play' || state === 'ready' ? Math.min(1, acc) : 1);
    return state !== 'pause' && state !== 'over' || parts.length > 0 || pops.length > 0;
  });
  // a touch on the field's left half turns left, on the right half turns right
  cv.c.addEventListener('pointerdown', e => { const r = cv.c.getBoundingClientRect(); turn(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  const tl = () => padKey(ctx, 'Sola dön', 'turnL', () => turn(-1)), tr = () => padKey(ctx, 'Sağa dön', 'turnR', () => turn(1));
  ctx.dock(h('div.ga-dock', { style: { gridTemplateColumns: 'repeat(2,1fr)' } }, tl(), tr()));
  cv.wrap.append(h('div.ga-side.l', tl()), h('div.ga-side.r', tr()));
  keyboard(ctx, { ArrowLeft: [() => turn(-1)], ArrowRight: [() => turn(1)], KeyA: [() => turn(-1)], KeyD: [() => turn(1)],
    KeyP: [() => state === 'play' ? pause() : resume()], Enter: [() => { if (state === 'ready' || state === 'over') start(); else if (state === 'pause') resume(); }] });
  ctx.share = () => ({ value: `${n0(score)} puan`, sub: 'Yılancık', rows: [['Rekor', n0(bestOf())], ['Boy', String(body.length)], ['Kip', mode === 'wall' ? 'Duvarlı' : 'Geçişli'], ['Labirent', mazeName()]], image: cv.c });
  requestAnimationFrame(() => ready());
}

// ————————————————————————————— 14.03 Ateşböceği —————————————————————————————
// The world is 100 units tall whatever the screen; its width follows the screen.
const GRAV = 255, FLAP = -76, VMAX = 118, GROUND = 11, OW = 12, HIT = 2.35, BODY = 2.9;
function flyer(ctx) {
  const sh = shell(ctx, [['score', 'Puan'], ['best', 'Rekor'], ['spark', 'Parıltı']], 'var(--bg)');
  const { cv, S, tone } = sh;
  let best = S.get('best', 0), state = 'ready', t = 0, y = 45, vy = 0, obs = [], dist = 0, score = 0, sparks = 0, deadT = 0, flashT = 0, boost = 0, trail = [], parts = [], u = 1, Wu = 100, fx = 30, sky = null, hills = null, bugs = [], ms = 0;
  const speed = () => 33 + Math.min(14, score * .33), gapOf = () => 31 - Math.min(8.5, score * .2);
  function scene() {   // the sky, moon, stars and two rows of hills are drawn once per size
    const W = cv.w, H = cv.h, d = cv.dpr; u = H / 100; Wu = W / u; fx = Math.max(20, Math.min(Wu * .3, 46));
    const c = document.createElement('canvas'); c.width = Math.round(W * d); c.height = Math.round(H * d); const g = c.getContext('2d'); g.scale(d, d);
    // the night sky takes the theme's colours, a little of the dusk's violet low down
    const T = theme(), sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, mix(T.bg, '#080c26', T.light ? .08 : .3)); sg.addColorStop(.6, mix(T.glow, '#1d1747', T.light ? .1 : .3)); sg.addColorStop(1, mix(T.glow, '#3a2858', T.light ? .16 : .38)); g.fillStyle = sg; g.fillRect(0, 0, W, H);
    if (!T.light) for (let i = 0, n = Math.round(W * H / 1800); i < n; i++) { const r = Math.random() * 1.2 + .2; g.fillStyle = `rgba(235,235,255,${Math.random() * .6 + .1})`; g.fillRect(Math.random() * W, Math.random() * H * .7, r, r); }
    const mx = W * .78, my = H * .17, mr = Math.max(14, u * 6.5), mg = g.createRadialGradient(mx, my, mr * .8, mx, my, mr * 4); mg.addColorStop(0, 'rgba(255,240,210,.22)'); mg.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = mg; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.fillStyle = '#f6ecd4'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.fillStyle = 'rgba(160,140,120,.25)'; [[-.3, -.2, .22], [.25, .1, .16], [-.05, .38, .12], [.35, -.35, .1]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); g.fill(); });
    sky = c;
    // hills: a strip twice the screen wide whose ends meet, so it can scroll forever
    const strip = (col, base, amp, seed, trees) => {
      const TW = Math.ceil(W * 1.5), cc = document.createElement('canvas'); cc.width = Math.round(TW * d); cc.height = Math.round(H * d); const q = cc.getContext('2d'); q.scale(d, d);
      q.fillStyle = col; q.beginPath(); q.moveTo(0, H);
      for (let x = 0; x <= TW; x += 4) { const a = x / TW * Math.PI * 2; q.lineTo(x, H * base - amp * H * (.5 * Math.sin(a * 2 + seed) + .3 * Math.sin(a * 5 + seed * 2) + .2 * Math.sin(a * 9 + seed * 3))); }
      q.lineTo(TW, H); q.closePath(); q.fill();
      if (trees) for (let x = 20; x < TW - 20; x += 40 + Math.random() * 70) { const a = x / TW * Math.PI * 2, gy = H * base - amp * H * (.5 * Math.sin(a * 2 + seed) + .3 * Math.sin(a * 5 + seed * 2) + .2 * Math.sin(a * 9 + seed * 3)), th = u * (5 + Math.random() * 6);
        q.fillRect(x - u * .35, gy - th, u * .7, th); q.beginPath(); q.ellipse(x, gy - th, u * (2.2 + Math.random() * 1.5), u * (2.6 + Math.random() * 2), 0, 0, 7); q.fill(); }
      return { c: cc, w: TW };
    };
    hills = T.light ? [strip(mix(T.bg, '#3a3f6a', .3), .78, .07, 1.3, false), strip(mix(T.bg, '#22264a', .48), .86, .05, 4.1, true)]
      : [strip(mix(T.glow, '#191c45', .45), .78, .07, 1.3, false), strip(mix(T.bg, '#10132f', .5), .86, .05, 4.1, true)];
    bugs = Array.from({ length: 7 }, () => ({ x: Math.random() * W, y: H * (.35 + Math.random() * .4), p: Math.random() * 7, s: .4 + Math.random() * .5 }));
  }
  cv.onResize = scene; sh.onTheme(() => { if (sky) scene(); });
  const addObs = x => { const prev = obs.length ? obs[obs.length - 1].gc : 45, gap = gapOf(), lo = gap / 2 + 9, hi = 100 - GROUND - gap / 2 - 7;
    const gc = clamp(prev + (Math.random() - .5) * 56, lo, hi), o = { x, gc, gap, passed: false, k: Math.random() * 9 };
    if (Math.random() < .32) o.spark = { y: gc + (Math.random() - .5) * gap * .4, taken: false };
    obs.push(o); };
  function reset() { y = 45; vy = 0; obs = []; dist = 0; score = 0; sparks = 0; trail = []; parts = []; boost = 0; ms = 0; for (let x = Wu + 22; x < Wu * 2.4; x += 56) addObs(x); }
  const flap = () => {
    if (state === 'ready') return start();
    if (state !== 'play') return;
    vy = FLAP; tone(600 + Math.random() * 60, .045, .05);
    for (let j = 0; j < 3; j++) parts.push({ x: fx - 1, y: y + 1, vx: -8 - Math.random() * 10, vy: 6 + Math.random() * 12, t: 0, max: .45, c: '#d8ff9a' });
  };
  function start() { reset(); state = 'play'; sh.hide(); vy = FLAP; tone(660, .06, .08); ctx.fb.tick(true); }
  function die() {
    if (state !== 'play') return; state = 'dead'; deadT = 0; flashT = .25; vy = Math.min(vy, -20);
    tone(180, .2, .22, 0, 'triangle'); tone(110, .35, .18, .1, 'triangle'); ctx.fb.haptic([30, 40, 20]);
    const rec = score > best; if (rec) { best = score; S.set('best', best); }
    S.set('games', S.get('games', 0) + 1); S.set('sparks', S.get('sparks', 0) + sparks);
    ctx.later(() => { if (state === 'dead') { state = 'over'; over(rec); } }, 900);
  }
  const pause = () => { if (state !== 'play') return; state = 'pause'; sh.show('', h('h2', 'Duraklatıldı'), rows([['Puan', n0(score)]]), playBtn('Devam et', resume), ghostBtn('Baştan başla', start), ghostBtn('Ana menü', ready)); };
  const resume = () => { if (state !== 'pause') return; state = 'play'; sh.hide(); vy = Math.min(vy, 0); ctx.fb.tick(); };
  function ready() {
    state = 'ready'; reset();
    sh.show('lite', h('h2', 'Ateşböceği'), h('p', 'Ekrana dokundukça kanat çırpar. Sazlarla sarmaşıkların arasından geç, parıltıları topla.'), playBtn('Uç', start), best ? h('p.ga-help', `Rekor ${n0(best)}`) : null);
  }
  function over(rec) {
    sh.show('', h('h2', 'Işık söndü'), h('div.ga-big', n0(score)), rec && score ? h('div.ga-rec', 'YENİ REKOR') : h('p.ga-help', `Rekor ${n0(best)}`),
      rows([['Parıltı', String(sparks)], ['Yol', `${n0(dist / 10)} m`], ['Süre', mmss(ms)]]), playBtn('Yeniden uç', start), ghostBtn('Kapat', ready));
  }
  sh.pauseB.onclick = () => { if (state === 'play') { pause(); ctx.fb.tick(); } else if (state === 'pause') resume(); };
  sh.autoPause(pause);
  sh.ov.addEventListener('pointerdown', e => { if (state === 'ready' && !e.target.closest('button')) { e.preventDefault(); start(); } });

  function draw() {
    const g = cv.g, W = cv.w, H = cv.h, floor = (100 - GROUND) * u;
    g.drawImage(sky, 0, 0, W, H);
    for (let i = 0; i < 2; i++) { const hl = hills[i], off = -((dist * u * (i ? .35 : .15)) % hl.w); g.drawImage(hl.c, off, 0, hl.w, H); g.drawImage(hl.c, off + hl.w, 0, hl.w, H); }
    for (const b of bugs) { const a = .25 + .25 * Math.sin(t * 2.4 + b.p), x = ((b.x - dist * u * .3 * b.s) % W + W) % W, yy = b.y + Math.sin(t * .9 + b.p) * u * 3; g.fillStyle = `rgba(220,255,140,${a})`; g.beginPath(); g.arc(x, yy, u * .45, 0, 7); g.fill(); }
    for (const o of obs) {
      const x = o.x * u; if (x > W + OW * u || x < -OW * u * 2) continue;
      reeds(g, x, OW * u, (o.gc - o.gap / 2) * u, (o.gc + o.gap / 2) * u, floor, t, o.k);
      if (o.spark && !o.spark.taken) { const sx = (o.x + OW / 2) * u, sy = o.spark.y * u, p = 1 + .15 * Math.sin(t * 6 + o.k), gr = g.createRadialGradient(sx, sy, 0, sx, sy, u * 4 * p);
        gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.25, 'rgba(140,230,255,.6)'); gr.addColorStop(1, 'rgba(140,230,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, u * 4 * p, 0, 7); g.fill(); }
    }
    const gg = g.createLinearGradient(0, floor, 0, H); gg.addColorStop(0, '#173d29'); gg.addColorStop(1, '#07150d'); g.fillStyle = gg; g.fillRect(0, floor, W, H - floor);
    g.strokeStyle = '#2f6e47'; g.lineWidth = Math.max(1, u * .35); g.lineCap = 'round'; g.beginPath();
    const step = u * 2.2, off = (dist * u) % step;
    for (let x = -off; x < W + step; x += step) { const k = Math.sin(x * .37 + Math.floor((x + dist * u) / step)), hgt = u * (1.6 + (k + 1) * .9); g.moveTo(x, floor + u * .6); g.lineTo(x + u * .5 + Math.sin(t * 2 + x) * u * .25, floor - hgt); }
    g.stroke();
    for (const p of trail) { const k = 1 - p.t / .7; g.fillStyle = `rgba(214,255,130,${.45 * k})`; g.beginPath(); g.arc(p.x * u, p.y * u, u * .55 * k, 0, 7); g.fill(); }
    for (const p of parts) { const k = 1 - p.t / p.max; g.globalAlpha = Math.max(0, k); g.fillStyle = p.c; g.beginPath(); g.arc(p.x * u, p.y * u, u * .5 * (.4 + k * .6), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const tilt = clamp(vy / 140, -.45, state === 'dead' || state === 'over' ? 1.4 : .8);
    firefly(g, fx * u, y * u, BODY * u, state === 'dead' || state === 'over' ? 0 : t, tilt, state === 'dead' || state === 'over' ? Math.max(.15, 1 - deadT) : .85 + .15 * Math.sin(t * 5) + boost);
    if (state !== 'ready') { const z = Math.max(26, u * 11); g.font = `800 ${z}px ${sh.font}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = z * .12; g.strokeStyle = 'rgba(8,10,30,.55)'; g.strokeText(String(score), W / 2, u * 6); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText(String(score), W / 2, u * 6); }
    if (flashT > 0) { g.fillStyle = `rgba(255,255,255,${flashT * 2})`; g.fillRect(0, 0, W, H); }
  }
  ctx.loop(dt => {
    if (!cv.w || !sky) return;
    t += dt; flashT = Math.max(0, flashT - dt); boost = Math.max(0, boost - dt * 1.5);
    if (state === 'ready') { y = 45 + Math.sin(t * 3) * 3.5; vy = Math.cos(t * 3) * 10; dist += 12 * dt; }
    else if (state === 'play') {
      ms += dt * 1000;
      vy = Math.min(VMAX, vy + GRAV * dt); y += vy * dt; if (y < BODY) { y = BODY; vy = Math.max(0, vy); }
      const sp = speed(); dist += sp * dt;
      for (const o of obs) o.x -= sp * dt;
      while (obs.length && obs[0].x < -OW * 2) obs.shift();
      { const last = obs[obs.length - 1]; if (!last || last.x < Wu + 10) addObs(last ? last.x + 52 + Math.random() * 10 : Wu + 20); }
      for (const o of obs) {
        if (!o.passed && o.x + OW < fx - HIT) { o.passed = true; score++; tone(880, .06, .1); tone(1320, .08, .08, .05); if (score % 10 === 0) { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .1, .1, .1 + i * .06)); ctx.fb.haptic(10); } }
        if (o.spark && !o.spark.taken && Math.hypot(o.x + OW / 2 - fx, o.spark.y - y) < HIT + 3.2) {
          o.spark.taken = true; sparks++; score++; boost = 1; [988, 1319, 1760].forEach((f, i) => tone(f, .07, .09, i * .05)); ctx.fb.haptic(8);
          for (let j = 0; j < 12; j++) { const a = Math.random() * 7; parts.push({ x: fx, y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, t: 0, max: .5, c: '#bfefff' }); }
        }
        const top = o.gc - o.gap / 2, bot = o.gc + o.gap / 2;
        if (fx + HIT > o.x && fx - HIT < o.x + OW) {   // circle against the two boxes
          const cx = clamp(fx, o.x, o.x + OW);
          if ((y < top + HIT && Math.hypot(fx - cx, y - Math.min(y, top)) < HIT) || (y > bot - HIT && Math.hypot(fx - cx, y - Math.max(y, bot)) < HIT)) { die(); break; }
        }
      }
      if (y > 100 - GROUND - HIT) { y = 100 - GROUND - HIT; die(); }
      if ((t * 30 | 0) !== ((t - dt) * 30 | 0)) trail.push({ x: fx - 1.5, y: y + .6, t: 0 });
    } else if (state === 'dead' || state === 'over') {
      deadT += dt; vy = Math.min(VMAX, vy + GRAV * dt); y = Math.min(100 - GROUND - BODY * .6, y + vy * dt);
    }
    for (const p of trail) { p.t += dt; if (state === 'play') p.x -= speed() * dt; } trail = trail.filter(p => p.t < .7);
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.t < p.max);
    sh.set('score', n0(score)); sh.set('best', n0(Math.max(best, score))); sh.set('spark', String(sparks));
    draw();
    return state !== 'pause' && !(state === 'over' && deadT > 2);
  }, { fps: 0 });
  cv.c.addEventListener('pointerdown', e => { e.preventDefault(); flap(); });
  keyboard(ctx, { Space: [flap], ArrowUp: [flap], KeyW: [flap], KeyP: [() => state === 'play' ? pause() : resume()], Enter: [() => { if (state === 'ready' || state === 'over') start(); else if (state === 'pause') resume(); }] });
  ctx.share = () => ({ value: `${n0(score)} puan`, sub: 'Ateşböceği', rows: [['Rekor', n0(best)], ['Parıltı', String(sparks)]], image: cv.c });
  requestAnimationFrame(() => { if (!sky && cv.w) scene(); ready(); });
}

export default {
  '14.01': { mount: blocks, noDock: false },
  '14.02': { mount: snake },
  '14.03': { mount: flyer, noDock: true },
};
