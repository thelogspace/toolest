// 05 Optic — light, colour, camera. Camera frames are processed locally and never uploaded.
import { ask } from '../ui.js';
import { mediaSession, torch as lamp, permissionHelp, settingsButton, h, card, row, grid, btn, readout, stat, field, select, segmented, note, label, gate, css, fmt, copy, toast, download, textarea, errorText, startTab, swatches, scrubber, toggle } from '../ui.js';
import { metadata } from '../lib/exif.js';
import { encodeQR } from '../lib/qr.js';
import { STYLE, PRESETS, DOTS, EYES, dotPaths, eyePaths, qrCanvas, qrSvg } from '../lib/qrstyle.js';

export const hexRgb = hex => { let s = hex.replace('#', '').trim(); if (s.length === 3) s = s.split('').map(c => c + c).join(''); if (!/^[0-9a-f]{6}$/i.test(s)) return null; const n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgbHex = ([r, g, b]) => '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('').toUpperCase();
export function rgbHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [hh, s * 100, l * 100]; }
export function hslRgb([hh, s, l]) { s /= 100; l /= 100; const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
const cmyk = ([r, g, b]) => { const k = 1 - Math.max(r, g, b) / 255; if (k === 1) return [0, 0, 0, 100]; return [(1 - r / 255 - k) / (1 - k), (1 - g / 255 - k) / (1 - k), (1 - b / 255 - k) / (1 - k), k].map(x => Math.round(x * 100)); };
const lum = rgb => { const [r, g, b] = rgb.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
function kelvinRgb(K) { const t = K / 100; let r, g, b; if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; } else { r = 329.698727446 * Math.pow(t - 60, -.1332047592); g = 288.1221695283 * Math.pow(t - 60, -.0755148492); b = 255; } return [r, g, b].map(x => Math.max(0, Math.min(255, x))); }

async function openCam(device, facing = 'environment', extra = {}) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Bu cihazda kameraya erişilemiyor.');
  const stream = await device.acquire({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, ...extra }, audio: false });

  const video = h('video.video', { playsInline: true, muted: true, autoplay: true }); video.setAttribute('playsinline', ''); video.srcObject = stream; await video.play().catch(() => {});
  if (!stream.active) throw new DOMException("Kapalı","AbortError");
  return { stream, video, track: stream.getVideoTracks()[0] };
}
const colorRows = rgb => { const hsl = rgbHsl(rgb), c = cmyk(rgb), hex = rgbHex(rgb); return [['HEX', hex], ['RGB', `rgb(${rgb.map(Math.round).join(', ')})`], ['HSL', `hsl(${Math.round(hsl[0])}, ${Math.round(hsl[1])}%, ${Math.round(hsl[2])}%)`], ['CMYK', c.join('%, ') + '%']].map(([k, v]) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(v) }, h('div', { style: { width: '64px', color: 'var(--muted)', fontSize: '12px', fontWeight: 700 } }, k), h('div.grow.mono', v))); };

css('optic', `.cs-sw{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;height:132px;padding:14px 18px;cursor:pointer;color:#fff;font:700 22px var(--mono)}.cs-sw.lt{color:#111}.cs-sw small{font:500 13px var(--font);opacity:.75}
.cs-sw input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}
.cs-top{display:flex;gap:12px;align-items:center}.cs-top .field-box{flex:1}.cs-mini{flex:none;width:64px;height:56px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--line)}
.big-swatch{height:150px;border-radius:20px;border:1px solid var(--line);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),0 20px 40px -24px #000;transition:background .15s}
.pal{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pal .swatch{min-width:0;overflow:hidden}@media (max-width:380px){.pal{gap:5px}.pal .swatch{font-size:10px}}.pal .swatch{height:110px;align-items:flex-end;justify-content:center;padding:8px 2px}
@media(max-width:490px){.pal{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.pal .swatch{height:68px;font-size:12px}}
.cam-wrap{position:relative;border-radius:18px;overflow:hidden;background:#000}.cam-wrap .reticle{position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.5);pointer-events:none}
.mag video{transform-origin:center;transition:transform .2s}
.lightpanel{position:fixed;inset:0;z-index:80;display:grid;place-items:end center;padding-bottom:calc(var(--safe-b) + 30px);transition:background .2s}
.lightpanel .ctrl{background:rgba(0,0,0,.35);backdrop-filter:blur(10px);border-radius:20px;padding:14px;width:min(92vw,420px);transition:opacity .3s}
.lightpanel.hideui .ctrl{opacity:0;pointer-events:none}
.ring{position:fixed;inset:0;z-index:80;background:#fff;display:grid;place-items:center}.ring video{width:78vw;max-width:520px;border-radius:50%;aspect-ratio:1;object-fit:cover;transform:scaleX(-1)}
.qr-out{background:#fff;border-radius:18px;padding:12px;display:grid;place-items:center}.qr-out canvas{width:100%;max-width:340px;image-rendering:pixelated;height:auto}
.qr-prev{display:flex;flex-direction:column}.tv-scroll.fit .tool-body>.card.grow.qr-prev{min-height:auto}.qr-pane .area{min-height:0;height:70px;resize:none}
.qr-dl{flex-wrap:nowrap;gap:8px}.qr-dl .btn{font-size:clamp(12px,3.5vw,15px);padding-inline:2px;flex:1 1 0;min-width:0;padding-left:8px;padding-right:8px}
.qr-stage{position:relative;flex:1 1 auto;min-height:150px}
.qr-stage canvas{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;width:auto;height:auto;border-radius:12px;box-shadow:0 8px 24px -14px rgba(0,0,0,.6)}
.qr-stage.clear canvas{background:repeating-conic-gradient(#d9dbe0 0 25%,#fff 0 50%) 0 0/14px 14px}
.qr-info{margin:8px 0 8px;text-align:center;min-height:1.3em}.qr-info.warn{color:var(--warn-text);font-weight:600}
.qr-pane>select{margin-bottom:8px}
.qr-pane .seg{margin-bottom:10px}.qr-pane .label{margin:2px 0 6px}
.qr-form{display:grid;gap:6px;margin:0 0 8px}.qr-form .input{background:var(--fill2);border-radius:12px;padding:10px 12px}.qr-form .seg{margin:0}.qr-form[hidden],.qr-pane textarea[hidden]{display:none}
.qr-chips{margin:8px 0 10px;gap:6px}.qr-chips .chip{min-height:32px;padding:0 11px;font-size:13px}
.qr-pick{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:10px}.qr-pick.e4{grid-template-columns:repeat(4,minmax(0,1fr))}
.qr-pick button{display:grid;justify-items:center;gap:3px;padding:7px 2px 5px;border:0;border-radius:12px;background:var(--fill2);color:var(--ink);font-size:11px;box-shadow:inset 0 0 0 1px var(--line);min-width:0}
.qr-pick button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qr-pick button[aria-pressed="true"]{background:color-mix(in oklab,var(--accent) 16%,var(--fill2));box-shadow:inset 0 0 0 2px var(--accent)}
.qr-pick i{display:block;width:28px;height:28px}.qr-pick svg{width:100%;height:100%;fill:currentColor}
.qr-presets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.qr-preset{display:grid;justify-items:center;gap:5px;padding:7px 5px 6px;border:0;border-radius:14px;background:var(--fill2);color:var(--ink);font-size:12px;box-shadow:inset 0 0 0 1px var(--line);min-width:0}
.qr-preset canvas{width:100%;max-width:76px;height:auto;aspect-ratio:1;border-radius:8px}
.qr-crow{display:flex;align-items:center;gap:8px}.qr-crow>span{flex:0 0 58px;font-size:13px;color:var(--muted)}
.qr-crow .swatches{flex:1;min-width:0;flex-wrap:nowrap;gap:7px;padding:5px 2px;overflow:hidden}.qr-crow .sw{width:28px;height:28px;flex:none}
.qr-crow input.qr-color{flex:none;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red);overflow:hidden;cursor:pointer}
.qr-color::-webkit-color-swatch-wrapper{padding:3px}.qr-color::-webkit-color-swatch{border:0;border-radius:50%}.qr-color::-moz-color-swatch{border:0;border-radius:50%}
.qr-lrow{margin-bottom:10px}.qr-lrow input.qr-ltext{width:110px;height:44px;text-align:center;font-size:20px;background:var(--fill2);border:0;border-radius:12px;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
.preview{max-width:100%;border-radius:14px;display:block;margin:0 auto}
.torch-toggle{display:block;width:min(46vw,172px);aspect-ratio:1;border-radius:50%;margin:10px auto 20px;background:var(--well);color:var(--ink);font:700 18px var(--font);border:2px solid var(--line);cursor:pointer}
.torch-toggle.hit{background:var(--accent-fill,var(--accent));color:var(--accent-ink);border-color:transparent}
.privacy-card{display:flex;flex-direction:column;gap:14px}.privacy-card .note{margin:0}.privacy-card .btn{flex:none}.privacy-card .list:empty{display:none}.ie-stage{position:relative;display:grid;place-items:center;min-height:150px;padding:10px}.ie-stage.over{box-shadow:inset 0 0 0 2px var(--accent)}
.ie-img{position:absolute;inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);object-fit:contain;cursor:pointer}.ie-img[hidden]{display:none}
.ie-empty{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;padding:34px 40px;border-radius:18px;border:2px dashed var(--line);color:var(--muted)}.ie-empty b{font-size:19px;color:var(--ink)}.ie-empty[hidden]{display:none}
.ie-info{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:14px;color:var(--muted);margin-bottom:10px;min-height:20px}.ie-info b{color:var(--ink)}.ie-info i{font-style:normal}
.ie-info em{font-style:normal;font-weight:800;color:var(--good-text,#4ade80)}.ie-info em.up{color:var(--bad-text,#f87171)}
.ie-size{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:end}
.ie-lock{all:unset;cursor:pointer;width:40px;height:50px;display:grid;place-items:center;color:var(--muted);opacity:.6}.ie-lock[aria-pressed=true]{color:var(--accent-text,var(--accent));opacity:1}.ie-lock svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.ie-pres{display:flex;gap:6px;margin:10px 0}.ie-pres button{all:unset;flex:1;text-align:center;height:36px;line-height:36px;border-radius:10px;background:var(--fill2);font-weight:600;font-size:14px;cursor:pointer}
.ie-q{display:flex;align-items:center;gap:12px;margin-top:10px}.ie-q input{flex:1}.ie-q[hidden]{display:none}
.cm-view{position:relative;display:grid;place-items:center;min-height:200px;padding:0;overflow:hidden;background:#000}
.cm-view video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:center;transition:transform .2s;border-radius:0}
.cm-view .note{color:#ccc;padding:20px}.cm-gate{display:flex;flex-direction:column;align-items:center;gap:14px;padding:24px;text-align:center;color:#d6d6d6;max-width:320px}
.cm-z{display:flex;align-items:center;gap:12px;margin-top:12px}.cm-z input{flex:1}.cm-z b{min-width:44px;text-align:right}
.btn.on{box-shadow:inset 0 0 0 2px var(--accent)}`);

