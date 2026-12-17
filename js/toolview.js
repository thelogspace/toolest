// ToolView — a tool opens as a page over the home screen: it fades in growing a touch, and closes the
// same way in reverse (fade()), while the home screen recedes and comes back. A back swipe slides the
// page away to the right; pulling the header shrinks it with the finger (the rect spring below).
// Compositor only: the clip is a wrapper scaled (non-uniformly) to the rect, the content inside is
// counter-scaled so it stays uniform. Nothing is re-painted while it moves.
import { Spring, Velocity, smooth, clamp01, reduced } from './motion.js';
import { fb } from './feedback.js';
import { icon, glyphMarkup, toolMarkup } from './icons.js';
import { inkPair, accentText } from './cubes.js';
// fill, ink and text forms of a tool's colour (see cubes.js), on the element that carries --accent
// tools wear the theme's accent (css/app.css); a colour left on the element by an older version is cleared
const paint = el => { for (const v of ['--accent', '--accent-ink', '--accent-fill', '--accent-text']) el.style.removeProperty(v); };

const div = (cls, html) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; return e; };

export class ToolView {
  constructor(el, cb) {
    this.el = el; this.cb = cb; this.open_ = false; this.src = null;
    // the window's size, read when first needed after a resize: reading it in every animation frame can force a layout
    this._w = 0; addEventListener('resize', () => { this._w = 0; });
    this.morph = div('tv-morph'); this.glyph = div('tv-glyph');
    this.clip = div('tv-clip'); this.card = div('tv-card'); this.cube = div('tv-cube');
    this.bar = div('tv-bar');
    this.backBtn = document.createElement('button'); this.backBtn.className = 'round-btn glass'; this.backBtn.setAttribute('aria-label', 'Geri'); this.backBtn.append(icon('back'));
    this.barTitle = div('tv-bar-title');
    this.pinBtn = document.createElement('button'); this.pinBtn.className = 'pill-btn glass'; this.pinBtn.type = 'button';
    this.shareBtn = document.createElement('button'); this.shareBtn.className = 'round-btn glass tv-share'; this.shareBtn.setAttribute('aria-label', 'Sonucu paylaş'); this.shareBtn.append(icon('share'));
    this.infoBtn = document.createElement('button'); this.infoBtn.className = 'round-btn glass tv-info'; this.infoBtn.setAttribute('aria-label', 'Nasıl kullanılır'); this.infoBtn.append(icon('info')); this.infoBtn.hidden = true;
    const right = div('tv-bar-r'); right.append(this.infoBtn, this.shareBtn, this.pinBtn);
    this.bar.append(this.backBtn, this.barTitle, right);
    this.card.append(this.cube, this.bar);
    this.clip.append(this.morph, this.card);
    // The left edge belongs to the dismiss gesture: touch-action none there, so the browser's own
    // swipe-back can't also fire and leave the app.
    this.edge = div('tv-edge');
    el.append(this.clip, this.glyph, this.edge);
    this.backBtn.addEventListener('click', () => { fb.select(); cb.onBack && cb.onBack(); });
    this.pinBtn.addEventListener('click', () => cb.onPin && cb.onPin());
    this.shareBtn.addEventListener('click', () => { fb.select(); cb.onShare && cb.onShare(); });
    this.infoBtn.addEventListener('click', () => { fb.select(); cb.onInfo && cb.onInfo(); });
    this.rect = new Spring([0, 0, 1, 1, 0], { precision: .25, kind: 'ui', onUpdate: v => this.apply(v) });
    this.gestures();
  }
  get isOpen() { return this.open_; }
  get W() { if (!this._w) { this._w = innerWidth; this._h = innerHeight; } return this._w; }
  get H() { return this.W && this._h; }
  full() { return [0, 0, this.W, this.H, 0]; }

