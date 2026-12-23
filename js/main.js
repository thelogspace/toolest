// Toolest — app shell: cube screen, tool view, sheets, history (Android back), settings.
import {tr,english,localizeHome} from './locale.js';
import { SYSTEMS, TOOLS, toolById, search, clearWinner, NEEDS, MERGED, tabFor } from './registry.js';
import { Board, emptyPage, luminance, SIZES, pageCells } from './cubes.js';
import { FACES } from './faces.js';
import { ToolView } from './toolview.js';
import { openSheet } from './sheet.js';
import { fb } from './feedback.js';
import { metadata, backupDetail, setAuto, checkLocalChange, beginAccount } from './backup-sync.js';
import { cloudEnabled } from './firebase-config.js';
import { store, firstLaunch, flush, onSave, shortcut, eraseDeviceData } from './store.js';
import { claimEntrance, revealTool } from './entrance.js';
import { applyEasingVars, Spring, Velocity, reduced } from './motion.js';
import { icon, glyphMarkup, toolMarkup } from './icons.js';
import { ask, torch, h, toast, copy, download, segmented, startTab, toggle, select, scrubber, swatches, holdButton, btn, primeMotion, clearButton, placeText, DEFAULT_PLACE } from './ui.js';
import { checkTimers, parkStray } from './timers.js';
import { warmFonts } from './warm.js';
import { MODULE_OF } from './tools/index.js';
import { stats } from './stats.js';
import { CAPS, CAP_ORDER, support, permission, PERM_TEXT, mainNeed } from './caps.js';
import { APP_NAME, SLOGAN, APP_VERSION, SITE_URL, LEGAL_CONTACT, IN_APP } from './version.js';
import { collect, hasContent, shareCard, renderCard, fileBase, resultText, resultCsv, textFile, shareFile, saveFile, copyText } from './share.js';

const $ = id => document.getElementById(id);
const IMPL = {};
let available = new Set();
const VERSION = APP_VERSION;

// The initial layout is only used for new profiles and explicit resets.
const DEFAULT_LAYOUT = [
  ['01.05:w', '04.01', '01.02', '05.04', '08.01', '13.04', '04.06'],
  ['01.01', '02.06', '07.13:w', '05.06', '02.03', '13.01', '13.14'],
  ['14.01:t', '14.02', '06.01', '06.03', '14.03', '09.04', '01.07'],
];
const idOf = s => s.split(':')[0];
const entryOf = s => { const [id, size] = s.split(':'); return SIZES[size] ? { id, size } : { id }; };
// a list of cubes on pages of 8 cells (a big cube takes two)
function paginate(list) {
  const pages = []; let pg = [], n = 0;
  for (const s of list) { const c = SIZES[s.split(':')[1]] ? 2 : 1; if (n + c > 8) { pages.push(pg); pg = []; n = 0; } pg.push(s); n += c; }
  if (pg.length) pages.push(pg);
  return pages;
}
// Each template has a curated first page. Only Sade omits the remaining pages.
const TEMPLATES = [
  { k:'daily', name:'Günlük', desc:'Hesap, süre, QR, not ve liste', ids:DEFAULT_LAYOUT[0] },
  { k:'work', name:'Ofis', desc:'Belgeler, KDV, metin ve tablolar', ids:['13.14','04.03','08.01:w','05.08','13.06','13.07','13.04'] },
  { k:'study', name:'Ders', desc:'Odak, not, sınav tarihi ve hesap', ids:['01.03:w','08.01','01.10','04.01','04.12','13.12','13.04'] },
  { k:'tech', name:'Saha', desc:'Ölçüm, pusula, konum ve teknik hesap', ids:['02.06','02.03','04.13','04.06','02.01','09.01','02.08','08.01'] },
  { k:'make', name:'Yaratıcı', desc:'Renk, fotoğraf, ses ve ritim', ids:['05.01:w','05.08','03.04','03.02','03.05','10.08','08.01'] },
  { k:'times', name:'Vakitler', desc:'Namaz, kıble, saat ve güneş', ids:['01.05:w','01.07:t','09.06','13.13','09.04','09.05'] },
  { k:'bare', name:'Sade', desc:'Tek sayfa, dört araç ve boş alan', ids:['01.05:w','04.01','08.01','01.02'], only:true },
];
function templateLayout(k) {
  const t = TEMPLATES.find(x => x.k === k) || TEMPLATES[0];
  if (t.only) return [t.ids.slice()];
  const mine = t.ids.map(idOf), rest = [...DEFAULT_LAYOUT.slice(1).flat(), ...DEFAULT_LAYOUT[0]].filter((s, i, a) => !mine.includes(idOf(s)) && a.findIndex(x => idOf(x) === idOf(s)) === i);
  return [t.ids.slice(), ...paginate(rest)];
}
function applyLayout(L) { store.layout = sanitize(L); board.page = 0; board.first = true; board.render(); ambient(0, true); cubesChanged(); }
const applyTemplate = k => applyLayout(templateLayout(k).map(p => p.map(entryOf)));
// replace the board with a template; the old layout comes back with Geri al
function useTemplate(k) {
  const before = structuredClone(store.layout), t = TEMPLATES.find(x => x.k === k);
  applyTemplate(k); fb.thock();
  toast(`${t.name} şablonu uygulandı`, 5000, { label: 'Geri al', run: () => { applyLayout(before); fb.drop(); } });
}

const PALETTE = ['#FF453A', '#FF9F0A', '#FFD60A', '#30D158', '#63E6BE', '#5AC8FA', '#0A84FF', '#7D7AFF', '#BF5AF2', '#FF6FD8', '#E3C08D', '#8E8E93', '#F2F2F7', '#1C1C1E'];

const homeEl = $('home'), stage = $('stage'), dim = $('homeDim');
let board, tv, editStart;
let transfer = null;
// Transfers are in-memory, explicitly initiated and never put data in the URL.
const accepts = {'04.01':['quantity'],'03.02':['quantity'],'01.10':['datetime'],'08.02':['text'],'08.04':['text'],'13.06':['table'],'13.07':['table'],'13.14':['image'],'05.01':['image']};
function sendData(id,type,value,options = {}) {
  if (!accepts[id]?.includes(type)) return toast('Bu araç veriyi açamıyor');
  if (type==='image' && !(value instanceof Blob)) return toast('Önce bir görsel hazırla');
  transfer = {id,type,value,options};
  libBack = null;
  back();
}
function sendText(id,text,options = {}) {
  if (!text.trim()) return toast('Önce metin ekle');
  sendData(id,id.startsWith('13.')?'table':'text',text,options);
}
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
  if (!e.state && location.hash.startsWith('#/t/')) {
    if (active?.ctx?.session?.dirty?.()) {
      history.replaceState({depth:layers.length},'',toolPath(active.id)); active.ctx.session.exit(); return;
    }
    location.reload(); return;
  }
  const depth = (e.state && e.state.depth) || 0;
  if (depth<layers.length && top()?.kind==='tool' && active?.ctx?.session?.dirty?.() && !active.ctx.session.discard) {
    history.pushState({depth:layers.length},'',toolPath(active.id));
    afterPop.length=0;
    if (closeV) tv.restoreAfterSwipe();
    closeV=null;
    active.ctx.session.exit();
    return;
  }
  // close only what was open when Back was pressed: a close may open something new (a tool opened from the
  // library goes back to the library), and that stays
  for (let n = layers.length - depth; n > 0; n--) { const l = layers.pop(); try { l.close(); } catch (err) { console.error(err); } }
  const want = parseHash();
  if (want && active && tv.isOpen && want !== active.id && top() && top().kind === 'tool') swapTool(want);
  afterPop.splice(0).forEach(fn => fn());
  const parent=top()?.settings;
  if(parent?.el.hidden)parent.resume();
});
function parseHash() {
  const m = location.hash.match(/^#\/t\/(\d{2}\.\d{2})(?:\/([a-zA-Z0-9_-]{1,32}))?$/);
  if (!m) return null;
  const id = follow(m[1]);
  if (id && m[2] && (!active || active.id !== id)) store.tool(id).set('tab',m[2]);
  return id;
}
function toolPath(id) {
  const tab = active?.id === id && active.ctx?.currentTab?.()?.tab;
  return '#/t/'+id+(tab ? '/'+encodeURIComponent(tab) : '');
}
function syncToolPath() {
  if (!active?.ctx || top()?.kind!=='tool' || !tv.isOpen) return;
  const path = toolPath(active.id);
  if (location.hash!==path) history.replaceState(history.state,'',path);
}
function follow(id) {
  const to = MERGED[id]; if (to) { if (to[1]) store.tool(to[0]).set('tab', to[1]); id = to[0]; }
  return available.has(id) ? id : null;
}
// opened from a search: a merged tool opens on the tab the words asked for ("kdv" → Ticari hesaplayıcı › KDV)
const searchTab = (id, q) => { const tab = tabFor(id, q); if (tab) store.tool(id).set('tab', tab); };
// in-tool links (#/t/ID) turn to the next tool like a cube face instead of a page load
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#/t/"]'); if (!a) return;
  e.preventDefault(); const id = follow(a.getAttribute('href').slice(4)); if (!id) return;
  if (tv.isOpen && active) { history.pushState({ depth: layers.length }, '', `#/t/${id}`); swapTool(id); }
  else openTool(id, null);
});

// ——— tool code: loaded when a tool opens; the modules of the board's cubes and recent tools also in idle time after start-up ———
const loading = {}, retries = {};
function loadModule(m) {
  return loading[m] ||= import(`./tools/${m}.js${retries[m] ? '?retry='+retries[m] : ''}`).then(x => {
    for (const [k, v] of Object.entries(x.default || {})) { if (MODULE_OF[k] !== m) console.error(`tools/index.js: ${k} is in ${m}`); IMPL[k] = v; }
  }).catch(e => { console.warn(m, e); retries[m]=(retries[m]||0)+1; delete loading[m]; });
}
const loadTool = id => IMPL[id] ? Promise.resolve() : loadModule(MODULE_OF[id]);
function preloadTools() {
  // only what is likely to open next: the cubes on the board and the recent tools; one module per idle slot.
  // Every other tool loads when it opens (the service worker has it cached, so offline too).
  const order = [...new Set([...store.pinned(), ...store.recents].map(id => MODULE_OF[id]).filter(Boolean))];
  const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 120));
  const next = () => {
    if (!order.length) return;
    if (document.hidden) {
      document.addEventListener('visibilitychange',next,{once:true});
      return;
    }
    idle(() => {
      if (document.hidden) return next();
      if (tv.isOpen) return; // Leave the CPU to the open tool.
      loadModule(order.shift()).then(next);
    });
  };
  next();
}

// ——— boot ———
function offerBackup(){
  const offline=btn(english?'Continue offline':'Çevrimdışı devam et',back,'ghost');
  const online=btn(english?'Set up online backup':'Çevrimiçi yedeklemeyi aç',()=>{
    if(!navigator.onLine){
      message.textContent=english?'You’re offline. Set up backup later in Settings.':'İnternet bağlantısı yok. Yedeklemeyi daha sonra Ayarlar’dan açabilirsin.';
      return;
    }
    backThen(openCloudBackup);
  },'primary');
  const message=h('p',{id:'backup-description','aria-live':'polite'},english?
    'Save your boards and settings to restore them on another device. Changes are backed up every five minutes while the app is in the foreground.':
    'Panolarını ve ayarlarını başka bir cihazda geri yükleyebilirsin. Girişten sonra değişiklikler uygulama ön plandayken 5 dakikada bir yedeklenir.');
  const prompt=h('dialog.backup-welcome',{'aria-labelledby':'backup-heading','aria-describedby':'backup-description'},
    h('div.backup-mark',{'aria-hidden':'true',html:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 36a10 10 0 0 1-1-20 13 13 0 0 1 25 4 8 8 0 0 1-1 16M24 39V20m-7 7 7-7 7 7"/></svg>'}),
    h('h2',{id:'backup-heading',tabindex:'-1',autofocus:true},english?'Keep your boards handy':'Panolarını yanında taşı'),
    message,online,offline);
  prompt.oncancel=e=>{e.preventDefault();back();};
  document.body.append(prompt);
  pushLayer('welcome',()=>{prompt.close();prompt.remove();});
  prompt.showModal();
}
async function openCloudBackup(current=()=>true){
  try{const {openCloud}=await import('./cloud.js');if(current())openCloud(sheet);}
  catch{toast('Yedekleme açılamadı. Ayarlar’dan tekrar dene.');}
}

async function boot() {
  localizeHome();
  applyTheme();
  available = new Set(TOOLS.filter(t => MODULE_OF[t.id]).map(t => t.id));
  store.layout = sanitize(store.layout);

  window.addEventListener('toolest:light',()=>{
    stage.classList.toggle('torch-on',torch.on);
    stage.querySelectorAll('.flash-card').forEach(el=>el.setAttribute('aria-label',torch.on?'Feneri kapat':'Feneri aç'));
  });
  window.addEventListener('toolest:open',({detail:id})=>{
    if(!available.has(id))return;
    if(active?.ctx?.session?.dirty?.() || (top()&&top().kind!=='tool'))return toast('Önce açık işlemi tamamla');
    goTool(id);
  });
  window.addEventListener('toolest:back',()=>{
    const question=document.querySelector('dialog.tool-question[open]');if(question){question.close('cancel');return;}
    if (document.activeElement?.matches('input,textarea,[contenteditable=true]')) {document.activeElement.blur();return;}
    if (layers.length) back();
    else if (torch.running) torch.stop();
    else globalThis.ToolestDevice?.minimize();
  });
  board = new Board(stage, {
    onIntent: id => { if (MODULE_OF[id] && !(id==='05.06' && globalThis.ToolestDevice?.torch)) loadTool(id); },
    onTorchSettings:info=>{store.tool('05.06').set('tab','torch');openTool(info.id,info);},
    onOpen: info => {
      const data = info.block.data;
      if (info.id==='05.06' && (!data.tab || data.tab==='torch') && globalThis.ToolestDevice?.torch) {
        if(torch.running) torch.stop();
        else torch.start().catch(e=>{
          toast(e.message || 'Fener kullanılamıyor');
          if(!layers.length && !document.hidden) {store.tool(info.id).set('tab','screen');openTool(info.id,info);}
        });
        return;
      }
      info.instance = data.instance;
      if (data.tab) store.tool(instanceKey(info.id,data.instance)).set('tab',data.tab);
      openTool(info.id, info);
    },
    onHelp: id => showHowto(id),
    onEditSlot: editSlot,
    onRemoved: (page, slot, data) => removedToast(page, slot, data),
    onMoved: moved => toast(moved.map(m => `${toolById[m.e.id].name} sayfa ${m.page + 1}’e taşındı`).join('\n') + '\nBu sayfada yer kalmadı', 4200),
    onEditStart: () => { editStart = { layout:structuredClone(store.layout), page:board.page }; },
    onEditChange: on => {
      homeEl.classList.toggle('editing', on);
      $('hhVersion').hidden = on;
      $('hhTitle').textContent = on ? 'Düzenle' : 'Toolest';
      updateHomeHint();
      if (on) {
        hintSeen('edit');
        $('toast').classList.remove('show','act');
      } else editStart = null;
      if (on && !(top() && top().kind === 'edit')) pushLayer('edit', () => board.setEdit(false));
      if (!on && top() && top().kind === 'edit') { layers.pop(); history.back(); }
    },
    onPage: (i, n) => { renderDots(i, n); ambient(i); if (i > 0) hintSeen('pages'); },
    onPull: (p, open) => { $('pullHint').style.opacity = p; $('pullHint').style.transform = `translateY(${-14 + p * 14}px) scale(${.9 + p * .1})`; if (open) openAppLibrary(); },
  });
  tv = new ToolView($('tool'), {
    onBack: opt => { closeV = opt || null; if (top() && top().kind === 'tool') back(); else closeTool(); },
    onPin: togglePin,
    onShare: shareActive,
    onInfo: () => showHelp(),
    onMore: () => {
      const panel = sheet({title: tv.barTitle.textContent,detent:'half'});
      panel.body.append(btn('Sonucu paylaş',()=>backThen(shareActive)),btn('Nasıl kullanılır',()=>backThen(showHelp)));
    },
    onProgress: p => { homeEl.style.transform = `scale(${1 - p * .06})`; dim.style.opacity = p * .7; },
    onSettled: () => board.setVisible(false),
    onClosed: () => {
      if (transfer) {
        if (transfer.options.tab) store.tool(transfer.id).set('tab',transfer.options.tab);
        openTool(transfer.id);
      }
    },
  });

  const initial = parseHash(), wantLib = location.hash === '#/lib';
  history.replaceState({ depth: 0 }, '', '#/');
  stats.launch();
  if(cloudEnabled) import('./backup-sync.js').then(sync=>{
    sync.startBackupTimer();
    const badge=$('backupBadge');
    function updateBadge(){
      const state=sync.backupState();
      badge.hidden=state==='off';
      badge.dataset.state=state;
      badge.querySelector('path').setAttribute('d',{
        waiting:'M8 9v6m8-6v6',failed:'M12 6v7m0 4v.1',
        writing:'M12 17V7m-4 4 4-4 4 4'
      }[state]||'M7 12.3l3.2 3.2L17 8.7');
      const message={
        on:english?'Online backup on':'Çevrimiçi yedekleme açık',
        writing:english?'Backing up online…':'Çevrimiçi yedekleniyor…',
        waiting:english?'Waiting for internet':'Yedekleme bağlantı bekliyor',
        failed:sync.metadata()?.localImport?(english?'Backup paused after import':'Yerel düzen değişti. Yedekleme duraklatıldı.'):
          sync.metadata()?.conflict?(english?'Backup conflict':'Bulut yedeği farklı'):(english?'Backup failed':'Yedekleme başarısız')
      }[state];
      badge.setAttribute('aria-label',message||'Yedekleme');
      return message;
    }
    for(const event of ['toolest:backup','online','offline','pageshow'])window.addEventListener(event,updateBadge);
    badge.onclick=()=>{
      const message=updateBadge();
      if(message)toast(message,3000,{label:english?'Manage':'Yönet',run:()=>{if(!layers.length)openCloudBackup();}});
    };
    updateBadge();
  });
  setTimeout(updateHomeHint,10100);
  if (initial) loadTool(initial);   // its code starts loading while the board is built
  board.render();
  if (initial) {
    const t = toolById[initial];
    pushLayer('tool', () => closeTool(), `#/t/${initial}`);
    board.setVisible(false);
    tv.show({ tool: t, color: t.sys.color }, el => mountTool(initial, el));
    document.documentElement.classList.add('tool-on');
    syncPin();
  }
  updateHomeHint();
  const onHome = id => spotsOf(id).some(p=>!p.data.instance);
  setInterval(() => { parkStray(active && active.id, onHome); checkTimers(instanceKey(active?.id,active?.ctx?.instance)); }, 1000);
  // pay the one-off font fallback cost while idle, after the cubes have landed
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => warmFonts(), { timeout: 3000 }), 1600);
  if (!navigator.connection?.saveData) setTimeout(preloadTools, 900);
  addEventListener('pointerdown', () => fb.unlock(), { once: true, capture: true });
  const hint = store.tool('_app');
  // Start on the actual board. The tour stays available from Settings.
  if (!hint.get('guided', false)) {
    hint.set('guided',true); hint.set('hintsV',1);
    hint.set('hints',['search','edit']);
    if (!initial && !wantLib) {
      $('templatesBtn').classList.add('discover');
      if (firstLaunch && cloudEnabled) { flush(); offerBackup(); }
    }
  } else if (!hint.get('hintsV',0)) {
    hint.set('hintsV',1); hint.set('hints',HINTS.map(x => x.k).filter(k => k !== 'big')); hint.set('escHint',true);
  }
  if (wantLib) setTimeout(() => openAppLibrary(), 350);
  // home-screen widget taps arrive from the service worker
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const id = e.data && e.data.open; if (id && available.has(id)) goTool(id); });
  addEventListener('hashchange', () => { if (location.hash === '#/lib' && !tv.isOpen && !alib) { history.replaceState(history.state, '', '#/'); openAppLibrary(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !IN_APP) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Toolest moved from /uselessless/ to /toolest/ on the same origin: the old address's service worker
    // is dropped (its caches go when this one activates). Saved data is per origin, so it stays.
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => { if (new URL(r.scope).pathname.endsWith('/uselessless/')) r.unregister(); })).catch(() => {});
    // A new release took over: reload quietly the next time the app is in the background on the home
    // screen, never in the middle of a tool (a recording, a running timer screen…).
    const had = !!navigator.serviceWorker.controller; let fresh = false;
    const maybe = () => { if (fresh && document.hidden && !tv.isOpen) location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; maybe(); } });
    document.addEventListener('visibilitychange', maybe);
  }
}

