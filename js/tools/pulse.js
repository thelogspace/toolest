// 03 Pulse — audio. Web Audio API; mic data never leaves the device and is not stored unless the user records.
import { h, card, row, grid, btn, readout, stat, segmented, note, label, gate, gauge, knob, canvasBox, css, fmt, fmtFixed, toast, field, num, download, errorText, startTab } from '../ui.js';

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
function noteOf(f, a4 = 440) { if (!(f > 0)) return null; const n = 12 * Math.log2(f / a4) + 69, r = Math.round(n); return { name: NOTES[(r % 12 + 12) % 12], oct: Math.floor(r / 12) - 1, cents: (n - r) * 100, midi: r, target: a4 * Math.pow(2, (r - 69) / 12) }; }

async function openMic(ctx, fft = 2048) {
  const ac = ctx.fb.ctx; if (!ac) throw new Error('Web Audio desteklenmiyor.');
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Mikrofon erişimi için uygulama HTTPS üzerinden açılmalı.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = fft; an.smoothingTimeConstant = 0; src.connect(an);
  ctx.fb.micActive = true;
  ctx.cleanup(() => { stream.getTracks().forEach(t => t.stop()); try { src.disconnect(); } catch {} ctx.fb.micActive = false; });
  return { ac, an, stream, src };
}
function micGate(ctx, onReady, fft) {
  return gate({ title: 'Mikrofon', text: 'Bu araç mikrofonu canlı analiz eder. Ses kaydedilmez ve cihazdan çıkmaz.', button: 'Mikrofonu aç', run: async () => onReady(await openMic(ctx, fft)) });
}
const logX = (f, W, f0 = 20, f1 = 20000) => Math.log(f / f0) / Math.log(f1 / f0) * W;
function inferno(t) { t = Math.max(0, Math.min(1, t)); const r = Math.round(255 * Math.min(1, 1.6 * t + .05)), g = Math.round(255 * Math.max(0, Math.min(1, 1.8 * t - .55))), b = Math.round(255 * Math.max(0, Math.min(1, t < .4 ? .2 + t * 1.2 : 1.4 - t * 1.6 + Math.max(0, t - .85) * 4))); return [r, g, b]; }
function rmsDb(buf) { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return 10 * Math.log10(s / buf.length + 1e-12); }

// Pitch: normalized autocorrelation with parabolic interpolation (ACF2+).
function pitch(buf, sr) {
  const n = buf.length; let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / n); if (rms < .008) return -1;
  let a = 0, b = n - 1; const th = .2; for (let i = 0; i < n / 2; i++) if (Math.abs(buf[i]) < th) { a = i; break; } for (let i = 1; i < n / 2; i++) if (Math.abs(buf[n - i]) < th) { b = n - i; break; }
  const x = buf.slice(a, b), m = x.length, c = new Float32Array(m);
  for (let i = 0; i < m; i++) { let s = 0; for (let j = 0; j < m - i; j++) s += x[j] * x[j + i]; c[i] = s; }
  let d = 0; while (d < m - 1 && c[d] > c[d + 1]) d++;
  let mx = -1, p = -1; for (let i = d; i < m; i++) if (c[i] > mx) { mx = c[i]; p = i; }
  if (p <= 0 || p >= m - 1) return -1;
  const x1 = c[p - 1], x2 = c[p], x3 = c[p + 1], A = (x1 + x3 - 2 * x2) / 2, B = (x3 - x1) / 2; const T = A ? p - B / (2 * A) : p;
  return sr / T;
}

