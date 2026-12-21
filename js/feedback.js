// FeedbackEngine — one semantic event drives sound + haptic (the caller does the visual).
// All UI sounds are synthesised once into buffers: short, warm, "thocky" — like a good key switch.
import { store } from './store.js';

let ac = null, master = null, toolBus = null, buffers = {};
const lastHaptic = { t: 0 };
const hackLabel = () => document.getElementById('hapticHack');
const canVibrate = typeof navigator.vibrate === 'function';
// browsers refuse (and log an error for) vibration before the first tap on the page
const touched = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
const HAPTIC_SCALE = [0, .55, 1, 1.6];
const SOFT = .55;   // everyday UI sounds (taps, page turns, open/close) sit about 5 dB under the rest

// Buffers are synthesised before any touch, one per idle slot, without an AudioContext (an
// AudioBuffer stands on its own), so the first tap never waits for sound synthesis.
const SR = 48000;
const newBuffer = n => (typeof AudioBuffer === 'function' && AudioBuffer.length !== undefined ? tryNew(n) : null) || (ac && ac.createBuffer(1, n, SR));
function tryNew(n) { try { return new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }); } catch { return null; } }
function synth(len, fn) {
  const sr = SR, n = Math.floor(sr * len), b = newBuffer(n); if (!b) return null;
  const d = b.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < n; i++) { d[i] = fn(i / sr, i, sr); peak = Math.max(peak, Math.abs(d[i])); }
  if (peak > 1) for (let i = 0; i < n; i++) d[i] /= peak;
  return b;
}

const jobs = [];
function build() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const atk = (t, a = 2500) => Math.min(1, t * a);
  // body: decaying sine with a downward pitch glide · click: low-passed noise burst
  const body = (f0, f1, glide, decay) => { let ph = 0, lastT = 0; return t => { const f = f1 + (f0 - f1) * Math.exp(-t * glide); ph += 2 * Math.PI * f * (t - lastT); lastT = t; return Math.sin(ph) * Math.exp(-t * decay); }; };
  const click = (cut, decay) => { let y = 0; return (t, i, sr) => { const a = 1 - Math.exp(-2 * Math.PI * cut / sr); y += a * (rnd() - y); return y * Math.exp(-t * decay); }; };
  const mix = (len, parts) => synth(len, (t, i, sr) => parts.reduce((s, [fn, g]) => s + fn(t, i, sr) * g, 0) * atk(t));

  jobs.push(() => { buffers.fine = mix(.03, [[click(5200, 420), .55], [body(2100, 1900, 60, 260), .25]]); });
  jobs.push(() => { buffers.major = mix(.045, [[click(3600, 260), .6], [body(1250, 1000, 40, 150), .38]]); });
  jobs.push(() => { buffers.limit = mix(.08, [[click(900, 90), .5], [body(190, 120, 30, 55), .8]]); });
  jobs.push(() => { buffers.select = mix(.06, [[click(3000, 200), .35], [body(820, 700, 30, 85), .5]]); });
  jobs.push(() => { buffers.press = mix(.09, [[click(1900, 260), .7], [body(150, 85, 45, 48), 1.1]]); });
  jobs.push(() => { buffers.release = mix(.05, [[click(4200, 320), .45], [body(330, 250, 40, 95), .55]]); });
  jobs.push(() => { buffers.thock = mix(.14, [[click(1400, 150), .65], [body(118, 72, 30, 34), 1.2]]); });
  jobs.push(() => { buffers.drop = mix(.2, [[click(900, 90), .5], [body(84, 52, 18, 22), 1.3]]); });
  jobs.push(() => { buffers.lift = synth(.16, t => { const f = 300 + 420 * (1 - Math.exp(-t * 28)); return Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 26) * atk(t, 900) * .55; }); });
  // resonant band-passed noise sweep (air)
  const sweep = (len, f0, f1, g) => { let y1 = 0, y2 = 0; return synth(len, (t, i, sr) => {
    const p = t / len, f = f0 * Math.pow(f1 / f0, p), w = 2 * Math.PI * f / sr, r = .985;
    const y = rnd() + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y;
    return y * .045 * Math.sin(Math.PI * p) ** 1.6 * g; }); };
  jobs.push(() => { buffers.flip = sweep(.2, 900, 4200, 1); });
  jobs.push(() => { buffers.page = sweep(.26, 500, 1800, .75); });
  jobs.push(() => { buffers.open = sweep(.34, 380, 2600, .9); });
  jobs.push(() => { buffers.close = sweep(.3, 2400, 420, .8); });
  const note = (fs, dur) => synth(dur, t => {
    let v = 0; fs.forEach(([f, s, a]) => { if (t > s) v += Math.sin(2 * Math.PI * f * (t - s)) * a * Math.exp(-(t - s) * 9) * Math.min(1, (t - s) * 300); });
    return v;
  });
  jobs.push(() => { buffers.success = note([[880, 0, .4], [1318.5, .08, .36]], .45); });
  jobs.push(() => { buffers.error = note([[440, 0, .42], [311.1, .1, .42]], .45); });
  jobs.push(() => { buffers.lock = note([[1760, 0, .16], [2637, .03, .1]], .25); });
  jobs.push(() => { buffers.noise = synth(2, () => rnd()); });
}

