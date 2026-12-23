// 02 Metric — sensors. Every reading shows its uncertainty / source; permission denial keeps the tool alive.
import { permissionHelp, settingsButton, h, card, row, grid, btn, readout, stat, segmented, toggle, note, label, requestMotion, errorText, gauge, canvasBox, css, fmt, fmtFixed, toast, setText, startTab, field, num, clamp, measInfo } from '../ui.js';
import { SCREENS, GROUPS, screenById, screenInfo, detectScreen, pxinOf, estimate } from '../lib/screens.js';
import { lineChart } from '../lib/chart.js';
import { haversine } from '../lib/astro.js';
import { headingTracker } from '../lib/heading.js';
import { attitude } from '../lib/attitude.js';

const iosPerm = () => typeof window.DeviceOrientationEvent?.requestPermission === 'function';

// Motion sensors start on arrival, no button. On iOS the tap that opened the tool has already asked for the
// permission (primeMotion in main.js); opened from a link or a reload, iOS still wants one touch, so the first
// touch anywhere in the tool asks.
export function motionStart(ctx, start, status) {
  const go = () => start().catch(e => {
    if (iosPerm() && e && e.name === 'NotAllowedError' && e.message !== 'denied') {
      status.textContent = 'Sensörleri başlatmak için ekrana bir kez dokun.';
      const once = () => { document.removeEventListener('touchend', once); document.removeEventListener('click', once); status.textContent = ''; start().catch(e2 => { status.textContent = errorText(e2); }); };
      ctx.listen(document, 'touchend', once); ctx.listen(document, 'click', once);
    } else if(e.message==='denied' || e.name==='NotAllowedError') {
      status.textContent=permissionHelp('Hareket sensörü');
      if(globalThis.ToolestDevice?.settings) status.append(settingsButton());
    } else status.textContent = errorText(e);
  });
  go();
}
// mi (optional, ui.js measInfo): every event marks a fresh reading, and the sensor line tells whether data
// comes and how often (events a second, counted over the last second).
export function sensors(ctx, handlers, mi, name = 'Sensör') {
  if (mi && typeof mi.set !== 'function') mi = null;
  const status = note(''); let got = false, on = false, n = 0, t0 = 0;
  const has = ['devicemotion', 'deviceorientation', 'deviceorientationabsolute'].some(ev => ('on' + ev) in window);
  if (mi) mi.set({ sensor: has ? `${name}: cihaz destekliyor · izin ya da veri bekleniyor` : `${name}: bu cihazda hareket sensörü yok` });
  const start = async () => {
    await requestMotion();
    if (on) return; on = true;
    for (const [ev, fn] of Object.entries(handlers)) ctx.listen(window, ev, e => {
      if (fn(e) === false) return;
      got = true;
      if (mi) { mi.stamp(); n++; const now = performance.now(); if (!t0) t0 = now; else if (now - t0 >= 1000) { mi.set({ sensor: `${name}: var · veri geliyor (≈ ${Math.round(n * 1000 / (now - t0))} ölçüm/sn)` }); n = 0; t0 = now; } } });
    // no data: with a measurement line the message goes there (a warning dot, the details a tap away), else a note
    ctx.later(() => { if (got) return; const why = 'Bu cihazda uygun sensör yok olabilir (masaüstü bilgisayarlarda normaldir) ya da sensör izni kapalı.';
      if (mi) { mi.set({ sensor: `${name}: veri gelmiyor. ${why}`, short: 'Sensör verisi gelmiyor · ayrıntı için dokun' }); mi.warn(true); }
      else status.textContent = 'Sensör verisi gelmiyor. ' + why; }, 1800);
  };
  // with a measurement line, a refusal or an error goes there too; only the “tap once” instruction stays on the page
  const sink = !mi ? status : { get textContent() { return status.textContent; }, set textContent(t) {
    if (!t || /dokun/.test(t)) { status.textContent = t || ''; return; }
    status.textContent = ''; mi.set({ sensor: `${name}: ${t}`, short: 'Sensör kapalı · ayrıntı için dokun' }); mi.warn(true); } };
  motionStart(ctx, start, sink);
  return status;
}
export function geoWatch(ctx, onPos, onErr, mi) {
  // starts on arrival (the browser asks once if it has to); the position is used on this screen only, never stored
  const status = note('Konum aranıyor… Konum yalnızca bu ekranda işlenir, saklanmaz.');
  if (!globalThis.ToolestDevice?.watch && !navigator.geolocation) { status.textContent = 'Konum servisi desteklenmiyor.'; mi && mi.set({ sensor: 'Konum servisi bu cihazda yok' }); return status; }
  mi && mi.set({ sensor: 'Konum servisi var · konum aranıyor' });
  const success=p => { status.textContent = ''; if (mi) { mi.stamp(); mi.set({ sensor: `Konum servisi açık · son doğruluk ±${fmt(p.coords.accuracy, 0)} m` }); } onPos(p); }, failure=e=>{ status.textContent = errorText(e);
    if(globalThis.ToolestDevice?.settings && e?.code==='OS-PLUG-GLOC-0003') status.append(settingsButton());
    status.append(btn('Tekrar dene',start,'ghost'));
    mi && mi.set({ sensor: `Konum alınamadı: ${errorText(e)}` }); onErr && onErr(e); };
  const options={enableHighAccuracy:true,maximumAge:0,timeout:20000};
  let stop, generation=0;
  function start() {
    const id = ++generation;
    stop?.();
    status.textContent = 'Konum aranıyor…';
    const ok = p => { if (id === generation) success(p); };
    const fail = e => { if (id === generation) failure(e); };
    if (globalThis.ToolestDevice?.watch) stop = globalThis.ToolestDevice.watch(options,ok,fail);
    else {
      const watch = navigator.geolocation.watchPosition(ok,fail,options);
      stop = () => navigator.geolocation.clearWatch(watch);
    }
  }
  ctx.cleanup(()=>{ generation++; stop?.(); });
  start();
  return status;
}

css('metric', `
.rose{position:relative;width:min(82vw,320px);aspect-ratio:1;margin:6px auto}
.rose svg{width:100%;height:100%}
.rose .lubber{position:absolute;left:50%;top:-9px;width:4px;height:22px;margin-left:-2px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px var(--surface)}
.cube-stage{perspective:700px;height:200px;display:grid;place-items:center}
.cube{position:relative;width:110px;height:110px;transform-style:preserve-3d;transition:transform .06s linear}
.cube b{position:absolute;inset:0;border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);display:grid;place-items:center;font:700 12px var(--mono);color:var(--ink);backface-visibility:visible}
.rl-card{display:flex;flex-direction:column;gap:10px}
.rl-card .seg,.rl-set .seg{flex:none}
.rl-cv{flex:1 1 auto;min-height:260px;aspect-ratio:auto!important;border-radius:14px;background:color-mix(in srgb,var(--ink) 4%,var(--card));box-shadow:inset 0 0 0 1px var(--line);touch-action:none}
.rl-cv canvas,.rl-fscv canvas{touch-action:none}
.rl-bar{display:flex;gap:8px;align-items:stretch;flex:none}
.rl-bar>.btn{flex:1 1 0}
.rl-bar>.rl-scale+.btn{flex:none}
.rl-scale{all:unset;box-sizing:border-box;flex:1 1 auto;min-width:0;display:grid;padding:7px 14px;border-radius:14px;background:var(--fill2);cursor:pointer;-webkit-tap-highlight-color:transparent}
.rl-scale b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rl-scale small{font-size:12px;color:var(--accent-text,var(--accent));font-weight:600}
.rl-scale:active{transform:scale(.98)}
.rl-set{display:flex;flex-direction:column;gap:12px}
.rl-dev{display:grid;gap:5px;font-size:13px}
.rl-dev>div{display:flex;justify-content:space-between;gap:12px}
.rl-dev span{color:var(--muted);flex:none}
.rl-dev b{font-weight:600;text-align:right;min-width:0}
.rl-set select.input{width:100%}
.rl-acts{display:flex;gap:8px}.rl-acts>.btn{flex:1 1 0}
.rl-fs{position:fixed;inset:0;z-index:95;background:var(--bg);touch-action:none;-webkit-user-select:none;user-select:none}
.rl-fs .rl-fscv{position:absolute;inset:0;aspect-ratio:auto!important;border-radius:0;background:var(--bg);box-shadow:none}
.rl-fsbar{position:absolute;left:50%;bottom:calc(var(--safe-b,0px) + 22px);transform:translateX(-50%);display:flex;gap:10px;align-items:center}
.rl-fsbar .btn{min-width:110px}
.rl-x{all:unset;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:var(--fill2);color:var(--ink);cursor:pointer;box-shadow:0 2px 10px var(--soft-sh)}
.rl-x svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}
.rl-x[hidden],.rl-fsbar .btn[hidden]{display:none}
`);