function noiseBuffer(ac, kind) {
  const len = ac.sampleRate * 4, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0, prev = 0;
    // white: flat. pink: −3 dB/oct (Kellet's filter). brown: −6 dB/oct (leaky integral). blue: +3 dB/oct (the
    // change of pink). violet: +6 dB/oct (the change of white). Each is then set to the same loudness (RMS).
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'pink' || kind === 'blue') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; const pk = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; d[i] = kind === 'pink' ? pk : pk - prev; prev = pk; }
      else if (kind === 'violet') { d[i] = w - prev; prev = w; }
      else { last = (last + .02 * w) / 1.02; d[i] = last; }
    }
    let ss = 0; for (let i = 0; i < len; i++) ss += d[i] * d[i];
    const k = .16 / Math.sqrt(ss / len || 1); for (let i = 0; i < len; i++) d[i] = Math.max(-1, Math.min(1, d[i] * k));
    // crossfade loop seam
    const f = 2048; for (let i = 0; i < f; i++) { const t = i / f; d[len - f + i] = d[len - f + i] * (1 - t) + d[i] * t; }
  }
  return b;
}
const NOISE_ABOUT = {
  white: 'Bütün frekanslar eşit: keskin bir hışırtı. Dikkat dağıtan sesleri örter.',
  pink: 'Pese doğru yumuşar: yağmur ya da rüzgâr gibi. Uyku için en çok seçilen.',
  brown: 'Derin ve boğuk: uzaktan gelen şelale ya da gök gürültüsü.',
  blue: 'Tize doğru parlar: ince bir su püskürtmesi gibi. Kulak çınlamasını örtmekte kullanılır.',
  violet: 'En tiz olanı: çok ince bir tıslama. Kısa süre ve düşük seste dinle.',
};
function noiseTool(ctx, kinds) {
  const S = ctx.store; let kind = S.get('kind', kinds[0][0]), node = null, gainN = null, timerEnd = 0;
  const ac = () => ctx.fb.ctx;
  const vol = h('input', { type: 'range', min: 0, max: 1, step: .01, value: S.get('vol', .35), oninput: () => { S.set('vol', +vol.value); if (gainN) gainN.gain.setTargetAtTime(+vol.value * .6, ac().currentTime, .05); } });
  if (!kinds.some(x => x[0] === kind)) kind = kinds[0][0];
  const about = h('p.note.center.keep.nz-about'), tell = () => { about.textContent = NOISE_ABOUT[kind] || ''; };
  const seg = segmented(kinds, kind, v => { kind = v; S.set('kind', v); tell(); if (node) { stop(); start(); } }); seg.el.classList.add('nz-seg'); tell();
  const play = btn('Çal', () => node ? stop() : start(), 'primary big'), tLeft = note('');
  const cv = canvasBox(ctx, .35);
  let an = null;
  function start() {
    const c = ac(); if (!c) return toast('Ses desteklenmiyor');
    node = c.createBufferSource(); node.buffer = noiseBuffer(c, kind); node.loop = true;
    gainN = c.createGain(); gainN.gain.setValueAtTime(0, c.currentTime); gainN.gain.linearRampToValueAtTime(+vol.value * .6, c.currentTime + 1.2);
    an = c.createAnalyser(); an.fftSize = 2048; node.connect(gainN).connect(an).connect(c.destination); node.start(); play.textContent = 'Durdur'; play.classList.add('on');
  }
  function stop(fade = .4) { if (!node) return; const c = ac(), n = node; gainN.gain.setTargetAtTime(0, c.currentTime, fade / 3); setTimeout(() => { try { n.stop(); } catch {} }, fade * 1000 + 100); node = null; play.textContent = 'Çal'; play.classList.remove('on'); timerEnd = 0; tLeft.textContent = ''; }
  ctx.cleanup(() => stop(.1));
  const timers = row(...[15, 30, 60, 0].map(m => btn(m ? `${m} dk` : 'Zamanlayıcı yok', () => { timerEnd = m ? Date.now() + m * 60000 : 0; if (m && !node) start(); toast(m ? `${m} dk sonra yavaşça kapanacak` : 'Zamanlayıcı kapalı'); }, 'ghost')));
  ctx.loop(() => {
    if (timerEnd) { const r = timerEnd - Date.now(); tLeft.textContent = `Kapanmaya ${Math.ceil(r / 60000)} dk`; if (r <= 0) stop(3); }
    const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H); if (!an) return;
    const d = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(d); const sr = ac().sampleRate;
    g.fillStyle = ctx.color; g.globalAlpha = .85;
    for (let x = 0; x < W; x += 3) { const f = 20 * Math.pow(1000, x / W), i = Math.min(d.length - 1, Math.round(f / (sr / 2) * d.length)), v = d[i] / 255 * H; g.fillRect(x, H - v, 2, v); }
    g.globalAlpha = 1;
  });
  return [card(seg.el, about, cv.wrap, h('div.spacer'), label('SES SEVİYESİ'), vol, h('div.spacer'), row(play), tLeft), card(label('UYKU ZAMANLAYICISI'), timers, note('Ses seviyesini düşük tut. Uzun süreli yüksek ses işitmeye zarar verir. Gürültü cihazda üretilir, internet gerekmez.'))];
}

css('pulse', `.beatdots{display:flex;justify-content:center;gap:12px;margin:8px 0 16px}.beatdots i{width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.1);transition:background .05s,box-shadow .05s,transform .08s}.beatdots i.on{background:var(--accent);box-shadow:0 0 18px var(--accent);transform:scale(1.25)}.beatdots i.acc.on{background:#fff}
.nz-seg button{padding:0 4px;font-size:13px}.nz-about{min-height:2.6em;margin:0 0 6px}
.tapbig{width:min(70vw,260px);aspect-ratio:1;border-radius:50%;margin:10px auto;display:grid;place-items:center;font:700 18px var(--font);letter-spacing:.2em;color:#f5f5f7;border:1px solid var(--line2);background:radial-gradient(circle at 40% 35%,#2a3348,#0e1320);box-shadow:0 20px 40px -18px #000,inset 0 2px 1px rgba(255,255,255,.12);transition:transform .08s}.tapbig:active,.tapbig.hit{transform:scale(.95);box-shadow:0 0 40px -8px var(--accent)}
.spk{display:grid;grid-template-columns:1fr 1fr;gap:12px}.spk button{min-height:110px;border-radius:22px;font-size:18px}`);