function sanitize(L) {
  if (!Array.isArray(L) || !L.length) L = DEFAULT_LAYOUT.map(p => p.map(entryOf));
  const out = [], seen = new Set();
  for (const p of L) {
    // a cube of a tool that was merged into another stands for that one (once: a second copy leaves its place empty)
    let a = (Array.isArray(p) ? p : []).slice(0, 8).map(s => { if (!s) return s; const id = MERGED[s.id] ? MERGED[s.id][0] : s.id; if (id !== s.id) s = seen.has(id) ? null : { ...s, id }; if (s) seen.add(s.id); return s; })
      .map(s => s && available.has(s.id) ? { id: s.id, ...shortcut(s), ...(s.color ? { color: s.color } : {}), ...(SIZES[s.size] ? { size: s.size } : {}) } : null);
    // exactly 8 cells: empty cells give way first, then the last cubes go on to a page of their own right after
    for (;;) {
      const carry = [];
      while (pageCells(a) > 8) { const i = a.lastIndexOf(null); if (i >= 0) a.splice(i, 1); else carry.unshift(a.pop()); }
      while (pageCells(a) < 8) a.push(null);
      out.push(a);
      if (!carry.length) break;
      a = carry;
    }
  }
  L = out;
  while (L.length > 1 && !L[L.length - 1].some(Boolean)) L.pop();
  return L;
}

// ——— header ———
function updateHomeHint() {
  const editTip=performance.now()<10000 && !store.tool('_app').get('hints',[]).includes('edit');
  const hint=$('hhHint');
  hint.textContent = board?.edit ? (english?'Move or tap':'Taşı veya dokun') :
    editTip ? (english?'Hold a card to edit':'Düzenlemek için karta basılı tut') : '';
  hint.hidden=!hint.textContent;
}
$('hhVersion').textContent = 'v' + APP_VERSION;
$('libBtn').prepend(icon('search'));
$('templatesBtn').append(icon('cube'));
$('templatesBtn').onclick = () => { fb.select(); $('templatesBtn').classList.remove('discover'); openTemplates(); };
$('addCube').prepend(icon('plus'));
$('addCube').onclick = () => openLibrary({ title:'Kart ekle', filter:'off', pick: id => {
  const {page} = board.pin(id);
  if (page !== board.page) board.goPage(page);
  cubesChanged(); fb.select();
} });
$('cancelEdit').onclick = () => {
  if (!editStart || !board.edit) return;
  const {layout,page} = editStart;
  board.setEdit(false);
  store.layout = layout; board.page=page; board.render(); cubesChanged();
  toast('Düzen geri yüklendi');
};
$('setBtn').append(icon('gear')); $('editBtn').append(icon('edit'),h('span',english?'Edit':'Düzenle'));
$('editBtn').title=english?'Edit or hold a card':'Düzenle veya bir karta basılı tut';
$('libBtn').onclick = () => { fb.select(); openAppLibrary({ focus: true }); };
$('setBtn').onclick = () => { if(layers.length)return; fb.select(); openSettings(); };
$('editBtn').onclick = () => { fb.lift(); board.setEdit(true); };
$('doneBtn').onclick = () => { fb.select(); board.setEdit(false); };

