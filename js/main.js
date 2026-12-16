// Uselessless — app shell: cube screen, tool view, sheets, history (Android back), settings.
import { SYSTEMS, TOOLS, toolById, search } from './registry.js';
import { Board, emptyPage, luminance } from './cubes.js';
import { ToolView } from './toolview.js';
import { openSheet } from './sheet.js';
import { fb } from './feedback.js';
import { store } from './store.js';
import { applyEasingVars, Spring, reduced } from './motion.js';
import { icon, glyphMarkup } from './icons.js';
import { h, toast, segmented, toggle, scrubber, swatches, holdButton, btn, requestMotion } from './ui.js';
import { checkTimers } from './timers.js';
import { warmFonts } from './warm.js';

const MODULES = ['chronos', 'metric', 'pulse', 'logic', 'optic', 'chaos', 'system', 'script', 'terra', 'lab', 'cosmos', 'voyager', 'forge'];
const $ = id => document.getElementById(id);
const IMPL = {};
let available = new Set();
const VERSION = '2.3.1';

const DEFAULT_LAYOUT = [
  ['01.05', '01.07', '09.04', '09.05', '01.01', '04.01', '08.01', '02.06'],
  ['07.01', '13.01', '01.02', '03.04', '02.03', '05.06', '06.01', '06.03'],
  ['10.09', '10.01', '10.05', '10.06', '12.01', '10.08', '03.08', '05.04'],
];
const PALETTE = ['#FF453A', '#FF9F0A', '#FFD60A', '#30D158', '#63E6BE', '#5AC8FA', '#0A84FF', '#7D7AFF', '#BF5AF2', '#FF6FD8', '#E3C08D', '#8E8E93', '#F2F2F7', '#1C1C1E'];
const ACCENTS = ['#0A84FF', '#5AC8FA', '#30D158', '#FFD60A', '#FF9F0A', '#FF453A', '#FF375F', '#BF5AF2', '#7D7AFF', '#F2F2F7'];

const homeEl = $('home'), stage = $('stage'), dim = $('homeDim');
let board, tv;
let active = null; // mounted tool { id, cleanups }

// ——— layers & history: every overlay is a history entry, so Android back closes it ———
const layers = [];
function pushLayer(kind, close, hash = location.hash || '#/') { layers.push({ kind, close }); history.pushState({ depth: layers.length }, '', hash); }
const top = () => layers[layers.length - 1];
function back() { if (layers.length) history.back(); }
const afterPop = [];
function backThen(fn) { if (!layers.length) return fn(); afterPop.push(fn); history.back(); }
let closeV = null;
addEventListener('popstate', e => {
  const depth = (e.state && e.state.depth) || 0;
  while (layers.length > depth) { const l = layers.pop(); try { l.close(); } catch (err) { console.error(err); } }
  const want = parseHash();
  if (want && active && tv.isOpen && want !== active.id && top() && top().kind === 'tool') swapTool(want);
  afterPop.splice(0).forEach(fn => fn());
});
function parseHash() { const m = location.hash.match(/^#\/t\/([\d.]+)$/); return m && available.has(m[1]) ? m[1] : null; }
// in-tool links (#/t/ID) turn to the next tool like a cube face instead of a page load
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#/t/"]'); if (!a) return;
  e.preventDefault(); const id = a.getAttribute('href').slice(4); if (!available.has(id)) return;
  if (tv.isOpen && active) { history.pushState({ depth: layers.length }, '', `#/t/${id}`); swapTool(id); }
  else openTool(id, null);
});

