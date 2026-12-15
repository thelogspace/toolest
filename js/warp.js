// Drive Shift Engine — one coordinate system, one transition token, interruptible.
// idle → focusing → transitioning → active → returning
import { ease, hexRgb } from './galaxy.js';
import { fb } from './feedback.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;
const wait = ms => new Promise(r => setTimeout(r, ms));

export class Warp {
  constructor(canvas, galaxy, toolEl) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.gal = galaxy; this.tool = toolEl;
    this.state = 'idle'; this.token = 0; this.busy = Promise.resolve();
    this.parts = []; this.fx = null; this.running = false;
    for (let i = 0; i < 320; i++) this.parts.push({ a: Math.random() * TAU, d: Math.random(), w: .4 + Math.random() * 1.6, hue: Math.random(), y: Math.random(), sp: .5 + Math.random() });
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() { const d = Math.min(devicePixelRatio || 1, 1.5); this.dpr = d; this.W = innerWidth; this.H = innerHeight; this.c.width = this.W * d; this.c.height = this.H * d; }

  get style() { return this._style || 'legendary'; }
  set style(v) { this._style = v; }
  get scale() { return this.style === 'fast' ? .55 : 1; }
  get minimal() { return this.style === 'minimal' || matchMedia('(prefers-reduced-motion: reduce)').matches && this.style !== 'force'; }