// Page dots — tap or slide a finger along them.
function renderDots(i, n) {
  const el = $('dots');
  if (el.childElementCount !== n) el.replaceChildren(...Array.from({ length: n }, (_, k) => h('i', { 'data-k': k })));
  el.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i));
  el.setAttribute('aria-label', `Sayfa ${i + 1} / ${n}`);
}
(() => {
  const el = $('dots'); let on = false;
  const pick = x => {
    const kids = [...el.children]; if (!kids.length) return;
    let best = 0, bd = 1e9; kids.forEach((d, k) => { const r = d.getBoundingClientRect(), dd = Math.abs(x - (r.left + r.width / 2)); if (dd < bd) { bd = dd; best = k; } });
    if (best !== board.page) board.goPage(best);
  };
  el.addEventListener('pointerdown', e => { on = true; el.setPointerCapture(e.pointerId); el.classList.add('scrub'); pick(e.clientX); });
  el.addEventListener('pointermove', e => { if (on) pick(e.clientX); });
  const end = e => { if (!on) return; on = false; el.classList.remove('scrub'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();

// Ambient light: a soft glow in the colours of the cubes on the page. Cross-faded (opacity only).
let ambKey = '', ambOn = 0;
function ambient() {   // the themes paint their own quiet ground (css/app.css .home); no glow in the cubes' colours
  if (ambKey) return; ambKey = 'off'; document.documentElement.style.setProperty('--amb', 'none');
}

// ——— tools ———
// A sensor tool starts its sensors on arrival: iOS grants motion only inside a tap, so the tap that opens it asks.
const askSensors = id => { if (NEEDS.motion.need.includes(id)) primeMotion(); };
function openTool(id, from) {
  const t = toolById[id]; if (!t || tv.isOpen) return;
  if(id!=='05.06') torch.stop();
  fb.unlock(); askSensors(id);
  const info = from || launchFromBoard(id) || { tool: t, color: t.sys.color, rect: centerRect(), radius: 28 };
  info.tool = from?.instance ? {...t,name:from.block.data.label} : t;
  if (info.block) board.launched(info.block, true);
  if (top() && (top().kind === 'sheet' || top().kind === 'lib')) { const s = layers.pop(); s.kind === 'lib' ? s.under() : s.close(); layers.push({ kind: 'tool', close: () => closeTool() }); history.replaceState({ depth: layers.length }, '', `#/t/${id}`); }
  else pushLayer('tool', () => closeTool(), `#/t/${id}`);
  syncPin(id);
  tv.open(info, el => mountTool(id, el, from?.instance));
  document.documentElement.classList.add('tool-on');

}
// open a tool from outside (widget, link): turn to it if a tool is already open
function goTool(id) {
  if (tv.isOpen && active) { if (active.id !== id) { history.pushState({ depth: layers.length }, '', `#/t/${id}`); swapTool(id); } }
  else if (!(top() && top().kind !== 'tool' && top().kind !== 'sheet')) openTool(id, null);
}
function launchFromBoard(id) { const b = board.find(id); return b ? board.launchInfo(b) : null; }
function centerRect() { const s = Math.min(innerWidth, innerHeight) * .3; return { left: (innerWidth - s) / 2, top: (innerHeight - s) / 2, width: s, height: s }; }
function closeTool() {
  if (!tv.isOpen) return;
  window.dispatchEvent(new Event('toolest:pause'));
  const id = active && active.id, v = closeV; closeV = null;
  board.setVisible(true);
  document.documentElement.classList.remove('tool-on');
  // opened from the library: back goes to the library, with the same search, category and place in the list
  const lb = libBack; libBack = null;
  const L = lb && !layers.length ? openAppLibrary({ restore: lb }) : null;
  if (L) { tv.close(() => L.landing(id), () => unmountTool(), v); return; }
  const land = id && board.landing(id), b = land && land.block;
  // measure where the face will be once the home screen has grown back to full size
  const target = () => { if (!land) return null; const ht = homeEl.style.transform; homeEl.style.transform = 'none'; const rect = b.face.getBoundingClientRect(); homeEl.style.transform = ht; return { rect, radius: land.radius, face: b.face }; };
  tv.close(target, () => { unmountTool(); if (b) board.receive(b); }, v);
  setTimeout(nextHint, 1300);
}

const isTouch = () => matchMedia('(pointer: coarse)').matches;
// ——— one-line hints: each gesture is shown once, back on the home screen after a tool, and never if it
// was already used ———
const HINTS = [
  { k: 'pages', ok: () => board.count > 1, touch: 'Öteki kart sayfaları için sola kaydır\nya da alttaki noktalara dokun', desk: 'Sayfalar arasında ← → tuşlarıyla\nya da alttaki noktalarla geç' },
  { k: 'search', ok: () => true, touch: 'Tüm araçlar için ekranı aşağı çek\nya da büyütece dokun', desk: 'Tüm araçlarda ara: Ctrl+K ya da /' },
  { k: 'big', ok: () => !(store.layout || []).flat().some(e => e && e.size), touch: 'Yeni: kartlar yatay ya da dikey de olabilir\nBasılı tut › karta dokun › Kart boyutu', desk: 'Yeni: kartlar yatay ya da dikey de olabilir\nDüzenle › karta dokun › Kart boyutu' },
  { k: 'edit', ok: () => true, touch: 'Kartları taşımak, eklemek, renklendirmek için\nbir karta basılı tut', desk: 'Kartları düzenlemek için bir karta basılı tut\nya da düzenleme düğmesine bas' },
];
function hintSeen(k) { const hint = store.tool('_app'), s = hint.get('hints', []); if (!s.includes(k)) hint.set('hints', [...s, k]); }
function nextHint() {
  const hint = store.tool('_app'); if (!hint.get('guided', false) || tv.isOpen || layers.length || board.edit) return;
  const seen = hint.get('hints', []), x = HINTS.find(x => !seen.includes(x.k) && x.ok()); if (!x) return;
  hintSeen(x.k); toast(isTouch() ? x.touch : x.desk, 4200);
}
function swapTool(id) {
  window.dispatchEvent(new Event('toolest:pause'));
  const t = toolById[id], prev = active && active.id;
  const order = TOOLS.findIndex(x => x.id === id) >= TOOLS.findIndex(x => x.id === prev) ? 1 : -1;
  syncPin(id); askSensors(id);
  tv.swap(t, t.sys.color, el => mountTool(id, el), unmountTool, order);
}
// Share the open tool's result. One contract for every tool: a preview, then the image card, the same
// result as text (copy, .txt) or as a table (.csv). A tool can supply its own data (ctx.share = () => …);
// otherwise it is read from what the tool shows. What was shared or saved is kept, as text, on this device.
let sharing = false;
async function shareActive() {
  if (!active || active.pending || sharing) return;
  const t = toolById[active.id], own = active.ctx && typeof active.ctx.share === 'function' ? active.ctx.share() : null;
  const data = own ? { value: '', unit: '', sub: '', rows: [], image: null, ...own } : collect(active.ctx.el);
  if (!hasContent(data)) { fb.select(); openLinkShare(t); return; }
  sharing = true; fb.select();
  try {
    const opts = { tool: t, color: t.sys.color, data, light: document.documentElement.dataset.theme === 'light' };
    openShare(t, data, opts, await renderCard(opts));
  } catch (e) { console.error(e); toast('Kart oluşturulamadı'); }
  finally { sharing = false; }
}
const OUT_MAX = 30;
function openShare(t, data, opts, canvas) {
  const s = sheet({ title: 'Sonucu paylaş', detent: 'full', cls: 'share' });
  const when = new Date(), text = resultText(t, data, when), title = `${t.name} · ${APP_NAME}`, out = store.tool('_outputs');
  const remember = () => { const L = out.get('list', []); if (!L.some(x => x.text === text)) out.set('list', [{ id: t.id, at: when.toISOString(), text }, ...L].slice(0, OUT_MAX)); };
  const done = (r, msg) => { if (r === 'cancelled' || r === 'failed') return; stats.share(); remember(); if (r === 'downloaded') toast(msg); };
  const png = () => new Promise(r => canvas.toBlob(b => r(new File([b], `${fileBase(t, when)}.png`, { type: 'image/png' })), 'image/png'));
  canvas.classList.add('sh-card');
  const hist = h('div.sh-hist');
  const renderHist = () => {
    const L = out.get('list', []).filter(x => x.id === t.id && x.text !== text).slice(0, 3);
    hist.replaceChildren(...(L.length ? [h('div.sub-l', 'Bu araçtan önceki çıktılar'), ...L.map(x => h('div.sh-old', h('pre', x.text), btn('Kopyala', () => copy(x.text)))),
      btn('Çıktı geçmişini temizle', () => { out.set('list', out.get('list', []).filter(x => x.id !== t.id)); renderHist(); toast('Bu aracın çıktı geçmişi silindi'); })] : []));
  };
  s.body.append(
    h('div.sh-prev', canvas),
    h('div.group.sh-acts',
      btn('Görsel olarak paylaş', async () => done(await shareCard(opts, canvas), 'Görsel indirildi'), 'primary big'),
      h('div.row2', btn('Metni kopyala', async () => { if (await copy(text)) { stats.share(); remember(); renderHist(); } }), btn('Görseli indir', async () => done(await saveFile(await png()), 'Görsel indirildi'))),
      h('div.row2', btn('Metin (.txt)', async () => done(await shareFile(textFile(t, text, 'txt', 'text/plain'), title), 'Metin dosyası indirildi')),
        btn('Tablo (.csv)', async () => done(await shareFile(textFile(t, resultCsv(t, data, when), 'csv', 'text/csv'), title), 'Tablo indirildi')))),
    t.id !== '08.01' && (data.value || data.rows.length || data.sub) ? btn('Hızlı Nota ekle', e => {
      const notes = store.tool('08.01'), list = notes.get('notes',[]);
      const now = Date.now();
      let id = now;
      while (list.some(n => n.id === id)) id++;
      notes.set('notes', [{id,text,t:now}, ...list]);
      notes.set('cur',id);
      notes.set('tab','text');
      const button = e.currentTarget;
      button.disabled = true;
      button.textContent = flush() ? 'Hızlı Nota eklendi' : 'Not eklendi · Kayıt bekliyor';
      board.tickFaces();
    }) : document.createDocumentFragment(),
    ...(t.id!=='04.01' && /^-?\d+(?:[.,]\d+)?$/.test(String(data.value).trim()) ?
      [btn('Hesap makinesinde kullan',()=>backThen(()=>sendData('04.01','quantity',Number(String(data.value).replace(',','.')))))] : []),
    ...(t.id==='04.01' && active?.ctx?.formula ? [btn('Formüllerim',()=>active.ctx.formula())] : []),
    ...[['08.02','Metni analiz et'],['08.04','Metni düzenle']].filter(([id])=>id!==t.id)
      .map(([id,label])=>btn(label,()=>backThen(()=>sendText(id,text)),'ghost')),
    h('div.sub-l', 'Metin olarak'), h('pre.sh-text', text),
    linkRow(t),
    hist,
    h('p.note', `Paylaştığın ya da kaydettiğin çıktıların metni yalnızca bu cihazda tutulur (en son ${OUT_MAX}).`));
  renderHist();
}
// a tool's own address: opens straight into it (also from a home-screen shortcut or a message)
const toolUrl = t => SITE_URL+toolPath(t.id);
function linkRow(t) {
  return h('div.group.sh-link', h('div.sub-l', 'Araç bağlantısı'), h('pre.sh-url', toolUrl(t)),
    h('div.row2', btn('Bağlantıyı kopyala', async () => { toast(await copyText(toolUrl(t)) ? 'Bağlantı kopyalandı' : 'Kopyalanamadı'); }),
      btn('Bağlantıyı paylaş', async () => { if (navigator.share) { try { await navigator.share({ title: `${t.name} · ${APP_NAME}`, url: toolUrl(t) }); } catch {} } else toast(await copyText(toolUrl(t)) ? 'Paylaşım yok; bağlantı kopyalandı' : 'Kopyalanamadı'); })));
}
// a tool that has no result to show yet still has an address to share
function openLinkShare(t) {
  const s = sheet({ title: 'Paylaş', detent: 'half', cls: 'share' });
  s.body.append(h('p.note', `${t.name} şu an paylaşılacak bir sonuç göstermiyor. Aracın bağlantısını paylaşabilirsin: açan kişi doğrudan bu araca gelir.`), linkRow(t));
}
function syncPin(id = active && active.id) { tv.setPinned(store.pinned().includes(id)); }
function addPersonalCard(ctx,target) {
  const {id,store:S} = ctx;
  const s = sheet({title:'Kişisel kart',detent:'half'});
  const name = h('input.input',{placeholder:'Kart adı',maxLength:40,'aria-label':'Kart adı'});
  s.body.append(name);
  let read = () => ({});
  if (id==='01.04') {
    const zones = S.get('zones',['Europe/Istanbul','Europe/London','America/New_York','Asia/Tokyo']);
    const choices = [...new Set([...zones,...(Intl.supportedValuesOf?.('timeZone') || [])])];
    const zone = select('Saat dilimi',choices,zones[0] || 'Europe/Istanbul');
    s.body.append(zone.el);
    read = () => ({zones:[zone.value]});
  } else if (id==='01.02') {
    const duration = h('input.input',{type:'number',min:0.01,max:240,step:'any',value:S.get('last',300)/60});
    const silent = toggle('Sessiz',S.get('silent',false),()=>{});
    s.body.append(h('label.field','Dakika',duration),silent.el);
    read = () => ({last:Math.round(Number(duration.value)*60),silent:silent.input.checked});
  } else if (id==='13.04') {
    const copy = toggle('Mevcut maddeleri kopyala',false,()=>{});
    s.body.append(copy.el);
    read = () => copy.input.checked ? {} : {list:[],shopping:[],frequent:[]};
  } else s.body.append(h('p.note','Mevcut değerlerin bağımsız bir kopyası oluşturulur.'));
  s.body.append(btn('Kartı kaydet',()=> {
    const label = name.value.trim();
    if (!label) { name.focus(); return toast('Karta bir ad ver'); }
    const values = read();
    if (id==='01.02' && !(values.last>=1 && values.last<=14400)) return toast('1 saniye ile 240 dakika arasında süre seç');
    const instance = Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
    store.copyTool(instanceKey(id,ctx.instance),instanceKey(id,instance),{...values,cardName:label,cardTab:target?.tab});
    backThen(()=>pinTool(id,{...target,instance,label}));
  },'primary'));
  name.focus();
}
function togglePin() {
  const id = active && active.id; if (!id) return;
  if (active.pending) return toast('Araç açıldıktan sonra kartı düzenleyebilirsin');
  const target = active.ctx?.currentTab?.();
  const personal = ['01.02','01.04','01.10','04.03','13.04','13.05'].includes(id);
  if (target || personal) {
    const ctx = active.ctx;
    const s = sheet({title:'Kart ayarları',detent:'half'});
    const option = (tab,title) => {
      const find = () => spotsOf(id).find(p => p.data.tab === tab.tab && p.data.instance === tab.instance);
      const sp = find();
      const action = btn(sp ? title+' kartını kaldır' : title+' kartını ekle', () => backThen(() => {
        if (!sp) return pinTool(id,tab);
        const pos = find();
        if (!pos) return;
        board.setSlot(pos.page,pos.slot,null);
        removedToast(pos.page,pos.slot,pos.data);
      }),sp ? 'ghost' : 'primary');
      if (!sp) return action;
      const sizes = segmented([['s','Tek'],['w','Yatay'],['t','Dikey']],sp.data.size || 's',v=>{
        const pos = find();
        if (pos) board.setSize(pos.page,pos.slot,v==='s'?null:v);
      });
      return h('div.group',
        btn(title+' kartını göster · '+(sp.page+1)+'. sayfa',()=>backThen(()=>backThen(()=>{
          const pos=find(); if(pos)board.goPage(pos.page);
        })),'primary'),
        h('details.card.fold',h('summary','Kartı düzenle'),h('div.group-l','Kart boyutu'),sizes.el,action));
    };
    if (target) s.body.append(option(target,target.label),h('p.note','Bu kart doğrudan '+target.label+' sekmesini açar.'));
    if (personal) {
      s.body.append(btn(target?'Mevcut değerlerle kaydet':'Kişisel kart oluştur',()=>backThen(()=>addPersonalCard(ctx,target)),target?'ghost':'primary'));
      const saved = store.personal(id).filter(x=>!spotsOf(id).some(p=>p.data.instance===x.instance));
      if (saved.length) s.body.append(h('details.card.fold',h('summary','Kayıtlı kartlar · '+saved.length),
        ...saved.map(x=>option(x,x.label))));
      const own = spotsOf(id).find(p=>ctx.instance && p.data.instance===ctx.instance);
      if (own) s.body.append(option(own.data,own.data.label));
    }
    if (target) {
      s.body.append(h('details.card.fold',h('summary','Genel kart ve boyut'),option({},toolById[id].name)));
      return;
    }
    s.body.append(
      option({},toolById[id].name), h('p.note','Genel kart son kullanılan sekmeyi açar.'));
    return;
  }
  if (store.pinned().includes(id) && FACES[id]) return cubeSheet(id);   // a live cube: its size can be set from here
  if (store.pinned().includes(id)) unpinTool(id); else pinTool(id);
  syncPin(id);
}
// A live cube's settings from inside its tool: how big it stands on the board, or off the board.
function cubeSheet(id) {
  const t = toolById[id], first = spotsOf(id)[0]; if (!first) return;
  const s = sheet({ title: 'Kart ayarları', detent: 'half' });
  const size = segmented([['s', 'Tek'], ['w', 'Yatay (2×1)'], ['t', 'Dikey (1×2)']], (first.data.size && SIZES[first.data.size]) ? first.data.size : 's', v => {
    const n = spotsOf(id).length;
    for (let k = 0; k < n; k++) { const sp = spotsOf(id)[k]; if (sp) board.setSize(sp.page, sp.slot, v === 's' ? null : v); } hintSeen('big');
  });
  s.body.append(
    h('p.note', `${t.name} ana ekranda, sayfa ${first.page + 1}.`),
    h('div.group', h('div.group-l', 'Kart boyutu'), size.el, h('p.note', 'Yatay ya da dikey kart iki yer kaplar ve canlı bilgiyi daha büyük gösterir. Sayfada yer yoksa son kart başka sayfaya geçer.')),
    h('div.group', btn('Ana ekrandan kaldır', () => backThen(() => { unpinTool(id); syncPin(id); }), 'danger')),
    h('p.note', 'Kaldırmak aracın kayıtlı verilerini silmez.'));
}

// ——— adding and removing cubes: every change says where, and can be undone ———
let libMarks = () => {};   // the open library refreshes its ✓ marks
const cubesChanged = () => { libMarks(); if (tv.isOpen) syncPin(); };
const spotsOf = id => (store.layout || []).flatMap((pg, pi) => pg.map((s, si) => s && s.id === id ? { page: pi, slot: si, data: { ...s } } : null)).filter(Boolean);
function restoreSpots(spots) {
  for (const { page, slot, data } of spots) {
    const L = store.layout;
    if (L[page] && !L[page][slot]) board.setSlot(page, slot, data);
    else {
      const r = board.pin(data.id,shortcut(data)); if (data.color && store.layout[r.page][r.slot]) { store.layout[r.page][r.slot].color = data.color; store.saveLayout(); board.recolor(r.page, r.slot); }
      if (data.size && SIZES[data.size]) board.setSize(r.page, r.slot, data.size);   // a big cube comes back big
    }
  }
  fb.thock(); cubesChanged();
}
function pinTool(id, target = {}) {
  const r = board.pin(id,target); fb.thock();
  toast(`${target.label || toolById[id].name} eklendi · Sayfa ${r.page + 1}`, 4500, { label: 'Geri al', run: () => {
    const d = store.layout[r.page] && store.layout[r.page][r.slot];
    if (d && d.id === id && d.tab === target.tab && d.instance === target.instance) { board.setSlot(r.page, r.slot, null); fb.drop(); if (!board.edit) setTimeout(() => board.trimPages(), 450); }
    cubesChanged();
  } });
  cubesChanged();
  return r;
}
function unpinTool(id) {
  const spots = spotsOf(id).filter(p=>!p.data.tab && !p.data.instance); board.unpin(id); fb.drop();
  toast(`${toolById[id].name} kaldırıldı\nAracın verileri silinmedi`, 4500, { label: 'Geri al', run: () => restoreSpots(spots) });
  cubesChanged();
}
function removedToast(page, slot, data) {
  if (!data) return;
  toast(`${toolById[data.id].name} kaldırıldı\nAracın verileri silinmedi`, 4500, { label: 'Geri al', run: () => restoreSpots([{ page, slot, data: { ...data } }]) });
  cubesChanged();
}

const instanceKey = (id,instance) => instance ? id+'@'+instance : id;
// Keep fast loads free of placeholder flashes. Never attach a late tool to a closing page.
async function prepareTool(id, body, current, retry) {
  const valid=()=>current() && tv.isOpen && body.isConnected;
  const status=h('p.note.keep',{role:'status'},'Açılıyor…');
  const timer=setTimeout(()=>{ if(valid()) body.append(status); },180);
  await loadTool(id);
  clearTimeout(timer);
  status.remove();
  if(!valid()) return false;
  if(IMPL[id]) return true;
  const panel=h('section.card',h('p.note.keep',{role:'alert'},'Bu bölüm yüklenemedi.'),
    btn('Tekrar dene',()=>{panel.remove();retry();},'primary'));
  body.append(panel);
  return false;
}
function mountTool(id, body, instance) {
  if (!IMPL[id]) {   // its code has not loaded yet (opened right after start-up): mount it as soon as it has
    const wait = { id, cleanups: [], ctx: null, pending: true }; active = wait;
    const mount=()=>mountTool(id,body,instance);
    prepareTool(id,body,()=>active===wait,mount).then(ok=>{ if(ok && active===wait && tv.isOpen) mount(); });
    return;
  }
  const t = toolById[id], impl = IMPL[id];
  store.visit(id);
  const cleanups = [];
  if (id.startsWith('04.')) {
    // Resolve the next visible field at focus time. Tabs and dynamic forms
    // may hide or replace fields without remounting the tool.
    const advance = e => {
      const input = e.target;
      if (!input.matches('input[inputmode="decimal"],input[inputmode="numeric"]')) return;
      const fields = [...body.querySelectorAll('input[inputmode="decimal"],input[inputmode="numeric"]')]
        .filter(f => f.offsetWidth && !f.disabled && !f.readOnly);
      const index = fields.indexOf(input);
      if (index < 0) return;
      const next = fields[index+1];
      if (e.type === 'focusin') {
        input.enterKeyHint = next ? 'next' : 'done';
        return;
      }
      if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented) return;
      e.preventDefault();
      if (next) { next.focus(); next.select(); }
      else input.blur();
    };
    for (const type of ['focusin','keydown']) {
      body.addEventListener(type,advance);
      cleanups.push(() => body.removeEventListener(type,advance));
    }
  }
  body.dataset.view = id;
  const ctx = {
    id, tool: t, el: body, color: t.sys.color, fb,
    transferOptions: transfer?.id === id ? transfer.options : {},
    incoming: transfer?.id === id ? transfer.value : undefined,
    sendText, sendData, afterSheet:backThen, leaveTool:()=>backThen(back), listStore:()=>store.tool('13.04'),
    planEvent: (name,date)=>sendData('01.10','datetime',{name,at:date.getTime()}),
    sendImage: (id,file,tab)=>backThen(()=>sendData(id,'image',file,{tab})),
    animateEntry: claimEntrance('tool:'+id),
    instance, store: store.tool(instanceKey(id,instance)),
    ...runners(cleanups),
    globalLoc: () => store.tool('_global').get('loc', null),
    setGlobalLoc: v => store.tool('_global').set('loc', v),
    pickPlace: cur => import('./worldpick.js').then(m => m.pickPlace(sheet, cur)),
    showPlace: (p, opts = {}) => import('./worldpick.js').then(m => m.pickPlace(sheet, p, { view: true, title: 'Kürede', ...opts })),
    favorites: () => store.pinned(),
    daily: () => ({
      notes:store.tool('08.01').get('notes',[]).filter(n=>n.text?.trim() || n.ink?.length).sort((a,b)=>b.t-a.t),
      habits:store.tool('13.02').get('habits',[]),
      tasks:store.tool('13.04').get('list',[]).filter(t=>!t.d).length,
      event:store.tool('01.10').get('events',[]).filter(x=>x.at>Date.now()).sort((a,b)=>a.at-b.at)[0]
    }),
    sheet: opts => sheet(opts),
    // Supplementary lists stay expanded on roomy screens. Once the user
    // opens or closes one, the layout must respect that choice.
    extra: (title,...children) => {
      const section = h('details.card.fold.extra', {open:true},
        h('summary',title),...children);
      section.firstChild.addEventListener('click', () => section.classList.remove('extra'));
      return section;
    },
  };
  const dock = body.nextElementSibling && body.nextElementSibling.classList.contains('tool-dock') ? body.nextElementSibling : null;
  let docked = false;
  ctx.dock = (...els) => { if (!dock) return; docked = true; dock.append(...els); };
  ctx.hub = (tabs, opt) => { docked = true; return hub(ctx, body, dock, cleanups, tabs, opt); };
  transfer = null;
  active = { id, cleanups, ctx };
  stats.open(id);
  try { impl.mount(ctx); }
  catch (e) { console.error(e); body.append(h('section.card', h('h3', 'Bu araç başlatılamadı'), h('p.note', String(e.message || e)))); }
  [...body.children].forEach((c, i) => c.style.setProperty('--i', i));
  if (CV_FIT.has(id) && !ctx.fit) canvasFit(body, ctx);
  // fit: the tool is laid out to fill exactly one screen (no scrolling); its .grow card takes the free height
  body.parentElement && body.parentElement.classList.toggle('fit', !!ctx.fit);
  // every other tool: on a screen taller than its content, the main card (the tool's own pick, or the first card)
  // takes the free height and centres what it holds, so nothing hangs at the top of a tall phone over an empty half
  if (!ctx.fit) { const hero = ctx.hero || [...body.children].find(c => c.classList.contains('card') && !c.hidden); if (hero && hero.parentNode === body) hero.classList.add('hero'); }
  if (dock && !docked && !impl.noDock) autoDock(body, dock, cleanups);
  active.help = impl.keepNotes ? null : takeHelp(body, cleanups);
  tv.setInfo(true);   // every tool has a how-to (js/howto.js)
  if (ctx.currentTab) {
    queueMicrotask(syncToolPath);
    ctx.listen(body,'click',()=>queueMicrotask(syncToolPath));
    ctx.listen(body,'pointerup',()=>queueMicrotask(syncToolPath));
    ctx.listen(body,'keydown',()=>queueMicrotask(syncToolPath));
  }
  if (ctx.incoming !== undefined && id!=='01.10' && id!=='03.02') toast('Geçici kopya açıldı · Çıkmadan önce sonucu kaydet',3500);
  if (!ctx.session) revealTool(body,id,ctx.animateEntry);
  // Collapse the header only when the page needs the space. Never disable
  // scrolling: enlarged text, keyboards and long lists must stay reachable.
  const page = body.parentElement;
  if (page) {
    // Keep navigation at the same height across short and long panes.
    const tabbed = !!body.querySelector(':scope > .hub-bar, :scope > .seg:first-child, :scope > .card:first-child > .seg:first-child');
    let w = 0, height = 0;
    const adapt = () => {
      if (!page.isConnected || !page.clientHeight || page.classList.contains('kb')) return;
      if (page.clientWidth !== w || page.clientHeight !== height) {
        w = page.clientWidth; height = page.clientHeight;
        page.classList.remove('compact');
      }
      if (tabbed || id.startsWith('14.') || page.scrollHeight > page.clientHeight + 2 || id === '02.03' || id === '01.12') page.classList.add('compact');
      // Measure against the full toolbar, even when it is already collapsed.
      const title = page.querySelector('h1');
      const longTitle = page.classList.contains('compact') && title && title.textContent.length > Math.max(16, (w-215)/8);
      page.classList.toggle('long-title', !!longTitle);
      if (page.classList.contains('compact')) {
        for (const section of [...body.querySelectorAll(':scope > details.extra[open]')].reverse()) {
          if (page.scrollHeight <= page.clientHeight + 2) break;
          if (!section.contains(document.activeElement)) section.open = false;
        }
      }
    };
    const observer = new ResizeObserver(adapt);
    observer.observe(page); observer.observe(body);
    if (dock) observer.observe(dock);
    // Fit cards can overflow internally while the outer box stays the
    // same size. Recheck after a hub swaps tabs or fills async results.
    const content = new MutationObserver(adapt);
    content.observe(body,{childList:true});
    const tabs = body.querySelectorAll('.hub-bar,.dc-extra,.sky-card');
    tabs.forEach(el => observer.observe(el));
    cleanups.push(() => { observer.disconnect(); content.disconnect(); });
    adapt();
  }
}
// Timers and listeners that end with the tool (or with a hub's tab): each registers its own undo in cleanups.
function runners(cleanups) {
  return {
    cleanup: fn => cleanups.push(fn),
    // A frame loop. At most 60 frames a second (a 120 Hz screen would draw every picture twice); { fps: 0 } runs at
    // the screen's own rate. fn(dt, now) returning false means "nothing to draw now": the loop then looks again
    // every 100 ms instead of waking every frame.
    loop(fn, opt = {}) {
      const T = opt.fps === 0 ? 0 : 1000 / (opt.fps || 60);
      let on = true, last = performance.now(), prev = last, acc = T;
      const f = now => { if (!on) return;
        if (T) { acc += now - prev; prev = now; if (acc < T - 1.5) { requestAnimationFrame(f); return; } acc = Math.max(0, Math.min(T, acc - T)); }
        const dt = Math.min(.1, (now - last) / 1000); last = now;
        const r = document.hidden ? true : fn(dt, now);
        if (r === false) setTimeout(() => { if (on) { prev = performance.now(); acc = T; requestAnimationFrame(f); } }, 100); else requestAnimationFrame(f); };
      requestAnimationFrame(f); cleanups.push(() => { on = false; });
    },
    every(fn, ms) { const i = setInterval(fn, ms); cleanups.push(() => clearInterval(i)); return i; },
    later(fn, ms) { const i = setTimeout(fn, ms); cleanups.push(() => clearTimeout(i)); return i; },
    listen(target, ev, fn, opt) { target.addEventListener(ev, fn, opt); cleanups.push(() => target.removeEventListener(ev, fn, opt)); },
  };
}
// A merged tool: tabs, each running another tool's own code with that tool's own saved data, in this tool's body
// (so the layout, the dock and the help sheet work for it as for a tool of its own).
// tabs: [[key, label, implId, storeId = implId]]. A retired tool's id stays its implId and its store.
function hub(ctx, body, dock, cleanups, tabs, opt = {}) {
  // File selections belong to this tool visit, never to persistent storage.
  ctx.session = {};
  const S = ctx.store, key = opt.key || 'hub', keys = tabs.map(t => t[0]);
  let cur = startTab(S, key, opt.def || keys[0], keys), sub = null, token = 0;
  ctx.currentTab = () => ({tab:cur,label:tabs.find(t=>t[0]===cur)[1]});
  ctx.showTab = show;
  const bar = h('div.hub-bar' + (tabs.length > 4 ? '.many' : ''));
  const seg = tabs.length <= 4 ? segmented(tabs.map(t => [t[0], t[1]]), cur, v => show(v)) : null;
  const chips = seg ? null : h('div.hub-chips', tabs.map(([k, label]) => h('button.hub-chip', { type: 'button', 'data-k': k, onclick: () => show(k) }, tr(label))));
  const mark = () => { if (seg) seg.set(cur); else chips.querySelectorAll('.hub-chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cur)); };
  bar.append(seg ? seg.el : chips); if (opt.extra) bar.append(opt.extra);
  body.append(bar); mark();
  function dispose() { if (!sub) return; for (const fn of sub.cl.reverse()) { try { fn(); } catch (e) { console.error(e); } } sub = null; }
  async function show(k, force) {
    if (k === cur && sub && !force) return;
    if (!force && ctx.session.uncommitted && !await ask('Henüz eklenmemiş tarama var. Sayfayı eklemeden devam edilsin mi?')) {
      mark(); return;
    }
    cur = k; S.set(key, k); mark(); syncToolPath(); dispose();
    while (bar.nextSibling) bar.nextSibling.remove();
    for (const c of body.children) c.classList.remove('hero');
    if (dock) dock.replaceChildren();
    const t = tabs.find(x => x[0] === k), my = ++token;
    if (!await prepareTool(t[2],body,()=>my===token && active?.ctx===ctx,()=>show(k,true))) return;
    const cl = [], impl = IMPL[t[2]], sid = t[3] || t[2];
    const s = Object.assign(Object.create(ctx), runners(cl), { id: sid, store: sid===ctx.id ? ctx.store : store.tool(sid), fit: false, hero: null, sub: true,
      dock: (...els) => { if (dock) dock.append(...els); }, hub: undefined }, opt.share || {});
    sub = { cl, ctx: s };
    try { impl.mount(s); } catch (e) { console.error(e); body.append(h('section.card', h('h3', 'Bu bölüm başlatılamadı'), h('p.note', String(e.message || e)))); }
    if (CV_FIT.has(t[2]) && !s.fit) canvasFit(body, s);
    body.parentElement && body.parentElement.classList.toggle('fit', !!s.fit);
    body.dataset.view = t[2];
    if (!s.fit) { const hero = s.hero || [...body.children].find(c => c !== bar && c.classList.contains('card') && !c.hidden); if (hero && hero.parentNode === body) hero.classList.add('hero'); }
    if (dock && !impl.noDock && !dock.children.length) autoDock(body, dock, cl);
    if (active && active.ctx === ctx) { active.help = impl.keepNotes ? null : takeHelp(body, cl); }
    if (body.parentElement) body.parentElement.scrollTop = 0;
    opt.onShow && opt.onShow(k, s);
    revealTool(body,t[2].replace(/^x/,''),claimEntrance('tab:'+ctx.id+':'+k),ctx.id);
  }
  show(cur);
  cleanups.push(dispose);
  return { show, get value() { return cur; }, bar };
}
// Canvas tools that need no scrolling: the first canvas takes whatever height the screen has left.
const CV_FIT = new Set(['07.09', '10.01', '10.02', '10.03', '10.07', '10.08', '10.09', '10.11', '10.12', '13.12']);
function canvasFit(body, ctx) {
  const wrap = body.querySelector('.cv-wrap'), card = wrap && wrap.closest('.card'); if (!card || card.parentNode !== body) return;
  ctx.fit = true; card.classList.add('grow', 'fcg'); wrap.classList.add('cv-flex');
  for (let e = wrap.parentElement; e && e !== card; e = e.parentElement) e.classList.add('fcg');
}
// How-to text moves off the page into the ⓘ sheet, so the tool itself fits on one screen. Only long,
// plain notes that are there when the tool opens move; warnings, permission cards and the dock stay.
// A note whose text changes afterwards was a live status line after all: it goes straight back.
function takeHelp(body, cleanups) {
  const inBody = (n, sel) => { const a = n.closest(sel); return !!a && body.contains(a); };
  const notes = [...body.querySelectorAll('p.note')].filter(n => !inBody(n, '.gate, .tool-dock, [aria-live], .keep')
    && !n.classList.contains('warn') && !n.querySelector('a, button, input') && n.textContent.trim().length >= 60);
  if (!notes.length) return null;
  const box = h('div.help-box'), moved = [];
  for (const n of notes) {
    const rec = { n, parent: n.parentNode, next: n.nextSibling, card: null };
    box.append(n); moved.push(rec);
    const card = rec.parent.closest && rec.parent.closest('.card');
    // a card that held nothing but this text goes too (and comes back with it)
    if (card && card.parentNode && ![...card.children].some(c => !c.matches('h3, .label, .group-l, .spacer'))) { rec.card = { el: card, parent: card.parentNode, next: card.nextSibling }; card.remove(); }
  }
  const restore = rec => {
    if (rec.card && !rec.card.el.isConnected) rec.card.parent.insertBefore(rec.card.el, rec.card.next && rec.card.next.parentNode === rec.card.parent ? rec.card.next : null);
    rec.parent.insertBefore(rec.n, rec.next && rec.next.parentNode === rec.parent ? rec.next : null);
    moved.splice(moved.indexOf(rec), 1); if (!moved.length && active) active.help = null;
  };
  const mo = new MutationObserver(recs => { for (const r of recs) { const n = (r.target.nodeType === 1 ? r.target : r.target.parentNode).closest('p.note'); const rec = moved.find(x => x.n === n); if (rec) restore(rec); } });
  mo.observe(box, { childList: true, characterData: true, subtree: true });
  cleanups.push(() => mo.disconnect());
  return box;
}
// The how-to of one tool (js/howto.js): its steps and tips. On a cube's “?” it comes with “Aracı aç”; in the tool's ⓘ
// it heads the tool's own notes. One text for both, so a change to the tool is written once.
// js/howto.js is loaded on the first “?” or ⓘ, not at startup.
const howto = () => import('./howto.js').catch(() => ({ HOWTO: {}, MEASURED: new Set() }));   // offline miss: the blurb stands in
async function howtoBlock(id) {
  const { HOWTO, MEASURED } = await howto();
  const H = HOWTO[id]; if (!H) return null;
  const t = toolById[id], box = h('div.howto');
  if (t && t.blurb) box.append(h('p.howto-lead', t.blurb));
  for (const [title, steps, tips] of H.parts || [[null, H.steps, H.tips]]) {
    if (title) box.append(h('h4.howto-h', title));
    if (steps && steps.length) box.append(steps.length > 1 ? h('ol.howto-steps', ...steps.map(s => h('li', s))) : h('p.howto-one', steps[0]));
    if (tips && tips.length) box.append(h('ul.howto-tips', ...tips.map(s => h('li', s))));
  }
  if (MEASURED.has(id)) box.append(h('p.howto-mi', 'Ölçüm bilgisi: ölçüm ekranının altındaki satır verinin kaynağını, birimini ve belirsizliğini gösterir; yeşil nokta veri geldiğini, sarı nokta bir sorun olduğunu söyler. Dokununca sensör desteği, kalibrasyon durumu ve son güncelleme zamanıyla birlikte ayrıntılar açılır.'));
  return box;
}
async function showHowto(id) {
  const t = toolById[id]; if (!t) return;
  const s = sheet({ title: t.name, detent: 'half' });
  const b = await howtoBlock(id); if (b) s.body.append(b); else s.body.append(h('p', t.blurb || ''));
  const nd = t.needs || [];
  if (nd.length) s.body.append(h('p.note', `Gerekenler: ${nd.map(n => CAPS[n.cap].name + (n.need ? '' : ' (isteğe bağlı)')).join(', ')}.`));
  s.body.append(btn('Aracı aç', () => backThen(() => openTool(id)), 'primary'));
}
async function showHelp() {
  const a = active; if (!a) return;
  const s = sheet({ title: 'Nasıl kullanılır', detent: 'half' });
  const hb = await howtoBlock(a.id); if (hb) s.body.append(hb);
  if (a.help) { if (hb) s.body.append(h('h4.howto-h', 'Notlar')); s.body.append(a.help); }
  const nd = toolById[a.id].needs || [];
  if (nd.length) s.body.append(h('p.note', `Gerekenler: ${nd.map(n => CAPS[n.cap].name + (n.need ? '' : ' (isteğe bağlı)')).join(', ')}. İzin durumu: Ayarlar › Veriler › İzinler ve cihaz desteği.`));
  const id = a.id;
  s.body.append(btn('Bu araçla ilgili sorun bildir', () => backThen(() => openReport(id)), 'ghost'));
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
  if (!active.pending) stats.close();
  active = null;
}

// ——— sheets ———
// Keep the recovery action available after leaving the affected tool.
const saveAlert = h('button.save-alert', { type:'button', hidden:true, 'aria-live':'assertive', onclick:() => {
  const panel = sheet({title:'Kaydedilemedi', cls:'recovery', detent:'tall', onClose:() => { saveAlert.hidden = !saveFailed; }});
  const msg = h('p', {role:'status'}, store.unreadable
    ? 'Önceki kayıt okunamadı. Üzerine yazmamak için kaydı durdurduk.'
    : 'Cihazda yer açıp tekrar dene.');
  panel.body.append(msg,
    h('p.note','Bu oturumdaki değişiklikler sayfa kapandığında kaybolabilir. Yedek dosyası notlar ve çizimler dahil kişisel veriler içerebilir.'),
    btn('Tekrar dene', () => {
      if (flush()) panel.close();
      else msg.textContent = 'Kayıt hâlâ yapılamıyor. Kapatmadan önce bir yedek indir.';
    }, 'primary'),
    btn('Kurtarılacak verileri seç', () => openRecovery(store.exportState(true,VERSION))),
    h('p.note','Geri yüklemek için Ayarlar › Veriler › Yerel yedek bölümünü kullan.'));
  saveAlert.hidden = true;
}}, 'Kaydedilemedi ▾');
let saveFailed = false;
document.body.append(saveAlert);
onSave(failed => {
  if (saveFailed && !failed) toast('Değişiklikler kaydedildi');
  saveFailed = failed;
  saveAlert.hidden = !failed;
});

function sheet(opts) {
  const parent=top()?.settings;
  const settingsDepth=parent ? 2 : top()?.settingsDepth ? top().settingsDepth+1 : 0;
  const s = openSheet(opts);
  let leaving=false;
  function leave(depth){
    if(leaving || top()?.dialog!==s)return;
    leaving=true;
    history.go(-depth);
  }
  if(settingsDepth){
    if(parent)parent.el.hidden=true;
    const prev=h('button.round-btn.settings-back',{type:'button','aria-label':english?'Back':'Geri',onclick:()=>s.close()},icon('back'));
    s.head.prepend(prev);
    s.onCloseButton=()=>leave(settingsDepth);
  }
  s.onRequestClose = () => leave(1);
  pushLayer('sheet', () => s.dismiss());
  top().dialog=s;
  top().settingsDepth=settingsDepth;
  return s;
}

// Centres a category chip in its strip. scrollIntoView would also scroll every ancestor vertically,
// and on a phone with the keyboard up that pushed the whole page (and the menus) up.
function centerChip(strip, b) { strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' }); }

// iOS, and Android browsers whose keyboard does not resize the page, pan the whole page to bring a focused
// field into view and do not always pan it back: the menus then stay shifted up until you scroll. The app
// never scrolls as a page, so whenever no keyboard is up, the page and its fixed layers are put back.
(() => {
  const vv = window.visualViewport, kbUp = () => !!vv && innerHeight - vv.height > 80;
  const settle = () => {
    if (kbUp()) return;
    if (scrollX || scrollY || document.scrollingElement.scrollTop) window.scrollTo(0, 0);
    for (const el of document.querySelectorAll('#home, #tool, .alib, .sheet-root')) if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; }
  };
  if (vv) vv.addEventListener('resize', () => setTimeout(settle, 80));
  addEventListener('scroll', () => requestAnimationFrame(settle), { passive: true });
  document.addEventListener('focusout', () => setTimeout(settle, 150));
})();

// ——— the field being typed in stays in sight ———
// The tool's page is its own scroll view inside a turning cube, and browsers do not always scroll such a view to
// the focused field when the keyboard comes up (iOS never resizes the layout at all). So, while a field in a tool
// has the keyboard: the title steps into the top bar, the dock stops riding on the keyboard, the page gets room
// under it for the keyboard's height (iOS), and the field is scrolled into the part that is still visible.
(() => {
  const vv = window.visualViewport; let H0 = innerHeight, raf = 0;
  const editable = el => !!el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(button|checkbox|radio|range|color|file|submit|reset|image|hidden)$/.test(el.type)));
  const off = s => { s.classList.remove('kb'); s.style.removeProperty('--kb'); };
  const fix = () => {
    raf = 0;
    const el = document.activeElement, sc = editable(el) ? el.closest('#tool .tv-scroll') : null;
    for (const s of document.querySelectorAll('.tv-scroll.kb')) if (s !== sc) off(s);
    if (!sc) return;
    const over = vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0;   // a keyboard over the layout (iOS)
    if (!(over > 80 || innerHeight < H0 - 80)) return off(sc);
    sc.classList.add('kb'); sc.style.setProperty('--kb', (over > 80 ? over : 0) + 'px');
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect(), bar = document.querySelector('#tool .tv-bar');
    const top = Math.max(s.top, vv ? vv.offsetTop : 0, bar ? bar.getBoundingClientRect().bottom : 0) + 8;
    const bottom = Math.min(s.bottom, vv ? vv.offsetTop + vv.height : innerHeight) - 12;
    const tall = r.height > bottom - top;   // a big text box: its top part
    const d = tall || r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
    if (Math.abs(d) > 1) sc.scrollTop += d;
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(fix); };
  addEventListener('resize', () => { if (!editable(document.activeElement)) H0 = innerHeight; later(); });
  if (vv) vv.addEventListener('resize', later);
  document.addEventListener('focusin', e => { if (editable(e.target)) { later(); setTimeout(later, 120); setTimeout(later, 400); } });
  document.addEventListener('focusout', () => setTimeout(later, 150));
})();

// ——— library search: the whole catalogue unless a category is chosen, and the screen says which ———
// A category with no match falls back to all tools; a typo still finds the tool ("pusla" → Pusula).
function winner(q, cat, keep = () => true) {
  const all = search(q, available).filter(keep);
  const local = all.filter(t => t.sysIndex === cat);
  return clearWinner(local.length ? local : all);
}
const actionLabels = {
  '07.13':{bat:'Pil ve şarj',mem:'Bellek',store:'Depolama',perf:'Performans'},
  '09.05':{phase:'Ay evresi',cal:'Ay takvimi',rise:'Doğuş ve batış'},
  '09.04':{rise:'Gün doğumu ve batımı',twi:'Alacakaranlık'},
  '03.02': {level:'Ses seviyesini ölç',spec:'Spektrumu gör',wave:'Dalga biçimi',gram:'Spektrogram'},
  '04.13':{mass:'Profil ağırlığı hesapla',scale:'Çizim ölçeği',elec:'Elektrik hesapları'},
  '06.03':{teams:'Takım oluştur',lots:'Kura çek',order:'Sırala'},
  '05.06':{torch:'Fener',screen:'Ekran ışığı',red:'Kırmızı ışık'},
  '13.14': {scan:'Belge tara',join:'PDF’leri birleştir',img:'Görselleri PDF yap',pages:'PDF sayfalarını düzenle'},
  '04.03': {fuel:'Yakıt ve yol masrafı',kdv:'KDV hesapla',disc:'İndirim hesapla',profit:'Kâr hesapla',pct:'Yüzde hesapla',chg:'Değişim hesapla'},
  '05.04': {read:'QR kodu okut',make:'QR kodu oluştur'},
  '13.07': {convert:'CSV ↔ JSON'}, '05.08': {exif:'EXIF temizle',ratio:'En-boy oranı'},
  '13.04': {shop:'Alışveriş listesi'}, '08.01': {draw:'Kroki çiz'}, '06.09': {pw:'Parola oluştur'},
};
function resultNodes(q, cat, keep, tile, { clearCat, clearQ, filtered = false }) {
  const all = search(q, available).filter(keep), inCat = cat < 0 ? all : all.filter(t => t.sysIndex === cat);
  const cname = cat >= 0 ? SYSTEMS[cat].name : '';
  let list = inCat, msg = '', more = null;
  if (cat >= 0 && !inCat.length && all.length) { list = all; msg = `${cname} içinde yok · tüm araçlarda ${all.length} sonuç`; }
  else if (list.length) {
    msg = (all[0]?.fuzzy ? `Tam eşleşme yok · ${list.length} benzer sonuç` : `${list.length} sonuç`) + (cat >= 0 ? ` · yalnız ${cname}` : '');
    if (cat >= 0 && all.length > inCat.length) more = h('button.lib-more', { type: 'button', onclick: clearCat }, english?`Search all tools (${all.length})`:`Tüm araçlarda ara (${all.length})`);
  }
  if(english)msg=list.length+(all[0]?.fuzzy?' similar':'')+(list.length===1?' result':' results')+(cat<0?'':inCat.length?' · '+cname:' · all tools');
  if (!list.length) return [h('div.lib-empty', h('b', english?'No results for “'+q+'”':`“${q}” için sonuç yok`),
    h('p.note', english?'Try a tool name or task, such as compass or merge PDF.':'Aracın adını, ne işe yaradığını ya da İngilizcesini yaz: “pusula”, “mutfak”, “compass”.'),
    h('div.lib-empty-act', cat >= 0 || filtered ? btn('Filtreyi temizle', clearCat) : null, btn('Aramayı temizle', clearQ, cat >= 0 || filtered ? 'ghost' : 'primary')))];
  return [h('div.lib-res', { role: 'status' }, h('span', msg), more), h('div.tiles.results', list.map(t => {
    const el = tile(t), action = tr(actionLabels[t.id]?.[tabFor(t.id,q)]);
    const title = el.querySelector('.tile-name');
    title.replaceChildren(h('b', action || t.name),h('small',action ? t.name : english?t.sys.en:t.blurb));
    el.querySelector('.tile-cube').setAttribute('aria-label', action ? action+' · '+t.name : t.name);
    return el;
  }))];
}
// The tools opened last, on this device only. `ids` freezes the order (coming back from a tool).
function recentNodes(tile, keep, rerender, ids = null) {
  ids = (ids || store.recents).filter(id => available.has(id) && keep(toolById[id])).slice(0, 8);
  if (!ids.length) return null;
  const clear = () => { const old = store.recents.slice(); store.setRecents([]); fb.tick(); rerender(); toast('Son açılanlar temizlendi', 4500, { label: 'Geri al', run: () => { store.setRecents(old); rerender(); } }); };
  return h('section.lib-block.lib-recent', { style: { '--rows': Math.ceil(ids.length / 4) } },
    h('div.lib-sec', h('span', { html: glyphMarkup('time') }), h('b', tr('Son açılanlar')), h('button.lib-sec-act', { type: 'button', onclick: clear, 'aria-label': tr('Son açılanları temizle') }, tr('Temizle'))),
    h('div.tiles', ids.map(id => tile(toolById[id]))));
}

// Library: every tool as a small cube, by category. Filter to the cubes not on your screen and
// add one with a single tap on its corner. pick(id) mode is used to fill a cube.
function openLibrary({ pick = null, title = 'Kitaplık', filter = 'all' } = {}) {
  if (top() && top().kind === 'sheet') return;
  const s = sheet({ title, detent: 'full', cls: 'lib' });
  let cat = -1, job = 0, slid = false;
  const input = h('input.lib-input', { type: 'search', placeholder: english?'Search '+available.size+' tools':`${available.size} araç içinde ara`, autocomplete: 'off', spellcheck: false, enterkeyhint: 'search' });
  const box = h('label.lib-search', icon('search'), input, clearButton(input));
  const info = h('p.lib-info');
  const seg = pick ? null : segmented([['all', 'Tümü'], ['off', 'Eklenmemiş'], ['on', 'Ana ekranda']], filter, v => { filter = v; fb.tick(); render(); });
  const chips = h('div.lib-cats', [h('button.cat', { 'data-k': -1 }, tr('Tümü')), ...SYSTEMS.map((c, i) => h('button.cat', { 'data-k': i, style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), c.name))]);
  const list = h('div.lib-list.st-' + store.settings.style);
  s.body.append(box, ...(seg ? [seg.el] : []), info, chips, list);
  chips.addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; cat = +b.dataset.k; fb.tick(); render(); centerChip(chips, b); });
  const isOn = id => spotsOf(id).some(p=>!p.data.tab && !p.data.instance);
  const keep = t => filter === 'all' || (filter === 'on') === isOn(t.id);
  const tile = t => {
    const on = isOn(t.id), c = t.sys.color;
    return h('div.tile' + (luminance(c) > .3 ? '.ink-dark' : '') + (on && !pick ? '.on' : ''), { style: { '--c': c }, 'data-id': t.id },
      tileCube(t),
      h('span.tile-name', t.name),
      pick ? null : h('button.tile-add', { type: 'button', 'aria-label': on ? 'Ana ekrandan kaldır' : 'Ana ekrana ekle' }, icon('plus'), icon('check')));
  };
  function summary() {
    const pinned = new Set([...available].filter(isOn)), all = [...available], off = all.filter(id => !pinned.has(id)).length;
    info.textContent = pick ? (filter === 'off' ? `${off} araç eklenebilir` : 'Bir araç seç.') : `${pinned.size} kart ana ekranda · ${off} kart eklenmemiş`;
  }
  // sections are built a few at a time, so the sheet opens without a hitch
  function render() {
    const my = ++job, q = input.value.trim();
    [...chips.children].forEach(b => b.classList.toggle('on', +b.dataset.k === cat));
    input.placeholder = english?(cat<0?`Search ${available.size} tools`:`Search ${SYSTEMS[cat].en}`):cat < 0 ? `${available.size} araç içinde ara` : `${SYSTEMS[cat].name} içinde ara`;
    list.replaceChildren(); summary();
    if (q) { list.append(...resultNodes(q, cat, keep, tile, { clearCat: () => { cat = -1; if (seg) { filter = 'all'; seg.set('all'); } render(); }, clearQ: () => { input.value = ''; render(); input.focus(); } })); return; }
    if (cat < 0) { const r = recentNodes(tile, keep, render); if (r) list.append(r); }
    const secs = SYSTEMS.map((c, i) => [c, i]).filter(([, i]) => cat < 0 || cat === i);
    let n = 0;
    const step = () => {
      if (my !== job) return;
      for (const lim = n + (n ? 3 : 2); n < secs.length && n < lim; n++) {
        const [c, i] = secs[n], ts = TOOLS.filter(t => t.sysIndex === i && available.has(t.id) && keep(t)); if (!ts.length) continue;
        list.append(h('section.lib-block', { style: { '--rows': Math.ceil(ts.length / 4) } }, h('div.lib-sec', { style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), h('b', c.name), h('small', `${ts.length}`)), h('div.tiles', ts.map(tile))));
      }
      if (n < secs.length) { if (!slid) s.opened.then(() => { slid = true; setTimeout(step, 0); }); else requestAnimationFrame(() => setTimeout(step, 0)); }
      else if (!list.children.length) list.append(h('p.note.center', filter === 'on' ? 'Ana ekranda kart yok.' : 'Hepsi ana ekranda.'));
    };
    step();
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = winner(input.value, cat, keep); if (r) choose(r.id, null); } });
  list.addEventListener('click', e => {
    const t = e.target.closest('.tile'); if (!t) return;
    const id = t.dataset.id;
    if (e.target.closest('.tile-add')) {
      if (isOn(id)) unpinTool(id); else pinTool(id);
      const on = isOn(id); t.classList.toggle('on', on); t.querySelector('.tile-add').setAttribute('aria-label', on ? 'Ana ekrandan kaldır' : 'Ana ekrana ekle');
      t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
      summary(); return;
    }
    if (e.target.closest('.tile-cube, .tile-name, .results .tile')) choose(id, t);
  });
  function choose(id, el) {
    fb.select();
    if (pick) { backThen(() => pick(id)); return; }
    searchTab(id, input.value);
    const t = toolById[id], r = el ? el.querySelector('.tile-cube').getBoundingClientRect() : centerRect();
    const tc = el && el.querySelector('.tile-cube'), cs = tc && getComputedStyle(tc);
    openTool(id, { tool: t, color: t.sys.color, rect: r, radius: r.width * .26, base: t.sys.color, glyph: cs ? cs.color : '#fff', bg: cs ? cs.backgroundImage : null });
  }
  render();
  return s;
}