// ——— boot ———
async function boot() {
  applyTheme();
  const mods = await Promise.all(MODULES.map(m => import(`./tools/${m}.js`).then(x => x.default).catch(e => { console.error(m, e); return {}; })));
  mods.forEach(m => Object.assign(IMPL, m));
  available = new Set(TOOLS.filter(t => IMPL[t.id]).map(t => t.id));
  store.layout = sanitize(store.layout);

  board = new Board(stage, {
    onOpen: info => openTool(info.id, info),
    onEditSlot: editSlot,
    onEditChange: on => {
      homeEl.classList.toggle('editing', on);
      $('hhTitle').textContent = on ? 'Düzenle' : 'Uselessless';
      updateDate();
      if (on && !(top() && top().kind === 'edit')) pushLayer('edit', () => board.setEdit(false));
      if (!on && top() && top().kind === 'edit') { layers.pop(); history.back(); }
    },
    onPage: (i, n) => { renderDots(i, n); ambient(i); },
    onPull: (p, open) => { $('pullHint').style.opacity = p; $('pullHint').style.transform = `translateY(${-14 + p * 14}px) scale(${.9 + p * .1})`; if (open) openLibrary(); },
    onBeyond: () => openLibrary({ filter: 'off' }),
  });
  tv = new ToolView($('tool'), {
    onBack: opt => { closeV = opt && opt.v; if (top() && top().kind === 'tool') back(); else closeTool(); },
    onPin: togglePin,
    onProgress: p => { homeEl.style.transform = `scale(${1 - p * .06})`; dim.style.opacity = p * .7; },
    onSettled: () => board.setVisible(false),
  });

  const initial = parseHash();
  history.replaceState({ depth: 0 }, '', '#/');
  board.render();
  if (initial) {
    const t = toolById[initial];
    pushLayer('tool', () => closeTool(), `#/t/${initial}`);
    board.setVisible(false);
    tv.show({ tool: t, color: t.sys.color }, el => mountTool(initial, el));
    syncPin();
  }
  updateDate(); setInterval(updateDate, 30000);
  setInterval(() => checkTimers(active && active.id), 1000);
  // pay the one-off font fallback cost while idle, after the cubes have landed
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => warmFonts(), { timeout: 3000 }), 1600);
  setupParallax();
  addEventListener('pointerdown', () => fb.unlock(), { once: true, capture: true });
  const hint = store.tool('_app');
  if (!hint.get('hinted', false) && !initial) setTimeout(() => { toast('Basılı tut: düzenle\nAşağı çek: kitaplık', 4200); hint.set('hinted', true); }, 1400);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

function sanitize(L) {
  if (!Array.isArray(L) || !L.length) L = DEFAULT_LAYOUT.map(p => p.map(id => ({ id })));
  L = L.map(p => { const a = emptyPage(); (Array.isArray(p) ? p : []).slice(0, 8).forEach((s, i) => { if (s && available.has(s.id)) a[i] = s.color ? { id: s.id, color: s.color } : { id: s.id }; }); return a; });
  while (L.length > 1 && !L[L.length - 1].some(Boolean)) L.pop();
  return L;
}

// ——— header ———
function updateDate() {
  const d = new Date();
  $('hhDate').textContent = board && board.edit ? 'Sürükle · dokun · ekle' : d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}
$('libBtn').append(icon('search')); $('setBtn').append(icon('gear')); $('editBtn').append(icon('edit'));
$('libBtn').onclick = () => { fb.select(); openLibrary(); };
$('setBtn').onclick = () => { fb.select(); openSettings(); };
$('editBtn').onclick = () => { fb.lift(); board.setEdit(true); };
$('doneBtn').onclick = () => { fb.select(); board.setEdit(false); };

