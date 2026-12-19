// Board — the cube screen. 2×4 (portrait) or 4×2 (landscape) cells per page, filling the screen.
// A cube takes one cell, or two: wide (2×1) or tall (1×2). A page is an ordered list of entries (a cube or
// null, an empty cell) that always adds up to 8 cells; where each entry stands is worked out for the current
// orientation (pack), so one board reflows between portrait and landscape.
//
// Built for the compositor: a cube is two flat layers (a soft shadow and the face) moved only with
// transforms, never a tree of 3D planes. That keeps every frame on the GPU (no re-paint, no 3D
// plane sorting, nothing intersecting), and makes every cube identical and mirror-symmetric.
// The face is the whole cube: a flat tile with no rim. It never moves inside its cell (a pressed cube
// shrinks, a lifted one grows its shadow). Nothing follows the device's tilt: a shadow that
// slid with the tilt filled some gaps and not others, so the spacing looked uneven.
// The board is flat, with no 3D at all: pages slide side by side and cubes never lean. On iOS, 3D-turned
// layers (page turns, leaning cubes) were left behind as stale, shifted copies under the cubes.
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
// cube sizes: w = wide (2 cells side by side), t = tall (2 cells one above the other)
export const SIZES = { w: [2, 1], t: [1, 2] };
export const cellsOf = e => (e && SIZES[e.size] ? 2 : 1);
export const pageCells = pg => pg.reduce((n, e) => n + cellsOf(e), 0);
// Brings a page back to exactly 8 cells: empty cells are added at the end, or taken away (from the end) when a
// cube grew. With no empty cell left, the last cubes (never `keep`) leave the page; they are returned.
export function fitPage(pg, keep = null) {
  let n = pageCells(pg); const out = [];
  while (n > SLOTS) {
    let i = pg.lastIndexOf(null);
    if (i < 0) { for (let k = pg.length - 1; k >= 0; k--) if (pg[k] !== keep) { i = k; break; } if (i < 0) break; out.push(pg[i]); }
    n -= cellsOf(pg[i]); pg.splice(i, 1);
  }
  while (n < SLOTS) { pg.push(null); n++; }
  return out;
}
const DEFAULT_LOC = { lat: 41.0082, lon: 28.9784, name: 'İstanbul' };
// the place the location cubes use: the one chosen in any tool (shared), else İstanbul, said as the default
const ns = (v, p, n) => `${Math.abs(v).toFixed(1)}°${v >= 0 ? p : n}`;
function placeOf() {
  const l = store.tool('_global').get('loc', null), p = l || DEFAULT_LOC, name = p.name || `${ns(p.lat, 'K', 'G')} ${ns(p.lon, 'D', 'B')}`;
  return { short: l ? name : `${name} · varsayılan`, long: l ? name : `${name} (varsayılan konum; Ayarlar › Konum'dan değiştir)` };
}
// a CSS colour (a variable, color-mix…) as the plain rgb() a canvas understands, resolved where it is used
function cssColor(el, v) { const e = document.createElement('i'); e.style.cssText = `display:none;color:${v}`; el.append(e); const c = getComputedStyle(e).color; e.remove(); return c; }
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
const FIT = '.cf-mid, .cf-big, .cf-huge, .cf-count';   // a cube's name is never shrunk: every name has the same size
// Big numbers shrink to fit their cube. Only a text or a width that changed is measured again, and all of a
// page's numbers are measured together: one layout for the lot instead of one per number every second.
function fitFaces(blocks, force = false) {
  const els = [];
  for (const b of blocks) if (b && b.face) for (const el of b.face.querySelectorAll(FIT)) els.push(el);
  const todo = els.filter(el => { const k = el.textContent + '|' + el.clientWidth; if (!force && el._fit === k) return false; el._fit = k; return true; });
  if (!todo.length) return;
  for (const el of todo) el.style.fontSize = '';
  const m = todo.map(el => [el.scrollWidth, el.clientWidth]);
  const fs = todo.map((el, i) => m[i][0] - m[i][1] > .5 && m[i][1] > 0 ? parseFloat(getComputedStyle(el).fontSize) : 0);
  todo.forEach((el, i) => { if (fs[i]) el.style.fontSize = fs[i] * m[i][1] / m[i][0] * .97 + 'px'; });
}
const fitFace = b => fitFaces([b], true);
// a font that arrives late changes every width: measure everything again
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { for (const el of document.querySelectorAll(FIT)) el._fit = null; });
// Keycap walls: a thin, fixed rim (front a little deeper than the sides and back), the same in every theme.
// e: the shadow's depth unit (how far it falls and spreads); a cube has no visible wall (sw, tw: 0)
export const walls = (cw, ch) => ({ e: Math.max(4, Math.round(Math.min(cw, ch) * .05)), sw: 0, tw: 0 });
export class Board {
  constructor(stage, cb = {}) {
    this.stage = stage; this.cb = cb;
    this.world = div('world'); this.float = div('float-layer');
    this.beyond = div('beyond', '<span>Kitaplık</span><svg viewBox="0 0 24 24" class="ico"><path d="m9 6 6 6-6 6"/></svg>');
    stage.append(this.world, this.float, this.beyond);
    this.pages = new Map();           // absolute index → { index, k, el, blocks: Map(slot→block), wells: [] }
    this.page = 0; this.edit = false; this.visible = true; this.g = null; this.first = true;
    this.pullY = 0; this.e = 10; this.cw = this.ch = 100; this.r = 20;
    this.angle = new Spring(0, { onUpdate: () => this.applyWorld(), precision: .02, kind: 'page' });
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
    // a flat tile: the face fills its cell
    const { e, sw, tw } = walls(cw, ch);
    const ro = Math.round(Math.min(cw, ch) * RADIUS), fw = cw, fh = ch, r = ro;
    const bw = cols * cw + (cols - 1) * G, bh = rows * ch + (rows - 1) * G;
    Object.assign(this, { W, H, cols, rows, cw, ch, G, e, sw, tw, fw, fh, r, ro, bw, bh, R: bw / 2, S: Math.min(fw, fh), f: 1 });
    const st = this.stage.style;
    for (const [k, v] of Object.entries({ cw, ch, fw, fh, e, sw, tw, r, ro, G })) st.setProperty('--' + k, v + 'px');
    const left = Math.round((W - bw) / 2), top = Math.round((H - bh) / 2);
    for (const el of [this.world, this.float]) Object.assign(el.style, { width: bw + 'px', height: bh + 'px', left: left + 'px', top: top + 'px' });
    return true;
  }
  // Where each entry of page pi stands: in order, each in the first free cells it fits (row by row, so a later
  // single cube fills a hole a big one left). A big cube that finds no room in this orientation lies the other
  // way, or stands as a single.
  pack(pi = this.page) {
    const L = this.layout[pi] || [], C = this.cols || 2, R = this.rows || 4, grid = Array(C * R).fill(-1), at = [];
    const free = (c, r, w, h) => { if (c + w > C || r + h > R) return false; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (grid[y * C + x] >= 0) return false; return true; };
    const put = (i, w, h) => { for (let k = 0; k < C * R; k++) { const c = k % C, r = (k / C) | 0; if (free(c, r, w, h)) { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) grid[y * C + x] = i; at[i] = { c, r, w, h }; return true; } } return false; };
    // no room for its shape here: turned (a tall cube lies wide), else a single cube
    L.forEach((e, i) => { const [w, h] = (e && SIZES[e.size]) || [1, 1]; if (!put(i, w, h) && !(w * h > 1 && (put(i, h, w) || put(i, 1, 1)))) at[i] = { c: 0, r: 0, w: 1, h: 1 }; });
    return { at, grid };
  }
  rect(slot, pi = this.page) {
    const a = this.pack(pi).at[slot] || { c: 0, r: 0, w: 1, h: 1 };
    return { x: a.c * (this.cw + this.G), y: a.r * (this.ch + this.G), w: a.w, h: a.h, W: a.w * this.cw + (a.w - 1) * this.G, H: a.h * this.ch + (a.h - 1) * this.G };
  }
  pos(slot, pi = this.page) { const r = this.rect(slot, pi); return [r.x, r.y]; }
  // a cube's own size: one cell, or two with the gap between them
  sizeBlock(b) {
    const r = this.rect(b.slot, b.page.index), k = `${r.W}x${r.H}`;
    if (b.dim === k) return; b.dim = k;
    const st = b.el.style, big = r.w > 1 || r.h > 1, size = r.w > 1 ? 'w' : r.h > 1 ? 't' : 's';
    b.el.classList.toggle('wide', r.w > 1); b.el.classList.toggle('tall', r.h > 1);
    for (const [n, v] of Object.entries({ cw: r.W, ch: r.H, fw: r.W, fh: r.H })) big ? st.setProperty('--' + n, v + 'px') : st.removeProperty('--' + n);
    // a live face that has more to show on a big cube is built again for its new shape
    const was = b.size; b.size = size;
    if (was && was !== size && b.face.firstChild) { this.unmountFace(b); this.mountFace(b, b.data); }
    else if (b.inst) requestAnimationFrame(() => fitFace(b));
  }
  // every cube of a page to where (and how big) its entry now stands; the wells too
  reflow(p, except = null) {
    for (const b of p.blocks.values()) { if (b === except) continue; this.sizeBlock(b); const [x, y] = this.pos(b.slot, p.index); b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); }
    this.updateWells(p);
  }
  // After a change that may have shifted the entries of a page: blocks follow their own entry (by identity),
  // new entries get a block, blocks whose entry left are removed.
  resync(p) {
    const L = this.layout[p.index] || [], old = [...p.blocks.values()]; p.blocks.clear();
    L.forEach((e, i) => { if (!e) return; const b = old.find(x => x.data === e); if (b) { old.splice(old.indexOf(b), 1); b.slot = i; p.blocks.set(i, b); } else this.makeBlock(p, i, e); });
    for (const b of old) { this.unmountFace(b); b.el.remove(); }
    this.reflow(p);
  }
  // fit a changed page to 8 cells; cubes that no longer fit go to the first page with room (or a new page)
  settlePage(pi, keep = null) {
    const L = this.layout, out = fitPage(L[pi], keep), moved = [];
    for (const e of out) {
      let k = L.findIndex((pg, j) => j !== pi && pg.filter(x => !x).length >= cellsOf(e));
      if (k < 0) { L.push(emptyPage()); k = L.length - 1; }
      L[k][L[k].indexOf(null)] = e; fitPage(L[k]); moved.push({ e, page: k });
      const q = this.pages.get(k); if (q) this.resync(q);
    }
    const p = this.pages.get(pi); if (p) this.resync(p);
    if (moved.length) this.cb.onPage && this.cb.onPage(this.page, this.count);
    return moved;
  }
  // wide / tall / single. Growing takes the empty cell right after the cube if there is one; shrinking leaves
  // an empty cell right after it, so the rest of the page moves as little as possible.
  setSize(pi, slot, size) {
    const L = this.layout[pi], e = L && L[slot]; if (!e) return { slot, moved: [] };
    const was = cellsOf(e);
    if (size && SIZES[size]) e.size = size; else delete e.size;
    const now = cellsOf(e);
    if (now > was && L[slot + 1] === null) L.splice(slot + 1, 1);
    else if (now < was) L.splice(slot + 1, 0, null);
    const moved = this.settlePage(pi, e);
    this.save(); fb.thock(.7);
    return { slot: L.indexOf(e), moved };
  }
  restZ() { return this.edit ? .3 : 0; }
  relayout() {
    if (!this.measure()) return;
    for (const p of this.pages.values()) {
      this.updateWells(p);
      for (const b of p.blocks.values()) { b.dim = null; this.sizeBlock(b); const [x, y] = this.pos(b.slot, p.index); b.sp.set([x, y, null, null, null, null]); }
    }
    this.applyWorld();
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
    for (let i = 0; i < SLOTS; i++) { const w = div('well', '<span></span>'); el.append(w); p.wells.push(w); }   // one per cell; updateWells places them
    (this.layout[index] || []).forEach((d, i) => { if (d) this.makeBlock(p, i, d); });
    this.updateWells(p);
    this.pages.set(index, p); this.world.append(el);
    el.style.visibility = p.k === 0 ? '' : 'hidden';
    return p;
  }
  destroyPage(p) { for (const b of p.blocks.values()) this.unmountFace(b); p.el.remove(); }
  // a well per grid cell: it belongs to the entry standing there (an empty entry can be tapped to fill)
  updateWells(p) {
    const L = this.layout[p.index] || [], { grid } = this.pack(p.index);
    p.wells.forEach((w, k) => {
      const c = k % this.cols, r = (k / this.cols) | 0, i = grid[k];
      w.style.transform = `translate(${c * (this.cw + this.G)}px, ${r * (this.ch + this.G)}px)`;
      w.dataset.slot = i >= 0 ? i : ''; w.classList.toggle('filled', i >= 0 && !!L[i]);
    });
  }
  cur() { return this.pages.get(this.page); }
  // how far a page slides to leave the screen: from the board's place past the stage's edge
  slide() { return (this.W + this.bw) / 2 + 12; }

  applyWorld() {
    const a = this.angle.value, turning = Math.abs(a) > .01;
    const t = this.pullY ? `translate(0, ${this.pullY.toFixed(2)}px)` : '';
    this.world.style.transform = t; this.float.style.transform = t;
    for (const p of this.pages.values()) {
      const ang = a + p.k * 90, show = p.k === 0 || (turning && Math.abs(ang) < 90);
      p.el.style.visibility = show ? '' : 'hidden';
      // flat: the pages slide side by side (no 3D: iOS left stale copies of 3D-turned layers on the board)
      if (turning && show) { p.el.classList.add('turning'); p.el.style.transform = `translateX(${(ang / 90 * this.slide()).toFixed(2)}px)`; }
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
    if (ok) { this.settle(target); this.wave(dir > 0 ? 0 : this.bw, this.bh / 2, .32); }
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
    for (const b of this.cur().blocks.values()) if (!b.sp.moving) this.applyBlock(b);
    if (sound) fb.thock(.45);
    this.cb.onPage && this.cb.onPage(this.page, this.count);
    this.tickFaces();
    this.prepareNeighbours();
  }

  // ——— blocks ———
  makeBlock(p, slot, data) {
    const t = toolById[data.id]; if (!t) return null;
    const el = div('block'), bob = div('cb-bob'), shadow = div('cb-shadow'), face = div('cb-face');
    bob.append(shadow, face); el.append(bob);
    p.el.append(el);
    const b = { el, bob, shadow, face, faces: { front: face }, slot, data, tool: t, page: p, flipT: '', sz: null, dim: null };
    bob.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
    this.sizeBlock(b);
    const [x, y] = this.pos(slot, p.index);
    // spring: x, y, z (−1 pressed … 0 rest … 1+ lifted), tilt x/y (deg), scale
    b.sp = new Spring([x, y, this.restZ(), 0, 0, 1], { onUpdate: () => this.applyBlock(b), precision: .01, kind: 'pop' });
    b.sp.set([x, y, this.restZ(), 0, 0, 1]);
    this.styleBlock(b, data); this.mountFace(b, data);
    face.tabIndex = 0; face.setAttribute('role', 'button');   // its label is set in mountFace (location cubes add the place)
    p.blocks.set(slot, b); this.byEl.set(el, b);
    return b;
  }
  applyBlock(b) {
    const [x, y, z, , , s0] = b.sp.x, e = this.e;
    // A cube never grows past its own cell: only the one a finger holds (lifted to be dragged) may.
    // Any springy overshoot above 1 is cut here, so neighbours can never touch.
    // (b.lifted: set when a long press lifts it; it ends once the cube is back down to its size after the drop)
    if (b.lifted && s0 <= 1.0005 && !(this.g && this.g.b === b)) b.lifted = false;
    const s = b.lifted ? s0 : Math.min(1, s0);
    // flat: a cube only moves and scales (rx, ry stay in the spring for its feel, they are never drawn)
    b.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
    // the face stays in its cell (only a flip turns it); the shadow tells press and lift:
    // pressed → it tucks in, lifted (edit, drag) → it falls further and softens
    if (b.faceT !== b.flipT) { b.faceT = b.flipT; b.face.style.transform = b.flipT || ''; }
    const sz = Math.round(z * 100), lz = Math.max(0, sz / 100), pz = Math.max(0, -sz / 100);
    if (sz !== b.sz) { b.sz = sz; b.shadow.style.transform = lz || pz ? `translate(0, ${(lz * e * 1.4).toFixed(1)}px) scale(${(1 + lz * .05 - pz * .04).toFixed(3)})` : ''; b.shadow.style.opacity = lz || pz ? (1 - lz * .25 - pz * .3).toFixed(3) : ''; }
  }
  colorOf(data, t = toolById[data.id]) { return data.color || t.sys.color; }
  // Every cube is the theme's card. A colour chosen for one cube is only its accent (glyph wells, bars, hands).
  styleBlock(b, data) {
    if (data.color) b.el.style.setProperty('--c', data.color); else b.el.style.removeProperty('--c');
    b.el.classList.toggle('tinted', !!data.color);
  }
  mountFace(b, data) {
    const t = toolById[data.id], F = FACES[data.id], live = store.settings.live && F, faceEl = b.face;
    faceEl.replaceChildren();
    const cf = div('cf' + (live ? (F.full ? ' full' : ' live') : '') + (live && data.id.startsWith('14.') ? ' game' : '') + (live && F.bare ? ' bare' : '') + ' size-' + (b.size || 's'));
    // one grammar for every cube, as on a widget: a header (the tool's icon in its tinted tile, its name), then content.
    // A live face shows its data; a cube without one is an app tile: the icon large, the name and what the tool does under it.
    const head = div('cf-head', `<span class="cf-ic">${toolMarkup(t)}</span><div class="cf-name">${esc(t.name)}</div>`), body = div('cf-live'), foot = div('cf-foot');
    const plc = live && F.place ? placeOf() : null;
    if (plc) { cf.classList.add('placed'); foot.append(div('cf-cat place', esc(plc.short))); }
    else if (!live) { cf.classList.add('still'); body.append(div('cf-blurb', esc(t.blurb))); }
    if (plc) { faceEl.setAttribute('aria-label', `${t.name}, ${plc.long}. ${F.src || ''}`.trim()); faceEl.title = `${plc.long}\n${F.src || ''}`.trim(); }
    else { faceEl.setAttribute('aria-label', live ? t.name : `${t.name}. ${t.blurb}`); faceEl.removeAttribute('title'); }
    cf.append(head, body, foot);
    cf.append(div('cf-q', '?'));   // how to use it: a sheet, the tool stays closed (main.js showHowto)
    cf.append(div('rm', '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M7 12h10"/></svg>'));   // pointer shortcut; keyboard and screen readers remove from the cube's own sheet
    faceEl.append(cf);
    let inst = null;
    if (live) {
      const api = {
        ink: () => (b.ink ||= getComputedStyle(faceEl).color),
        accent: () => (b.acc ||= cssColor(faceEl, 'var(--gc)')),
        active: () => this.visible && b.page.index === this.page && !this.angle.moving && !(this.g && this.g.mode === 'page'),
        store: id => store.tool(id),
        loc: () => store.tool('_global').get('loc', null) || DEFAULT_LOC,
        size: () => b.size || 's',   // s: one cell · w: wide (2×1) · t: tall (1×2)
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
    // and every cube stands in its own cell at its own size: one left half-way (a lost frame, an
    // interrupted gesture) goes back
    const p = this.cur(); if (!p) return;
    for (const b of p.blocks.values()) {
      if (b.sp.moving || b.el.classList.contains('leaving')) continue;
      const [x, y] = this.pos(b.slot, p.index), [bx, by, bz, , , bs] = b.sp.x;
      if (Math.abs(bx - x) > .5 || Math.abs(by - y) > .5 || Math.abs(bs - 1) > .002 || Math.abs(bz - this.restZ()) > .02) { b.el.classList.remove('pressed'); b.lifted = false; b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); }
    }
  }
  tickFaces() {
    if (!this.visible || !store.settings.live || document.hidden) return;
    const p = this.cur(); if (!p) return;
    const now = new Date();
    const live = [];
    for (const b of p.blocks.values()) if (b.inst && b.inst.update) { try { b.inst.update(now); this.placeLine(b); live.push(b); } catch (e) { console.error(e); } }
    fitFaces(live);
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
      b.sp.set([x, y, 1.6, 0, 0, .9]);   // in its own cell: it fades in and grows to size, it never falls past others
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
  // A wave through the page: every cube dips in its own cell (it shrinks and comes back, never moves or
  // grows), later the farther it is from (ox, oy) in board pixels.
  wave(ox = this.bw / 2, oy = this.bh / 2, power = 1) {
    const p = this.cur(); if (!p || reduced() || this.edit || !this.visible) return;
    const span = Math.max(this.cw, this.ch);
    for (const b of p.blocks.values()) {
      const [x, y] = this.pos(b.slot), d = Math.hypot(x + this.cw / 2 - ox, y + this.ch / 2 - oy) / span;
      setTimeout(() => {
        if (b.page.index !== this.page || this.edit || (this.g && this.g.b === b)) return;
        b.sp.set([x, y, null, null, null, null]);
        b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop', v: [0, 0, -6 * power, 0, 0, -1.4 * power] });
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
    const [x, y] = this.pos(b.slot, b.page.index);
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
    const [x, y] = this.pos(b.slot, b.page.index);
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
    const q = !this.edit && b ? e.target.closest('.cf-q') : null;
    const g = this.g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), b, well, rm, act, q, mode: 'pending', vel: new Velocity() };
    g.vel.add(e.clientX, e.clientY);
    try { this.stage.setPointerCapture(e.pointerId); } catch {}
    if (q) q.classList.add('down');
    else if (act) { act.classList.add('down'); this.pressAt(b, e, .25); g.lp = setTimeout(() => this.longPress(g), LONG_PRESS); }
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
      clearTimeout(g.lp); if (g.act) g.act.classList.remove('down'); if (g.q) g.q.classList.remove('down');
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
      if (cancel) { if (g.act) g.act.classList.remove('down'); if (g.q) g.q.classList.remove('down'); this.releaseBlock(g.b, false); return; }
      if (g.q) { g.q.classList.remove('down'); fb.tick(); this.cb.onHelp && this.cb.onHelp(g.b.data.id); return; }
      if (g.b && g.rm && this.edit) { const pg = this.page, sl = g.b.slot, d = g.b.data; this.removeSlot(pg, sl); this.cb.onRemoved && this.cb.onRemoved(pg, sl, d); return; }
      if (g.act) { g.act.classList.remove('down'); this.releaseBlock(g.b, false); try { g.b.inst.action(); } catch (err) { console.error(err); } return; }
      if (g.b) { this.releaseBlock(g.b); if (dt < 900) this.tap(g.b); return; }
      if (g.well && this.edit && g.well.dataset.slot !== '') { fb.select(); return this.cb.onEditSlot && this.cb.onEditSlot({ page: this.page, slot: +g.well.dataset.slot, data: null }); }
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
    const [x, y] = this.pos(g.b.slot, g.b.page.index);
    g.b.el.classList.remove('pressed'); g.b.lifted = true;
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
      const [x, y] = this.pos(b.slot, p.index), delay = (n++ % SLOTS) * 22;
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
    const b = g.b; g.mode = 'drag'; b.lifted = true;
    b.el.classList.remove('pressed'); b.el.classList.add('dragging');
    g.from = { page: this.page, slot: b.slot }; g.hover = -1;
    const [x, y] = this.pos(b.slot, b.page.index);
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
    const cell = r * this.cols + c;   // a grid cell; the entry standing on it is looked up when it counts
    if (cell !== g.hover) { g.hover = cell; clearTimeout(g.swapT); g.swapT = setTimeout(() => this.hoverSlot(g, cell), 110); }
    // edge → turn the page
    const sr = this.stage.getBoundingClientRect();
    const edge = g.x < sr.left + 26 ? -1 : g.x > sr.right - 26 ? 1 : 0;
    if (edge !== g.edge) { g.edge = edge; clearTimeout(g.edgeT); if (edge) g.edgeT = setTimeout(() => this.edgeTurn(g, edge), 520); }
  }
  // Same page: the cube under the finger slides into the gap (swap). Across pages: decided on drop.
  hoverSlot(g, cell) {
    if (this.g !== g || g.mode !== 'drag' || g.from.page !== this.page) return;
    const slot = this.pack(this.page).grid[cell];
    if (slot == null || slot < 0 || slot === g.from.slot) return;
    const p = this.cur(), occ = p.blocks.get(slot), L = this.layout[this.page];
    if (occ) { p.blocks.delete(slot); occ.slot = g.from.slot; p.blocks.set(g.from.slot, occ); }
    [L[slot], L[g.from.slot]] = [L[g.from.slot], L[slot]];
    g.from.slot = slot; fb.tick(!!occ);
    this.reflow(p, g.b);   // a big cube changes how the others pack: they all go to their new places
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
    const from = g.from, L = this.layout, page = this.page, p = this.cur();
    p.el.append(b.el); b.page = p;
    if (from.page === page) { b.slot = from.slot; p.blocks.set(b.slot, b); this.reflow(p); }
    else {
      // dropped on another page: swap with whatever stands on that cell; both pages are then fitted to 8 cells
      let slot = g.hover >= 0 ? this.pack(page).grid[g.hover] : -1; if (slot == null || slot < 0) slot = L[page].indexOf(null);
      if (slot < 0) slot = L[page].length - 1;
      const there = L[page][slot];
      L[page][slot] = L[from.page][from.slot]; L[from.page][from.slot] = there;
      b.slot = slot; p.blocks.set(-1, b);   // resync finds it by its entry
      const moved = this.settlePage(from.page).concat(this.settlePage(page, b.data));
      if (moved.length) this.cb.onMoved && this.cb.onMoved(moved);
    }
    setTimeout(() => fb.thock(.9), 120);
    this.save();
  }

  // ——— content changes ———
  async setSlot(page, slot, data) {
    const L = this.layout, old = L[page][slot]; L[page][slot] = data;
    if (cellsOf(old) !== cellsOf(data)) {   // a big cube came or went: the page is fitted to 8 cells again
      if (cellsOf(old) > cellsOf(data)) L[page].splice(slot + 1, 0, null);
      else if (L[page][slot + 1] === null) L[page].splice(slot + 1, 1);
      if (!data && old) { const p0 = this.pages.get(page), b0 = p0 && p0.blocks.get(slot); if (b0) { p0.blocks.delete(slot); fb.drop(); b0.el.classList.add('leaving'); b0.sp.to([b0.sp.x[0], b0.sp.x[1], -1, 0, 0, .72], { kind: 'press' }).then(() => { this.unmountFace(b0); b0.el.remove(); }); } }
      const moved = this.settlePage(page, data); this.save();
      if (moved.length) this.cb.onMoved && this.cb.onMoved(moved);
      return;
    }
    this.save();
    const p = this.pages.get(page); if (!p) return;
    const b = p.blocks.get(slot);
    if (b && data) return this.rollTo(b, data);
    if (b && !data) return this.removeSlot(page, slot);
    if (!b && data) {
      const nb = this.makeBlock(p, slot, data); if (!nb) return;
      const [x, y] = this.pos(slot, page);
      nb.sp.set([x, y, 2, 0, 0, .86]);
      nb.el.style.opacity = 0;
      requestAnimationFrame(() => { nb.el.classList.add('fade'); nb.el.style.opacity = ''; nb.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' }); });
      setTimeout(() => { fb.thock(); nb.el.classList.remove('fade'); }, 190);
      this.updateWells(p);
    }
  }
  // Module change: the face flips over like a flap and comes back with the new module.
  async rollTo(b, data) {
    const [x, y] = this.pos(b.slot, b.page.index);
    fb.flip();
    b.sp.to([x, y, this.restZ() + .6, 0, 0, 1], { kind: 'ui' });
    let swapped = false;
    const s = new Spring(0, { precision: .2, onUpdate: v => {
      if (v > 90 && !swapped) {
        swapped = true;
        this.unmountFace(b); b.data = data; b.tool = toolById[data.id]; b.ink = b.acc = null;
        this.styleBlock(b, data); this.mountFace(b, data);
      }
      b.flipT = `scaleY(${Math.max(.002, Math.abs(Math.cos(v * Math.PI / 180))).toFixed(3)})`;   // a flat flip
      this.applyBlock(b);
    } });
    await s.to(180, { kind: 'pop' });
    b.flipT = ''; this.applyBlock(b);
    b.sp.to([x, y, this.restZ(), 0, 0, 1], { kind: 'pop' });
    setTimeout(() => fb.thock(.8), 110);
  }
  async removeSlot(page, slot) {
    const old = this.layout[page][slot];
    if (cellsOf(old) > 1) return this.setSlot(page, slot, null);   // a big cube leaves two empty cells
    const p = this.pages.get(page), b = p && p.blocks.get(slot);
    this.layout[page][slot] = null; this.save();
    if (!b) return;
    p.blocks.delete(slot);
    fb.drop();
    const [x, y] = this.pos(slot, page);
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
    const e = L[page][slot];
    [L[page][slot], L[toPage][toSlot]] = [L[toPage][toSlot], L[page][slot]];
    if (page === toPage) { const p = this.pages.get(page); if (p) this.resync(p); }
    else { const moved = this.settlePage(page).concat(this.settlePage(toPage, e)); if (moved.length) this.cb.onMoved && this.cb.onMoved(moved); }
    this.save(); fb.tick(true);
    return L[toPage].indexOf(e) >= 0 ? { page: toPage, slot: L[toPage].indexOf(e) } : true;
  }
  unpin(id) {   // every place it stands; each looked up again, since removing a big cube shifts the page
    for (let pi = 0; pi < this.layout.length; pi++) { let si; while ((si = this.layout[pi].findIndex(s => s && s.id === id)) >= 0) this.setSlot(pi, si, null); }
  }

  recolor(page, slot) {
    const p = this.pages.get(page), b = p && p.blocks.get(slot); if (!b) return;
    b.data = this.layout[page][slot]; b.ink = b.acc = null; this.styleBlock(b, b.data);
    this.unmountFace(b); this.mountFace(b, b.data);
  }
  // ux, uy: −1 … 1 (left/right, towards/away)
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export const SLOTS_PER_PAGE = SLOTS;
export { emptyPage };