// ——— App library: a full page that comes in after the last cube page ———
// Tap a tool to use it. Hold any tool to edit (like the home screen): then tap to add it to / remove it
// from the cubes. Search and categories sit at the bottom, within the thumb's reach. Swipe right to go back.
let alib = null, libBack = null;   // libBack: the library as it was when a tool was opened from it
function openAppLibrary({ focus = false, restore = null } = {}) {
  hintSeen('search');
  if (alib || (tv.isOpen && !restore) || top() || board.edit) return;
  let cat = restore ? restore.cat : -1, job = 0, editing = false, filter = 'all', frozen = restore ? restore.recents : null;
  const W = () => innerWidth;
  const input = h('input.lib-input', { type: 'search', placeholder: english?'Search '+available.size+' tools':`${available.size} araç içinde ara`, autocomplete: 'off', spellcheck: false, enterkeyhint: 'search', 'aria-label': tr('Araç ara') });
  const box = h('label.lib-search', icon('search'), input, clearButton(input));
  const chips = h('div.lib-cats', [h('button.cat', { 'data-k': -1, type: 'button' }, tr('Tümü')), ...SYSTEMS.map((c, i) => h('button.cat', { 'data-k': i, type: 'button', style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), c.name))]);
  const done = h('button.pill-btn.accent.alib-done', { type: 'button' }, 'Bitti');
  const seg = segmented([['all', 'Hepsi'], ['off', 'Eklenmemiş'], ['on', 'Ana ekranda']], filter, v => { filter = v; fb.tick(); render(); });
  const count = h('small');
  const head = h('header.alib-head', h('div', h('h1', tr('Tüm araçlar')), count));
  const list = h('div.lib-list.st-' + store.settings.style);
  const scroll = h('div.alib-scroll', head, list);
  const bar = h('div.alib-bar', h('div.alib-edit', seg.el, done), chips, box);
  const el = h('div.alib', { role: 'dialog', 'aria-label': tr('Tüm araçlar') }, scroll, bar);
  document.body.append(el);
  const isOn = id => spotsOf(id).some(p=>!p.data.tab && !p.data.instance);
  const keep = t => !editing || filter === 'all' || (filter === 'on') === isOn(t.id);
  const tile = t => {
    const on = isOn(t.id), c = t.sys.color, quick = editing || !!input.value.trim();
    return h('div.tile' + (luminance(c) > .3 ? '.ink-dark' : '') + (on ? '.on' : ''), { style: { '--c': c }, 'data-id': t.id },
      tileCube(t),
      h('span.tile-name', t.name),
      h('button.tile-add', { type: 'button', tabindex: quick ? 0 : -1, 'aria-label': `${t.name}: ${on ? 'ana ekrandan kaldır' : 'ana ekrana ekle'}` }, icon('plus'), icon('check')));
  };
  const summary = () => { const p = store.layout.flat().filter(Boolean).length; count.textContent = english?(editing?`${p} cards · tap to add or remove`:`${available.size} tools · hold to edit`):editing ? `${p} kart ana ekranda · dokun: ekle / kaldır` : `${available.size} araç · basılı tut: düzenle`; };
  function render(sync = false) {
    const my = ++job, q = input.value.trim();
    [...chips.children].forEach(b => b.classList.toggle('on', +b.dataset.k === cat));
    input.placeholder = cat < 0 ? `${available.size} araç içinde ara` : `${SYSTEMS[cat].name} içinde ara`;
    list.classList.toggle('q', !!q);
    list.replaceChildren(); summary();
    if (q) { list.append(...resultNodes(q, cat, keep, tile, { filtered: filter !== 'all', clearCat: () => { cat = -1; filter = 'all'; seg.set('all'); fb.tick(); render(); }, clearQ: () => { input.value = ''; render(); input.focus(); } })); return; }
    if (cat < 0 && !editing) { const r = recentNodes(tile, keep, () => render(), frozen); if (r) list.append(r); }
    frozen = null;
    const secs = SYSTEMS.map((c, i) => [c, i]).filter(([, i]) => cat < 0 || cat === i);
    let n = 0;
    const step = () => {
      if (my !== job) return;
      for (const lim = sync ? secs.length : n + (n ? 3 : 2); n < secs.length && n < lim; n++) {
        const [c, i] = secs[n], ts = TOOLS.filter(t => t.sysIndex === i && available.has(t.id) && keep(t)); if (!ts.length) continue;
        list.append(h('section.lib-block', { style: { '--rows': Math.ceil(ts.length / 4) } }, h('div.lib-sec', { style: { '--c': c.color } }, h('span', { html: glyphMarkup(c.key) }), h('b', c.name), h('small', `${ts.length}`)), h('div.tiles', ts.map(tile))));
      }
      if (n < secs.length) requestAnimationFrame(() => setTimeout(step, 0));
      else if (!list.children.length) list.append(h('p.note.center', filter === 'on' ? 'Ana ekranda kart yok.' : 'Hepsi ana ekranda.'));
    };
    step();
  }
  const setEditing = on => { if (on === editing) return; editing = on; el.classList.toggle('editing', on); on ? fb.lift() : fb.select(); if (!on) filter = 'all', seg.set('all'); render(); };
  chips.addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; cat = +b.dataset.k; fb.tick(); render(); scroll.scrollTop = 0; centerChip(chips, b); });
  input.addEventListener('input', () => { scroll.scrollTop = 0; render(); });
  // Enter opens the tool only when the search points clearly at one; otherwise it just puts the keyboard away
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = winner(input.value, cat, keep); if (r) use(r.id, list.querySelector(`.tile[data-id="${r.id}"]`)); } });
  done.onclick = () => setEditing(false);
  // hold to edit
  let holdT = 0, held = false;
  list.addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (!t || editing) return; held = false; clearTimeout(holdT); holdT = setTimeout(() => { held = true; setEditing(true); }, 480); });
  const cancelHold = () => clearTimeout(holdT);
  list.addEventListener('pointerup', cancelHold); list.addEventListener('pointercancel', cancelHold); scroll.addEventListener('scroll', cancelHold, { passive: true });
  list.addEventListener('contextmenu', e => e.preventDefault());
  list.addEventListener('click', e => {
    const t = e.target.closest('.tile'); if (!t) return;
    if (held) { held = false; return; }
    const id = t.dataset.id;
    if (editing || e.target.closest('.tile-add')) {
      if (isOn(id)) unpinTool(id); else pinTool(id);
      t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
      if (filter !== 'all') setTimeout(render, 300);
      return;
    }
    if (e.target.closest('.tile-cube, .tile-name, .results .tile')) use(id, t);
  });
  function use(id, tEl) {
    fb.select();
    libBack = { q: input.value, cat, scroll: scroll.scrollTop, recents: store.recents.slice() }; searchTab(id, input.value);
    const t = toolById[id], tc = tEl && tEl.querySelector('.tile-cube'), r = tc ? tc.getBoundingClientRect() : centerRect(), cs = tc && getComputedStyle(tc);
    openTool(id, { tool: t, color: t.sys.color, rect: r, radius: r.width * .26, base: t.sys.color, glyph: cs ? cs.color : '#fff', bg: cs ? cs.backgroundImage : null });
  }
  // slide in from the right; the home screen steps back a little
  const sp = new Spring(1, { kind: 'ui', precision: .001, onUpdate: v => {
    el.style.transform = `translate3d(${(v * W()).toFixed(1)}px,0,0)`;
    homeEl.style.transform = `translate3d(${(-(1 - v) * W() * .22).toFixed(1)}px,0,0) scale(${(1 - (1 - v) * .05).toFixed(4)})`; dim.style.opacity = ((1 - v) * .55).toFixed(3);
  } });
  sp.set(1);
  const finish = () => { unVV(); el.remove(); homeEl.style.transform = ''; dim.style.opacity = 0; alib = null; libMarks = () => {}; };
  const close = (v = 0) => { input.blur(); fb.close && fb.close(); sp.to(1, { kind: 'ui', v: v / W() }).then(ok => { if (ok !== false) finish(); }); };
  // a tool opened from here grows over the page; the page goes once the tool covers it
  const under = () => { input.blur(); setTimeout(() => { sp.stop && sp.stop(); finish(); }, 520); };
  // Follow the visible rectangle, including iOS keyboard panning. Native WebViews
  // may shrink the layout instead, so never subtract the same keyboard twice.
  const vv = window.visualViewport;
  let base = innerHeight, width = innerWidth, nativeHeight = 0;
  const fitVV = () => {
    if (!el.isConnected) return;
    if (width !== innerWidth) { width = innerWidth; base = innerHeight; }
    const focused = document.activeElement === input;
    const top = vv?.offsetTop || 0;
    let height = Math.min(innerHeight, vv?.height || innerHeight);
    if (focused && nativeHeight && base - height < 80 && nativeHeight < base)
      height = Math.min(height, base - nativeHeight);
    if (!focused && !nativeHeight) base = innerHeight;
    el.classList.toggle('kb', base - height > 80 || innerHeight - height > 80 || !!nativeHeight);
    el.style.top = top + 'px';
    el.style.height = height + 'px';
    el.style.bottom = 'auto';
  };
  const keyboard = e => { nativeHeight = e.detail; fitVV(); };
  const events = [[window,'resize'], [vv,'resize'], [vv,'scroll'], [input,'focus'], [input,'blur']];
  for (const [target,name] of events) target?.addEventListener(name,fitVV);
  window.addEventListener('toolest-keyboard',keyboard);
  const unVV = () => {
    for (const [target,name] of events) target?.removeEventListener(name,fitVV);
    window.removeEventListener('toolest-keyboard',keyboard);
  };
  if (focus) input.focus({ preventScroll: true });
  fitVV();
  // where a tool opened from here lands when it closes: its own tile, if it is on the screen
  const landing = id => {
    const tc = list.querySelector(`.tile[data-id="${id}"] .tile-cube`); if (!tc) return null;
    const r = tc.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? { rect: r, radius: r.width * .26 } : null;
  };
  alib = { el, close, landing };
  libMarks = () => { list.querySelectorAll('.tile').forEach(t => { const on = isOn(t.dataset.id); t.classList.toggle('on', on); const b = t.querySelector('.tile-add'); b && b.setAttribute('aria-label', `${toolById[t.dataset.id].name}: ${on ? 'ana ekrandan kaldır' : 'ana ekrana ekle'}`); }); summary(); };
  layers.push({ kind: 'lib', close: () => close(), under }); history.pushState({ depth: layers.length }, '', '#/lib');
  if (restore) {
    // coming back from a tool: the page is already there, as it was left, under the closing tool
    input.value = restore.q || ''; sp.set(0); render(true); scroll.scrollTop = restore.scroll || 0;
  } else {
    requestAnimationFrame(() => sp.to(0, { kind: 'ui' }));
    render();
  }
  // swipe right anywhere (outside the category strip and the search field) to go back
  let g = null; const vel = new Velocity();
  el.addEventListener('pointerdown', e => { if (e.target.closest('.lib-cats, input, .seg') || !e.isPrimary) return; g = { x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId }; vel.reset(); vel.add(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; vel.add(e.clientX, e.clientY);
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.on) { if (Math.hypot(dx, dy) < 10) return; if (dx > Math.abs(dy) * 1.3) { g.on = true; cancelHold(); try { el.setPointerCapture(e.pointerId); } catch {} } else { g = null; return; } }
    sp.set(Math.max(0, dx) / W());
  });
  const end = e => {
    if (!g || e.pointerId !== g.id) return; const was = g; g = null; if (!was.on) return;
    const [vx] = vel.get(), dx = e.clientX - was.x0;
    if (vx > 400 || (dx > W() * .3 && vx > -200)) back(); else sp.to(0, { kind: 'pop', v: vx / W() });
    blockClick = performance.now();
  };
  let blockClick = 0;
  el.addEventListener('click', ev => { if (performance.now() - blockClick < 400) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  return alib;
}

// Tapping a cube in edit mode, or an empty well.
function editSlot({ page, slot, data }) {
  if (!data) return openLibrary({ title: 'Karta araç ekle', pick: id => board.setSlot(page, slot, { id }) });
  const t = toolById[data.id], pos = { page, slot };
  const s = sheet({ title: t.name, detent: 'tall', cls: 'editor' });
  let target = page;
  const sw = swatches(PALETTE, data.color || null, c => {
    const L = store.layout[pos.page][pos.slot]; if (!L) return;
    if (c) L.color = c; else delete L.color;
    store.saveLayout(); board.recolor(pos.page, pos.slot); upd();
  }, { auto: t.sys.color });
  const at = h('p.note.ed-pos', { role:'status' });
  const pages = h('div.ed-pages'), map = h('div.move-map');
  // the cube's size: one cell, wide (two side by side) or tall (two one above the other)
  const cur = () => store.layout[pos.page] && store.layout[pos.page][pos.slot];
  const size = segmented([['s', 'Tek'], ['w', 'Yatay (2×1)'], ['t', 'Dikey (1×2)']], (data.size && SIZES[data.size]) ? data.size : 's', v => {
    hintSeen('big'); const r = board.setSize(pos.page, pos.slot, v === 's' ? null : v); if (r.slot >= 0) pos.slot = r.slot; upd();
  });
  function upd() {
    const L = store.layout;
    at.textContent = `Sayfa ${pos.page + 1} · ${pos.slot + 1}. yer. Boş yere taşı veya bir kartla yer değiştir.`;
    pages.replaceChildren(...L.map((pg,k) => h('button.chip', {
      type:'button', 'aria-pressed': k === target ? 'true' : 'false',
      onclick: () => { target = k; upd(); }
    }, k === L.length-1 && !pg.some(Boolean) ? 'Yeni sayfa' : 'Sayfa '+(k+1))));
    const {at: cells} = board.pack(target);
    map.style.setProperty('--cols',board.cols);
    map.replaceChildren(...L[target].map((entry,j) => {
      const here = pos.page === target && pos.slot === j;
      const {c,r,w,h:height} = cells[j], tool = entry && toolById[entry.id];
      return h('button', {
        type:'button', disabled:here,
        'aria-label': (j+1)+'. yer · '+(tool ? tool.name : 'Boş')+(here ? ' · Burada' : ''),
        style:{gridColumn:(c+1)+' / span '+w, gridRow:(r+1)+' / span '+height, color:entry?.color || tool?.sys.color || 'var(--muted)'},
        onclick: () => {
          const result = board.moveTo(pos.page,pos.slot,target,j);
          if (!result) return;
          pos.page = target; pos.slot = result.slot ?? j;
          if (board.page !== target) board.goPage(target);
          upd();
        }
      }, tool ? h('span',{html:toolMarkup(tool)}) : icon('plus'), h('b',here ? 'Burada' : tool?.name || 'Boş'));
    }));
  }
  upd();
  s.body.append(
    h('div.group', h('div.group-l', 'Yerini değiştir'), pages, map, at),
    h('div.group', h('div.group-l', 'Kart boyutu'), size.el, h('p.note', 'Yer kalmazsa son kart başka sayfaya geçer.')),
    h('div.group', h('div.group-l', 'Kart rengi'), sw.el),
    h('div.group.row2',
      btn('Aracı değiştir', () => backThen(() => openLibrary({ title: 'Yeni araç', pick: id => { const o = cur() || {}; board.setSlot(pos.page, pos.slot, { id, ...(o.color ? { color: o.color } : {}), ...(o.size ? { size: o.size } : {}) }); } })), 'primary'),
      btn('Kaldır', () => backThen(() => setTimeout(() => { const d = store.layout[pos.page][pos.slot]; board.removeSlot(pos.page, pos.slot); removedToast(pos.page, pos.slot, d && { ...d }); }, 60)), 'danger')),
    h('p.note', 'Kaldırmak yalnızca kartı ana ekrandan alır; aracın kayıtlı verileri silinmez.'),
  );
}

// ——— settings: every control works with a single finger ———
// The three themes, each shown as a small screen in its own colours: two cards and a wide one with the accent
function themePicker(cur, onPick) {
  const btns = Object.entries(SKINS).map(([k, v]) => {
    const b = h('button.th-opt', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), style: { '--tb': v.bg, '--tc': v.card, '--ta': v.acc } },
      h('span.th-prev', { 'aria-hidden': 'true' }, h('i'), h('i'), h('b')), h('span.th-name', tr(v.name)));
    b.onclick = () => { if (b.getAttribute('aria-checked') === 'true') return; btns.forEach(x => x.setAttribute('aria-checked', String(x === b))); fb.select(); onPick(k); };
    return b;
  });
  return h('div.th-pick', { role: 'radiogroup', 'aria-label': tr('Tema') }, ...btns);
}
function openSettings() {
  let events, selected = 'general';
  const s = sheet({ title: 'Ayarlar', onClose:()=>events.abort(), detent: innerHeight < 680 ? 'full' : 'tall', cls: 'settings' });
  top().settings = {el:s.el, resume(){
    s.el.hidden=false;
    const scroll=s.body.scrollTop;
    events.abort();
    s.panel.querySelector('.settings-nav').remove();
    s.body.replaceChildren();
    render();
    s.body.scrollTop=scroll;
    s.panel.querySelector('.settings-nav [aria-checked=true]')?.focus({preventScroll:true});
  }};
  render();
  function render(){
    events = new AbortController();
    const current=()=>top()?.dialog===s && !s.el.hidden && !events.signal.aborted;
    const S = store.settings, set = (k, v) => store.setSetting(k, v);
    const list = (...rows) => h('div.settings-list', ...rows);
    const link = (ic, text, sub, fn) => h('button.set-link', { type: 'button', onclick: () => { if(!current())return; fb.select(); fn(); } }, h('span.set-ic', icon(ic)), h('span.set-t', h('b', tr(text)), sub ? h('small', ['Konum','Pano şablonu'].includes(text)?sub:tr(sub)) : null), icon('back', 'set-chev'));
    const offLink = link('net', 'Çevrimdışı kullanım', 'Denetleniyor…', () => openOffline(current));
    offlineState().then(o => { const sm = offLink.querySelector('small'); if (sm) sm.textContent = tr(o.sub); });
    const locLink = link('earth', 'Konum', sharedLoc() ? placeText(sharedLoc()) : `${DEFAULT_PLACE.name} · ${english?'default':'varsayılan'}`, () => pickShared(current));
    const forgetB = btn('Konumu unut', () => { store.forget('loc'); board.tickFaces(); fb.drop(); toast(english?'Location cleared · Istanbul is the default':'Konum silindi · İstanbul varsayılan'); locLink.querySelector('small').textContent = `${DEFAULT_PLACE.name} · ${english?'default':'varsayılan'}`; forgetB.remove(); });
    const account = h('div.settings-list.settings-account');
    function renderAccount(){
      const m=metadata();
      const row=link('net','Çevrimiçi yedek',m?' ':english?'Sign in':'Giriş yap',()=>openCloudBackup(current));
      if(m)row.querySelector('small').textContent=m.email || (english?'Manage account':'Hesabı yönet');
      account.replaceChildren(row);
      if(m)account.append(toggle(english?'Automatic backup':'Otomatik yedekleme',!!m.auto,setAuto).el);
      account.append(h('p.note',{'aria-live':'polite'},backupDetail()));
    }
    if(cloudEnabled){
      renderAccount();
      for(const event of ['toolest:backup','online','offline'])window.addEventListener(event,renderAccount,{signal:events.signal});
    }
    const pages = {
      general: h('div.settings-page',
        h('label.settings-lang',english?'Language':'Dil',
          h('select.input',{onchange:e=>{set('language',e.target.value);flush();location.reload();}},
            ...[['auto',english?'Device (mobile)':'Cihaz dili (mobil)'],['tr','Türkçe'],['en','English']].map(([v,t])=>h('option',{value:v,selected:(S.language||'auto')===v},t)))) ,
        themePicker(S.theme, v => { set('theme', v); applyTheme(); board.refreshFaces(); }),
        h('div.sub-l', english?'Motion':'Hareket'),
        segmented([['soft', 'Yumuşak'], ['tok', 'Tok'], ['snappy', 'Çevik']], S.feel, v => { set('feel', v); applyEasingVars(); fb.thock(); }).el,
        scrubber({ label:tr('Ses'), value: S.volume, format: v => v <= 0 ? tr('Kapalı') : Math.round(v * 100) + '%', onInput: v => set('volume', v), onChange: () => { fb.unlock(); fb.thock(); } }).el,
        h('div.sub-l', tr('Titreşim')),
        segmented([[0, 'Kapalı'], [1, 'Hafif'], [2, 'Orta'], [3, 'Güçlü']], S.haptic, v => { set('haptic', +v); fb.thock(); }).el),
      board: h('div.settings-page',
        list(
        link('edit', 'Kartları düzenle', 'Sürükle, renklendir, ekle', () => backThen(() => board.setEdit(true))),
        link('cube', 'Pano şablonu', boardName(store.activeBoard), () => openTemplates())),
        toggle('Canlı kartlar', S.live, v => { set('live', v); board.refreshFaces(); }).el,
        h('p.note', english?'Live cards update clocks, counters, timers, sun, moon and battery readings in real time.':'Canlı kartlar saat, sayaç, geri sayım, güneş, ay ve pili gerçek zamanlı gösterir.'),
        locLink, sharedLoc() ? forgetB : null,
        h('p.note', english?'Sky and prayer tools share this location. It stays on this device.':'Gökyüzü ve ibadet araçları bu konumu paylaşır. Konum yalnızca bu cihazda saklanır.')),
      data: h('div.settings-page',
        cloudEnabled ? account : null,
        list(
        link('cube', english?'Local backup':'Yerel yedek', english?'Export or import a file':'Dosyaya aktar veya yükle', () => openBackup()),
        link('chart', 'Kullanım istatistikleri', 'Yalnızca bu cihazda', () => openStats()),
        link('shield', 'İzinler ve cihaz desteği', null, () => openCaps())),
        link('shield','Cihaz verilerini sil','Fabrika ayarlarına dön',()=>openDeviceReset())),
      help: h('div.settings-page', list(
        link('play', 'Rehberi göster', null, () => backThen(() => {
          import('./guide.js').then(m => { const guide = m.openGuide({ count:available.size, onExit:back }); pushLayer('guide',guide.close); });
        })),
        IN_APP ? null : link('cube', 'Uygulama olarak yükle', installState().sub, () => openInstall()),
        offLink,
        link('info', 'Sorun bildir', null, () => openReport()),
        link('info', 'Hakkında', null, () => openAbout('about')),
        link('list', 'Sürüm notları', `${english?'Current version':'Şu an'} ${VERSION}`, () => openAbout('notes')),
        link('shield', 'Gizlilik ve yasal metinler', null, () => openAbout('legal')))),
    };
    function show(key) {
      selected=key;
      for (const [id, page] of Object.entries(pages)) page.hidden = id !== key;
      s.body.scrollTop = 0;
      const m=metadata();
      if(key==='data' && m && !m.email && navigator.onLine){
        import('./cloud.js').then(c=>c.currentUser()).then(user=>{
          if(user?.emailVerified && user.uid===metadata()?.uid)return beginAccount(user);
        }).catch(()=>{});
      }
    }
    const tabs = segmented([
      ['general',english?'General':'Genel'], ['board',english?'Board':'Pano'],
      ['data',english?'Data':'Veriler'], ['help',english?'Help':'Yardım']
    ], selected, show);
    tabs.el.setAttribute('aria-label', tr('Ayarlar'));
    s.body.before(h('div.settings-nav', tabs.el));
    s.body.append(...Object.values(pages));
    show(selected);
  }
}