// Page dots — tap or slide a finger along them. The last mark (a small grid) is the library.
// Two-letter symbol for a tool, like an element in a periodic table: "Kronometre" → Kr, "Analog saat" → As.
function symbolOf(name) {
  const w = name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  if (!w.length) return '·';
  const up = c => c.toLocaleUpperCase('tr'), lo = c => c.toLocaleLowerCase('tr');
  return w.length > 1 ? up(w[0][0]) + lo(w[1][0]) : up(w[0][0]) + lo(w[0][1] || '');
}
function renderDots(i, n) {
  const el = $('dots');
  if (el.querySelectorAll('i').length !== n || !el.querySelector('b')) el.replaceChildren(...Array.from({ length: n }, (_, k) => h('i', { 'data-k': k })), h('b', { 'aria-label': 'Kitaplık' }, h('span'), h('em')));
  el.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i));
  el.setAttribute('aria-label', `Sayfa ${i + 1} / ${n}`);
}
(() => {
  const el = $('dots'); let on = false, lib = false;
  const pick = x => {
    const kids = [...el.children]; if (!kids.length) return;
    let best = 0, bd = 1e9; kids.forEach((d, k) => { const r = d.getBoundingClientRect(), dd = Math.abs(x - (r.left + r.width / 2)); if (dd < bd) { bd = dd; best = k; } });
    const isLib = kids[best].tagName === 'B' && !board.edit;
    if (isLib !== lib) { lib = isLib; kids[kids.length - 1].classList.toggle('hot', lib); fb.tick(lib); }
    if (!isLib && kids[best].tagName === 'I' && best !== board.page) board.goPage(best);
  };
  el.addEventListener('pointerdown', e => { on = true; lib = false; el.setPointerCapture(e.pointerId); el.classList.add('scrub'); pick(e.clientX); });
  el.addEventListener('pointermove', e => { if (on) pick(e.clientX); });
  const end = e => { if (!on) return; on = false; el.classList.remove('scrub'); const b = el.querySelector('b'); b && b.classList.remove('hot'); if (lib && e.type === 'pointerup') { lib = false; openLibrary({ filter: 'off' }); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();

// Ambient light: a soft glow in the colours of the cubes on the page. Cross-faded (opacity only).
let ambKey = '', ambOn = 0;
function ambient(page) {
  const cols = [...new Set(board.colors(page))].slice(0, 3), key = cols.join() + store.settings.style;
  if (key === ambKey) return; ambKey = key;
  const L = $('ambient').children, next = L[1 - ambOn], c = i => cols[i % Math.max(1, cols.length)] || '#0A84FF';
  const a = store.settings.style === 'porcelain' ? 12 : 20;
  next.style.background = `radial-gradient(55% 40% at 12% 18%, color-mix(in srgb, ${c(0)} ${a}%, transparent), transparent 72%),` +
    `radial-gradient(50% 38% at 92% 52%, color-mix(in srgb, ${c(1)} ${a * .8}%, transparent), transparent 72%),` +
    `radial-gradient(60% 40% at 30% 104%, color-mix(in srgb, ${c(2)} ${a * .9}%, transparent), transparent 72%)`;
  next.classList.add('on'); L[ambOn].classList.remove('on'); ambOn = 1 - ambOn;
}

// ——— tools ———
function openTool(id, from) {
  const t = toolById[id]; if (!t || tv.isOpen) return;
  fb.unlock();
  const info = from || launchFromBoard(id) || { tool: t, color: t.sys.color, rect: centerRect(), radius: 28 };
  info.tool = t;
  if (info.block) board.launched(info.block, true);
  if (top() && top().kind === 'sheet') { const s = layers.pop(); s.close(); layers.push({ kind: 'tool', close: () => closeTool() }); history.replaceState({ depth: layers.length }, '', `#/t/${id}`); }
  else pushLayer('tool', () => closeTool(), `#/t/${id}`);
  syncPin(id);
  tv.open(info, el => mountTool(id, el));
  const hint = store.tool('_app');
  if (!hint.get('backHint', false) && matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (!tv.isOpen) return; toast('Geri dönmek için\nherhangi bir yerden sağa kaydır', 3600); hint.set('backHint', true); }, 1100);
}
function launchFromBoard(id) { const b = board.find(id); return b ? board.launchInfo(b) : null; }
function centerRect() { const s = Math.min(innerWidth, innerHeight) * .3; return { left: (innerWidth - s) / 2, top: (innerHeight - s) / 2, width: s, height: s }; }
function closeTool() {
  if (!tv.isOpen) return;
  const id = active && active.id, v = closeV; closeV = null;
  board.setVisible(true);
  const land = id && board.landing(id), b = land && land.block;
  // measure where the face will be once the home screen has grown back to full size
  const target = () => { if (!land) return null; const ht = homeEl.style.transform; homeEl.style.transform = 'none'; const rect = b.face.getBoundingClientRect(); homeEl.style.transform = ht; return { rect, radius: land.radius, face: b.face }; };
  tv.close(target, () => { unmountTool(); if (b) board.receive(b); }, v);
}
function swapTool(id) {
  const t = toolById[id], prev = active && active.id;
  const order = TOOLS.findIndex(x => x.id === id) >= TOOLS.findIndex(x => x.id === prev) ? 1 : -1;
  syncPin(id);
  tv.swap(t, t.sys.color, el => mountTool(id, el), unmountTool, order);
}
function syncPin(id = active && active.id) { tv.setPinned(store.pinned().includes(id)); }
function togglePin() {
  const id = active && active.id; if (!id) return;
  if (store.pinned().includes(id)) { board.unpin(id); toast('Küplerden kaldırıldı'); fb.drop(); }
  else { const r = board.pin(id); toast(`Küp eklendi · Sayfa ${r.page + 1}`); fb.thock(); }
  syncPin(id);
}

function mountTool(id, body) {
  const t = toolById[id], impl = IMPL[id];
  store.visit(id);
  const cleanups = [];
  const ctx = {
    id, tool: t, el: body, color: t.sys.color, fb,
    store: store.tool(id),
    cleanup: fn => cleanups.push(fn),
    loop(fn) { let on = true, last = performance.now(); const f = now => { if (!on) return; const dt = Math.min(.1, (now - last) / 1000); last = now; if (!document.hidden) fn(dt, now); requestAnimationFrame(f); }; requestAnimationFrame(f); cleanups.push(() => { on = false; }); },
    every(fn, ms) { const i = setInterval(fn, ms); cleanups.push(() => clearInterval(i)); return i; },
    later(fn, ms) { const i = setTimeout(fn, ms); cleanups.push(() => clearTimeout(i)); return i; },
    listen(target, ev, fn, opt) { target.addEventListener(ev, fn, opt); cleanups.push(() => target.removeEventListener(ev, fn, opt)); },
    globalLoc: () => store.tool('_global').get('loc', null),
    setGlobalLoc: v => store.tool('_global').set('loc', v),
    favorites: () => store.pinned(),
  };
  const dock = body.nextElementSibling && body.nextElementSibling.classList.contains('tool-dock') ? body.nextElementSibling : null;
  let docked = false;
  ctx.dock = (...els) => { if (!dock) return; docked = true; dock.append(...els); };
  active = { id, cleanups };
  try { impl.mount(ctx); }
  catch (e) { console.error(e); body.append(h('section.card', h('h3', 'Bu araç başlatılamadı'), h('p.note', String(e.message || e)))); }
  [...body.children].forEach((c, i) => c.style.setProperty('--i', i));
  if (dock && !docked && !impl.noDock) autoDock(body, dock, cleanups);
}
// One-handed use: a tool's main action row (big or primary buttons) moves to the dock at the bottom of
// the screen. If the tool later rebuilds that row, the new one takes the old one's place in the dock.
const isActionRow = el => el.classList && el.classList.contains('row') && !el.closest('.gate, .tool-dock')
  && el.children.length > 0 && el.children.length <= 3 && [...el.children].every(c => c.matches('.btn'))
  && [...el.children].some(c => c.matches('.btn.big, .btn.primary'));
const labels = el => [...el.children].map(c => c.getAttribute('aria-label') || c.className).join('|');
function autoDock(body, dock, cleanups) {
  const first = [...body.querySelectorAll('.row')].find(isActionRow); if (!first) return;
  const sig = labels(first);
  const take = row => { dock.replaceChildren(row); };
  take(first);
  const mo = new MutationObserver(recs => {
    for (const r of recs) for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      const cand = n.matches && n.matches('.row') ? n : n.querySelector && n.querySelector('.row');
      if (cand && isActionRow(cand) && labels(cand) === sig) { take(cand); return; }
    }
  });
  mo.observe(body, { childList: true, subtree: true });
  cleanups.push(() => mo.disconnect());
}
function unmountTool() {
  if (!active) return;
  for (const fn of active.cleanups.reverse()) { try { fn(); } catch (e) { console.error(e); } }
  active = null;
}

// ——— sheets ———
function sheet(opts) {
  const s = openSheet(opts);
  s.onRequestClose = () => back();
  pushLayer('sheet', () => s.dismiss());
  return s;
}

// Library: every tool as a small cube, by category. Filter to the cubes not on your screen and
// add one with a single tap on its corner. pick(id) mode is used to fill a cube.
function openLibrary({ pick = null, title = 'Kitaplık', filter = 'all' } = {}) {
  if (top() && top().kind === 'sheet') return;
  const s = sheet({ title, detent: 'full', cls: 'lib' });
  let cat = -1, job = 0, slid = false;
  const input = h('input.lib-input', { type: 'search', placeholder: `${available.size} araç içinde ara`, autocomplete: 'off', spellcheck: false, enterkeyhint: 'search' });
  const box = h('label.lib-search', icon('search'), input);
  const info = h('p.lib-info');
  const seg = pick ? null : segmented([['all', 'Tümü'], ['off', 'Eklenmemiş'], ['on', 'Ana ekranda']], filter, v => { filter = v; fb.tick(); render(); });
  const chips = h('div.lib-cats', [h('button.cat', { 'data-k': -1 }, 'Tümü'), ...SYSTEMS.map((c, i) => h('button.cat', { 'data-k': i, style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), c.name))]);
  const list = h('div.lib-list.st-' + store.settings.style);
  s.body.append(box, seg ? seg.el : null, info, chips, list);
  chips.addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; cat = +b.dataset.k; fb.tick(); render(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); });
  const isOn = id => store.pinned().includes(id);
  const keep = t => filter === 'all' || pick || (filter === 'on') === isOn(t.id);
  const tile = t => {
    const on = isOn(t.id), c = t.sys.color;
    return h('div.tile' + (luminance(c) > .3 ? '.ink-dark' : '') + (on && !pick ? '.on' : ''), { style: { '--c': c }, 'data-id': t.id },
      h('button.tile-cube', { type: 'button', 'aria-label': t.name }, h('span.tile-sym', symbolOf(t.name))),
      h('span.tile-name', t.name),
      pick ? null : h('button.tile-add', { type: 'button', 'aria-label': on ? 'Ana ekrandan kaldır' : 'Ana ekrana ekle' }, icon('plus'), icon('check')));
  };
  function summary() {
    const pinned = new Set(store.pinned()), all = [...available], off = all.filter(id => !pinned.has(id)).length;
    info.textContent = pick ? 'Küpe koymak için bir modül seç.' : `${pinned.size} küp ana ekranda · ${off} küp eklenmemiş`;
  }
  // sections are built a few at a time, so the sheet opens without a hitch
  function render() {
    const my = ++job, q = input.value.trim();
    [...chips.children].forEach(b => b.classList.toggle('on', +b.dataset.k === cat));
    list.replaceChildren(); summary();
    if (q) { const r = search(q, available).filter(t => (cat < 0 || t.sysIndex === cat) && keep(t)); list.append(r.length ? h('div.tiles', r.map(tile)) : h('p.note.center', 'Sonuç yok.')); return; }
    const secs = SYSTEMS.map((c, i) => [c, i]).filter(([, i]) => cat < 0 || cat === i);
    let n = 0;
    const step = () => {
      if (my !== job) return;
      for (const lim = n + (n ? 3 : 2); n < secs.length && n < lim; n++) {
        const [c, i] = secs[n], ts = TOOLS.filter(t => t.sysIndex === i && available.has(t.id) && keep(t)); if (!ts.length) continue;
        list.append(h('section.lib-block', { style: { '--rows': Math.ceil(ts.length / 4) } }, h('div.lib-sec', { style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), h('b', c.name), h('small', `${ts.length}`)), h('div.tiles', ts.map(tile))));
      }
      if (n < secs.length) { if (!slid) s.opened.then(() => { slid = true; setTimeout(step, 0); }); else requestAnimationFrame(() => setTimeout(step, 0)); }
      else if (!list.children.length) list.append(h('p.note.center', filter === 'on' ? 'Ana ekranda küp yok.' : 'Hepsi ana ekranda.'));
    };
    step();
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = search(input.value, available)[0]; if (r) choose(r.id, null); } });
  list.addEventListener('click', e => {
    const t = e.target.closest('.tile'); if (!t) return;
    const id = t.dataset.id;
    if (e.target.closest('.tile-add')) {
      if (isOn(id)) { board.unpin(id); fb.drop(); toast('Ana ekrandan kaldırıldı'); }
      else { const r = board.pin(id); fb.thock(); toast(`Eklendi · Sayfa ${r.page + 1}`); }
      const on = isOn(id); t.classList.toggle('on', on); t.querySelector('.tile-add').setAttribute('aria-label', on ? 'Ana ekrandan kaldır' : 'Ana ekrana ekle');
      t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
      summary(); return;
    }
    if (e.target.closest('.tile-cube')) choose(id, t);
  });
  function choose(id, el) {
    fb.select();
    if (pick) { backThen(() => pick(id)); return; }
    const t = toolById[id], r = el ? el.querySelector('.tile-cube').getBoundingClientRect() : centerRect();
    const tc = el && el.querySelector('.tile-cube'), cs = tc && getComputedStyle(tc);
    openTool(id, { tool: t, color: t.sys.color, rect: r, radius: r.width * .26, base: t.sys.color, glyph: cs ? cs.color : '#fff', bg: cs ? cs.backgroundImage : null });
  }
  render();
  return s;
}

