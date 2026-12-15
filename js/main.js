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

const MODULES = ['chronos', 'metric', 'pulse', 'logic', 'optic', 'chaos', 'system', 'script', 'terra', 'lab', 'cosmos', 'voyager', 'forge'];
const $ = id => document.getElementById(id);
const IMPL = {};
let available = new Set();
const VERSION = '2.0.0';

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
    onPage: renderDots,
    onPull: (p, open) => { $('pullHint').style.opacity = p; $('pullHint').style.transform = `translateY(${-14 + p * 14}px) scale(${.9 + p * .1})`; if (open) openLibrary(); },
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
  setupParallax();
  addEventListener('pointerdown', () => fb.unlock(), { once: true, capture: true });
  const hint = store.tool('_app');
  if (!hint.get('hinted', false) && !initial) setTimeout(() => { toast('Küpe basılı tut: düzenle · Aşağı çek: ara', 4200); hint.set('hinted', true); }, 1400);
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

// Page dots — tap or slide a finger along them.
function renderDots(i, n) {
  const el = $('dots');
  if (el.children.length !== n) el.replaceChildren(...Array.from({ length: n }, (_, k) => h('i', { 'data-k': k })));
  [...el.children].forEach((d, k) => d.classList.toggle('on', k === i));
  el.setAttribute('aria-label', `Sayfa ${i + 1} / ${n}`);
  el.hidden = n < 2;
}
(() => {
  const el = $('dots'); let on = false;
  const pick = x => { const kids = [...el.children]; if (!kids.length) return; let best = 0, bd = 1e9; kids.forEach((d, k) => { const r = d.getBoundingClientRect(), dd = Math.abs(x - (r.left + r.width / 2)); if (dd < bd) { bd = dd; best = k; } }); if (best !== board.page) board.goPage(best); };
  el.addEventListener('pointerdown', e => { on = true; el.setPointerCapture(e.pointerId); el.classList.add('scrub'); pick(e.clientX); });
  el.addEventListener('pointermove', e => { if (on) pick(e.clientX); });
  const end = () => { on = false; el.classList.remove('scrub'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();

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
}
function launchFromBoard(id) { const b = board.find(id); return b ? board.launchInfo(b) : null; }
function centerRect() { const s = Math.min(innerWidth, innerHeight) * .3; return { left: (innerWidth - s) / 2, top: (innerHeight - s) / 2, width: s, height: s }; }
function closeTool() {
  if (!tv.isOpen) return;
  const id = active && active.id, v = closeV; closeV = null;
  board.setVisible(true);
  const b = id && board.find(id);
  tv.close(() => b ? { rect: b.faces.front.getBoundingClientRect(), radius: board.S * .2 * board.f } : null, () => { unmountTool(); if (b) board.receive(b); }, v);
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
  active = { id, cleanups };
  try { impl.mount(ctx); }
  catch (e) { console.error(e); body.append(h('section.card', h('h3', 'Bu araç başlatılamadı'), h('p.note', String(e.message || e)))); }
  [...body.children].forEach((c, i) => c.style.setProperty('--i', i));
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

// Library: every tool, searchable, by category. pick(id) mode is used to fill a cube.
function openLibrary({ pick = null, title = 'Araçlar' } = {}) {
  if (top() && top().kind === 'sheet') return;
  const s = sheet({ title, detent: 'full', cls: 'lib' });
  let cat = -1;
  const input = h('input.lib-input', { type: 'search', placeholder: `${available.size} araç içinde ara`, autocomplete: 'off', spellcheck: false, enterkeyhint: 'search' });
  const box = h('label.lib-search', icon('search'), input);
  const chips = h('div.lib-cats', [h('button.cat', { 'data-k': -1 }, 'Tümü'), ...SYSTEMS.map((c, i) => h('button.cat', { 'data-k': i, style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), c.name))]);
  const list = h('div.lib-list');
  s.body.append(box, chips, list);
  chips.addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; cat = +b.dataset.k; fb.tick(); render(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); });
  const tile = t => {
    const pinned = store.pinned().includes(t.id), c = t.sys.color;
    return h('button.tile' + (luminance(c) > .42 ? '.ink-dark' : ''), { type: 'button', style: { '--c': c }, 'data-id': t.id },
      h('span.tile-face', { html: glyphMarkup(t.sys.key) }), h('span.tile-name', t.name), pinned && !pick ? h('i.tile-pin', icon('cubeFill')) : null);
  };
  function render() {
    const q = input.value.trim();
    [...chips.children].forEach(b => b.classList.toggle('on', +b.dataset.k === cat));
    list.replaceChildren();
    if (q) { const r = search(q, available).filter(t => cat < 0 || t.sysIndex === cat); list.append(r.length ? h('div.tiles', r.map(tile)) : h('p.note.center', 'Sonuç yok.')); return; }
    SYSTEMS.forEach((c, i) => {
      if (cat >= 0 && cat !== i) return;
      const ts = TOOLS.filter(t => t.sysIndex === i && available.has(t.id)); if (!ts.length) return;
      list.append(h('div.lib-sec', { style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), h('b', c.name), h('small', c.desc)), h('div.tiles', ts.map(tile)));
    });
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = search(input.value, available)[0]; if (r) choose(r.id, null); } });
  list.addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b) return; choose(b.dataset.id, b); });
  function choose(id, el) {
    fb.select();
    if (pick) { backThen(() => pick(id)); return; }
    const t = toolById[id], r = el ? el.querySelector('.tile-face').getBoundingClientRect() : centerRect();
    openTool(id, { tool: t, color: t.sys.color, rect: r, radius: r.width * .26, base: t.sys.color, glyph: luminance(t.sys.color) > .42 ? 'rgba(0,0,0,.75)' : '#fff' });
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

// A small cube you can spin with one finger (spring returns it, with your momentum).
function miniCube(t, color) {
  const cube = h('div.mc-cube'), faces = ['front', 'back', 'right', 'left', 'top', 'bottom'].map(f => h('div.mc-f.' + f));
  faces[0].innerHTML = `<span class="mc-g">${glyphMarkup(t.sys.key)}</span><b>${t.name}</b>`;
  cube.append(...faces);
  const wrap = h('div.mc-stage', cube);
  const setC = c => { const col = c || t.sys.color; wrap.style.setProperty('--c', col); wrap.classList.toggle('ink-dark', luminance(col) > .42); };
  setC(color);
  const rot = new Spring([-18, -28], { kind: 'pop', precision: .05, onUpdate: ([x, y]) => { cube.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`; } });
  rot.set([-18, -28]);
  let g = null, last = 0;
  wrap.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, r: rot.value.slice(), t: performance.now() }; wrap.setPointerCapture(e.pointerId); rot.stop(); fb.press(); });
  wrap.addEventListener('pointermove', e => { if (!g) return; const r = [g.r[0] - (e.clientY - g.y) * .5, g.r[1] + (e.clientX - g.x) * .5]; rot.set(r); const q = Math.round(r[1] / 45); if (q !== last) { last = q; fb.tick(); } });
  const end = () => { if (!g) return; g = null; const [x, y] = rot.value; rot.to([-18, Math.round((y + 28) / 360) * 360 - 28], { kind: 'pop' }); fb.release(); };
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
      segmented([['graphite', 'Grafit'], ['color', 'Renkli'], ['porcelain', 'Porselen']], S.style, v => { set('style', v); applyTheme(); board.refreshFaces(); }).el),
    group('Vurgu rengi', swatches(ACCENTS, S.accent, c => { set('accent', c || ACCENTS[0]); applyTheme(); }).el),
    group('Derinlik', scrubber({ label: 'Küp derinliği', value: S.depth, onInput: v => { set('depth', v); board.relayout(); } }).el,
      scrubber({ label: 'Perspektif', value: S.persp, onInput: v => { set('persp', v); board.relayout(); } }).el),
    group('His',
      segmented([['soft', 'Yumuşak'], ['tok', 'Tok'], ['snappy', 'Çevik']], S.feel, v => { set('feel', v); applyEasingVars(); fb.thock(); }).el,
      scrubber({ label: 'Ses', value: S.volume, format: v => v <= 0 ? 'Kapalı' : Math.round(v * 100) + '%', onInput: v => set('volume', v), onChange: () => { fb.unlock(); fb.thock(); } }).el,
      h('div.sub-l', 'Titreşim'),
      segmented([[0, 'Kapalı'], [1, 'Hafif'], [2, 'Orta'], [3, 'Güçlü']], S.haptic, v => { set('haptic', +v); fb.thock(); }).el),
    group('Canlılık',
      toggle('Canlı küpler', S.live, v => { set('live', v); board.refreshFaces(); }).el,
      toggle('Hareketle derinlik', S.parallax, async v => { if (v) { try { await requestMotion(); } catch { toast('Hareket izni verilmedi'); } } set('parallax', v); setupParallax(); }).el,
      h('p.note', 'Canlı küpler saat, güneş, ay, pil ve notları gerçek zamanlı gösterir. Hareketle derinlik, telefonu eğdikçe küplerin yanlarını gösterir.')),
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
  root.style.setProperty('--accent-ink', luminance(S.accent) > .42 ? '#000' : '#fff');
  stage.classList.remove('style-graphite', 'style-color', 'style-porcelain');
  stage.classList.add('style-' + S.style);
  applyEasingVars();
}
let orientOff = null;
function setupParallax() {
  orientOff && orientOff(); orientOff = null;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    const mv = e => { if (board.g || !board.visible) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; board.setParallax(-y * 4, x * 5); };
    homeEl.addEventListener('pointermove', mv); orientOff = () => homeEl.removeEventListener('pointermove', mv);
  } else if (store.settings.parallax) {
    let base = null;
    const on = e => { if (e.beta == null || !board.visible) return; base ||= [e.beta, e.gamma]; board.setParallax(Math.max(-6, Math.min(6, (e.beta - base[0]) * .35)), Math.max(-7, Math.min(7, (e.gamma - base[1]) * .4))); };
    addEventListener('deviceorientation', on); orientOff = () => { removeEventListener('deviceorientation', on); board.setParallax(0, 0); };
  } else board && board.setParallax(0, 0);
}

addEventListener('keydown', e => {
  if (e.key === 'Escape' && layers.length) { e.preventDefault(); back(); }
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && document.activeElement === document.body)) { e.preventDefault(); if (!tv.isOpen) openLibrary(); }
});

boot();
