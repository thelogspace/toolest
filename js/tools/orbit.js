// 10.13 Üç cisim: the planar three-body problem, live. Velocity Verlet with G = 1, shorter steps on
// close encounters. Six starting sets: four known orbits (the figure eight of Chenciner & Montgomery,
// Lagrange's triangle, a hierarchical triple, a butterfly-like family) and random ones that are chaotic.
// Drag a body and let go to throw it; tap the empty sky to nudge the nearest one.
import { h, card, btn, css, canvasBox } from '../ui.js';

css('orbit', `
.tb-card{display:flex;flex-direction:column;gap:10px;padding:10px}
.tb-card .cv-wrap{position:relative;flex:1 1 auto;min-height:170px;aspect-ratio:auto!important;border-radius:18px;overflow:hidden;
  background:radial-gradient(ellipse at 50% 45%,#0b1020,#04050b 70%);touch-action:none;cursor:crosshair}
.tb-card canvas.cv{touch-action:none}
.tb-title{position:absolute;inset:12px 0 auto;text-align:center;pointer-events:none;color:#f7f6ff}
.tb-title small{display:block;font:600 10px var(--mono);letter-spacing:.2em;color:#afa1eb}
.tb-title b{display:block;font:400 clamp(20px,3.4vh,30px)/1.15 Georgia,'Times New Roman',serif;margin-top:3px}
.tb-hint{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:12.5px;color:#a1a6bd;pointer-events:none;transition:opacity .6s}
.tb-hint.off{opacity:0}
.tb-pill{all:unset;position:absolute;top:10px;height:30px;padding:0 11px;border-radius:15px;font:600 12px var(--font);color:#c9cbe0;
  background:rgba(18,21,32,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);cursor:pointer;display:flex;align-items:center;-webkit-tap-highlight-color:transparent}
.tb-pill:active{transform:scale(.94)}
.tb-pill.l{left:10px}.tb-pill.r{right:10px}
.tb-pill.on{color:#fff;box-shadow:inset 0 0 0 1.5px #ac9aff;background:rgba(40,34,80,.8)}
.tb-rail{flex:none;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.tb-rail button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px 5px;border-radius:13px;background:#0c0e18;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);font-size:11px;font-weight:600;color:#abb0c5;min-width:0;-webkit-tap-highlight-color:transparent;transition:box-shadow .2s,background .2s}
.tb-rail button:active{transform:scale(.95)}
.tb-rail button.on{background:#1a192f;box-shadow:inset 0 0 0 1.5px #ac9aff;color:#fff}
.tb-rail canvas{width:100%;height:clamp(30px,6.5vh,64px);display:block}
.tb-dock{display:grid;grid-template-columns:1fr 1fr 1.5fr 1.6fr;gap:8px;max-width:760px;margin:0 auto}
.tb-dock .btn{padding:0 6px;display:flex;align-items:center;justify-content:center}
.tb-dock .btn>span{display:inline-flex}
.tb-dock .btn svg{width:24px;height:24px;fill:currentColor}
@media (max-height:560px){.tb-rail{display:none}.tb-title{inset:8px 0 auto}}
`);