build();
function runJobs(deadline) { while (jobs.length && (!deadline || deadline.timeRemaining() > 4)) jobs.shift()(); if (jobs.length) idleRun(); else prepareContext(); }
// The audio graph is built while idle too (a context created before any gesture simply starts
// suspended); the first tap then only resumes it.
function prepareContext() { if (ac || !(window.AudioContext || window.webkitAudioContext)) return; (window.requestIdleCallback || setTimeout)(() => { if (!ac) createContext(); }); }
const idleRun = () => (window.requestIdleCallback ? requestIdleCallback(runJobs, { timeout: 2500 }) : setTimeout(() => runJobs({ timeRemaining: () => 8 }), 120));
setTimeout(idleRun, 400);

function createContext() {
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = .002;
    comp.connect(ac.destination);
    master = ac.createGain(); applyVolume(); master.connect(comp);
    toolBus = ac.createGain(); toolBus.gain.value = .6; toolBus.connect(comp); // tool sounds ignore UI volume
  } catch { ac = null; }
}

// Effect sounds (taps, pages, open/close, success…) only. Tool sounds that do a job (metronome, tone, alarms,
// beeps) go through toolBus or straight out and keep their level.
const EFFECTS = .25;
function applyVolume() { if (master) master.gain.value = Math.min(1, store.settings.volume) * .85 * EFFECTS; }
store.onSetting(k => { if (k === 'volume') applyVolume(); });

export const fb = {
  unlock() {
    if (!ac) createContext();
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  },
  get ctx() { return fb.unlock(); },

  // rate null = tiny random variation, so repeated sounds feel physical rather than sampled
  play(name, gain = 1, rate = null) {
    if (!(store.settings.volume > 0) || !ac || !buffers[name] || fb.micActive) return;
    // a suspended context (before the first tap) would queue sounds and fire them all at once later:
    // play only if it resumes right away (the tap that unlocks it), otherwise drop the sound
    if (ac.state !== 'running') { if (!touched()) return; const t = performance.now(); ac.resume().then(() => { if (performance.now() - t < 120 && ac.state === 'running') fb.play(name, gain, rate); }).catch(() => {}); return; }
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = rate ?? (1 + (Math.random() - .5) * .05); g.gain.value = gain;
    s.connect(g).connect(master); s.start();
  },

  haptic(pattern) {
    const lvl = store.settings.haptic | 0;
    if (!lvl) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // browsers block vibration before first tap
    const now = performance.now();
    if (now - lastHaptic.t < 34) return; // never buzz every frame
    lastHaptic.t = now;
    const k = HAPTIC_SCALE[lvl] || 1;
    const p = Array.isArray(pattern) ? pattern.map((x, i) => i % 2 ? x : Math.max(3, Math.round(x * k))) : Math.max(3, Math.round(pattern * k));
    if (!touched()) return;
    if (globalThis.ToolestDevice?.haptic) globalThis.ToolestDevice.haptic(p);
    else if (canVibrate) { try { navigator.vibrate(p); } catch {} }
    else { const l = hackLabel(); if (l) l.click(); } // iOS 18+ switch haptic
  },

  // ——— semantic events ———
  // Everyday taps, page turns and opening/closing are kept soft (SOFT); what reports something (limit,
  // success, error, alarm) keeps its full level.
  tick(major = false) { fb.play(major ? 'major' : 'fine', (major ? .75 : .5) * SOFT); fb.haptic(major ? 12 : 6); },
  limit() { fb.play('limit', .8); fb.haptic(22); },
  select() { fb.play('select', .5 * SOFT); fb.haptic(9); },
  lock() { fb.play('lock', .55); fb.haptic(10); },
  success() { fb.play('success', .55); fb.haptic([10, 60, 12]); },
  error() { fb.play('error', .55); fb.haptic([26, 50, 26]); },
  arrive() { fb.play('thock', .6 * SOFT); },
  press() { fb.play('press', .8 * SOFT); fb.haptic(10); },
  release() { fb.play('release', .55 * SOFT); fb.haptic(5); },
  thock(g = 1) { fb.play('thock', .75 * g * SOFT); fb.haptic(Math.round(14 * g)); },
  drop() { fb.play('drop', .8); fb.haptic(20); },
  lift() { fb.play('lift', .6); fb.haptic([8, 30, 14]); },
  flip() { fb.play('flip', .7 * SOFT); },
  page() { fb.play('page', .55 * SOFT); fb.haptic(8); },
  open() { fb.play('open', .55 * SOFT); },
  close() { fb.play('close', .5 * SOFT); },

  beep(f = 880, dur = .15, gain = .35, when = 0, type = 'sine') {
    const c = fb.unlock(); if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(toolBus); o.start(t); o.stop(t + dur + .02);
  },
  alarm(rounds = 3) {
    for (let r = 0; r < rounds; r++) for (let i = 0; i < 4; i++) fb.beep(i % 2 ? 1320 : 990, .12, .5, r * 1.1 + i * .16, 'triangle');
    if (canVibrate && store.settings.haptic && touched()) try { navigator.vibrate([200, 100, 200, 100, 400]); } catch {}
  },
  async notify(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(title, { body, icon: 'assets/icon-192.png', tag: 'toolest' }); else new Notification(title, { body });
    } catch {}
  },
  async askNotify() { if(globalThis.ToolestDevice?.timer)return; try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch {} },
};
