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
  setRecents(list) { state.recents = list.slice(0, 12); save(); },

  // backup: layout + settings, optionally every tool's data (usage statistics stay on the device)
  exportState(withTools = false) {
    const tools = withTools ? Object.fromEntries(Object.entries(state.tools).filter(([k]) => k !== '_stats')) : undefined;
    return { app: 'Toolest', kind: 'layout-backup', v: 1, date: new Date().toISOString(), settings: state.settings, layout: state.layout, ...(tools ? { tools } : {}) };
  },
  // A backup file is checked before anything is replaced: its kind and version, the shape of every cube slot,
  // settings only of known names and types, tool data only under tool ids. Returns the cleaned copy + a summary.
  checkBackup(o) {
    const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!isObj(o) || o.kind !== 'layout-backup' || !Array.isArray(o.layout)) throw new Error('Bu bir Toolest düzen yedeği değil.');
    if (o.v != null && !(typeof o.v === 'number' && o.v <= 1)) throw new Error('Bu yedek daha yeni bir Toolest sürümüyle alınmış. Önce uygulamayı güncelle.');
    const layout = o.layout.slice(0, 24).map(p => Array.isArray(p) ? p.slice(0, 8).map(s => isObj(s) && typeof s.id === 'string' && /^\d\d\.\d\d$/.test(s.id)
      ? { id: s.id, ...(typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color) ? { color: s.color } : {}) } : null) : []);
    const cubes = layout.flat().filter(Boolean).length;
    if (!cubes) throw new Error('Yedekte hiç küp yok.');
    const settings = {};
    if (isObj(o.settings)) for (const [k, v] of Object.entries(o.settings)) if (k in SETTINGS && typeof v === typeof SETTINGS[k] && (typeof v !== 'string' || v.length < 40)) settings[k] = v;
    let tools = null;
    if (isObj(o.tools)) { tools = {}; for (const [k, v] of Object.entries(o.tools)) if (/^(\d\d\.\d\d|_global|_app)$/.test(k) && isObj(v)) tools[k] = v; }
    const date = typeof o.date === 'string' && !isNaN(Date.parse(o.date)) ? new Date(o.date) : null;
    return { layout, settings, tools, summary: { pages: layout.filter(p => p.some(Boolean)).length, cubes, tools: tools ? Object.keys(tools).filter(k => !k.startsWith('_')).length : 0, date } };
  },
  importState(o) {
    const c = store.checkBackup(o);
    state.layout = c.layout;
    state.settings = { ...SETTINGS, ...state.settings, ...c.settings };
    if (c.tools) for (const [k, v] of Object.entries(c.tools)) state.tools[k] = v;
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