const TAU = 2 * Math.PI, COLORS = ['#ff864c', '#889aff', '#ffe4a3'], NAMES = ['Sarmal', 'Sekiz', 'Üçgen', 'İkili', 'Kelebek', 'Kaos'];
const body = (x, y, u, v, m = 1) => ({ x, y, u, v, m });
function center(a) {
  const M = a.reduce((s, p) => s + p.m, 0);
  for (const k of ['x', 'y', 'u', 'v']) { const mean = a.reduce((s, p) => s + p[k] * p.m, 0) / M; for (const p of a) p[k] -= mean; }
  return a;
}
function preset(i, rand = Math.random) {
  if (i === 1) return [body(.97000436, -.24308753, .466203685, .43236573), body(-.97000436, .24308753, .466203685, .43236573), body(0, 0, -.93240737, -.86473146)];
  if (i === 4 || i === 5) { const u = i === 4 ? .306893 : .25 + rand() * .38, v = i === 4 ? .125507 : .05 + rand() * .46; return [body(-1, 0, u, v), body(1, 0, u, v), body(0, 0, -2 * u, -2 * v)]; }
  if (i === 2) return [0, 1, 2].map(j => { const t = j * TAU / 3, x = Math.cos(t), y = Math.sin(t); return body(x, y, -y * .76, x * .76); });
  const r = i === 0 ? .395 : i === 3 ? .29 : .22 + rand() * .28, m = i === 0 ? 2 : i === 3 ? .6 : .45 + rand() * 3, R = 1.85,
    V = Math.sqrt((2 + m) / R) * (i === 3 ? .83 : 1), q = Math.sqrt(.5 / r) * (i === 3 ? 1 : -1);
  return center([body(-R, 0, 0, -V, m), body(r / 2, 0, 0, q), body(-r / 2, 0, 0, -q)]);
}
function kick(a, t) {
  for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) {
    const p = a[i], q = a[j], x = q.x - p.x, y = q.y - p.y, r = x * x + y * y + 1e-6, k = t / (r * Math.sqrt(r));
    p.u += x * k * q.m; p.v += y * k * q.m; q.u -= x * k * p.m; q.v -= y * k * p.m;
  }
}
// one sample = 0.012 time units, split into Verlet steps that shrink near close encounters
function step(a) {
  let left = .012;
  while (left > 1e-10) {
    let dt = Math.min(.002, left);
    for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) {
      const p = a[i], q = a[j], r = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + 1e-6;
      if (r < .16) dt = Math.min(dt, Math.max(.000005, .025 * Math.sqrt(r * Math.sqrt(r) / (p.m + q.m))));
    }
    kick(a, dt / 2); for (const p of a) { p.x += p.u * dt; p.y += p.v * dt; } kick(a, dt / 2); left -= dt;
  }
}
const glowCache = {};
function glow(color) { // the soft halo, drawn once per colour and reused
  if (glowCache[color]) return glowCache[color];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  l.addColorStop(0, 'white'); l.addColorStop(.11, color); l.addColorStop(.25, color + '77'); l.addColorStop(.55, color + '20'); l.addColorStop(1, color + '00');
  g.fillStyle = l; g.fillRect(0, 0, 128, 128); return (glowCache[color] = c);
}
function paths(g, a, T, X, Y, S, limit, mini) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const start = Math.max(0, T.length - limit), n = T.length - start;
  if (n > 1) for (let j = 0; j < 3; j++) {
    g.strokeStyle = COLORS[j];
    for (let k = 0; k < 18; k++) {
      const lo = start + Math.floor(k * (n - 1) / 18), hi = start + Math.floor((k + 1) * (n - 1) / 18);
      g.beginPath(); for (let z = lo; z <= hi; z++) { const [x, y] = T[z][j]; g.lineTo(X + x * S, Y + y * S); }
      const alpha = (k + 1) / 18;
      if (!mini) { g.lineWidth = 9; g.globalAlpha = .047 * alpha; g.stroke(); g.lineWidth = 4; g.globalAlpha = .13 * alpha; g.stroke(); }
      g.lineWidth = mini ? 2 : 1.65; g.globalAlpha = .8 * alpha; g.stroke();
    }
  }
  g.globalAlpha = 1;
  a.forEach((p, j) => { const r = mini ? 4 : 5.7 * Math.pow(p.m, .25), x = X + p.x * S, y = Y + p.y * S; g.drawImage(glow(COLORS[j]), x - r * 8, y - r * 8, r * 16, r * 16); g.beginPath(); g.arc(x, y, r * .78, 0, TAU); g.fillStyle = '#fff'; g.fill(); });
  g.restore();
}
const svgIcon = d => h('span', { html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` });
const PLAY = 'M6 3L21 12 6 21Z', PAUSE = 'M5 4h4v16H5zM15 4h4v16h-4z';
const TAILS = [[600, 'Uzun iz'], [120, 'Kısa iz'], [850, 'Tam iz']];

export default {
  'x10.13': { mount(ctx) {
    ctx.fit = true;
    const S = ctx.store, cv = canvasBox(ctx, 1, '', 2);
    let b, seed, trail = [], scale = 100, drag = null, paused = false, auto = false, age = 0, rate = 1, tick = 0, stars = null;
    let tailI = Math.max(0, TAILS.findIndex(t => t[0] === S.get('tail', 600)));
    const titleB = h('b'), hint = h('div.tb-hint', 'Cismi sürükleyip bırak ya da boşluğa dokun');
    const tailBtn = h('button.tb-pill.l', { type: 'button' }, TAILS[tailI][1]);
    const autoBtn = h('button.tb-pill.r', { type: 'button', 'aria-pressed': 'false' }, 'Oto');
    cv.wrap.append(h('div.tb-title', h('small', 'ÜÇ CİSİM PROBLEMİ'), titleB), hint, tailBtn, autoBtn);
    const rail = h('div.tb-rail');
    const cxy = () => [cv.w / 2, cv.h / 2 + 22];
    const fit = () => {
      const W = cv.w, H = cv.h - 60; let s = Infinity;
      for (let z = trail.length - 1; z >= 0; z -= 6) for (const [x, y] of trail[z]) s = Math.min(s, (W * .43) / Math.max(.85, Math.abs(x)), Math.max(20, H * .43) / Math.max(.85, Math.abs(y)));
      return isFinite(s) ? s : 100;
    };
    const sample = () => { step(b); trail.push(b.map(p => [p.x, p.y])); if (trail.length > 850) trail.shift(); };
    const playBtn = btn('', () => setPaused(!paused), 'primary'); playBtn.setAttribute('aria-label', 'Duraklat');
    const setPaused = v => { paused = v; playBtn.replaceChildren(svgIcon(v ? PLAY : PAUSE)); playBtn.setAttribute('aria-label', v ? 'Oynat' : 'Duraklat'); ctx.fb.tick(); };
    function load(i, repeat = false) {
      if (!repeat) {
        const a = preset(i);
        if (i === 6) { const t = Math.random() * TAU, c = Math.cos(t), s = Math.sin(t); for (const p of a) { [p.x, p.y] = [p.x * c - p.y * s, p.x * s + p.y * c]; [p.u, p.v] = [p.u * c - p.v * s, p.u * s + p.v * c]; } a[2].v += .5 * (Math.random() - .5); center(a); }
        seed = { a, i, title: i < 6 ? NAMES[i] : 'Keşif ' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0') };
      }
      b = seed.a.map(p => ({ ...p })); age = tick = 0; trail = []; drag = null;
      for (let k = 0; k < (seed.i === 5 ? 85 : 550); k++) sample();
      titleB.textContent = seed.title; [...rail.children].forEach((el, j) => el.classList.toggle('on', seed.i === j));
      scale = fit(); if (paused) setPaused(false);
    }
    // the six starting sets as small previews, drawn after the page has opened
    NAMES.forEach((name, i) => {
      const c = h('canvas', { width: 180, height: 120 }), el = h('button', { type: 'button', 'aria-label': name }, c, name);
      el.onclick = () => { load(i); ctx.fb.tick(true); }; rail.append(el);
      setTimeout(() => {
        const a = preset(i), T = []; for (let z = 0; z < (i === 5 ? 180 : 540); z++) { step(a); T.push(a.map(p => [p.x, p.y])); }
        let s = Infinity; for (const f of T) for (const [x, y] of f) s = Math.min(s, 80 / Math.abs(x), 50 / Math.abs(y));
        paths(c.getContext('2d'), a, T, 90, 60, s, 650, true);
      }, 450 + i * 40);
    });
    cv.onResize = () => {
      const W = cv.w, H = cv.h, n = Math.round(W * H / 2100), off = document.createElement('canvas'), d = cv.dpr; off.width = W * d; off.height = H * d;
      const g = off.getContext('2d'); g.scale(d, d); g.fillStyle = '#c4cfff';
      for (let k = 0; k < n; k++) { g.globalAlpha = Math.random() * .5; const r = Math.random() * 1.35; g.fillRect(Math.random() * W, Math.random() * H, r, r); }
      stars = off; scale = fit();
    };
    ctx.loop(dt => {
      if (!cv.w || !b) return;
      if (!paused && !drag) {
        age += dt; tick += dt * rate * 65;
        const t0 = performance.now(); while (tick >= 1 && performance.now() - t0 < 9) { sample(); tick--; } if (tick > 3) tick = 3; // never let a close encounter stall a frame
        if (auto && age > 15) load(6);
        scale += (fit() - scale) * .08;
      }
      const g = cv.g, [cx, cy] = cxy(); g.clearRect(0, 0, cv.w, cv.h); if (stars) g.drawImage(stars, 0, 0, cv.w, cv.h);
      paths(g, b, trail, cx, cy, scale, TAILS[tailI][0], false);
    });
    const ptr = e => { const r = cv.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.c.addEventListener('pointerdown', e => {
      if (drag) return; cv.c.setPointerCapture(e.pointerId); const [x, y] = ptr(e), [cx, cy] = cxy();
      const dist = p => Math.hypot(x - cx - p.x * scale, y - cy - p.y * scale), p = b.reduce((a, q) => dist(q) < dist(a) ? q : a);
      drag = { id: e.pointerId, p, x, y, t: e.timeStamp, hit: dist(p) < 36, u: 0, v: 0, moved: false };
      if (drag.hit) ctx.fb.press && ctx.fb.press();
    });
    cv.c.addEventListener('pointermove', e => {
      const a = drag; if (!a || a.id !== e.pointerId || !a.hit) return;
      const [x, y] = ptr(e), [cx, cy] = cxy(), dt = Math.max(8, e.timeStamp - a.t);
      if (!a.moved && Math.hypot(x - a.x, y - a.y) < 3) return;
      a.moved = true; a.u = (x - a.x) * 1000 / dt / scale; a.v = (y - a.y) * 1000 / dt / scale; a.x = x; a.y = y; a.t = e.timeStamp; a.p.x = (x - cx) / scale; a.p.y = (y - cy) / scale;
    });
    cv.c.addEventListener('pointerup', e => {
      const a = drag; if (!a || a.id !== e.pointerId) return; const p = a.p, [cx, cy] = cxy();
      if (a.moved) { const k = e.timeStamp - a.t > 90 ? 0 : Math.min(.55, 2.2 / (Math.hypot(a.u, a.v) || 1)); p.u = a.u * k; p.v = a.v * k; }
      else { const x = (a.x - cx) / scale - p.x, y = (a.y - cy) / scale - p.y, r = Math.hypot(x, y); if (r > .01) { p.u += .32 * x / r; p.v += .32 * y / r; } else p.v += .3; }
      center(b); drag = null; trail = [b.map(q => [q.x, q.y])]; age = 0; titleB.textContent = 'Serbest uçuş'; hint.classList.add('off');
      [...rail.children].forEach(el => el.classList.remove('on')); if (paused) setPaused(false); ctx.fb.tick(true);
    });
    cv.c.addEventListener('pointercancel', () => { if (drag && drag.moved) center(b); drag = null; });
    tailBtn.onclick = () => { tailI = (tailI + 1) % TAILS.length; tailBtn.textContent = TAILS[tailI][1]; S.set('tail', TAILS[tailI][0]); ctx.fb.tick(); };
    autoBtn.onclick = () => { auto = !auto; age = 0; autoBtn.classList.toggle('on', auto); autoBtn.setAttribute('aria-pressed', String(auto)); if (auto && paused) setPaused(false); ctx.fb.tick(); };
    const speedBtn = btn('1×', () => { rate = rate === 2 ? .25 : rate * 2; speedBtn.textContent = String(rate).replace('.', ',') + '×'; ctx.fb.tick(); }, 'ghost');
    const resetBtn = btn('', () => { load(0, true); ctx.fb.tick(true); }, 'ghost'); resetBtn.append(svgIcon('M4 10a8 8 0 1 1 1 7M4 4v6h6')); resetBtn.setAttribute('aria-label', 'Baştan');
    resetBtn.querySelector('svg').style.cssText = 'fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round';
    const mixBtn = btn('Karıştır', () => { load(6); ctx.fb.tick(true); }, 'ghost');
    const main = card(cv.wrap, rail); main.classList.add('tb-card', 'grow');
    ctx.el.append(main);
    ctx.dock(h('div.tb-dock', resetBtn, speedBtn, playBtn, mixBtn));
    playBtn.replaceChildren(svgIcon(PAUSE));
    load(0);
    ctx.share = () => ({ value: seed ? titleB.textContent : '', sub: 'Üç cisim problemi', rows: [['Hız', speedBtn.textContent], ['İz', TAILS[tailI][1]]], image: cv.c });
  } },
};