// the template's first own tool (not a device cube) in its colour
function tplIcon(t) {
  const tl = t.ids.map(id => toolById[idOf(id)]).find(x => x && !x.id.startsWith('07.'));
  return tl ? h('span.set-ic', { style: { background: tl.sys.color, color: '#fff' }, html: toolMarkup(tl) }) : h('span.set-ic', icon('cube'));
}
// A library tile's cube, with a badge for what the tool needs (internet, camera, microphone…), said before
// it is opened. A need this device cannot meet dims the tile and says why.
function tileCube(t) {
  const n = !t.net && mainNeed(t), c = n && CAPS[n.cap], sp = n ? support(n.cap) : null, no = sp && sp.ok === false;
  const say = t.net ? t.net.toLocaleLowerCase('tr') : n ? `${c.say}${no ? `; bu cihazda yok: ${sp.why}` : ''}` : '';
  const badge = t.net ? h('span.tile-net', { title: t.net }, icon('net')) : n ? h('span.tile-net' + (no ? '.no' : ''), { title: say }, icon(c.icon)) : null;
  return h('button.tile-cube' + (no ? '.unsup' : ''), { type: 'button', 'aria-label': say ? `${t.name} (${say})` : t.name }, h('span.tile-sym', { html: toolMarkup(t) }), badge);
}
// Settings › İzinler ve cihaz desteği: for each thing a tool may need, whether this device has it, what the
// browser says about the permission, and the tools that use it (tap to open).
function openCaps() {
  const s = sheet({ title: 'İzinler ve cihaz desteği', detent: 'full', cls: 'caps' });
  const chip = (id, need) => { const t = toolById[id]; return t && available.has(id) ? h('button.chip' + (need ? '' : '.opt'), { type: 'button', onclick: () => { fb.select(); openTool(id, null); } }, t.name) : null; };
  s.body.append(h('p.note', 'Toolest bir izni yalnızca o izni kullanan aracı açtığında ister. Kamera, mikrofon, konum ve sensör verileri cihazından çıkmaz.'));
  for (const k of CAP_ORDER) {
    const c = CAPS[k], sp = support(k), st = h('small.cap-st', sp.ok === false ? `Bu cihazda yok: ${sp.why}` : '…');
    const N = NEEDS[k];
    s.body.append(h('div.group.cap',
      h('div.cap-h', h('span.set-ic' + (sp.ok === false ? '.off' : ''), icon(c.icon)), h('span.set-t', h('b', c.name), st)),
      h('div.cap-tools', N.need.map(id => chip(id, true)), N.opt.map(id => chip(id, false)))));
    if (sp.ok !== false) permission(k).then(p => { st.textContent = [sp.ok === null ? sp.why : '', p ? PERM_TEXT[p] : 'İzin, araç ilk kullanıldığında sorulur'].filter(Boolean).join(' · '); st.classList.toggle('bad', p === 'denied'); });
  }
  s.body.append(h('p.note', 'Soluk adlı araçlarda bu izin isteğe bağlıdır (örneğin GPS düğmesi ya da eğerek çevirme). Verdiğin bir izni geri almak için telefonun Ayarlar bölümünde Toolest’i aç.'));
}