  // Builds a fresh page (scroll container with large title + body) for a tool.
  page(t, color) {
    const scroll = div('tv-scroll'), head = div('tv-head'), body = div('tool-body arrive');
    head.append(div('tv-kicker', `${glyphMarkup(t.sys.key)}<span>${t.sys.name}</span>`));
    const h1 = document.createElement('h1'); h1.className = 'tv-title'; h1.textContent = t.name;
    head.append(h1);   // the English name is kept only as a search word
    if (t.net) { const n = document.createElement('p'); n.className = 'tv-net' + (navigator.onLine ? '' : ' off'); n.append(icon('net'), navigator.onLine ? t.net : `${t.net} · şu an çevrimdışısın`); head.append(n); }
    // the thumb dock: a tool's main buttons live at the bottom of the screen, within reach of one hand
    const dock = div('tool-dock');
    scroll.append(head, body, dock);
    scroll.addEventListener('scroll', () => { const on = scroll.scrollTop > head.offsetHeight - 30; this.bar.classList.toggle('scrolled', scroll.scrollTop > 4); this.barTitle.classList.toggle('show', on); }, { passive: true });
    return { scroll, head, body };
  }
  // the theme changed: the text form of the colour depends on it
  retheme() { paint(this.el); }
  theme(info) {
    const st = this.el.style;
    paint(this.el, info.color);
    this.glyph.innerHTML = toolMarkup(info.tool);
  }
  setInfo(on) { this.infoBtn.hidden = !on; this.bar.classList.toggle('has-info', !!on); }
  setPinned(on) {
    this.pinBtn.replaceChildren(icon(on ? 'cubeFill' : 'cube'), document.createTextNode(on ? 'Küplerde' : 'Küp ekle'));
    this.pinBtn.classList.toggle('on', on); this.pinBtn.setAttribute('aria-pressed', on);
  }

  // A still copy of the cube's real face (same classes, same CSS, canvases copied), so the tool grows out
  // of exactly what was on the cube and shrinks back into exactly what will be there.
  snapFace(face) {
    this.dropSnap();
    if (!face || !face.isConnected) return;
    const block = face.closest('.block'), stage = face.closest('.stage'); if (!block || !stage) return;
    const wrap = div('tv-snap ' + [...stage.classList].filter(c => c.startsWith('style-')).join(' '));
    const bl = div([...block.classList].filter(c => !['launched', 'pressed', 'dragging', 'fade', 'leaving'].includes(c)).join(' '));
    const ss = getComputedStyle(stage), bs = getComputedStyle(block);
    for (const k of ['--cw', '--ch', '--fw', '--fh', '--r', '--sw', '--tw', '--e']) wrap.style.setProperty(k, ss.getPropertyValue(k));
    bl.style.setProperty('--c', bs.getPropertyValue('--c'));
    const c = face.cloneNode(true); c.removeAttribute('tabindex'); c.removeAttribute('role');
    c.querySelectorAll('.rm').forEach(e => e.remove());
    const src = face.querySelectorAll('canvas'), dst = c.querySelectorAll('canvas');
    src.forEach((cv, i) => { const d = dst[i]; if (!d) return; d.width = cv.width; d.height = cv.height; try { d.getContext('2d').drawImage(cv, 0, 0); } catch {} });
    bl.append(c); wrap.append(bl);
    this.snapW = face.offsetWidth; this.snapH = face.offsetHeight;
    wrap.style.width = this.snapW + 'px'; wrap.style.height = this.snapH + 'px';
    this.morph.style.background = getComputedStyle(face).backgroundImage.replace(/^none$/, '') || '';
    this.morph.append(wrap); this.snap = wrap; this.el.classList.add('has-snap');
  }
  dropSnap() { if (this.snap) { this.snap.remove(); this.snap = null; } this.morph.style.background = ''; this.el.classList.remove('has-snap'); }