// Tapping a cube in edit mode, or an empty well.
function editSlot({ page, slot, data }) {
  if (!data) return openLibrary({ title: 'Küpe modül seç', pick: id => board.setSlot(page, slot, { id }) });
  const t = toolById[data.id];
  const s = sheet({ title: t.name, detent: 'half', cls: 'editor' });
  const prev = miniCube(t, data.color);
  const sw = swatches(PALETTE, data.color || null, c => {
    const L = store.layout[page][slot]; if (!L) return;
    if (c) L.color = c; else delete L.color;
    store.saveLayout(); board.recolor(page, slot); prev.color(c);
  }, { auto: t.sys.color });
  s.body.append(
    prev.el,
    h('div.group', h('div.group-l', 'Küp rengi'), sw.el, h('p.note', 'Parmağını şeritte gezdir. İlk renk kategorinin kendi rengidir.')),
    h('div.group.row2',
      btn('Modülü değiştir', () => backThen(() => openLibrary({ title: 'Yeni modül', pick: id => { const c = store.layout[page][slot] && store.layout[page][slot].color; board.setSlot(page, slot, c ? { id, color: c } : { id }); } })), 'primary'),
      btn('Kaldır', () => backThen(() => setTimeout(() => board.removeSlot(page, slot), 60)), 'danger')),
  );
}

