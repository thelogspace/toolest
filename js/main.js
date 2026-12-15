// Uselessless — App shell: router, HUD, overlays, tool lifecycle.
import { SYSTEMS, TOOLS, toolById, search } from './registry.js';
import { Galaxy } from './galaxy.js';
import { Warp } from './warp.js';
import { fb } from './feedback.js';
import { store } from './store.js';
import { h, toast, segmented, toggle, btn } from './ui.js';

const MODULES = ['chronos', 'metric', 'pulse', 'logic', 'optic', 'chaos', 'system', 'script', 'terra', 'lab', 'cosmos', 'voyager', 'forge'];
const $ = id => document.getElementById(id);
const IMPL = {};
let available = new Set();

const galaxy = new Galaxy($('galaxy'));
const toolEl = $('tool');
const warp = new Warp($('fx'), galaxy, toolEl);
warp.style = store.settings.warp;
galaxy.setQuality(store.settings.quality);

let view = { type: 'galaxy' };        // current view
let active = null;                     // { id, cleanups[] }
let returnSnap = null;                 // galaxy camera state to return to

// ——— boot ———
async function boot() {
  const mods = await Promise.all(MODULES.map(m => import(`./tools/${m}.js`).then(x => x.default).catch(e => { console.error(m, e); return {}; })));
  mods.forEach(m => Object.assign(IMPL, m));
  available = new Set(TOOLS.filter(t => IMPL[t.id]).map(t => t.id));
  const bySys = SYSTEMS.map((_, i) => TOOLS.filter(t => t.sysIndex === i && available.has(t.id)));
  galaxy.setTools(bySys);
  galaxy.onTap = onGalaxyTap;
  galaxy.onDoubleTap = () => { if (galaxy.mode === 'system') go({ type: 'galaxy' }); };
  galaxy.onZoomOut = () => go({ type: 'galaxy' }, { fly: false });
  updateHud();
  const initial = parseHash();
  history.replaceState(initial, '', hashOf(initial));
  if (initial.type === 'tool' && available.has(initial.id)) {
    $('intro').remove(); showHud(false);
    const t = toolById[initial.id]; galaxy.focusSystem(t.sysIndex, 0); galaxy.cam = { ...galaxy.goal }; galaxy.render(performance.now());
    returnSnap = galaxy.snapshot(); mountTool(initial.id); toolEl.hidden = false; view = initial; galaxy.stop();
    addEventListener('pointerdown', () => fb.unlock(), { once: true });
  } else {
    galaxy.start();
    $('enterBtn').addEventListener('click', enter, { once: true });
    if (new URLSearchParams(location.search).has('skipintro')) enter();
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

async function enter() {
  store.setSetting('sound', $('introSound').checked); store.setSetting('haptic', $('introHaptic').checked);
  fb.unlock(); fb.haptic(12);
  const intro = $('intro'); intro.classList.add('leaving');
  setTimeout(() => intro.remove(), 1100);
  await warp.intro();
  const init = parseHash();
  showHud(true); updateHud();
  if (init.type === 'system') go(init, { push: false });
  // ?demo=s3 (system index) / ?demo=t01.03 (tool) — used by automated visual checks
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo) setTimeout(() => demo[0] === 's' ? go({ type: 'system', i: +demo.slice(1) }) : go({ type: 'tool', id: demo.slice(1) }), 300);
}

// ——— routing ———
function parseHash() {
  const m = location.hash.match(/^#\/(s|t)\/([\d.]+)$/);
  if (!m) return { type: 'galaxy' };
  if (m[1] === 's') { const i = parseInt(m[2], 10) - 1; return i >= 0 && i < 13 ? { type: 'system', i } : { type: 'galaxy' }; }
  return toolById[m[2]] ? { type: 'tool', id: m[2] } : { type: 'galaxy' };
}
const hashOf = v => v.type === 'system' ? `#/s/${SYSTEMS[v.i].code}` : v.type === 'tool' ? `#/t/${v.id}` : '#/';

addEventListener('popstate', e => { closeOverlays(); go(e.state || parseHash(), { push: false }); });

async function go(target, { push = true, from = null, fly = true } = {}) {
  const cur = view;
  if (push && hashOf(target) !== hashOf(cur)) history.pushState(target, '', hashOf(target));
  view = target;
  if (cur.type === 'tool' && target.type === 'tool') return shiftTo(target.id, cur.id);
  if (cur.type === 'tool' && target.type !== 'tool') {
    await closeTool();
    if (target.type === 'galaxy') { galaxy.galaxyView(); }
    else if (target.type === 'system' && target.i !== galaxy.focused) galaxy.focusSystem(target.i);
    updateHud(); return;
  }
  if (target.type === 'galaxy') { galaxy.galaxyView(fly ? 1300 : 900); updateHud(); fb.play('select', .3); }
  else if (target.type === 'system') { fb.select(); const fly = galaxy.focusSystem(target.i); updateHud(target.i); await fly; }
  else if (target.type === 'tool') await openTool(target.id, from);
}

function onGalaxyTap(hit) {
  if (warp.state === 'transitioning') return;
  if (hit.type === 'system') go({ type: 'system', i: hit.i });
  else if (hit.type === 'planet') go({ type: 'tool', id: hit.id });
}

// ——— tool open / close ———
async function openTool(id, from) {
  const t = toolById[id];
  showHud(false); closeOverlays();
  if (from && from.x != null) { // e.g. from Quick list: warp from that element
    galaxy.focusSystem(t.sysIndex, 0); galaxy.cam = { ...galaxy.goal }; galaxy.render(performance.now());
    returnSnap = galaxy.snapshot();
    const p = galaxy.planetScreen.get(id) || {};
    await warp.enter({ ...p, ...from, id: null, color: t.sys.color, light: p.light || t.sys.color, base: p.base || t.sys.color, dark: p.dark || '#05070d' }, () => mountTool(id));
    galaxy.stop(); return;
  }
  if (galaxy.focused !== t.sysIndex || !galaxy.planetScreen.get(id)) {
    galaxy.locked = true; updateHud(t.sysIndex, true);
    await galaxy.focusSystem(t.sysIndex, 1100);
    galaxy.locked = false;
    if (view.type !== 'tool' || view.id !== id) { showHud(true); updateHud(t.sysIndex); return; }
  }
  returnSnap = galaxy.snapshot();
  const p = galaxy.planetScreen.get(id) || { x: innerWidth / 2, y: innerHeight / 2, r: 10 };
  const pl = galaxy.systems[t.sysIndex].planets.find(x => x.tool.id === id);
  await warp.enter({ ...p, id, color: t.sys.color }, () => mountTool(id), { planet: pl });
}

async function closeTool() {
  await warp.busy;
  if (!active) return;
  const id = active.id, t = toolById[id];
  const prepare = () => {
    if (!returnSnap || returnSnap.focused !== t.sysIndex) { galaxy.focusSystem(t.sysIndex, 0); galaxy.cam = { ...galaxy.goal }; returnSnap = galaxy.snapshot(); }
    galaxy.restore(returnSnap); galaxy.timeScale = 0; galaxy.render(performance.now());
    const p = galaxy.planetScreen.get(id);
    return p ? { ...p, color: t.sys.color } : { x: innerWidth / 2, y: innerHeight / 2, r: 8, color: t.sys.color };
  };
  showHud(true); updateHud(t.sysIndex);
  await warp.exit(prepare, unmountTool);
}

function shiftTo(id, prevId) {
  const t = toolById[id], dir = TOOLS.findIndex(x => x.id === id) >= TOOLS.findIndex(x => x.id === prevId) ? 1 : -1;
  return warp.shift(dir, t.sys.color, () => { unmountTool(); mountTool(id); });
}

function nextTool(step = 1) {
  const list = TOOLS.filter(t => available.has(t.id));
  const i = list.findIndex(t => t.id === active?.id);
  go({ type: 'tool', id: list[(i + step + list.length) % list.length].id });
}

function mountTool(id) {
  const t = toolById[id], impl = IMPL[id];
  store.visit(id);
  const cleanups = [];
  const body = h('div.tool-body.arrive');
  const favBtn = h('button.rail-btn', { 'aria-label': 'Favori', 'aria-pressed': store.isFav(id), onclick: () => { const on = store.toggleFav(id); favBtn.setAttribute('aria-pressed', on); fb.tick(true); toast(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı'); } }, icon('star'));
  toolEl.replaceChildren(
    h('div.tool-bg'),
    h('div.tool-inner',
      h('header.tool-head',
        orbitSvg(),
        h('div.tool-meta', h('span.tool-id', t.id), h('span.tool-sys', `${t.sys.name.toUpperCase()} · ${t.sys.tr.toUpperCase()}`)),
        h('h1.tool-title', t.name),
        h('p.tool-en', t.en)),
      body),
    h('nav.tool-rail',
      h('button.rail-btn', { 'aria-label': 'Geri', onclick: () => history.back() }, icon('back')),
      h('button.rail-btn', { 'aria-label': 'Ara', onclick: () => openSearch() }, icon('search')),
      favBtn,
      h('button.rail-btn', { 'aria-label': 'Sonraki araç', onclick: () => nextTool(1) }, icon('next'))),
  );
  toolEl.style.setProperty('--accent', t.sys.color);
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
  };
  active = { id, cleanups };
  try { impl.mount(ctx); }
  catch (e) { console.error(e); body.append(h('section.card', h('h3', 'Bu araç başlatılamadı'), h('p.note', String(e.message || e)))); }
  [...body.children].forEach((c, i) => c.style.setProperty('--i', i));
  body.scrollTop = 0;
}
function unmountTool() {
  if (!active) return;
  for (const fn of active.cleanups.reverse()) { try { fn(); } catch (e) { console.error(e); } }
  active = null; toolEl.replaceChildren();
}

// ——— HUD ———
function showHud(on) { $('hud').hidden = !on; }
function updateHud(sysIndex = galaxy.focused, flying = false) {
  const sysMode = sysIndex >= 0 && (galaxy.mode === 'system' || flying);
  $('hudGalaxy').hidden = sysMode; $('hudSystem').hidden = !sysMode;
  if (sysMode) {
    const s = SYSTEMS[sysIndex], n = TOOLS.filter(t => t.sysIndex === sysIndex && available.has(t.id)).length;
    $('sysCode').textContent = `${s.code} / SYSTEM · ${n} ARAÇ`; $('sysName').textContent = s.name; $('sysDesc').textContent = `${s.tr} — ${s.desc}`;
    $('hudSystem').style.setProperty('--accent', s.color);
  }
  const disc = store.discovered.filter(id => available.has(id)).length;
  $('discPct').textContent = `${available.size ? Math.round(disc / available.size * 100) : 0}%`;
  const d = daily(); $('dailyName').textContent = d ? d.name : '—';
}
function daily() {
  const list = TOOLS.filter(t => available.has(t.id)); if (!list.length) return null;
  const k = new Date().toISOString().slice(0, 10); let hsh = 2166136261; for (const c of k) hsh = Math.imul(hsh ^ c.charCodeAt(0), 16777619);
  return list[(hsh >>> 0) % list.length];
}
$('dailyBtn').onclick = () => { const d = daily(); d && go({ type: 'tool', id: d.id }); };
$('randomBtn').onclick = () => { const list = TOOLS.filter(t => available.has(t.id)); const t = list[Math.floor(Math.random() * list.length)]; fb.select(); go({ type: 'tool', id: t.id }); };
$('brandBtn').onclick = () => go({ type: 'galaxy' });
$('toGalaxy').onclick = () => go({ type: 'galaxy' });
$('prevSys').onclick = () => go({ type: 'system', i: (galaxy.focused + 12) % 13 });
$('nextSys').onclick = () => go({ type: 'system', i: (galaxy.focused + 1) % 13 });
$('searchBtn').onclick = () => openSearch();
$('listBtn').onclick = () => openQuick();
$('settingsBtn').onclick = () => openSettings();

// ——— overlays ———
function closeOverlays() { ['search', 'quick', 'settings'].forEach(id => { $(id).hidden = true; }); }
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('search').hidden || !$('quick').hidden || !$('settings').hidden) closeOverlays(); else if (view.type !== 'galaxy') history.back(); }
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && document.activeElement === document.body)) { e.preventDefault(); openSearch(); }
});

