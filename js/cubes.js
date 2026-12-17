// Board — the cube screen. 2×4 (portrait) or 4×2 (landscape) cubes per page, filling the screen.
//
// Built for the compositor: a cube is three flat layers (shadow, skirt, face) moved only with
// transforms, never a tree of 3D planes. That keeps every frame on the GPU (no re-paint, no 3D
// plane sorting, nothing intersecting), and makes every cube identical and mirror-symmetric.
// The skirt is the cube's side seen from slightly above; the face slides over it when you press
// (key travel), when it lifts (edit), and with device tilt (parallax).
// Pages are the faces of one big cube: a single flat layer per page turns in 3D while swiping.
import { Spring, Velocity, rubber, reduced } from './motion.js';
import { fb } from './feedback.js';
import { store } from './store.js';
import { toolById } from './registry.js';
import { FACES } from './faces.js';
import { glyphMarkup, toolMarkup } from './icons.js';

const LONG_PRESS = 430, SLOTS = 8, RADIUS = .21;
const div = (cls, html) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const emptyPage = () => Array(SLOTS).fill(null);
const DEFAULT_LOC = { lat: 41.0082, lon: 28.9784, name: 'İstanbul' };
// the place the location cubes use: the one chosen in any tool (shared), else İstanbul, said as the default
const ns = (v, p, n) => `${Math.abs(v).toFixed(1)}°${v >= 0 ? p : n}`;
function placeOf() {
  const l = store.tool('_global').get('loc', null), p = l || DEFAULT_LOC, name = p.name || `${ns(p.lat, 'K', 'G')} ${ns(p.lon, 'D', 'B')}`;
  return { short: l ? name : `${name} · varsayılan`, long: l ? name : `${name} (varsayılan konum; Ayarlar › Konum'dan değiştir)` };
}
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 80));

