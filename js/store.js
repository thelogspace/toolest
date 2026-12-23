// Local-only persistence. No account, no server.
import {firebaseConfig} from './firebase-config.js';
import { MERGED } from './registry.js';
const KEY = 'uselessless.v1';
const SETTINGS = {
  volume: 0.7,          // 0 = sound off
  haptic: 2,            // 0 off · 1 light · 2 medium · 3 strong
  style: 'aura',        // cube material: aura · graphite · color · porcelain
  accent: '#0A84FF',
  persp: 0.5,           // perspective strength
  feel: 'tok',          // motion preset: soft · tok · snappy
  live: true,           // live cube faces
  theme: 'obsidian',    // obsidian (default) · light (Minimal) · field (Saha): the theme changes colours only
};
const BACKUP_V = 3;
const isBoard = i => Number.isInteger(i) && i >= 0 && i < 3;
// The current layout is the single source of truth for the selected slot.
// Older installations already have it, so slot 1 needs no data migration.
function readBoards(source) {
  const activeBoard = isBoard(source.activeBoard) ? source.activeBoard : 0;
  const otherBoards = [0,1,2].map(i => {
    const saved = source.otherBoards?.[i];
    return i !== activeBoard && Array.isArray(saved) ? saved : null;
  });
  const boardNames = [0,1,2].map(i=>typeof source.boardNames?.[i]==='string' ? source.boardNames[i].trim().slice(0,28) : '');
  return {activeBoard,otherBoards,boardNames};
}
export function shortcut(s) {
  const custom = typeof s.instance==='string' && /^[0-9a-f]{24}$/.test(s.instance) &&
    ['01.02','01.04','01.10','04.03','13.04','13.05'].includes(s.id) &&
    typeof s.label==='string' ? {instance:s.instance,label:s.label.slice(0,40)} : {};
  return typeof s.tab === 'string' && /^[a-zA-Z0-9_-]{1,32}$/.test(s.tab) &&
    typeof s.label === 'string' && s.label.length <= 60 ? {...custom,tab:s.tab,label:s.label} : custom;
}
const defaults = { settings: SETTINGS, layout: null, recents: [], tools: {}, v: 2 };

