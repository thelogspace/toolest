// 03 Pulse — audio. Web Audio API; mic data never leaves the device and is not stored unless the user records.
import { mediaSession, permissionHelp, settingsButton, h, card, row, grid, btn, readout, stat, segmented, note, label, gate, gauge, knob, canvasBox, css, fmt, fmtFixed, toast, field, num, download, errorText, startTab, setText, measInfo } from '../ui.js';

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
function noteOf(f, a4 = 440) { if (!(f > 0)) return null; const n = 12 * Math.log2(f / a4) + 69, r = Math.round(n); return { name: NOTES[(r % 12 + 12) % 12], oct: Math.floor(r / 12) - 1, cents: (n - r) * 100, midi: r, target: a4 * Math.pow(2, (r - 69) / 12) }; }

// Tuner presets: notes low → high as the strings sit (a kalimba: left → right on the board). Bağlama: alt · orta · üst.
const NIX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SOLF = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const SOLF_N = Object.fromEntries(NOTES.map(n => [n, SOLF[n[0]] + (n[1] || '')]));
const midiOf = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + NIX[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0); };
const nice = s => s.replace('#', '♯').replace(/^([A-G])b/, '$1♭');
const solf = s => SOLF[s[0]] + (s[1] === '#' ? '♯' : s[1] === 'b' ? '♭' : '');
const TUNERS = {
  chrom: { name: 'Kromatik' },
  guitar: { name: 'Gitar', sets: [['std', 'Standart (EADGBE)', 'E2 A2 D3 G3 B3 E4'], ['dropd', 'Drop D', 'D2 A2 D3 G3 B3 E4'], ['half', 'Yarım ton pes', 'Eb2 Ab2 Db3 Gb3 Bb3 Eb4'], ['dadgad', 'DADGAD', 'D2 A2 D3 G3 A3 D4'], ['openg', 'Open G', 'D2 G2 D3 G3 B3 D4']] },
  bass: { name: 'Bas', sets: [['b4', '4 telli (EADG)', 'E1 A1 D2 G2'], ['b5', '5 telli (BEADG)', 'B0 E1 A1 D2 G2'], ['dropd', 'Drop D', 'D1 A1 D2 G2']] },
  uke: { name: 'Ukulele', sets: [['std', 'Standart (GCEA)', 'G4 C4 E4 A4'], ['lowg', 'Low G', 'G3 C4 E4 A4'], ['bari', 'Bariton (DGBE)', 'D3 G3 B3 E4']] },
  bow: { name: 'Yaylı', sets: [['vn', 'Keman', 'G3 D4 A4 E5'], ['va', 'Viyola', 'C3 G3 D4 A4'], ['vc', 'Çello', 'C2 G2 D3 A3']] },
  saz: { name: 'Bağlama', solf: true, courses: ['Alt', 'Orta', 'Üst'], sets: [['bozuk', 'Bozuk / kara düzen (La-Re-Sol)', 'A3 D3 G3'], ['baglama', 'Bağlama düzeni (La-Re-Mi)', 'A3 D3 E3'], ['misket', 'Misket (La-Re-Fa♯)', 'A3 D3 F#3'], ['mustezat', 'Müstezat (La-Re-Fa)', 'A3 D3 F3'], ['abdal', 'Abdal (La-La-Sol)', 'A3 A2 G3']] },
  kalimba: { name: 'Kalimba', tines: true, sets: [['k17', '17 tuş, Do majör', 'D6 B5 G5 E5 C5 A4 F4 D4 C4 E4 G4 B4 D5 F5 A5 C6 E6']] },
};

css('tuner', `.tu-card{gap:0}.tu-disp{flex:1 1 auto;min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.tu-note{font:700 clamp(56px,min(19vw,11svh),104px)/1 var(--font);letter-spacing:-.02em;transition:color .2s,opacity .3s,text-shadow .2s;text-shadow:0 0 28px color-mix(in oklab,var(--accent) 45%,transparent)}.tu-note.good{color:var(--good-text);text-shadow:0 0 30px color-mix(in oklab,var(--good-text) 50%,transparent)}.tu-note.dim{opacity:.35}
.tu-sub{margin-top:4px;font-size:14px;font-weight:600;color:var(--muted);min-height:18px}
.tu-meter svg{display:block;width:100%;max-height:74px}.tu-meter line{stroke:var(--ink);stroke-opacity:.28;stroke-width:1.4;stroke-linecap:round}.tu-meter line.b{stroke-opacity:.55;stroke-width:2}.tu-meter line.z{stroke:var(--good-text);stroke-opacity:.9;stroke-width:2.6}
.tu-meter text{fill:var(--muted);font:600 9px var(--mono);text-anchor:middle}.tu-meter .fl,.tu-meter .sh{font:700 18px var(--font);fill:var(--ink);opacity:.5;dominant-baseline:middle}
.tu-meter .ok{fill:var(--good-text);fill-opacity:.1;transition:fill-opacity .2s}.tu-meter.good .ok{fill-opacity:.3}
.tu-meter .nd{fill:var(--accent);filter:drop-shadow(0 0 5px var(--accent));transition:transform .12s linear,fill .2s}.tu-meter.good .nd{fill:var(--good-text);filter:drop-shadow(0 0 7px var(--good-text))}.tu-meter.idle .nd{opacity:.25}
.tu-hint{text-align:center;font-size:17px;font-weight:650;min-height:22px;margin-top:2px}.tu-hint.good{color:var(--good-text)}
.tu-hz{text-align:center;font-size:12.5px;color:var(--dim);min-height:16px;margin-top:2px}
.tu-str{display:flex;gap:6px;margin-top:12px}.tu-s{flex:1 1 0;min-width:0;min-height:52px;border:0;border-radius:12px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:linear-gradient(180deg,var(--btn-hi),var(--btn-lo));box-shadow:inset 0 1px 0 var(--card-rim),0 0 0 .5px var(--line);color:var(--ink);transition:box-shadow .15s,transform .08s}
.tu-s b{font:700 17px var(--font)}.tu-s small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.tu-s:active{transform:scale(.95)}
.tu-s.on{box-shadow:inset 0 0 0 2px var(--accent),0 0 12px var(--well-glow)}.tu-s.good{box-shadow:inset 0 0 0 2px var(--good-text)}.tu-s.good b{color:var(--good-text)}.tu-s.lock{background:var(--well)}
.tu-str.tines svg{display:block;width:100%;max-height:min(130px,16svh)}.tu-str .board{fill:var(--fill2);stroke:var(--line)}.tu-str .bridge{fill:var(--ink);opacity:.35}
.tu-str .tine{cursor:pointer}.tu-str .tine rect{fill:color-mix(in oklab,var(--ink) 62%,var(--card));transition:fill .15s}.tu-str .tine text{fill:var(--muted);font:700 8.5px var(--font);text-anchor:middle}.tu-str .tine tspan{font-size:7px}
.tu-str .tine.on rect{fill:var(--accent)}.tu-str .tine.good rect{fill:var(--good-text)}.tu-str .tine.lock rect{stroke:var(--accent);stroke-width:1.6}.tu-str .tine.on text{fill:var(--ink)}
.tu-lock{text-align:center;font-size:12px;color:var(--dim);margin-top:6px;min-height:15px}
.tu-inst{display:flex;flex-wrap:wrap;gap:6px}.tu-inst .chip{min-height:34px;padding:0 11px;font-size:14px}
.tu-row{display:flex;margin-top:10px}.tu-row[hidden]{display:none}.tu-set{flex:1 1 auto;min-width:0;min-height:40px}
.tu-a4{display:flex;align-items:center;gap:2px;flex:none;margin-left:auto}.tu-a4 .btn{min-height:40px;min-width:40px;padding:0;font-size:20px}.tu-a4 b{font-size:14px;min-width:66px;text-align:center;cursor:pointer}`);

