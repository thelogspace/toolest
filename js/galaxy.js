// Galaxy Engine — decorative Milky-Way-shaped tool galaxy (NOT an astronomical map).
// Layer 0: sky sphere · Layer 1: spiral disk (piecewise-affine texture + dust + stars) · Layer 2: systems & planets.
import { SYSTEMS } from './registry.js';

const TAU = Math.PI * 2, R = 1000, ARMS = 4, ARM_B = 1 / Math.tan(16 * Math.PI / 180);

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
  outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  inOutQuint: t => t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2,
};

export function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s * 100, l * 100];
}
export const hsl = (h, s, l, a = 1) => `hsla(${(h % 360 + 360) % 360},${clamp(s, 0, 100)}%,${clamp(l, 0, 100)}%,${a})`;

function glowSprite(rgb, size = 64, hot = .5) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
  const [R_, G_, B_] = rgb;
  grd.addColorStop(0, `rgba(255,255,255,${hot})`);
  grd.addColorStop(.12, `rgba(${R_},${G_},${B_},.9)`);
  grd.addColorStop(.35, `rgba(${R_},${G_},${B_},.25)`);
  grd.addColorStop(1, `rgba(${R_},${G_},${B_},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size); return c;
}
function softSprite(rgba, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, rgba); grd.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = grd; g.fillRect(0, 0, size, size); return c;
}

const armAngle = (r, k) => k * TAU / ARMS + Math.log(Math.max(r, 40) / 60) * ARM_B;

const QUALITY = {
  eco:      { dpr: 1,   stars: 1800, sky: 700,  gas: 420,  dust: 300 },
  balanced: { dpr: 1.5, stars: 3400, sky: 1200, gas: 760,  dust: 560 },
  ultra:    { dpr: 2,   stars: 5200, sky: 1800, gas: 1100, dust: 820 },
};

export class Galaxy {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.mode = 'galaxy'; this.focused = -1; this.running = false; this.time = 0; this.timeScale = 1;
    this.cam = { tx: 0, ty: 0, tz: 0, yaw: .6, pitch: .95, dist: 9000, fov: 60 };
    this.goal = { ...this.cam, dist: 7200, pitch: .95 };
    this.tween = null; this.stiff = 3.2; this.yawVel = 0; this.idle = 0; this.interacting = false;
    this.hits = []; this.planetScreen = new Map(); this.hover = null;
    this.selectRing = null; // {id, t0}
    this.systems = SYSTEMS.map((s, i) => {
      const r = 400 + 520 * (i / 12), k = (i * 3) % ARMS, th = armAngle(r, k) + .12;
      return { ...s, i, x: Math.cos(th) * r, y: 0, z: Math.sin(th) * r, rgb: hexRgb(s.color), hsl: rgbHsl(hexRgb(s.color)), planets: [] };
    });
    this.fps = { acc: 0, n: 0, auto: true };
    this.setQuality('balanced');
    this._bindGestures();
    new ResizeObserver(() => this.resize()).observe(document.documentElement);
    this.resize();
  }

  setQuality(q) {
    this.fps.auto = q === 'auto';
    this.qname = q === 'auto' ? (this.qname && this.qname !== 'auto' ? this.qname : 'balanced') : q;
    this.q = QUALITY[this.qname];
    this._generate(); this.resize();
  }

  setTools(bySystem) {
    this.systems.forEach((s, i) => {
      const list = bySystem[i] || [];
      const rnd = mulberry32(100 + i);
      s.planets = list.map((tool, k) => {
        const [h, sat, l] = s.hsl, hv = h + (rnd() - .5) * 60;
        return {
          tool, k, orbit: 15 + k * 8.4 + rnd() * 2, a0: rnd() * TAU, speed: .55 / Math.sqrt(15 + k * 8.4) * (rnd() > .85 ? -1 : 1),
          radius: 1.1 + rnd() * 1.3 + (k % 4 === 2 ? .6 : 0), ring: rnd() > .78,
          light: hsl(hv + 10, sat * .8, Math.min(88, l + 18)), base: hsl(hv, sat * .9, l * .62), dark: hsl(hv - 20, sat * .6, 8),
          atm: hsl(hv, 90, 70, .45), x: 0, y: 0, z: 0,
        };
      });
    });
  }

  _generate() {
    const rnd = mulberry32(1337), gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd()); };
    const N = this.q.stars;
    this.stars = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), b: new Float32Array(N), s: new Float32Array(N), c: new Uint8Array(N), p: new Float32Array(N) };
    const S = this.stars;
    for (let i = 0; i < N; i++) {
      const u = rnd(); let x, y, z, c;
      if (u < .22) { // bulge (slightly barred)
        const r = Math.abs(gauss()) * 150, th = rnd() * TAU;
        x = Math.cos(th) * r * 1.35; z = Math.sin(th) * r * .8; y = gauss() * 55 * Math.exp(-r / 260); c = rnd() < .7 ? 0 : 1;
        const rot = .5; [x, z] = [x * Math.cos(rot) - z * Math.sin(rot), x * Math.sin(rot) + z * Math.cos(rot)];
      } else if (u < .85) { // arms
        const r = 70 + Math.pow(rnd(), .75) * 930, k = Math.floor(rnd() * ARMS), th = armAngle(r, k) + gauss() * (.16 + 40 / r);
        const rr = r + gauss() * 22; x = Math.cos(th) * rr; z = Math.sin(th) * rr; y = gauss() * (10 + 22 * (1 - r / R)); c = rnd() < .75 ? 2 : rnd() < .5 ? 3 : 4;
      } else { // thin disk field
        const r = Math.sqrt(rnd()) * R * 1.05, th = rnd() * TAU; x = Math.cos(th) * r; z = Math.sin(th) * r; y = gauss() * 26; c = rnd() < .5 ? 2 : 1;
      }
      S.x[i] = x; S.y[i] = y; S.z[i] = z; S.c[i] = c;
      S.b[i] = Math.pow(rnd(), 2.6) * .9 + .1; S.s[i] = 1 + Math.pow(rnd(), 6) * 4; S.p[i] = rnd() * TAU;
    }
    // sky sphere (layer 0) — direction only, no parallax
    const M = this.q.sky; this.sky = new Float32Array(M * 4);
    for (let i = 0; i < M; i++) {
      const zz = rnd() * 2 - 1, th = rnd() * TAU, rr = Math.sqrt(1 - zz * zz);
      this.sky.set([Math.cos(th) * rr, zz, Math.sin(th) * rr, Math.pow(rnd(), 3) * .8 + .08], i * 4);
    }
    this.palette = ['#ffd7a8', '#ffe9cf', '#d6e4ff', '#ffffff', '#ffb9b0'];
    this.starSprite = this.palette.map(c => glowSprite(hexRgb(c), 32, .9));
    this.sysSprites = this.systems.map(s => glowSprite(s.rgb, 96, .85));
    this.coreSprite = glowSprite([255, 200, 140], 256, .55);
    this._texture(rnd, gauss);
  }

  _texture(rnd, gauss) {
    // Layer 1 as 3D soft particles: perspective-correct by construction, no seams.
    const q = this.q, NG = q.gas, ND = q.dust;
    const G = this.gas = { x: new Float32Array(NG), y: new Float32Array(NG), z: new Float32Array(NG), s: new Float32Array(NG), k: new Uint8Array(NG) };
    for (let i = 0; i < NG; i++) {
      const u = rnd(); let x, z, y = gauss() * 8, sz, k;
      if (u < .72) { const r = 60 + Math.pow(rnd(), .8) * 960, a = Math.floor(rnd() * ARMS), th = armAngle(r, a) + gauss() * (.12 + 28 / r); x = Math.cos(th) * r; z = Math.sin(th) * r; sz = (45 + rnd() * 70) * (1.25 - r / R * .5); k = rnd() < .08 ? 2 : rnd() < .55 ? 0 : 1; }
      else if (u < .88) { const r = Math.sqrt(rnd()) * R, th = rnd() * TAU; x = Math.cos(th) * r; z = Math.sin(th) * r; sz = 110 + rnd() * 80; k = 1; }
      else { const r = Math.abs(gauss()) * 160, th = rnd() * TAU; x = Math.cos(th) * r * 1.3; z = Math.sin(th) * r * .85; y = gauss() * 30; sz = 70 + rnd() * 90; k = 3; }
      G.x[i] = x; G.y[i] = y; G.z[i] = z; G.s[i] = sz; G.k[i] = k;
    }
    const D = this.dust = { x: new Float32Array(ND), y: new Float32Array(ND), z: new Float32Array(ND), s: new Float32Array(ND) };
    for (let i = 0; i < ND; i++) {
      const r = 120 + Math.pow(rnd(), .9) * 800, a = Math.floor(rnd() * ARMS), th = armAngle(r, a) - .17 + gauss() * .05;
      D.x[i] = Math.cos(th) * r; D.z[i] = Math.sin(th) * r; D.y[i] = gauss() * 4; D.s[i] = 22 + rnd() * 34;
    }
    this.gasSprites = [softSprite('rgba(95,130,255,.13)'), softSprite('rgba(185,200,255,.075)'), softSprite('rgba(255,100,170,.34)'), softSprite('rgba(255,185,125,.16)')];
    this.dustSprite = softSprite('rgba(0,0,0,.2)');
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.W = innerWidth; this.H = innerHeight; this.dpr = dpr;
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    if (!this.layer) { this.layer = document.createElement('canvas'); this.lctx = this.layer.getContext('2d'); }
    this.layer.width = this.canvas.width; this.layer.height = this.canvas.height;
    if (!this.running) this.render(0);
  }

  // ——— camera ———
  flyTo(to, dur, fn = ease.inOutCubic) {
    const from = { ...this.cam };
    this.goal = { ...this.goal, ...to };
    let dy = (this.goal.yaw - from.yaw) % TAU; if (dy > Math.PI) dy -= TAU; if (dy < -Math.PI) dy += TAU; this.goal.yaw = from.yaw + dy;
    this.tween = dur ? { from, to: { ...this.goal }, t0: performance.now(), dur, fn } : null;
    return new Promise(res => { if (!dur) return res(); this.tween.res = res; });
  }
  fitDist() { const F = (this.H / 2) / Math.tan(30 * Math.PI / 180); return Math.max(R * 2.0 * F / this.W, R * 1.65 * F / this.H, 1500); }
  galaxyView(dur = 1300) { this.mode = 'galaxy'; this.focused = -1; return this.flyTo({ tx: 0, ty: 0, tz: 0, dist: this.fitDist(), pitch: .9, fov: 60 }, dur); }
  focusSystem(i, dur = 1400) {
    const s = this.systems[i]; this.mode = 'system'; this.focused = i;
    const span = s.planets.length ? s.planets[s.planets.length - 1].orbit : 60;
    const dist = span * 2.35 * Math.max(1, this.H / this.W * .78);
    return this.flyTo({ tx: s.x, ty: 0, tz: s.z, dist, pitch: .98, fov: 60 }, dur);
  }
  snapshot() { return { cam: { ...this.cam }, goal: { ...this.goal }, mode: this.mode, focused: this.focused }; }
  restore(st) { this.cam = { ...st.cam }; this.goal = { ...st.goal }; this.mode = st.mode; this.focused = st.focused; this.tween = null; }

  _updateCam(dt, now) {
    const c = this.cam;
    if (this.tween) {
      const tw = this.tween, p = clamp((now - tw.t0) / tw.dur, 0, 1), e = tw.fn(p);
      for (const k of ['tx', 'ty', 'tz', 'yaw', 'pitch', 'fov']) c[k] = lerp(tw.from[k], tw.to[k], e);
      c.dist = Math.exp(lerp(Math.log(tw.from.dist), Math.log(tw.to.dist), e));
      if (p >= 1) { this.tween = null; tw.res && tw.res(); }
      return;
    }
    if (!this.interacting) {
      this.goal.yaw += this.yawVel * dt; this.yawVel *= Math.exp(-dt * 2.6);
      this.idle += dt;
      if (this.idle > 2.5 && this.mode === 'galaxy') this.goal.yaw += dt * .025;
    }
    const k = 1 - Math.exp(-dt * this.stiff);
    for (const key of ['tx', 'ty', 'tz', 'yaw', 'pitch', 'fov']) c[key] += (this.goal[key] - c[key]) * k;
    c.dist = Math.exp(Math.log(c.dist) + (Math.log(this.goal.dist) - Math.log(c.dist)) * k);
  }

  _basis() {
    const c = this.cam, cp = Math.cos(c.pitch);
    const px = c.tx + c.dist * cp * Math.sin(c.yaw), py = c.ty + c.dist * Math.sin(c.pitch), pz = c.tz + c.dist * cp * Math.cos(c.yaw);
    let fx = c.tx - px, fy = c.ty - py, fz = c.tz - pz; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; // cross(f, up)
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy; // cross(r, f)
    const F = (this.H / 2) / Math.tan(c.fov * Math.PI / 360);
    this.B = { px, py, pz, fx, fy, fz, rx, rz, ux, uy, uz, F, cx: this.W / 2, cy: this.H / 2, near: Math.max(.05, c.dist * .002) };
    return this.B;
  }
  project(x, y, z, out = {}) {
    const b = this.B, dx = x - b.px, dy = y - b.py, dz = z - b.pz, zc = dx * b.fx + dy * b.fy + dz * b.fz;
    if (zc < b.near) return null;
    const s = b.F / zc; out.x = b.cx + (dx * b.rx + dz * b.rz) * s; out.y = b.cy - (dx * b.ux + dy * b.uy + dz * b.uz) * s; out.s = s; out.z = zc; return out;
  }

  // ——— loop ———
  start() { if (this.running) return; this.running = true; this.last = performance.now(); const f = now => { if (!this.running) return; this.frame(now); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  stop() { this.running = false; }
  frame(now) {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    if (this.fps.auto) { this.fps.acc += dt; this.fps.n++; if (this.fps.n === 90) { const avg = this.fps.acc / 90; if (avg > .024 && this.qname !== 'eco') { this.qname = this.qname === 'ultra' ? 'balanced' : 'eco'; this.q = QUALITY[this.qname]; this._generate(); this.resize(); } this.fps.acc = 0; this.fps.n = 0; } }
    this.time += dt * this.timeScale; this._updateCam(dt, now); this.render(now);
    this.onFrame && this.onFrame(now, dt);
  }

  render(now) {
    const g = this.ctx, W = this.W, H = this.H, b = this._basis(), c = this.cam, t = this.time;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const bg = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.max(W, H) * .8);
    bg.addColorStop(0, '#0a0f1f'); bg.addColorStop(1, '#03050a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';

    // Layer 0: sky sphere
    const sky = this.sky; g.fillStyle = '#cfd9ff';
    for (let i = 0; i < sky.length; i += 4) {
      const dx = sky[i], dy = sky[i + 1], dz = sky[i + 2], zc = dx * b.fx + dy * b.fy + dz * b.fz; if (zc < .05) continue;
      const x = b.cx + (dx * b.rx + dz * b.rz) / zc * b.F, y = b.cy - (dx * b.ux + dy * b.uy + dz * b.uz) / zc * b.F;
      if (x < 0 || y < 0 || x > W || y > H) continue;
      g.globalAlpha = sky[i + 3] * (.75 + .25 * Math.sin(t * 1.3 + i)); const sz = sky[i + 3] > .6 ? 1.6 : 1; g.fillRect(x, y, sz, sz);
    }

    // Layer 1: gas + dust (offscreen layer, composited additively)
    const texA = clamp((c.dist - 40) / 600, .35, 1) * (1 - clamp((c.fov - 75) / 30, 0, .8));
    if (texA > .01) {
      const L = this.layer, lg = this.lctx, squash = Math.max(.22, Math.abs(b.fy));
      lg.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, W, H);
      lg.globalCompositeOperation = 'lighter';
      const G = this.gas, sp = this.gasSprites, n = G.x.length;
      for (let i = 0; i < n; i++) {
        const dx = G.x[i] - b.px, dy = G.y[i] - b.py, dz = G.z[i] - b.pz, zc = dx * b.fx + dy * b.fy + dz * b.fz;
        if (zc < b.near * 6) continue;
        const s = b.F / zc, r = G.s[i] * s; if (r < .8 || r > W * 2.5) continue;
        const x = b.cx + (dx * b.rx + dz * b.rz) * s, y = b.cy - (dx * b.ux + dy * b.uy + dz * b.uz) * s, ry = r * squash;
        if (x + r < 0 || x - r > W || y + ry < 0 || y - ry > H) continue;
        lg.globalAlpha = r > W * .8 ? clamp(1 - (r - W * .8) / W, 0, 1) : 1;
        lg.drawImage(sp[G.k[i]], x - r, y - ry, r * 2, ry * 2);
      }
      lg.globalCompositeOperation = 'destination-out'; lg.globalAlpha = 1;
      const Dd = this.dust, ds = this.dustSprite, nd = Dd.x.length;
      for (let i = 0; i < nd; i++) {
        const dx = Dd.x[i] - b.px, dy = Dd.y[i] - b.py, dz = Dd.z[i] - b.pz, zc = dx * b.fx + dy * b.fy + dz * b.fz;
        if (zc < b.near * 6) continue;
        const s = b.F / zc, r = Dd.s[i] * s; if (r < .8 || r > W * 2) continue;
        const x = b.cx + (dx * b.rx + dz * b.rz) * s, y = b.cy - (dx * b.ux + dy * b.uy + dz * b.uz) * s, ry = r * squash;
        if (x + r < 0 || x - r > W || y + ry < 0 || y - ry > H) continue;
        lg.drawImage(ds, x - r, y - ry, r * 2, ry * 2);
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = texA; g.drawImage(L, 0, 0);
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    // core glow
    const core = this.project(0, 0, 0, {});
    if (core) { const sz = clamp(430 * core.s, 30, Math.max(W, H) * .7); g.globalAlpha = .42 * (this.mode === 'galaxy' ? 1 : .55); g.drawImage(this.coreSprite, core.x - sz, core.y - sz * .8, sz * 2, sz * 1.6); }

    // stars
    const S = this.stars, N = S.x.length, spr = this.starSprite;
    for (let i = 0; i < N; i++) {
      const dx = S.x[i] - b.px, dy = S.y[i] - b.py, dz = S.z[i] - b.pz, zc = dx * b.fx + dy * b.fy + dz * b.fz;
      if (zc < b.near * 4) continue;
      const s = b.F / zc, x = b.cx + (dx * b.rx + dz * b.rz) * s; if (x < -10 || x > W + 10) continue;
      const y = b.cy - (dx * b.ux + dy * b.uy + dz * b.uz) * s; if (y < -10 || y > H + 10) continue;
      const tw = S.b[i] * (.82 + .18 * Math.sin(t * 2 + S.p[i]));
      const sz = clamp(S.s[i] * s * 1.6, .55, 5);
      if (S.s[i] > 2.4 || sz > 2.2) { const q = sz * 3.2; g.globalAlpha = tw; g.drawImage(spr[S.c[i]], x - q, y - q, q * 2, q * 2); }
      else { g.globalAlpha = tw * clamp(sz, .35, 1); g.fillStyle = this.palette[S.c[i]]; g.fillRect(x - sz / 2, y - sz / 2, sz, sz); }
    }

    // Layer 2: systems
    this.hits.length = 0; this.planetScreen.clear();
    const sys = this.systems, o = {};
    const focus = this.focused, sysAlphaFar = this.mode === 'galaxy' ? 1 : .55;
    for (const s of sys) {
      const p = this.project(s.x, s.y, s.z, o); if (!p) continue;
      const isF = s.i === focus, pulse = 1 + .08 * Math.sin(t * 2.2 + s.i);
      const sz = clamp(34 * p.s, 13, isF ? 90 : 46) * pulse * (isF ? 1.25 : 1);
      if (!isF && this.mode === 'galaxy') { g.globalCompositeOperation = 'source-over'; g.globalAlpha = .55; g.strokeStyle = s.color; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, sz * .55 + 3 * pulse, 0, TAU); g.stroke(); g.globalCompositeOperation = 'lighter'; }
      g.globalAlpha = isF ? 1 : sysAlphaFar; g.drawImage(this.sysSprites[s.i], p.x - sz, p.y - sz, sz * 2, sz * 2);
      if (!isF) { this.hits.push({ type: 'system', i: s.i, x: p.x, y: p.y, r: Math.max(26, sz * .8) }); s.sx = p.x; s.sy = p.y; }
    }

    // focused system: orbits + planets
    const fadeP = focus >= 0 ? clamp((900 - c.dist) / 500, 0, 1) : 0;
    if (focus >= 0 && fadeP > 0) {
      const s = sys[focus], star = this.project(s.x, 0, s.z, {}), list = [];
      g.globalCompositeOperation = 'source-over';
      for (const pl of s.planets) {
        // orbit ellipse
        g.beginPath(); let first = true;
        for (let k = 0; k <= 72; k++) {
          const a = k / 72 * TAU, pp = this.project(s.x + Math.cos(a) * pl.orbit, 0, s.z + Math.sin(a) * pl.orbit, o);
          if (!pp) { first = true; continue; } first ? g.moveTo(pp.x, pp.y) : g.lineTo(pp.x, pp.y); first = false;
        }
        const hot = this.hover === pl.tool.id;
        g.globalAlpha = fadeP * (hot ? .55 : .16); g.strokeStyle = s.color; g.lineWidth = hot ? 1.4 : 1; g.stroke();
        const ang = pl.a0 + t * pl.speed;
        pl.x = s.x + Math.cos(ang) * pl.orbit; pl.y = 0; pl.z = s.z + Math.sin(ang) * pl.orbit;
        const pp = this.project(pl.x, pl.y, pl.z, {}); if (pp) list.push([pl, pp]);
      }
      list.sort((a, b) => b[1].z - a[1].z);
      for (const [pl, pp] of list) this._planet(g, pl, pp, star, fadeP, s);
      // labels
      g.globalAlpha = fadeP * clamp((520 - c.dist) / 220, 0, 1);
      if (g.globalAlpha > 0) {
        g.font = '600 11.5px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; g.textBaseline = 'middle';
        // greedy label placement: nearest planets first, right side → left side → hidden (hovered always shown)
        const placed = [], baseA = g.globalAlpha, hit = (a) => placed.some(b => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y);
        for (const [pl, pp] of [...list].reverse()) {
          const r = Math.max(4, pl.radius * pp.s), w = Math.max(g.measureText(pl.tool.name).width, 34), hot = this.hover === pl.tool.id;
          const right = { x: pp.x + r + 6, y: pp.y - 9, w: w + 4, h: 26 }, left = { x: pp.x - r - 10 - w, y: pp.y - 9, w: w + 4, h: 26 };
          let box = right.x + right.w < this.W - 4 && !hit(right) ? right : left.x > 4 && !hit(left) ? left : null;
          if (!box && hot) box = right.x + right.w < this.W - 4 ? right : left; if (!box) continue; placed.push(box);
          const tx = box === right ? pp.x + r + 8 : pp.x - r - 8, al = box === right ? 'left' : 'right'; g.textAlign = al;
          g.fillStyle = 'rgba(232,238,252,.95)'; g.strokeStyle = 'rgba(3,5,10,.85)'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(pl.tool.name, tx, pp.y - 1); g.fillText(pl.tool.name, tx, pp.y - 1);
          g.fillStyle = s.color; g.globalAlpha = baseA * .8; g.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace'; g.fillText(pl.tool.id, tx, pp.y + 11);
          g.globalAlpha = baseA; g.font = '600 11.5px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
        }
        g.textAlign = 'left';
      }
      g.globalCompositeOperation = 'lighter';
    }

    // system labels (galaxy scale)
    g.globalCompositeOperation = 'source-over';
    const fd = this.fitDist(), la = this.mode === 'galaxy' ? clamp((fd * 1.5 - c.dist) / (fd * .4), 0, 1) : .5;
    if (la > 0) {
      g.textBaseline = 'middle';
      for (const s of sys) {
        if (s.i === focus) continue; const p = this.project(s.x, s.y, s.z, o); if (!p) continue;
        g.globalAlpha = la * (this.mode === 'galaxy' ? 1 : .7);
        g.font = '700 10px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; g.fillStyle = s.color; g.strokeStyle = 'rgba(3,5,10,.8)'; g.lineWidth = 3; g.lineJoin = 'round';
        const t1 = `${s.code}  ${s.name.toUpperCase()}`, flip = p.x + 14 + g.measureText(t1).width > this.W - 6, lx = flip ? p.x - 14 : p.x + 14; g.textAlign = flip ? 'right' : 'left';
        g.strokeText(t1, lx, p.y - 5); g.fillText(t1, lx, p.y - 5);
        g.font = '500 10px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; g.fillStyle = 'rgba(210,218,240,.85)';
        g.strokeText(s.tr, lx, p.y + 8); g.fillText(s.tr, lx, p.y + 8); g.textAlign = 'left';
      }
    }
    // selection reticle
    if (this.selectRing) this._reticle(g, now);
    g.globalAlpha = 1;
  }

  _planet(g, pl, pp, star, a, s) {
    const r = Math.max(3.5, pl.radius * pp.s);
    let lx = star ? star.x - pp.x : 0, ly = star ? star.y - pp.y : -1; const ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll;
    g.globalAlpha = a;
    // atmosphere glow
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(pp.x, pp.y, r * .8, pp.x, pp.y, r * 2.1);
    halo.addColorStop(0, pl.atm); halo.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = halo; g.beginPath(); g.arc(pp.x, pp.y, r * 2.1, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    if (pl.ring) this._ring(g, pp, r, pl, true);
    const grd = g.createRadialGradient(pp.x + lx * r * .5, pp.y + ly * r * .5, r * .05, pp.x, pp.y, r * 1.05);
    grd.addColorStop(0, pl.light); grd.addColorStop(.45, pl.base); grd.addColorStop(1, pl.dark);
    g.fillStyle = grd; g.beginPath(); g.arc(pp.x, pp.y, r, 0, TAU); g.fill();
    // rim light
    g.globalCompositeOperation = 'lighter'; g.lineWidth = Math.max(1, r * .09); g.strokeStyle = pl.atm;
    g.beginPath(); g.arc(pp.x, pp.y, r * .97, Math.atan2(ly, lx) - 1.2, Math.atan2(ly, lx) + 1.2); g.stroke();
    g.globalCompositeOperation = 'source-over';
    if (pl.ring) this._ring(g, pp, r, pl, false);
    if (this.hover === pl.tool.id) { g.strokeStyle = s.color; g.lineWidth = 1.2; g.globalAlpha = a * .8; g.beginPath(); g.arc(pp.x, pp.y, r + 6, 0, TAU); g.stroke(); }
    this.hits.push({ type: 'planet', id: pl.tool.id, x: pp.x, y: pp.y, r: Math.max(22, r + 10) });
    this.planetScreen.set(pl.tool.id, { x: pp.x, y: pp.y, r, light: pl.light, base: pl.base, dark: pl.dark, atm: pl.atm, color: s.color });
  }
  _ring(g, pp, r, pl, back) {
    g.save(); g.translate(pp.x, pp.y); g.rotate(-.35); g.scale(1, .28);
    g.beginPath(); g.arc(0, 0, r * 2, back ? Math.PI : 0, back ? TAU : Math.PI); g.lineWidth = r * .35; g.strokeStyle = pl.atm; g.stroke(); g.restore();
  }
  _reticle(g, now) {
    const sr = this.selectRing, p = this.planetScreen.get(sr.id); if (!p) return;
    const e = clamp((now - sr.t0) / 220, 0, 1), rad = lerp(p.r + 60, p.r + 9, ease.outCubic(e));
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .9; g.strokeStyle = p.color; g.lineWidth = 1.5;
    g.beginPath(); g.arc(p.x, p.y, rad, 0, TAU); g.stroke();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + now / 600; g.beginPath(); g.moveTo(p.x + Math.cos(a) * (rad + 4), p.y + Math.sin(a) * (rad + 4)); g.lineTo(p.x + Math.cos(a) * (rad + 14), p.y + Math.sin(a) * (rad + 14)); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  }

  pick(x, y) {
    let best = null, bd = 1e9;
    for (const h of this.hits) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && d < bd && (h.type === 'planet' || !best || best.type !== 'planet')) { best = h; bd = d; } }
    // planets win over systems
    const pl = this.hits.filter(h => h.type === 'planet' && Math.hypot(h.x - x, h.y - y) < h.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    return pl || best;
  }

  // ——— gestures ———
  _bindGestures() {
    const el = this.canvas, pts = new Map(); let down = null, lastTap = 0, pinch = null;
    el.addEventListener('pointerdown', e => {
      if (this.locked) return;
      el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.interacting = true; this.idle = 0; this.yawVel = 0; this.tween = null;
      if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, lx: e.clientX, ly: e.clientY, lt: performance.now() };
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.goal.dist }; }
    });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) {
        if (e.pointerType === 'mouse' && this.mode === 'system') { const h = this.pick(e.clientX, e.clientY); this.hover = h && h.type === 'planet' ? h.id : null; el.style.cursor = h ? 'pointer' : 'grab'; }
        return;
      }
      const prev = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.goal.dist = clamp(pinch.dist * pinch.d / d, 25, 4200); if (down) down.moved = 99; this._zoomCheck(); return;
      }
      if (!down) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y; down.moved += Math.abs(dx) + Math.abs(dy);
      this.goal.yaw -= dx * .0055; this.goal.pitch = clamp(this.goal.pitch + dy * .004, .18, 1.45);
      const now = performance.now(), ddt = Math.max(1, now - down.lt); this.yawVel = -(e.clientX - down.lx) * .0055 / (ddt / 1000) * .35; down.lx = e.clientX; down.lt = now;
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) {
        this.interacting = false;
        if (down && down.moved < 10 && performance.now() - down.t < 350) {
          this.yawVel = 0;
          const now = performance.now(), h = this.pick(e.clientX, e.clientY);
          if (h) this.onTap && this.onTap(h, e);
          else if (now - lastTap < 320) this.onDoubleTap && this.onDoubleTap();
          lastTap = now;
        }
        if (performance.now() - (down?.lt || 0) > 80) this.yawVel = 0;
        down = null;
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.locked) return; this.tween = null; this.idle = 0; this.goal.dist = clamp(this.goal.dist * Math.exp(e.deltaY * .0012), 25, 4200); this._zoomCheck(); }, { passive: false });
  }
  _zoomCheck() { if (this.mode === 'system' && this.goal.dist > 900) this.onZoomOut && this.onZoomOut(); }
}