function toolChip(t, onPick) {
  return h('button.chip', { style: { '--accent': t.sys.color }, onclick: e => { const r = e.currentTarget.getBoundingClientRect(); onPick(t, { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }); } },
    h('span.chip-id', t.id), h('span.chip-n', t.name), store.isFav(t.id) ? h('span.chip-fav', '★') : null);
}
function openSearch() {
  closeOverlays(); const ov = $('search'); ov.hidden = false; fb.select();
  const inp = $('searchInput'), res = $('searchResults');
  const pick = (t, from) => { closeOverlays(); go({ type: 'tool', id: t.id }, { from: view.type === 'tool' ? null : from }); };
  const render = () => {
    const q = inp.value; res.replaceChildren();
    if (!q.trim()) {
      const fav = store.favorites.filter(id => available.has(id)).map(id => toolById[id]);
      const rec = store.recents.filter(id => available.has(id)).map(id => toolById[id]);
      if (fav.length) res.append(h('div.label', 'FAVORİ YILDIZLAR'), h('div.chips', fav.map(t => toolChip(t, pick))));
      if (rec.length) res.append(h('div.label', 'SON KULLANILANLAR'), h('div.chips', rec.map(t => toolChip(t, pick))));
      if (!fav.length && !rec.length) res.append(h('p.note', `${available.size} araç arasında ara. Örn: "pusula", "timer", "renk", "moon".`));
      return;
    }
    const r = search(q, available);
    res.append(r.length ? h('div.chips', r.slice(0, 40).map(t => toolChip(t, pick))) : h('p.note', 'Sonuç yok.'));
  };
  inp.oninput = render; inp.value = ''; render(); setTimeout(() => inp.focus(), 50);
  inp.onkeydown = e => { if (e.key === 'Enter') { const r = search(inp.value, available)[0]; if (r) pick(r, null); } };
  $('searchClose').onclick = closeOverlays;
}