async function openMic(ctx, device, fft = 2048) {
  const ac = ctx.fb.ctx; if (!ac) throw new Error('Bu cihazda ses işleme desteklenmiyor.');
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Bu cihazda mikrofona erişilemiyor.');
  const stream = await device.acquire({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  let src,an;
  try {
    src=ac.createMediaStreamSource(stream); an=ac.createAnalyser();
    an.fftSize=fft; an.smoothingTimeConstant=0; src.connect(an);
  } catch(e) { device.stop(); throw e; }
  // opened without a tap (a link, a restored tab): audio may wait for one, so the first touch lets it run
  if (ac.state !== 'running') { ac.resume().catch(() => {}); ctx.listen(document, 'pointerdown', () => { if (ac.state !== 'running') ac.resume().catch(() => {}); }); }
  ctx.fb.micActive = true;
  const release=()=>{try{src.disconnect();}catch{} ctx.fb.micActive=false;};
  return {stream,ac,an,release};
}
// Keep the recorder mounted. A recording measures digital amplitude, never acoustic SPL.
async function analyzeRecording(ctx,item) {
  const panel=ctx.sheet({title:'Kayıt '+item.n+' · Ses analizi',detent:'tall'});
  const status=note('Kayıt çözümleniyor…');
  panel.body.append(status);
  if (item.dur>300 || item.blob.size>24000000) {
    status.textContent='Belleği korumak için 5 dakikaya ve 24 MB’a kadar kayıtları analiz edebilirsin.';
    return;
  }
  try {
    const buffer=await ctx.fb.ctx.decodeAudioData(await item.blob.arrayBuffer());
    if (!panel.body.isConnected) return;
    const samples=buffer.getChannelData(0), step=Math.max(1,Math.round(buffer.sampleRate/10));
    const db=x=>x>0 ? (20*Math.log10(x)).toFixed(2) : '−∞';
    const data=[];
    let peak=0,sum=0;
    for(let i=0;i<samples.length;i+=step) {
      const end=Math.min(samples.length,i+step);
      let max=0,energy=0;
      for(let j=i;j<end;j++) {const v=samples[j]; max=Math.max(max,Math.abs(v)); energy+=v*v;}
      data.push([(i/buffer.sampleRate).toFixed(2),max,Math.sqrt(energy/(end-i))]);
      peak=Math.max(peak,max); sum+=energy;
    }
    const cv=h('canvas',{width:720,height:240,style:{width:'100%',borderRadius:'12px'}});
    const g=cv.getContext('2d');
    g.fillStyle='#111827';g.fillRect(0,0,720,240);
    data.forEach(([,v],i)=>{g.fillStyle='#57c6ee';g.fillRect(i*720/data.length,120-v*116,Math.max(1,720/data.length),Math.max(1,232*v));});
    status.textContent='Kanal 1 · '+fmt(buffer.duration,2)+' sn · '+buffer.sampleRate+' Hz';
    panel.body.append(cv,h('b','Tepe '+db(peak)+' dBFS · RMS '+db(Math.sqrt(sum/samples.length))+' dBFS'),
      note('Dijital kayıt düzeyi. Ortam gürültüsü veya ses basıncı ölçümü değildir.'),
      row(btn('CSV indir',()=>download('Saniye;Tepe dBFS;RMS dBFS\n'+data.map(([t,p,r])=>[t,db(p),db(r)].join(';')).join('\n'),'ses.csv','text/csv')),
        btn('PNG indir',()=>cv.toBlob(b=>b && download(b,'ses.png','image/png')))));
  } catch {status.textContent='Bu kaydın ses biçimi çözülemedi. Kaydın listede duruyor.';}
}

function micGate(ctx, onReady, fft) {
  let current;
  const device=mediaSession(ctx,()=>{
    if (current) { current.release(); current=null; onReady(null); }
    g.hidden=false;
  });
  const g=gate({title:'Mikrofon',text:'Ses bu cihazda analiz edilir ve kaydedilmez.',button:'Mikrofonu aç',run:async()=>{
    current=await openMic(ctx,device,fft);
    onReady(current);
  }});
  return g;
}
const logX = (f, W, f0 = 20, f1 = 20000) => Math.log(f / f0) / Math.log(f1 / f0) * W;
function inferno(t) { t = Math.max(0, Math.min(1, t)); const r = Math.round(255 * Math.min(1, 1.6 * t + .05)), g = Math.round(255 * Math.max(0, Math.min(1, 1.8 * t - .55))), b = Math.round(255 * Math.max(0, Math.min(1, t < .4 ? .2 + t * 1.2 : 1.4 - t * 1.6 + Math.max(0, t - .85) * 4))); return [r, g, b]; }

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
  ctx.currentTab = () => ({tab:kind,label:kinds.find(t=>t[0]===kind)[1]});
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
  return [card(seg.el, about, cv.wrap, h('div.spacer'), label('SES SEVİYESİ'), vol, h('div.spacer'), row(play), tLeft), ctx.extra('Uyku zamanlayıcısı', timers, note('Ses seviyesini düşük tut. Uzun süreli yüksek ses işitmeye zarar verir. Gürültü cihazda üretilir, internet gerekmez.'))];
}

css('pulse', `.beatdots{display:flex;justify-content:center;gap:12px;margin:8px 0 16px}.beatdots i{width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.1);transition:background .05s,box-shadow .05s,transform .08s}.beatdots i.on{background:var(--accent);box-shadow:0 0 18px var(--accent);transform:scale(1.25)}.beatdots i.acc.on{background:#fff}
.nz-seg button{padding:0 4px;font-size:13px}.nz-about{min-height:2.6em;margin:0 0 6px}
.tapbig{width:min(70vw,260px);aspect-ratio:1;border-radius:50%;margin:10px auto;display:grid;place-items:center;font:700 18px var(--font);letter-spacing:.2em;color:#f5f5f7;border:1px solid var(--line2);background:radial-gradient(circle at 40% 35%,#2a3348,#0e1320);box-shadow:0 20px 40px -18px #000,inset 0 2px 1px rgba(255,255,255,.12);transition:transform .08s}.tapbig:active,.tapbig.hit{transform:scale(.95);box-shadow:0 0 40px -8px var(--accent)}
.spk{display:grid;grid-template-columns:1fr 1fr;gap:12px}.spk button{min-height:110px;border-radius:22px;font-size:18px}`);

css('sa', `.sa-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:0 2px 10px}
.sa-big{font:700 44px/1 var(--mono);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.sa-u{font-size:15px;color:var(--muted);margin-left:6px;font-weight:600}
.sa-d{display:block;color:var(--muted);font-size:11.5px;margin-top:5px;text-transform:uppercase;letter-spacing:.06em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sa-l{min-width:0}.sa-r{text-align:right;flex:none}
.sa-f{font:700 22px/1.1 var(--mono);font-variant-numeric:tabular-nums}
.sa>.seg{margin-bottom:10px;flex:none}
.sa .cv-wrap{min-height:150px}
.sa-gate{position:absolute;inset:0;margin:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:6px;background:color-mix(in srgb,var(--screen) 82%,transparent);border-radius:inherit;box-shadow:none;color:#e9edf5;padding:18px}
.sa-gate h3{margin:0}.sa-gate p{margin:0 0 6px;color:rgba(233,237,245,.7);max-width:30ch}
.sa-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:10px 0 0;flex:none}
.sa-stats .stat{padding:7px 4px;text-align:center}.sa-stats .stat-l{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sa-stats .stat-v{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal;letter-spacing:-.04em}
.sa-ctl{display:flex;flex-direction:column;gap:8px;margin-top:10px;flex:none}
.sa-cr{display:flex;gap:8px;align-items:center}.sa-cr>*{flex:1 1 0;min-width:0}.sa-cr .seg{margin:0}
.sa-cr>.btn{min-height:44px;padding:0 12px}.sa-cr>.sa-step~.btn,.sa-cr>.btn:has(~.sa-step){flex:0 1 auto}
.sa-step{display:flex;align-items:center;border-radius:14px;background:var(--fill2);box-shadow:inset 0 0 0 1px var(--line);padding:0 2px;flex:1.5 1 0;min-height:46px}
.sa-step .btn{min-height:40px;min-width:40px;padding:0;flex:none;background:none;box-shadow:none;font-size:20px}
.sa-sv{display:flex;flex-direction:column;align-items:center;flex:1;min-width:0;line-height:1.1}.sa-sv small{color:var(--muted);font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em}.sa-sv b{font:600 14px var(--mono);white-space:nowrap}`);

export default {
  '03.02': { mount(ctx) { // Ses analizörü (1.0.70): seviye, spektrum, dalga ve spektrogram; Desibel (03.01), Osiloskop (03.07) ve Ses spektrumu (03.12) buraya katıldı
    // One microphone, one analyser, one analysis per frame. Every view reads that frame, and the level history and
    // the spectrogram keep running while another view is shown, so switching views never loses what was measured.
    ctx.fit = true;
    const S = ctx.store, VIEWS = ['level', 'spec', 'wave', 'gram'], FFT = 8192;
    ctx.currentTab = () => ({tab:view,label:({level:'Seviye',spec:'Spektrum',wave:'Dalga',gram:'Spektrogram'})[view]});
    let view = startTab(S, 'view', 'level', VIEWS);
    let cal = S.get('cal', 100), wA = S.get('wA', true), slowT = S.get('slow', false), span = S.get('span', 1024), trig = true, hold = false, frozen = false;
    let mic = null, sr = 48000, binHz = 1, td = null, fd = null, aw = null, ph = null;
    let pS = 0, pZ = 0, L = NaN, Lmin = Infinity, Lmax = -Infinity, eSum = 0, eT = 0, warm = 0, hist = [], histAcc = 0, fs = NaN, peakF = NaN, peakDb = -200;
    const HIST = 600; // 60 s at 10 samples a second
    // A-weighting (IEC 61672) as a power factor; the +2.0 dB makes it 0 dB at 1 kHz
    const aWeight = f => { const f2 = f * f, r = 148693636 * f2 * f2 / ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636)); return r * r * 1.5849; };

    // ── head: the level and the strongest frequency, whatever the view ──
    const lv = h('b.sa-big', '—'), lu = h('span.sa-u', 'dB(A)'), ld = h('small.sa-d', 'Mikrofon kapalı');
    const fq = h('b.sa-f', '—'), fn = h('small.sa-d', 'en güçlü frekans');
    const head = h('div.sa-head', h('div.sa-l', h('div', lv, lu), ld), h('div.sa-r', fq, fn));
    const seg = segmented([['level', 'Seviye'], ['spec', 'Spektrum'], ['wave', 'Dalga'], ['gram', 'Spektrogram']], view, v => { view = v; S.set('view', v); sync(); ctx.fb.tick(); });

    // ── the screen ──
    const cv = canvasBox(ctx, .75, 'sa-cv');
    const g = micGate(ctx, m => {
      mic = m; ctl.hidden = !m;
      if (!m) { frozen = false; mi.reset(); info(); sync(); return; } sr = m.ac.sampleRate; binHz = sr / FFT; td = new Float32Array(FFT); fd = new Float32Array(m.an.frequencyBinCount); ph = new Float32Array(fd.length).fill(-200);
      aw = new Float32Array(fd.length); for (let i = 1; i < fd.length; i++) aw[i] = aWeight(i * binHz);
      info(); ctx.fb.success && ctx.fb.success();
    }, FFT);
    g.classList.add('sa-gate'); cv.wrap.append(g);

    // ── four figures under the screen, relabelled per view ──
    const st = [stat(''), stat(''), stat(''), stat('')];
    const stats = h('div.sa-stats', ...st.map(x => x.el));
    const setLabels = ls => st.forEach((x, i) => setText(x.el.firstChild, ls[i]));

    // ── controls, one set per view ──
    const freezeB = () => { const b = btn(frozen ? 'Sürdür' : 'Dondur', () => { frozen = !frozen; ctl.querySelectorAll('.sa-frz').forEach(e => { e.textContent = frozen ? 'Sürdür' : 'Dondur'; e.classList.toggle('on', frozen); }); ctx.fb.tick(); }, 'ghost sa-frz'); b.classList.toggle('on', frozen); return b; };
    const step = (cap, labelOf, dec, inc) => { const v = h('b'); const el = h('div.sa-step', { role: 'group', 'aria-label': cap }, btn('−', () => { dec(); v.textContent = labelOf(); ctx.fb.tick(); }, 'ghost'), h('span.sa-sv', h('small', cap), v), btn('+', () => { inc(); v.textContent = labelOf(); ctx.fb.tick(); }, 'ghost')); v.textContent = labelOf(); return el; };
    const resetLevel = () => { Lmin = Infinity; Lmax = -Infinity; eSum = 0; eT = 0; hist = []; warm = 0; };
    const ctl = h('div.sa-ctl'); ctl.hidden = true;
    function controls() {
      if (view === 'level') {
        const wS = segmented([['A', 'dB(A)'], ['Z', 'dB(Z)']], wA ? 'A' : 'Z', v => { wA = v === 'A'; S.set('wA', wA); resetLevel(); info(); });
        const tS = segmented([['F', 'Hızlı'], ['S', 'Yavaş']], slowT ? 'S' : 'F', v => { slowT = v === 'S'; S.set('slow', slowT); });
        const calS = step('Ofset', () => `${cal >= 0 ? '+' : ''}${cal} dB`, () => { cal = Math.max(40, cal - 1); S.set('cal', cal); resetLevel(); info(); }, () => { cal = Math.min(160, cal + 1); S.set('cal', cal); resetLevel(); info(); });
        const settings = btn('Ayarlar',()=>{
          const panel = ctx.sheet({title:'Seviye ayarları',detent:'half'});
          panel.body.append(h('b','Ağırlıklandırma'),wS.el,h('b','Tepki süresi'),tS.el,calS,btn('Bitti',()=>panel.close(),'primary'));
        },'ghost');
        ctl.replaceChildren(h('div.sa-cr', btn('Sıfırla', () => { resetLevel(); ctx.fb.tick(); }, 'ghost'), settings, freezeB()));
      } else if (view === 'spec') {
        const hb = btn(hold ? 'Tepe tut: açık' : 'Tepe tut', () => { hold = !hold; ph && ph.fill(-200); hb.textContent = hold ? 'Tepe tut: açık' : 'Tepe tut'; hb.classList.toggle('on', hold); ctx.fb.tick(); }, 'ghost'); hb.classList.toggle('on', hold);
        ctl.replaceChildren(h('div.sa-cr', hb, freezeB()));
      } else if (view === 'wave') {
        const ms = () => `${fmtFixed(span / sr * 1000, span / sr < .01 ? 1 : 0)} ms`;
        const SP = [128, 256, 512, 1024, 2048, 4096];
        const tb = step('Pencere', ms, () => { span = SP[Math.max(0, SP.indexOf(span) - 1)] || 1024; S.set('span', span); }, () => { span = SP[Math.min(SP.length - 1, SP.indexOf(span) + 1)] || 1024; S.set('span', span); });
        const tg = btn(trig ? 'Tetik: açık' : 'Tetik: kapalı', () => { trig = !trig; tg.textContent = trig ? 'Tetik: açık' : 'Tetik: kapalı'; tg.classList.toggle('on', trig); ctx.fb.tick(); }, 'ghost'); tg.classList.toggle('on', trig);
        ctl.replaceChildren(h('div.sa-cr', tb, tg, freezeB()));
      } else {
        ctl.replaceChildren(h('div.sa-cr', btn('Temizle', () => { gc && gx.clearRect(0, 0, gc.width, gc.height); ctx.fb.tick(); }, 'ghost'), freezeB()));
      }
    }

    // ── measurement info (the standard block) ──
    const reference = ctx.incoming?.unit==='Hz' ? ctx.incoming.value : null;
    const mi = measInfo(ctx,{actions:body=>{
      const sessions=S.get('analysisSessions',[]);
      const group=h('div.group');
      const render=()=>{
        group.replaceChildren(...sessions.map((item,i)=>row(
          btn(new Date(item.at).toLocaleString('tr-TR')+' · CSV',()=>{
            const csv='Saniye;'+item.unit+';Kalibrasyon (dB)\n'+item.values.map((x,j)=>[(j+1)/10,x,item.cal].join(';')).join('\n');
            download(csv,'ses-'+item.at+'.csv','text/csv');
          }),btn('Sil',()=>{sessions.splice(i,1);S.set('analysisSessions',sessions);render();},'ghost'))));
      };
      render();
      if(mic && hist.length)body.append(btn('Son '+(hist.length/10).toFixed(1)+' sn ölçümünü kaydet',()=>{
        if(sessions.length>=10)return toast('Önce bir oturum sil');
        sessions.unshift({at:Date.now(),unit:wA?'dB(A)':'dB(Z)',cal,values:hist.map(x=>+x.toFixed(2))});
        S.set('analysisSessions',sessions);render();
      }));
      body.append(group);
      if (!mic) return;
      body.append(btn('Grafiği indir',()=>cv.c.toBlob(blob=>blob && download(blob,'analiz.png','image/png'))));
      const profiles=S.get('profiles',[]);
      const name=h('input.input',{placeholder:'Kalibrasyon adı',maxLength:30});
      body.append(name,btn('Ofseti kaydet',()=>{
        if (!name.value.trim()) return name.focus();
        S.set('profiles',[{name:name.value.trim(),cal},...profiles.filter(p=>p.name!==name.value.trim())].slice(0,8));
        toast('Ofset kaydedildi');
      }),...profiles.map(p=>btn(p.name+' · '+p.cal+' dB',()=>{
        cal=p.cal; S.set('cal',cal); resetLevel(); controls(); info(); toast('Ofset uygulandı');
      })));
    }});
    function info() {
      const calOk = cal !== 100;
      mi.set({
        src: 'Mikrofon', unit: wA ? 'dB(A) · tahmini ses basınç düzeyi' : 'dB(Z) · tahmini ses basınç düzeyi',
        short: `Mikrofon · ${wA ? 'dB(A)' : 'dB(Z)'} · ${calOk ? '≈ ±3 dB' : '±10 dB'}${mic ? ` · ${fmt(sr / 1000, 1)} kHz` : ''}`,
        sensor: mic ? `Mikrofon açık · ${fmt(sr / 1000, 1)} kHz örnekleme · yankı ve gürültü bastırma kapalı` : (navigator.mediaDevices?.getUserMedia ? 'Mikrofon var · izin bekleniyor' : 'Bu tarayıcı mikrofonu açamıyor'),
        cal: calOk ? `Kullanıcı ofseti ${cal >= 0 ? '+' : ''}${cal} dB (bilinen bir ses ölçere göre ayarlandı)` : 'Kalibre edilmedi · varsayılan ofset +100 dB. Bilinen bir ses ölçerle aynı sesi ölçüp Ofset’i eşitle.',
        acc: `Seviye: ${calOk ? 'kalibreli ≈ ±3 dB (100 Hz – 8 kHz)' : 'kalibresiz ±10 dB'}; telefon mikrofonu çok yüksek seslerde (≈ 100 dB üstü) doyar. Frekans: FFT ${FFT} nokta, ${fmt(binHz, 1)} Hz çözünürlük, tepe ≈ ±1 Hz.`,
      });
    }
    info();

    // ── analysis ──
    function analyse(dt) {
      const an = mic.an; an.getFloatTimeDomainData(td); an.getFloatFrequencyData(fd);
      let s = 0; for (let i = FFT - 2048; i < FFT; i++) s += td[i] * td[i]; pZ = s / 2048 + 1e-12;
      let tot = 0, wt = 0, best = -1, bv = -200;
      for (let i = 1; i < fd.length - 1; i++) { const f = i * binHz; if (f < 20) continue; if (f > 20000) break; const d = fd[i], p = 10 ** (d / 10); tot += p; wt += p * aw[i]; if (f >= 30 && d > bv && d >= fd[i - 1] && d >= fd[i + 1]) { bv = d; best = i; } if (hold) ph[i] = Math.max(ph[i], d); }
      const pi = wA && tot > 0 ? pZ * wt / tot : pZ;
      pS = pS ? pS + (pi - pS) * (1 - Math.exp(-dt / (slowT ? 1 : .125))) : pi;
      L = Math.max(0, 10 * Math.log10(pS) + cal); fs = Math.max(-120, 10 * Math.log10(pZ));
      warm += dt; eSum += pi * dt; eT += dt;
      if (warm > .5) { Lmin = Math.min(Lmin, L); Lmax = Math.max(Lmax, L); }
      if (warm > .3) histAcc += dt; while (histAcc >= .1) { histAcc -= .1; hist.push(L); mi.sample(L,wA?'dB(A)':'dB(Z)','Mikrofon · Aritmetik ortalama · Kalibrasyon '+cal,0); if (hist.length > HIST) hist.shift(); }
      if (best > 0 && bv > -85) { const a = fd[best - 1], b = fd[best], c = fd[best + 1], p = Math.max(-.5, Math.min(.5, .5 * (a - c) / (a - 2 * b + c || 1))); peakF = (best + p) * binHz; peakDb = bv; } else { peakF = NaN; peakDb = bv; }
      gramColumn();
      mi.stamp();
    }

    // ── spectrogram: an off-screen strip at CSS pixels, one column a frame ──
    let gc = null, gx = null, col = null;
    const GF0 = 30, GF1 = 16000;
    function gramColumn() {
      const W = Math.floor(cv.w), H = Math.floor(cv.h); if (W < 2 || H < 2) return;
      if (!gc || gc.width !== W || gc.height !== H) { const old = gc; gc = document.createElement('canvas'); gc.width = W; gc.height = H; gx = gc.getContext('2d'); if (old) gx.drawImage(old, 0, 0, W, H); col = gx.createImageData(1, H); }
      gx.drawImage(gc, -1, 0);
      for (let y = 0; y < H; y++) { const f = GF0 * Math.pow(GF1 / GF0, 1 - y / H), i = Math.min(fd.length - 1, Math.max(1, Math.round(f / binHz))), [r, gg, b] = inferno((fd[i] + 110) / 90), o = y * 4; col.data[o] = r; col.data[o + 1] = gg; col.data[o + 2] = b; col.data[o + 3] = 255; }
      gx.putImageData(col, W - 1, 0);
    }

    // ── drawing ──
    const INK = a => `rgba(214,224,245,${a})`;
    const FONT = () => `600 10px ${getComputedStyle(document.body).fontFamily}`;
    const LV0 = 20, LV1 = 120;
    function drawLevel(G, W, H) {
      const top = 14, bh = Math.max(16, H * .11), x0 = 30, x1 = W - 12, X = v => x0 + (Math.max(LV0, Math.min(LV1, v)) - LV0) / (LV1 - LV0) * (x1 - x0);
      // bar meter with zones: under 70 calm, 70–85 loud, over 85 harmful with long exposure
      G.fillStyle = INK(.07); G.beginPath(); G.roundRect(x0, top, x1 - x0, bh, bh / 2); G.fill();
      if (L === L) { const gr = G.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#3ddc97'); gr.addColorStop((70 - LV0) / (LV1 - LV0), '#3ddc97'); gr.addColorStop((78 - LV0) / (LV1 - LV0), '#ffc145'); gr.addColorStop((88 - LV0) / (LV1 - LV0), '#ff5a5f'); gr.addColorStop(1, '#ff5a5f');
        G.save(); G.beginPath(); G.roundRect(x0, top, x1 - x0, bh, bh / 2); G.clip(); G.fillStyle = gr; G.fillRect(x0, top, X(L) - x0, bh); G.restore();
        if (Lmax > -Infinity) { G.fillStyle = INK(.9); G.fillRect(X(Lmax) - 1, top - 3, 2, bh + 6); } }
      G.font = FONT(); G.fillStyle = INK(.5); G.textAlign = 'center';
      for (let v = 20; v <= 120; v += 20) G.fillText(v, X(v), top + bh + 13);
      // history: the last 60 s
      const hy0 = top + bh + 28, hy1 = H - 16, Y = v => hy1 - (Math.max(LV0, Math.min(LV1, v)) - LV0) / (LV1 - LV0) * (hy1 - hy0);
      G.textAlign = 'right'; G.strokeStyle = INK(.08); G.lineWidth = 1;
      for (let v = 40; v <= 120; v += 20) { const y = Y(v); G.beginPath(); G.moveTo(x0, y); G.lineTo(x1, y); G.stroke(); G.fillStyle = INK(.45); G.fillText(v, x0 - 5, y + 3); }
      G.setLineDash([4, 4]); G.strokeStyle = 'rgba(255,90,95,.45)'; G.beginPath(); G.moveTo(x0, Y(85)); G.lineTo(x1, Y(85)); G.stroke(); G.setLineDash([]);
      G.textAlign = 'left'; G.fillStyle = INK(.45); G.fillText('60 sn', x0, H - 3); G.textAlign = 'right'; G.fillText('şimdi', x1, H - 3);
      if (hist.length > 1) {
        const n = hist.length, dx = (x1 - x0) / (HIST - 1), xs = x1 - (n - 1) * dx;
        const gr = G.createLinearGradient(0, hy0, 0, hy1); gr.addColorStop(0, ctx.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
        G.beginPath(); G.moveTo(xs, hy1); for (let i = 0; i < n; i++) G.lineTo(xs + i * dx, Y(hist[i])); G.lineTo(x1, hy1); G.closePath(); G.globalAlpha = .35; G.fillStyle = gr; G.fill(); G.globalAlpha = 1;
        G.beginPath(); for (let i = 0; i < n; i++) i ? G.lineTo(xs + i * dx, Y(hist[i])) : G.moveTo(xs, Y(hist[0])); G.strokeStyle = ctx.color; G.lineWidth = 1.6; G.stroke();
        if (eT > 0) { const leq = 10 * Math.log10(eSum / eT) + cal, y = Y(leq); G.setLineDash([2, 3]); G.strokeStyle = INK(.6); G.beginPath(); G.moveTo(x0, y); G.lineTo(x1, y); G.stroke(); G.setLineDash([]); G.fillStyle = INK(.7); G.textAlign = 'left'; G.fillText('Leq', x0 + 4, y - 4); }
      }
    }
    const DB0 = -120, DB1 = -20;
    function drawSpec(G, W, H) {
      const b = 14, Y = d => (H - b) - (Math.max(DB0, Math.min(DB1, d)) - DB0) / (DB1 - DB0) * (H - b);
      G.font = FONT(); G.lineWidth = 1;
      for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = logX(f, W); G.strokeStyle = INK(.08); G.beginPath(); G.moveTo(x, 0); G.lineTo(x, H - b); G.stroke(); G.fillStyle = INK(.5); G.textAlign = 'center'; G.fillText(f >= 1000 ? f / 1000 + 'k' : f, x, H - 3); }
      G.textAlign = 'left'; for (let d = -100; d <= -40; d += 20) { const y = Y(d); G.strokeStyle = INK(.06); G.beginPath(); G.moveTo(0, y); G.lineTo(W, y); G.stroke(); G.fillStyle = INK(.4); G.fillText(d, 4, y - 3); }
      if (!fd) return;
      const path = arr => { G.beginPath(); let first = true; for (let i = 1; i < arr.length; i++) { const f = i * binHz; if (f < 20) continue; if (f > 20000) break; const x = logX(f, W), y = Y(arr[i]); if (first) { G.moveTo(x, y); first = false; } else G.lineTo(x, y); } };
      const gr = G.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, ctx.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
      path(fd); G.lineTo(W, H - b); G.lineTo(logX(20, W), H - b); G.closePath(); G.globalAlpha = .4; G.fillStyle = gr; G.fill(); G.globalAlpha = 1;
      path(fd); G.strokeStyle = ctx.color; G.lineWidth = 1.5; G.stroke();
      if (hold) { path(ph); G.strokeStyle = INK(.55); G.lineWidth = 1; G.stroke(); }
      if (peakF === peakF) { const x = logX(peakF, W), y = Y(peakDb); G.fillStyle = '#fff'; G.beginPath(); G.arc(x, y, 3.5, 0, 7); G.fill(); G.fillStyle = INK(.9); G.textAlign = x > W - 70 ? 'right' : 'left'; G.fillText(`${fmt(peakF, peakF < 1000 ? 1 : 0)} Hz`, x + (x > W - 70 ? -7 : 7), Math.max(12, y - 6)); }
    }
    function drawWave(G, W, H) {
      G.strokeStyle = INK(.07); G.lineWidth = 1;
      for (let i = 1; i < 10; i++) { G.beginPath(); G.moveTo(i * W / 10, 0); G.lineTo(i * W / 10, H); G.stroke(); }
      for (let i = 1; i < 8; i++) { G.beginPath(); G.moveTo(0, i * H / 8); G.lineTo(W, i * H / 8); G.stroke(); }
      G.strokeStyle = INK(.18); G.beginPath(); G.moveTo(0, H / 2); G.lineTo(W, H / 2); G.stroke();
      G.font = FONT(); G.fillStyle = INK(.5); G.textAlign = 'right'; G.fillText(`${fmtFixed(span / sr * 100, span / sr < .01 ? 2 : 1)} ms/bölme`, W - 6, H - 6);
      if (!td) return;
      let s0 = FFT - span; if (trig) for (let i = FFT - span - 1; i > FFT - span - 4096 && i > 0; i--) if (td[i - 1] < 0 && td[i] >= 0) { s0 = i; break; }
      let peak = .02; for (let i = s0; i < s0 + span; i++) peak = Math.max(peak, Math.abs(td[i])); const gain = Math.min(20, .42 / peak);
      G.strokeStyle = ctx.color; G.lineWidth = 2; G.shadowColor = ctx.color; G.shadowBlur = 8; G.beginPath();
      for (let i = 0; i < span; i++) { const x = i / (span - 1) * W, y = H / 2 - td[s0 + i] * gain * H; i ? G.lineTo(x, y) : G.moveTo(x, y); } G.stroke(); G.shadowBlur = 0;
      G.textAlign = 'left'; G.fillStyle = INK(.5); G.fillText(`kazanç ×${fmt(gain, 1)}`, 6, 13);
    }
    function drawGram(G, W, H) {
      if (gc) G.drawImage(gc, 0, 0, W, H);
      G.font = FONT(); G.textAlign = 'left';
      for (const f of [100, 1000, 10000]) { const y = H * (1 - Math.log(f / GF0) / Math.log(GF1 / GF0)); G.fillStyle = 'rgba(0,0,0,.45)'; G.fillRect(0, y - 7, 30, 14); G.fillStyle = INK(.85); G.fillText(f >= 1000 ? f / 1000 + 'k' : f, 4, y + 3); G.strokeStyle = INK(.15); G.beginPath(); G.moveTo(30, y); G.lineTo(W, y); G.stroke(); }
    }

    // ── figures ──
    const D = v => v === v && v > -Infinity && v < Infinity ? fmt(v, 1) : '—';
    const LBL = { level: ['Leq', 'En düşük', 'En yüksek', 'dBFS'], spec: ['Nota', 'Tepe', 'Adım', 'Aralık'], wave: ['Frekans', 'Nota', 'Tepe', 'Örnekleme'], gram: ['Frekans', 'Nota', 'Geçmiş', 'Aralık'] };
    function figures() {
      const nn = peakF === peakF ? noteOf(peakF) : null, note_ = nn ? `${nn.name}${nn.oct} ${nn.cents >= 0 ? '+' : ''}${Math.round(nn.cents)}¢` : '—', hz = peakF === peakF ? `${fmt(peakF, 0)} Hz` : '—';
      setText(lv, L === L ? fmt(L, 1) : '—'); setText(lu, wA ? 'dB(A)' : 'dB(Z)');
      setText(ld, !mic ? 'Mikrofon kapalı' : frozen ? 'Donduruldu' : LEVELS.find(([l]) => L < l)[1]);
      setText(fq, peakF === peakF ? `${fmt(peakF, peakF < 1000 ? 1 : 0)} Hz` : '—'); setText(fn, reference ? 'Hedef '+fmt(reference,1)+' Hz'+(Number.isFinite(peakF)?' · Δ '+fmt(peakF-reference,1)+' Hz':'') : peakF === peakF ? note_ : 'en güçlü frekans');
      const v = view === 'level' ? [D(eT ? 10 * Math.log10(eSum / eT) + cal : NaN), D(Lmin), D(Lmax), D(fs)]
        : view === 'spec' ? [note_, peakDb > -200 && peakF === peakF ? `${fmt(peakDb, 0)} dB` : '—', `${fmt(binHz, 1)} Hz`, '20–20k']
        : view === 'wave' ? [hz, note_, td ? `${fmt(20 * Math.log10(Math.max(1e-6, maxAbs())), 0)} dB` : '—', `${fmt(sr / 1000, 1)} kHz`]
        : [hz, note_, gc ? `${fmt(gc.width / 60, 0)} sn` : '—', '30–16k'];
      st.forEach((x, i) => x.set(v[i]));
    }
    const maxAbs = () => { let m = 0; for (let i = FFT - span; i < FFT; i++) m = Math.max(m, Math.abs(td[i])); return m; };
    const LEVELS = [[30, 'Fısıltı'], [45, 'Sessiz oda'], [60, 'Konuşma'], [75, 'Kalabalık'], [85, 'Trafik · uzun süre riskli'], [100, 'Motosiklet, matkap'], [Infinity, 'İşitme riski']];

    function sync() { seg.set(view); setLabels(LBL[view]); controls(); figures(); }

    let fig = 0;
    ctx.loop(dt => {
      if (mic && !frozen) analyse(dt);
      const G = cv.g, W = cv.w, H = cv.h; if (W < 2) return;
      G.clearRect(0, 0, W, H);
      (view === 'level' ? drawLevel : view === 'spec' ? drawSpec : view === 'wave' ? drawWave : drawGram)(G, W, H);
      if ((fig += dt) > .12) { fig = 0; figures(); }
      return mic ? true : false;
    });

    const main = card(head, cv.wrap, stats, ctl, mi.el); main.classList.add('grow', 'fcg', 'sa'); cv.wrap.classList.add('cv-flex');
    ctx.el.append(h('div.hub-bar',seg.el), main,
      card(note('Seviye, mikrofonun ham sinyalinden (dBFS) bir ofsetle tahmin edilir; A ağırlığı kulağın duyarlılığını izler (IEC 61672), Hızlı 125 ms, Yavaş 1 sn zaman sabitidir. Leq ölçüm boyunca enerjinin ortalamasıdır. Spektrum 8192 noktalı FFT, logaritmik eksen; en güçlü tepe parabolik enterpolasyonla bulunur. Dalga sıfır geçişinde tetiklenir ve otomatik kazançla ölçeklenir. Spektrogramda dikey eksen 30 Hz – 16 kHz, zaman sağdan sola akar. Ses kaydedilmez ve cihazdan çıkmaz.')));
    sync();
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
    ctx.el.append(card(k.el, nt, row(play)), card(seg.el, label('SES SEVİYESİ'), vol, h('div.spacer'), ff.el), ctx.extra('Hazır frekanslar', pre, btn('Analizörde referans al',()=>ctx.sendData('03.02','quantity',{value:toF(k.value),unit:'Hz'},{tab:'spec'})), note('Kadran logaritmiktir: tam tur ≈ 5,6 kat frekans. Yüksek frekansları ve yüksek sesi dikkatli kullan; hoparlöre ve kulağa zarar verebilir.')));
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

  '03.05': { mount(ctx) { // Akort cihazı: chromatic, or an instrument's strings (tap one: hear it, and tune only that one)
    const S = ctx.store; let a4 = S.get('a4', 440), mic = null, inst = TUNERS[S.get('inst', 'chrom')] ? S.get('inst', 'chrom') : 'chrom', lock = null;
    const setOf = () => { const T = TUNERS[inst]; if (!T.sets) return null; const k = S.get('set.' + inst, T.sets[0][0]); return T.sets.find(s => s[0] === k) || T.sets[0]; };
    const hz = n => a4 * Math.pow(2, (midiOf(n) - 69) / 12);
    // the reading
    const big = h('div.tu-note', '—'), sub = h('div.tu-sub'), hint = h('div.tu-hint', 'Akort için mikrofon gerekli'), fq = h('div.tu-hz mono');
    const meter = h('div.tu-meter', { html: `<svg viewBox="-160 0 320 64" aria-hidden="true"><rect class="ok" x="-10.4" y="8" width="20.8" height="38" rx="4"/>${Array.from({ length: 21 }, (_, i) => { const c = i * 5 - 50, x = c * 2.6, b = c % 25 === 0; return `<line x1="${x}" x2="${x}" y1="${b ? 10 : 18}" y2="${b ? 44 : 36}" class="${c === 0 ? 'z' : b ? 'b' : ''}"/>${b ? `<text x="${x}" y="60">${c > 0 ? '+' + c : c}</text>` : ''}`; }).join('')}<text x="-152" y="32" class="fl">♭</text><text x="152" y="32" class="sh">♯</text><rect class="nd" x="-3.5" y="4" width="7" height="46" rx="3.5"/></svg>` });
    const nd = meter.querySelector('.nd');
    // the instrument
    const strings = h('div.tu-str'), lockNote = h('div.tu-lock');
    const instrument = h('select.input', {'aria-label':'Enstrüman', onchange:()=>{
      inst = instrument.value; S.set('inst',inst); lock = null; build(); ctx.fb.tick();
    }}, Object.entries(TUNERS).map(([k,T])=>h('option',{value:k,selected:k===inst},T.name)));
    const instRow = h('div.tu-inst',instrument);
    const setSel = h('select.input.tu-set', { 'aria-label': 'Akort düzeni', onchange: () => { S.set('set.' + inst, setSel.value); lock = null; build(); } }), setRow = h('div.tu-row', setSel);
    const a4v = h('b.mono'), a4Set = v => { a4 = Math.min(466, Math.max(415, v)); S.set('a4', a4); a4v.textContent = `A4 ${a4}`; build(); miCal(); };
    const a4Row = h('div.tu-a4', h('button.btn.ghost', { type: 'button', 'aria-label': 'A4 bir Hz pes', onclick: () => a4Set(a4 - 1) }, '−'), a4v, h('button.btn.ghost', { type: 'button', 'aria-label': 'A4 bir Hz tiz', onclick: () => a4Set(a4 + 1) }, '+'));
    a4v.addEventListener('click', () => a4Set(a4 === 440 ? 432 : 440)); a4v.title = 'Dokun: 440 ↔ 432';
    // a reference tone: a soft pluck, so you can tune by ear too
    const ping = f => { const ac = ctx.fb.ctx; if (!ac) return; const t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.8); g.connect(ac.destination);
      [[1, 'triangle', 1], [2, 'sine', .28]].forEach(([m, type, v]) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = f * m; og.gain.value = v; o.connect(og).connect(g); o.start(t); o.stop(t + 1.9); }); };
    const pick = n => { lock = lock === n ? null : n; if (lock) ping(hz(n)); mark(lock); ctx.fb.select(); lockNote.textContent = lock ? `${label(n)} kilitli · tekrar dokun: otomatik` : 'Otomatik: en yakın tel'; };
    const label = n => TUNERS[inst].solf ? `${solf(n)} (${nice(n)})` : nice(n);
    let notes = [], marks = [];
    function build() {
      const T = TUNERS[inst], st = setOf();
      instrument.value = inst;
      setSel.hidden = !st || T.sets.length < 2; setRow.hidden = setSel.hidden; if (st) setSel.replaceChildren(...T.sets.map(([k, t]) => h('option', { value: k, selected: k === st[0] }, t)));
      a4v.textContent = `A4 ${a4}`;
      notes = st ? st[2].split(' ') : [];
      if (T.tines) {   // a kalimba: its tines as they sit on the board, the longest (lowest) in the middle
        const n = notes.length, w = 300 / n, mid = (n - 1) / 2;
        strings.className = 'tu-str tines'; strings.innerHTML = `<svg viewBox="0 0 300 118"><rect class="board" x="0" y="0" width="300" height="118" rx="14"/><rect class="bridge" x="6" y="16" width="288" height="7" rx="3"/>${notes.map((nt, i) => { const len = 86 - Math.abs(i - mid) * 7.2, x = i * w + w * .18; return `<g data-n="${nt}" class="tine"><rect x="${x}" y="10" width="${w * .64}" height="${len}" rx="${w * .3}"/><text x="${x + w * .32}" y="${10 + len + 11}">${nt[0]}${nt.length > 2 ? '♯' : ''}<tspan dy="-3">${nt.slice(-1) === '4' ? '' : nt.slice(-1) === '5' ? '•' : '••'}</tspan></text></g>`; }).join('')}</svg>`;
        marks = [...strings.querySelectorAll('.tine')]; marks.forEach(g => g.addEventListener('click', () => pick(g.dataset.n)));
      } else {
        strings.className = 'tu-str'; marks = notes.map((nt, i) => h('button.tu-s', { type: 'button', 'data-n': nt, onclick: () => pick(nt) }, h('b', T.solf ? solf(nt) : nice(nt)), h('small', T.courses ? `${T.courses[i]} · ${nice(nt)}` : solf(nt))));
        strings.replaceChildren(...marks);
      }
      strings.hidden = lockNote.hidden = !notes.length;
      if (lock && !notes.includes(lock)) lock = null;
      mark(lock); lockNote.textContent = lock ? `${label(lock)} kilitli · tekrar dokun: otomatik` : 'Otomatik: en yakın tel · dokun: sesini dinle ve kilitle';
    }
    const mark = (n, ok) => marks.forEach(m => { m.classList.toggle('on', m.dataset.n === n); m.classList.toggle('good', !!ok && m.dataset.n === n); m.classList.toggle('lock', m.dataset.n === lock); });
    const mi = measInfo(ctx, { src: 'Mikrofon: sesin perdesi (otokorelasyon)', unit: 'Hertz (Hz), nota ve cent (yarım ses = 100 cent)', short: 'Mikrofon · cent · ±1 cent',
      sensor: navigator.mediaDevices?.getUserMedia ? 'Mikrofon var · izin bekleniyor' : 'Bu tarayıcı mikrofonu açamıyor',
      acc: 'Sabit, temiz bir tonda ≈ ±1 cent; yeşil gösterge ±4 cent. Çok pes tellerde (< 60 Hz) ve gürültülü ortamda okuma oynar.' });
    const miCal = () => mi.set({ cal: `Referans A4 = ${a4} Hz${a4 === 440 ? ' (standart)' : ''}. Mikrofon için kalibrasyon gerekmez: frekans, cihazın saatine göre ölçülür.` });
    miCal();
    const g = micGate(ctx, m => { mic = m; hint.textContent = m ? 'Bir tel çal' : 'Akort için mikrofon gerekli'; if (!m) { mi.reset(); mi.set({sensor:'Mikrofon kapalı'}); return; } mi.set({ sensor: `Mikrofon açık · ${fmt(m.ac.sampleRate / 1000, 1)} kHz örnekleme` }); }, 4096);
    const buf = new Float32Array(4096); let sm = 0, hist = [], inTune = false, quiet = 0;
    ctx.loop(() => {
      if (!mic) return; mic.an.getFloatTimeDomainData(buf); const f = pitch(buf, mic.ac.sampleRate);
      if (f < 27 || f > 2100) { if (++quiet > 40) { meter.classList.add('idle'); big.classList.add('dim'); } return; }
      quiet = 0; meter.classList.remove('idle'); big.classList.remove('dim'); mi.stamp();
      mi.sample(f,'Hz','Akort'); hist.push(f); if (hist.length > 5) hist.shift(); const med = [...hist].sort((a, b) => a - b)[hist.length >> 1];
      sm = sm && Math.abs(Math.log2(med / sm)) < .03 ? sm * .6 + med * .4 : med;
      let n = noteOf(sm, a4), cents = n.cents, tgt = null;
      if (notes.length) {
        tgt = lock || notes.reduce((a, b) => Math.abs(Math.log(hz(b) / sm)) < Math.abs(Math.log(hz(a) / sm)) ? b : a);
        cents = 1200 * Math.log2(sm / hz(tgt));
        big.textContent = TUNERS[inst].solf ? solf(tgt) : nice(tgt).replace(/\d+$/, ''); sub.textContent = TUNERS[inst].solf ? nice(tgt) : `${solf(tgt)} · ${tgt.slice(-1)}. oktav`;
      } else { big.textContent = n.name; sub.textContent = `${SOLF_N[n.name]} · ${n.oct}. oktav`; }
      const c = Math.max(-50, Math.min(50, cents)), ok = Math.abs(cents) < 4;
      nd.setAttribute('transform', `translate(${(c * 2.6).toFixed(1)} 0)`); meter.classList.toggle('good', ok); big.classList.toggle('good', ok);
      const far = Math.abs(cents) > 50;
      hint.textContent = ok ? 'Akort tamam' : far ? (cents < 0 ? `Çok pes · ${tgt ? 'teli epey ger' : 'yukarı'}` : `Çok tiz · ${tgt ? 'teli epey gevşet' : 'aşağı'}`) : `${cents > 0 ? '+' : '−'}${Math.round(Math.abs(cents))} cent · ${cents < 0 ? (tgt ? 'biraz ger' : 'pes') : (tgt ? 'biraz gevşet' : 'tiz')}`;
      hint.classList.toggle('good', ok); fq.textContent = `${fmt(sm, 1)} Hz${tgt ? ` / ${fmt(hz(tgt), 1)}` : ''}`;
      mark(tgt, ok); if (ok && !inTune) ctx.fb.tick(true); inTune = ok;
    });
    build(); meter.classList.add('idle');
    ctx.fit = true;
    const main = card(h('div.tu-disp', big, sub), meter, hint, fq, strings, lockNote, mi.el); main.classList.add('grow', 'fcg', 'tu-card');
    instRow.append(a4Row);
    ctx.el.append(main, g, card(instRow, setRow), card(note('Perde otokorelasyonla bulunur; ±4 cent içinde gösterge yeşile döner. Bir tele dokunursan sesini çalar ve yalnızca o teli dinler; yine dokununca en yakın teli kendisi seçer. A4 değerine dokunmak 440 ile 432 arasında geçiş yapar. Bağlama düzenleri alt · orta · üst sırasıyla, La = A3 kabul edilerek verilir; bağlamanı daha pes akort ediyorsan Kromatik’i kullan. Sessiz bir ortamda teli tek tek çal.')));
  } },

  '03.06': { mount(ctx) { // Ses kaydedici
    let mic = null, rec = null, t0 = 0, closed=false;
    const items=[];
    const cv = canvasBox(ctx, .35), time = readout('00:00', '', 'mid'), listEl = h('div.list');
    const go = btn('Kaydı başlat', () => rec ? stop() : start(), 'primary big');
    const g = h('p.note.keep',{role:'status'},'Kayıtlar bu oturumda kalır. Çıkmadan önce kaydet.');
    const device=mediaSession(ctx,()=>{
      if (rec) stop();
      mic?.release(); mic=null;
    });
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    async function start() {
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return toast('Bu cihazda ses kaydı kullanılamıyor');
      go.disabled=true;
      g.textContent='Mikrofon bekleniyor…';
      try {
        ctx.fb.unlock();
        mic=await openMic(ctx,device);
        const r=new MediaRecorder(mic.stream,mime?{mimeType:mime}:undefined);
        const parts=[];
        r.ondataavailable=e=>{if(e.data.size) parts.push(e.data);};
        r.onstop=()=>{
          if (closed) return;
          const blob=new Blob(parts,{type:r.mimeType || mime || 'audio/webm'});
          if (blob.size) {
            items.unshift({url:URL.createObjectURL(blob),blob,n:items.length+1,dur:(Date.now()-t0)/1000});
            render();
          }
          rec=null; device.stop();
          go.disabled=false; go.textContent='Kaydı başlat'; go.classList.remove('danger');
          g.textContent=blob.size?'Kayıt hazır. Çıkmadan önce kaydet.':'Ses alınamadı. Tekrar dene.';
        };
        r.start(250); rec=r; t0=Date.now(); go.textContent='Durdur'; go.classList.add('danger');
        g.textContent='Kayıt sürüyor'; ctx.fb.select();
      } catch(e) {
        device.stop();
        const denied=e.name==='NotAllowedError';
        g.textContent=denied?permissionHelp('Mikrofon'):e.name==='AbortError'?'Kayıt başlatılmadı.':errorText(e);
        if (denied && globalThis.ToolestDevice?.settings) g.append(settingsButton());
      } finally { go.disabled=false; }
    }
    function stop() {
      if (!rec || rec.state==='inactive') return;
      go.disabled=true; rec.stop(); ctx.fb.success();
    }
    function render() {
      const ext = (mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm');
      listEl.replaceChildren(...items.map(it => h('div.li', h('div.grow', h('div', `Kayıt ${it.n}`), h('small', `${fmtFixed(it.dur, 1)} sn · ${fmt(it.blob.size / 1024, 0)} KB`)), h('audio', { controls: true, src: it.url, style: { maxWidth: '50%' } }), h('button.ghost-btn', { 'aria-label':'Kaydı analiz et',onclick:()=>analyzeRecording(ctx,it) },'∿'), h('button.ghost-btn', { 'aria-label':'Kaydı kaydet',onclick: () => download(it.blob, `toolest-kayit-${it.n}.${ext}`) }, '⇩'))));
    }
    ctx.cleanup(() => { closed=true; stop(); items.forEach(i => URL.revokeObjectURL(i.url)); });
    const buf = new Float32Array(2048);
    ctx.loop(() => {
      if (rec) time.set(new Date(Date.now() - t0).toISOString().substr(14, 5));
      const G = cv.g, W = cv.w, H = cv.h; G.clearRect(0, 0, W, H); if (!mic) return; mic.an.getFloatTimeDomainData(buf);
      G.strokeStyle = rec ? '#ff6b6b' : ctx.color; G.lineWidth = 2; G.beginPath(); for (let i = 0; i < buf.length; i += 4) { const x = i / buf.length * W, y = H / 2 + buf[i] * H * .9; i ? G.lineTo(x, y) : G.moveTo(x, y); } G.stroke();
    });
    ctx.el.append(card(cv.wrap, h('div.spacer'), time.el, g, row(go)), h('section.card.recordings', label('KAYITLAR (BU OTURUM)'), listEl, note('Kayıtlar yalnızca bu oturumda bellekte tutulur ve araçtan çıkınca silinir. Saklamak için ⇩ ile indir.')));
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
    const mi = measInfo(ctx, { src:'Son 16 dokunuş arasındaki ortalama süre', short:'Dokunma · BPM', unit:'Dakikadaki vuruş sayısı ve milisaniye', sensor:'Ekran veya boşluk tuşu. Mikrofon kullanılmaz.', cal:'En az 3 vuruş gerekir. 3 saniyelik arada seri yenilenir.', acc:'Kararlılık, vuruş aralıklarının standart sapmasıdır. Daha düzenli vuruşlar daha düşük değer verir.' });
    let taps = []; const out = readout('—', 'BPM', 'huge'), info = note('En az 3 kez dokun. 3 sn ara verirsen yeniden başlar.'), st = stat('Kararlılık');
    const pad = h('button.tapbig', { type: 'button' }, 'Dokun');
    const tap = () => {
      const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 3000) taps = []; taps.push(t); if (taps.length > 16) taps.shift();
      ctx.fb.tick(true); pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 90);
      if (taps.length < 3) { mi.reset(); st.set('—'); out.set('—'); info.textContent = (3-taps.length)+' kez daha dokun'; return; }
      if (taps.length >= 3) { mi.stamp(); const iv = taps.slice(1).map((x, i) => x - taps[i]), m = iv.reduce((a, b) => a + b) / iv.length, sd = Math.sqrt(iv.reduce((a, b) => a + (b - m) ** 2, 0) / iv.length); mi.sample(60000/m,'BPM','Dokunma',0); const bpm = fmtFixed(60000 / m, 1); out.set(bpm); ctx.store.set('lastBpm',bpm); st.set(`±${fmtFixed(sd, 0)} ms`); info.textContent = `${taps.length} vuruş`; }
    };
    pad.addEventListener('pointerdown', tap); ctx.listen(window, 'keydown', e => { if (e.code === 'Space') { e.preventDefault(); tap(); } });
    ctx.el.append(card(out.el, pad, st.el, info, mi.el, row(btn('Sıfırla', () => { taps = []; ctx.store.set('lastBpm',null); mi.reset(); st.set('—'); info.textContent='En az 3 kez dokun.'; out.set('—'); }, 'ghost'))));
  } },
};