  apply([x, y, w, h, r]) {
    const W = this.W, H = this.H, src = this.src;
    const sx = Math.max(.01, w / W), sy = Math.max(.01, h / H);
    this.clip.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
    this.clip.style.borderRadius = `${(r / sx).toFixed(1)}px / ${(r / sy).toFixed(1)}px`;
    this.card.style.transform = `scale(1, ${(sx / sy).toFixed(5)})`;    // content stays uniform (scale = sx)
    if (this.slide) {         // back swipe: the page slides away to the right, the home screen comes forward
      const p = clamp01(1 - x / W); this.p = p;
      this.morph.style.opacity = 0; this.glyph.style.opacity = 0; this.card.style.opacity = 1;
      this.cb.onProgress && this.cb.onProgress(p);
      return;
    }
    const w0 = src && src.rect ? src.rect.width : W * .3;
    const p = clamp01((w - w0) / Math.max(1, W - w0));
    this.p = p;
    // Cross-fade without see-through: the card underneath turns opaque first, then only the face on top fades.
    const mo = 1 - smooth(.14, .5, p);
    this.morph.style.opacity = mo; this.glyph.style.opacity = mo;
    this.card.style.opacity = smooth(0, .1, p);
    const gs = Math.max(.4, Math.min(w, h) * .34 / 64);
    this.glyph.style.transform = `translate3d(${x + w / 2 - 32}px, ${y + h / 2 - 32}px, 0) scale(${gs})`;
    if (this.snap && mo > 0) {      // the face keeps its own proportions: fit the width, centre it vertically
      const u = w / this.snapW, ty = (h - u * this.snapH) / 2 / sy;
      this.snap.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${(u / sx).toFixed(5)}, ${(u / sy).toFixed(5)})`;
    }
    this.cb.onProgress && this.cb.onProgress(p);
  }

  // info: { rect, radius, color, ink, tool }. mount(body) mounts the tool.
  async open(info, mount) {
    this.src = info; this.open_ = true; this.slide = false;
    const t = info.tool, pg = this.page(t, info.color);
    this.cube.replaceChildren(pg.scroll); this.cur = pg;
    this.barTitle.textContent = t.name; this.barTitle.classList.remove('show'); this.bar.classList.remove('scrolled');
    this.theme(info);
    this.snapFace(info.block && info.block.face);
    if (!this.snap && info.bg) this.morph.style.background = info.bg;     // e.g. a library tile
    this.el.hidden = false;
    mount(pg.body);
    this.dropSnap(); this.rect.set(this.full());       // a plain page: it fades in, growing a touch, over the home screen
    this.fadeSet(0);
    fb.open();
    void this.card.offsetHeight;                       // lay the tool out now, not inside the first frame
    await new Promise(requestAnimationFrame);
    if (!this.open_) return;
    const ok = await this.fade(0, 1, 240);
    if (ok && this.open_) this.settle();
  }
  // The open / close transition: opacity and a small scale on the whole view, and the home screen recedes with it.
  fadeSet(p, top = 1) {        // top: where a close started (a pull may have taken the home screen part of the way)
    const q = top > 0 ? p / top : 0;
    this.el.style.opacity = q < 1 ? q.toFixed(3) : '';
    this.el.style.transform = q < 1 ? `scale(${(.955 + .045 * q).toFixed(4)})` : '';
    this.p = p; this.cb.onProgress && this.cb.onProgress(p);
  }
  fade(from, to, ms) {
    const id = this.fadeId = (this.fadeId || 0) + 1;
    if (reduced()) { this.fadeSet(to); return Promise.resolve(true); }
    return new Promise(res => {
      const t0 = performance.now();
      const step = now => {
        if (this.fadeId !== id) return res(false);
        const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3;
        this.fadeSet(from + (to - from) * e, Math.max(from, to));
        if (k < 1) requestAnimationFrame(step); else res(true);
      };
      requestAnimationFrame(step);
    });
  }
  settle() { this.slide = false; this.dropSnap(); this.clip.style.transform = 'none'; this.clip.style.borderRadius = '0'; this.card.style.transform = 'none'; this.el.classList.add('settled'); this.cb.onSettled && this.cb.onSettled(); }
  // Jump straight in (deep link / reload).
  show(info, mount) {
    this.src = info; this.open_ = true;
    const t = info.tool, pg = this.page(t, info.color);
    this.cube.replaceChildren(pg.scroll); this.cur = pg;
    this.barTitle.textContent = t.name;
    this.theme(info);
    this.el.hidden = false; mount(pg.body);
    this.fadeId = (this.fadeId || 0) + 1; this.rect.set(this.full()); this.fadeSet(1); this.settle();
  }
  // target(): { rect, radius } of where to land (or null → shrink to centre).
  // opt: { v, slide }. slide: a back swipe — the page keeps going the way the finger threw it.
  async close(target, unmount, opt = null) {
    if (!this.open_) return;
    this.open_ = false; this.el.classList.remove('settled');
    if (opt && opt.slide) {
      const [x, y, w, h, r] = this.rect.value;
      this.slide = true; fb.close();
      await this.rect.to([this.W + 24, y, w, h, r], { kind: 'ui', v: [Math.max(0, opt.v ? opt.v[0] : 0), 0, 0, 0, 0] });
      if (this.open_) return;
      this.slide = false; this.el.hidden = true; this.cube.replaceChildren(); this.dropSnap();
      unmount && unmount(); this.cb.onClosed && this.cb.onClosed();
      return;
    }
    this.slide = false;
    fb.close();
    // a plain close: the page fades out shrinking a little, from wherever a pull left it; the home screen comes forward
    const ok = await this.fade(this.p == null ? 1 : Math.min(1, this.p), 0, 200);
    if (this.open_ || !ok) return; // reopened meanwhile
    this.el.hidden = true; this.cube.replaceChildren(); this.dropSnap(); this.fadeSet(1); this.cb.onProgress && this.cb.onProgress(0);
    unmount && unmount();
    this.cb.onClosed && this.cb.onClosed();
  }
  // Tool → tool: the content turns like a cube face. dir: 1 next, -1 previous.
  async swap(t, color, mount, unmountOld, dir = 1) {
    const old = this.cur, pg = this.page(t, color);
    this.cur = pg; this.barTitle.textContent = t.name; this.barTitle.classList.remove('show');
    paint(this.el, color);
    unmountOld && unmountOld();
    mount(pg.body);
    if (reduced()) { this.cube.replaceChildren(pg.scroll); return; }
    const W = this.W;
    old.scroll.style.transform = `translateZ(${W / 2}px)`;
    pg.scroll.style.transform = `rotateY(${90 * dir}deg) translateZ(${W / 2}px)`;
    this.cube.append(pg.scroll); this.cube.classList.add('turning');
    fb.page();
    const s = new Spring(0, { kind: 'page', precision: .05, onUpdate: a => { this.cube.style.transform = `translateZ(${-W / 2}px) rotateY(${a}deg)`; } });
    s.set(0);
    await s.to(-90 * dir, { kind: 'page' });
    old.scroll.remove(); pg.scroll.style.transform = ''; this.cube.style.transform = ''; this.cube.classList.remove('turning');
    fb.thock(.5);
  }

  // ——— interactive dismiss ———
  // A rightward swipe that starts anywhere on the tool goes back, so the thumb never has to reach an
  // edge. It stays out of the way of anything that drags sideways itself: sliders, scrubbers, canvases,
  // segmented controls, text fields and horizontal scrollers.
  swipeable(t) {
    for (let el = t; el && el !== this.el; el = el.parentElement) {
      if (el.classList.contains('tv-scroll')) return true;
      if (el.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"], .no-back-swipe')) return false;
      const cs = getComputedStyle(el), ta = cs.touchAction;
      if (ta !== 'auto' && ta !== 'manipulation' && !el.matches('.tool-body, .tool-dock')) return false;
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return false;
    }
    return false;
  }
  gestures() {
    let g = null; const vel = new Velocity();
    const begin = (e, kind) => { g = { kind, x0: e.clientX, y0: e.clientY, id: e.pointerId, on: false }; vel.reset(); vel.add(e.clientX, e.clientY); };
    this.el.addEventListener('pointerdown', e => {
      if (!this.open_ || g) return;
      if ((e.target === this.edge || e.clientX < 22) && e.pointerType !== 'mouse') { begin(e, 'edge'); e.stopPropagation(); try { this.el.setPointerCapture(e.pointerId); } catch {} return; }
      if (e.target.closest('.tv-bar, .tv-head') && !e.target.closest('button')) { begin(e, 'head'); g.scroll0 = this.cur.scroll.scrollTop; try { this.el.setPointerCapture(e.pointerId); } catch {} return; }
      if (e.pointerType !== 'mouse' && e.isPrimary && this.el.classList.contains('settled') && this.swipeable(e.target)) begin(e, 'swipe');
    }, true);
    this.el.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      vel.add(e.clientX, e.clientY);
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.on) {
        if (Math.hypot(dx, dy) < (g.kind === 'swipe' ? 12 : 8)) return;
        if (g.kind === 'edge' && dx > Math.abs(dy)) g.on = true;
        else if (g.kind === 'swipe' && dx > Math.abs(dy) * 1.3) { g.on = true; try { this.el.setPointerCapture(e.pointerId); } catch {} getSelection()?.removeAllRanges(); }
        else if (g.kind === 'head' && dy > Math.abs(dx) && this.cur.scroll.scrollTop <= 0) g.on = true;
        else if (g.kind === 'head' && Math.abs(dy) > Math.abs(dx)) { g.kind = 'scroll'; }
        else { g = null; return; }
        if (g && g.on) { this.el.classList.remove('settled'); this.el.classList.add('dragging'); }
      }
      if (g.kind === 'scroll') { this.cur.scroll.scrollTop = g.scroll0 - dy; return; }
      const W = this.W, H = this.H;
      const side = g.kind === 'edge' || g.kind === 'swipe';
      const q = Math.max(0, side ? dx / (W * .8) : dy / (H * .7));
      if (side) {             // the page rides the finger 1:1 and only settles back a touch (iOS-like back)
        this.slide = true;
        const t = Math.min(1, Math.max(0, dx) / W), s = 1 - .06 * t, w = W * s, h = H * s;
        this.rect.set([Math.max(0, dx) + (W - w) / 2, (H - h) / 2, w, h, 28 * Math.min(1, t * 4)]);
      } else {
        const s = 1 - Math.min(.5, q * .5), w = W * s, h = H * s;
        this.rect.set([(W - w) / 2 + dx * .72, (H - h) / 2 + Math.max(dy, 0) * .72, w, h, 14 + 40 * Math.min(1, q * 1.4)]);
      }
      const pq = Math.min(1, side ? Math.max(0, dx) / this.W / .28 : q / .25);
      if (pq >= 1 && !g.armed) { g.armed = true; fb.tick(true); } else if (pq < 1 && g.armed) { g.armed = false; fb.tick(); }
    });
    const end = e => {
      if (!g || e.pointerId !== g.id) return;
      const was = g; g = null; this.el.classList.remove('dragging');
      if (!was.on) return;
      this.blockClick = performance.now();   // the finger lifted over tool content: don't let it click
      const [vx, vy] = vel.get(), [x, y, w, h] = this.rect.value, W = this.W;
      const side = was.kind !== 'head';
      const q = side ? x / W : 1 - w / W;
      if (side ? (vx > 400 || (q > .28 && vx > -200)) : (was.armed || q > .14 || vy > 700)) {
        this.cb.onBack && this.cb.onBack(side ? { slide: true, v: [vx, 0, 0, 0, 0] } : { v: [vx, vy, -Math.abs(vx + vy) * .3, -Math.abs(vx + vy) * .3, 0] });
      } else {
        this.rect.to(this.full(), { v: [vx, vy, 0, 0, 0], kind: 'pop' }).then(ok => { if (ok && this.open_) this.settle(); });
      }
    };
    this.el.addEventListener('pointerup', end); this.el.addEventListener('pointercancel', end);
    this.el.addEventListener('click', e => { if (performance.now() - (this.blockClick || 0) < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
    addEventListener('resize', () => { if (this.open_ && !this.rect.moving && this.el.classList.contains('settled')) { this.rect.set(this.full()); this.settle(); } });
  }
}
