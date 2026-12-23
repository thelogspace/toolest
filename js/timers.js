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

export function countdownFor(id) {
  return {
    st: () => rec(id),
    remaining() { return remaining(this.st()); },
    busy() { const st = this.st(); return st.running || (st.remaining > 0 && st.remaining < st.total); },
    toggle() {
      const st = this.st();
      if (st.running) return pause(id,st).running;
      if (st.remaining > 0 && st.remaining < st.total) return start(id,st).running;
      return start(id,st,S(id).get('last',300)*1000).running;
    },
  };
}
export const countdown = countdownFor('01.02');

const POMO_CFG = { focus: 25, short: 5, long: 15, every: 4, auto: true };
export function recordFocus(minutes) {
  const s=S('01.03');
  s.set('sessions',[{at:Date.now(),minutes},...s.get('sessions',[])].slice(0,100));
}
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

// Hourglass (01.13). Sand on top = time left. { dur, top (0…1 at time t), t, running, up (which bulb is up) }.
// Flipping turns what has fallen into what is left, like the real thing; pausing lays the glass on its side.
const HG = () => S('01.13').get('hg', { dur: 180000, top: 1, t: 0, running: false, up: true });
export const hourglass = {
  st: HG,
  save: st => S('01.13').set('hg', st),
  top(st = HG(), now = Date.now()) { return st.running ? Math.max(0, st.top - (now - st.t) / st.dur) : st.top; },
  remaining(st = HG(), now = Date.now()) { return this.top(st, now) * st.dur; },
  flip() { const st = HG(), now = Date.now(), f = 1 - this.top(st, now); const n = { ...st, top: f, t: now, running: f > 0, up: !st.up }; this.save(n); if (n.running) fb.askNotify && fb.askNotify(); return n; },
  pause() { const st = HG(); if (!st.running) return st; const n = { ...st, top: this.top(st), t: Date.now(), running: false }; this.save(n); return n; },
  resume() { const st = HG(); if (st.running || st.top <= 0) return st; const n = { ...st, t: Date.now(), running: true }; this.save(n); fb.askNotify && fb.askNotify(); return n; },
  setDur(ms) { const st = HG(); const n = { ...st, dur: ms, top: 1, t: Date.now(), running: false }; this.save(n); return n; },
  // the one action a cube face offers: run it, or flip it when it is empty
  toggle() { const st = HG(); if (st.running) return this.pause().running; if (this.top(st) <= 0) return this.flip().running; return this.resume().running; },
  done() { const st = HG(); if (st.running && this.top(st) <= 0) { this.save({ ...st, top: 0, t: Date.now(), running: false }); return true; } return false; },
};

// Multi timer (01.14): up to 8 named timers, each a deadline record like the countdown's.
const MT = () => S('01.14').get('list', []);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const multi = {
  MAX: 8,
  list: MT,
  save: l => S('01.14').set('list', l),
  rem: (t, now = Date.now()) => t.running ? Math.max(0, t.deadline - now) : t.remaining,
  add(dur, name, start = true) {
    const l = MT(); if (l.length >= this.MAX) return null;
    const t = { id: uid(), name: name || `Zamanlayıcı ${l.length + 1}`, dur, remaining: dur, running: start, deadline: start ? Date.now() + dur : 0, done: false };
    this.save([...l, t]); if (start) fb.askNotify?.(); return t;
  },
  setRunning(start) {
    const now = Date.now();
    this.save(MT().map(t => {
      if (t.running === start) return t;
      const remaining = start && t.done ? t.dur : this.rem(t, now);
      return { ...t, running:start, remaining, done:false, deadline:start ? now + remaining : 0 };
    }));
    if (start) fb.askNotify?.();
  },
  edit(id, fn) { const l = MT().map(t => t.id === id ? fn({ ...t }) : t).filter(Boolean); this.save(l); return l.find(t => t.id === id); },
  toggle(id) {
    return this.edit(id, t => {
      if (t.done || (!t.running && t.remaining <= 0)) return { ...t, done: false, remaining: t.dur, running: true, deadline: Date.now() + t.dur };
      if (t.running) return { ...t, running: false, remaining: Math.max(0, t.deadline - Date.now()) };
      return { ...t, running: true, deadline: Date.now() + t.remaining };
    });
  },
  reset(id) { return this.edit(id, t => ({ ...t, running: false, done: false, remaining: t.dur })); },
  remove(id) { this.save(MT().filter(t => t.id !== id)); },
  rename(id, name) { return this.edit(id, t => ({ ...t, name: String(name).slice(0, 42) || t.name })); },
  // marks finished timers as done and returns them (each one exactly once)
  due(now = Date.now()) {
    const l = MT(), fin = [];
    for (const t of l) if (t.running && now >= t.deadline) { t.running = false; t.remaining = 0; t.done = true; fin.push(t); }
    if (fin.length) this.save(l);
    return fin;
  },
  next(now = Date.now()) { return MT().filter(t => t.running).sort((a, b) => a.deadline - b.deadline)[0] || null; },
};

// Called every second by the app. Skips the tool that is open (it runs its own engine).
export function checkTimers(openId) {
  const now = Date.now();
  for (const id of ['01.02',...store.timers()]) {
    if (openId===id) continue;
    const st = rec(id);
    if (st.running && now >= st.deadline) {
      const s = S(id), name = s.get('cardName','Geri sayım');
      s.set('timer',{...st,running:false,remaining:0});
      if (!s.get('silent',false)) { fb.alarm(); fb.notify(name,'Süre doldu'); }
      toast(name+' bitti');
    }
  }
  if (openId !== '01.14') for (const t of multi.due(now)) { if(t.tone!=='silent'){fb.alarm(t.tone==='soft'?1:3); fb.notify(t.name, 'Süre doldu');} toast(`${t.name} bitti`); }
  if (openId !== '01.13' && hourglass.done()) {
    fb.alarm(); fb.notify('Kum saati', 'Kumlar bitti'); toast('Kum saati bitti');
  }
  if (openId !== '01.03') {
    const st = rec('01.03');
    if (st.running && now >= st.deadline) {
      const cfg = pomodoro.cfg(), ph = { ...pomodoro.phase() };
      if (ph.phase === 'focus') { recordFocus(cfg.focus); ph.done++; ph.phase = ph.done % cfg.every === 0 ? 'long' : 'short'; } else ph.phase = 'focus';
      S('01.03').set('ph', ph);
      const total = cfg[ph.phase] * 60000, next = { running: false, deadline: 0, remaining: total, total };
      if (cfg.auto) { next.running = true; next.deadline = now + total; }
      S('01.03').set('timer', next);
      fb.alarm(2);
      const msg = ph.phase === 'focus' ? 'Mola bitti — odak zamanı' : 'Harika iş! Mola zamanı';
      fb.notify('Odak zamanlayıcı', msg); toast(msg);
    }
  }
}

// A timer runs on after its tool closes only while it has a cube on a home page (where it can be seen and
// stopped). One that has none is paused as soon as its tool is not open: it keeps its time, rings nothing.
export function parkStray(openId, onHome) {
  const off = id => openId !== id && !onHome(id);
  if (off('01.01') && stopwatch.st().running) stopwatch.toggle();
  for (const id of ['01.02', '01.03']) { const st = rec(id); if (off(id) && st.running) pause(id, st); }
  if (off('01.13') && HG().running) hourglass.pause();
  if (off('01.14') && MT().some(t => t.running)) multi.save(MT().map(t => t.running ? { ...t, running: false, remaining: Math.max(0, t.deadline - Date.now()) } : t));
}
