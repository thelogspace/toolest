// Board — the cube screen. 2×4 (portrait) or 4×2 (landscape) real CSS-3D cubes per page.
// Pages are the faces of one big cube; swiping turns it. Cubes are keys: press sinks them
// into the tray, long-press lifts them for editing, a module change rolls them over.
import { Spring, Velocity, rubber, reduced } from './motion.js';
import { fb } from './feedback.js';
import { store } from './store.js';
import { toolById } from './registry.js';
import { FACES } from './faces.js';
import { glyphMarkup } from './icons.js';

const LONG_PRESS = 430, GAP = .12, SLOTS = 8, RADIUS = .2;
// Rounded extrusion: 4 straight walls + 3 flat segments per corner, all proportional to the face
// size S, so a relayout only changes CSS variables. Each strip is lit by a fixed top-left light.
const WALLS = (() => {
  const r = RADIUS, c = .5 - r, out = [], L = [-.3, -.8, .52], ln = Math.hypot(...L);
  const add = (phi, ax, ay, len) => {
    const n = [Math.cos(phi * Math.PI / 180), Math.sin(phi * Math.PI / 180)];
    const lit = .5 + .5 * (n[0] * L[0] + n[1] * L[1]) / ln * 1.25;          // 0 dark … 1 bright
    const front = lit > .5 ? `color-mix(in oklab, var(--base) ${Math.round(100 - (lit - .5) * 70)}%, #fff)` : `color-mix(in oklab, var(--base) ${Math.round(100 - (.5 - lit) * 120)}%, #000)`;
    const back = `color-mix(in oklab, var(--base) ${Math.round(Math.max(18, 62 - (.5 - lit) * 50))}%, #000)`;
    out.push({ l: len, ax, ay, t: phi - 90, bg: `linear-gradient(180deg, ${front}, ${back})` });
  };
  [[-90, 0, -.5], [0, .5, 0], [90, 0, .5], [180, -.5, 0]].forEach(([phi, ax, ay]) => add(phi, ax, ay, 1 - 2 * r + .014));
  const seg = 3, d = 90 / seg, rc = r * Math.cos(d / 2 * Math.PI / 180), len = 2 * r * Math.sin(d / 2 * Math.PI / 180) + .016;
  [[-90, c, -c], [0, c, c], [90, -c, c], [180, -c, -c]].forEach(([a0, cx, cy]) => {
    for (let k = 0; k < seg; k++) { const phi = a0 + d * (k + .5), rad = phi * Math.PI / 180; add(phi, cx + rc * Math.cos(rad), cy + rc * Math.sin(rad), len); }
  });
  return out;
})();
const div = (cls, html) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const emptyPage = () => Array(SLOTS).fill(null);
const DEFAULT_LOC = { lat: 41.0082, lon: 28.9784 };

export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}