// The ruler's colours come from the theme (re-read on every paint: a paint only follows a finger or a resize)
const rulerInk = () => { const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim(); return { ink: v('--ink') || '#fff', muted: v('--muted') || '#aaa', accent: v('--accent') || '#22C3EE', accentInk: v('--accent-ink') || '#000', card: v('--card') || '#222', mono: v('--mono') || 'ui-monospace,monospace', font: v('--font') || 'system-ui' }; };
const CARD_MM = 85.6;   // an ID-1 card's long side (bank card, ID card)

export default {
  '02.01': { mount(ctx) { // Cetvel: centimetres down the left edge, inches down the right, as tall as the space allows,
    // or the whole screen. The scale is a listed model (recognised or picked), a PPI or screen size, or a bank card.
    ctx.fit = true;
    const S = ctx.store; let det = screenInfo(), est = estimate(det);
    // older versions kept a card calibration as CSS px per mm
    if (S.get('cal', null) == null) { const old = S.get('pxmmCal', null) || ((o => o && Math.abs(o - 96 / 25.4) > .01 ? o : null)(S.get('pxmm', null))); if (old) S.set('cal', { k: 'card', pxin: old * 25.4 }); }
    let cal = S.get('cal', null), mark = null, calib = false, calY = 0, tab = startTab(S, 'sec', 'rule', ['rule', 'set']);
    // the scale now in use: CSS px per inch, the panel's ppi, and where it came from
    function scale() {
      if (cal?.k === 'preset') { const s = screenById(cal.id); if (s) return { pxin: pxinOf(s, det), ppi: s.ppi, src: s.name, how: 'Seçilen model' }; }
      if (cal?.k === 'ppi') return { pxin: cal.v / det.dpr, ppi: cal.v, src: 'Özel PPI', how: 'Girilen PPI' };
      if (cal?.k === 'diag') { const pxin = Math.hypot(det.sw, det.sl) / cal.v; return { pxin, ppi: pxin * det.dpr, src: `${fmt(cal.v, 2)} inç ekran`, how: 'Girilen ekran boyu' }; }
      if (cal?.k === 'card') return { pxin: cal.pxin, ppi: cal.pxin * det.dpr, src: 'Kartla ayarlı', how: 'Banka kartıyla ayarlandı' };
      const m = det.matches[0]; if (m) return { pxin: pxinOf(m, det), ppi: m.ppi, src: m.name, how: 'Cihazdan tanındı', auto: true };
      return { pxin: est.pxin, ppi: est.pxin * det.dpr, src: `Tahmin (${est.why})`, how: 'Genel tahmin, ±%8', auto: true, rough: true };
    }
    let sc = scale();
    const setCal = c => { cal = c; S.set('cal', c); sc = scale(); refresh(); };

    // ——— drawing ———
    function paint(cv, full) {
      const g = cv.g, W = cv.w, H = cv.h; if (!W || !H) return;
      const T = rulerInk(), mm = sc.pxin / 25.4, y0 = calib ? calY : mark; g.clearRect(0, 0, W, H);
      if (y0 != null) { g.globalAlpha = .1; g.fillStyle = T.accent; g.fillRect(0, 0, W, y0); g.globalAlpha = 1; }
      g.strokeStyle = g.fillStyle = T.ink; g.lineWidth = 1; g.textBaseline = 'middle';
      const big = Math.min(34, W * .1), lab = `600 ${W < 300 ? 12 : 13}px ${T.mono}`;
      // centimetres, left edge
      g.font = lab; g.textAlign = 'left';
      for (let i = 0; i * mm <= H + .5; i++) {
        const y = Math.round(i * mm) + .5, cm = i % 10 === 0, half = i % 5 === 0, L = cm ? big : half ? big * .66 : big * .38;
        g.globalAlpha = cm ? 1 : half ? .8 : .55; g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke();
        if (cm && i) { g.globalAlpha = 1; g.fillText(String(i / 10), big + 6, clamp(y, 8, H - 8)); }
      }
      // inches, right edge, to the sixteenth
      g.textAlign = 'right'; const st = sc.pxin / 16;
      for (let i = 0; i * st <= H + .5; i++) {
        const y = Math.round(i * st) + .5, k = i % 16 === 0 ? 1 : i % 8 === 0 ? .7 : i % 4 === 0 ? .5 : i % 2 === 0 ? .36 : .24;
        g.globalAlpha = k >= .7 ? 1 : k >= .5 ? .8 : .55; g.beginPath(); g.moveTo(W, y); g.lineTo(W - big * k, y); g.stroke();
        if (i % 16 === 0 && i) { g.globalAlpha = 1; g.fillText(String(i / 16), W - big - 6, clamp(y, 8, H - 8)); }
      }
      g.globalAlpha = 1; g.font = `600 11px ${T.font}`; g.fillStyle = T.muted;
      g.textAlign = 'left'; g.fillText('cm', big + 6, 12); g.textAlign = 'right'; g.fillText('inç', W - big - 6, 12);
      g.textAlign = 'center';
      if (calib) {
        g.strokeStyle = T.accent; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0, calY); g.lineTo(W, calY); g.stroke(); g.setLineDash([]);
        pill(g, T, W / 2, calY, 'Kartın ucu', `${fmt(CARD_MM, 1)} mm`, true);
        g.fillStyle = T.ink; g.font = `600 14px ${T.font}`;
        const lines = ['Banka kartını uzun kenarı aşağı gelecek', 'şekilde ekrana koy, üst ucunu 0 çizgisine', 'daya. Kesikli çizgiyi kartın alt ucuna sürükle.'];
        const ty = calY > H * .55 ? calY * .42 : calY + (H - calY) * .5; lines.forEach((l, i) => g.fillText(l, W / 2, ty + (i - 1) * 20));
      } else if (mark != null) {
        g.strokeStyle = T.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(0, mark); g.lineTo(W, mark); g.stroke();
        const m = mark / mm; pill(g, T, W / 2, mark, `${fmtFixed(m / 10, 1)} cm`, `${fmt(m, 0)} mm · ${fmtFixed(m / 25.4, 2)} inç`);
      } else {
        g.fillStyle = T.muted; g.font = `600 14px ${T.font}`; g.fillText('Ölçmek için dokun ve sürükle', W / 2, H / 2);
        g.font = `500 12px ${T.font}`; g.fillText('0 çizgisi bu alanın üst kenarı', W / 2, H / 2 + 20);
      }
      if (full) { g.fillStyle = T.muted; g.font = `600 12px ${T.font}`; g.fillText(`Ekran boyu ${fmtFixed(H / mm / 10, 1)} cm`, W / 2, 18); }
    }
    // the reading: a pill on the line, above it unless there is no room
    function pill(g, T, x, y, a, b, accent = false) {
      g.font = `700 20px ${T.font}`; const wa = g.measureText(a).width; g.font = `600 12px ${T.font}`; const wb = g.measureText(b).width;
      const w = Math.max(wa, wb) + 28, hh = 52, top = y - hh - 10 < 4 ? y + 10 : y - hh - 10;
      g.fillStyle = accent ? T.accent : T.card; g.beginPath(); g.roundRect(x - w / 2, top, w, hh, 16); g.fill();
      g.fillStyle = accent ? T.accentInk : T.ink; g.font = `700 20px ${T.font}`; g.fillText(a, x, top + 19);
      g.globalAlpha = .75; g.font = `600 12px ${T.font}`; g.fillText(b, x, top + 39); g.globalAlpha = 1;
    }
    const all = () => { paint(cv, false); if (fs.cv && fs.el.isConnected) paint(fs.cv, true); };
    function bind(c) {
      let last = null;
      const at = e => { const r = c.c.getBoundingClientRect(); return clamp(e.clientY - r.top, 0, c.h); };
      const put = y => { const mmNow = Math.round(y / (sc.pxin / 25.4)); if (mmNow !== last) { ctx.fb.tick(mmNow % 10 === 0); last = mmNow; } if (calib) calY = Math.max(40, y); else mark = y; all(); };
      c.c.addEventListener('pointerdown', e => { e.preventDefault(); c.c.setPointerCapture(e.pointerId); put(at(e)); });
      c.c.addEventListener('pointermove', e => { if (c.c.hasPointerCapture(e.pointerId)) put(at(e)); });
    }
    const cv = canvasBox(ctx, 1.6); cv.wrap.classList.add('rl-cv'); cv.onResize = all; bind(cv);

    // ——— full screen: the ruler covers the whole display, 0 at its top edge ———
    const fs = { el: h('div.rl-fs'), cv: null };
    const fsClose = h('button.rl-x', { type: 'button', 'aria-label': 'Tam ekrandan çık', html: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', onclick: () => closeFs() });
    const fsSave = btn('Kaydet', () => saveCal(), 'primary'), fsCancel = btn('Vazgeç', () => endCal(), 'ghost');
    const fsBar = h('div.rl-fsbar', fsCancel, fsClose, fsSave); fs.el.append(fsBar);
    function openFs() {
      if (!fs.cv) { fs.cv = canvasBox(ctx, 1); fs.cv.wrap.classList.add('rl-fscv'); fs.cv.onResize = all; bind(fs.cv); fs.el.prepend(fs.cv.wrap); }
      document.body.append(fs.el); syncBars(); ctx.fb.tick();
      const de = document.documentElement; if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait').catch(() => {})).catch(() => {});
    }
    function closeFs() { if (!fs.el.isConnected) return; fs.el.remove(); if (calib) endCal(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); all(); }
    ctx.listen(document, 'fullscreenchange', () => { if (!document.fullscreenElement && fs.el.isConnected) closeFs(); });
    ctx.listen(window, 'keydown', e => { if (e.key === 'Escape' && fs.el.isConnected) { e.preventDefault(); e.stopImmediatePropagation(); closeFs(); } }, true);
    ctx.cleanup(() => { fs.el.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); });

    // ——— card calibration ———
    function startCal() {
      show('rule'); calib = true; calY = CARD_MM * sc.pxin / 25.4; syncBars();
      requestAnimationFrame(() => { if (calY > cv.h - 30) openFs(); calY = Math.min(calY, (fs.el.isConnected ? fs.cv.h || innerHeight : cv.h) - 30); all(); });
    }
    function endCal() { calib = false; syncBars(); all(); }
    function saveCal() { const pxin = calY / CARD_MM * 25.4; calib = false; setCal({ k: 'card', pxin }); toast('Ölçek kaydedildi'); ctx.fb.success(); syncBars(); }

    // ——— the ruler tab ———
    const scaleB = h('button.rl-scale', { type: 'button', onclick: () => { ctx.fb.tick(); show('set'); } }, h('b'), h('small'));
    const fullB = btn('Tam ekran', () => openFs(), 'ghost');
    const bar = h('div.rl-bar', scaleB, fullB), calBar = h('div.rl-bar', btn('Vazgeç', () => endCal(), 'ghost'), btn('Kaydet', () => saveCal(), 'primary'));
    function syncBars() { bar.hidden = calib; calBar.hidden = !calib; fsSave.hidden = fsCancel.hidden = !calib; fsClose.hidden = calib; }
    const mi = measInfo(ctx, { src: 'Ekranın piksel yoğunluğu (PPI) ve sistemin piksel oranı', unit: 'Santimetre, milimetre ve inç', sensor: 'Sensör gerekmez; ekran boyutu ayardan ya da modelden gelir' });
    const ruleCard = h('section.card.grow.rl-card', cv.wrap, bar, calBar, mi.el);

    // ——— the settings tab ———
    const dl = h('div.rl-dev');
    const sel = h('select.input', { 'aria-label': 'Model', onchange: () => { const v = sel.value; if (v === 'auto') setCal(null); else if (v !== 'custom') setCal({ k: 'preset', id: v }); ctx.fb.tick(); } },
      h('option', { value: 'auto' }, 'Otomatik'), h('option', { value: 'custom', hidden: true }, 'Özel'),
      ...GROUPS.map(gr => h('optgroup', { label: gr }, SCREENS.filter(s => s.g === gr).map(s => h('option', { value: s.id }, `${gr === 'iPhone' || gr === 'iPad' ? '' : gr + ' '}${s.name} · ${s.ppi} ppi`)))));
    const ppiF = field('PPI', { inputmode: 'numeric', min: 60, max: 900 }, 'ppi'), diagF = field('Ekran boyu', { min: 2, max: 40 }, 'inç');
    ppiF.input.addEventListener('input', () => { const v = num(ppiF.value); if (v >= 60 && v <= 900) setCal({ k: 'ppi', v }); });
    diagF.input.addEventListener('input', () => { const v = num(diagF.value); if (v >= 2 && v <= 40) setCal({ k: 'diag', v }); });
    const autoB = btn('Otomatiğe dön', () => { setCal(null); toast('Otomatik ölçek'); }, 'ghost');
    const setCard = h('section.card.rl-set', label('BU CİHAZ'), dl,
      h('label.field', h('span.field-l', 'Model'), h('span.field-box', sel)), grid(2, ppiF.el, diagF.el),
      h('div.rl-acts', btn('Kartla ayarla', () => startCal(), 'primary'), autoB),
      note('Sistem ekranın gerçek boyutunu uygulamalara bildirmez. Modelini seç, PPI ya da ekran boyunu gir; en kesini banka kartıyla ayarlamak. Ayar bu cihazda saklanır.'));

    function devRows() {
      const d = det, rows = [['Ekran', `${d.sw} × ${d.sl} nokta · ${fmt(d.dpr, 2)}×`], ['Piksel', `${Math.round(d.sw * d.dpr)} × ${Math.round(d.sl * d.dpr)}`]];
      if (d.android) rows.push(['Model', d.model || 'Bildirilmedi']);
      rows.push(['Tanınan', d.matches.length ? d.matches.map(m => m.name).join(' ya da ') : (d.ios || d.ipad || d.android) ? 'Listede yok' : 'Telefon değil']);
      const wcm = d.sw / sc.pxin * 2.54, hcm = d.sl / sc.pxin * 2.54;
      rows.push(['Ölçek', `${sc.how} · ${fmt(sc.ppi, 0)} ppi`], ['Boyut', `${fmtFixed(wcm, 1)} × ${fmtFixed(hcm, 1)} cm · ${fmtFixed(Math.hypot(wcm, hcm) / 2.54, 1)} inç`]);
      dl.replaceChildren(...rows.map(([k, v]) => h('div', h('span', k), h('b', v))));
    }
    function refresh() {
      const card_ = cal?.k === 'card', known = cal?.k === 'preset' || (!cal && !sc.rough);
      mi.set({ cal: `${sc.how}: ${sc.src} · ${fmt(sc.ppi, 0)} PPI`, short: `Ekran · cm/inç · ${card_ ? '±0,5 mm' : sc.rough ? '±%8' : '±%1'}`,
        acc: card_ ? 'Banka kartıyla ayar: ≈ ±0,5 mm (10 cm’de). Ölçerken nesneyi ekrana tam yasla, karşıdan bak.' : sc.rough ? 'Genel tahmin: ±%8 (10 cm’de ±8 mm). Kesin ölçüm için Ayar’dan modelini seç ya da banka kartıyla ayarla.' : known ? 'Model ya da cihazdan tanınan PPI: ≈ ±%1. En kesini banka kartıyla ayar (≈ ±0,5 mm).' : 'Girilen değere göre; değer doğruysa ≈ ±%1.' });
      mi.stamp();
      sc = scale(); setText(scaleB.firstChild, sc.src); setText(scaleB.lastChild, `${fmt(sc.ppi, 0)} ppi · ayarla`);
      sel.value = cal?.k === 'preset' ? cal.id : cal ? 'custom' : 'auto';
      if (document.activeElement !== ppiF.input) ppiF.value = String(Math.round(sc.ppi));
      if (document.activeElement !== diagF.input) diagF.value = fmtFixed(Math.hypot(det.sw, det.sl) / sc.pxin, 2);
      autoB.disabled = !cal; devRows(); all();
    }
    ctx.currentTab = () => ({tab,label:tab==='rule'?'Cetvel':'Cetvel ayarı'});
    const tabs = segmented([['rule', 'Cetvel'], ['set', 'Ayar']], tab, v => show(v));
    function show(k) { tab = k; S.set('sec', k); tabs.set(k); ruleCard.hidden = k !== 'rule'; setCard.hidden = k !== 'set'; (k === 'rule' ? ruleCard : setCard).prepend(tabs.el); if (k === 'rule') requestAnimationFrame(all); }
    ctx.el.append(ruleCard, setCard); show(tab); syncBars(); refresh();
    detectScreen().then(d => { det = d; est = estimate(d); refresh(); });
  } },

  '02.02': { mount(ctx) { // Açıölçer
    const cv = canvasBox(ctx, .7), out = readout('0', '°', 'mid'); let a1 = 0, a2 = 60, drag = null;
    function draw() {
      const g = cv.g, W = cv.w, H = cv.h, cx = W / 2, cy = H - 24, R = Math.min(W / 2 - 12, H - 40);
      g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(200,215,255,.35)'; g.fillStyle = '#c8d2ea'; g.font = '600 10px ui-monospace,monospace'; g.textAlign = 'center';
      g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.stroke();
      for (let d = 0; d <= 180; d++) { const a = Math.PI + d * Math.PI / 180, L = d % 10 === 0 ? 16 : d % 5 === 0 ? 10 : 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L)); g.stroke(); if (d % 30 === 0) g.fillText(d, cx + Math.cos(a) * (R - 28), cy + Math.sin(a) * (R - 28) + 4); }
      const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
      g.fillStyle = 'rgba(110,231,210,.14)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * .6, Math.PI + lo * Math.PI / 180, Math.PI + hi * Math.PI / 180); g.closePath(); g.fill();
      for (const [a, col] of [[a1, '#dfe6f6'], [a2, ctx.color]]) { const r = Math.PI + a * Math.PI / 180; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(r) * R, cy + Math.sin(r) * R); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(cx + Math.cos(r) * (R - 4), cy + Math.sin(r) * (R - 4), 9, 0, 7); g.fill(); }
      g.lineWidth = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
      out.set(fmtFixed(hi - lo, 1));
    }
    const angAt = e => { const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left - cv.w / 2, y = e.clientY - r.top - (cv.h - 24); let d = Math.atan2(y, x) * 180 / Math.PI + 180; if (d > 270) d = 0; return Math.max(0, Math.min(180, d)); };
    cv.onResize = draw;
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const d = angAt(e); drag = Math.abs(d - a1) < Math.abs(d - a2) ? 1 : 2; });
    cv.c.addEventListener('pointermove', e => { if (!drag) return; const d = Math.round(angAt(e) * 2) / 2, prev = drag === 1 ? a1 : a2; if (drag === 1) a1 = d; else a2 = d; if (Math.floor(prev) !== Math.floor(d)) ctx.fb.tick(Math.round(d) % 10 === 0); draw(); });
    cv.c.addEventListener('pointerup', () => { drag = null; mi.stamp(); });
    const mi = measInfo(ctx, { src: 'Dokunmatik ekran: iki kolun konumu', unit: 'Derece (°), 0,5° adımla', short: 'Dokunmatik · derece · ±0,5°',
      sensor: 'Sensör gerekmez; dokunmatik ekran yeter', cal: 'Gerekmez: açı ekranın boyutundan ve piksel yoğunluğundan bağımsızdır',
      acc: '±0,5° okuma adımı; asıl belirsizlik kolları nesnenin kenarına hizalamaktır (≈ ±1°). Kollar uzun tutulursa hizalama kolaylaşır.' });
    mi.stamp();
    ctx.el.append(card(cv.wrap, h('div.spacer'), out.el, mi.el, note('Kolların uçlarını sürükle. Nesneyi ekranın üzerine koyup kolları kenarlarına hizala.')));
  } },

  '02.03': { mount(ctx) { // Su terazisi: yüzeyde dairesel kabarcık, kenarında tüp; açı, % eğim ya da mm/m; 180° kalibrasyon, referans, tut
    const S = ctx.store, R2D = 180 / Math.PI;
    css('level', `
.lv-kind{align-self:center;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--accent-text,var(--accent));text-align:center}
.lv-panel{display:flex;flex-direction:column;gap:6px}
.tv-scroll.fit .tool-body>.lv-panel.grow{min-height:min-content}
.lv-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.lv-top .btn{min-height:42px;padding:0 10px;font-size:14px}
.lv-display{position:relative;flex:1 0 155px;container-type:size}
.lv-inst{position:absolute;inset:0;margin:auto;width:min(100%,100cqh,410px);aspect-ratio:1;transition:transform .4s var(--ease)}
.lv-panel .mi{margin:0;min-height:38px}
.lv-panel .note:empty{display:none}
.lv-panel .grid{gap:6px}
.lv-panel .stat-l{font-size:11px;text-transform:none;letter-spacing:0}
.lv-panel .stat-v{font-size:clamp(13px,3.8vw,18px)}
.lv-panel .stat{padding:8px}
.lv-panel:has(.lv-cal:not([hidden])) :is(.lv-top,.grid,.mi){display:none}
.lv-panel .lv-cal{margin:0}
.tv-scroll.compact .tool-dock>.lv-actions.row{display:grid;grid-template-columns:.7fr 1.25fr 1fr;gap:6px}
.tv-scroll.compact .tool-dock .lv-actions .btn{font-size:clamp(13px,3.8vw,16px);padding:4px;white-space:normal;line-height:1.15;border-radius:14px}
@media(orientation:landscape) and (max-height:560px){
  .lv-panel{display:grid;grid-template-columns:1fr 1.25fr;grid-template-rows:auto 1fr auto auto;align-items:center}
  .lv-display{grid-column:1;grid-row:1/-1;align-self:stretch;min-height:145px}
  .lv-panel>:not(.lv-display){grid-column:2}
  .lv-panel .lv-cal{grid-row:1/-1}
}
.lv-dial{stroke:currentColor;opacity:.45;stroke-linecap:round}
.lv-inst .lv-bub{filter:drop-shadow(0 2px 4px #001e2244)}
.lv-inst svg.level .lv-dial{stroke:#36d789;opacity:.95}
.lv-panel .lv-kind{font-size:12px}
.lv-inst svg{width:100%;height:100%;overflow:visible;color:var(--ink)}
.lv-glass{fill:color-mix(in srgb,#30D158 9%,transparent);stroke:color-mix(in srgb,currentColor 28%,transparent);stroke-width:1.6;transition:fill .25s,stroke .25s}
.lv-ring{fill:none;stroke:currentColor;opacity:.26;stroke-width:1}.lv-ring.one{stroke:#30D158;opacity:.75;stroke-width:1.6}
.lv-tl{font:600 10px var(--font);fill:currentColor;opacity:.5}
.lv-cross{stroke:currentColor;opacity:.14;stroke-width:1}
.lv-b{fill:color-mix(in srgb,#d8ffd0 62%,transparent);stroke:rgba(255,255,255,.9);stroke-width:1.4}
html[data-theme="light"] .lv-b{fill:color-mix(in srgb,#9be7a0 70%,transparent);stroke:#2f7a3a}
.lv-inst svg .lv-bub .lv-b{fill:url(#lv-shine);stroke:#e2fff5;stroke-width:1.3}
.lv-hi{fill:rgba(255,255,255,.75)}
.lv-edge{display:none}.lv-inst svg.edge .lv-flat{display:none}.lv-inst svg.edge .lv-edge{display:inline}
.lv-hz{stroke:var(--accent);stroke-width:1.6;stroke-dasharray:7 6;opacity:.75}
.lv-tk{stroke:currentColor;opacity:.4;stroke-width:1.3}.lv-tk.one{stroke:#30D158;opacity:.85;stroke-width:1.8}
.lv-big{font:700 36px var(--mono);text-anchor:middle;fill:currentColor;letter-spacing:-.02em}
.lv-cap{font:600 12.5px var(--font);text-anchor:middle;fill:currentColor;opacity:.62}
.lv-inst svg.level .lv-glass{fill:color-mix(in srgb,#30D158 22%,transparent);stroke:#30D158}
.lv-inst svg.level .lv-big{fill:var(--good-text,#30D158)}
.lv-cal{border-radius:14px;background:var(--fill2);padding:12px 14px;margin:6px 0}.lv-calt{margin:0 0 10px;font-weight:600}
.btn.on{background:var(--accent);color:var(--accent-ink,#fff)}
`);
    let cal = { fx: 0, fy: 0, e: 0, ...S.get('cal', {}) }, ref = null, held = false;
    const pref = { unit: S.get('unit', 'deg'), tol: S.get('tol', .25), mode: S.get('mode', 'auto'), buzz: S.get('buzz', true) };
    // ——— the instrument (one SVG: the round vial lying flat, the tube standing on an edge) ———
    const ticks = [1, 2, 5, 10], rOf = a => 112 * Math.tanh(a / 8), xOf = a => 118 * Math.tanh(a / 8);
    const svg = h('div.lv-inst', { html: `<svg viewBox="-150 -150 300 300" aria-hidden="true">
      <defs>
        <radialGradient id="lv-shine" cx="35%" cy="24%" r="76%"><stop stop-color="#ecfffb"/><stop offset=".38" stop-color="#72efd3"/><stop offset="1" stop-color="#16a487"/></radialGradient>
        <radialGradient id="lv-depth"><stop offset=".55" stop-color="#3bb6be" stop-opacity=".04"/><stop offset=".93" stop-color="#106379" stop-opacity=".19"/><stop offset="1" stop-color="#04161b" stop-opacity=".37"/></radialGradient>
      </defs>
      <g class="lv-flat" transform="translate(0 -26) scale(.8)">
        <circle r="142" class="lv-glass"/>
        <circle r="141" fill="url(#lv-depth)"/>
        <g class="lv-dial">${Array.from({length:72},(_,i)=>`<path transform="rotate(${5*i})" d="M0 -135v${i%9===0?14:i%3===0?9:4}" stroke-width="${i%9===0?3:1.3}"/>`).join('')}</g>
        ${ticks.map(t => `<circle r="${rOf(t).toFixed(1)}" class="lv-ring${t === 1 ? ' one' : ''}"/><text x="${(rOf(t) * .707 + 3).toFixed(1)}" y="${(-rOf(t) * .707 - 3).toFixed(1)}" class="lv-tl">${t}°</text>`).join('')}
        <line x1="-142" x2="142" class="lv-cross"/><line y1="-142" y2="142" class="lv-cross"/>
        <g class="lv-bub"><circle r="17" class="lv-b"/><circle r="6" cx="-6" cy="-7" class="lv-hi"/></g>
      </g>
      <g class="lv-edge" transform="translate(0 -22)">
        <line x1="-150" x2="150" class="lv-hz"/>
        <rect x="-138" y="-24" width="276" height="48" rx="24" class="lv-glass"/>
        ${[-10, -5, -2, -1, 1, 2, 5, 10].map(t => `<line x1="${xOf(t).toFixed(1)}" x2="${xOf(t).toFixed(1)}" y1="-24" y2="${Math.abs(t) === 1 ? 24 : -13}" class="lv-tk${Math.abs(t) === 1 ? ' one' : ''}"/>`).join('')}
        <g class="lv-bub"><rect x="-26" y="-15" width="52" height="30" rx="15" class="lv-b"/><rect x="-18" y="-10" width="20" height="7" rx="3.5" class="lv-hi"/></g>
      </g>
      <text y="124" class="lv-big">—</text><text y="146" class="lv-cap"></text>
    </svg>` });
    const S_ = svg.firstElementChild, [bubF, bubE] = S_.querySelectorAll('.lv-bub'), hz = S_.querySelector('.lv-hz'), big = S_.querySelector('.lv-big'), cap = S_.querySelector('.lv-cap');
    const kind = h('div.lv-kind','Ölçüm bekleniyor'), sa = stat('Sağ–sol'), sb = stat('Ön–arka'), sc = stat('Durum');
    // ——— the numbers ———
    // a stat whose label says which side is high, and the number
    const side = (st, a, still, hi) => { setText(st.el.firstChild, Math.abs(a) < .05 ? still : hi); st.set(fmtA(a)); };
    const z = v => Math.abs(v) < .005 ? 0 : v;
    const fmtA = a => {
      const t = Math.tan(Math.abs(a) / R2D);
      return pref.unit === 'pct' ? fmtFixed(t * 100, 1) + ' %' : pref.unit === 'mm' ? Math.round(t * 1000).toLocaleString('tr-TR') + ' mm/m' : fmtFixed(Math.abs(a), 1) + '°';
    };
    // gravity on the screen: x right, y down the screen, z out of it (lying face up: z ≈ −1)
    let raw = null, sm = null, fresh = false, view = 'flat', wasLevel = false;
    const mi = measInfo(ctx, { src: 'Yönelim sensörü: yerçekiminin telefona göre yönü (ivmeölçer)', unit: 'Derece (°), % eğim ya da mm/m', short: 'İvmeölçer · eğim · ±0,5°' });
    const sens = sensors(ctx, { deviceorientation: e => {
      if (e.beta == null) return false;
      if (!raw) calInfo();
      const b = e.beta / R2D, g = (e.gamma || 0) / R2D, o = ((screen.orientation && screen.orientation.angle) || 0) / R2D;
      const dx = Math.sin(g) * Math.cos(b), dy = Math.sin(b), dz = -Math.cos(g) * Math.cos(b);   // device frame, y pointing down the screen
      raw = [dx * Math.cos(o) + dy * Math.sin(o), -dx * Math.sin(o) + dy * Math.cos(o), dz]; fresh = true;
    } }, mi, 'Yönelim');
    // the uncalibrated angles of the current pose: flat → x (right side higher +), y (top higher +); edge → e (right end higher +), lean
    function pose(v) {
      const [x, y, z] = v, n = Math.hypot(x, y, z) || 1, sx = x / n, sy = y / n, sz = z / n, az = Math.abs(sz);
      if (pref.mode === 'flat') view = 'flat'; else if (pref.mode === 'edge') view = 'edge';
      else if (view === 'flat' && az < .55) view = 'edge'; else if (view === 'edge' && az > .75) view = 'flat';
      const phi = Math.atan2(sx, sy) * R2D, k = Math.round(phi / 90);
      // which edge is down, counted on the device (the screen may have turned with it): a long one or a short one
      const kd = (k + Math.round(((screen.orientation && screen.orientation.angle) || 0) / 90)) & 1;
      return { view, x: Math.atan2(-sx, az) * R2D, y: Math.atan2(sy, az) * R2D, e: -(phi - k * 90), k: ((k % 4) + 4) % 4, lean: Math.asin(Math.max(-1, Math.min(1, sz))) * R2D,
        long: kd ? 'Uzun kenar yatay' : 'Uzun kenar dikey' };
    }
    const hist = []; let capture = null;
    function render() {
      const p = pose(sm); if (capture) capture.add(p);
      let main, level, dirTxt;
      S_.classList.toggle('edge', p.view === 'edge');
      if (p.view === 'flat') {
        let x = p.x - cal.fx, y = p.y - cal.fy; if (ref && ref.view === 'flat') { x -= ref.x; y -= ref.y; }
        const tx = Math.tan(x / R2D), ty = Math.tan(y / R2D), tt = Math.hypot(tx, ty), T = Math.atan(tt) * R2D, rr = rOf(T);
        bubF.setAttribute('transform', `translate(${(tt ? tx / tt * rr : 0).toFixed(2)} ${(tt ? -ty / tt * rr : 0).toFixed(2)})`);
        main = T; level = T <= pref.tol;
        setText(kind, 'Yüzey'); side(sa, x, 'Sağ–sol', x > 0 ? 'Sağ yüksek' : 'Sol yüksek'); side(sb, y, 'Ön–arka', y > 0 ? 'Üst yüksek' : 'Alt yüksek');
        dirTxt = level ? 'Terazide' : 'Toplam eğim';
        svg.style.transform = '';
      } else {
        let e = p.e - cal.e; if (ref && ref.view === 'edge') e -= ref.e;
        bubE.setAttribute('transform', `translate(${xOf(e).toFixed(2)} 0)`); hz.setAttribute('transform', `rotate(${e.toFixed(2)})`);   // the true horizontal, seen from the tilted phone
        main = e; level = Math.abs(e) <= pref.tol;
        setText(kind, p.long); side(sa, e, 'Kenar', e > 0 ? 'Sağ uç yüksek' : 'Sol uç yüksek');
        if (Math.abs(p.lean) < .5) { setText(sb.el.firstChild, 'Dikeylik'); sb.set('Dik'); } else { setText(sb.el.firstChild, p.lean < 0 ? 'Arkaya yatık' : 'Öne yatık'); sb.set(fmtFixed(Math.abs(p.lean), 1) + '°'); }
        dirTxt = level ? 'Terazide' : p.long;
        svg.style.transform = p.k ? `rotate(${-p.k * 90}deg)` : '';   // the tube lies along whichever edge is down
      }
      setText(big, fmtA(main)); setText(cap, ref ? 'Referansa göre' : dirTxt);
      S_.classList.toggle('level', level); svg.classList.toggle('level', level);
      if (level && !wasLevel && pref.buzz) ctx.fb.tick(true); wasLevel = level;
      hist.push(main); if (hist.length > 24) hist.shift();
      const steady = hist.length > 12 && Math.max(...hist) - Math.min(...hist) < .15;
      sc.set(held ? 'Tutuldu' : steady ? 'Sabit' : 'Oynuyor');
    }
    let calm = true;
    ctx.loop(dt => {
      if (!raw) return false;
      if (!fresh && calm) return false;
      const a = 1 - Math.exp(-dt / .12);
      if (!sm) sm = raw.slice(); else for (let i = 0; i < 3; i++) sm[i] += (raw[i] - sm[i]) * a;
      calm = Math.hypot(raw[0] - sm[0], raw[1] - sm[1], raw[2] - sm[2]) < 2e-5; fresh = false;
      if (!held) render();
    });
    // ——— hold · reference · calibration ———
    const holdB = btn('Tut', () => { if (!sm) return toast('Sensör verisi bekleniyor'); held = !held; holdB.textContent = held ? 'Bırak' : 'Tut'; holdB.classList.toggle('on', held); if (held) sc.set('Tutuldu'); else render(); });
    const refB = btn('Referans al', () => {
      if (!sm) return toast('Sensör verisi bekleniyor');
      if (held) holdB.click();
      if (ref) { ref = null; refB.textContent = 'Referans al'; toast('Referans kaldırıldı'); }
      else if (sm) { const p = pose(sm); ref = { view: p.view, x: p.x - cal.fx, y: p.y - cal.fy, e: p.e - cal.e }; refB.textContent = 'Referansı kaldır'; toast('Bu konum sıfır: ölçüm artık buna göre'); }
      if (sm && !held) render();
    });
    const calTxt = h('p.lv-calt'), calGo = btn('Ölç', () => step(), 'primary'), calX = btn('Vazgeç', () => endCal(), 'ghost');
    const calBox = h('div.lv-cal', { hidden: true }, calTxt, row(calX, calGo));
    let calStep = 0, first = null;
    const calB = btn('Kalibre et', () => { if (!sm) { toast('Sensör verisi yok'); return; } if (held) holdB.click(); calStep = 1; first = null; calBox.hidden = false; calB.disabled = holdB.disabled = refB.disabled = true; showStep(); });
    function showStep() {
      const edge = pose(sm).view === 'edge';
      calTxt.textContent = calStep === 1
        ? `1/2 · Telefonu ${edge ? 'kenarı üzerinde' : 'düz bir yüzeyde'} hareketsiz bırak, sonra Ölç'e dokun.`
        : `2/2 · Telefonu aynı yerde 180° çevir (${first.view === 'edge' ? 'uçlarını yer değiştir, aynı kenar altta kalsın' : 'yüzeyde kendi etrafında yarım tur'}), sonra yine Ölç.`;
    }
    function measure(done) {
      const acc = { n: 0, x: 0, y: 0, e: 0, view: null };
      capture = { add: p => { if (!acc.view) acc.view = p.view; if (p.view !== acc.view) return; acc.n++; acc.x += p.x; acc.y += p.y; acc.e += p.e; } };
      calGo.disabled = true; calTxt.textContent = 'Ölçülüyor… kıpırdatma';
      const sample = capture;
      ctx.later(() => { if (sample !== capture) return; capture = null; calGo.disabled = false; if (acc.n < 5) { toast('Yeterli veri gelmedi, yeniden dene'); showStep(); return; } done({ view: acc.view, x: acc.x / acc.n, y: acc.y / acc.n, e: acc.e / acc.n }); }, 1200);
      fresh = true;
    }
    function step() {
      measure(m => {
        if (calStep === 1) { first = m; calStep = 2; ctx.fb.tick(true); showStep(); return; }
        if (m.view !== first.view) { toast('İki ölçüm aynı duruşta olmalı (ikisi de yüzeyde ya da ikisi de kenarda)'); showStep(); return; }
        // the phone's own error is the mean of the two readings; half their difference is the surface's slope
        if (m.view === 'flat') { cal = { ...cal, fx: (first.x + m.x) / 2, fy: (first.y + m.y) / 2 }; toast(`Kalibre edildi · telefon payı ${fmtFixed(z(cal.fx), 2)}° / ${fmtFixed(z(cal.fy), 2)}° · yüzeyin eğimi ${fmtFixed(Math.hypot(first.x - m.x, first.y - m.y) / 2, 2)}°`, 6000); }
        else { cal = { ...cal, e: (first.e + m.e) / 2 }; toast(`Kalibre edildi · telefon payı ${fmtFixed(z(cal.e), 2)}° · yüzeyin eğimi ${fmtFixed(Math.abs(first.e - m.e) / 2, 2)}°`, 6000); }
        S.set('cal', cal); ctx.fb.success(); endCal(); calInfo();
      });
    }
    function endCal() { calStep = 0; capture = null; calBox.hidden = true; calB.disabled = holdB.disabled = refB.disabled = false; calGo.disabled = false; }
    // ——— settings ———
    const calNote = note(''), calInfo = () => { const on = cal.fx || cal.fy || cal.e; calNote.textContent = on ? `Kalibrasyon: yüzey ${fmtFixed(z(cal.fx), 2)}° / ${fmtFixed(z(cal.fy), 2)}°, kenar ${fmtFixed(z(cal.e), 2)}°` : 'Kalibre edilmedi: sensörün fabrika ayarı kullanılıyor.'; clr.hidden = !on;
      mi.set({ cal: on ? `${calNote.textContent}. İki yönlü (180° çevirerek) ölçümle bulundu; bu cihazda saklanır.` : 'Kalibre edilmedi: sensörün fabrika ayarı kullanılıyor. “Kalibre et” ile kamera çıkıntısı ve sensör payını sil.',
        short: `İvmeölçer · eğim · ${on ? '±0,1°' : '±0,5°'}`, acc: on ? '≈ ±0,1° (kalibreli). Ekranda 0,1° adımla gösterilir; titreşim ve ölçüm sırasında dokunmak değeri oynatır.' : '≈ ±0,5° (kalibresiz: kamera çıkıntısı ve fabrika sensör payı). Kalibre edince ≈ ±0,1°.' }); };
    const clr = btn('Kalibrasyonu sil', () => { cal = { fx: 0, fy: 0, e: 0 }; S.set('cal', cal); calInfo(); toast('Kalibrasyon silindi'); }, 'ghost');
    const set = (k, v) => { pref[k] = v; S.set(k, v); hist.length = 0; if (sm && !held) render(); };
    const unit = segmented([['deg', 'Derece'], ['pct', '% eğim'], ['mm', 'mm/m']], pref.unit, v => set('unit', v));
    const mode = segmented([['auto', 'Otomatik'], ['flat', 'Yüzey'], ['edge', 'Kenar']], pref.mode, v => set('mode', v));
    const tol = segmented([['0.1', '0,1°'], ['0.25', '0,25°'], ['0.5', '0,5°'], ['1', '1°']], String(pref.tol), v => set('tol', +v));
    const buzz = toggle('Terazide titret', pref.buzz, v => set('buzz', v));
    calInfo();
    ctx.fit = true;
    const settings = btn('Ayarlar', () => {
      const panel = ctx.sheet({title:'Terazi ayarları',detent:'tall'});
      panel.body.append(label('Birim'), unit.el, label('Kip'), mode.el,
        label('Terazi sayılma payı'), tol.el, buzz.el, calNote, clr);
      for (const control of [unit,mode,tol]) control.set(control.value);
    });
    const panel = card(h('div.lv-top',kind,settings),h('div.lv-display',svg),grid(3,sa.el,sb.el,sc.el),calBox,mi.el,sens);
    panel.classList.add('grow','lv-panel');
    const actions = row(holdB,refB,calB);
    actions.classList.add('lv-actions');
    ctx.dock(actions);
    ctx.el.append(panel,
      card(note('Yüzey: telefonu sırtüstü koy; kabarcık yüksek tarafa kaçar, halkalar 1°, 2°, 5° ve 10°. Kenar: telefonu uzun ya da kısa kenarı üzerine dik koy (raf, çerçeve, kapı kasası); tüp alttaki kenarın eğimini, “Dikeylik” ekranın öne/arkaya yatmasını gösterir. Kamera çıkıntısı ve sensör payı için “Kalibre et”: aynı yerde iki ölçüm, arada 180° çevirerek. “Referans al” ölçümü bir yüzeye göre yapar (iki yüzey paralel mi?).')));
  } },

  '02.06': { mount(ctx) { // Pusula
    const ticks = [];
    for (let d = 0; d < 360; d += 5) { const big = d % 30 === 0, a = d * Math.PI / 180; ticks.push(`<line x1="${100 + Math.sin(a) * 92}" y1="${100 - Math.cos(a) * 92}" x2="${100 + Math.sin(a) * (big ? 80 : 86)}" y2="${100 - Math.cos(a) * (big ? 80 : 86)}" stroke="${d === 0 ? '#5b9dff' : 'rgba(220,230,250,' + (big ? .8 : .35) + ')'}" stroke-width="${big ? 2 : 1}"/>`); if (big && d % 90) ticks.push(`<text x="${100 + Math.sin(a) * 70}" y="${100 - Math.cos(a) * 70 + 3}" fill="#8e9ab6" font-size="8" text-anchor="middle" font-family="monospace">${d}</text>`); }
    const card4 = [['K', 0, '#5b9dff'], ['D', 90, '#dfe6f6'], ['G', 180, '#dfe6f6'], ['B', 270, '#dfe6f6']].map(([t, d, c]) => { const a = d * Math.PI / 180; return `<text x="${100 + Math.sin(a) * 66}" y="${100 - Math.cos(a) * 66 + 5}" fill="${c}" font-size="15" font-weight="700" text-anchor="middle" font-family="system-ui">${t}</text>`; }).join('');
    const rose = h('div.rose', { html: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="97" fill="rgba(10,14,26,.8)" stroke="rgba(255,255,255,.12)"/>${ticks.join('')}${card4}<path d="M100 30 L109.5 100 H90.5Z" fill="#4a95ff"/><path d="M100 30 V100 H90.5Z" fill="#2f6fe0"/><path d="M90.5 100 H109.5 L100 170Z" fill="#f4f7fc"/><path d="M100 100 H109.5 L100 170Z" fill="#c8d1e0"/><circle cx="100" cy="100" r="5.5" fill="#fff" stroke="#2f6fe0" stroke-width="2"/></svg><div class="lubber"></div>` });
    rose.classList.add('wait');   // no needle until the sensor has spoken
    const deg = readout('—', '°', 'mid'), dir = h('div.label.center', 'SENSÖR BEKLENİYOR');
    const mi = measInfo(ctx, { src: 'Manyetometre ve yönelim sensörü', unit: 'Derece (°), manyetik kuzeyden saat yönünde', short: 'Manyetometre · derece · ±5°',
      cal: 'Cihazın kendi kalibrasyonu. Sapıyorsa telefonla havada birkaç kez “8” çiz. Manyetik sapma (Türkiye’de ≈ 5–6° doğu) düzeltilmez: gösterilen manyetik kuzeydir.',
      acc: 'Tipik ±5°; metal eşya, mıknatıslı kılıf ve hoparlör yakınında çok daha kötü olabilir.' });
    const names = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
    // one reading source, bad and stray readings dropped, eased once per frame (lib/heading.js headingTracker):
    // the dial turns by the unwrapped angle, so crossing north never spins it the long way (a ghost needle)
    const hdg = headingTracker(); let lastTick = -1, lastTurn = null, lastHow = '';
    const take = kind => e => { if (!hdg.read(e, kind)) return;
      const how = hdg.how === 'ios' ? `iOS manyetik pusulası${hdg.accuracy >= 0 ? ` (cihazın bildirdiği doğruluk ±${Math.round(hdg.accuracy)}°)` : ''}` : 'Mutlak yönelim sensörü (manyetometre + ivmeölçer), eğime göre düzeltilmiş';
      if (how !== lastHow) { lastHow = how; mi.set({ src: how, short: `Manyetometre · derece · ±${hdg.how === 'ios' && hdg.accuracy >= 0 ? Math.round(hdg.accuracy) : 5}°` }); } };
    const sens = sensors(ctx, { deviceorientation: take('dev'), deviceorientationabsolute: take('abs') }, mi, 'Pusula');
    ctx.loop(dt => {
      const r = hdg.step(dt); if (!r) return false;
      if (lastTurn == null) rose.classList.remove('wait');
      if (lastTurn == null || Math.abs(r.turn - lastTurn) > .05) { lastTurn = r.turn; rose.firstChild.style.transform = `rotate(${(-r.turn).toFixed(2)}deg)`; }
      deg.set(Math.round(r.deg) % 360); setText(dir, names[Math.round(r.deg / 45) % 8].toUpperCase());
      const t = Math.round(r.deg / 15) % 24; if (t !== lastTick) { if (lastTick >= 0) ctx.fb.tick(t % 6 === 0); lastTick = t; }
    });
    ctx.el.append(card(rose, deg.el, dir, mi.el, sens), card(note('Gösterilen yön manyetik kuzeydir; coğrafi kuzeyle farkı (sapma) Türkiye’de yaklaşık 5–6° doğudur. Metal nesneler ve mıknatıslar ölçümü bozar. Kalibrasyon için telefonu havada “8” çiz.')));
  } },

  '02.10': { mount(ctx) { // İvmeölçer
    const ch = lineChart(ctx, { series: [{ name: 'x', color: '#ff7a90' }, { name: 'y', color: '#86efac' }, { name: 'z', color: '#8ab4ff' }], min: -15, max: 15, unit: '' });
    const clearPeak = btn('Tepeyi sıfırla', () => { peak = 0; pk.set('—'); }, 'ghost');
    clearPeak.hidden = true;
    const tot = readout('—', 'm/s²', 'mid'), pk = stat('Tepe'), gs = stat('g cinsinden'); let peak = 0, inc = false;
    const seg = segmented([['lin', 'Doğrusal (yerçekimsiz)'], ['grav', 'Yerçekimi dahil']], 'lin', v => { inc = v === 'grav'; peak = 0; missing=false; mi.reset(); tot.set('—'); pk.set('—'); gs.set('—'); });
    const mi = measInfo(ctx, { src: 'İvmeölçer (cihazın hareket olayı, devicemotion)', unit: 'm/s² ve g (1 g = 9,80665 m/s²)', short: 'İvmeölçer · m/s² · ±0,05',
      cal: 'Fabrika kalibrasyonu; kullanıcı ayarı yok. Doğrusal ivmede yerçekimini cihazın kendisi ayırır.',
      acc: 'Gürültü ≈ ±0,05 m/s²; ölçüm sıklığı cihaza göre değişir (çoğunlukla 60 ölçüm/sn), bu yüzden çok kısa darbelerin tepesi kaçabilir.' });
    let missing = false;
    const sens = sensors(ctx, { devicemotion: e => {
      const a = inc ? e.accelerationIncludingGravity : e.acceleration;
      if (!a || ![a.x,a.y,a.z].every(Number.isFinite)) {
        if (!missing) {
          missing=true; tot.set('—'); pk.set('—'); gs.set('—');
          mi.set({short:inc?'İvme verisi yok':'Doğrusal veri yok · Yerçekimi dahil seç'}); mi.warn(true);
        }
        return false;
      }
      if (missing) { missing=false; mi.set({short:'İvmeölçer · m/s²'}); }
      mi.sample(Math.hypot(a.x,a.y,a.z),'m/s²',inc?'Yerçekimi dahil':'Doğrusal ivme');
      ch.push([a.x, a.y, a.z]); const m = Math.hypot(a.x, a.y, a.z); peak = Math.max(peak, m); if (clearPeak.hidden) clearPeak.hidden = false;
      tot.set(fmtFixed(m, 2)); pk.set(fmtFixed(peak, 2) + ' m/s²'); gs.set(fmtFixed(m / 9.80665, 3) + ' g');
    } }, mi, 'İvmeölçer');
    ctx.el.append(card(seg.el, tot.el, h('div.spacer'), ch.el, h('div.spacer'), grid(2, pk.el, gs.el), h('div.spacer'), clearPeak, mi.el, sens));
  } },

  '02.11': { mount(ctx) { // Jiroskop: an attitude indicator (pitch β, roll γ), heading α, the rotation rate; “Sıfırla” takes the present pose as level
    const S = ctx.store, att = attitude(), ch = lineChart(ctx, { series: [{ name: 'α', color: '#ff7a90' }, { name: 'β', color: '#86efac' }, { name: 'γ', color: '#8ab4ff' }], min: -400, max: 400 });
    let tgt = null, cur = null, zero = S.get('zero', [0, 0]), rate = 0;
    const yaw = stat('Yön'), pit = stat('Yunuslama'), rol = stat('Yatış'), spd = h('span.gy-rate mono', '0 °/s');
    const dial = h('div.gy-dial', att.el), state = h('div.gy-state', 'Sensör bekleniyor');
    const mi = measInfo(ctx, { src: 'Yönelim sensörü (açılar) ve jiroskop (dönüş hızı)', unit: 'Derece (°) ve derece/saniye (°/s)', short: 'Jiroskop · ° ve °/s · ±1°',
      acc: 'Açılar ≈ ±1° (yerçekimine göre, uzun sürede kaymaz); dönüş hızı gürültüsü ≈ ±0,1 °/s. Yön (α) manyetometre yoksa başlangıca göredir ve zamanla kayabilir.' });
    const calInfo = () => mi.set({ cal: zero[0] || zero[1] ? `Göreli: o anki duruş düz kabul edildi (yunuslama ${fmt(zero[0], 1)}°, yatış ${fmt(zero[1], 1)}° çıkarılıyor). Mutlak ile gerçek açılara dön.` : 'Mutlak: telefon masada düz yatarken 0°. Sıfırla ile bir yüzeye göre ölçebilirsin.' });
    calInfo();
    const zb = btn(zero[0] || zero[1] ? 'Mutlak' : 'Sıfırla', () => { if (zero[0] || zero[1]) zero = [0, 0]; else if (tgt) zero = [tgt[1], tgt[2]]; S.set('zero', zero); zb.textContent = zero[0] || zero[1] ? 'Mutlak' : 'Sıfırla'; calInfo(); ctx.fb.tick(true); }, 'ghost');
    const sens = sensors(ctx, {
      devicemotion: e => { const r = e.rotationRate; if (r && [r.alpha,r.beta,r.gamma].every(Number.isFinite)) { ch.push([r.alpha, r.beta, r.gamma]); rate = Math.hypot(r.alpha, r.beta, r.gamma); mi.sample(rate,'°/s','Dönüş hızı'); } },
      deviceorientation: e => { if (e.beta == null) return; tgt = [e.alpha || 0, e.beta, e.gamma || 0]; },
    }, mi, 'Yönelim ve jiroskop');
    const wrapD = (a, b) => ((a - b + 540) % 360) - 180;
    ctx.loop(dt => {
      if (!tgt) return false;
      if (!cur) { cur = [...tgt]; dial.classList.remove('wait'); }
      const f = Math.min(1, dt * 14); cur = cur.map((v, i) => v + (i === 0 ? wrapD(tgt[0], v) : tgt[i] - v) * f);
      const p = cur[1] - zero[0], r = cur[2] - zero[1];
      att.set(p, r);
      yaw.set(`${Math.round((cur[0] + 360) % 360)}°`); pit.set(`${p >= 0 ? '+' : '−'}${fmt(Math.abs(p), 1)}°`); rol.set(`${r >= 0 ? '+' : '−'}${fmt(Math.abs(r), 1)}°`);
      spd.textContent = `${Math.round(rate)} °/s`;
      const lvl = Math.abs(p) < 1 && Math.abs(r) < 1; state.textContent = lvl ? 'Düz' : `${Math.abs(p) >= Math.abs(r) ? (p > 0 ? 'Burun yukarı' : 'Burun aşağı') : (r > 0 ? 'Sağa yatık' : 'Sola yatık')}`; state.classList.toggle('good', lvl);
    });
    dial.classList.add('wait');
    ctx.fit = true;
    const main = card(dial, state, grid(3, yaw.el, pit.el, rol.el), mi.el, sens); main.classList.add('grow', 'fcg');
    ctx.el.append(main, card(h('div.gy-head', label('DÖNÜŞ HIZI (°/s)'), spd, zb), ch.el), card(note('Yapay ufuk, telefonun yönelim sensöründen gelen β (öne-arkaya eğim) ve γ (sağa-sola yatış) açılarını gösterir; telefon masada düz yatarken ufuk ortadadır. Sıfırla, o anki duruşu düz kabul eder (bir yüzeyin eğimini ölçmek için); Mutlak, gerçek açılara döner. Dönüş hızı jiroskoptan gelir (°/s). α, yön sensörü varsa pusula yönüdür, yoksa başlangıca göredir.')));
  } },
};
