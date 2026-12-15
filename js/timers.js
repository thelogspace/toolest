// Timers outside their tools. The stopwatch (01.01), countdown (01.02) and Pomodoro (01.03) keep
// their state in the store as deadlines (Date.now based), so a cube face can show them live and
// start / pause them in place, and an alarm still rings when the tool itself is closed.
import { store } from './store.js';
import { fb } from './feedback.js';
import { toast } from './ui.js';

const S = id => store.tool(id);

export const stopwatch = {
  st: () => S('01.01').get('st', { running: false, t0: 0, acc: 0, laps: [] }),
  elapsed() { const st = this.st(); return st.acc + (st.running ? Date.now() - st.t0 : 0); },
  toggle() {
    const st = { ...this.st() };
    if (st.running) { st.acc += Date.now() - st.t0; st.running = false; } else { st.t0 = Date.now(); st.running = true; }
    S('01.01').set('st', st); return st.running;
  },
};

// countdown & pomodoro share the deadline record { running, deadline, remaining, total }
const rec = id => S(id).get('timer', { running: false, deadline: 0, remaining: 0, total: 0 });
const remaining = st => st.running ? Math.max(0, st.deadline - Date.now()) : st.remaining;
function start(id, st, ms) {
  st = { ...st };
  if (ms != null) { st.total = ms; st.remaining = ms; }
  if (st.remaining <= 0) return st;
  st.deadline = Date.now() + st.remaining; st.running = true; S(id).set('timer', st); fb.askNotify && fb.askNotify();
  return st;
}
function pause(id, st) { st = { ...st, remaining: remaining(st), running: false }; S(id).set('timer', st); return st; }

export const countdown = {
  st: () => rec('01.02'),
  remaining() { return remaining(this.st()); },
  busy() { const st = this.st(); return st.running || (st.remaining > 0 && st.remaining < st.total); },
  toggle() {
    const st = this.st();
    if (st.running) return pause('01.02', st).running;
    if (st.remaining > 0 && st.remaining < st.total) return start('01.02', st).running;
    return start('01.02', st, S('01.02').get('last', 300) * 1000).running;
  },
};

const POMO_CFG = { focus: 25, short: 5, long: 15, every: 4, auto: true };
export const pomodoro = {
  st: () => rec('01.03'),
  cfg: () => ({ ...POMO_CFG, ...S('01.03').get('cfg', {}) }),
  phase: () => S('01.03').get('ph', { phase: 'focus', done: 0 }),
  remaining() { return remaining(this.st()); },
  toggle() {
    const st = this.st();
    if (st.running) return pause('01.03', st).running;
    if (st.remaining > 0) return start('01.03', st).running;
    const ph = this.phase();
    return start('01.03', st, this.cfg()[ph.phase] * 60000).running;
  },
};

// Called every second by the app. Skips the tool that is open (it runs its own engine).
export function checkTimers(openId) {
  const now = Date.now();
  if (openId !== '01.02') {
    const st = rec('01.02');
    if (st.running && now >= st.deadline) {
      S('01.02').set('timer', { ...st, running: false, remaining: 0 });
      fb.alarm(); fb.notify('Uselessless', 'Geri sayım tamamlandı'); toast('Geri sayım bitti');
    }
  }
  if (openId !== '01.03') {
    const st = rec('01.03');
    if (st.running && now >= st.deadline) {
      const cfg = pomodoro.cfg(), ph = { ...pomodoro.phase() };
      if (ph.phase === 'focus') { ph.done++; ph.phase = ph.done % cfg.every === 0 ? 'long' : 'short'; } else ph.phase = 'focus';
      S('01.03').set('ph', ph);
      const total = cfg[ph.phase] * 60000, next = { running: false, deadline: 0, remaining: total, total };
      if (cfg.auto) { next.running = true; next.deadline = now + total; }
      S('01.03').set('timer', next);
      fb.alarm(2);
      const msg = ph.phase === 'focus' ? 'Mola bitti — odak zamanı' : 'Harika iş! Mola zamanı';
      fb.notify('Pomodoro', msg); toast(msg);
    }
  }
}
