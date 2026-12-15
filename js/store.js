// Local-only persistence. No account, no server.
const KEY = 'uselessless.v1';
const defaults = {
  settings: { sound: true, haptic: true, warp: 'legendary', quality: 'auto', motion: 'system' },
  favorites: [], recents: [], discovered: [], tools: {}, introSeen: false,
};

let state;
try { state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
catch { state = structuredClone(defaults); }
state.settings = { ...defaults.settings, ...state.settings };

let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota / private mode */ }
  }, 120);
}

export const store = {
  get settings() { return state.settings; },
  setSetting(k, v) { state.settings[k] = v; save(); },
  get introSeen() { return state.introSeen; },
  set introSeen(v) { state.introSeen = v; save(); },

  isFav: id => state.favorites.includes(id),
  toggleFav(id) {
    const i = state.favorites.indexOf(id);
    i >= 0 ? state.favorites.splice(i, 1) : state.favorites.unshift(id);
    save(); return i < 0;
  },
  get favorites() { return state.favorites; },

  visit(id) {
    state.recents = [id, ...state.recents.filter(x => x !== id)].slice(0, 12);
    if (!state.discovered.includes(id)) state.discovered.push(id);
    save();
  },
  get recents() { return state.recents; },
  get discovered() { return state.discovered; },
  resetDiscovery() { state.discovered = []; state.recents = []; save(); },

  // per-tool data bucket
  tool(id) {
    return {
      get: (k, d) => (state.tools[id] && k in state.tools[id]) ? state.tools[id][k] : d,
      set: (k, v) => { (state.tools[id] ||= {})[k] = v; save(); },
    };
  },
};
