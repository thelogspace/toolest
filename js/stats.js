// Usage statistics, kept on this device only (nothing is sent anywhere):
// launches, active days, and per tool how often and how long it was open, plus opens by hour of day.
// Time in a tool counts only while the page is visible, and one sitting counts at most 3 hours.
import { store } from './store.js';

const B = store.tool('_stats');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MAX_SIT = 3 * 3600e3;
let cur = null;   // { id, since: ms | null (hidden), acc }

function touchDay() {
  const days = B.get('days', {}), k = dayKey();
  days[k] = (days[k] || 0) + 1;
  const keys = Object.keys(days); if (keys.length > 400) keys.sort().slice(0, keys.length - 400).forEach(x => delete days[x]);
  B.set('days', days);
}
function flush() {
  if (!cur) return;
  const now = Date.now(); if (cur.since) { cur.acc += now - cur.since; cur.since = now; }
  const add = Math.min(MAX_SIT, cur.acc); cur.acc = 0;
  if (add < 500) return;
  const tools = B.get('tools', {}), t = tools[cur.id] || [0, 0, 0];
  t[1] += add; tools[cur.id] = t; B.set('tools', tools);
}

export const stats = {
  launch() {
    if (!B.get('first')) B.set('first', Date.now());
    B.set('launches', B.get('launches', 0) + 1); touchDay();
    document.addEventListener('visibilitychange', () => {
      if (!cur) return;
      if (document.hidden) { flush(); cur.since = null; } else cur.since = Date.now();
    });
    addEventListener('pagehide', flush);
  },
  open(id) {
    this.close();
    const tools = B.get('tools', {}), t = tools[id] || [0, 0, 0];
    t[0]++; t[2] = Date.now(); tools[id] = t; B.set('tools', tools);
    const hours = B.get('hours', Array(24).fill(0)); hours[new Date().getHours()]++; B.set('hours', hours);
    touchDay();
    cur = { id, since: document.hidden ? null : Date.now(), acc: 0 };
  },
  close() { flush(); cur = null; },
  share() { B.set('shares', B.get('shares', 0) + 1); },
  reset() { flush(); for (const k of ['first', 'launches', 'days', 'tools', 'hours', 'shares']) B.set(k, undefined); B.set('first', Date.now()); cur = cur && { ...cur, acc: 0 }; },
  // a snapshot for the statistics screen
  read() {
    flush();
    const tools = B.get('tools', {}), days = B.get('days', {});
    const list = Object.entries(tools).map(([id, [n, ms, last]]) => ({ id, n, ms, last })).sort((a, b) => b.ms - a.ms || b.n - a.n);
    // current streak: consecutive days with use, ending today (or yesterday if today has none yet)
    let streak = 0; const d = new Date(); if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (days[dayKey(d)]) { streak++; d.setDate(d.getDate() - 1); }
    const last30 = Array.from({ length: 30 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 29 + i); return { key: dayKey(x), date: x, n: days[dayKey(x)] || 0 }; });
    return {
      first: B.get('first', Date.now()), launches: B.get('launches', 0), shares: B.get('shares', 0),
      activeDays: Object.keys(days).length, streak, last30,
      opens: list.reduce((s, t) => s + t.n, 0), time: list.reduce((s, t) => s + t.ms, 0),
      tools: list, hours: B.get('hours', Array(24).fill(0)),
    };
  },
};