// ——— installing, offline use, problem reports ———
// Chrome/Edge/Android offer an install prompt: kept for the Settings button instead of the browser's own bar
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; toast(`${APP_NAME} yüklendi`); });
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
function installState() {
  if (standalone()) return { done: true, sub: 'Yüklü · uygulama olarak açık' };
  if (installEvt) return { sub: 'Tek dokunuşla ana ekrana ekle' };
  if (isIOS()) return { sub: 'Safari: Paylaş › Ana Ekrana Ekle' };
  return { sub: 'Tarayıcı menüsünden yükle' };
}
function openInstall() {
  const st = installState();
  const s = sheet({ title: 'Uygulama olarak yükle', detent: 'half', cls: 'install' });
  const steps = st.done ? ['Toolest zaten yüklü ve uygulama olarak açık.']
    : isIOS() ? ['Safari’de aç (başka tarayıcıda “Ana Ekrana Ekle” olmayabilir).', 'Alttaki Paylaş düğmesine (kare ve ok) dokun.', '“Ana Ekrana Ekle”yi seç, sonra “Ekle”.']
    : ['Chrome ya da Edge’de adres çubuğundaki yükle simgesine ya da menüdeki “Uygulamayı yükle” / “Ana ekrana ekle”ye dokun.', 'Firefox masaüstünde uygulama yüklemeyi desteklemez; sayfayı yer imine ekleyebilirsin.'];
  s.body.append(
    h('p.note', 'Yüklenen Toolest kendi penceresinde açılır, ana ekranda simgesi olur ve internet olmadan da çalışır. Uygulama mağazası ya da hesap gerekmez; yüklemek veri göndermez.'),
    h('ol.inst-steps', steps.map(x => h('li', x))),
    installEvt && !st.done ? btn('Şimdi yükle', async () => { const e = installEvt; installEvt = null; try { await e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'accepted') back(); } catch {} }, 'primary big') : null,
    h('p.note', 'Ana ekran simgesine basılı tutunca kronometre, kum saati, zamanlayıcılar, fener ve aramaya doğrudan geçebilirsin (destekleyen telefonlarda).'));
}
// is this version stored for offline use? the service worker caches it whole on install
async function offlineState() {
  const netTools = TOOLS.filter(t => t.net && available.has(t.id)).length, all = available.size;
  let ready = IN_APP;   // the app's files come with it
  if (!IN_APP) try { ready = !!navigator.serviceWorker?.controller && await caches.has(`toolest-v${VERSION}`); } catch {}
  return { ready, netTools, all, sub: ready ? (english?`Ready · ${all-netTools} tools work offline`:`Hazır · ${all - netTools} araç internetsiz çalışır`) : 'Bu sürüm henüz cihaza kaydedilmedi' };
}
async function openOffline(current) {
  const o = await offlineState();
  if(!current())return;
  const s = sheet({ title: 'Çevrimdışı kullanım', detent: 'half', cls: 'offline' });
  s.body.append(
    h('p', h('b', o.ready ? 'Toolest bu cihazda çevrimdışı hazır.' : 'Çevrimdışı kopya henüz hazır değil.')),
    h('p.note', o.ready ? `${o.all} aracın ${o.all - o.netTools} tanesi internet olmadan çalışır. İnternet isteyenler (${TOOLS.filter(t => t.net).map(t => t.name).join(', ')}) kitaplıkta işaretlidir.`
      : 'Sayfa bir kez tam yüklendikten ve yeniden açıldıktan sonra her şey cihaza kaydedilir. İnternete bağlıyken uygulamayı kapatıp yeniden aç.'),
    h('p.note', `Şu an: ${navigator.onLine ? 'çevrimiçi' : 'çevrimdışı'} · sürüm ${VERSION}. Yeni sürüm çıkınca uygulama, sen bir aracın içindeyken değil, ana ekrandayken sessizce güncellenir.`));
}
// connection lost / back: said once each way
let wentOff = false;
addEventListener('offline', () => { wentOff = true; toast('Çevrimdışısın · internet isteyen birkaç araç dışında hepsi çalışır', 3800); });
addEventListener('online', () => { if (wentOff) { wentOff = false; toast('Yeniden çevrimiçi'); } });
// Problem report: built on the device, shown in full before it goes anywhere, sent only by the user's own
// mail app (or copied). It carries the version, the tool, the browser and screen, and the last error
// messages of this session — never notes, places, layouts or any tool's data.
const recentErrors = [];
const keepErr = (msg, src) => { recentErrors.push(`${String(msg).slice(0, 160)}${src ? ` (${src})` : ''}`); if (recentErrors.length > 3) recentErrors.shift(); };
addEventListener('error', e => keepErr(e.message, e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : ''));
addEventListener('unhandledrejection', e => keepErr(e.reason && (e.reason.message || e.reason)));
function browserName() {
  const u = navigator.userAgent, b = /Edg\/(\d+)/.exec(u) ? `Edge ${RegExp.$1}` : /OPR\/(\d+)/.exec(u) ? `Opera ${RegExp.$1}` : /Firefox\/(\d+)/.exec(u) ? `Firefox ${RegExp.$1}` : /CriOS\/(\d+)/.exec(u) ? `Chrome ${RegExp.$1} (iOS)` : /Chrome\/(\d+)/.exec(u) ? `Chrome ${RegExp.$1}` : /Version\/([\d.]+).*Safari/.exec(u) ? `Safari ${RegExp.$1}` : 'Bilinmeyen tarayıcı';
  const os = isIOS() ? (/iPad/.test(u) || navigator.maxTouchPoints > 1 && /Mac/.test(u) ? 'iPadOS' : 'iOS') : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : '';
  return [b, os].filter(Boolean).join(' · ');
}
function openReport(toolId = null) {
  const s = sheet({ title: 'Sorun bildir', detent: 'full', cls: 'report' });
  const last = toolId || (store.recents || [])[0], t = last && toolById[last];
  let withTool = !!t;
  const what = h('textarea.rp-what', { rows: 4, placeholder: 'Ne oldu? Ne bekliyordun? (isteğe bağlı)' });
  const pre = h('pre.rp-text');
  const body = () => [
    what.value.trim() ? `Açıklama:\n${what.value.trim()}\n` : '',
    `Toolest ${VERSION}`,
    withTool && t ? `Araç: ${t.id} ${t.name}` : '',
    `Tarayıcı: ${browserName()}${standalone() ? ' · uygulama olarak' : ''}`,
    `Ekran: ${innerWidth}×${innerHeight} @${devicePixelRatio}x · ${document.documentElement.dataset.theme === 'light' ? 'açık' : 'koyu'} tema`,
    `Bağlantı: ${navigator.onLine ? 'çevrimiçi' : 'çevrimdışı'}`,
    recentErrors.length ? `Son hatalar:\n${recentErrors.map(e => '- ' + e).join('\n')}` : 'Son hatalar: yok',
  ].filter(Boolean).join('\n');
  const upd = () => { pre.textContent = body(); };
  what.addEventListener('input', upd);
  s.body.append(
    h('p.note', 'Aşağıdaki metin yalnızca senin e-posta uygulamanla ya da kopyalayarak gider. Notların, konumun, düzenin ya da araç verilerin eklenmez; göndermeden önce hepsini görürsün.'),
    what,
    t ? toggle(`Aracı ekle: ${t.name}`, true, v => { withTool = v; upd(); }).el : null,
    h('div.sub-l', 'Gönderilecek metin'), pre,
    h('div.row2', btn('E-posta ile gönder', () => { location.href = `mailto:${LEGAL_CONTACT}?subject=${encodeURIComponent(`Toolest ${VERSION} sorun bildirimi`)}&body=${encodeURIComponent(body())}`; }, 'primary'),
      btn('Metni kopyala', async () => toast(await copyText(body()) ? 'Kopyalandı' : 'Kopyalanamadı'))));
  upd();
}

