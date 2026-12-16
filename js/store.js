// Local-only persistence. No account, no server.
const KEY = 'uselessless.v1';
const SETTINGS = {
  volume: 0.7,          // 0 = sound off
  haptic: 2,            // 0 off · 1 light · 2 medium · 3 strong
  style: 'aura',        // cube material: aura · graphite · color · porcelain
  accent: '#0A84FF',
  depth: 0.5,           // cube depth as a fraction of its width
  persp: 0.5,           // perspective strength
  feel: 'tok',          // motion preset: soft · tok · snappy
  parallax: true,       // faces slide over their sides with device tilt / pointer
  live: true,           // live cube faces
  theme: 'dark',        // dark (default) · light · system
};
const defaults = { settings: SETTINGS, layout: null, recents: [], tools: {}, v: 2 };

let state;
try { state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
catch { state = structuredClone(defaults); }
// v1 → v2 migration: boolean haptic/sound, galaxy settings dropped.
const old = state.settings || {};
state.settings = { ...SETTINGS, ...old };
if (typeof old.haptic === 'boolean') state.settings.haptic = old.haptic ? 2 : 0;
if (old.sound === false && old.volume == null) state.settings.volume = 0;
for (const k of ['sound', 'warp', 'quality', 'motion']) delete state.settings[k];
delete state.discovered; delete state.introSeen;
// 2.1: new default look (Aura) and parallax on — applied once, later choices are kept
if (!state.settings.m21) { if (state.settings.style === 'graphite') state.settings.style = 'aura'; state.settings.parallax = true; state.settings.m21 = true; }

let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota / private mode */ } }, 120);
}
const listeners = new Set();

export const store = {
  get settings() { return state.settings; },
  setSetting(k, v) { state.settings[k] = v; save(); listeners.forEach(fn => fn(k, v)); },
  onSetting(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // layout: array of pages; page = array of 8 slots; slot = null | { id, color? }
  get layout() { return state.layout; },
  set layout(v) { state.layout = v; save(); },
  saveLayout() { save(); },
  pinned() { return [...new Set((state.layout || []).flat().filter(Boolean).map(s => s.id))]; },

  // kept for tools that read favourites (13.03 dashboard): favourites = tools on the cube screen
  get favorites() { return store.pinned(); },
  isFav: id => store.pinned().includes(id),

  visit(id) { state.recents = [id, ...state.recents.filter(x => x !== id)].slice(0, 12); save(); },
  get recents() { return state.recents; },

  // backup: layout + settings, optionally every tool's data (usage statistics stay on the device)
  exportState(withTools = false) {
    const tools = withTools ? Object.fromEntries(Object.entries(state.tools).filter(([k]) => k !== '_stats')) : undefined;
    return { app: 'Toolest', kind: 'layout-backup', v: 1, date: new Date().toISOString(), settings: state.settings, layout: state.layout, ...(tools ? { tools } : {}) };
  },
  importState(o) {
    if (!o || o.kind !== 'layout-backup' || !Array.isArray(o.layout)) throw new Error('Bu bir Toolest düzen yedeği değil.');
    state.layout = o.layout;
    if (o.settings && typeof o.settings === 'object') state.settings = { ...SETTINGS, ...state.settings, ...o.settings };
    if (o.tools && typeof o.tools === 'object') for (const [k, v] of Object.entries(o.tools)) if (k !== '_stats' && v && typeof v === 'object') state.tools[k] = v;
    save(); listeners.forEach(fn => fn('*'));
  },

  // per-tool data bucket
  tool(id) {
    return {
      get: (k, d) => (state.tools[id] && k in state.tools[id]) ? state.tools[id][k] : d,
      set: (k, v) => { (state.tools[id] ||= {})[k] = v; save(); },
    };
  },
};
