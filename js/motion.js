// Motion — one physical model for every movement in the app.
// Damped springs (mass 1): a = −k·(x − target) − c·v. Near-critical damping gives the
// "heavy, logarithmic" settle: fast departure, long exponential approach, no wobble.
import { store } from './store.js';

const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => reduceMQ.matches;

// Feel presets the user picks in Settings (k = stiffness, c = damping).
export const FEELS = {
  soft:   { k: 120, c: 21 },   // ζ≈0.96 — slow, silky
  tok:    { k: 230, c: 29 },   // ζ≈0.96 — weighty, decisive (default)
  snappy: { k: 420, c: 39 },   // ζ≈0.95 — quick
};
// Purpose-specific springs, scaled by the chosen feel.
const BASE = {
  ui:     { k: 1, c: 1 },
  press:  { k: 2.6, c: 1.55 },  // key travel: very fast in, no bounce
  pop:    { k: 1.1, c: .72 },   // release / landing: a little life (ζ≈0.66)
  drag:   { k: 2.2, c: 1.45 },  // follow finger
  sheet:  { k: .95, c: 1.02 },
  page:   { k: .8, c: .96 },
};
export function feel(kind = 'ui') {
  const f = FEELS[store.settings.feel] || FEELS.tok, b = BASE[kind] || BASE.ui;
  if (reduced()) return { k: 900, c: 60 };
  return { k: f.k * b.k, c: f.c * Math.sqrt(b.k) * b.c };
}

// ——— shared frame loop ———
const active = new Set();
let raf = 0, last = 0;
function frame(now) {
  const dt = Math.min(1 / 24, Math.max(0, (now - last) / 1000) || 1 / 60); last = now;
  const list = [...active];
  // one failing update must never stop the loop: every other spring would freeze half-way
  try {
    for (const s of list) { try { s._step(dt); } catch (e) { active.delete(s); console.error(e); } }
    for (const s of list) { try { s._emit(); } catch (e) { console.error(e); } }
  } finally { raf = active.size ? requestAnimationFrame(frame) : 0; }
}
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

// Vector spring. value may be a number or an array of numbers.
export class Spring {
  constructor(value, { onUpdate, precision = 0.01, kind = 'ui' } = {}) {
    this.scalar = !Array.isArray(value);
    this.x = this.scalar ? [value] : [...value];
    this.v = this.x.map(() => 0);
    this.t = [...this.x];
    this.onUpdate = onUpdate; this.precision = precision; this.kind = kind;
    this._resolve = null; this.dirty = false;
  }
  get value() { return this.scalar ? this.x[0] : this.x; }
  get target() { return this.scalar ? this.t[0] : this.t; }
  get velocity() { return this.scalar ? this.v[0] : this.v; }
  get moving() { return active.has(this); }
  // Animate to target. opts: { v: initial velocity (units/s), kind, k, c }
  to(target, opts = {}) {
    const t = this.scalar ? [target] : target;
    for (let i = 0; i < t.length; i++) if (t[i] != null) this.t[i] = t[i];
    if (opts.v != null) { const v = this.scalar ? [opts.v] : opts.v; v.forEach((x, i) => { if (x != null) this.v[i] = x; }); }
    const f = opts.k ? { k: opts.k, c: opts.c } : feel(opts.kind || this.kind);
    this.k = f.k; this.c = f.c;
    this._finish(false);
    active.add(this); wake();
    return new Promise(r => { this._resolve = r; });
  }
  // Jump without animation.
  set(value) {
    const x = this.scalar ? [value] : value;
    x.forEach((xi, i) => { if (xi != null) { this.x[i] = xi; this.t[i] = xi; this.v[i] = 0; } });
    active.delete(this); this._finish(false); this.onUpdate && this.onUpdate(this.value, this);
  }
  stop() { active.delete(this); this._finish(false); }
  _finish(ok) { const r = this._resolve; this._resolve = null; r && r(ok); }
  _step(dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n, { k, c } = this;
    for (let s = 0; s < n; s++) for (let i = 0; i < this.x.length; i++) {
      const a = -k * (this.x[i] - this.t[i]) - c * this.v[i];
      this.v[i] += a * h; this.x[i] += this.v[i] * h;
    }
    this.dirty = true;
    const p = this.precision;
    if (this.x.every((x, i) => Math.abs(x - this.t[i]) < p && Math.abs(this.v[i]) < p * 8)) {
      this.x = [...this.t]; this.v = this.v.map(() => 0); active.delete(this); this._done = true;
    }
  }
  _emit() {
    if (this.dirty) { this.dirty = false; this.onUpdate && this.onUpdate(this.value, this); }
    if (this._done) { this._done = false; this._finish(true); }
  }
}
// One-shot tween on a spring: spring(0→1) calling fn(p).
export function tween(fn, { from = 0, to = 1, v = 0, kind = 'ui', precision = 0.001 } = {}) {
  const s = new Spring(from, { onUpdate: fn, precision, kind });
  fn(from, s);
  return { spring: s, done: s.to(to, { v }) };
}

// CSS easing generated from the same spring, for compositor-thread transitions.
export function springEasing(kind = 'ui') {
  const { k, c } = feel(kind), dt = 1 / 120, pts = [];
  let x = 0, v = 0, t = 0;
  while (t < 3) {
    const a = -k * (x - 1) - c * v; v += a * dt; x += v * dt; t += dt; pts.push(x);
    if (Math.abs(1 - x) < 0.0008 && Math.abs(v) < 0.01) break;
  }
  const step = Math.max(1, Math.floor(pts.length / 48));
  const s = ['0'];
  for (let i = step - 1; i < pts.length; i += step) s.push(pts[i].toFixed(4));
  s.push('1');
  return { easing: `linear(${s.join(', ')})`, ms: Math.round(pts.length * dt * 1000) };
}
export function applyEasingVars(root = document.documentElement) {
  const ok = CSS.supports('transition-timing-function', 'linear(0, 1)');
  for (const kind of ['ui', 'pop', 'sheet']) {
    const e = springEasing(kind);
    root.style.setProperty(`--sp-${kind}`, ok ? e.easing : 'cubic-bezier(.2, .9, .2, 1)');
    root.style.setProperty(`--sp-${kind}-ms`, (reduced() ? 1 : e.ms) + 'ms');
  }
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// iOS-style rubber band: displacement beyond a limit grows logarithmically.
export const rubber = (x, dim, c = 0.55) => (1 - 1 / (Math.abs(x) * c / dim + 1)) * dim * Math.sign(x);

// Velocity tracker for gestures (px/s), last ~100 ms.
export class Velocity {
  constructor() { this.s = []; }
  add(x, y, t = performance.now()) { this.s.push([x, y, t]); while (this.s.length > 2 && t - this.s[0][2] > 100) this.s.shift(); }
  get() { const s = this.s; if (s.length < 2) return [0, 0]; const a = s[0], b = s[s.length - 1], dt = (b[2] - a[2]) / 1000; return dt > 0 ? [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt] : [0, 0]; }
  reset() { this.s = []; }
}