// the shared place (Settings › Konum): every location tool and cube follows it
const sharedLoc = () => store.tool('_global').get('loc', null);
async function pickShared(current) {
  const m = await import('./worldpick.js');
  if(!current())return;
  const v = await m.pickPlace(sheet, sharedLoc() || DEFAULT_PLACE);
  if (!v) return;
  store.tool('_global').set('loc', v); board.tickFaces(); fb.thock(); toast(`Konum: ${placeText(v)}`);
}
// A preset affects only the active personal board.
const boardName = i => store.boardName(i) || (english?'Custom ':'Özelleştirilmiş ')+(i+1);
function openTemplates() {
  $('toast').classList.remove('show','act');
  const s = sheet({title:'Pano şablonu',detent:'full',cls:'templates'});
  const slots = h('div.personal-boards');
  const status = h('p.board-status',{role:'status'},'Kart düzenin seçili panoya otomatik kaydedilir.');
  const standard = sanitize(null);
  let pending = null;
  function render() {
    slots.replaceChildren(...[0,1,2].map(i => {
      const name = boardName(i), active = store.activeBoard === i;
      const layout = sanitize(store.boardAt(i));
      const original = JSON.stringify(layout) === JSON.stringify(standard);
      const summary = [active ? 'Seçili' : '', original ? 'Varsayılan' : layout.length+' sayfa · '+layout.flat().filter(Boolean).length+' kart'].filter(Boolean).join(' · ');
      const select = h('button.board-select',{
        type:'button','aria-pressed':String(active),
        onclick:() => {
          fb.select();
          backThen(() => {
            if (active) return;
            store.selectBoard(i);
            applyLayout(store.layout);
            flush();
          });
        }
      }, h('span.board-mark',active ? icon('check') : String(i+1)),
         h('span',h('b',name),h('small',summary)));
      const reset = h('button.board-reset',{
        type:'button',disabled:original,'aria-label':name+' · Varsayılana dön',
        onclick:() => { pending = i; render(); slots.querySelector('.board-cancel').focus(); }
      },'Varsayılana dön');
      if (pending === i) return h('div.board-confirm',
        h('b',name+' sıfırlansın mı?'),
        h('button.board-cancel',{type:'button',onclick:() => {
          pending = null; render(); slots.children[i].querySelector('.board-reset').focus();
        }},'Vazgeç'),
        h('button.board-accept',{type:'button',onclick:() => {
          store.resetBoard(i,sanitize(null));
          if (active) applyLayout(store.layout);
          const saved = flush();
          status.textContent = name+(saved ? ' varsayılana döndü.' : ' sıfırlandı. Kayıt bekliyor.');
          fb.select(); pending = null; render();
          slots.children[i].querySelector('.board-select').focus();
        }},'Sıfırla'));
      const edit = btn('✎',()=>{
        const input = h('input.input',{value:store.boardName(i),placeholder:name,maxLength:28,'aria-label':'Pano adı'});
        const save = () => {store.renameBoard(i,input.value); render();};
        input.onkeydown = e=>{if(e.key==='Enter') save();};
        slots.children[i].replaceChildren(input,btn('Kaydet',save),btn('Vazgeç',render,'ghost'));
        input.focus(); input.select();
      },'ghost');
      edit.setAttribute('aria-label',name+' · Adını değiştir');
      edit.classList.add('board-rename');
      return h('div.board-slot'+(active?'.selected':''),select,edit,reset);
    }));
  }
  render();
  const presets = h('div.board-presets',TEMPLATES.map(t => h('button.set-link',{
    type:'button',title:t.desc,'aria-label':t.name+' · '+t.desc,
    onclick:() => { fb.select(); backThen(() => useTemplate(t.k)); }
  },tplIcon(t),h('span.set-t',h('b',t.name)))));
  s.body.append(slots,status,h('h3','Hazır şablonlar'),
    h('p.board-status','Yalnızca seçili panoya uygulanır.'),presets);
}

