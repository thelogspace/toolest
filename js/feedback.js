// FeedbackEngine — one semantic event drives sound + haptic (+ caller does visual).
import { store } from './store.js';

let ac = null, master = null, buffers = {};
const lastHaptic = { t: 0 };
const hackLabel = () => document.getElementById('hapticHack');
const canVibrate = typeof navigator.vibrate === 'function';

function synth(len, fn) {
  const sr = ac.sampleRate, n = Math.floor(sr * len), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = fn(i / sr, i);
  return b;
}

function build() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const click = (f, dur, noise, decay) => synth(dur, t =>
    (Math.sin(2 * Math.PI * f * t) * 0.7 + rnd() * noise) * Math.exp(-t * decay) * Math.min(1, t * 4000));
  buffers.fine = click(950, 0.022, 0.35, 260);
  buffers.major = click(480, 0.04, 0.45, 140);
  buffers.limit = click(170, 0.06, 0.6, 70);
  buffers.select = click(720, 0.05, 0.2, 90);
  const note = (fs, dur) => synth(dur, t => {
    let v = 0; fs.forEach(([f, s, a]) => { if (t > s) v += Math.sin(2 * Math.PI * f * (t - s)) * a * Math.exp(-(t - s) * 9) * Math.min(1, (t - s) * 300); });
    return v;
  });
  buffers.success = note([[880, 0, .45], [1318.5, .09, .4]], .45);
  buffers.error = note([[440, 0, .45], [311.1, .1, .45]], .45);
  buffers.arrive = note([[523.25, 0, .25], [783.99, .04, .22], [1046.5, .08, .18], [1567.98, .12, .1]], .9);
  buffers.lock = note([[1760, 0, .18], [2637, .03, .12]], .25);
  buffers.noise = synth(2, () => rnd());
}

export const fb = {
  unlock() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -10; comp.ratio.value = 6;
        master = ac.createGain(); master.gain.value = 0.55;
        master.connect(comp).connect(ac.destination);
        build();
      } catch { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  },
  get ctx() { return fb.unlock(); },

  play(name, gain = 1, rate = 1) {
    if (!store.settings.sound || !ac || !buffers[name] || fb.micActive) return;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(master); s.start();
  },

  haptic(pattern) {
    if (!store.settings.haptic) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // browsers block vibration before first tap
    const now = performance.now();
    if (now - lastHaptic.t < 38) return; // rate limit: no buzz per frame
    lastHaptic.t = now;
    if (canVibrate) { try { navigator.vibrate(pattern); } catch {} }
    else { const l = hackLabel(); if (l) l.click(); } // iOS 18+ switch haptic
  },

  // Semantic events
  tick(major = false) { fb.play(major ? 'major' : 'fine', major ? .8 : .55); fb.haptic(major ? 14 : 7); },
  limit() { fb.play('limit', .8); fb.haptic(24); },
  select() { fb.play('select', .5); fb.haptic(10); },
  lock() { fb.play('lock', .6); fb.haptic(10); },
  success() { fb.play('success', .6); fb.haptic([10, 60, 12]); },
  error() { fb.play('error', .6); fb.haptic([28, 50, 28]); },
  arrive() { fb.play('arrive', .55); },

  // Tool sounds (alarm/beep) are independent from the UI-sound setting.
  beep(f = 880, dur = .15, gain = .35, when = 0, type = 'sine') {
    const c = fb.unlock(); if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
  },
  alarm(rounds = 3) {
    for (let r = 0; r < rounds; r++) for (let i = 0; i < 4; i++) fb.beep(i % 2 ? 1320 : 990, .12, .5, r * 1.1 + i * .16, 'triangle');
    if (canVibrate && store.settings.haptic !== false) try { navigator.vibrate([200, 100, 200, 100, 400]); } catch {}
  },
  async notify(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) reg.showNotification(title, { body, icon: 'assets/icon-192.png', tag: 'uselessless' }); else new Notification(title, { body });
    } catch {}
  },
  async askNotify() { try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch {} },

  // Procedural warp: band-passed noise sweep + sub drop. dir 1 = in, -1 = out.
  warp(dur = 0.6, dir = 1) {
    if (!store.settings.sound || !ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource(); src.buffer = buffers.noise;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
    const g = ac.createGain();
    const [f0, f1] = dir > 0 ? [180, 3200] : [2600, 160];
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.25);
    src.connect(bp).connect(g).connect(master); src.start(t); src.stop(t + dur * 1.3);
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(dir > 0 ? 95 : 45, t); o.frequency.exponentialRampToValueAtTime(dir > 0 ? 38 : 90, t + dur);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.45, t + dur * 0.6);
    og.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.2);
    o.connect(og).connect(master); o.start(t); o.stop(t + dur * 1.25);
  },
};