export class Board {
  constructor(stage, cb = {}) {
    this.stage = stage; this.cb = cb;
    this.world = div('world'); this.float = div('float-layer');
    stage.append(this.world, this.float);
    this.pages = new Map();           // absolute index → { index, k, el, tray, blocks: Map(slot→block), wells: [] }
    this.page = 0; this.edit = false; this.visible = true; this.g = null; this.first = true;
    this.pullY = 0;
    this.angle = new Spring(0, { onUpdate: () => this.applyWorld(), precision: .02, kind: 'page' });
    this.tilt = new Spring([0, 0], { onUpdate: () => this.applyWorld(), precision: .005 });
    this.pullS = new Spring(0, { onUpdate: v => { this.pullY = v; this.applyWorld(); }, precision: .2 });
    this.byEl = new WeakMap();
    stage.addEventListener('pointerdown', e => this.down(e));
    stage.addEventListener('pointermove', e => this.move(e));
    stage.addEventListener('pointerup', e => this.up(e));
    stage.addEventListener('pointercancel', e => this.up(e, true));
    stage.addEventListener('lostpointercapture', e => { if (this.g && this.g.id === e.pointerId) this.up(e, true); });
    stage.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = this.blockOf(e.target); if (b) { e.preventDefault(); this.tap(b); } });
    stage.addEventListener('contextmenu', e => e.preventDefault());
    new ResizeObserver(() => this.relayout(true)).observe(stage);
    setInterval(() => this.tickFaces(), 1000);
  }

  // ——— data ———
  get layout() { return store.layout; }
  get count() { return this.layout.length; }
  slotData(p, i) { return this.layout[p] && this.layout[p][i]; }
  save() { store.saveLayout(); }

  // ——— geometry ———
  measure() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight; if (!W || !H) return false;
    const m = Math.max(14, Math.min(W, H) * .04), set = store.settings;
    const fit = (c, r) => Math.min((W - 2 * m) / (c + (c - 1) * GAP), (H - 2 * m) / (r + (r - 1) * GAP));
    const a = fit(2, 4), b = fit(4, 2);
    const [cols, rows, sv0] = b > a * 1.04 ? [4, 2, b] : [2, 4, a];
    return this.layoutFor(W, H, m, cols, rows, Math.min(sv0, 300), 0);
  }
  layoutFor(W, H, m, cols, rows, sv, pass) {
    const set = store.settings;
    const p = Math.max(W, H) * (2.7 - 1.8 * set.persp);       // perspective distance
    const d = .14 + set.depth * .86;                          // depth as a fraction of the face
    const S = sv * p / (p + sv * d);                          // compensate the front-plane magnification
    const D = S * d, G = S * GAP, f = p / (p - D);
    Object.assign(this, { W, H, cols, rows, S, D, G, P: p, f });
    this.bw = cols * S + (cols - 1) * G; this.bh = rows * S + (rows - 1) * G; this.R = this.bw / 2;
    // the eye sits a little above the board, so every cube shows its top wall like a block on a table
    const oy = -H * .18 * (.4 + set.persp), pad = G * .85;
    // centre what you actually see: from the tray's top edge down to the magnified bottom row
    const top = (H + pad - oy - (this.bh - oy) * f) / (1 + f);
    const span = (oy + (top + this.bh - oy) * f) - (top - pad);
    if (span > H - 2 * m + 1 && pass < 2) return this.layoutFor(W, H, m, cols, rows, sv * (H - 2 * m) / span, pass + 1);
    this.ox = W / 2; this.oy = oy; this.top = top;
    const st = this.stage.style;
    st.perspective = p + 'px'; st.perspectiveOrigin = `50% ${oy}px`;
    st.setProperty('--S', S + 'px'); st.setProperty('--D', D + 'px'); st.setProperty('--G', G + 'px');
    st.setProperty('--r', (S * RADIUS) + 'px');
    const spill = (f - 1) * (top + this.bh - oy);
    st.setProperty('--padx', pad + this.bw * (f - 1) / 2 + 'px'); st.setProperty('--padt', pad + 'px'); st.setProperty('--padb', pad + spill + 'px');
    for (const el of [this.world, this.float]) Object.assign(el.style, { width: this.bw + 'px', height: this.bh + 'px', left: (W - this.bw) / 2 + 'px', top: top + 'px' });
    return true;
  }
  pos(i) { const c = i % this.cols, r = Math.floor(i / this.cols); return [c * (this.S + this.G), r * (this.S + this.G)]; }
  restZ() { return this.edit ? this.D * .28 : 0; }
  relayout(animate = false) {
    if (!this.measure()) return;
    for (const p of this.pages.values()) {
      this.placePage(p);
      p.wells.forEach((w, i) => { const [x, y] = this.pos(i); w.style.transform = `translate3d(${x}px, ${y}px, .5px)`; });
      for (const b of p.blocks.values()) { const [x, y] = this.pos(b.slot); if (animate && !this.first) b.sp.to([x, y, null, null, null, null], { kind: 'ui' }); else b.sp.set([x, y, null, null, null, null]); }
    }
    this.applyWorld();
  }

  // ——— pages ———
  render() {
    for (const p of this.pages.values()) this.destroyPage(p);
    this.pages.clear();
    this.page = clamp(this.page, 0, this.count - 1);
    this.measure();
    for (const i of [this.page - 1, this.page, this.page + 1]) if (i >= 0 && i < this.count) this.buildPage(i);
    this.applyWorld();
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    if (this.first) { this.assemble(); this.first = false; }
  }
  buildPage(index) {
    const el = div('page'), tray = div('tray');
    el.append(tray);
    const p = { index, k: index - this.page, el, tray, blocks: new Map(), wells: [] };
    for (let i = 0; i < SLOTS; i++) { const w = div('well', '<span></span>'); w.dataset.slot = i; const [x, y] = this.pos(i); w.style.transform = `translate3d(${x}px, ${y}px, .5px)`; el.append(w); p.wells.push(w); }
    this.layout[index].forEach((d, i) => { if (d) this.makeBlock(p, i, d); });
    this.updateWells(p);
    this.pages.set(index, p); this.world.append(el); this.placePage(p);
    return p;
  }
  placePage(p) { p.el.style.transform = `rotateY(${p.k * 90}deg) translateZ(${this.R}px)`; }
  destroyPage(p) { for (const b of p.blocks.values()) this.unmountFace(b); p.el.remove(); }
  updateWells(p) { p.wells.forEach((w, i) => w.classList.toggle('filled', !!this.layout[p.index][i])); }
  cur() { return this.pages.get(this.page); }

  applyWorld() {
    const a = this.angle.value, [tx, ty] = this.tilt.value;
    const base = `translateY(${this.pullY}px) rotateX(${tx}deg) rotateY(${ty}deg)`;
    this.world.style.transform = `${base} translateZ(${-this.R}px) rotateY(${a}deg)`;
    this.float.style.transform = base;
    const turning = Math.abs(a) > .01;
    for (const p of this.pages.values()) p.el.style.visibility = (p.k === 0 || turning) ? '' : 'hidden';
  }

  // Rotate to an absolute page. v: angular velocity hand-off (deg/s).
  async goPage(target, v = 0) {
    target = clamp(target, 0, this.count - 1);
    if (this.turning) { this.queued = target; return; }   // one turn at a time; the last request wins
    this.turning = true;
    try { await this._goPage(target, v); } finally { this.turning = false; }
    if (this.queued != null) { const q = this.queued; this.queued = null; if (q !== this.page) this.goPage(q); }
  }
  async _goPage(target, v) {
    if (target === this.page) { await this.angle.to(0, { v, kind: 'page' }); return; }
    const dir = Math.sign(target - this.page);
    const adj = this.pages.get(this.page + dir);
    if (!adj || adj.index !== target) { if (adj) { this.destroyPage(adj); this.pages.delete(adj.index); } const p = this.buildPage(target); p.k = dir; this.placePage(p); }
    else adj.k = dir;
    fb.page();
    this.cb.onPage && this.cb.onPage(target, this.count);
    const ok = await this.angle.to(-dir * 90, { v, kind: 'page' });
    if (ok) this.settle(target);
  }
  settle(target) {
    this.page = target;
    const keep = new Set([target - 1, target, target + 1]);
    for (const [i, p] of [...this.pages]) if (!keep.has(i) || i >= this.count) { this.destroyPage(p); this.pages.delete(i); }
    for (const i of keep) if (i >= 0 && i < this.count) { const p = this.pages.get(i) || this.buildPage(i); p.k = i - target; this.placePage(p); }
    this.angle.set(0);
    fb.thock(.45);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
  }

  // ——— blocks ———
  makeBlock(p, slot, data) {
    const t = toolById[data.id]; if (!t) return null;
    const el = div('block'), bob = div('bob'), cube = div('cubebox'), faces = {};
    faces.back = div('f back'); cube.append(faces.back);
    for (const w of WALLS) { const e = div('w'); e.style.cssText = `--l:${w.l};--ax:${w.ax};--ay:${w.ay};--t:${w.t}deg;background:${w.bg}`; cube.append(e); }
    faces.front = div('f front'); cube.append(faces.front);
    bob.append(cube); el.append(bob);
    bob.style.animationDelay = `${-Math.random() * 3}s`; bob.style.animationDuration = `${2.6 + Math.random() * .8}s`;
    const shade = div('shade');
    p.el.append(shade, el);
    const b = { el, bob, cube, faces, shade, slot, data, tool: t, page: p };
    const [x, y] = this.pos(slot);
    b.sp = new Spring([x, y, this.restZ(), 0, 0, 1], { onUpdate: () => this.applyBlock(b), precision: .03, kind: 'pop' });
    b.flip = new Spring(0, { onUpdate: v => { b.cube.style.transform = `translateZ(calc(var(--D) / 2)) rotateX(${v}deg)`; }, precision: .05 });
    b.flip.set(0); this.applyBlock(b);
    this.styleBlock(b, data); this.mountFace(b, faces.front, data);
    faces.front.tabIndex = 0; faces.front.setAttribute('role', 'button'); faces.front.setAttribute('aria-label', t.name);
    p.blocks.set(slot, b); this.byEl.set(el, b);
    return b;
  }
  applyBlock(b) {
    const [x, y, z, rx, ry, s] = b.sp.x, D = this.D;
    b.el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
    const lift = Math.max(0, z), sink = Math.min(0, z);
    b.shade.style.transform = `translate3d(${x}px, ${y + 3 + lift * .2}px, .6px) scale(${(1 + lift / (this.S * 3.2)) * s})`;
    b.shade.style.opacity = Math.max(0, (.95 - lift / (D * 5 + 80)) * (1 + sink / (D * .5)));
  }
  colorOf(data, t = toolById[data.id]) { return data.color || t.sys.color; }
  styleBlock(b, data, target = b.el) {
    const t = toolById[data.id], c = this.colorOf(data, t), style = store.settings.style;
    const tinted = !!data.color || style === 'color';
    target.style.setProperty('--c', c);
    target.classList.toggle('tinted', tinted);
    target.classList.toggle('ink-dark', (tinted && luminance(c) > .42) || (!tinted && style === 'porcelain'));
  }
  mountFace(b, faceEl, data) {
    const t = toolById[data.id], F = FACES[data.id], live = store.settings.live && F;
    faceEl.replaceChildren();
    const cf = div('cf' + (live ? (F.full ? ' full' : ' live') : ''));
    const head = div('cf-head', glyphMarkup(t.sys.key)), body = div('cf-live'), foot = div('cf-foot');
    foot.append(div('cf-name', esc(t.name)), div('cf-cat', esc(t.sys.name)));
    cf.append(head, body, foot);
    cf.append(div('rm', '<svg viewBox="0 0 24 24" class="ico"><path d="M7 12h10"/></svg>'));
    faceEl.append(cf);
    let inst = null;
    if (live) {
      const api = {
        ink: () => (b.ink ||= getComputedStyle(faceEl).color),
        accent: () => (b.acc ||= getComputedStyle(head).color),
        active: () => this.visible && b.page.index === this.page && !this.angle.moving,
        store: id => store.tool(id),
        loc: () => store.tool('_global').get('loc', null) || DEFAULT_LOC,
      };
      try { inst = F.mount(body, api) || {}; } catch (e) { console.error('face', data.id, e); }
    }
    if (faceEl === b.faces.front) b.inst = inst; else b.nextInst = inst;
    return inst;
  }
  unmountFace(b) { for (const i of [b.inst, b.nextInst]) { try { i && i.cleanup && i.cleanup(); } catch {} } b.inst = b.nextInst = null; }
  tickFaces() {
    if (!this.visible || !store.settings.live || document.hidden) return;
    const p = this.cur(); if (!p) return;
    const now = new Date();
    for (const b of p.blocks.values()) if (b.inst && b.inst.update) { try { b.inst.update(now); } catch (e) { console.error(e); } }
  }
  refreshFaces() { for (const p of this.pages.values()) for (const b of p.blocks.values()) { this.unmountFace(b); b.ink = b.acc = null; this.styleBlock(b, b.data); this.mountFace(b, b.faces.front, b.data); } }

  // First paint: cubes fall onto the tray one after another.
  assemble() {
    const p = this.cur(); if (!p || reduced()) return;
    [...p.blocks.values()].sort((a, b) => a.slot - b.slot).forEach((b, n) => {
      const [x, y] = this.pos(b.slot);
      b.sp.set([x, y - this.S * .1, this.D * 7 + 260, -18, 0, 1.06]);
      setTimeout(() => { b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); setTimeout(() => fb.thock(.5), 160); }, 90 + n * 55);
    });
  }

  // ——— press / tap ———
  pressAt(b, e, strength = 1) {
    const r = b.faces.front.getBoundingClientRect();
    const u = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1), v = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    b.faces.front.style.setProperty('--lx', `${50 + u * 40}%`); b.faces.front.style.setProperty('--ly', `${50 + v * 40}%`);
    b.el.classList.add('pressed');
    b.sp.to([null, null, this.restZ() - this.D * .46 * strength, v * 7 * strength, u * 7 * strength, .985], { kind: 'press' });
    fb.press();
  }
  releaseBlock(b, sound = true) {
    if (!b) return;
    b.el.classList.remove('pressed');
    const [x, y] = this.pos(b.slot);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    if (sound) fb.release();
  }
  tap(b) {
    if (this.edit) { this.cb.onEditSlot && this.cb.onEditSlot({ page: this.page, slot: b.slot, data: b.data, block: b }); return; }
    this.cb.onOpen && this.cb.onOpen(this.launchInfo(b));
  }
  launchInfo(b) {
    const t = b.tool, c = this.colorOf(b.data, t), cs = getComputedStyle(b.el);
    return { id: b.data.id, tool: t, color: t.sys.color, block: b, rect: b.faces.front.getBoundingClientRect(), radius: this.S * RADIUS * this.f,
      base: cs.getPropertyValue('--base').trim() || c, glyph: cs.getPropertyValue('--gc').trim() || c };
  }
  blockOf(target) { const el = target && target.closest && target.closest('.block'); return el ? this.byEl.get(el) : null; }
  find(id) { const p = this.cur(); if (!p) return null; for (const b of p.blocks.values()) if (b.data.id === id) return b; return null; }
  launched(b, on) { b && b.el.classList.toggle('launched', on); }
  // A closing tool lands back into its cube: a short, heavy bump.
  receive(b) {
    if (!b) return;
    this.launched(b, false);
    const [x, y] = this.pos(b.slot);
    b.sp.set([x, y, this.restZ() - this.D * .32, 0, 0, .99]);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    fb.thock(.8);
  }
  setVisible(v) { this.visible = v; this.stage.classList.toggle('inert', !v); if (v) this.tickFaces(); }

  // ——— gestures ———
  down(e) {
    if (this.g || !this.visible || (e.pointerType === 'mouse' && e.button !== 0)) return;
    fb.unlock();
    const b = this.blockOf(e.target), well = e.target.closest('.well'), rm = !!e.target.closest('.rm');
    const g = this.g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), b, well, rm, mode: 'pending', vel: new Velocity() };
    g.vel.add(e.clientX, e.clientY);
    try { this.stage.setPointerCapture(e.pointerId); } catch {}
    if (b && !rm) {
      this.pressAt(b, e, this.edit ? .45 : 1);
      g.lp = setTimeout(() => this.longPress(g), LONG_PRESS);
    } else if (!b) g.lp = setTimeout(() => { if (this.g === g && g.mode === 'pending' && !this.edit) { g.mode = 'none'; this.setEdit(true); fb.lift(); } }, LONG_PRESS + 120);
  }
  move(e) {
    const g = this.g; if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY; g.vel.add(g.x, g.y);
    const dx = g.x - g.x0, dy = g.y - g.y0, dist = Math.hypot(dx, dy);
    if (g.mode === 'pending' && dist > 9) {
      clearTimeout(g.lp);
      if (this.edit && g.b && !g.rm) this.startDrag(g);
      else if (Math.abs(dx) > Math.abs(dy) * 1.1) { g.mode = 'page'; this.releaseBlock(g.b, false); g.a0 = this.angle.value; this.angle.stop(); }
      else if (dy > 0 && !this.edit) { g.mode = 'pull'; this.releaseBlock(g.b, false); this.pullS.stop(); }
      else { g.mode = 'none'; this.releaseBlock(g.b, false); }
    }
    if (g.mode === 'armed' && dist > 5) this.startDrag(g);
    if (g.mode === 'drag') this.dragMove(g);
    else if (g.mode === 'page') {
      let a = g.a0 + dx / this.bw * 90;
      const lo = this.page >= this.count - 1 ? 0 : -90, hi = this.page <= 0 ? 0 : 90;
      if (a < lo) a = lo + rubber(a - lo, 40); if (a > hi) a = hi + rubber(a - hi, 40);
      this.angle.set(clamp(a, -90, 90));
    } else if (g.mode === 'pull') {
      const y = rubber(Math.max(0, dy), this.H * .5, .7);
      this.pullS.set(y);
      const p = clamp(y / 70, 0, 1);
      if (p >= 1 && !g.armedPull) { g.armedPull = true; fb.tick(true); } else if (p < 1 && g.armedPull) { g.armedPull = false; fb.tick(); }
      this.cb.onPull && this.cb.onPull(p, false);
    }
  }
  up(e, cancel = false) {
    const g = this.g; if (!g || e.pointerId !== g.id) return;
    this.g = null; clearTimeout(g.lp); clearTimeout(g.edgeT);
    const dt = performance.now() - g.t0;
    if (g.mode === 'pending') {
      if (cancel) { this.releaseBlock(g.b, false); return; }
      if (g.b && g.rm && this.edit) return this.removeSlot(this.page, g.b.slot);
      if (g.b) { this.releaseBlock(g.b); if (dt < 900) this.tap(g.b); return; }
      if (g.well && this.edit) { fb.select(); return this.cb.onEditSlot && this.cb.onEditSlot({ page: this.page, slot: +g.well.dataset.slot, data: null }); }
      if (this.edit) this.setEdit(false);
      return;
    }
    if (g.mode === 'armed') { this.releaseBlock(g.b); return; }
    if (g.mode === 'drag') return this.drop(g);
    if (g.mode === 'page') {
      const [vx] = g.vel.get(), va = vx / this.bw * 90, a = this.angle.value;
      const proj = a + va * .18;
      let dir = proj < -38 ? 1 : proj > 38 ? -1 : 0;
      if (this.page + dir < 0 || this.page + dir >= this.count) dir = 0;
      if (dir) this.goPage(this.page + dir, va); else this.angle.to(0, { v: va, kind: 'page' });
      return;
    }
    if (g.mode === 'pull') {
      const open = this.pullY > 70 && !cancel;
      this.pullS.to(0, { v: g.vel.get()[1] * .3, kind: 'pop' });
      this.cb.onPull && this.cb.onPull(0, open);
    }
  }
  longPress(g) {
    if (this.g !== g || g.mode !== 'pending' || !g.b) return;
    fb.lift();
    if (!this.edit) this.setEdit(true, g.b);
    g.mode = 'armed';
    const [x, y] = this.pos(g.b.slot);
    g.b.el.classList.remove('pressed');
    g.b.sp.to([x, y, this.D * 1.2 + 24, 0, 0, 1.05], { kind: 'pop' });
  }

  // ——— edit mode ———
  setEdit(on, except = null) {
    if (on === this.edit) return;
    this.edit = on;
    this.stage.classList.toggle('editing', on);
    if (on) { const L = this.layout; if (L[L.length - 1].some(Boolean)) { L.push(emptyPage()); const i = L.length - 1; if (Math.abs(i - this.page) <= 1) this.buildPage(i); } }
    else this.trimPages();
    let n = 0;
    for (const p of this.pages.values()) for (const b of p.blocks.values()) {
      if (b === except) continue;
      const [x, y] = this.pos(b.slot);
      setTimeout(() => b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }), (n++ % SLOTS) * 22);
    }
    if (!on) setTimeout(() => fb.thock(.6), 140);
    this.cb.onEditChange && this.cb.onEditChange(on);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
  }
  trimPages() {
    const L = this.layout, before = L.length;
    for (let i = L.length - 1; i >= 0 && L.length > 1; i--) if (!L[i].some(Boolean)) L.splice(i, 1);
    if (L.length !== before) { this.page = Math.min(this.page, L.length - 1); this.save(); this.render(); }
    else this.save();
  }

  // ——— drag & drop ———
  startDrag(g) {
    const b = g.b; g.mode = 'drag';
    b.el.classList.remove('pressed'); b.el.classList.add('dragging');
    g.from = { page: this.page, slot: b.slot }; g.hover = b.slot;
    const [x, y] = this.pos(b.slot);
    this.float.append(b.shade, b.el);          // lift out of the page so page turns don't carry it
    b.page.blocks.delete(b.slot);
    g.bx = x; g.by = y; g.liftZ = this.D * 1.3 + 30;
    const k = this.P / (this.P - g.liftZ);      // finger→plane scale at the lifted depth
    g.k = k;
    b.sp.to([x, y, g.liftZ, 0, 0, 1.06], { kind: 'drag' });
    fb.lift();
  }
  dragMove(g) {
    const b = g.b, dx = (g.x - g.x0) / g.k, dy = (g.y - g.y0) / g.k;
    const [vx, vy] = g.vel.get();
    b.sp.to([g.bx + dx, g.by + dy, g.liftZ, clamp(-vy * .012, -16, 16), clamp(vx * .012, -16, 16), 1.06], { kind: 'drag' });
    // which slot is under the finger (tray plane, z = 0)
    const sr = this.stage.getBoundingClientRect(), ox = sr.left + (this.W - this.bw) / 2, oy = sr.top + this.top;
    const px = g.x - ox, py = g.y - oy + this.pullY;
    const c = clamp(Math.floor((px + this.G / 2) / (this.S + this.G)), 0, this.cols - 1), r = clamp(Math.floor((py + this.G / 2) / (this.S + this.G)), 0, this.rows - 1);
    const slot = r * this.cols + c;
    if (slot !== g.hover) { g.hover = slot; clearTimeout(g.swapT); g.swapT = setTimeout(() => this.hoverSlot(g, slot), 110); }
    // edge → turn the page
    const edge = g.x < sr.left + 26 ? -1 : g.x > sr.right - 26 ? 1 : 0;
    if (edge !== g.edge) { g.edge = edge; clearTimeout(g.edgeT); if (edge) g.edgeT = setTimeout(() => this.edgeTurn(g, edge), 520); }
  }
  // Same page: the cube under the finger slides into the gap (swap). Across pages: decided on drop.
  hoverSlot(g, slot) {
    if (this.g !== g || g.mode !== 'drag' || g.from.page !== this.page || slot === g.from.slot) return;
    const p = this.cur(), occ = p.blocks.get(slot), L = this.layout[this.page];
    if (occ) {
      p.blocks.delete(slot); occ.slot = g.from.slot; p.blocks.set(g.from.slot, occ);
      const [x, y] = this.pos(g.from.slot); occ.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    }
    [L[slot], L[g.from.slot]] = [L[g.from.slot], L[slot]];
    g.from.slot = slot; fb.tick(!!occ);
    this.updateWells(p);
  }
  async edgeTurn(g, dir) {
    if (this.g !== g || g.mode !== 'drag') return;
    const t = this.page + dir; if (t < 0 || t >= this.count) return;
    await this.goPage(t);
    if (this.g === g && g.edge === dir) g.edgeT = setTimeout(() => this.edgeTurn(g, dir), 900);
  }
  drop(g) {
    const b = g.b; clearTimeout(g.swapT); clearTimeout(g.edgeT);
    b.el.classList.remove('dragging');
    const from = g.from, L = this.layout;
    const page = this.page;
    let slot = g.hover;
    if (from.page === page) slot = from.slot;
    else {
      // dropped on another page: swap with whatever sits there
      const there = L[page][slot];
      L[page][slot] = L[from.page][from.slot]; L[from.page][from.slot] = there;
      const p = this.cur(), occ = p.blocks.get(slot);
      if (occ) { this.unmountFace(occ); occ.el.remove(); occ.shade.remove(); p.blocks.delete(slot); }
      const fp = this.pages.get(from.page);
      if (fp && there) this.makeBlock(fp, from.slot, there);
      if (fp) this.updateWells(fp);
    }
    const p = this.cur();
    p.el.append(b.shade, b.el); b.page = p; b.slot = slot; p.blocks.set(slot, b);
    const [x, y] = this.pos(slot);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    setTimeout(() => fb.thock(.9), 120);
    this.updateWells(p); this.save();
  }

  // ——— content changes ———
  async setSlot(page, slot, data) {
    const L = this.layout; L[page][slot] = data; this.save();
    const p = this.pages.get(page); if (!p) return;
    const b = p.blocks.get(slot);
    if (b && data) return this.rollTo(b, data);
    if (b && !data) return this.removeSlot(page, slot);
    if (!b && data) {
      const nb = this.makeBlock(p, slot, data); if (!nb) return;
      const [x, y] = this.pos(slot);
      nb.sp.set([x, y, this.D * 6 + 220, -24, 8, 1.08]);
      requestAnimationFrame(() => nb.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }));
      setTimeout(() => fb.thock(), 170);
      this.updateWells(p);
    }
  }
  async rollTo(b, data) {
    this.mountFace(b, b.faces.back, data);
    b.faces.back.style.setProperty('--c', this.colorOf(data));
    this.styleBlock(b, data, b.faces.back);
    const [x, y] = this.pos(b.slot);
    fb.flip();
    b.sp.to([x, y, this.restZ() + this.D * .9 + 20, 0, 0, .9], { kind: 'ui' });
    let mid = false;
    const unsub = b.flip.onUpdate;
    b.flip.onUpdate = v => { unsub(v); if (!mid && v > 90) { mid = true; this.styleBlock(b, data); } };
    await b.flip.to(180, { kind: 'pop' });
    b.flip.onUpdate = unsub;
    // the new face is now in front: move its content to the real front face and reset the roll
    try { b.inst && b.inst.cleanup && b.inst.cleanup(); } catch {}
    b.faces.front.replaceChildren(...b.faces.back.childNodes);
    b.inst = b.nextInst; b.nextInst = null; b.data = data; b.tool = toolById[data.id]; b.ink = b.acc = null;
    b.faces.back.className = 'f back'; b.faces.back.removeAttribute('style');
    b.faces.front.setAttribute('aria-label', b.tool.name);
    b.flip.set(0);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    setTimeout(() => fb.thock(.8), 110);
  }
  async removeSlot(page, slot) {
    const p = this.pages.get(page), b = p && p.blocks.get(slot);
    this.layout[page][slot] = null; this.save();
    if (!b) return;
    p.blocks.delete(slot);
    fb.drop();
    const [x, y] = this.pos(slot);
    b.el.classList.add('leaving');
    await b.sp.to([x, y, -this.D * 1.4, 0, 0, .7], { kind: 'press' });
    this.unmountFace(b); b.el.remove(); b.shade.remove();
    this.updateWells(p);
  }
  // Put a tool on the first free slot (current page first). Returns {page, slot} or null.
  pin(id) {
    const L = this.layout, order = [this.page, ...L.map((_, i) => i).filter(i => i !== this.page)];
    for (const pg of order) { const s = L[pg].findIndex(x => !x); if (s >= 0) { this.setSlot(pg, s, { id }); return { page: pg, slot: s }; } }
    L.push(emptyPage()); L[L.length - 1][0] = { id }; this.save();
    if (Math.abs(L.length - 1 - this.page) <= 1) this.buildPage(L.length - 1);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    return { page: L.length - 1, slot: 0 };
  }
  unpin(id) { this.layout.forEach((pg, pi) => pg.forEach((s, si) => { if (s && s.id === id) this.setSlot(pi, si, null); })); }

  recolor(page, slot) {
    const p = this.pages.get(page), b = p && p.blocks.get(slot); if (!b) return;
    b.data = this.layout[page][slot]; b.ink = b.acc = null; this.styleBlock(b, b.data);
    this.unmountFace(b); this.mountFace(b, b.faces.front, b.data);
  }
  setParallax(tx, ty) { this.tilt.to([tx, ty], { kind: 'ui' }); }
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export const SLOTS_PER_PAGE = SLOTS;
export { emptyPage };
