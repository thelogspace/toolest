// 05 Optic — light, colour, camera. Camera frames are processed locally and never uploaded.
import { h, card, row, grid, btn, readout, stat, field, select, segmented, note, label, gate, css, fmt, copy, toast, download, textarea, errorText } from '../ui.js';
import { encodeQR, qrToCanvas, qrToSvg } from '../lib/qr.js';

export const hexRgb = hex => { let s = hex.replace('#', '').trim(); if (s.length === 3) s = s.split('').map(c => c + c).join(''); if (!/^[0-9a-f]{6}$/i.test(s)) return null; const n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgbHex = ([r, g, b]) => '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('').toUpperCase();
export function rgbHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [hh, s * 100, l * 100]; }
export function hslRgb([hh, s, l]) { s /= 100; l /= 100; const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
const cmyk = ([r, g, b]) => { const k = 1 - Math.max(r, g, b) / 255; if (k === 1) return [0, 0, 0, 100]; return [(1 - r / 255 - k) / (1 - k), (1 - g / 255 - k) / (1 - k), (1 - b / 255 - k) / (1 - k), k].map(x => Math.round(x * 100)); };
const lum = rgb => { const [r, g, b] = rgb.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
function kelvinRgb(K) { const t = K / 100; let r, g, b; if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; } else { r = 329.698727446 * Math.pow(t - 60, -.1332047592); g = 288.1221695283 * Math.pow(t - 60, -.0755148492); b = 255; } return [r, g, b].map(x => Math.max(0, Math.min(255, x))); }

async function openCam(ctx, facing = 'environment', extra = {}) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera erişimi için uygulama HTTPS üzerinden açılmalı.');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, ...extra }, audio: false });
  ctx.cleanup(() => stream.getTracks().forEach(t => t.stop()));
  const video = h('video.video', { playsInline: true, muted: true, autoplay: true }); video.setAttribute('playsinline', ''); video.srcObject = stream; await video.play().catch(() => {});
  return { stream, video, track: stream.getVideoTracks()[0] };
}
const colorRows = rgb => { const hsl = rgbHsl(rgb), c = cmyk(rgb), hex = rgbHex(rgb); return [['HEX', hex], ['RGB', `rgb(${rgb.map(Math.round).join(', ')})`], ['HSL', `hsl(${Math.round(hsl[0])}, ${Math.round(hsl[1])}%, ${Math.round(hsl[2])}%)`], ['CMYK', c.join('%, ') + '%']].map(([k, v]) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(v) }, h('div', { style: { width: '64px', color: 'var(--muted)', fontSize: '12px', fontWeight: 700 } }, k), h('div.grow.mono', v))); };

css('optic', `.big-swatch{height:150px;border-radius:20px;border:1px solid var(--line);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),0 20px 40px -24px #000;transition:background .15s}
.pal{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pal .swatch{min-width:0;overflow:hidden}@media (max-width:380px){.pal{gap:5px}.pal .swatch{font-size:10px}}.pal .swatch{height:110px;align-items:flex-end}
.cam-wrap{position:relative;border-radius:18px;overflow:hidden;background:#000}.cam-wrap .reticle{position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.5);pointer-events:none}
.mag video{transform-origin:center;transition:transform .2s}
.lightpanel{position:fixed;inset:0;z-index:80;display:grid;place-items:end center;padding-bottom:calc(var(--safe-b) + 30px);transition:background .2s}
.lightpanel .ctrl{background:rgba(0,0,0,.35);backdrop-filter:blur(10px);border-radius:20px;padding:14px;width:min(92vw,420px);transition:opacity .3s}
.lightpanel.hideui .ctrl{opacity:0;pointer-events:none}
.ring{position:fixed;inset:0;z-index:80;background:#fff;display:grid;place-items:center}.ring video{width:78vw;max-width:520px;border-radius:50%;aspect-ratio:1;object-fit:cover;transform:scaleX(-1)}
.qr-out{background:#fff;border-radius:18px;padding:12px;display:grid;place-items:center}.qr-out canvas{width:100%;max-width:340px;image-rendering:pixelated;height:auto}
.preview{max-width:100%;border-radius:14px;display:block;margin:0 auto}`);

async function wakeLock(ctx) { try { const l = await navigator.wakeLock?.request('screen'); if (l) ctx.cleanup(() => l.release().catch(() => {})); } catch {} }