// The cube as it stands on the board (same keycap, same style), big. Tilt it with a finger; tap to press it.
function miniCube(t, color) {
  const S = store.settings, cw = 150, ch = 158;
  const e = Math.round(Math.min(cw, ch) * (.035 + S.depth * .09)), sw = Math.max(2, Math.round(e * .42)), tw = Math.max(2, Math.round(sw * .7));
  const ro = Math.round(Math.min(cw, ch - e) * .21), r = Math.max(4, ro - Math.round(sw * .8));
  const vars = { cw, ch, fw: cw - 2 * sw, fh: ch - e - tw, e, sw, tw, r, ro };
  const face = h('div.cb-face', { html: `<div class="cf"><span class="cf-mark">${glyphMarkup(t.sys.key)}</span><div class="cf-head">${glyphMarkup(t.sys.key)}</div><div class="cf-live"></div><div class="cf-foot"><div class="cf-name"></div><div class="cf-cat"></div></div></div>` });
  face.querySelector('.cf-name').textContent = t.name; face.querySelector('.cf-cat').textContent = t.sys.name;
  const block = h('div.block.mc-block', h('div.cb-bob', h('div.cb-shadow'), h('div.cb-skirt'), face));
  const wrap = h('div.mc-stage.stage.style-' + S.style, block);
  for (const [k, v] of Object.entries(vars)) wrap.style.setProperty('--' + k, v + 'px');
  const setC = c => {
    const col = c || t.sys.color, tinted = !!c || S.style === 'color';
    block.style.setProperty('--c', col); block.classList.toggle('tinted', tinted);
    block.classList.toggle('ink-dark', (tinted && luminance(col) > .3) || (!tinted && S.style === 'porcelain'));
  };
  setC(color);
  // [tilt x, tilt y, press 0…1]
  const sp = new Spring([0, 0, 0], { kind: 'pop', precision: .02, onUpdate: ([x, y, z]) => {
    block.style.transform = `perspective(700px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
    face.style.transform = `translate3d(${(-y * .12).toFixed(2)}px, ${(z * e * .8 + x * .12).toFixed(2)}px, 0)`;
  } });
  sp.set([0, 0, 0]);
  let g = null;
  wrap.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, moved: false }; try { wrap.setPointerCapture(e.pointerId); } catch {} sp.to([0, 0, 1], { kind: 'press' }); fb.press(); });
  wrap.addEventListener('pointermove', e => {
    if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (g.moved) sp.to([Math.max(-24, Math.min(24, -dy * .35)), Math.max(-24, Math.min(24, dx * .35)), .4], { kind: 'drag' });
  });
  const end = () => { if (!g) return; g = null; sp.to([0, 0, 0], { kind: 'pop', v: [0, 0, -4] }); fb.release(); };
  wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  return { el: wrap, color: setC };
}

// ——— settings: every control works with a single finger ———
function openSettings() {
  const s = sheet({ title: 'Ayarlar', detent: 'half', cls: 'settings' });
  const S = store.settings, set = (k, v) => store.setSetting(k, v);
  const group = (title, ...kids) => h('div.group', h('div.group-l', title), ...kids);
  s.body.append(
    group('Küp stili',
      segmented([['aura', 'Aura'], ['graphite', 'Grafit'], ['color', 'Renkli'], ['porcelain', 'Porselen']], S.style, v => { set('style', v); applyTheme(); board.refreshFaces(); ambient(board.page); }).el),
    group('Vurgu rengi', swatches(ACCENTS, S.accent, c => { set('accent', c || ACCENTS[0]); applyTheme(); }).el),
    group('Derinlik', scrubber({ label: 'Küp derinliği', value: S.depth, onInput: v => { set('depth', v); board.relayout(); } }).el),
    group('His',
      segmented([['soft', 'Yumuşak'], ['tok', 'Tok'], ['snappy', 'Çevik']], S.feel, v => { set('feel', v); applyEasingVars(); fb.thock(); }).el,
      scrubber({ label: 'Ses', value: S.volume, format: v => v <= 0 ? 'Kapalı' : Math.round(v * 100) + '%', onInput: v => set('volume', v), onChange: () => { fb.unlock(); fb.thock(); } }).el,
      h('div.sub-l', 'Titreşim'),
      segmented([[0, 'Kapalı'], [1, 'Hafif'], [2, 'Orta'], [3, 'Güçlü']], S.haptic, v => { set('haptic', +v); fb.thock(); }).el),
    group('Canlılık',
      toggle('Canlı küpler', S.live, v => { set('live', v); board.refreshFaces(); }).el,
      toggle('Paralaks', S.parallax, async v => { if (v) { try { await requestMotion(); } catch { toast('Hareket izni verilmedi'); } } set('parallax', v); setupParallax(); }).el,
      h('p.note', 'Canlı küpler saat, sayaç, geri sayım, güneş, ay ve pili gerçek zamanlı gösterir; kronometre ve sayaçları küpün köşesindeki düğmeyle başlatırsın. Paralaks, telefonu eğdikçe küplerin yanlarını gösterir.')),
    group('Düzen',
      btn('Küpleri düzenle', () => backThen(() => board.setEdit(true))),
      holdButton('Basılı tut: varsayılan düzene dön', () => { store.layout = sanitize(null); board.page = 0; board.first = true; board.render(); toast('Varsayılan düzen'); })),
    h('p.note.center.dim', `Uselessless ${VERSION} · ${available.size} araç · Çevrimdışı çalışır. Hesap yok, sunucu yok; veriler yalnızca bu cihazda.`),
  );
}

// ——— theme & parallax ———
function applyTheme() {
  const S = store.settings, root = document.documentElement;
  root.style.setProperty('--accent', S.accent);
  root.style.setProperty('--accent-ink', luminance(S.accent) > .3 ? '#000' : '#fff');
  stage.classList.remove('style-aura', 'style-graphite', 'style-color', 'style-porcelain');
  stage.classList.add('style-' + S.style);
  applyEasingVars();
}
let orientOff = null;
function setupParallax() {
  orientOff && orientOff(); orientOff = null;
  if (!board) return;
  if (!store.settings.parallax || reduced()) { board.setParallax(0, 0); return; }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const mv = e => { if (board.g || !board.visible) return; board.setParallax((e.clientX / innerWidth * 2 - 1) * .9, (e.clientY / innerHeight * 2 - 1) * .9); };
    const out = () => board.setParallax(0, 0);
    homeEl.addEventListener('pointermove', mv); homeEl.addEventListener('pointerleave', out);
    orientOff = () => { homeEl.removeEventListener('pointermove', mv); homeEl.removeEventListener('pointerleave', out); };
  } else {
    // relative to how you hold the phone: the rest position drifts slowly towards your posture
    let base = null, last = 0;
    const on = e => {
      if (e.beta == null || !board.visible || board.g) return;
      const now = performance.now(); if (now - last < 30) return; last = now;
      if (!base) base = [e.beta, e.gamma];
      base[0] += (e.beta - base[0]) * .015; base[1] += (e.gamma - base[1]) * .015;
      board.setParallax((e.gamma - base[1]) / 14, (e.beta - base[0]) / 14);
    };
    addEventListener('deviceorientation', on); orientOff = () => { removeEventListener('deviceorientation', on); board.setParallax(0, 0); };
  }
}

// Play: shake the phone or tap the title, and the cubes hop.
let lastShake = 0, lastAcc = null;
addEventListener('devicemotion', e => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !board || !board.visible || tv.isOpen || layers.length) { lastAcc = null; return; }
  const v = [a.x, a.y, a.z], now = performance.now();
  if (lastAcc && Math.hypot(v[0] - lastAcc[0], v[1] - lastAcc[1], v[2] - lastAcc[2]) > 24 && now - lastShake > 1400) {
    lastShake = now; board.wave(board.bw / 2, board.bh / 2, 1.3); fb.lift(); fb.thock(1);
  }
  lastAcc = v;
});
$('hhTitle').addEventListener('click', () => { if (!board || board.edit) return; board.wave(0, 0, 1); fb.lift(); });

addEventListener('keydown', e => {
  if (e.key === 'Escape' && layers.length) { e.preventDefault(); back(); }
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && document.activeElement === document.body)) { e.preventDefault(); if (!tv.isOpen) openLibrary(); }
});

boot();