export default {
  '03.01': { mount(ctx) { // Desibel tahmini
    const S = ctx.store; let cal = S.get('cal', 100), mic = null, mn = Infinity, mx = -Infinity, sum = 0, n = 0;
    const gg = gauge({ min: 20, max: 120, unit: 'dB (TAHMİNİ)', ticks: 10, format: v => fmt(v, 0) });
    const dbfs = stat('dBFS (ham)'), sMin = stat('En düşük'), sMax = stat('En yüksek'), sLeq = stat('Ortalama (Leq)'), desc = h('div.label.center');
    const lv = [[30, 'Fısıltı'], [45, 'Sessiz oda'], [60, 'Konuşma'], [75, 'Kalabalık'], [85, 'Trafik — uzun süre riskli'], [100, 'Motosiklet / matkap'], [200, 'Konser — işitme riski']];
    const cs = h('input', { type: 'range', min: 60, max: 140, step: 1, value: cal, oninput: () => { cal = +cs.value; S.set('cal', cal); calN.textContent = `Ofset: +${cal} dB`; } }), calN = note(`Ofset: +${cal} dB`);
    const g = micGate(ctx, m => { mic = m; }, 2048);
    const buf = new Float32Array(2048); let sm = -100;
    ctx.loop(() => {
      if (!mic) return; mic.an.getFloatTimeDomainData(buf); const d = rmsDb(buf); sm = sm * .8 + d * .2;
      const spl = sm + cal; gg.set(spl); dbfs.set(fmtFixed(sm, 1)); mn = Math.min(mn, spl); mx = Math.max(mx, spl); sum += Math.pow(10, spl / 10); n++;
      sMin.set(fmt(mn, 0)); sMax.set(fmt(mx, 0)); sLeq.set(fmt(10 * Math.log10(sum / n), 0)); desc.textContent = lv.find(([l]) => spl < l)[1].toUpperCase();
    });
    ctx.el.append(card(gg.el, desc, grid(2, dbfs.el, sLeq.el, sMin.el, sMax.el), h('div.spacer'), row(btn('Sıfırla', () => { mn = Infinity; mx = -Infinity; sum = 0; n = 0; }, 'ghost'))), g,
      card(label('KALİBRASYON'), cs, calN, note('Telefon mikrofonları kalibre değildir ve tarayıcı tam ölçekte dBFS verir. dB SPL değeri ofset ile tahmin edilir, ölçüm cihazı yerine geçmez. Ofseti bilinen bir ses ölçere göre ayarlayabilirsin.')));
  } },

  '03.02': { mount(ctx) { // Frekans analizörü
    let mic = null, hold = false; const cv = canvasBox(ctx, .6), pk = readout('—', 'Hz', 'mid'), nt = stat('Nota'), lvl = stat('Seviye (dBFS)');
    const g = micGate(ctx, m => { mic = m; }, 8192);
    let peakHold = null;
    ctx.loop(() => {
      const G = cv.g, W = cv.w, H = cv.h; G.clearRect(0, 0, W, H);
      G.strokeStyle = 'rgba(170,195,255,.1)'; G.fillStyle = 'rgba(200,210,235,.5)'; G.font = '10px ui-monospace,monospace';
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = logX(f, W); G.beginPath(); G.moveTo(x, 0); G.lineTo(x, H); G.stroke(); G.fillText(f >= 1000 ? f / 1000 + 'k' : f, x + 3, H - 4); }
      if (!mic) return; const an = mic.an, d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d); const sr = mic.ac.sampleRate, bin = sr / an.fftSize;
      if (!peakHold) peakHold = new Float32Array(d.length).fill(-140);
      const grd = G.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, ctx.color); grd.addColorStop(1, 'rgba(255,122,144,.05)');
      G.beginPath(); G.moveTo(0, H);
      let best = -1, bv = -200;
      for (let i = 1; i < d.length; i++) { const f = i * bin; if (f < 20) continue; if (f > 20000) break; const x = logX(f, W), y = H - (d[i] + 120) / 110 * H; G.lineTo(x, y); if (d[i] > bv) { bv = d[i]; best = i; } peakHold[i] = hold ? Math.max(peakHold[i], d[i]) : d[i]; }
      G.lineTo(W, H); G.fillStyle = grd; G.globalAlpha = .55; G.fill(); G.globalAlpha = 1; G.strokeStyle = ctx.color; G.lineWidth = 1.5; G.stroke();
      if (hold) { G.strokeStyle = 'rgba(255,255,255,.5)'; G.beginPath(); for (let i = 1; i < d.length; i++) { const f = i * bin; if (f < 20) continue; if (f > 20000) break; const x = logX(f, W), y = H - (peakHold[i] + 120) / 110 * H; G.lineTo(x, y); } G.stroke(); }
      if (best > 0 && bv > -85) { const a = d[best - 1], b = d[best], c = d[best + 1], p = .5 * (a - c) / (a - 2 * b + c || 1), f = (best + p) * bin; pk.set(fmt(f, 1)); const nn = noteOf(f); nt.set(nn ? `${nn.name}${nn.oct} ${nn.cents >= 0 ? '+' : ''}${Math.round(nn.cents)}¢` : '—'); lvl.set(fmtFixed(bv, 1)); }
    });
    const hb = btn('Tepe tut: kapalı', () => { hold = !hold; hb.textContent = `Tepe tut: ${hold ? 'açık' : 'kapalı'}`; hb.classList.toggle('on', hold); peakHold = null; }, 'ghost');
    ctx.el.append(card(cv.wrap, h('div.spacer'), pk.el, grid(2, nt.el, lvl.el), h('div.spacer'), row(hb)), g, card(note('FFT 8192 nokta, logaritmik frekans ekseni. En güçlü tepe parabolik enterpolasyonla bulunur. dBFS değerleri dijital tam ölçeğe göredir.')));
  } },

  '03.03': { mount(ctx) { // Ton üreteci
    const S = ctx.store; let osc = null, gn = null, wave = S.get('wave', 'sine');
    const toF = v => 20 * Math.pow(1000, v / 1000), toV = f => Math.log(f / 20) / Math.log(1000) * 1000;
    const k = knob({ min: 0, max: 1000, step: 1, value: toV(S.get('f', 440)), perRev: 250, label: 'FREKANS', size: 240, major: 25, format: v => { const f = toF(v); return f >= 1000 ? fmt(f / 1000, 2) + 'k' : fmt(f, f < 100 ? 1 : 0); }, onChange: v => { const f = toF(v); if (osc) osc.frequency.setTargetAtTime(f, ctx.fb.ctx.currentTime, .015); ff.value = fmt(f, 1); nt.textContent = noteText(f); }, onEnd: v => S.set('f', toF(v)) });
    const noteText = f => { const n = noteOf(f); return n ? `${n.name}${n.oct} ${n.cents >= 0 ? '+' : ''}${Math.round(n.cents)}¢` : ''; };
    const nt = h('div.label.center', noteText(toF(k.value)));
    const ff = field('Hassas frekans', { value: fmt(toF(k.value), 1) }, 'Hz'); ff.input.addEventListener('change', () => { const f = Math.min(20000, Math.max(20, num(ff.value) || 440)); k.set(toV(f)); S.set('f', f); if (osc) osc.frequency.setValueAtTime(f, ctx.fb.ctx.currentTime); });
    const seg = segmented([['sine', 'Sinüs'], ['square', 'Kare'], ['triangle', 'Üçgen'], ['sawtooth', 'Testere']], wave, v => { wave = v; S.set('wave', v); if (osc) osc.type = v; });
    const vol = h('input', { type: 'range', min: 0, max: .5, step: .005, value: .15, oninput: () => gn && gn.gain.setTargetAtTime(+vol.value, ctx.fb.ctx.currentTime, .02) });
    const play = btn('Çal', () => { if (osc) stop(); else start(); }, 'primary big');
    function start() { const c = ctx.fb.ctx; if (!c) return; osc = c.createOscillator(); gn = c.createGain(); osc.type = wave; osc.frequency.value = toF(k.value); gn.gain.setValueAtTime(0, c.currentTime); gn.gain.linearRampToValueAtTime(+vol.value, c.currentTime + .05); osc.connect(gn).connect(c.destination); osc.start(); play.textContent = 'Durdur'; play.classList.add('on'); }
    function stop() { if (!osc) return; const c = ctx.fb.ctx, o = osc; gn.gain.setTargetAtTime(0, c.currentTime, .02); setTimeout(() => { try { o.stop(); } catch {} }, 150); osc = null; play.textContent = 'Çal'; play.classList.remove('on'); }
    ctx.cleanup(stop);
    const pre = row(...[[440, 'A4 440'], [1000, '1 kHz'], [50, '50 Hz'], [100, '100 Hz'], [10000, '10 kHz'], [15000, '15 kHz']].map(([f, t]) => btn(t, () => { k.set(toV(f)); S.set('f', f); if (osc) osc.frequency.setValueAtTime(f, ctx.fb.ctx.currentTime); ff.value = fmt(f, 1); nt.textContent = noteText(f); }, 'ghost')));
    ctx.el.append(card(k.el, nt, row(play)), card(seg.el, label('SES SEVİYESİ'), vol, h('div.spacer'), ff.el), card(label('HAZIR'), pre, note('Kadran logaritmiktir: tam tur ≈ 5,6 kat frekans. Yüksek frekansları ve yüksek sesi dikkatli kullan; hoparlöre ve kulağa zarar verebilir.')));
  } },

  '03.04': { mount(ctx) { // Metronom
    const S = ctx.store; let beats = S.get('beats', 4), running = false, next = 0, beat = 0, timer = 0;
    const dots = h('div.beatdots'); const mkDots = () => dots.replaceChildren(...Array.from({ length: beats }, (_, i) => h('i' + (i === 0 ? '.acc' : ''))));
    const k = knob({ min: 30, max: 260, step: 1, value: S.get('bpm', 100), label: 'BPM', size: 240, sweep: 300, major: 10, format: v => String(v), onEnd: v => S.set('bpm', v) });
    const seg = segmented([[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8']], beats, v => { beats = +v; S.set('beats', beats); mkDots(); });
    const ac = () => ctx.fb.ctx;
    function click(t, acc) { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = acc ? 1600 : 1000; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(acc ? .8 : .5, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .06); }
    function sched() {
      const c = ac(); while (next < c.currentTime + .12) {
        const b = beat % beats; click(next, b === 0); const delay = (next - c.currentTime) * 1000;
        setTimeout(() => { if (!running) return; [...dots.children].forEach((d, i) => d.classList.toggle('on', i === b)); ctx.fb.haptic(b === 0 ? 18 : 8); }, Math.max(0, delay));
        next += 60 / k.value; beat++;
      }
    }
    const go = btn('Başlat', () => { if (running) { running = false; clearInterval(timer); go.textContent = 'Başlat'; [...dots.children].forEach(d => d.classList.remove('on')); } else { const c = ac(); if (!c) return; running = true; beat = 0; next = c.currentTime + .06; timer = setInterval(sched, 25); sched(); go.textContent = 'Durdur'; } }, 'primary big');
    ctx.cleanup(() => { running = false; clearInterval(timer); });
    // Tap tempo. Timed on the press (not the release). A pause over 3 s starts again, so 30 BPM (2 s apart) still
    // counts. Two taps give a first guess; after that the tempo is the mean of the last 2–4 gaps that agree with
    // the newest one (±18 %): a steady hand averages 3–5 taps, a change of tempo is followed at once.
    let taps = []; const tap = h('button.btn', { type: 'button' }, 'Tap tempo');
    const tapAt = t => {
      if (taps.length && t - taps[taps.length - 1] > 3000) taps = [];
      taps.push(t); if (taps.length > 5) taps.shift(); if (taps.length < 2) return;
      const iv = taps.slice(1).map((x, i) => x - taps[i]), last = iv[iv.length - 1], use = [];
      for (let i = iv.length - 1; i >= 0 && Math.abs(iv[i] - last) <= last * .18; i--) use.push(iv[i]);
      if (use.length < iv.length) taps = taps.slice(-(use.length + 1));     // tempo changed: forget the older taps
      const m = use.reduce((a, b) => a + b, 0) / use.length;
      k.set(Math.max(30, Math.min(260, Math.round(60000 / m)))); S.set('bpm', k.value);
    };
    tap.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); ctx.fb.tick(); tapAt(performance.now()); });
    tap.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) tapAt(performance.now()); } });
    mkDots();
    ctx.el.append(card(dots, k.el, row(tap, go)), card(seg.el, note('Zamanlama Web Audio saatiyle önceden planlanır (look-ahead), bu yüzden ekran takılsa bile vuruşlar kaymaz.')));
  } },

  '03.05': { mount(ctx) { // Akort cihazı
    const S = ctx.store; let a4 = S.get('a4', 440), mic = null, inst = S.get('inst', 'chrom');
    const GUITAR = [['E2', 82.41], ['A2', 110], ['D3', 146.83], ['G3', 196], ['B3', 246.94], ['E4', 329.63]];
    const UKE = [['G4', 392], ['C4', 261.63], ['E4', 329.63], ['A4', 440]];
    const nm = h('div.center', { style: { font: '700 clamp(64px,20vw,110px)/1 var(--mono)', textShadow: '0 0 30px var(--accent)' } }, '—');
    const gg = gauge({ min: -50, max: 50, unit: 'CENT', ticks: 10, format: v => (v > 0 ? '+' : '') + Math.round(v) });
    const fq = h('p.center.note', ''), strings = h('div.row.center');
    const seg = segmented([['chrom', 'Kromatik'], ['guitar', 'Gitar'], ['uke', 'Ukulele']], inst, v => { inst = v; S.set('inst', v); drawStr(); });
    const drawStr = () => strings.replaceChildren(...(inst === 'guitar' ? GUITAR : inst === 'uke' ? UKE : []).map(([n]) => h('span.pill', { 'data-n': n }, n)));
    const af = field('A4 referansı', { value: a4, inputmode: 'numeric' }, 'Hz'); af.input.addEventListener('change', () => { a4 = Math.min(460, Math.max(415, num(af.value) || 440)); af.value = a4; S.set('a4', a4); });
    const g = micGate(ctx, m => { mic = m; }, 4096);
    const buf = new Float32Array(4096); let sm = 0, hist = [], inTune = false;
    ctx.loop(() => {
      if (!mic) return; mic.an.getFloatTimeDomainData(buf); const f = pitch(buf, mic.ac.sampleRate);
      if (f < 30 || f > 2000) { nm.style.opacity = .35; return; }
      hist.push(f); if (hist.length > 5) hist.shift(); const med = [...hist].sort((a, b) => a - b)[hist.length >> 1]; sm = sm ? sm * .6 + med * .4 : med;
      let n = noteOf(sm, a4), cents = n.cents, label2 = `${n.name}${n.oct}`;
      if (inst !== 'chrom') { const set = inst === 'guitar' ? GUITAR : UKE, [tn, tf] = set.reduce((a, b) => Math.abs(Math.log(b[1] * a4 / 440 / sm)) < Math.abs(Math.log(a[1] * a4 / 440 / sm)) ? b : a); cents = 1200 * Math.log2(sm / (tf * a4 / 440)); label2 = tn; [...strings.children].forEach(s => s.style.borderColor = s.dataset.n === tn ? 'var(--accent)' : ''); }
      nm.style.opacity = 1; nm.textContent = label2; gg.set(Math.max(-50, Math.min(50, cents))); fq.textContent = `${fmt(sm, 1)} Hz`;
      const ok = Math.abs(cents) < 4; nm.style.color = ok ? 'var(--good-text)' : ''; if (ok && !inTune) ctx.fb.tick(true); inTune = ok;
    });
    drawStr();
    ctx.el.append(card(nm, fq, gg.el, strings), g, card(seg.el, af.el, note('Perde tespiti otokorelasyonla yapılır. ±4 cent içinde nota yeşile döner. Sessiz bir ortamda, teli tek tek çal.')));
  } },

  '03.06': { mount(ctx) { // Ses kaydedici
    let mic = null, rec = null, chunks = [], t0 = 0; const items = [];
    const cv = canvasBox(ctx, .35), time = readout('00:00', '', 'mid'), listEl = h('div.list');
    const go = btn('Kaydet', () => rec ? stop() : start(), 'primary big'); go.disabled = true;
    const g = micGate(ctx, m => { mic = m; go.disabled = false; }, 2048);
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    function start() {
      if (!window.MediaRecorder) return toast('Bu tarayıcı kayıt desteklemiyor');
      chunks = []; rec = new MediaRecorder(mic.stream, mime ? { mimeType: mime } : undefined); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => { const blob = new Blob(chunks, { type: rec?.mimeType || mime || 'audio/webm' }), url = URL.createObjectURL(blob), n = items.length + 1, dur = (Date.now() - t0) / 1000; items.unshift({ url, blob, n, dur }); render(); };
      rec.start(250); t0 = Date.now(); go.textContent = 'Durdur'; go.classList.add('danger'); ctx.fb.select();
    }
    function stop() { const r = rec; rec = null; r.stop(); go.textContent = 'Kaydet'; go.classList.remove('danger'); ctx.fb.success(); }
    function render() {
      const ext = (mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm');
      listEl.replaceChildren(...items.map(it => h('div.li', h('div.grow', h('div', `Kayıt ${it.n}`), h('small', `${fmtFixed(it.dur, 1)} sn · ${fmt(it.blob.size / 1024, 0)} KB`)), h('audio', { controls: true, src: it.url, style: { maxWidth: '50%' } }), h('button.ghost-btn', { onclick: () => download(it.blob, `toolest-kayit-${it.n}.${ext}`) }, '⇩'))));
    }
    ctx.cleanup(() => { if (rec) try { rec.stop(); } catch {} items.forEach(i => URL.revokeObjectURL(i.url)); });
    const buf = new Float32Array(2048);
    ctx.loop(() => {
      if (rec) time.set(new Date(Date.now() - t0).toISOString().substr(14, 5));
      const G = cv.g, W = cv.w, H = cv.h; G.clearRect(0, 0, W, H); if (!mic) return; mic.an.getFloatTimeDomainData(buf);
      G.strokeStyle = rec ? '#ff6b6b' : ctx.color; G.lineWidth = 2; G.beginPath(); for (let i = 0; i < buf.length; i += 4) { const x = i / buf.length * W, y = H / 2 + buf[i] * H * .9; i ? G.lineTo(x, y) : G.moveTo(x, y); } G.stroke();
    });
    ctx.el.append(card(cv.wrap, h('div.spacer'), time.el, row(go)), g, card(label('KAYITLAR (BU OTURUM)'), listEl, note('Kayıtlar yalnızca bu oturumda bellekte tutulur ve araçtan çıkınca silinir. Saklamak için ⇩ ile indir.')));
  } },

  '03.07': { mount(ctx) { // Osiloskop
    let mic = null, span = 1024, trig = true; const cv = canvasBox(ctx, .62), g = micGate(ctx, m => { mic = m; }, 8192);
    const sl = h('input', { type: 'range', min: 128, max: 4096, step: 64, value: span, oninput: () => { span = +sl.value; tb.textContent = `Zaman tabanı: ${fmtFixed(span / (mic?.ac.sampleRate || 48000) * 1000, 1)} ms`; } }), tb = note('');
    const tg = btn('Tetik: açık', () => { trig = !trig; tg.textContent = `Tetik: ${trig ? 'açık' : 'kapalı'}`; }, 'ghost');
    const buf = new Float32Array(8192);
    ctx.loop(() => {
      const G = cv.g, W = cv.w, H = cv.h; G.fillStyle = 'rgba(5,7,13,.35)'; G.fillRect(0, 0, W, H);
      G.strokeStyle = 'rgba(110,231,210,.08)'; G.lineWidth = 1; for (let i = 1; i < 10; i++) { G.beginPath(); G.moveTo(i * W / 10, 0); G.lineTo(i * W / 10, H); G.stroke(); } for (let i = 1; i < 8; i++) { G.beginPath(); G.moveTo(0, i * H / 8); G.lineTo(W, i * H / 8); G.stroke(); }
      if (!mic) return; mic.an.getFloatTimeDomainData(buf);
      let s = 0; if (trig) for (let i = 1; i < buf.length - span; i++) if (buf[i - 1] < 0 && buf[i] >= 0) { s = i; break; }
      let peak = .02; for (let i = s; i < s + span; i++) peak = Math.max(peak, Math.abs(buf[i])); const gain = Math.min(20, .45 / peak);
      G.strokeStyle = ctx.color; G.lineWidth = 2; G.shadowColor = ctx.color; G.shadowBlur = 10; G.beginPath();
      for (let i = 0; i < span; i++) { const x = i / span * W, y = H / 2 - buf[s + i] * gain * H; i ? G.lineTo(x, y) : G.moveTo(x, y); } G.stroke(); G.shadowBlur = 0;
    });
    ctx.el.append(card(cv.wrap, h('div.spacer'), label('ZAMAN TABANI'), sl, tb, row(tg)), g, card(note('Dalga formu otomatik kazançla ölçeklenir; sıfır geçişinde tetiklenir. Islık çal veya bir nota söyle.')));
  } },

  '03.08': { mount(ctx) { // Gürültü üreteci (beyaz ve pembe gürültü bir araçta, kahverengi, mavi ve mor da)
    ctx.store.set('kind', startTab(ctx.store, 'kind', 'white', ['white', 'pink', 'brown', 'blue', 'violet']));
    ctx.el.append(...noiseTool(ctx, [['white', 'Beyaz'], ['pink', 'Pembe'], ['brown', 'Kahverengi'], ['blue', 'Mavi'], ['violet', 'Mor']])); } },

  '03.10': { mount(ctx) { // Stereo testi
    const ac = () => ctx.fb.ctx;
    function burst(pan, phase = 1) {
      const c = ac(); if (!c) return; const t = c.currentTime;
      for (let i = 0; i < 3; i++) {
        const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; o.frequency.value = 523.25 * (i === 1 ? 1.25 : i === 2 ? 1.5 : 1);
        g.gain.setValueAtTime(.0001, t + i * .18); g.gain.exponentialRampToValueAtTime(.3 * phase, t + i * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .18 + .16);
        if (p) { p.pan.value = pan; o.connect(g).connect(p).connect(c.destination); } else o.connect(g).connect(c.destination);
        o.start(t + i * .18); o.stop(t + i * .18 + .2);
      }
    }
    function phaseTest(inv) {
      const c = ac(); if (!c) return; const t = c.currentTime, src = c.createBufferSource(), len = c.sampleRate * 1.5, b = c.createBuffer(2, len, c.sampleRate);
      const L = b.getChannelData(0), R = b.getChannelData(1); let lp = 0; for (let i = 0; i < len; i++) { lp = lp * .97 + (Math.random() * 2 - 1) * .03; const env = Math.min(1, i / 2000, (len - i) / 2000); L[i] = lp * 4 * env; R[i] = (inv ? -1 : 1) * lp * 4 * env; }
      src.buffer = b; src.connect(c.destination); src.start(t);
    }
    const sp = h('div.spk', btn('◀ Sol', () => burst(-1), 'big'), btn('Sağ ▶', () => burst(1), 'big'));
    ctx.el.append(card(sp, h('div.spacer'), row(btn('Orta', () => burst(0), 'big'))), card(label('FAZ TESTİ'), row(btn('Fazda', () => phaseTest(false)), btn('Ters faz', () => phaseTest(true))), note('Fazda ses merkezden, ters faz sesi “yayvan/içi boş” gelir. Kulaklık kablolarının doğru takıldığını ve kanalları kontrol etmek için kullan.')));
  } },

  '03.11': { mount(ctx) { // BPM ölçer
    let taps = []; const out = readout('—', 'BPM', 'huge'), info = note('En az 3 kez dokun. 3 sn ara verirsen yeniden başlar.'), st = stat('Kararlılık');
    const pad = h('button.tapbig', { type: 'button' }, 'TAP');
    const tap = () => {
      const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 3000) taps = []; taps.push(t); if (taps.length > 16) taps.shift();
      ctx.fb.tick(true); pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 90);
      if (taps.length >= 3) { const iv = taps.slice(1).map((x, i) => x - taps[i]), m = iv.reduce((a, b) => a + b) / iv.length, sd = Math.sqrt(iv.reduce((a, b) => a + (b - m) ** 2, 0) / iv.length); out.set(fmtFixed(60000 / m, 1)); st.set(`±${fmtFixed(sd, 0)} ms`); info.textContent = `${taps.length} vuruş`; }
    };
    pad.addEventListener('pointerdown', tap); ctx.listen(window, 'keydown', e => { if (e.code === 'Space') { e.preventDefault(); tap(); } });
    ctx.el.append(card(out.el, pad, st.el, info, h('div.spacer'), row(btn('Sıfırla', () => { taps = []; out.set('—'); }, 'ghost'))));
  } },

  '03.12': { mount(ctx) { // Ses spektrumu (spektrogram)
    let mic = null; const cv = canvasBox(ctx, 1.1), g = micGate(ctx, m => { mic = m; }, 4096);
    let img = null;
    ctx.loop(() => {
      const G = cv.g, W = Math.floor(cv.w), H = Math.floor(cv.h); if (!mic || W < 2) return;
      const an = mic.an, d = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(d); const sr = mic.ac.sampleRate;
      // scroll left by 2px using the canvas itself
      G.save(); G.setTransform(1, 0, 0, 1, 0, 0); const c = cv.c; G.drawImage(c, -2 * cv.dpr, 0); G.restore();
      if (!img || img.height !== H) img = G.createImageData(2, H);
      for (let y = 0; y < H; y++) { const f = 30 * Math.pow(16000 / 30, 1 - y / H), i = Math.min(d.length - 1, Math.round(f / (sr / 2) * d.length)), [r, gg, b] = inferno(d[i] / 255); for (let x = 0; x < 2; x++) { const o = (y * 2 + x) * 4; img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 255; } }
      const tmp = G.getTransform(); G.setTransform(1, 0, 0, 1, 0, 0); const scaled = G.createImageData(Math.ceil(2 * cv.dpr), Math.round(H * cv.dpr));
      for (let y = 0; y < scaled.height; y++) { const sy = Math.min(H - 1, Math.floor(y / cv.dpr)); for (let x = 0; x < scaled.width; x++) { const si = (sy * 2) * 4, o = (y * scaled.width + x) * 4; scaled.data[o] = img.data[si]; scaled.data[o + 1] = img.data[si + 1]; scaled.data[o + 2] = img.data[si + 2]; scaled.data[o + 3] = 255; } }
      G.putImageData(scaled, c.width - scaled.width, 0); G.setTransform(tmp);
    });
    ctx.el.append(card(cv.wrap, note('Dikey eksen 30 Hz – 16 kHz (logaritmik), sağdan sola akan zaman. Parlaklık enerji yoğunluğunu gösterir.')), g);
  } },
};