export default {
  '05.01': { mount(ctx) { // Renk seçici
    const S = ctx.store; let rgb = hexRgb(S.get('c', '#6EE7D2'));
    const sw = h('div.big-swatch'), list = h('div.list'), input = h('input', { type: 'color', value: rgbHex(rgb).toLowerCase(), oninput: () => set(hexRgb(input.value)) });
    function set(c) { rgb = c; sw.style.background = rgbHex(c); list.replaceChildren(...colorRows(c)); S.set('c', rgbHex(c)); input.value = rgbHex(c).toLowerCase(); }
    const tools = row();
    if (window.EyeDropper) tools.append(btn('Ekrandan seç (damlalık)', async () => { try { const r = await new EyeDropper().open(); set(hexRgb(r.sRGBHex)); ctx.fb.success(); } catch {} }));
    const camBox = h('div');
    tools.append(btn('Kameradan seç', async () => {
      try {
        const { video } = await openCam(ctx); const reticle = h('div.reticle'), wrap = h('div.cam-wrap', video, reticle); camBox.replaceChildren(wrap, note('Hedef halkadaki renk canlı okunur. Dokunarak dondur.'));
        const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let frozen = false;
        wrap.addEventListener('click', () => { frozen = !frozen; ctx.fb.tick(true); frozen ? video.pause() : video.play(); });
        ctx.loop(() => { if (frozen || !video.videoWidth) return; c.width = 9; c.height = 9; g.drawImage(video, video.videoWidth / 2 - 4, video.videoHeight / 2 - 4, 9, 9, 0, 0, 9, 9); const d = g.getImageData(0, 0, 9, 9).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; set([r / n, gg / n, b / n]); });
      } catch (e) { toast(errorText(e)); }
    }));
    set(rgb);
    ctx.el.append(card(sw, h('div.spacer'), input, h('div.spacer'), tools, camBox), card(list, note('Satıra dokunarak kopyala. Kamera ile okunan renk ışık ve beyaz dengesinden etkilenir.')));
  } },

  '05.02': { mount(ctx) { // RGB/HEX
    let rgb = [110, 231, 210]; const sw = h('div.big-swatch');
    const hex = h('input.input.mono', { value: '#6EE7D2', style: { fontSize: '24px', textAlign: 'center' } });
    const sl = ['R', 'G', 'B'].map((n, i) => { const s = h('input', { type: 'range', min: 0, max: 255, value: rgb[i], oninput: () => { rgb[i] = +s.value; sync('s'); } }); return { n, s, v: h('span.mono', String(rgb[i])) }; });
    const hs = ['H', 'S', 'L'].map((n, i) => { const s = h('input', { type: 'range', min: 0, max: i ? 100 : 360, value: 0, oninput: () => { rgb = hslRgb(hs.map(x => +x.s.value)); sync('h'); } }); return { n, s, v: h('span.mono') }; });
    const list = h('div.list');
    function sync(from) {
      sw.style.background = rgbHex(rgb); if (from !== 'x') hex.value = rgbHex(rgb);
      sl.forEach((x, i) => { if (from !== 's') x.s.value = Math.round(rgb[i]); x.v.textContent = Math.round(rgb[i]); });
      const hl = rgbHsl(rgb); hs.forEach((x, i) => { if (from !== 'h') x.s.value = Math.round(hl[i]); x.v.textContent = Math.round(hl[i]) + (i ? '%' : '°'); });
      list.replaceChildren(...colorRows(rgb));
    }
    hex.addEventListener('input', () => { const c = hexRgb(hex.value); if (c) { rgb = c; sync('x'); } });
    const sliders = arr => arr.map(x => h('div.row', { style: { flexWrap: 'nowrap' } }, h('b', { style: { width: '18px' } }, x.n), x.s, h('div', { style: { width: '48px', textAlign: 'right' } }, x.v)));
    sync();
    ctx.el.append(card(sw, h('div.spacer'), h('div.field-box', hex)), card(label('RGB'), ...sliders(sl), label('HSL'), ...sliders(hs)), card(list));
  } },

  '05.03': { mount(ctx) { // QR okuyucu
    const out = h('div'), camBox = h('div');
    const supported = 'BarcodeDetector' in window;
    const g = gate({ title: 'QR okuyucu', text: 'Kamera görüntüsü cihazda çözülür, hiçbir yere gönderilmez.', button: 'Kamerayı aç', unsupported: supported ? null : 'Bu tarayıcı yerleşik barkod çözücü (BarcodeDetector) sunmuyor. Android Chrome’da çalışır; iOS Safari’de şu an desteklenmiyor. Alternatif olarak sistem kamera uygulaması QR okuyabilir.', run: async () => {
      const det = new BarcodeDetector({ formats: ['qr_code'] }); const { video } = await openCam(ctx); camBox.replaceChildren(h('div.cam-wrap', video, h('div.reticle', { style: { width: '220px', height: '220px', margin: '-110px', borderRadius: '24px' } })));
      let last = '', busy = false;
      ctx.every(async () => {
        if (busy || !video.videoWidth) return; busy = true;
        try { const r = await det.detect(video); if (r[0] && r[0].rawValue !== last) { last = r[0].rawValue; ctx.fb.success(); show(last); } } catch {} busy = false;
      }, 220);
    } });
    function show(v) {
      const isUrl = /^https?:\/\//i.test(v);
      out.replaceChildren(card(label('SONUÇ'), h('div.out', v), h('div.spacer'), row(btn('Kopyala', () => copy(v)), isUrl ? btn('Bağlantıyı aç', () => { if (confirm(`Bu bağlantı açılsın mı?\n\n${v}`)) window.open(v, '_blank', 'noopener'); }, 'primary') : null), isUrl ? note('Bağlantıyı açmadan önce adresi kontrol et.') : null));
    }
    ctx.el.append(g, camBox, out);
  } },

  '05.04': { mount(ctx) { // QR üretici
    const S = ctx.store; const ta = textarea({ value: S.get('t', 'https://'), rows: 3 }); let ecl = S.get('e', 'M');
    const seg = segmented([['L', 'L 7%'], ['M', 'M 15%'], ['Q', 'Q 25%'], ['H', 'H 30%']], ecl, v => { ecl = v; S.set('e', v); run(); });
    const cv = document.createElement('canvas'), info = note(''); let qr = null;
    function run() { const t = ta.value; S.set('t', t); if (!t) { info.textContent = 'Metin gir.'; return; } try { qr = encodeQR(t, ecl); qrToCanvas(qr, cv, 10, 4); const up = qr.ecl !== ecl ? ` (${ecl} seçildi; aynı boyuta sığdığı için ${qr.ecl}’ye yükseltildi)` : ''; info.textContent = `Sürüm ${qr.version} · ${qr.size}×${qr.size} modül · hata düzeltme ${qr.ecl}${up} · maske ${qr.mask} · ${new TextEncoder().encode(t).length} bayt`; } catch (e) { info.textContent = e.message; } }
    ta.addEventListener('input', run);
    const wifi = btn('Wi-Fi şablonu', () => { ta.value = 'WIFI:T:WPA;S:AğAdı;P:şifre;;'; run(); }, 'ghost');
    run();
    ctx.el.append(card(ta, h('div.spacer'), seg.el, row(wifi)), card(h('div.qr-out', cv), info, h('div.spacer'), row(btn('PNG indir', () => cv.toBlob(b => download(b, 'toolest-qr.png'))), btn('SVG indir', () => qr && download(qrToSvg(qr), 'toolest-qr.svg', 'image/svg+xml')))),
      card(note('QR kodlayıcı cihazda çalışır (ISO/IEC 18004, bayt modu, sürüm 1–40). Sığıyorsa hata düzeltme seviyesi otomatik yükseltilir.')));
  } },

  '05.05': { mount(ctx) { // Büyüteç
    const box = h('div.mag'), ctrls = h('div'); let zoom = 2;
    const g = gate({ title: 'Büyüteç', text: 'Arka kamera ile yakınlaştırır. Donanım zoom’u varsa onu kullanır.', button: 'Kamerayı aç', run: async () => {
      const { video, track } = await openCam(ctx); const wrap = h('div.cam-wrap', video); box.replaceChildren(wrap);
      const caps = track.getCapabilities?.() || {}, hw = caps.zoom;
      const sl = h('input', { type: 'range', min: hw ? hw.min : 1, max: hw ? Math.min(hw.max, 10) : 8, step: .1, value: hw ? Math.min(hw.max, 2) : 2, oninput: () => apply() });
      const apply = () => { zoom = +sl.value; if (hw) track.applyConstraints({ advanced: [{ zoom }] }).catch(() => {}); else video.style.transform = `scale(${zoom})`; zl.textContent = `${zoom.toFixed(1)}×`; };
      const zl = h('b.mono', '2×'); let frozen = false;
      ctrls.replaceChildren(card(row(h('span', 'Yakınlık'), zl), sl, h('div.spacer'), row(btn('Dondur', e => { frozen = !frozen; frozen ? video.pause() : video.play(); e.currentTarget.textContent = frozen ? 'Devam' : 'Dondur'; }), caps.torch ? btn('Işık', e => { const on = !e.currentTarget.classList.contains('on'); e.currentTarget.classList.toggle('on', on); track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); }) : null), note(hw ? 'Donanım zoom’u kullanılıyor.' : 'Dijital yakınlaştırma (görüntü büyütme).')));
      apply();
    } });
    ctx.el.append(g, box, ctrls);
  } },

  '05.06': { mount(ctx) { // El feneri
    // The web has no torch API of its own: the flash belongs to a camera track. So the torch opens the back
    // camera that actually has a flash, at the lowest resolution, with no preview, and lets go of the camera
    // a few seconds after the light goes off (the camera indicator goes out with it).
    let track = null, stream = null, on = false, mode = 'steady', timer = 0, idle = 0, busy = false;
    const S = ctx.store, big = h('button.tapbig', { type: 'button', style: { width: 'min(60vw,220px)' } }, 'KAPALI'), msg = note('');
    const fallback = h('a.btn.ghost', { href: '#/t/05.07', hidden: true }, 'Ekran ışığını aç');
    const release = () => { clearTimeout(idle); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; track = null; };
    async function acquire() {
      if (track && track.readyState === 'live') return track;
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera erişimi için uygulama HTTPS üzerinden açılmalı.');
      const lo = { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 5 } };
      const tryDev = async id => { const st = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, ...lo } : { facingMode: { ideal: 'environment' }, ...lo }, audio: false }); const t = st.getVideoTracks()[0]; if ((t.getCapabilities?.() || {}).torch) return { st, t }; st.getTracks().forEach(x => x.stop()); return null; };
      let got = S.get('dev', null) ? await tryDev(S.get('dev')).catch(() => null) : null;
      if (!got) got = await tryDev(null);
      if (!got) {      // several back cameras: find the one with the flash
        const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
        for (const d of devs) { got = await tryDev(d.deviceId).catch(() => null); if (got) break; }
      }
      if (!got) throw Object.assign(new Error('Bu cihaz ya da tarayıcı flaşı sitelere açmıyor (iPhone’da Safari ve bazı Android cihazlarda desteklenmez).'), { name: 'NoTorch' });
      stream = got.st; track = got.t; const id = track.getSettings?.().deviceId; if (id) S.set('dev', id);
      return track;
    }
    async function setTorch(v) {
      on = v; big.textContent = v ? 'AÇIK' : 'KAPALI'; big.classList.toggle('hit', v);
      clearTimeout(idle);
      if (v) { try { await acquire(); await track.applyConstraints({ advanced: [{ torch: true }] }); } catch (e) { on = false; big.textContent = 'KAPALI'; big.classList.remove('hit'); throw e; } }
      else if (track) { await track.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {}); if (mode === 'steady') idle = setTimeout(release, 6000); }
    }
    const fail = e => { msg.textContent = e.name === 'NoTorch' ? e.message : errorText(e); fallback.hidden = false; ctx.fb.error(); stop(); };
    const seg = segmented([['steady', 'Sabit'], ['strobe', 'Flaş'], ['sos', 'SOS']], mode, v => { mode = v; run(); });
    const stop = () => { clearInterval(timer); clearTimeout(timer); };
    async function run() {
      stop(); if (mode === 'steady') return;
      try { await acquire(); } catch (e) { return fail(e); }
      if (mode === 'strobe') { let s = false; timer = setInterval(() => { s = !s; setTorch(s).catch(() => {}); }, 120); return; }
      const P = '...---...'.split('').flatMap(c => [[true, c === '.' ? 200 : 600], [false, 200]]).concat([[false, 1400]]); let i = 0;
      const step = () => { const [v, d] = P[i++ % P.length]; setTorch(v).catch(() => {}); timer = setTimeout(step, d); }; step();
    }
    big.addEventListener('click', async () => {
      if (busy) return; busy = true; stop(); mode = 'steady'; seg.set('steady');
      try { await setTorch(!on); msg.textContent = ''; ctx.fb.tick(true); } catch (e) { fail(e); } finally { busy = false; }
    });
    ctx.listen(document, 'visibilitychange', () => { if (document.hidden && !on) release(); });
    ctx.cleanup(() => { stop(); if (track) track.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {}); release(); });
    ctx.el.append(card(big, seg.el, msg, row(fallback)), card(note('Tarayıcılar flaşa yalnızca kamera üzerinden erişebilir. Bu yüzden ilk açılışta kamera izni istenir ve fener yanarken telefon kamera göstergesini yakar. Görüntü alınmaz, kaydedilmez; fener söndükten birkaç saniye sonra kamera tamamen kapatılır.')));
  } },

  '05.07': { mount(ctx) { // Ekran ışığı
    const S = ctx.store; let K = S.get('k', 5000), br = S.get('br', 1), custom = null;
    const panel = h('div.lightpanel'), kl = h('b.mono');
    const ks = h('input', { type: 'range', min: 1800, max: 10000, step: 100, value: K, oninput: () => { K = +ks.value; custom = null; S.set('k', K); paint(); } });
    const bs = h('input', { type: 'range', min: .05, max: 1, step: .01, value: br, oninput: () => { br = +bs.value; S.set('br', br); paint(); } });
    const cols = row(...['#ff3b30', '#34c759', '#0a84ff', '#ff2d92', '#ffffff'].map(c => h('button.swatch', { style: { background: c, width: '44px', height: '44px', padding: 0 }, onclick: e => { e.stopPropagation(); custom = hexRgb(c); paint(); } })));
    function paint() { const c = (custom || kelvinRgb(K)).map(x => x * br); panel.style.background = `rgb(${c.map(Math.round).join(',')})`; kl.textContent = custom ? 'özel' : `${K} K`; }
    const close = btn('Kapat', e => { e.stopPropagation(); panel.remove(); document.exitFullscreen?.().catch(() => {}); }, 'primary');
    panel.append(h('div.ctrl', { onclick: e => e.stopPropagation() }, row(h('span', 'Renk sıcaklığı'), kl), ks, h('div', 'Parlaklık'), bs, h('div.spacer'), cols, h('div.spacer'), row(close), note('Boş alana dokun: kontrolleri gizle/göster. Ekran parlaklığını sistemden de artır.')));
    panel.addEventListener('click', () => panel.classList.toggle('hideui'));
    const open = () => { document.body.append(panel); paint(); wakeLock(ctx); document.documentElement.requestFullscreen?.().catch(() => {}); };
    ctx.cleanup(() => panel.remove());
    ctx.el.append(card(h('p', 'Ekranı yumuşak bir ışık kaynağına dönüştürür: okuma lambası, selfie ışığı veya gece ışığı.'), row(btn('Işığı aç', open, 'primary big'))));
  } },

  '05.08': { mount(ctx) { // Görüntü sıkıştırıcı
    let img = null, name = 'image'; const q = h('input', { type: 'range', min: .1, max: 1, step: .01, value: .75, oninput: () => run() }), ql = h('b.mono', '75%');
    const fmtSel = segmented([['image/jpeg', 'JPEG'], ['image/webp', 'WebP']], 'image/jpeg', () => run());
    const prev = h('img.preview'), s1 = stat('Orijinal'), s2 = stat('Sıkıştırılmış'), s3 = stat('Tasarruf'); let out = null, inSize = 0;
    const file = h('input', { type: 'file', accept: 'image/*', onchange: async () => { const f = file.files[0]; if (!f) return; inSize = f.size; name = f.name.replace(/\.\w+$/, ''); img = await createImageBitmap(f).catch(() => null); if (!img) return toast('Görüntü okunamadı'); s1.set(`${fmt(f.size / 1024, 0)} KB · ${img.width}×${img.height}`); run(); } });
    let tmr = 0;
    function run() { ql.textContent = Math.round(q.value * 100) + '%'; if (!img) return; clearTimeout(tmr); tmr = setTimeout(() => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); c.toBlob(b => { if (!b) return; out = b; if (prev.src) URL.revokeObjectURL(prev.src); prev.src = URL.createObjectURL(b); s2.set(`${fmt(b.size / 1024, 0)} KB`); s3.set(`%${fmt((1 - b.size / inSize) * 100, 0)}`); }, fmtSel.value, +q.value); }, 150); }
    ctx.cleanup(() => prev.src && URL.revokeObjectURL(prev.src));
    ctx.el.append(card(file, h('div.spacer'), fmtSel.el, row(h('span', 'Kalite'), ql), q), card(prev, h('div.spacer'), grid(3, s1.el, s2.el, s3.el), h('div.spacer'), row(btn('İndir', () => out && download(out, `${name}-sikistirilmis.${fmtSel.value === 'image/webp' ? 'webp' : 'jpg'}`), 'primary'))), card(note('İşlem tamamen cihazda yapılır; dosya hiçbir sunucuya yüklenmez. EXIF/konum bilgisi yeniden kodlamada silinir.')));
  } },

  '05.09': { mount(ctx) { // Çözünürlük dönüştürücü
    let img = null, name = 'image', lock = true; const w = field('Genişlik', { inputmode: 'numeric' }, 'px'), hh = field('Yükseklik', { inputmode: 'numeric' }, 'px');
    const info = note('Bir görüntü seç.'), prev = h('img.preview'), fs = segmented([['image/png', 'PNG'], ['image/jpeg', 'JPEG'], ['image/webp', 'WebP']], 'image/png');
    const file = h('input', { type: 'file', accept: 'image/*', onchange: async () => { const f = file.files[0]; if (!f) return; name = f.name.replace(/\.\w+$/, ''); img = await createImageBitmap(f).catch(() => null); if (!img) return; w.value = img.width; hh.value = img.height; info.textContent = `Orijinal: ${img.width}×${img.height}`; } });
    w.input.addEventListener('input', () => { if (img && lock) hh.value = Math.round(+w.value * img.height / img.width) || ''; });
    hh.input.addEventListener('input', () => { if (img && lock) w.value = Math.round(+hh.value * img.width / img.height) || ''; });
    const lk = segmented([['1', 'Oranı koru'], ['0', 'Serbest']], '1', v => { lock = v === '1'; });
    const presets = row(...[25, 50, 200].map(p => btn(`%${p}`, () => { if (!img) return; w.value = Math.round(img.width * p / 100); hh.value = Math.round(img.height * p / 100); }, 'ghost')));
    const go = btn('Dönüştür ve indir', () => {
      if (!img) return toast('Önce görüntü seç'); const W = Math.max(1, Math.min(16384, +w.value | 0)), H = Math.max(1, Math.min(16384, +hh.value | 0));
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H);
      c.toBlob(b => { if (!b) return toast('Bu boyut desteklenmiyor'); if (prev.src) URL.revokeObjectURL(prev.src); prev.src = URL.createObjectURL(b); download(b, `${name}-${W}x${H}.${fs.value.split('/')[1].replace('jpeg', 'jpg')}`); ctx.fb.success(); }, fs.value, .92);
    }, 'primary');
    ctx.el.append(card(file, info), card(lk.el, grid(2, w.el, hh.el), h('div.spacer'), presets, h('div.spacer'), fs.el, row(go)), card(prev));
  } },

  '05.10': { mount(ctx) { // Renk paleti
    const S = ctx.store; let base = hexRgb(S.get('base', '#C792FF')), mode = S.get('mode', 'analog');
    const input = h('input', { type: 'color', value: rgbHex(base).toLowerCase(), oninput: () => { base = hexRgb(input.value); S.set('base', input.value); run(); } });
    const seg = segmented([['analog', 'Analog'], ['comp', 'Tamamlayıcı'], ['triad', 'Üçlü'], ['tetrad', 'Dörtlü'], ['mono', 'Mono']], mode, v => { mode = v; S.set('mode', v); run(); });
    const pal = h('div.pal');
    function run() {
      const [H, Sa, L] = rgbHsl(base);
      const sets = { analog: [-40, -20, 0, 20, 40].map(d => [H + d, Sa, L]), comp: [[H, Sa, L], [H, Sa, Math.min(90, L + 20)], [H + 180, Sa, L], [H + 180, Sa, Math.max(15, L - 20)], [H, Sa * .3, 92]], triad: [[H, Sa, L], [H + 120, Sa, L], [H + 240, Sa, L], [H, Sa, Math.max(12, L - 30)], [H + 120, Sa * .5, 88]], tetrad: [0, 90, 180, 270].map(d => [H + d, Sa, L]).concat([[H, 15, 12]]), mono: [15, 32, 50, 68, 85].map(l => [H, Sa, l]) };
      pal.replaceChildren(...sets[mode].map(([hh, s, l]) => { const c = rgbHex(hslRgb([(hh % 360 + 360) % 360, s, l])), dark = l > 60; return h('button.swatch', { style: { background: c, color: dark ? '#111' : '#fff' }, onclick: () => copy(c) }, c); }));
    }
    run();
    ctx.el.append(card(input, h('div.spacer'), seg.el, pal), card(row(btn('Rastgele', () => { base = hslRgb([Math.random() * 360, 55 + Math.random() * 35, 45 + Math.random() * 20]); input.value = rgbHex(base).toLowerCase(); run(); ctx.fb.select(); }), btn('CSS kopyala', () => copy([...pal.children].map((b, i) => `--c${i + 1}: ${b.textContent};`).join('\n')), 'ghost')), note('Renge dokunarak HEX kodunu kopyala. Uyumlar HSL renk çemberinde hesaplanır.')));
  } },

  '05.11': { mount(ctx) { // Kontrast testi
    const fg = h('input', { type: 'color', value: '#e8eefc' }), bg = h('input', { type: 'color', value: '#0b1222' });
    const prev = h('div', { style: { borderRadius: '18px', padding: '22px', border: '1px solid var(--line)' } }, h('div', { style: { fontSize: '28px', fontWeight: 700 } }, 'Büyük başlık'), h('p', { style: { margin: '8px 0 0' } }, 'Normal metin: Hızlı kahverengi tilki tembel köpeğin üzerinden atlar.'));
    const ratio = readout('—', ': 1', 'mid'), res = h('div.grid', { style: { '--cols': 2 } });
    function run() {
      const a = hexRgb(fg.value), b = hexRgb(bg.value), r = contrast(a, b); prev.style.color = fg.value; prev.style.background = bg.value; ratio.set(r.toFixed(2).replace('.', ','));
      const t = (n, ok) => h('div.stat', h('div.stat-l', n), h('div.stat-v', { style: { color: ok ? 'var(--good-text)' : 'var(--bad-text)' } }, ok ? 'GEÇER' : 'KALIR'));
      res.replaceChildren(t('AA normal (4,5)', r >= 4.5), t('AA büyük (3)', r >= 3), t('AAA normal (7)', r >= 7), t('AAA büyük (4,5)', r >= 4.5));
    }
    fg.addEventListener('input', run); bg.addEventListener('input', run); run();
    ctx.el.append(card(grid(2, h('label.field', h('span.field-l', 'Metin'), fg), h('label.field', h('span.field-l', 'Arka plan'), bg)), h('div.spacer'), prev), card(ratio.el, h('div.spacer'), res, note('WCAG 2.x göreli parlaklık formülü. Büyük metin: 24 px veya 18,7 px kalın.')));
  } },

  '05.12': { mount(ctx) { // Ayna
    const box = h('div'), g = gate({ title: 'Ayna', text: 'Ön kamera ile ayna görüntüsü. Kayıt yapılmaz.', button: 'Aynayı aç', run: async () => {
      const { video } = await openCam(ctx, 'user'); video.style.transform = 'scaleX(-1)'; let frozen = false;
      const ringBtn = btn('Halka ışık', () => { const r = h('div.ring', video); r.addEventListener('click', () => { r.remove(); box.prepend(video); }); document.body.append(r); wakeLock(ctx); ctx.cleanup(() => r.remove()); });
      box.replaceChildren(video, h('div.spacer'), row(btn('Dondur', e => { frozen = !frozen; frozen ? video.pause() : video.play(); e.currentTarget.textContent = frozen ? 'Devam' : 'Dondur'; }), ringBtn), note('Halka ışık: yüzünü aydınlatmak için ekranın kenarını beyaz yapar. Kapatmak için dokun.'));
    } });
    ctx.el.append(g, card(box));
  } },
};
void select; void label;