  // ——— fx loop ———
  _loop() {
    if (this.running) return; this.running = true; let last = performance.now();
    const f = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const g = this.g, W = this.W, H = this.H; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, W, H);
      const fx = this.fx;
      if (!fx) { this.running = false; return; }
      fx.draw(g, now, dt);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }

  // radial hyperspace streaks around a moving vanishing point
  _streaks(g, cx, cy, speed, rgb, dt, alpha = 1, inward = false) {
    if (speed <= .001 || alpha <= 0) return;
    const maxR = Math.hypot(this.W, this.H) * .75; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const [r, gg, b] = rgb;
    for (const p of this.parts) {
      p.d += (inward ? -1 : 1) * dt * speed * (0.25 + p.d * 2.2) * p.sp;
      if (p.d > 1.15) { p.d = .02 + Math.random() * .1; p.a = Math.random() * TAU; }
      if (p.d < .01) { p.d = 1 + Math.random() * .1; p.a = Math.random() * TAU; }
      const R0 = p.d * maxR, len = clamp(speed * 120 * (0.2 + p.d * 1.6), 1, maxR * .6);
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      const x1 = cx + ca * R0, y1 = cy + sa * R0, x0 = cx + ca * Math.max(0, R0 - len), y0 = cy + sa * Math.max(0, R0 - len);
      const white = p.hue > .55;
      g.strokeStyle = white ? `rgba(235,242,255,${alpha * clamp(p.d * 1.5, .1, 1)})` : `rgba(${r},${gg},${b},${alpha * clamp(p.d * 1.6, .1, .95)})`;
      g.lineWidth = p.w * (0.6 + p.d * 1.2); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  _shock(g, x, y, r, rgb, a) {
    if (a <= 0) return; const [R, G, B] = rgb; g.globalCompositeOperation = 'lighter';
    g.strokeStyle = `rgba(${R},${G},${B},${a})`; g.lineWidth = 2 + 10 * a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${a * .6})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r * .93, 0, TAU); g.stroke();
    g.globalCompositeOperation = 'source-over';
  }
  _sphere(g, p, x, y, r, a) {
    if (a <= 0) return; g.globalAlpha = a;
    const grd = g.createRadialGradient(x - r * .35, y - r * .4, r * .02, x, y, r);
    grd.addColorStop(0, p.light); grd.addColorStop(.5, p.base); grd.addColorStop(1, p.dark);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    // atmospheric bands + terminator so the surface reads as a world, not a flat fill
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); g.rotate(-.32);
    for (let k = -6; k <= 6; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.10)'; g.fillRect(-r, k * r / 6.5, 2 * r, r / (9 + Math.abs(k))); }
    const term = g.createLinearGradient(-r, -r, r, r); term.addColorStop(.45, 'rgba(0,0,0,0)'); term.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = term; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = p.atm || 'rgba(255,255,255,.3)'; g.lineWidth = Math.max(2, r * .03); g.beginPath(); g.arc(x, y, r * .985, 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }

  // ——— Big-bang entry ———
  async intro() {
    const gal = this.gal, rgb = [170, 200, 255];
    if (this.minimal) { gal.cam = { ...gal.cam, dist: gal.fitDist() }; await gal.galaxyView(600); return; }
    const t0 = performance.now(), D = 2100;
    this.fx = { draw: (g, now, dt) => {
      const t = clamp((now - t0) / D, 0, 1), sp = t < .15 ? t / .15 * 2.2 : 2.2 * (1 - ease.outCubic((t - .15) / .85));
      this._streaks(g, this.W / 2, this.H / 2, sp, rgb, dt, 1 - t * .4);
      if (t < .25) { g.fillStyle = `rgba(220,235,255,${(1 - t / .25) * .55})`; g.fillRect(0, 0, this.W, this.H); }
      if (t >= 1) this.fx = null;
    } };
    this._loop(); fb.warp(1.3, 1);
    gal.cam.fov = 110; gal.cam.dist = 26000;
    await gal.flyTo({ tx: 0, ty: 0, tz: 0, dist: gal.fitDist(), pitch: .9, fov: 60, yaw: gal.cam.yaw + 1.2 }, D, ease.outExpo);
  }

  // ——— Planet → tool ———
  enter(target, mount, opts = {}) {
    const run = async () => {
      const tok = ++this.token, gal = this.gal, tool = this.tool, rgb = hexRgb(target.color), L = this.scale;
      this.state = 'focusing';
      tool.style.setProperty('--accent', target.color);
      tool.style.setProperty('--planet-light', target.light); tool.style.setProperty('--planet-base', target.base); tool.style.setProperty('--planet-dark', target.dark);
      if (this.minimal) {
        mount(); tool.hidden = false; tool.style.clipPath = 'none';
        await tool.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' }).finished;
        gal.stop(); this.state = 'active'; fb.arrive(); return;
      }
      gal.locked = true; gal.timeScale = 0;
      const id = target.id, live = () => gal.planetScreen.get(id) || target;
      const T_lock = 170 * L, T_dive = 560 * L, T_fill = 250 * L, T_rev = 560 * L;
      const t0 = performance.now(); let rev0 = 0, mounted = false;
      if (id) gal.selectRing = { id, t0 };
      fb.lock();
      const pl = opts.planet; // world position
      this.state = 'transitioning';
      this.fx = { draw: (g, now, dt) => {
        if (tok !== this.token) { this.fx = null; return; }
        const t = now - t0, p = live();
        const cx = p.x, cy = p.y;
        // streak speed profile
        let sp = 0;
        if (t > T_lock) sp = 3.2 * ease.inExpo(clamp((t - T_lock) / T_dive, 0, 1));
        if (t > T_lock + T_dive) sp = 3.2 * (1 - ease.outCubic(clamp((t - T_lock - T_dive) / (T_fill + T_rev * .8), 0, 1)));
        // shockwave at lock
        const ts = clamp((t - 40) / (380 * L), 0, 1); if (ts > 0 && ts < 1) this._shock(g, cx, cy, p.r + ts * Math.max(this.W, this.H) * .5, rgb, (1 - ts) * .7);
        // planet fill
        const tf = clamp((t - T_lock - T_dive + 90 * L) / T_fill, 0, 1);
        if (tf > 0) {
          const maxR = Math.hypot(this.W, this.H);
          const r = p.r + (maxR - p.r) * ease.inExpo(tf);
          this._sphere(g, target, cx + (this.W / 2 - cx) * tf, cy + (this.H / 2 - cy) * tf, r, 1);
        }
        this._streaks(g, cx, cy, sp, rgb, dt, 1);
        // flash
        const tfl = (t - T_lock - T_dive - T_fill * .7) / (260 * L);
        if (tfl > 0 && tfl < 1) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(1 - tfl) * .45})`; g.fillRect(0, 0, this.W, this.H); g.globalCompositeOperation = 'source-over'; }
        if (!mounted && t > T_lock + T_dive + T_fill * .8) { mounted = true; rev0 = now; }
        if (rev0 && now - rev0 > T_rev) this.fx = null;
      } };
      this._loop();
      await wait(T_lock); if (tok !== this.token) return;
      fb.warp((T_dive + T_fill) / 1000, 1);
      if (pl) gal.flyTo({ tx: pl.x, ty: pl.y, tz: pl.z, dist: pl.radius * 1.6, fov: 105, pitch: gal.cam.pitch * .7 }, T_dive + T_fill, ease.inExpo);
      fb.haptic([6, 50, 8, 40, 12]);
      await wait(T_dive + T_fill * .8); if (tok !== this.token) return;
      // mount tool & reveal from center
      mount(); tool.hidden = false;
      const cx = this.W / 2, cy = this.H / 2, R = Math.hypot(this.W, this.H);
      tool.classList.add('arriving');
      const anim = tool.animate([
        { clipPath: `circle(0px at ${cx}px ${cy}px)`, filter: 'brightness(2.2) saturate(1.4)' },
        { clipPath: `circle(${R * .35}px at ${cx}px ${cy}px)`, filter: 'brightness(1.3)', offset: .35 },
        { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, filter: 'brightness(1)' },
      ], { duration: T_rev, easing: 'cubic-bezier(.16,1,.3,1)' });
      fb.arrive();
      await anim.finished.catch(() => {});
      tool.style.clipPath = 'none'; tool.classList.remove('arriving');
      if (tok !== this.token) return;
      gal.selectRing = null; gal.stop(); gal.locked = false; this.state = 'active';
    };
    this.busy = this.busy.then(run, run); return this.busy;
  }

  // ——— tool → planet (return) ———
  exit(prepare, unmount) {
    const run = async () => {
      const tok = ++this.token, gal = this.gal, tool = this.tool, L = this.scale;
      this.state = 'returning';
      const target = prepare(); // restores galaxy snapshot, returns {x,y,r,color,...}
      gal.selectRing = null;
      if (this.minimal || !target) {
        gal.timeScale = 1; gal.locked = false; gal.start();
        await tool.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140 }).finished.catch(() => {});
        tool.hidden = true; unmount(); this.state = 'idle'; return;
      }
      const rgb = hexRgb(target.color), snap = { ...gal.cam };
      gal.cam = { ...snap, dist: snap.dist * .22, fov: 100 };
      gal.locked = true; gal.start();
      const T = 620 * L, t0 = performance.now();
      gal.flyTo({ ...snap }, T * 1.25, ease.outCubic).then(() => { if (tok === this.token) { gal.timeScale = 1; gal.locked = false; } });
      fb.warp(T / 1000, -1); fb.haptic([10, 40, 6]);
      this.fx = { draw: (g, now, dt) => {
        if (tok !== this.token) { this.fx = null; return; }
        const t = clamp((now - t0) / (T * 1.2), 0, 1);
        this._streaks(g, target.x, target.y, 2.6 * (1 - ease.outCubic(t)), rgb, dt, 1 - t, true);
        const ts = clamp((now - t0 - T * .62) / (380 * L), 0, 1); if (ts > 0 && ts < 1) this._shock(g, target.x, target.y, target.r + 6 + ts * 60, rgb, (1 - ts) * .8);
        if (t >= 1 && ts >= 1) this.fx = null;
      } };
      this._loop();
      const R = Math.hypot(this.W, this.H);
      tool.classList.add('leaving');
      const anim = tool.animate([
        { clipPath: `circle(${R}px at ${target.x}px ${target.y}px)`, filter: 'brightness(1)', opacity: 1 },
        { clipPath: `circle(${target.r + 2}px at ${target.x}px ${target.y}px)`, filter: 'brightness(1.8)', opacity: 1, offset: .82 },
        { clipPath: `circle(0px at ${target.x}px ${target.y}px)`, filter: 'brightness(2.4)', opacity: 0 },
      ], { duration: T, easing: 'cubic-bezier(.7,0,.3,1)' });
      await anim.finished.catch(() => {});
      tool.hidden = true; tool.classList.remove('leaving'); unmount();
      if (tok === this.token) this.state = 'idle';
    };
    this.busy = this.busy.then(run, run); return this.busy;
  }

  // ——— tool → tool (lateral drive shift) ———
  shift(dir, color, swap) {
    const run = async () => {
      const tok = ++this.token, tool = this.tool, body = tool.querySelector('.tool-inner'), rgb = hexRgb(color);
      if (this.minimal) { swap(); return; }
      const T = 300 * this.scale, t0 = performance.now();
      fb.warp(.45, 1); fb.haptic([6, 30, 6]);
      this.fx = { draw: (g, now, dt) => {
        if (tok !== this.token) { this.fx = null; return; }
        const t = clamp((now - t0) / (T * 2.2), 0, 1), sp = Math.sin(t * Math.PI);
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        for (const p of this.parts) {
          p.y += 0; const y = p.y * this.H, len = sp * (80 + p.sp * 260);
          p.d -= dir * dt * sp * 2.4 * p.sp; if (p.d < -.2) p.d = 1.2; if (p.d > 1.2) p.d = -.2;
          const x = p.d * this.W;
          g.strokeStyle = p.hue > .5 ? `rgba(235,242,255,${sp * .7})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${sp * .8})`;
          g.lineWidth = p.w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dir * len, y); g.stroke();
        }
        g.globalCompositeOperation = 'source-over';
        if (t >= 1) this.fx = null;
      } };
      this._loop();
      if (body) await body.animate([
        { transform: 'none', filter: 'blur(0)', opacity: 1 },
        { transform: `translateX(${-dir * 38}%) rotateY(${dir * 32}deg) scale(.9)`, filter: 'blur(10px)', opacity: 0 },
      ], { duration: T, easing: 'cubic-bezier(.55,0,.8,.2)' }).finished.catch(() => {});
      if (tok !== this.token) return;
      tool.style.setProperty('--accent', color);
      swap();
      const nb = tool.querySelector('.tool-inner');
      if (nb) await nb.animate([
        { transform: `translateX(${dir * 38}%) rotateY(${-dir * 32}deg) scale(.9)`, filter: 'blur(10px)', opacity: 0 },
        { transform: 'none', filter: 'blur(0)', opacity: 1 },
      ], { duration: T * 1.4, easing: 'cubic-bezier(.16,1,.3,1)' }).finished.catch(() => {});
      fb.arrive();
    };
    this.busy = this.busy.then(run, run); return this.busy;
  }
}