let state, unreadable = false;
export const firstLaunch = (()=>{try{return localStorage.getItem(KEY)===null;}catch{return false;}})();
try { state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
catch { unreadable = true; state = structuredClone(defaults); }
// v1 → v2 migration: boolean haptic/sound, galaxy settings dropped.
const old = state.settings || {};
state.settings = { ...SETTINGS, ...old };
if (typeof old.haptic === 'boolean') state.settings.haptic = old.haptic ? 2 : 0;
if (old.sound === false && old.volume == null) state.settings.volume = 0;
for (const k of ['sound', 'warp', 'quality', 'motion']) delete state.settings[k];
delete state.discovered; delete state.introSeen;
// 2.1: new default look (Aura) — applied once, later choices are kept
if (!state.settings.m21) { if (state.settings.style === 'graphite') state.settings.style = 'aura'; state.settings.m21 = true; }

// 1.0.34: one look, three colour themes; the old dark/system become Obsidyen, light stays light
if (!['light', 'obsidian', 'field'].includes(state.settings.theme)) state.settings.theme = state.settings.theme === 'light' ? 'light' : 'obsidian';

// 1.0.36: some tools merged into others. A retired id's cube becomes the new tool's cube (or goes, when that
// tool is already on the board); recents follow; the old calculators' history and VAT rate come along.
function follow(layout) {
  if (!Array.isArray(layout)) return layout;
  const seen = new Set(layout.flat().filter(s => s && !MERGED[s.id]).map(s => s.id));
  return layout.map(pg => Array.isArray(pg) ? pg.map(s => { if (!s || !MERGED[s.id]) return s; const to = MERGED[s.id][0]; if (seen.has(to)) return null; seen.add(to); return { ...s, id: to }; }) : pg);
}
state.layout = follow(state.layout);
Object.assign(state,readBoards(state));
state.recents = [...new Set((state.recents || []).map(id => MERGED[id] ? MERGED[id][0] : id))];
{
  const T = state.tools || (state.tools = {}), to = id => (T[id] ||= {});
  const sci = T['04.02'];
  if (sci) { const a = to('04.01'); a.hist = [...(a.hist || []), ...(sci.hist || [])].slice(0, 12); if (!('deg' in a) && 'deg' in sci) a.deg = sci.deg; }
  const vat = T['04.05'];
  if (vat) { const b = to('04.03'); if (!('rate' in b) && 'rate' in vat) b.rate = vat.rate; if (!('vat' in b) && vat.mode) b.vat = vat.mode; }
  const pink = T['03.09'];
  if (pink && !T['03.08'] && pink.vol != null) to('03.08').vol = pink.vol;
  // 1.0.70: Desibel tahmini (03.01) became the Seviye view of Ses analizörü (03.02); its calibration comes along
  const db = T['03.01'];
  if (db && db.cal != null && !(T['03.02'] && 'cal' in T['03.02'])) to('03.02').cal = db.cal;
  // the first merges (1.0.36) copied what mattered above; later merges keep each old tool's data (it runs as a tab)
  for (const id of ['07.01', '07.02', '07.03', '02.04', '02.07', '03.09', '04.02', '04.04', '04.05']) delete T[id];
}
delete state.settings.depth; delete state.settings.parallax;   // 1.0.40: no parallax

let saveTimer = 0, dirty = false, failed = false, erased = false;
function stopSaving() {
  erased = true; dirty = false; clearTimeout(saveTimer);
}
addEventListener('storage',e=>{
  if(e.key===KEY && e.newValue===null && !erased){ stopSaving(); location.reload(); }
});
export async function eraseDeviceData() {
  if (globalThis.indexedDB) await new Promise((resolve,reject)=>{
    const req=indexedDB.deleteDatabase('toolest-pdf');
    req.onsuccess=resolve;
    req.onerror=()=>reject(req.error);
  });
  await globalThis.ToolestDevice?.clearTimers?.();
  localStorage.removeItem('toolest.cloud.v1');
  localStorage.removeItem('firebase:authUser:'+firebaseConfig.apiKey+':toolest');
  localStorage.removeItem(KEY+'.undo');
  localStorage.removeItem(KEY);
  stopSaving();
}
const saveListeners = new Set();
export function onSave(fn) {
  saveListeners.add(fn);
  fn(failed);
  return () => saveListeners.delete(fn);
}
export function flush() {
  clearTimeout(saveTimer);
  if (erased || !dirty) return !failed;
  const was = failed;
  try {
    // Never overwrite an existing record if startup could not read it.
    if (unreadable && localStorage.getItem(KEY) !== null) throw new Error('Unreadable local data');
    localStorage.setItem(KEY, JSON.stringify(state));
    unreadable = dirty = failed = false;
  }
  catch { failed = true; }
  if (failed !== was) saveListeners.forEach(fn => fn(failed));
  return !failed;
}
function save() {
  if (erased) return;
  dirty = true; clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 120);
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
const listeners = new Set();

export const store = {
  get unreadable() { return unreadable; },
  get settings() { return state.settings; },
  setSetting(k, v) { state.settings[k] = v; save(); listeners.forEach(fn => fn(k, v)); },
  onSetting(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // layout: array of pages; page = array of 8 slots; slot = null | { id, color? }
  get layout() { return state.layout; },
  set layout(v) { state.layout = v; save(); },
  saveLayout() { save(); },
  get activeBoard() { return state.activeBoard; },
  boardName(i) { return state.boardNames[i]; },
  renameBoard(i,name) { state.boardNames[i] = name.trim().slice(0,28); save(); },
  copyTool(source,key,overrides) {
    const data = structuredClone(state.tools[source] || {});
    delete data.timer;
    state.tools[key] = {...data,...overrides};
    save();
  },
  personal(id) {
    return Object.entries(state.tools).filter(([k,v])=>k.startsWith(id+'@') && v.cardName)
      .map(([k,v])=>({instance:k.split('@')[1],label:v.cardName,...(v.cardTab ? {tab:v.cardTab} : {})}));
  },
  timers() { return Object.keys(state.tools).filter(key=>key.startsWith('01.02@')); },
  boardAt(i) { return i === state.activeBoard ? state.layout : state.otherBoards[i]; },
  selectBoard(i) {
    if (!isBoard(i) || i === state.activeBoard) return;
    state.otherBoards[state.activeBoard] = state.layout;
    state.layout = state.otherBoards[i];
    state.otherBoards[i] = null;
    state.activeBoard = i;
    save();
  },
  resetBoard(i,layout) {
    if (!isBoard(i)) return;
    if (i === state.activeBoard) state.layout = layout;
    else state.otherBoards[i] = layout;
    save();
  },
  pinned() { return [...new Set((state.layout || []).flat().filter(Boolean).map(s => s.id))]; },

  // kept for tools that read favourites (13.03 dashboard): favourites = tools on the cube screen
  get favorites() { return store.pinned(); },
  isFav: id => store.pinned().includes(id),

  visit(id) { state.recents = [id, ...state.recents.filter(x => x !== id)].slice(0, 12); save(); },
  get recents() { return state.recents; },
  setRecents(list) { state.recents = list.slice(0, 12); save(); },

  // backup: layout + settings, optionally every tool's data (usage statistics stay on the device).
  // v3 includes inactive boards. Older files still replace just the current board.
  exportState(withTools = false, appVersion = '') {
    const tools = withTools ? Object.fromEntries(Object.entries(state.tools).filter(([k]) => k !== '_stats')) : undefined;
    return { app: 'Toolest', kind: 'layout-backup', v: BACKUP_V, appVersion, date: new Date().toISOString(), settings: state.settings, layout: state.layout, ...readBoards(state), ...(tools ? { tools } : {}) };
  },
  // A backup file is checked before anything is replaced: its kind and version, the shape of every cube slot,
  // settings only of known names and types, tool data only under tool ids. Returns the cleaned copy + a summary.
  checkBackup(o) {
    const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
    const onlyTools = isObj(o) && o.kind === 'tool-backup' && o.v === 3 && isObj(o.tools);
    if (!onlyTools && (!isObj(o) || o.kind !== 'layout-backup' || !Array.isArray(o.layout))) throw new Error('Bu bir Toolest düzen yedeği değil.');
    if (o.v != null && !(typeof o.v === 'number' && o.v <= BACKUP_V)) throw new Error('Bu yedek daha yeni bir Toolest sürümüyle alınmış. Önce uygulamayı güncelle.');
    const parseLayout = pages => follow(pages.slice(0, 24).map(p => Array.isArray(p) ? p.slice(0, 8).map(s => isObj(s) && typeof s.id === 'string' && /^\d\d\.\d\d$/.test(s.id)
      ? { id: s.id, ...shortcut(s), ...(typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color) ? { color: s.color } : {}), ...(s.size === 'w' || s.size === 't' ? { size: s.size } : {}) } : null) : []));
    const layout = onlyTools ? [] : parseLayout(o.layout);
    const cubes = layout.flat().filter(Boolean).length;
    let boards = null;
    if (!onlyTools && o.v === 3) {
      if (!isBoard(o.activeBoard) || !Array.isArray(o.otherBoards) || o.otherBoards.length !== 3 ||
          o.otherBoards.some((pg,i) => pg !== null && (i === o.activeBoard || !Array.isArray(pg)))) {
        throw new Error('Yedekteki pano listesi geçersiz.');
      }
      boards = readBoards(o);
      boards.otherBoards = boards.otherBoards.map(pg => pg && parseLayout(pg));
    }
    if (!onlyTools && !cubes && !(boards && layout.length && o.layout.every(p => Array.isArray(p) && p.every(s => s === null)))) throw new Error('Yedekte hiç kart yok.');
    const settings = {};
    if (isObj(o.settings)) for (const [k, v] of Object.entries(o.settings)) if (k in SETTINGS && typeof v === typeof SETTINGS[k] && (typeof v !== 'string' || v.length < 40)) settings[k] = v;
    let tools = null;
    if (isObj(o.tools)) { tools = {}; for (const [k, v] of Object.entries(o.tools)) if (/^(\d\d\.\d\d(?:@[0-9a-f]{24})?|_global|_app)$/.test(k) && isObj(v)) tools[k] = v; }
    const date = typeof o.date === 'string' && !isNaN(Date.parse(o.date)) ? new Date(o.date) : null;
    const appVersion = typeof o.appVersion === 'string' && /^[\d.]{1,12}$/.test(o.appVersion) ? o.appVersion : null;
    if (onlyTools && !Object.keys(tools).length) throw new Error('Geçerli araç kaydı bulunamadı.');
    return { onlyTools, layout, boards, settings, tools, summary: { pages: layout.filter(p => p.some(Boolean)).length, cubes, tools: tools ? Object.keys(tools).filter(k => !k.startsWith('_')).length : 0, date, appVersion, v: o.v || 1 } };
  },
  // What an import would change, before anything is touched. replace: the backup's board, settings and (if
  // present) tool data win. merge: this board stays and the backup's cubes that are not on it follow on new
  // pages; settings stay; tool data comes in only for tools with nothing saved here.
  planImport(o, mode) {
    const key = s=>[s.id,s.tab,s.instance].join(':');
    const c = store.checkBackup(o), here = new Set((state.layout || []).flat().filter(Boolean).map(key));
    const has = k => state.tools[k] && Object.keys(state.tools[k]).length > 0;
    const incoming = c.tools ? Object.keys(c.tools).filter(k => c.onlyTools || !k.startsWith('_')) : [];
    const newCubes = [...new Map(c.layout.flat().filter(s => s && !here.has(key(s))).map(s => [key(s), s])).values()];
    return { c, mode, newCubes, overwrite: mode === 'replace' ? incoming.filter(has) : [], fill: incoming.filter(k => !has(k)), keep: mode === 'merge' ? incoming.filter(has) : [] };
  },
  importState(o, mode = 'replace') {
    const p = store.planImport(o, mode), { c } = p;
    if (c.onlyTools) {
      for (const [k,v] of Object.entries(c.tools)) {
        if (mode === 'replace' || !Object.keys(state.tools[k] || {}).length) state.tools[k] = v;
      }
    } else if (mode === 'merge') {
      const L = (state.layout || []).map(pg => pg.slice());
      while (L.length && !L[L.length - 1].some(Boolean)) L.pop();
      // new pages of 8 cells: a wide or tall cube takes two
      const cells = s => (s.size === 'w' || s.size === 't') ? 2 : 1;
      let pg = [], n = 0;
      const flush = () => { while (n < 8) { pg.push(null); n++; } L.push(pg); pg = []; n = 0; };
      for (const s of p.newCubes) { if (n + cells(s) > 8) flush(); pg.push(s); n += cells(s); }
      if (pg.length) flush();
      state.layout = L;
      if (c.tools) for (const k of Object.keys(c.tools)) if (!(state.tools[k] && Object.keys(state.tools[k]).length)) state.tools[k] = c.tools[k];
    } else {
      state.layout = c.layout;
      if (c.boards) Object.assign(state,c.boards);
      state.settings = { ...SETTINGS, ...state.settings, ...c.settings };
      if (c.tools) for (const [k, v] of Object.entries(c.tools)) state.tools[k] = v;
    }
    save(); listeners.forEach(fn => fn('*'));
    return p;
  },
  // The state just before an import, kept on this device so the import can be undone (also after a reload).
  snapshot(includeTools=true) {
    const keys=Array.isArray(includeTools) ? includeTools : null;
    const snap={date:new Date().toISOString(),layout:state.layout,...readBoards(state),settings:state.settings};
    if(keys) snap.toolChanges=Object.fromEntries(keys.map(k=>[k,state.tools[k] ?? null]));
    else if(includeTools) snap.tools=state.tools;
    try { localStorage.setItem(KEY + '.undo', JSON.stringify(snap)); }
    catch { localStorage.removeItem(KEY + '.undo'); }
    return structuredClone(snap);
  },
  lastSnapshot() { try { const s = JSON.parse(localStorage.getItem(KEY + '.undo') || 'null'); return s && Array.isArray(s.layout) ? s : null; } catch { return null; } },
  restore(snap) {
    if(snap.toolChanges){
      for(const [k,v] of Object.entries(snap.toolChanges)){
        if(v===null)delete state.tools[k]; else state.tools[k]=v;
      }
    }else{
      if (isBoard(snap.activeBoard)) Object.assign(state,readBoards(snap));
      state.layout = snap.layout; state.settings = { ...SETTINGS, ...snap.settings }; if (snap.tools) state.tools = snap.tools;
    }
    try { localStorage.removeItem(KEY + '.undo'); } catch {}
    save(); listeners.forEach(fn => fn('*'));
  },

  // drop one key from every tool's data (Settings › Konum › Konumu unut)
  forget(key) { for (const v of Object.values(state.tools)) if (v && typeof v === 'object') delete v[key]; save(); },

  // per-tool data bucket
  tool(id) {
    return {
      get: (k, d) => (state.tools[id] && k in state.tools[id]) ? state.tools[id][k] : d,
      set: (k, v) => { (state.tools[id] ||= {})[k] = v; save();
        const device=globalThis.ToolestDevice;
        if(device?.timer && v){
          if(k==='timer' && /^(01\.02(@.*)?|01\.03)$/.test(id)) device.timer(id,state.tools[id].silent?[]:[{...v,name:state.tools[id].cardName||(id==='01.03'?'Odak':'Geri sayım')}],state.settings.volume);
          if(id==='01.14' && k==='list') device.timer(id,v.filter(t=>t.tone!=='silent'),state.settings.volume);
          if(id==='01.13' && k==='hg') device.timer(id,[{...v,deadline:v.t+v.top*v.dur}],state.settings.volume);
        }
       },
    };
  },
};