function openQuick() {
  closeOverlays(); const ov = $('quick'); ov.hidden = false; fb.select();
  const pick = (t, from) => { closeOverlays(); go({ type: 'tool', id: t.id }, { from }); };
  ov.replaceChildren(
    h('div.quick-head', h('div', h('div.label', 'QUICK MODE'), h('h2', 'Tüm araçlar')), h('button.ghost-btn', { onclick: closeOverlays }, 'Kapat')),
    h('div.quick-body', SYSTEMS.map((s, i) => {
      const list = TOOLS.filter(t => t.sysIndex === i && available.has(t.id));
      if (!list.length) return null;
      return h('section.quick-sys', { style: { '--accent': s.color } },
        h('button.quick-sys-h', { onclick: () => { closeOverlays(); go({ type: 'system', i }); } }, h('span', s.code), h('strong', s.name), h('em', s.tr), h('small', `${list.length}`)),
        h('div.chips', list.map(t => toolChip(t, pick))));
    })),
  );
}

function openSettings() {
  closeOverlays(); const ov = $('settings'); ov.hidden = false; fb.select();
  const S = store.settings;
  const total = TOOLS.length;
  ov.replaceChildren(h('div.settings-panel',
    h('div.quick-head', h('div', h('div.label', 'AYARLAR'), h('h2', 'Kokpit')), h('button.ghost-btn', { onclick: closeOverlays }, 'Kapat')),
    h('div.set-row', toggle('Arayüz sesleri', S.sound, v => { store.setSetting('sound', v); if (v) fb.unlock(); }).el),
    h('div.set-row', toggle('Titreşim / haptik', S.haptic, v => store.setSetting('haptic', v)).el),
    h('div.label', 'GEÇİŞ (DRIVE SHIFT)'),
    segmented([['legendary', 'Efsanevi'], ['fast', 'Hızlı'], ['minimal', 'Minimal']], S.warp, v => { store.setSetting('warp', v); warp.style = v; }).el,
    h('p.note', 'Sistemde "hareketi azalt" açıksa geçişler otomatik olarak sadeleşir.'),
    h('div.label', 'GRAFİK KALİTESİ'),
    segmented([['auto', 'Otomatik'], ['eco', 'Eco'], ['balanced', 'Dengeli'], ['ultra', 'Ultra']], S.quality, v => { store.setSetting('quality', v); galaxy.setQuality(v); }).el,
    h('div.label', 'KEŞİF'),
    h('p.note', `${available.size} / ${total} araç yayında. Kalan ${total - available.size} araç tamamlandıkça galakside belirecek (şartname: bitmemiş araç gösterilmez).`),
    btn('Keşif geçmişini sıfırla', () => { store.resetDiscovery(); updateHud(); toast('Sıfırlandı'); }, 'ghost'),
    h('p.note.dim', 'Uselessless · LOGSPACE R01 · Çevrimdışı çalışır, hesap ve sunucu yok. Veriler yalnızca bu cihazda saklanır.'),
  ));
}

// ——— icons ———
function icon(name) {
  const p = {
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
    search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM16 16l4.5 4.5',
    star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z',
  }[name];
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', p); s.append(path); return s;
}
function orbitSvg() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('class', 'tool-orbit'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<circle cx="100" cy="100" r="92" class="o1"/><circle cx="100" cy="100" r="70" class="o2"/><circle cx="100" cy="100" r="46" class="o3"/><circle cx="192" cy="100" r="4" class="o-dot"/>';
  return s;
}

document.addEventListener('visibilitychange', () => { if (document.hidden) galaxy.stop(); else if (view.type !== 'tool' && toolEl.hidden) galaxy.start(); });

boot();