// Text on a colour fill: black on light colours; white on darker ones, with the fill darkened just enough
// for 4.5:1 (WCAG AA for normal text). iOS blue #0A84FF becomes #0975E3 under white, the look stays.
export function inkPair(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(String(hex))) return { ink: '#fff', fill: hex };
  if (luminance(hex) > .3) return { ink: '#000', fill: hex };
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255];
  let fill = hex;
  for (let f = 1; f > .3 && 1.05 / (luminance(fill) + .05) < 4.5; f -= .01)
    fill = '#' + rgb.map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
  return { ink: '#fff', fill };
}
// The accent as text on the page: in the light theme darkened, in the dark theme lightened, until it reads
// at 4.5:1 on the grey of a button or chip (the worst background it sits on). Category colours like #64D2FF
// are made for dark surfaces and nearly vanish on light ones otherwise.
export function accentText(hex, light) {
  if (!/^#[0-9a-f]{6}$/i.test(String(hex))) return hex;
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255];
  const bg = light ? luminance('#e5e5ea') : luminance('#2c2c2e'), ok = c => { const l = luminance(c); return (Math.max(l, bg) + .05) / (Math.min(l, bg) + .05) >= 4.5; };
  const at = f => '#' + rgb.map(v => Math.round(light ? v * f : v + (255 - v) * (1 - f)).toString(16).padStart(2, '0')).join('');
  let out = hex;
  for (let f = 1; f > 0 && !ok(out); f -= .02) out = at(f);
  return out;
}
export function luminance(hex) {
  const n = parseInt(String(hex).slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}

// A live value never breaks over two lines or runs out of its face: one that does not fit is set smaller.
const FIT = '.cf-mid, .cf-big, .cf-huge, .cf-count';
function fitFace(b) {
  if (!b.face) return;
  for (const el of b.face.querySelectorAll(FIT)) {
    el.style.fontSize = '';
    const over = el.scrollWidth - el.clientWidth;
    if (over > .5 && el.clientWidth > 0) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * el.clientWidth / el.scrollWidth * .97 + 'px';
  }
}
export class Board {
  constructor(stage, cb = {}) {
    this.stage = stage; this.cb = cb;
    this.world = div('world'); this.float = div('float-layer');
    this.beyond = div('beyond', '<span>Kitaplık</span><svg viewBox="0 0 24 24" class="ico"><path d="m9 6 6 6-6 6"/></svg>');
    stage.append(this.world, this.float, this.beyond);
    this.pages = new Map();           // absolute index → { index, k, el, blocks: Map(slot→block), wells: [] }
    this.page = 0; this.edit = false; this.visible = true; this.g = null; this.first = true;
    this.pullY = 0; this.par = [0, 0]; this.e = 10; this.cw = this.ch = 100; this.r = 20;
    this.angle = new Spring(0, { onUpdate: () => this.applyWorld(), precision: .02, kind: 'page' });
    this.tilt = new Spring([0, 0], { onUpdate: () => this.applyTilt(), precision: .002 });
    this.pullS = new Spring(0, { onUpdate: v => { this.pullY = v; this.applyWorld(); }, precision: .2 });
    this.byEl = new WeakMap();
    stage.addEventListener('pointerdown', e => this.down(e));
    stage.addEventListener('pointermove', e => this.move(e));
    stage.addEventListener('pointerup', e => this.up(e));
    stage.addEventListener('pointercancel', e => this.up(e, true));
    stage.addEventListener('lostpointercapture', e => { if (this.g && this.g.id === e.pointerId) this.up(e, true); });
    stage.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = this.blockOf(e.target); if (b) { e.preventDefault(); this.tap(b); } });
    stage.addEventListener('contextmenu', e => e.preventDefault());
    new ResizeObserver(() => this.relayout()).observe(stage);
    setInterval(() => { this.tickFaces(); this.heal(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.heal(); });
    setInterval(() => this.shine(), 14000);
  }

  // ——— data ———
  get layout() { return store.layout; }
  get count() { return this.layout.length; }
  save() { store.saveLayout(); }

  // ——— geometry: fill the screen, keep the cells near-cubic ———
  measure() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight; if (!W || !H) return false;
    const set = store.settings, m = clamp(Math.min(W, H) * .04, 12, 28);
    const land = W > H * 1.05, cols = land ? 4 : 2, rows = land ? 2 : 4;
    const G = Math.round(Math.min((W - 2 * m) / cols, (H - 2 * m) / rows) * .085);
    let cw = (W - 2 * m - (cols - 1) * G) / cols, ch = (H - 2 * m - (rows - 1) * G) / rows;
    if (cw / ch > 1.3) cw = ch * 1.3; else if (cw / ch < .8) ch = cw / .8;
    cw = Math.floor(cw); ch = Math.floor(ch);
    // Keycap: the top face sits inside its base, so a wall shows on every side, deepest at the front.
    const e = Math.round(Math.min(cw, ch) * (.035 + set.depth * .09));    // front wall
    const sw = Math.max(2, Math.round(e * .42)), tw = Math.max(2, Math.round(sw * .7));   // side / back wall
    const ro = Math.round(Math.min(cw, ch - e) * RADIUS);                 // base radius
    const fw = cw - 2 * sw, fh = ch - e - tw, r = Math.max(4, ro - Math.round(sw * .8));   // face, concentric with the base
    const bw = cols * cw + (cols - 1) * G, bh = rows * ch + (rows - 1) * G;
    Object.assign(this, { W, H, cols, rows, cw, ch, G, e, sw, tw, fw, fh, r, ro, bw, bh, R: bw / 2, S: Math.min(fw, fh), f: 1 });
    const st = this.stage.style;
    for (const [k, v] of Object.entries({ cw, ch, fw, fh, e, sw, tw, r, ro, G })) st.setProperty('--' + k, v + 'px');
    const left = Math.round((W - bw) / 2), top = Math.round((H - bh) / 2);
    for (const el of [this.world, this.float]) Object.assign(el.style, { width: bw + 'px', height: bh + 'px', left: left + 'px', top: top + 'px' });
    this.world.style.perspective = Math.round(Math.max(W, H) * 1.5) + 'px';
    return true;
  }
  pos(i) { const c = i % this.cols, r = Math.floor(i / this.cols); return [c * (this.cw + this.G), r * (this.ch + this.G)]; }
  restZ() { return this.edit ? .3 : 0; }
  relayout() {
    if (!this.measure()) return;
    for (const p of this.pages.values()) {
      p.wells.forEach((w, i) => { const [x, y] = this.pos(i); w.style.transform = `translate(${x}px, ${y}px)`; });
      for (const b of p.blocks.values()) { const [x, y] = this.pos(b.slot); b.sp.set([x, y, null, null, null, null]); }
    }
    this.applyTilt(); this.applyWorld();
  }

  // ——— pages ———
  render() {
    for (const p of this.pages.values()) this.destroyPage(p);
    this.pages.clear();
    this.page = clamp(this.page, 0, this.count - 1);
    this.measure();
    this.buildPage(this.page);
    this.applyWorld();
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    if (this.first) { this.assemble(); this.first = false; }
    this.prepareNeighbours();
  }
  // Neighbour pages are built when the main thread is idle, never in the middle of a gesture.
  prepareNeighbours() {
    const want = this.page;
    idle(() => {
      if (want !== this.page || this.turning || (this.g && this.g.mode === 'page')) return;
      for (const i of [this.page - 1, this.page + 1]) if (i >= 0 && i < this.count && !this.pages.has(i)) this.buildPage(i);
      this.applyWorld();
    });
  }
  buildPage(index) {
    const el = div('page');
    const p = { index, k: index - this.page, el, blocks: new Map(), wells: [] };
    for (let i = 0; i < SLOTS; i++) { const w = div('well', '<span></span>'); w.dataset.slot = i; const [x, y] = this.pos(i); w.style.transform = `translate(${x}px, ${y}px)`; el.append(w); p.wells.push(w); }
    (this.layout[index] || []).forEach((d, i) => { if (d) this.makeBlock(p, i, d); });
    this.updateWells(p);
    this.pages.set(index, p); this.world.append(el);
    el.style.visibility = p.k === 0 ? '' : 'hidden';
    return p;
  }
  destroyPage(p) { for (const b of p.blocks.values()) this.unmountFace(b); p.el.remove(); }
  updateWells(p) { p.wells.forEach((w, i) => w.classList.toggle('filled', !!(this.layout[p.index] && this.layout[p.index][i]))); }
  cur() { return this.pages.get(this.page); }

  applyWorld() {
    const a = this.angle.value, turning = Math.abs(a) > .01;
    const t = this.pullY ? `translate3d(0, ${this.pullY.toFixed(2)}px, 0)` : '';
    this.world.style.transform = t; this.float.style.transform = t;
    for (const p of this.pages.values()) {
      const ang = a + p.k * 90, show = p.k === 0 || (turning && Math.abs(ang) < 90);
      p.el.style.visibility = show ? '' : 'hidden';
      if (turning && show) { p.el.classList.add('turning'); p.el.style.transform = `translateZ(${-this.R}px) rotateY(${ang.toFixed(3)}deg) translateZ(${this.R}px)`; }
      else if (p.el.classList.contains('turning')) { p.el.classList.remove('turning'); p.el.style.transform = ''; }
    }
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
    let adj = this.pages.get(this.page + dir);
    if (!adj || adj.index !== target) {
      if (adj) { this.destroyPage(adj); this.pages.delete(adj.index); }
      adj = this.pages.get(target);
      if (adj) this.pages.delete(target), this.destroyPage(adj);
      adj = this.buildPage(target);
    }
    adj.k = dir;
    fb.page();
    this.cb.onPage && this.cb.onPage(target, this.count);
    this.turnTo = target;
    const ok = await this.angle.to(-dir * 90, { v, kind: 'page' });
    if (this.turnTo === target) this.turnTo = null;
    if (ok) { this.settle(target); this.wave(dir > 0 ? 0 : this.bw, this.bh / 2, .32, false); }
  }
  // A finger lands while a turn is still running. Past halfway the turn counts as done: commit it and
  // carry the angle over, so the new swipe continues to the following page instead of redoing this one.
  catchTurn() {
    const t = this.turnTo, a = this.angle.value; this.angle.stop();
    if (t == null) return;
    this.turnTo = null;
    const d = Math.sign(t - this.page);
    if (d && Math.abs(a) >= 45) { this.settle(t, false); this.prepareTurn(); this.angle.set(a + d * 90); }
    else this.cb.onPage && this.cb.onPage(this.page, this.count);
  }
  settle(target, sound = true) {
    this.page = target;
    for (const [i, p] of [...this.pages]) if (Math.abs(i - target) > 1 || i >= this.count) { this.destroyPage(p); this.pages.delete(i); }
    for (const p of this.pages.values()) p.k = p.index - target;
    this.angle.set(0);
    this.applyTilt();
    if (sound) fb.thock(.45);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    this.tickFaces();
    this.prepareNeighbours();
  }

  // ——— blocks ———
  makeBlock(p, slot, data) {
    const t = toolById[data.id]; if (!t) return null;
    const el = div('block'), bob = div('cb-bob'), shadow = div('cb-shadow'), skirt = div('cb-skirt'), face = div('cb-face');
    bob.append(shadow, skirt, face); el.append(bob);
    p.el.append(el);
    const b = { el, bob, shadow, skirt, face, faces: { front: face }, slot, data, tool: t, page: p, flipT: '', sz: null };
    bob.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
    const [x, y] = this.pos(slot);
    // spring: x, y, z (−1 pressed … 0 rest … 1+ lifted), tilt x/y (deg), scale
    b.sp = new Spring([x, y, this.restZ(), 0, 0, 1], { onUpdate: () => this.applyBlock(b), precision: .01, kind: 'pop' });
    b.sp.set([x, y, this.restZ(), 0, 0, 1]);
    this.styleBlock(b, data); this.mountFace(b, data);
    face.tabIndex = 0; face.setAttribute('role', 'button');   // its label is set in mountFace (location cubes add the place)
    p.blocks.set(slot, b); this.byEl.set(el, b);
    return b;
  }
  applyBlock(b) {
    const [x, y, z, rx, ry, s] = b.sp.x, e = this.e;
    const tilt = (Math.abs(rx) > .01 || Math.abs(ry) > .01) ? ` perspective(${Math.round(this.cw * 4)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)` : '';
    b.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)${tilt} scale(${s.toFixed(4)})`;
    // the face travels over the skirt: pressed → sinks (skirt shrinks), lifted → rises
    const [px, py] = b.page.index === this.page ? this.par : [0, 0];
    const fy = (z < 0 ? -z * e * .82 : -Math.min(z * e * .4, this.tw * .8)) + py;
    b.face.style.transform = `translate3d(${px.toFixed(2)}px, ${fy.toFixed(2)}px, 0)${b.flipT}`;
    const lz = Math.max(0, z), sz = Math.round(lz * 100) + ':' + Math.round(px) + ':' + Math.round(py);
    if (sz !== b.sz) { b.sz = sz; b.shadow.style.transform = `translate3d(${(-px * .6).toFixed(1)}px, ${(lz * e * 1.6 - py * .4).toFixed(1)}px, 0) scale(${(1 + lz * .05).toFixed(3)})`; b.shadow.style.opacity = (1 - lz * .3).toFixed(3); }
  }
  // Parallax: the faces slide over their skirts the way the light would show the sides.
  applyTilt() {
    // never more than the wall is wide, so the face can't slide off its base
    const [ux, uy] = this.tilt.value;
    this.par = [-ux * this.sw * .85, uy < 0 ? -uy * this.e * .35 : -uy * this.tw * .8];
    const p = this.cur(); if (!p) return;
    for (const b of p.blocks.values()) if (!b.sp.moving) this.applyBlock(b);
  }
  colorOf(data, t = toolById[data.id]) { return data.color || t.sys.color; }
  styleBlock(b, data) {
    const t = toolById[data.id], c = this.colorOf(data, t), style = store.settings.style;
    const tinted = !!data.color || style === 'color';
    // a colour cube under white text is darkened just enough to read at 4.5:1 (iOS blue → #0975E3)
    b.el.style.setProperty('--c', tinted ? inkPair(c).fill : c);
    b.el.classList.toggle('tinted', tinted);
    b.el.classList.toggle('ink-dark', (tinted && luminance(c) > .3) || (!tinted && style === 'porcelain'));
  }
  mountFace(b, data) {
    const t = toolById[data.id], F = FACES[data.id], live = store.settings.live && F, faceEl = b.face;
    faceEl.replaceChildren();
    const cf = div('cf' + (live ? (F.full ? ' full' : ' live') : ''));
    const head = div('cf-head', glyphMarkup(t.sys.key)), body = div('cf-live'), foot = div('cf-foot');
    const plc = live && F.place ? placeOf() : null;
    if (plc) cf.classList.add('placed');
    foot.append(div('cf-name', esc(t.name)), plc ? div('cf-cat place', esc(plc.short)) : div('cf-cat', esc(t.sys.name)));
    if (plc) { faceEl.setAttribute('aria-label', `${t.name}, ${plc.long}. ${F.src || ''}`.trim()); faceEl.title = `${plc.long}\n${F.src || ''}`.trim(); }
    else { faceEl.setAttribute('aria-label', t.name); faceEl.removeAttribute('title'); }
    if (!live) cf.append(div('cf-mark', toolMarkup(t)));
    cf.append(head, body, foot);
    cf.append(div('rm', '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M7 12h10"/></svg>'));   // pointer shortcut; keyboard and screen readers remove from the cube's own sheet
    faceEl.append(cf);
    let inst = null;
    if (live) {
      const api = {
        ink: () => (b.ink ||= getComputedStyle(faceEl).color),
        accent: () => (b.acc ||= getComputedStyle(head).color),
        active: () => this.visible && b.page.index === this.page && !this.angle.moving && !(this.g && this.g.mode === 'page'),
        store: id => store.tool(id),
        loc: () => store.tool('_global').get('loc', null) || DEFAULT_LOC,
      };
      try { inst = F.mount(body, api) || {}; } catch (e) { console.error('face', data.id, e); }
    }
    b.inst = inst;
    if (inst) requestAnimationFrame(() => fitFace(b));
    return inst;
  }
  unmountFace(b) { try { b.inst && b.inst.cleanup && b.inst.cleanup(); } catch {} b.inst = null; }
  // Safety net: with no finger down and nothing animating, the board must rest flat on one page. If a
  // turn was ever left half-way (an interrupted gesture, the app sent to the background mid-turn…),
  // ease it back instead of leaving the neighbour page standing on its edge over the cubes.
  heal() {
    if (this.g || this.turning || this.angle.moving || this.pullS.moving) return;
    if (Math.abs(this.angle.value) > .01) { this.turnTo = null; this.angle.to(0, { kind: 'page' }); }
    else if (Math.abs(this.pullY || 0) > .5) this.pullS.to(0, { kind: 'pop' });
    else for (const p of this.pages.values()) if (p.k !== 0 && p.el.style.visibility !== 'hidden') this.applyWorld();
  }
  tickFaces() {
    if (!this.visible || !store.settings.live || document.hidden) return;
    const p = this.cur(); if (!p) return;
    const now = new Date();
    for (const b of p.blocks.values()) if (b.inst && b.inst.update) { try { b.inst.update(now); this.placeLine(b); fitFace(b); } catch (e) { console.error(e); } }
  }
  // the place under a location cube follows a change made in a tool
  placeLine(b) {
    const el = b.face.querySelector('.cf-cat.place'); if (!el) return;
    const p = placeOf(); if (el.textContent === p.short) return;
    el.textContent = p.short; const F = FACES[b.data.id];
    b.face.setAttribute('aria-label', `${b.tool.name}, ${p.long}. ${F.src || ''}`.trim()); b.face.title = `${p.long}\n${F.src || ''}`.trim();
  }
  refreshFaces() { for (const p of this.pages.values()) for (const b of p.blocks.values()) { this.unmountFace(b); b.ink = b.acc = null; this.styleBlock(b, b.data); this.mountFace(b, b.data); } }
  colors(page = this.page) { return (this.layout[page] || []).filter(Boolean).map(d => this.colorOf(d)); }

  // First paint: cubes drop onto the board one after another.
  assemble() {
    const p = this.cur(); if (!p || reduced()) return;
    [...p.blocks.values()].sort((a, b) => a.slot - b.slot).forEach((b, n) => {
      const [x, y] = this.pos(b.slot);
      b.sp.set([x, y - this.ch * .35, 1.6, -10, 0, 1.08]);
      b.el.style.opacity = 0;
      setTimeout(() => {
        b.el.classList.add('fade'); b.el.style.opacity = '';
        b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
        setTimeout(() => { fb.thock(.5); b.el.classList.remove('fade'); }, 220);
      }, 80 + n * 50);
    });
    setTimeout(() => this.shine(), 1600);
  }

  // ——— play ———
  // A wave through the page: every cube hops, later the farther it is from (ox, oy) in board pixels.
  wave(ox = this.bw / 2, oy = this.bh / 2, power = 1, wobble = true) {
    const p = this.cur(); if (!p || reduced() || this.edit || !this.visible) return;
    const span = Math.max(this.cw, this.ch), rnd = () => (Math.random() - .5) * 2;
    for (const b of p.blocks.values()) {
      const [x, y] = this.pos(b.slot), d = Math.hypot(x + this.cw / 2 - ox, y + this.ch / 2 - oy) / span;
      setTimeout(() => {
        if (b.page.index !== this.page || this.edit || (this.g && this.g.b === b)) return;
        const t = wobble ? 150 * power : 0;
        b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop', v: [0, -this.ch * 2.2 * power, 30 * power, rnd() * t, rnd() * t, 2.2 * power] });
      }, d * 75);
    }
  }
  // A sheen of light runs across the faces, corner to corner.
  shine() {
    const p = this.cur(); if (!p || reduced() || !this.visible || this.edit || this.g || this.angle.moving || document.hidden) return;
    for (const b of p.blocks.values()) {
      const [x, y] = this.pos(b.slot), d = (x + y) / (this.bw + this.bh);
      setTimeout(() => { b.el.classList.remove('shine'); void b.face.offsetWidth; b.el.classList.add('shine'); setTimeout(() => b.el.classList.remove('shine'), 1300); }, d * 700);
    }
  }

  // ——— press / tap ———
  pressAt(b, e, strength = 1) {
    const r = b.face.getBoundingClientRect();
    const u = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1), v = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    b.face.style.setProperty('--lx', `${50 + u * 40}%`); b.face.style.setProperty('--ly', `${50 + v * 40}%`);
    b.el.classList.add('pressed');
    b.sp.to([null, null, this.restZ() - strength, -v * 5 * strength, u * 5 * strength, 1 - .02 * strength], { kind: 'press' });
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
    return { id: b.data.id, tool: t, color: t.sys.color, block: b, rect: b.face.getBoundingClientRect(), radius: this.r,
      base: cs.getPropertyValue('--base').trim() || c, glyph: cs.getPropertyValue('--gc').trim() || c };
  }
  landing(id) { const b = this.find(id); return b ? { rect: b.face.getBoundingClientRect(), radius: this.r, block: b } : null; }
  blockOf(target) { const el = target && target.closest && target.closest('.block'); return el ? this.byEl.get(el) : null; }
  find(id) { const p = this.cur(); if (!p) return null; for (const b of p.blocks.values()) if (b.data.id === id) return b; return null; }
  launched(b, on) { b && b.el.classList.toggle('launched', on); }
  // A closing tool lands back into its cube: a short, heavy bump.
  receive(b) {
    if (!b) return;
    this.launched(b, false);
    const [x, y] = this.pos(b.slot);
    // the face lands where the tool left it, then the key dips and springs back: no jump at hand-over
    b.sp.set([x, y, this.restZ(), 0, 0, 1]);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop', v: [0, 0, -9, 0, 0, -.12] });
    fb.thock(.8);
  }
  setVisible(v) { this.visible = v; this.stage.classList.toggle('inert', !v); if (v) this.tickFaces(); }

  // ——— gestures ———
  down(e) {
    if (this.g || !this.visible || (e.pointerType === 'mouse' && e.button !== 0)) return;
    fb.unlock();
    const b = this.blockOf(e.target), well = e.target.closest('.well'), rm = !!e.target.closest('.rm');
    // face buttons (play/pause, +1 …) act in place: they never open the tool
    const act = !this.edit && b && b.inst && b.inst.action ? e.target.closest('.cf-act') : null;
    const g = this.g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), b, well, rm, act, mode: 'pending', vel: new Velocity() };
    g.vel.add(e.clientX, e.clientY);
    try { this.stage.setPointerCapture(e.pointerId); } catch {}
    if (act) { act.classList.add('down'); this.pressAt(b, e, .25); g.lp = setTimeout(() => this.longPress(g), LONG_PRESS); }
    else if (b && !rm) {
      this.pressAt(b, e, this.edit ? .5 : 1);
      g.lp = setTimeout(() => this.longPress(g), LONG_PRESS);
    } else if (!b) g.lp = setTimeout(() => { if (this.g === g && g.mode === 'pending' && !this.edit) { g.mode = 'none'; this.setEdit(true); fb.lift(); } }, LONG_PRESS + 120);
  }
  move(e) {
    const g = this.g; if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY; g.vel.add(g.x, g.y);
    const dx = g.x - g.x0, dy = g.y - g.y0, dist = Math.hypot(dx, dy);
    if (g.mode === 'pending' && dist > 9) {
      clearTimeout(g.lp); if (g.act) g.act.classList.remove('down');
      if (this.edit && g.b && !g.rm) this.startDrag(g);
      else if (Math.abs(dx) >= Math.abs(dy) * .7) { g.mode = 'page'; this.releaseBlock(g.b, false); this.catchTurn(); this.prepareTurn(); g.a0 = this.angle.value; }
      else if (dy > 0 && !this.edit) { g.mode = 'pull'; this.releaseBlock(g.b, false); this.pullS.stop(); }
      else { g.mode = 'none'; this.releaseBlock(g.b, false); }
    }
    if (g.mode === 'armed' && dist > 5) this.startDrag(g);
    if (g.mode === 'drag') this.dragMove(g);
    else if (g.mode === 'page') {
      let a = g.a0 + dx / this.bw * 90;
      const last = this.page >= this.count - 1, lo = last ? 0 : -90, hi = this.page <= 0 ? 0 : 90;
      if (a < lo) a = lo + rubber(a - lo, 40); if (a > hi) a = hi + rubber(a - hi, 40);
      this.angle.set(clamp(a, -90, 90));
      if (last && !this.edit) {
        const p = clamp(-this.angle.value / 13, 0, 1); // ≈ 35% of the board width, past the rubber band
        if (p >= 1 && !g.armedLib) { g.armedLib = true; fb.tick(true); } else if (p < 1 && g.armedLib) { g.armedLib = false; fb.tick(); }
        this.showBeyond(p);
      }
    } else if (g.mode === 'pull') {
      const y = rubber(Math.max(0, dy), this.H * .5, .7);
      this.pullS.set(y);
      const p = clamp(y / 70, 0, 1);
      if (p >= 1 && !g.armedPull) { g.armedPull = true; fb.tick(true); } else if (p < 1 && g.armedPull) { g.armedPull = false; fb.tick(); }
      this.cb.onPull && this.cb.onPull(p, false);
    }
  }
  // make sure the page we may turn to exists before the finger gets there
  prepareTurn() { for (const i of [this.page - 1, this.page + 1]) if (i >= 0 && i < this.count && !this.pages.has(i)) this.buildPage(i); }
  showBeyond(p) {
    const s = this.beyond.style;
    s.opacity = p; s.transform = `translate3d(${((1 - p) * 24).toFixed(1)}px, -50%, 0) scale(${(.86 + p * .14).toFixed(3)})`;
    this.beyond.classList.toggle('armed', p >= 1);
  }
  up(e, cancel = false) {
    const g = this.g; if (!g || e.pointerId !== g.id) return;
    this.g = null; clearTimeout(g.lp); clearTimeout(g.edgeT);
    const dt = performance.now() - g.t0;
    if (g.mode === 'pending') {
      if (cancel) { if (g.act) g.act.classList.remove('down'); this.releaseBlock(g.b, false); return; }
      if (g.b && g.rm && this.edit) { const pg = this.page, sl = g.b.slot, d = g.b.data; this.removeSlot(pg, sl); this.cb.onRemoved && this.cb.onRemoved(pg, sl, d); return; }
      if (g.act) { g.act.classList.remove('down'); this.releaseBlock(g.b, false); try { g.b.inst.action(); } catch (err) { console.error(err); } return; }
      if (g.b) { this.releaseBlock(g.b); if (dt < 900) this.tap(g.b); return; }
      if (g.well && this.edit) { fb.select(); return this.cb.onEditSlot && this.cb.onEditSlot({ page: this.page, slot: +g.well.dataset.slot, data: null }); }
      if (this.edit) this.setEdit(false);
      return;
    }
    if (g.mode === 'armed') { this.releaseBlock(g.b); return; }
    if (g.mode === 'drag') return this.drop(g);
    if (g.mode === 'page') {
      const [vx] = g.vel.get(), va = vx / this.bw * 90, a = this.angle.value;
      // a quick flick turns the page however short it was; a slow drag turns it past a third of the way
      const flick = Math.abs(vx) > 280 ? (vx < 0 ? 1 : -1) : 0, far = a < -30 ? 1 : a > 30 ? -1 : 0;
      let dir = flick ? (far === -flick || (Math.sign(a) === flick && Math.abs(a) > 8) ? 0 : flick) : far;
      const beyond = !!g.armedLib && !cancel;
      if (this.page + dir < 0 || this.page + dir >= this.count) dir = 0;
      if (dir) this.goPage(this.page + dir, va); else this.angle.to(0, { v: va, kind: 'page' });
      this.showBeyond(0);
      if (beyond) this.cb.onBeyond && this.cb.onBeyond();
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
    if (g.act) { g.act.classList.remove('down'); g.act = null; }
    fb.lift();
    if (!this.edit) this.setEdit(true, g.b);
    g.mode = 'armed';
    const [x, y] = this.pos(g.b.slot);
    g.b.el.classList.remove('pressed');
    g.b.sp.to([x, y, 1.2, 0, 0, 1.05], { kind: 'pop' });
  }

  // ——— edit mode ———
  setEdit(on, except = null) {
    if (on === this.edit) return;
    this.edit = on;
    this.stage.classList.toggle('editing', on);
    if (on) { const L = this.layout; if (L[L.length - 1].some(Boolean)) { L.push(emptyPage()); const i = L.length - 1; if (Math.abs(i - this.page) <= 1 && !this.pages.has(i)) this.buildPage(i); } }
    else this.trimPages();
    let n = 0;
    for (const p of this.pages.values()) for (const b of p.blocks.values()) {
      if (b === except) continue;
      const [x, y] = this.pos(b.slot), delay = (n++ % SLOTS) * 22;
      setTimeout(() => b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }), delay);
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
    this.float.append(b.el);          // lift out of the page so page turns don't carry it
    b.page.blocks.delete(b.slot);
    g.bx = x; g.by = y;
    b.sp.to([x, y, 1.5, 0, 0, 1.07], { kind: 'drag' });
    fb.lift();
  }
  dragMove(g) {
    const b = g.b, dx = g.x - g.x0, dy = g.y - g.y0;
    const [vx, vy] = g.vel.get();
    b.sp.to([g.bx + dx, g.by + dy, 1.5, clamp(-vy * .01, -12, 12), clamp(vx * .01, -12, 12), 1.07], { kind: 'drag' });
    // which slot is under the finger
    const wr = this.world.getBoundingClientRect(), px = g.x - wr.left, py = g.y - wr.top;
    const c = clamp(Math.floor((px + this.G / 2) / (this.cw + this.G)), 0, this.cols - 1), r = clamp(Math.floor((py + this.G / 2) / (this.ch + this.G)), 0, this.rows - 1);
    const slot = r * this.cols + c;
    if (slot !== g.hover) { g.hover = slot; clearTimeout(g.swapT); g.swapT = setTimeout(() => this.hoverSlot(g, slot), 110); }
    // edge → turn the page
    const sr = this.stage.getBoundingClientRect();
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
    const from = g.from, L = this.layout, page = this.page;
    let slot = g.hover;
    if (from.page === page) slot = from.slot;
    else {
      // dropped on another page: swap with whatever sits there
      const there = L[page][slot];
      L[page][slot] = L[from.page][from.slot]; L[from.page][from.slot] = there;
      const p = this.cur(), occ = p.blocks.get(slot);
      if (occ) { this.unmountFace(occ); occ.el.remove(); p.blocks.delete(slot); }
      const fp = this.pages.get(from.page);
      if (fp && there) this.makeBlock(fp, from.slot, there);
      if (fp) this.updateWells(fp);
    }
    const p = this.cur();
    p.el.append(b.el); b.page = p; b.slot = slot; p.blocks.set(slot, b);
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
      nb.sp.set([x, y - this.ch * .3, 2, -12, 6, 1.1]);
      nb.el.style.opacity = 0;
      requestAnimationFrame(() => { nb.el.classList.add('fade'); nb.el.style.opacity = ''; nb.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); });
      setTimeout(() => { fb.thock(); nb.el.classList.remove('fade'); }, 190);
      this.updateWells(p);
    }
  }
  // Module change: the face flips over like a flap and comes back with the new module.
  async rollTo(b, data) {
    const [x, y] = this.pos(b.slot), persp = Math.round(this.cw * 3.2);
    fb.flip();
    b.sp.to([x, y, this.restZ() + .6, 0, 0, 1.02], { kind: 'ui' });
    let swapped = false;
    const s = new Spring(0, { precision: .2, onUpdate: v => {
      if (v > 90 && !swapped) {
        swapped = true;
        this.unmountFace(b); b.data = data; b.tool = toolById[data.id]; b.ink = b.acc = null;
        this.styleBlock(b, data); this.mountFace(b, data);
      }
      b.flipT = ` perspective(${persp}px) rotateX(${(v <= 90 ? -v : 180 - v).toFixed(2)}deg)`;
      this.applyBlock(b);
    } });
    await s.to(180, { kind: 'pop' });
    b.flipT = ''; this.applyBlock(b);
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
    await b.sp.to([x, y + this.ch * .04, -1, 0, 0, .72], { kind: 'press' });
    this.unmountFace(b); b.el.remove();
    this.updateWells(p);
  }
  // Put a tool on the first free slot (current page first). Returns {page, slot}.
  pin(id) {
    const L = this.layout, order = [this.page, ...L.map((_, i) => i).filter(i => i !== this.page)];
    for (const pg of order) { const s = L[pg].findIndex(x => !x); if (s >= 0) { this.setSlot(pg, s, { id }); return { page: pg, slot: s }; } }
    L.push(emptyPage()); L[L.length - 1][0] = { id }; this.save();
    if (Math.abs(L.length - 1 - this.page) <= 1 && !this.pages.has(L.length - 1)) this.buildPage(L.length - 1);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    return { page: L.length - 1, slot: 0 };
  }
  // Without dragging: swap the cube at (page, slot) with whatever is at (toPage, toSlot), empty or not.
  moveTo(page, slot, toPage, toSlot) {
    const L = this.layout; if (!L[page] || !L[toPage] || (page === toPage && slot === toSlot)) return false;
    [L[page][slot], L[toPage][toSlot]] = [L[toPage][toSlot], L[page][slot]]; this.save();
    if (page === toPage) {
      const p = this.pages.get(page);
      if (p) {
        const a = p.blocks.get(slot), b = p.blocks.get(toSlot); p.blocks.delete(slot); p.blocks.delete(toSlot);
        for (const [blk, s] of [[a, toSlot], [b, slot]]) if (blk) { blk.slot = s; p.blocks.set(s, blk); const [x, y] = this.pos(s); blk.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); }
        this.updateWells(p);
      }
    } else for (const [pg, s] of [[page, slot], [toPage, toSlot]]) {
      const p = this.pages.get(pg); if (!p) continue;
      const old = p.blocks.get(s); if (old) { this.unmountFace(old); old.el.remove(); p.blocks.delete(s); }
      if (L[pg][s]) this.makeBlock(p, s, L[pg][s]);
      this.updateWells(p);
    }
    fb.tick(true);
    return true;
  }
  unpin(id) { this.layout.forEach((pg, pi) => pg.forEach((s, si) => { if (s && s.id === id) this.setSlot(pi, si, null); })); }

  recolor(page, slot) {
    const p = this.pages.get(page), b = p && p.blocks.get(slot); if (!b) return;
    b.data = this.layout[page][slot]; b.ink = b.acc = null; this.styleBlock(b, b.data);
    this.unmountFace(b); this.mountFace(b, b.data);
  }
  // ux, uy: −1 … 1 (left/right, towards/away)
  setParallax(ux, uy) { this.tilt.to([clamp(ux, -1, 1), clamp(uy, -1, 1)], { kind: 'ui' }); }
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export const SLOTS_PER_PAGE = SLOTS;
export { emptyPage };