// iOS refuses canvases over 16.7 million pixels (and a few of them can end the app): bigger pictures are scaled to fit
const MAX_PX = 16777216;
const fitPx = (w, hh) => { const k = Math.min(1, Math.sqrt(MAX_PX / (w * hh))); return [Math.max(1, Math.floor(w * k)), Math.max(1, Math.floor(hh * k))]; };
async function wakeLock(ctx) { try { const l = await navigator.wakeLock?.request('screen'); if (l) ctx.cleanup(() => l.release().catch(() => {})); } catch {} }

// What a scanned code is, when it is more than text: a Wi-Fi network, a contact card or a place.
const unesc = x => x.replace(/\\([\;,:"])/g, '$1');
export function qrKind(v) {
  if (/^WIFI:/i.test(v)) {
    const f = k => { const m = v.match(new RegExp(`[:;]${k}:((?:\\\\.|[^;])*)`, 'i')); return m ? unesc(m[1]) : ''; };
    const ssid = f('S'), pw = f('P'), sec = f('T') || 'nopass';
    return { title: 'WI-FI AĞI', view: h('dl.kv', h('dt', 'Ağ adı'), h('dd', ssid || '—'), h('dt', 'Şifre'), h('dd.mono', pw || '(şifresiz)'), h('dt', 'Güvenlik'), h('dd', sec === 'nopass' ? 'Açık' : sec)),
      acts: [pw ? btn('Şifreyi kopyala', () => copy(pw), 'primary') : null, btn('Ağ adını kopyala', () => copy(ssid))].filter(Boolean) };
  }
  if (/^BEGIN:VCARD/i.test(v)) {
    const f = k => { const m = v.match(new RegExp(`^${k}[^:\\n]*:(.*)$`, 'im')); return m ? m[1].trim() : ''; };
    const name = f('FN') || f('N').split(';').filter(Boolean).reverse().join(' ');
    return { title: 'KİŞİ KARTI', view: h('dl.kv', h('dt', 'Ad'), h('dd', name || '—'), h('dt', 'Telefon'), h('dd', f('TEL') || '—'), h('dt', 'E-posta'), h('dd', f('EMAIL') || '—'), h('dt', 'Kurum'), h('dd', f('ORG') || '—')),
      acts: [btn('Rehbere ekle', () => download(new Blob([v], { type: 'text/vcard' }), `${(name || 'kisi').replace(/[^\p{L}\p{N}]+/gu, '_')}.vcf`), 'primary'), btn('Kopyala', () => copy(v))] };
  }
  const g = v.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (g) return { title: 'KONUM', view: h('div.out.mono', `${g[1]}, ${g[2]}`), acts: [btn('Haritada aç', () => window.open(`geo:${g[1]},${g[2]}`, '_blank'), 'primary'), btn('Kopyala', () => copy(`${g[1]}, ${g[2]}`))] };
  return null;
}
export default {
  'x05.01': { mount(ctx) { // Renk seçici (the Seç tab of 05.01 Renk stüdyosu; the studio's colour is 'c' in the store of 05.01)
    const S = ctx.store; let rgb = hexRgb(S.get('c', '#6EE7D2'));
    const input = h('input', { type: 'color', value: rgbHex(rgb).toLowerCase(), 'aria-label': 'Renk seç', oninput: () => set(hexRgb(input.value)) });
    const hexL = h('b'), sw = h('label.big-swatch.cs-sw', input, hexL, h('small', 'Dokun: renk seç')), list = h('div.list');
    function set(c) { rgb = c; sw.style.background = rgbHex(c); hexL.textContent = rgbHex(c); sw.classList.toggle('lt', rgbHsl(c)[2] > 62); list.replaceChildren(...colorRows(c)); S.set('c', rgbHex(c)); input.value = rgbHex(c).toLowerCase(); }
    const tools = row();
    if (window.EyeDropper) tools.append(btn('Damlalık', async () => { try { const r = await new EyeDropper().open(); set(hexRgb(r.sRGBHex)); ctx.fb.success(); } catch {} }));
    const camBox = h('div'), device=mediaSession(ctx,()=>camBox.replaceChildren());
    tools.append(btn('Kamera', async () => {
      try {
        const { video } = await openCam(device); const reticle = h('div.reticle'), wrap = h('div.cam-wrap', video, reticle); camBox.replaceChildren(wrap, note('Hedef halkadaki renk canlı okunur. Dokunarak dondur.'));
        const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let frozen = false;
        wrap.addEventListener('click', () => { frozen = !frozen; ctx.fb.tick(true); frozen ? video.pause() : video.play(); });
        ctx.loop(() => { if (frozen || !video.videoWidth) return; c.width = 9; c.height = 9; g.drawImage(video, video.videoWidth / 2 - 4, video.videoHeight / 2 - 4, 9, 9, 0, 0, 9, 9); const d = g.getImageData(0, 0, 9, 9).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; set([r / n, gg / n, b / n]); });
      } catch (e) { toast(errorText(e)); }
    }));
    set(rgb);
    ctx.el.append(card(sw, h('div.spacer'), tools, camBox), card(list, note('Satıra dokunarak kopyala. Kamera ile okunan renk ışık ve beyaz dengesinden etkilenir.')));
  } },

  '05.02': { mount(ctx) { // RGB/HEX (the Dönüştür tab of 05.01 Renk stüdyosu)
    const S = ctx.store; let rgb = hexRgb(S.get('c', '#6EE7D2')) || [110, 231, 210]; const sw = h('div.cs-mini');
    const hex = h('input.input.mono', { value: rgbHex(rgb), 'aria-label': 'HEX', style: { fontSize: '22px', textAlign: 'center' } });
    const sl = ['R', 'G', 'B'].map((n, i) => { const s = h('input', { type: 'range', min: 0, max: 255, value: rgb[i], oninput: () => { rgb[i] = +s.value; sync('s'); } }); return { n, s, v: h('span.mono', String(rgb[i])) }; });
    const hs = ['H', 'S', 'L'].map((n, i) => { const s = h('input', { type: 'range', min: 0, max: i ? 100 : 360, value: 0, oninput: () => { rgb = hslRgb(hs.map(x => +x.s.value)); sync('h'); } }); return { n, s, v: h('span.mono') }; });
    const list = h('div.list');
    function sync(from) {
      sw.style.background = rgbHex(rgb); if (from !== 'x') hex.value = rgbHex(rgb); if (from) S.set('c', rgbHex(rgb));
      sl.forEach((x, i) => { if (from !== 's') x.s.value = Math.round(rgb[i]); x.v.textContent = Math.round(rgb[i]); });
      const hl = rgbHsl(rgb); hs.forEach((x, i) => { if (from !== 'h') x.s.value = Math.round(hl[i]); x.v.textContent = Math.round(hl[i]) + (i ? '%' : '°'); });
      list.replaceChildren(...colorRows(rgb).slice(1));
    }
    hex.addEventListener('input', () => { const c = hexRgb(hex.value); if (c) { rgb = c; sync('x'); } });
    const sliders = arr => arr.map(x => h('div.row', { style: { flexWrap: 'nowrap' } }, h('b', { style: { width: '18px' } }, x.n), x.s, h('div', { style: { width: '48px', textAlign: 'right' } }, x.v)));
    sync();
    const rgbBox = h('div', ...sliders(sl)), hslBox = h('div', ...sliders(hs)); hslBox.hidden = S.get('sl', 'rgb') !== 'hsl'; rgbBox.hidden = !hslBox.hidden;
    const seg = segmented([['rgb', 'RGB'], ['hsl', 'HSL']], S.get('sl', 'rgb'), v => { S.set('sl', v); rgbBox.hidden = v !== 'rgb'; hslBox.hidden = v !== 'hsl'; });
    ctx.el.append(card(h('div.cs-top', sw, h('div.field-box', hex))), card(seg.el, rgbBox, hslBox), card(list));
  } },

  '05.03': { mount(ctx) { // QR okuyucu
    const out = h('div'), camBox = h('div');
    let scan;
    const device=mediaSession(ctx,()=>{clearInterval(scan);camBox.replaceChildren();g.hidden=false;});
    const supported = !!globalThis.ToolestDevice?.decodeQR || 'BarcodeDetector' in window;
    const detector=()=>globalThis.ToolestDevice?.decodeQR
      ? {detect:globalThis.ToolestDevice.decodeQR}
      : new BarcodeDetector({formats:['qr_code']});
    const g = gate({ kind:'Kamera',title: 'QR okuyucu', text: 'Kamera görüntüsü cihazda çözülür, hiçbir yere gönderilmez.', button: 'Kamerayı aç', unsupported: supported ? null : 'Bu cihazda yerleşik QR çözücü yok. Telefonun kendi kamera uygulaması QR okuyabilir.', run: async () => {
      const det = detector(); const { video } = await openCam(device); camBox.replaceChildren(h('div.cam-wrap', video, h('div.reticle', { style: { width: '220px', height: '220px', margin: '-110px', borderRadius: '24px' } })));
      let last = '', busy = false;
      scan=setInterval(async () => {
        if (busy || !video.isConnected || !video.videoWidth) return; busy = true;
        try { const r = await det.detect(video); if (video.isConnected && r[0] && r[0].rawValue !== last) { last = r[0].rawValue; ctx.fb.success(); show(last); } } catch {} busy = false;
      }, 220);
    } });
    function show(v) {
      const H = ctx.store.get('hist', []).filter(x => x.v !== v); H.unshift({ v, t: Date.now() }); ctx.store.set('hist', H.slice(0, 30));
      const k = qrKind(v); if (k) { out.replaceChildren(card(label(k.title), k.view, h('div.spacer'), row(...k.acts))); return; }
      const isUrl = /^https?:\/\//i.test(v);
      out.replaceChildren(card(label('SONUÇ'), h('div.out', v), h('div.spacer'), row(btn('Kopyala', () => copy(v)), isUrl ? btn('Bağlantıyı aç', async () => { if (await ask(`Bu bağlantı açılsın mı?\n\n${v}`)) window.open(v, '_blank', 'noopener'); }, 'primary') : null), isUrl ? note('Bağlantıyı açmadan önce adresi kontrol et.') : null));
    }
    const file=h('input',{type:'file',accept:'image/*',hidden:true,onchange:async()=>{
      const f=file.files[0]; file.value=''; if (!f) return;
      let bitmap;
      try {
        bitmap=await createImageBitmap(f);
        const [r]=await detector().detect(bitmap);
        if(!file.isConnected)return;
        if(r) { device.stop(); show(r.rawValue); } else toast('Görselde QR kodu bulunamadı');
      } catch {toast('Görsel okunamadı');} finally {bitmap?.close();}
    }});
    if (supported) g.append(file,btn('Görselden okut',()=>file.click(),'ghost'));
    ctx.el.append(g, camBox, out);
  } },

  'x05.04': { mount(ctx) { // QR üretici (a tab of 05.04 QR merkezi): içerik, hazır stiller, desen, renk ve logo. Önizleme, PNG ve SVG aynı resim (lib/qrstyle.js).
    ctx.fit = true;
    const S = ctx.store, TABS = [['txt', 'İçerik'], ['pre', 'Hazır'], ['dot', 'Desen'], ['col', 'Renk'], ['logo', 'Logo'], ['advanced', 'Gelişmiş']];
    let tab = startTab(S, 'sec', 'txt', TABS.map(t => t[0])), ecl = S.get('e', 'M'), qr = null, img = null;
    let st = { ...STYLE, ...S.get('st', {}) }, lg = { kind: 'none', text: '★', img: null, size: .22, ...S.get('logo', {}) };
    const ta = textarea({ value: S.get('t', 'https://'), rows: 2, 'aria-label': 'QR içeriği' });
    const cv = h('canvas.qr-cv', { role: 'img', 'aria-label': 'QR kod önizlemesi' }), stage = h('div.qr-stage', cv), info = h('p.note.qr-info');
    const logo = () => lg.kind === 'none' ? null : { size: lg.size, text: lg.kind === 'text' ? lg.text : '', img: lg.kind === 'image' ? lg.img : null };
    const loadImg = () => { img = null; if (lg.kind === 'image' && lg.img) { const i = new Image(); i.onload = () => { img = i; draw(); }; i.src = lg.img; } };
    // a warning when a scanner may not read it: little contrast, or light modules on a dark ground
    const warnText = () => {
      const bg = hexRgb(st.clear ? '#ffffff' : st.bg), inks = [st.fg, st.grad !== 'none' ? st.fg2 : null, st.eyeC].filter(Boolean).map(hexRgb).filter(Boolean);
      if (!bg || !inks.length) return '';
      if (inks.some(c => contrast(c, bg) < 3)) return 'Kontrast düşük: okunmayabilir';
      if (inks.some(c => lum(c) > lum(bg))) return 'Açık desen koyu zeminde: bazı okuyucular okumaz';
      return '';
    };
    function draw() {
      const t = ta.value; S.set('t', t);
      saveCode.disabled = dl.lastElementChild.disabled = true;
      if (!t) { qr = null; info.textContent = 'Metin gir.'; cv.width = cv.height = 0; return; }
      const L = logo();
      try { qr = encodeQR(t, L ? 'H' : ecl); } catch (e) { qr = null; info.textContent = e.message; return; }
      saveCode.disabled = dl.lastElementChild.disabled = false;
      stage.classList.toggle('clear', st.clear);
      qrCanvas(cv, qr, st, L, 640, img);
      const w = warnText();
      info.textContent = w || `Sürüm ${qr.version} · ${qr.size}×${qr.size} modül · hata düzeltme ${qr.ecl}${L ? ' (logo için)' : ''} · ${new TextEncoder().encode(t).length} bayt`;
      info.classList.toggle('warn', !!w);
    }
    const save = () => { S.set('st', st); draw(); };
    const saveLogo = () => { try { S.set('logo', lg); } catch { toast('Resim kaydedilemedi: depolama dolu'); } draw(); };
    ta.addEventListener('input', draw);

    // İçerik
    const TPL = [['Bağlantı', 'https://'], ['Wi-Fi', 'form:wifi'], ['Kişi kartı', 'form:card'], ['Konum', 'form:geo'], ['Telefon', 'tel:+90'], ['E-posta', 'mailto:ad@ornek.com?subject=Merhaba'], ['SMS', 'SMSTO:+90:Merhaba']];
    // Wi-Fi, contact card and place are filled in a small form; the code follows every keystroke
    const form = h('div.qr-form'); form.hidden = true;
    const esc = x => String(x).replace(/([\;,:"])/g, '\\$1');
    const inp = (ph, key, type = 'text') => { const i = h('input.input', { type, placeholder: ph, value: S.get(key, ''), 'aria-label': ph }); i.addEventListener('input', () => { S.set(key, i.value); build(); }); return i; };
    let fk = '', build = () => {};
    function openForm(k) {
      fk = k; form.hidden = false; ta.hidden = true;
      if (k === 'wifi') {
        const ss = inp('Ağ adı (SSID)', 'fw_s'), pw = inp('Şifre', 'fw_p'); let sec = S.get('fw_t', 'WPA');
        const sg = segmented([['WPA', 'WPA/WPA2'], ['WEP', 'WEP'], ['nopass', 'Şifresiz']], sec, v => { sec = v; S.set('fw_t', v); build(); });
        build = () => { ta.value = `WIFI:T:${sec};S:${esc(ss.value)};${sec === 'nopass' ? '' : `P:${esc(pw.value)};`};`; draw(); };
        form.replaceChildren(ss, pw, sg.el);
      } else if (k === 'card') {
        const n = inp('Ad soyad', 'fc_n'), t = inp('Telefon', 'fc_t', 'tel'), m = inp('E-posta', 'fc_m', 'email'), o = inp('Kurum (isteğe bağlı)', 'fc_o');
        build = () => { const nm = n.value.trim(), parts = nm.split(/\s+/); ta.value = ['BEGIN:VCARD', 'VERSION:3.0', `N:${parts.length > 1 ? parts.pop() : ''};${parts.join(' ')};;;`, `FN:${nm}`, t.value && `TEL:${t.value}`, m.value && `EMAIL:${m.value}`, o.value && `ORG:${o.value}`, 'END:VCARD'].filter(Boolean).join('\n'); draw(); };
        form.replaceChildren(n, t, m, o);
      } else {
        const la = inp('Enlem (ör. 41.0082)', 'fg_a', 'text'), lo = inp('Boylam (ör. 28.9784)', 'fg_o', 'text');
        build = () => { const a = parseFloat(la.value.replace(',', '.')), b = parseFloat(lo.value.replace(',', '.')); ta.value = Number.isFinite(a) && Number.isFinite(b) ? `geo:${a},${b}` : 'geo:'; draw(); };
        const me = btn('Konumumu kullan', () => navigator.geolocation?.getCurrentPosition(p => { la.value = p.coords.latitude.toFixed(5); lo.value = p.coords.longitude.toFixed(5); S.set('fg_a', la.value); S.set('fg_o', lo.value); build(); ctx.fb.success(); }, e => toast(errorText(e)), { enableHighAccuracy: true, timeout: 15000 }), 'ghost');
        form.replaceChildren(la, lo, me);
      }
      build();
    }
    const tpl = select('İçerik türü', [['text', 'Metin / bağlantı'], ...TPL.map(([n,v]) => [v,n])], 'text', v => {
      if (v.startsWith('form:')) openForm(v.slice(5));
      else {
        form.hidden = true; ta.hidden = false;
        if (v !== 'text') ta.value = v;
        ta.focus(); draw();
      }
      ctx.fb.tick();
    }).input;
    tpl.setAttribute('aria-label','İçerik türü');
    const eclSeg = segmented([['L', 'L 7%'], ['M', 'M 15%'], ['Q', 'Q 25%'], ['H', 'H 30%']], ecl, v => { ecl = v; S.set('e', v); draw(); });
    const pTxt = h('div.qr-pane', tpl, ta, form);
    const advanced = h('div.qr-pane', label('Hata düzeltme'), eclSeg.el, note('Logo kullanıldığında H düzeyi otomatik seçilir.'));

    // Hazır: each preset drawn as a small sample code
    const sample = encodeQR('Toolest', 'M');
    const pPre = h('div.qr-pane', h('div.qr-presets', PRESETS.map(([name, p]) => {
      const c = document.createElement('canvas'); qrCanvas(c, sample, { ...STYLE, ...p, margin: 1 }, null, 120);
      return h('button.qr-preset', { type: 'button', 'aria-label': name, onclick: () => { st = { ...STYLE, ...p, margin: st.margin }; save(); syncAll(); ctx.fb.tick(); } }, c, h('span', name));
    })));

    // Desen: module, corner frame and corner centre shapes, each shown by a small drawing
    const PAT = [[1, 1, 0, 1], [0, 1, 1, 1], [1, 0, 1, 0], [1, 1, 0, 1]], pd = (x, y) => x >= 0 && y >= 0 && x < 4 && y < 4 && !!PAT[y][x];
    const dotIcon = v => h('i', { html: `<svg viewBox="-.3 -.3 4.6 4.6"><path d="${dotPaths(4, pd, v)}"/></svg>` });
    const eyeIcon = (fr, pu) => { const e = eyePaths(0, 0, fr, pu); return h('i', { html: `<svg viewBox="-.4 -.4 7.8 7.8"><path d="${e.frame}" fill-rule="evenodd"/><path d="${e.pupil}"/></svg>` }); };
    const picks = [];
    const pick = (opts, key, icon, cls = '') => {
      const btns = opts.map(([v, name]) => h('button', { type: 'button', title: name, onclick: () => { st[key] = v; save(); mark(); ctx.fb.tick(); } }, icon(v), h('span', name)));
      const mark = () => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === st[key])));
      mark(); picks.push(mark); return h('div.qr-pick' + cls, btns);
    };
    const margin = scrubber({ label: 'Kenar boşluğu', min: 0, max: 6, step: 1, ticks: 6, value: st.margin, format: v => v ? `${v} modül` : 'Yok', onInput: v => { st.margin = v; save(); } });
    const pDot = h('div.qr-pane', label('Modül'), pick(DOTS, 'dots', dotIcon), label('Köşe çerçevesi'), pick(EYES, 'eye', v => eyeIcon(v, 'square'), '.e4'), label('Köşe merkezi'), pick(EYES, 'pupil', v => eyeIcon('square', v), '.e4'), margin.el);

    // Renk
    const FG = ['#000000', '#1e293b', '#1d4ed8', '#15803d', '#b91c1c', '#6d28d9'], FG2 = ['#1d4ed8', '#0891b2', '#be185d', '#ea580c', '#7c3aed', '#111827'], BG = ['#ffffff', '#f8fafc', '#fff7ed', '#fef9c3', '#ecfeff', '#f0fdf4'];
    const sync = [];
    const colorRow = (name, list, key, auto = null) => {
      const sw = swatches(list, st[key], v => { st[key] = v; inp.value = v || st.fg; save(); }, auto ? { auto } : {});
      const inp = h('input.qr-color', { type: 'color', value: st[key] || st.fg, 'aria-label': name + ': özel renk', oninput: () => { st[key] = inp.value; sw.set(inp.value); save(); } });
      sync.push(() => { sw.set(st[key]); inp.value = st[key] || st.fg; });
      return h('div.qr-crow', h('span', name), sw.el, inp);
    };
    const fg2Row = colorRow('2. renk', FG2, 'fg2');
    const gradSeg = segmented([['none', 'Düz'], ['linear', 'Geçişli'], ['radial', 'Dairesel']], st.grad, v => { st.grad = v; fg2Row.hidden = v === 'none'; save(); });
    const clear = toggle('Şeffaf arka plan', st.clear, v => { st.clear = v; save(); });
    const pCol = h('div.qr-pane', gradSeg.el, colorRow('Desen', FG, 'fg'), fg2Row, colorRow('Köşeler', FG.slice(0, 5), 'eyeC', '#888888'), colorRow('Zemin', BG, 'bg'), clear.el);
    fg2Row.hidden = st.grad === 'none';
    const syncAll = () => sync.forEach(f => f());   // after a preset: every control shows the new style
    sync.push(() => { gradSeg.set(st.grad); fg2Row.hidden = st.grad === 'none'; clear.checked = st.clear; margin.set(st.margin); picks.forEach(m => m()); });

    // Logo: a short text or emoji, or a picture from the device (made small and kept on the device)
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => {
      const fl = file.files && file.files[0]; if (!fl) return;
      const rd = new FileReader(); rd.onload = () => { const i = new Image(); i.onload = () => {
        const k = Math.min(1, 256 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); lg.img = c.toDataURL('image/png'); lg.kind = 'image'; kindSeg.set('image'); showLogo(); loadImg(); saveLogo();
      }; i.src = rd.result; }; rd.readAsDataURL(fl); file.value = '';
    } });
    const txt = h('input.input.qr-ltext', { type: 'text', maxLength: 4, value: lg.text, 'aria-label': 'Logo metni', oninput: () => { lg.text = txt.value; saveLogo(); } });
    const pickImg = btn('Resim seç', () => file.click(), 'ghost');
    const size = scrubber({ label: 'Logo boyutu', min: .14, max: .3, step: .02, ticks: 8, value: lg.size, format: v => `%${Math.round(v * 100)}`, onInput: v => { lg.size = v; saveLogo(); } });
    const kindSeg = segmented([['none', 'Yok'], ['text', 'Metin'], ['image', 'Resim']], lg.kind, v => { lg.kind = v; showLogo(); loadImg(); saveLogo(); if (v === 'image' && !lg.img) file.click(); });
    const logoNote = note('Logo kodun ortasını kapatır; okunabilmesi için hata düzeltme kendiliğinden H olur.');
    const showLogo = () => { txt.hidden = lg.kind !== 'text'; pickImg.hidden = lg.kind !== 'image'; size.el.hidden = logoNote.hidden = lg.kind === 'none'; };
    const pLogo = h('div.qr-pane', kindSeg.el, h('div.row.qr-lrow', txt, pickImg, file), size.el, logoNote);
    showLogo(); loadImg();

    const panes = { txt: pTxt, pre: pPre, dot: pDot, col: pCol, logo: pLogo, advanced };
    const show = k => { tab = k; S.set('sec', k); for (const [key, el] of Object.entries(panes)) el.hidden = key !== k; };
    const tabs=select('QR düzenleme bölümü',TABS.map(([v,t])=>[v,v==='txt'?'İçerik ve tasarım':t]),tab,show).input;
    tabs.style.marginBottom='8px';
    tabs.setAttribute('aria-label','QR düzenleme bölümü');
    show(tab);

    const png = px => new Promise(res => { const c = document.createElement('canvas'); qrCanvas(c, qr, st, logo(), px, img); c.toBlob(res, 'image/png'); });
    const archive=btn('Kayıtlar',()=>{
      const panel=ctx.sheet({title:'QR koleksiyonu',detent:'half'});
      const list=S.get('savedCodes',[]);
      const name=h('input.input',{placeholder:'QR adı',maxLength:48,'aria-label':'QR adı'});
      function render(){
        panel.body.replaceChildren(name,note('QR içeriği cihazda ve yedeklerde saklanır. Parola içeren kodları kaydetme.'),
          btn('Kodu kaydet',()=>{
            if(!qr || !ta.value.trim())return toast('Önce içerik ekle');
            if(list.length>=30)return toast('Önce bir kaydı sil');
            list.unshift({title:name.value.trim()||'QR '+(list.length+1),value:ta.value});
            name.value='';S.set('savedCodes',list);render();
          },'primary'),...list.map((item,i)=>row(
            btn(item.title,()=>{tpl.value='text'; form.hidden=true; ta.hidden=false; tabs.value='txt'; show('txt'); ta.value=item.value;draw();panel.close();}),
            btn('Sil',()=>{list.splice(i,1);S.set('savedCodes',list);render();},'ghost'))));
      }
      render();
    });
    const saveCode = btn('İndir', () => {
      if (!qr) return;
      const panel = ctx.sheet({title:'QR kodunu indir',detent:'half'});
      panel.body.append(
        btn('PNG indir', async () => { const file = await png(1024); panel.close(); download(file, 'toolest-qr.png'); },'primary'),
        btn('SVG indir', () => { const file = qrSvg(qr, st, logo()); panel.close(); download(file, 'toolest-qr.svg', 'image/svg+xml'); }));
    }, navigator.share ? '' : 'primary');
    const dl = h('div.row.qr-dl',archive, saveCode,
      navigator.share ? btn('Paylaş', async () => { if (!qr) return; const f = new File([await png(1024)], 'toolest-qr.png', { type: 'image/png' }); try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else toast('Bu cihaz resim paylaşmayı desteklemiyor'); } catch {} }, 'ghost') : null);
    dl.lastElementChild.classList.add('primary');
    dl.lastElementChild.classList.remove('ghost');
    ctx.el.append(h('section.card.grow.qr-prev', stage, info), card(tabs, ...Object.values(panes)));
    ctx.dock(dl);
    draw();
  } },

  '05.05': { mount(ctx) { // Kamera yardımcısı, ön kamerada halka ışık
    ctx.fit = true;
    const S = ctx.store; let face = startTab(S, 'face', 'environment', ['environment', 'user']);
    let stream = null, track = null, video = null, hw = null, zoom = S.get('zoom', 1), frozen = false, ring = null;
    const view = h('section.card.grow.cm-view');
    const zl = h('b.mono', '1×'), sl = h('input', { type: 'range', min: 1, max: 8, step: .1, value: zoom, 'aria-label': 'Yakınlık', oninput: () => setZoom(+sl.value) });
    const faceSeg = segmented([['environment', 'Arka kamera'], ['user', 'Ön kamera']], face, v => { face = v; S.set('face', v); if (stream) start(); });
    const zoomRow = h('div.cm-z', h('span', 'Yakınlık'), sl, zl);
    const frzB = btn('Kamerayı aç', () => video ? freeze(!frozen) : start(), 'primary big'), litB = btn('Işık', () => light(), 'ghost');
    function cameraState(action, ready=false, pending=false) {
      frzB.textContent = action; frzB.disabled = pending;
      zoomRow.hidden = !ready; litB.hidden = !ready || face !== 'user';
      faceSeg.el.inert = pending;
    }
    const mirror = () => face === 'user' ? ' scaleX(-1)' : '';
    function stop() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = track = null; }
    const camera=mediaSession(ctx,()=>{
      stop(); video=null; ring?.remove(); ring=null;
      view.replaceChildren(h('p.note', 'Kamera kapalı'));
      cameraState('Kamerayı aç');
    });
    async function start() {
      stop(); video = null; frozen = false; cameraState('Açılıyor…', false, true); view.replaceChildren(); litB.classList.remove('on');
      if (!navigator.mediaDevices?.getUserMedia) { view.replaceChildren(h('p.note', 'Kamera erişimi için uygulama HTTPS üzerinden açılmalı.')); cameraState('Kamera kullanılamıyor', false, true); return; }
      try {
        const st = await camera.acquire({ video: { facingMode: { ideal: face }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (!view.isConnected) { st.getTracks().forEach(t => t.stop()); return; }
        stream = st; track = st.getVideoTracks()[0]; S.set('ok', true);
        video = h('video.video', { playsInline: true, muted: true, autoplay: true }); video.setAttribute('playsinline', ''); video.srcObject = st; await video.play().catch(() => {});
        if (stream!==st || !st.active) return;
        video.addEventListener('click', () => freeze(!frozen));
        view.replaceChildren(video);
        const caps = track.getCapabilities?.() || {}; hw = caps.zoom || null;
        sl.min = hw ? hw.min : 1; sl.max = hw ? Math.min(hw.max, 10) : 8; setZoom(Math.max(+sl.min, Math.min(+sl.max, zoom)));
        litB.textContent = 'Halka ışık'; cameraState('Dondur', true);
      } catch (e) {
        if(e.name==='AbortError')return;
        const denied=e.name==='NotAllowedError';
        stop(); video = null; cameraState('Tekrar dene');
        view.replaceChildren(h('p.note.center.keep',denied?permissionHelp('Kamera'):errorText(e)));
        if(denied && globalThis.ToolestDevice?.settings)view.append(settingsButton());
      }
    }
    ctx.cleanup(() => { stop(); if (ring) ring.remove(); });
    function setZoom(z) {
      zoom = z; sl.value = z; zl.textContent = `${fmt(z, 1)}×`; S.set('zoom', z); if (!video) return;
      if (hw) { track.applyConstraints({ advanced: [{ zoom: z }] }).catch(() => {}); video.style.transform = mirror().trim(); }
      else video.style.transform = `scale(${z})${mirror()}`;
    }
    function freeze(v) { if (!video) return; frozen = v; v ? video.pause() : video.play(); frzB.textContent = v ? 'Devam' : 'Dondur'; ctx.fb.tick(true); }
    function light() {
      if (!track) return;
      if (face === 'user') {   // a white screen round the picture lights the face
        ring = h('div.ring'); video.style.transform = 'scaleX(-1)'; ring.append(video);
        ring.addEventListener('click', () => { ring.remove(); ring = null; view.prepend(video); video.play(); setZoom(zoom); });
        document.body.append(ring); wakeLock(ctx); return;
      }
    }
    view.append(h('div.cm-gate', h('p', 'Arka kamerayla yakınlaştırın veya ön kamerayı ayna olarak kullanın. Görüntü kaydedilmez.')));
    cameraState('Kamerayı aç');
    ctx.el.append(view, card(faceSeg.el, zoomRow), row(litB, frzB));
  } },

  'x05.06': { mount(ctx) {
    const big=h('button.torch-toggle',{type:'button','aria-label':'Feneri aç veya kapat'});
    const msg=h('p.note.center',{role:'status'});
    const fallback=btn('Ekran ışığını aç',()=>ctx.showTab('screen'),'primary');
    const mode=segmented([['steady','Sabit'],['strobe','Flaş'],['sos','SOS']],'steady',()=>lamp.stop());
    const render=()=>{
      big.textContent=lamp.running?'KAPAT':'AÇ';
      big.setAttribute('aria-pressed',String(lamp.running));
      big.classList.toggle('hit',lamp.on);
    };
    big.onclick=async()=>{
      if(lamp.running) return lamp.stop();
      msg.replaceChildren();
      try { await lamp.start(mode.value); }
      catch(e) {
        msg.textContent=e.message || 'Fener kullanılamıyor';
        if(e.code==='DENIED' && globalThis.ToolestDevice?.settings) msg.append(settingsButton());
        fallback.hidden=false;
      }
    };
    const available=!!globalThis.ToolestDevice?.torch;
    fallback.hidden=available;
    if(!available) msg.textContent='Fener telefon uygulamasında kullanılabilir. Ekranı ışık olarak kullanabilirsin.';
    ctx.listen(window,'toolest:light',render);
    ctx.cleanup(()=>lamp.stop());
    render();
    ctx.el.append(card(...(available?[big,mode.el]:[]),msg,row(fallback)));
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

  exif: { noDock:true, mount(ctx) {
    const input = h('input',{type:'file',hidden:true,accept:'image/jpeg,image/png,image/webp',onchange:() => {
      const f=input.files[0]; input.value=''; if (f) load(f);
    }});
    const preview = h('img',{hidden:true,alt:'Seçilen fotoğraf',style:{maxWidth:'100%',maxHeight:'24vh',objectFit:'contain',borderRadius:'14px'}});
    const summary = h('p.note.keep',{role:'status'},'JPEG, PNG veya WebP seç. Fotoğrafın bu cihazda kalır.');
    const facts = h('div.list'), selectFile = btn('Fotoğraf seç',() => input.click(),'primary');
    const clean = btn('EXIF temizle ve indir', async () => {
      if (!output) return;
      if(await download(output, 'temiz.' + output.type.split('/')[1].replace('jpeg','jpg'))!=='downloaded')return;
      summary.textContent = 'Temiz kopya indiriliyor. Asıl dosya değişmedi.';
      facts.replaceChildren(...labels.map(([k,l]) => li(l, details?.[k] ? 'Kopyadan silindi' : details ? 'Bulunmadı' : 'Kopyada yok')));
    },'primary big');
    const labels = [['gps','Konum'],['camera','Kamera modeli'],['date','Tarih']];
    const li = (title,value) => h('div.li',h('div.grow',title),h('b',{style:{maxWidth:'65%',overflowWrap:'anywhere',textAlign:'right'}},String(value)));
    let version = 0, src, output, details;
    clean.hidden = true;
    async function load(f) {
      const mine=++version;
      ctx.session.photo=f; clean.hidden=true; output=null; facts.replaceChildren();
      if (src) URL.revokeObjectURL(src);
      preview.src = src = URL.createObjectURL(f); preview.hidden=false;
      selectFile.textContent='Fotoğraf değiştir'; selectFile.classList.replace('primary','ghost');
      summary.textContent='Fotoğraf inceleniyor…';
      let bitmap;
      try {
        const data = await f.arrayBuffer();
        if (mine!==version) return;
        let invalid=false;
        try { details=metadata(data); } catch { details=null; invalid=true; }
        facts.replaceChildren(...labels.map(([k,l]) => li(l,details?.[k] || (invalid ? 'Okunamadı':'Bulunmadı'))));
        bitmap=await createImageBitmap(f);
        if (mine!==version) return;
        const [cw,ch]=fitPx(bitmap.width,bitmap.height), shrunk=cw<bitmap.width;
        const canvas=h('canvas',{width:cw,height:ch});
        canvas.getContext('2d').drawImage(bitmap,0,0,cw,ch);
        const blob=await new Promise(resolve => canvas.toBlob(resolve, f.type, .96));
        if (mine!==version) return;
        if (!blob || metadata(await blob.arrayBuffer())) throw Error();
        if (mine!==version) return;
        output=blob; clean.hidden=false;
        const kind=blob.type.split('/')[1].toUpperCase();
        summary.textContent=(invalid ? 'EXIF okunamadı. ' : details ? 'EXIF bulundu. ' : 'EXIF bulunmadı. ') + kind+' kopyası EXIF içermiyor.' + (shrunk ? ` Çok büyük olduğu için ${cw}×${ch} piksele küçültüldü.` : '');
      } catch { if (mine===version) summary.textContent='Kopya oluşturulamadı. Daha küçük bir JPEG, PNG veya WebP seç.'; }
      finally { bitmap?.close(); }
    }
    const batch=btn('Toplu temizle ve boyutlandır',()=>{
      const panel=ctx.sheet({title:'Toplu fotoğraf',detent:'half'});
      const files=h('input',{type:'file',accept:'image/*',multiple:true,hidden:true});
      const limit=h('input.input',{type:'number',min:64,max:8000,placeholder:'Özgün boyut','aria-label':'Uzun kenar (piksel)'});
      const status=note('En fazla 30 fotoğraf. Hareketli görsellerde ilk kare alınır. Saydam alanlar beyaz olur.');
      const start=btn('Fotoğrafları seç',()=>files.click(),'primary');
      files.onchange=async()=>{
        const selection=Array.from(files.files),max=Number(limit.value);files.value='';
        if(!selection.length)return;
        if(selection.length>30||selection.reduce((n,f)=>n+f.size,0)>80000000)return toast('Daha az fotoğraf seç · en fazla 30 dosya ve 80 MB');
        if(limit.value&&(!Number.isInteger(max)||max<64||max>8000))return toast('64 ile 8000 arasında bir değer gir');
        const output=[];
        start.disabled=true;
        try{
          const {zip}=await import('../lib/pdf.js');
          let total=0;
          for(const [i,file] of selection.entries()){
            if(!start.isConnected)return;
            status.textContent='İşleniyor · '+(i+1)+' / '+selection.length;
            const bmp=await createImageBitmap(file);
            const cv=document.createElement('canvas');
            try {
              const r=max?Math.min(1,max/Math.max(bmp.width,bmp.height)):1;
              if(bmp.width*bmp.height*r*r>24000000)throw Error('Daha küçük bir uzun kenar seç');
              cv.width=Math.max(1,Math.round(bmp.width*r));cv.height=Math.max(1,Math.round(bmp.height*r));
              const g=cv.getContext('2d');g.fillStyle='white';g.fillRect(0,0,cv.width,cv.height);g.drawImage(bmp,0,0,cv.width,cv.height);
            }finally{bmp.close();}
            const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));cv.width=cv.height=0;
            if(!blob)throw Error('Fotoğraf dönüştürülemedi');
            total+=blob.size;if(total>60000000)throw Error('Çıktı büyük. Daha küçük boyut seç');
            output.push({name:'foto-'+String(i+1).padStart(2,'0')+'.jpg',data:new Uint8Array(await blob.arrayBuffer())});
          }
          if(!start.isConnected)return;
          const result=await download(zip(output),'temiz-fotograflar.zip','application/zip');
          status.textContent=result==='downloaded'?output.length+' temiz JPEG hazır.':'Dosyalar değişmedi.';
        }catch(e){status.textContent=e.message||'Fotoğraflar işlenemedi';}
        finally{start.disabled=false;}
      };
      panel.body.append(h('label','Uzun kenar (piksel)',limit),note('EXIF silinir. JPEG kopyalar ZIP olarak kaydedilir. Orijinaller değişmez.'),files,start,status);
    },'ghost');
    ctx.el.append(h('section.card.privacy-card',input,preview,selectFile,summary,facts,clean,batch,h('p.note.keep','Yalnızca görüntü yeniden kodlanır. Kaynak dosya değişmez. Kalite değişebilir, hareketli dosyalarda tek kare alınır.')));
    ctx.cleanup(() => { version++; if (src) URL.revokeObjectURL(src); });
    if (ctx.session.photo) load(ctx.session.photo);
  } },

  'x05.08': { mount(ctx) { // Görüntü düzenleyici (the Düzenle tab of 05.08): size, format and compression in one step
    ctx.fit = true;
    const S = ctx.store; let version = 0, img = null, name = 'goruntu', inSize = 0, out = null, lock = true, busy = 0, tmr = 0;
    let fmtV = S.get('fmt', 'image/jpeg'), qv = S.get('q', .8);
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { load(file.files[0]); file.value = ''; } });
    const pick = () => file.click();
    const prev = h('img.ie-img', { alt: 'Önizleme' }), empty = h('button.ie-empty', { type: 'button', onclick: pick }, h('b', 'Görüntü seç'), h('small', 'ya da buraya sürükle'));
    const stage = h('section.card.grow.ie-stage', empty, prev, file); prev.hidden = true;
    const info = h('div.ie-info', h('span', 'Boyut, biçim ve kalite tek seferde uygulanır.'));
    const w = field('Genişlik', { inputmode: 'numeric' }, 'px'), hh = field('Yükseklik', { inputmode: 'numeric' }, 'px');
    const lockB = h('button.ie-lock', { type: 'button', 'aria-pressed': 'true', 'aria-label': 'Oranı koru', title: 'Oranı koru', html: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
      onclick: () => { lock = !lock; lockB.setAttribute('aria-pressed', String(lock)); ctx.fb.tick(); if (lock && img) { hh.value = Math.round(+w.value * img.height / img.width) || ''; run(); } } });
    const pres = h('div.ie-pres', ...[25, 50, 75, 100].map(p => h('button', { type: 'button', onclick: () => { if (!img) return pick(); w.value = Math.max(1, Math.round(img.width * p / 100)); hh.value = Math.max(1, Math.round(img.height * p / 100)); run(); } }, `%${p}`)));
    const ql = h('b.mono', Math.round(qv * 100) + '%');
    const q = h('input', { type: 'range', min: .1, max: 1, step: .01, value: qv, 'aria-label': 'Kalite', oninput: () => { qv = +q.value; S.set('q', qv); ql.textContent = Math.round(qv * 100) + '%'; run(); } });
    const qRow = h('div.ie-q', h('span', 'Kalite'), q, ql); qRow.hidden = fmtV === 'image/png';
    const fmtSeg = segmented([['image/jpeg', 'JPEG'], ['image/webp', 'WebP'], ['image/png', 'PNG']], fmtV, v => { fmtV = v; S.set('fmt', v); qRow.hidden = v === 'image/png'; run(); });
    w.input.addEventListener('input', () => { if (img && lock) hh.value = Math.round(+w.value * img.height / img.width) || ''; run(); });
    hh.input.addEventListener('input', () => { if (img && lock) w.value = Math.round(+hh.value * img.width / img.height) || ''; run(); });
    async function load(f) {
      if (!f || !/^image\//.test(f.type)) return;
      const my = ++version;
      const b = await createImageBitmap(f).catch(() => null);
      if (my !== version) { b?.close(); return; }
      if (!b) return toast('Görüntü açılamadı');
      ctx.session.photo=f; img?.close();
      img = b; inSize = f.size; name = f.name.replace(/\.\w+$/, '') || 'goruntu'; w.value = img.width; hh.value = img.height; empty.hidden = true; prev.hidden = settings.hidden = actions.hidden = false; run(true);
    }
    stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('over'); });
    stage.addEventListener('dragleave', () => stage.classList.remove('over'));
    stage.addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('over'); load(e.dataTransfer.files[0]); });
    prev.addEventListener('click', pick);
    const size = n => n < 1048576 ? `${fmt(n / 1024, 0)} KB` : `${fmt(n / 1048576, 1)} MB`;
    function run(now) {
      if (!img) return; clearTimeout(tmr); out=null; busy++; transfer.disabled = saveImage.disabled = true;
      tmr = setTimeout(() => {
        const [W, H] = fitPx(Math.max(1, Math.min(16384, +w.value | 0)), Math.max(1, Math.min(16384, +hh.value | 0))), my = ++busy;
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        if (fmtV === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }   // JPEG has no transparency: white, not black
        g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H);
        info.replaceChildren(h('span', 'Hesaplanıyor…'));
        c.toBlob(b => {
          if (my !== busy || !stage.isConnected) return;
          if (!b) { info.replaceChildren(h('span', 'Bu boyut desteklenmiyor')); return; }
          out = b; transfer.disabled = saveImage.disabled = false; if (prev.src) URL.revokeObjectURL(prev.src); prev.src = URL.createObjectURL(b);
          const d = Math.round((1 - b.size / inSize) * 100);
          info.replaceChildren(h('span', `${img.width}×${img.height} · ${size(inSize)}`), h('i', '→'), h('b', `${W}×${H} · ${size(b.size)}`), h('em' + (d < 0 ? '.up' : ''), d >= 0 ? `−%${d}` : `+%${-d}`));
        }, fmtV, qv);
      }, now ? 0 : 260);
    }
    if (ctx.session.photo) load(ctx.session.photo);
    ctx.cleanup(() => { version++; img?.close(); clearTimeout(tmr); if (prev.src) URL.revokeObjectURL(prev.src); });
    const ext = () => fmtV.split('/')[1].replace('jpeg', 'jpg');
    const settings = card(info, h('div.ie-size', w.el, lockB, hh.el), pres, fmtSeg.el, qRow);
    const transfer = btn('Aktar',()=>{
        if (!out) return toast('Önce bir görsel hazırla');
        const sheet = ctx.sheet({title:'Görseli aktar',detent:'half'});
        sheet.body.append(btn('PDF oluştur',()=>ctx.sendImage('13.14',out,'img'),'primary'),
          btn('Renk paleti çıkar',()=>ctx.sendImage('05.01',out,'pal')));
    });
    const saveImage = btn('İndir', async () => { if (!out) return toast('Görüntü hazırlanıyor'); if(await download(out, `${name}-${+w.value | 0}x${+hh.value | 0}.${ext()}`)==='downloaded')ctx.fb.success(); }, 'primary big');
    const actions = row(btn('Başka görüntü', pick, 'ghost'), transfer, saveImage);
    settings.hidden = actions.hidden = true;
    ctx.el.append(stage, settings, actions);
  } },

  '05.10': { mount(ctx) { // Renk paleti (the Palet tab of 05.01 Renk stüdyosu: built round the studio's colour)
    const S = ctx.store; let base = hexRgb(S.get('c', '#C792FF')) || [199, 146, 255], mode = S.get('pmode', 'analog');
    const input = h('input', { type: 'color', value: rgbHex(base).toLowerCase(), oninput: () => { base = hexRgb(input.value); S.set('c', rgbHex(base)); run(); } });
    const seg = segmented([['analog', 'Analog'], ['comp', 'Tamamlayıcı'], ['triad', 'Üçlü'], ['tetrad', 'Dörtlü'], ['mono', 'Mono']], mode, v => { mode = v; S.set('pmode', v); run(); });
    const pal = h('div.pal');
    const colors = ()=>[...pal.children].map(b=>b.textContent);
    function showColors(values) {
      pal.replaceChildren(...values.map(c=>h('button.swatch',{style:{background:c,color:rgbHsl(hexRgb(c))[2]>60?'#111':'#fff'},onclick:()=>copy(c)},c)));
    }
    async function extract(file) {
      try {
        const bmp = await createImageBitmap(file);
        const cv = document.createElement('canvas'); cv.width=cv.height=96;
        const g=cv.getContext('2d');
        g.drawImage(bmp,0,0,96,96); bmp.close();
        const pixels=g.getImageData(0,0,96,96).data, bins=new Map();
        for (let i=0;i<pixels.length;i+=4) {
          if (pixels[i+3]<128) continue;
          const key=(pixels[i]>>5)*64+(pixels[i+1]>>5)*8+(pixels[i+2]>>5);
          const b=bins.get(key)||[0,0,0,0];
          for(let j=0;j<3;j++) b[j]+=pixels[i+j];
          b[3]++; bins.set(key,b);
        }
        const values=[];
        for(const b of [...bins.values()].sort((a,b)=>b[3]-a[3])) {
          const rgb=b.slice(0,3).map(x=>Math.round(x/b[3]));
          if (values.every(v=>Math.hypot(...v.map((x,i)=>x-rgb[i]))>48)) values.push(rgb);
          if (values.length===5) break;
        }
        if (!values.length) return toast('Görünür renk bulunamadı');
        ctx.session.photoPalette=values.map(rgb=>rgbHex(rgb));
        showColors(ctx.session.photoPalette);
      } catch { toast('Görsel okunamadı'); }
    }
    const file=h('input',{type:'file',accept:'image/*',hidden:true,onchange:()=>{if(file.files[0]) extract(file.files[0]);file.value='';}});
    const collection=btn('Paletler',()=>{
      const sheet=ctx.sheet({title:'Paletler',detent:'tall'});
      const saved=S.get('collections',[]);
      function render() {
        sheet.body.replaceChildren(btn('Paleti kaydet',()=>{
          if(saved.some(v=>v.join()===colors().join())) return toast('Bu palet zaten kayıtlı');
          saved.unshift(colors()); S.set('collections',saved); render();
        },'primary'),row(btn('CSS indir',()=>download(':root {\n'+colors().map((c,i)=>'  --c'+(i+1)+': '+c+';').join('\n')+'\n}','palet.css','text/css')),
          btn('JSON indir',()=>download(JSON.stringify(colors(),null,2),'palet.json','application/json'))),
          ...saved.map((v,i)=>row(btn('Palet '+(i+1),()=>{showColors(v);ctx.session.photoPalette=v;sheet.close();}),
            h('div.grow',{style:{height:'32px',borderRadius:'9px',background:'linear-gradient(90deg,'+v.concat(v.slice(-1)).join(',')+')'}}),
            btn('Sil',()=>{saved.splice(i,1);S.set('collections',saved);render();},'ghost'))));
      }
      render();
    });
    function run() {
      ctx.session.photoPalette=null;
      const [H, Sa, L] = rgbHsl(base);
      const sets = { analog: [-40, -20, 0, 20, 40].map(d => [H + d, Sa, L]), comp: [[H, Sa, L], [H, Sa, Math.min(90, L + 20)], [H + 180, Sa, L], [H + 180, Sa, Math.max(15, L - 20)], [H, Sa * .3, 92]], triad: [[H, Sa, L], [H + 120, Sa, L], [H + 240, Sa, L], [H, Sa, Math.max(12, L - 30)], [H + 120, Sa * .5, 88]], tetrad: [0, 90, 180, 270].map(d => [H + d, Sa, L]).concat([[H, 15, 12]]), mono: [15, 32, 50, 68, 85].map(l => [H, Sa, l]) };
      pal.replaceChildren(...sets[mode].map(([hh, s, l]) => { const c = rgbHex(hslRgb([(hh % 360 + 360) % 360, s, l])), dark = l > 60; return h('button.swatch', { style: { background: c, color: dark ? '#111' : '#fff' }, onclick: () => copy(c) }, c); }));
    }
    const previousPalette=ctx.session.photoPalette;
    run();
    if (previousPalette) showColors(ctx.session.photoPalette=previousPalette);
    else if (ctx.incoming && !ctx.session.received) {ctx.session.received=true; extract(ctx.incoming);}
    ctx.el.append(card(input, h('div.spacer'), seg.el, pal, file, row(btn('Görselden',()=>file.click()),collection)), card(row(btn('Rastgele', () => { base = hslRgb([Math.random() * 360, 55 + Math.random() * 35, 45 + Math.random() * 20]); input.value = rgbHex(base).toLowerCase(); S.set('c', rgbHex(base)); run(); ctx.fb.select(); }), btn('CSS kopyala', () => copy([...pal.children].map((b, i) => `--c${i + 1}: ${b.textContent};`).join('\n')), 'ghost')), note('Renge dokunarak HEX kodunu kopyala. Uyumlar HSL renk çemberinde hesaplanır.')));
  } },

  '05.11': { mount(ctx) { // Kontrast testi (the Kontrast tab of 05.01 Renk stüdyosu: the studio's colour is the text)
    const S = ctx.store, fg = h('input', { type: 'color', value: String(S.get('c', '#E8EEFC')).toLowerCase() }), bg = h('input', { type: 'color', value: S.get('bg', '#0b1222') });
    const prev = h('div', { style: { borderRadius: '18px', padding: '22px', border: '1px solid var(--line)' } }, h('div', { style: { fontSize: '28px', fontWeight: 700 } }, 'Büyük başlık'), h('p', { style: { margin: '8px 0 0' } }, 'Normal metin: Hızlı kahverengi tilki tembel köpeğin üzerinden atlar.'));
    const ratio = readout('—', ': 1', 'mid'), res = h('div.grid', { style: { '--cols': 2 } });
    function run() {
      const a = hexRgb(fg.value), b = hexRgb(bg.value), r = contrast(a, b); S.set('c', rgbHex(a)); S.set('bg', bg.value); prev.style.color = fg.value; prev.style.background = bg.value; ratio.set(r.toFixed(2).replace('.', ','));
      const t = (n, ok) => h('div.stat', h('div.stat-l', n), h('div.stat-v', { style: { color: ok ? 'var(--good-text)' : 'var(--bad-text)' } }, ok ? 'GEÇER' : 'KALIR'));
      res.replaceChildren(t('AA normal (4,5)', r >= 4.5), t('AA büyük (3)', r >= 3), t('AAA normal (7)', r >= 7), t('AAA büyük (4,5)', r >= 4.5));
    }
    fg.addEventListener('input', run); bg.addEventListener('input', run); run();
    const swap = btn('Renkleri değiştir', () => { const t = fg.value; fg.value = bg.value; bg.value = t; run(); ctx.fb.tick(); }, 'ghost');
    ctx.el.append(card(grid(2, h('label.field', h('span.field-l', 'Metin'), fg), h('label.field', h('span.field-l', 'Arka plan'), bg)), row(swap), prev), card(ratio.el, h('div.spacer'), res, note('WCAG 2.x göreli parlaklık formülü. Büyük metin: 24 px veya 18,7 px kalın.')));
  } },

};
void select; void label;