// About, release notes and legal texts in one sheet with three tabs.
function openAbout(tab = 'about') {
  const s = sheet({ title: 'Hakkında', detent: 'full', cls: 'about' });
  const pane = h('div.ab-pane');
  // js/about.js (release notes, legal texts) is loaded only here
  const show = k => import('./about.js').then(m => { pane.replaceChildren(k === 'notes' ? m.notesPane() : k === 'legal' ? m.legalPane() : m.aboutPane({ count: available.size })); s.body.scrollTop = 0; });
  s.body.append(segmented([['about', 'Hakkında'], ['notes', 'Sürüm notları'], ['legal', 'Yasal']], tab, v => show(v)).el, pane);
  show(tab);
}

// Layout backup: a small JSON file with the cube layout and settings (optionally every tool's data).
function openDeviceReset(){
  const s=sheet({title:'Cihaz verilerini sil',detent:'tall'});
  const status=h('p.note',{'aria-live':'polite'});
  let pending=false;
  const erase=holdButton('Silmek için 2 saniye basılı tut',async()=>{
    if(pending || !erase.isConnected || document.hidden)return;
    pending=true;
    if(!await ask('Tüm yerel kayıtlar ve PDF taslakları kalıcı olarak silinsin mi? Bu işlem geri alınamaz.','Evet, cihazdan sil')){
      pending=false;return;
    }
    erase.disabled=true;status.textContent='Siliniyor…';
    try{
      await eraseDeviceData();
      location.replace(location.pathname);
    }catch{
      status.textContent='Silme tamamlanamadı. Diğer Toolest sekmelerini kapatıp tekrar dene.';
      pending=false;erase.disabled=false;
    }
  },{ms:2000});
  s.body.append(h('p','Panolar, ayarlar, notlar, listeler, oyun kayıtları, zamanlayıcılar ve PDF taslakları bu cihazdan silinir.'),
    h('p.note','İndirdiğin dosyalar ve çevrimiçi yedekler korunur. PDF taslaklarını ayrı olarak dışa aktar.'),
    btn('Önce yedek al',()=>backThen(openBackup),'ghost'),erase,status);
}

const MAX_BACKUP = 5 * 1048576;
const MAX_RECOVERY = 32 * 1048576;
const singleRecord = data => data.kind==='tool-backup' && Object.keys(data.tools || {}).length===1;
const backupSize = data => new Blob([JSON.stringify(data)]).size;
const formatSize = n => n < 1048576 ? Math.ceil(n/1024)+' KB' : (n/1048576).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MB';
const toolName = k => ({_app:'Uygulama tercihleri',_global:'Ortak konum'}[k] || toolById[k.split('@')[0]]?.name || k) + (k.includes('@')?' · '+k.slice(-5):'');
async function saveBackupFile(data){
  const name = 'toolest-'+(data.kind==='tool-backup'?'araclar':'duzen')+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
  const f = new File([JSON.stringify(data)],name,{type:'application/json'});
  if(f.size>MAX_BACKUP && !singleRecord(data))return openRecovery(data);
  if (!IN_APP && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({files:[f],title:'Toolest yedeği'});return; }
    catch(e){if(e.name==='AbortError')return;}
  }
  if(await download(f,name)==='downloaded')toast('Yedek indirildi');
}
function openRecovery(data){
  const s=sheet({title:'Verileri kurtar',detent:'full',cls:'recovery-parts'});
  const {tools={},...boards}=data;
  const entries=Object.entries(store.checkBackup(data).tools || {}).filter(([,v])=>Object.keys(v).length)
    .map(([k,v])=>[k,v,backupSize(v)]).sort((a,b)=>b[2]-a[2]);
  const selected={};
  const bundle={app:'Toolest',kind:'tool-backup',v:3,appVersion:VERSION,date:data.date,tools:selected};
  const save=btn('Seçilenleri kaydet',()=>saveBackupFile(bundle),'primary');
  const info=h('p.note',{'aria-live':'polite'});
  const update=()=>{
    const size=backupSize(bundle),count=Object.keys(selected).length;
    const limit=singleRecord(bundle)?MAX_RECOVERY:MAX_BACKUP;
    info.textContent=count ? count+' seçim · '+formatSize(size)+(size>limit ? (count===1?' · Kurtarma sınırı 32 MB.':' · Daha az araç seç.') : size>MAX_BACKUP?' · Büyük kayıt, geri yüklemek için yeterli cihaz alanı gerekir.':'') : 'Araç kayıtlarını ayrı dosyalara kaydetmek için seçim yap.';
    save.disabled=!count || size>limit;
  };
  s.body.append(h('p.note','Toplam '+formatSize(backupSize(data))+' · Birden çok kayıt için sınır 5 MB. Yedeklerin kişisel bilgiler içerebilir.'));
  if(data.kind==='layout-backup' && backupSize(boards)<=MAX_BACKUP)
    s.body.append(btn('Panoları ve ayarları kaydet · '+formatSize(backupSize(boards)),()=>saveBackupFile(boards)));
  const list=h('div.recovery-list');
  for(const [k,v,bytes] of entries){
    const t=toggle(toolName(k)+' · '+formatSize(bytes),false,on=>{
      if(on)selected[k]=v; else delete selected[k];
      update();
    });
    list.append(t.el);
  }
  if(entries.length)s.body.append(info,save,list);
  update();
}

function openBackup() {
  const s = sheet({ title: english?'Local backup':'Yerel yedek', detent: 'tall', cls: 'backup' });
  let withTools = false;
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  const size=h('p.note',{'aria-live':'polite'});
  const updateSize=()=>size.textContent='Dosya boyutu: '+formatSize(backupSize(store.exportState(withTools,VERSION)));
  const doExport=()=>saveBackupFile(store.exportState(withTools,VERSION));
  updateSize();
  const reload = () => { store.layout = sanitize(store.layout); board.page = 0; board.first = true; board.render(); applyTheme(); cubesChanged(); };
  const undoTo = snap => {
    try {
      const finish=checkLocalChange();
      store.restore(snap); finish(); reload(); fb.drop();
      toast(metadata()?.localImport?'Geri alındı. Bulut yedeği korunuyor.':'İçe aktarma geri alındı');
    } catch(e){ toast(e.message); }
  };
  const day = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  // reading a file only shows what it holds; nothing changes until the user picks how to bring it in
  const preview = h('div.bk-preview'); preview.hidden = true;
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; file.value = ''; if (!f) return;
    preview.hidden = true;
    try {
      if (f.size > MAX_RECOVERY) throw new Error('Dosya 32 MB kurtarma sınırını aşıyor.');
      let o; try { o = JSON.parse(await f.text()); } catch { throw new Error('Dosya okunamadı: geçerli bir JSON değil.'); }
      const { summary: m, onlyTools, tools } = store.checkBackup(o);
      if(f.size>MAX_BACKUP && !singleRecord(o))return openRecovery(o);
      const when = m.date ? day(m.date) : 'tarihi bilinmiyor';
      let mode = 'replace';
      const what = h('p.note');
      const say = () => {
        const p = store.planImport(o, mode), n = k => k.length;
        const parts = mode === 'replace'
          ? [p.c.boards ? 'Üç kişisel pano ve ayarlar yedektekiyle değişir.' : 'Seçili pano ve ayarların yedektekiyle değişir.', n(p.overwrite) && `${n(p.overwrite)} aracın bu cihazdaki verisi yedektekiyle değişir.`, n(p.fill) && `${n(p.fill)} araca veri gelir.`]
          : ['Kartlar seçili panoya eklenir. Diğer panolar ve ayarlar korunur.', n(p.newCubes) ? `Panoda olmayan ${n(p.newCubes)} kart yeni sayfalara eklenir.` : 'Yedekteki bütün kartlar zaten panoda.',
            n(p.fill) && `Verisi bu cihazda olmayan ${n(p.fill)} araca veri gelir.`, n(p.keep) && `${n(p.keep)} aracın bu cihazdaki verisi olduğu gibi kalır.`];
        if(onlyTools){
          parts[0]='Panolar ve ayarlar korunur. Araç kayıtları: '+Object.keys(tools).map(toolName).join(', ')+'.';
          if(mode==='merge')parts[1]='';
        }
        what.textContent = parts.filter(Boolean).join(' ');
        what.append(h('br'), 'İçe aktardıktan sonra geri alabilirsin.');
        if(!onlyTools && metadata()?.auto)what.append(h('br'),'Düzen değişirse otomatik yedekleme duraklar. Bulutu güncellemek için Şimdi yedekle’yi seç.');
      };
      preview.replaceChildren(
        h('p', h('b', f.name), h('br'), onlyTools ? when+' · Araç yedeği' : `${when} · ${m.pages} sayfa · ${m.cubes} kart${m.tools ? ` · ${m.tools} aracın verisi` : ''}${m.appVersion ? ` · Toolest ${m.appVersion}` : ''}`),
        segmented([['replace', 'Yedekle değiştir'], ['merge', onlyTools?'Eksikleri ekle':'Birleştir']], mode, v => { mode = v; say(); }).el,
        what,
        h('div.group.row2', btn('Vazgeç', () => { preview.hidden = true; }), btn('İçe aktar', () => {
          try {
            const finish=checkLocalChange();
            const keys=onlyTools && mode==='merge' ? store.planImport(o,mode).fill : Object.keys(tools || {});
            const snap = store.snapshot(onlyTools ? keys : !!o.tools);
            const p = store.importState(o, mode);
            if(!flush()){
              store.restore(snap);flush();
              throw new Error('Yeterli alan yok. Daha az araç seç veya cihazda yer aç.');
            }
            finish();
            reload(); fb.thock(); back();
            toast(onlyTools?'Araç kayıtları aktarıldı':mode === 'merge' ? (p.newCubes.length ? `${p.newCubes.length} kart eklendi` : 'Yedek birleştirildi') : 'Düzen geri yüklendi', 6000, { label: 'Geri al', run: () => undoTo(snap) });
          } catch (e) { fb.error && fb.error(); toast(e.message || 'İçe aktarılamadı'); }
        }, 'primary')));
      say(); preview.hidden = false;
      preview.scrollIntoView({block:'nearest'});
    } catch (e) { fb.error && fb.error(); toast(e.message || 'Dosya okunamadı'); }
  });
  const last = store.lastSnapshot();
  s.body.append(
    h('p.note', 'Üç pano ve ayarların dosyaya kaydedilir. Hesabın ve oturumun dosyaya eklenmez.'),
    toggle('Araç verilerini de ekle (notlar, listeler, zamanlayıcılar)', false, v => { withTools = v; updateSize(); }).el,
    size,
    btn('Panoları ve araçları ayrı kaydet',()=>openRecovery(store.exportState(true,VERSION)),'ghost'),
    h('div.group.row2', btn('Dışa aktar', doExport, 'primary'), btn('İçe aktar', () => file.click())),
    preview,
    last ? h('div.group', btn(`Son içe aktarmayı geri al (${day(new Date(last.date))} öncesine dön)`, () => { undoTo(last); back(); })) : null,
    file);
}

// Usage statistics: counted on this device only.
function openStats() {
  const s = sheet({ title: 'Kullanım istatistikleri', detent: 'full', cls: 'stats' });
  const render = () => {
    const d = stats.read(), dur = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`; };
    const tile = (v, l) => h('div.st-tile', h('b', v), h('small', l));
    const since = new Date(d.first).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const used = d.tools.filter(t => available.has(t.id)).length;
    // top tools: one series, bars by time, value labels in text ink
    const top8 = d.tools.filter(t => toolById[t.id]).slice(0, 8), maxMs = Math.max(1, ...top8.map(t => t.ms));
    const bars = top8.length ? h('div.st-bars', top8.map(t => h('div.st-bar', { title: `${toolById[t.id].name}: ${t.n} kez, ${dur(t.ms)}` },
      h('span.st-name', toolById[t.id].name), h('span.st-track', h('i', { style: { width: Math.max(2, t.ms / maxMs * 100) + '%' } })), h('span.st-val', dur(t.ms))))) : h('p.note', 'Henüz bir araç açmadın.');
    // when: opens by hour of day
    const maxH = Math.max(1, ...d.hours);
    const hours = h('div.st-cols', { role: 'img', 'aria-label': 'Saatlere göre açılış sayısı' }, d.hours.map((n, i) => h(n ? 'i' : 'i.zero', { title: `${String(i).padStart(2, '0')}:00 · ${n} açılış`, style: { height: Math.max(n ? 4 : 1, n / maxH * 100) + '%' } })));
    const maxD = Math.max(1, ...d.last30.map(x => x.n));
    const days = h('div.st-cols.days', { role: 'img', 'aria-label': 'Son 30 günde kullanım' }, d.last30.map(x => h(x.n ? 'i' : 'i.zero', { title: `${x.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · ${x.n}`, style: { height: Math.max(x.n ? 4 : 1, x.n / maxD * 100) + '%' } })));
    s.body.replaceChildren(
      h('div.st-tiles', tile(d.opens, 'araç açılışı'), tile(dur(d.time), 'araçlarda geçen süre'), tile(`${used}/${available.size}`, 'denenen araç'), tile(d.activeDays, 'aktif gün'), tile(d.streak, 'günlük seri'), tile(d.shares, 'paylaşılan kart')),
      h('div.group', h('div.group-l', 'En çok kullandıkların'), bars),
      h('div.group', h('div.group-l', 'Günün saatleri'), hours, h('div.st-axis', h('span', '00'), h('span', '06'), h('span', '12'), h('span', '18'), h('span', '23'))),
      h('div.group', h('div.group-l', 'Son 30 gün'), days, h('div.st-axis', h('span', d.last30[0].date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })), h('span', 'bugün'))),
      h('p.note', `${since} tarihinden beri, yalnızca bu cihazda sayılıyor. İstatistiklerin paylaşılmaz.`),
      holdButton('Basılı tut: istatistikleri sıfırla', () => { stats.reset(); render(); toast('İstatistikler sıfırlandı'); }));
  };
  render();
}

// ——— theme ———
// A theme is a set of colours (css/app.css, html[data-skin]); data-theme says only whether it is light or dark.
const SKINS = { light: { name: 'Minimal', bg: '#ebebed', card: '#f6f6f7', acc: '#3B82F6', dark: false }, obsidian: { name: 'Obsidyen', bg: '#16181e', card: '#1b1d22', acc: '#22C3EE', dark: true }, field: { name: 'Saha', bg: '#33362a', card: '#4a4e3a', acc: '#F2A93B', dark: true } };
function applyTheme() {
  const S = store.settings, root = document.documentElement, skin = SKINS[S.theme] ? S.theme : 'obsidian', k = SKINS[skin], theme = k.dark ? 'dark' : 'light';
  root.dataset.skin = skin; root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', k.bg);
  document.querySelector('meta[name="color-scheme"]').setAttribute('content', theme);
  for (const v of ['--accent', '--accent-ink', '--accent-fill', '--accent-text']) root.style.removeProperty(v);
  tv && tv.retheme && tv.retheme();
  applyEasingVars();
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
  if (e.target.closest?.('dialog')) return;
  if(document.querySelector('dialog.tool-question[open]'))return;
  if (e.key === 'Escape' && layers.length) { e.preventDefault(); back(); }
  // ← → turn the cube pages on the home screen
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !layers.length && !tv.isOpen && board && !board.edit && !e.target.closest('input, textarea, select, [contenteditable]')) {
    const n = board.page + (e.key === 'ArrowRight' ? 1 : -1); if (n >= 0 && n < board.count) { e.preventDefault(); board.goPage(n); hintSeen('pages'); }
  }
  if (top()?.kind === 'guide') return;
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && document.activeElement === document.body)) { e.preventDefault(); if (!tv.isOpen) openAppLibrary({ focus: true }); }
});

boot();
