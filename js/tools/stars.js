// 11 Sky — the star tools: live star map, constellation atlas, Milky Way explorer.
// Stars, constellation figures and the Milky Way outline come from the bundled catalogue (d3-celestial,
// BSD), precessed to the date; Sun, Moon and planets from lib/astro.js. Nothing here is decorative data.
import { h, card, row, btn, segmented, note, css, fmt, canvasBox, getPosition, errorText, requestMotion } from '../ui.js';
import { sun, moon, moonIllumination, fmtTime, compass } from '../lib/astro.js';
import { loadSky, skyData, frame, drawSky, altAz, cameraBasis, basisAltAz } from '../lib/skymap.js';
import { magField } from '../lib/wmm.js';

css('stars', `
.sky-card{display:flex;flex-direction:column;gap:10px;padding:12px}
.sky-card .cv-wrap{flex:1 1 auto;min-height:180px;aspect-ratio:auto!important;touch-action:none;cursor:grab}
.sky-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.sky-bar .seg{flex:1 1 180px}
.sky-info{min-height:20px;font-size:14px;color:var(--muted);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.sky-info b{color:var(--ink);font-weight:650}
.sky-loc{all:unset;cursor:pointer;font-size:13px;color:var(--muted);padding:4px 10px;border-radius:12px;background:var(--fill2);white-space:nowrap}
.sky-time{display:flex;align-items:center;gap:6px}.sky-time .btn{min-height:38px;padding:0 12px;font-size:14px}
.sky-time span{font:600 14px var(--mono);min-width:7.5em;text-align:center}
.con-pick{display:flex;gap:8px;align-items:center}.con-pick select{flex:1;min-width:0}
.con-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.con-facts div{background:var(--fill2);border-radius:12px;padding:8px 10px}.con-facts small{display:block;font-size:12px;color:var(--dim)}.con-facts b{font-size:15px}
.mw-tl{position:relative;height:56px;border-radius:12px;overflow:hidden;background:#0a0d1c}
.mw-tl canvas{width:100%;height:100%;display:block}
.mw-months{display:grid;grid-template-columns:repeat(12,1fr);gap:3px;align-items:end;height:54px}
.mw-months i{display:block;background:#7D7AFF;border-radius:3px 3px 0 0;min-height:2px}.mw-months i.zero{background:var(--line2)}
.mw-mlbl{display:grid;grid-template-columns:repeat(12,1fr);font:600 10px var(--mono);color:var(--dim);text-align:center;margin-top:4px}
@media (orientation:landscape) and (max-height:560px){.sky-card{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:start}.sky-card .cv-wrap{grid-row:1/9;height:100%;min-height:0}}
`);

const ISTANBUL = { lat: 41.0082, lon: 28.9784 };
const GC = [266.4168, -29.0078];      // Sgr A*, J2000

// A compact place chip: the saved place, or İstanbul until you share yours.
export function placeChip(ctx, onChange) {
  let loc = ctx.store.get('loc', null) || ctx.globalLoc() || null;
  const b = h('button.sky-loc', { type: 'button' });
  const label = () => { b.textContent = loc ? `📍 ${fmt(loc.lat, 2)}°, ${fmt(loc.lon, 2)}°` : '📍 İstanbul (varsayılan) · konumu al'; };
  b.onclick = async () => {
    b.textContent = 'Konum alınıyor…';
    try { const p = await getPosition(); loc = { lat: p.coords.latitude, lon: p.coords.longitude }; ctx.store.set('loc', loc); ctx.setGlobalLoc(loc); label(); ctx.fb.success(); onChange(loc); }
    catch (e) { label(); ctx.fb.error(); b.title = errorText(e); b.textContent = 'Konum alınamadı · tekrar dene'; }
  };
  label();
  return { el: b, get: () => loc || ISTANBUL };
}

// Pointer + pinch handling on the canvas.
function gestures(el, { drag, zoom, tap }) {
  const pts = new Map(); let last = null, pinch0 = 0, moved = 0;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && zoom) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) zoom(d / pinch0); pinch0 = d; moved += 10; return; }
    const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); drag && drag(dx, dy);
  });
  const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch0 = 0; if (pts.size === 0 && moved < 8 && tap) { const r = el.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } if (pts.size) last = [...pts.values()][0]; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (!zoom) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
}
const nearest = (hits, x, y, max = 26) => { let best = null, bd = max; for (const o of hits) { const d = Math.hypot(o.x - x, o.y - y) - (o.kind === 'body' ? 6 : o.kind === 'con' ? -4 : 0); if (d < bd) { bd = d; best = o; } } return best; };
const describe = (o, fr) => {
  if (!o) return '';
  if (o.kind === 'body') return `${o.name} · yükseklik ${fmt(o.alt, 1)}° · ${compass(o.az)} (${fmt(o.az, 0)}°)`;
  if (o.kind === 'con') return `${o.name} takımyıldızı`;
  const a = altAz(fr.j2000(o.ra, o.dec));
  return `${o.name || 'Yıldız'} · kadir ${fmt(o.mag, 1)} · yükseklik ${fmt(a.alt, 1)}° · ${compass(a.az)}`;
};
const loading = () => h('p.note.center', 'Yıldız kataloğu yükleniyor…');

export default {
  '11.02': { mount(ctx) { // Canlı yıldız haritası
    ctx.fit = true;
    const S = ctx.store, cv = canvasBox(ctx, 1, 'sky-cv', 2);
    let mode = S.get('mode', 'dome'), rot = 0, look = S.get('look', { az: 180, alt: 30, fov: 80 }), offset = 0, basis = null, sensorOn = false, hits = [], fr = null, raf = 0, picked = null;
    const info = h('div.sky-info'), tlabel = h('span');
    const place = placeChip(ctx, () => draw());
    const seg = segmented([['dome', 'Tüm gökyüzü'], ['look', 'Bir yöne bak']], mode, v => { mode = v; S.set('mode', v); phoneBtn.hidden = v !== 'look'; if (v !== 'look') stopSensor(); draw(); });
    const phoneBtn = btn('Telefonla bak', () => sensorOn ? stopSensor() : startSensor(), 'ghost'); phoneBtn.hidden = mode !== 'look';
    const tb = (t, d) => btn(t, () => { offset = d === 0 ? 0 : offset + d; draw(); ctx.fb.tick(); }, 'ghost');
    const timeRow = h('div.sky-time', tb('−1 sa', -3600000), tlabel, tb('+1 sa', 3600000), tb('Şimdi', 0));
    let decl = 0;
    const draw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    function render() {
      if (!skyData() || !cv.w) return;
      const loc = place.get(), date = new Date(Date.now() + offset);
      fr = frame(date, loc.lat, loc.lon);
      const view = mode === 'dome' ? { mode, rot } : basis ? { mode, fov: look.fov, basis } : { mode, ...look };
      hits = drawSky(cv.g, cv.w, cv.h, fr, view, {});
      tlabel.textContent = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (offset ? (offset > 0 ? ' +' : ' ') + Math.round(offset / 3600000) + ' sa' : '');
      if (picked) info.replaceChildren(h('b', describe(picked, fr)));
      else if (mode === 'look') { const a = basis ? basisAltAz(basis) : look; info.replaceChildren(h('span', `Bakış: ${compass(a.az)} ${fmt(a.az, 0)}° · yükseklik ${fmt(a.alt, 0)}°`), h('span', sensorOn ? 'telefon yönü' : 'sürükle · yakınlaştır')); }
      else info.replaceChildren(h('span', 'Merkez başucu, kenar ufuk. Başının üstüne tutar gibi: doğu solda.'), h('span', 'Dokun: ad'));
    }
    gestures(cv.wrap, {
      drag: (dx, dy) => { picked = null; if (mode === 'dome') rot += dx * .35; else if (!sensorOn) { look.az = (look.az - dx * look.fov / cv.w + 360) % 360; look.alt = Math.max(-10, Math.min(89, look.alt + dy * look.fov / cv.h)); S.set('look', look); } draw(); },
      zoom: k => { if (mode !== 'look') return; look.fov = Math.max(25, Math.min(120, look.fov / k)); S.set('look', look); draw(); },
      tap: (x, y) => { picked = nearest(hits, x, y); if (picked) ctx.fb.tick(); draw(); },
    });
    // phone pointing: absolute orientation where available (Android), compass heading on iOS
    let off = [];
    function onOri(e) {
      let alpha = e.alpha;
      if (e.webkitCompassHeading != null) alpha = (360 - e.webkitCompassHeading) % 360;
      else if (!e.absolute && e.type !== 'deviceorientationabsolute') return;
      if (alpha == null || e.beta == null) return;
      basis = cameraBasis(alpha, e.beta, e.gamma || 0, (screen.orientation && screen.orientation.angle) || window.orientation || 0, e.webkitCompassHeading != null ? -decl : decl);
      draw();
    }
    async function startSensor() {
      try {
        await requestMotion();
        const loc = place.get(); decl = magField(loc.lat, loc.lon, 0).decl;
        const ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
        window.addEventListener(ev, onOri); off = [() => window.removeEventListener(ev, onOri)];
        sensorOn = true; phoneBtn.textContent = 'Sürükleyerek bak'; ctx.fb.select();
        ctx.later(() => { if (sensorOn && !basis) { info.replaceChildren(h('span', 'Yön sensörü veri göndermiyor. Bu cihazda pusula olmayabilir; sürükleyerek bakmaya devam edebilirsin.')); } }, 1800);
      } catch (e) { info.replaceChildren(h('span', errorText(e))); }
    }
    function stopSensor() { off.forEach(f => f()); off = []; sensorOn = false; basis = null; phoneBtn.textContent = 'Telefonla bak'; draw(); }
    ctx.cleanup(stopSensor);
    cv.onResize = draw;
    ctx.every(() => { if (!document.hidden) draw(); }, 20000);
    const main = card(cv.wrap, h('div.sky-bar', seg.el, phoneBtn), h('div.sky-bar', timeRow, place.el), info); main.classList.add('sky-card', 'grow');
    const wait = loading(); main.append(wait);
    ctx.el.append(main);
    loadSky().then(() => { wait.remove(); draw(); }).catch(e => { wait.textContent = 'Katalog yüklenemedi: ' + e.message; });
    ctx.share = () => fr && ({ value: `${place.get().lat.toFixed(2)}°, ${place.get().lon.toFixed(2)}°`, sub: fr.date.toLocaleString('tr-TR'), rows: [], image: cv.c });
  } },

  '11.03': { mount(ctx) { // Takımyıldız atlası
    ctx.fit = true;
    const S = ctx.store, cv = canvasBox(ctx, 1, 'sky-cv', 2), sel = h('select.input'), facts = h('div.con-facts'), info = h('div.sky-info');
    let cons = [], cur = S.get('con', 'Ori'), hits = [], fr = null, raf = 0, zoomMul = 1;
    const place = placeChip(ctx, () => { describeCon(); draw(); });
    const draw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    const pick = id => { cur = id; S.set('con', id); sel.value = id; zoomMul = 1; describeCon(); draw(); };
    const step = d => { const i = cons.findIndex(c => c.id === cur); pick(cons[(i + d + cons.length) % cons.length].id); ctx.fb.tick(); };
    sel.onchange = () => pick(sel.value);
    const extent = c => { let m = 4; const [ra0, de0] = c.c; for (const seg of c.l) for (const [ra, de] of seg) { const d = Math.acos(Math.max(-1, Math.min(1, Math.sin(de0 * Math.PI / 180) * Math.sin(de * Math.PI / 180) + Math.cos(de0 * Math.PI / 180) * Math.cos(de * Math.PI / 180) * Math.cos((ra - ra0) * Math.PI / 180)))) * 180 / Math.PI; if (d > m) m = d; } return m; };
    function render() {
      if (!skyData() || !cv.w) return;
      const c = cons.find(x => x.id === cur); if (!c) return;
      // a chart centred on the constellation: put it at the zenith of a stand-in place and time
      const now = new Date(), probe = frame(now, 0, 0), lst0 = (Math.atan2(-probe.E[0], probe.E[1]) * 180 / Math.PI + 360) % 360;
      fr = frame(now, Math.max(-89.9, Math.min(89.9, c.c[1])), ((c.c[0] - lst0 + 540) % 360) - 180);
      const ext = extent(c), zoom = .82 / Math.tan(Math.min(80, ext * 1.15) * Math.PI / 360) * zoomMul;
      hits = drawSky(cv.g, cv.w, cv.h, fr, { mode: 'dome', chart: true, zoom }, { highlight: c.id, night: true, maxMag: 5.5 });
    }
    function describeCon() {
      const c = cons.find(x => x.id === cur); if (!c) return;
      const loc = place.get(), D = skyData();
      // brightest star on the figure
      let best = null; const S4 = D.STARS;
      for (const seg of c.l) for (const [ra, de] of seg) for (let i = 0; i < S4.length / 4; i++) { if (Math.abs(S4[i * 4 + 1] - de) < .06 && Math.abs(S4[i * 4] - ra) < .06) { if (!best || S4[i * 4 + 2] < best.mag) best = { mag: S4[i * 4 + 2], name: D.STAR_NAMES[i] || '' }; break; } }
      const maxAlt = 90 - Math.abs(loc.lat - c.c[1]), never = maxAlt < 0, circ = loc.lat >= 0 ? c.c[1] > 90 - loc.lat : c.c[1] < -90 - loc.lat;
      const nowAlt = altAz(frame(new Date(), loc.lat, loc.lon).j2000(c.c[0], c.c[1])).alt;
      // best month: highest at 22:00 on the 15th
      const yr = new Date().getFullYear(); let bm = 0, ba = -99;
      for (let m = 0; m < 12; m++) { const a = altAz(frame(new Date(yr, m, 15, 22), loc.lat, loc.lon).j2000(c.c[0], c.c[1])).alt; if (a > ba) { ba = a; bm = m; } }
      const month = new Date(yr, bm, 1).toLocaleDateString('tr-TR', { month: 'long' });
      const f = (k, v) => h('div', h('small', k), h('b', v));
      facts.replaceChildren(f('Latince', `${c.la} (${c.id})`), f('Parlak yıldızı', best ? `${best.name || '—'} ${fmt(best.mag, 1)}` : '—'),
        f('Buradan', never ? 'Hiç doğmaz' : circ ? 'Hiç batmaz' : `en çok ${fmt(maxAlt, 0)}°`), f('En iyi ay', never ? '—' : `${month} · 22:00`), f('Şu an', nowAlt > 0 ? `ufkun ${fmt(nowAlt, 0)}° üstünde` : 'ufkun altında'));
      info.replaceChildren(h('span', 'Dokun: yıldız adı · iki parmak: yakınlaştır'), place.el);
    }
    gestures(cv.wrap, {
      zoom: k => { zoomMul = Math.max(.4, Math.min(4, zoomMul * k)); draw(); },
      tap: (x, y) => { const o = nearest(hits, x, y); if (!o) return; if (o.kind === 'con' && o.id !== cur) { pick(o.id); return; } info.replaceChildren(h('b', o.kind === 'star' ? `${o.name || 'Yıldız'} · kadir ${fmt(o.mag, 1)}` : o.name), place.el); ctx.fb.tick(); },
    });
    cv.onResize = draw;
    const main = card(cv.wrap, h('div.con-pick', btn('‹', () => step(-1), 'ghost'), sel, btn('›', () => step(1), 'ghost')), facts, info); main.classList.add('sky-card', 'grow');
    const wait = loading(); main.append(wait); ctx.el.append(main);
    loadSky().then(D => { wait.remove(); cons = [...D.CONSTELLATIONS].sort((a, b) => a.tr.localeCompare(b.tr, 'tr'));
      sel.replaceChildren(...cons.map(c => h('option', { value: c.id }, `${c.tr} · ${c.la}`))); if (!cons.some(c => c.id === cur)) cur = 'Ori'; pick(cur); })
      .catch(e => { wait.textContent = 'Katalog yüklenemedi: ' + e.message; });
    ctx.share = () => { const c = cons.find(x => x.id === cur); return c && { value: c.tr, sub: `${c.la} · ${c.id}`, rows: [...facts.children].map(d => [d.firstChild.textContent, d.lastChild.textContent]), image: cv.c }; };
  } },

  '11.11': { mount(ctx) { // Samanyolu keşfi
    ctx.fit = true;
    const cv = canvasBox(ctx, 1, 'sky-cv', 2), tl = h('canvas'), tlWrap = h('div.mw-tl', tl), head = h('div.sky-info'), months = h('div.mw-months'), mlbl = h('div.mw-mlbl', 'O Ş M N M H T A E E K A'.split(' ').map(m => h('span', m)));
    let night = null, at = null, raf = 0, rot = 0;
    const place = placeChip(ctx, () => { compute(); draw(); monthsCalc(); });
    const draw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    // tonight: sunset → sunrise, sampled every 10 minutes
    function compute() {
      const loc = place.get(), now = new Date(), start = new Date(now); start.setHours(now.getHours() < 12 ? -12 : 12, 0, 0, 0);
      const samples = [];
      for (let i = 0; i <= 24 * 6; i++) {
        const d = new Date(start.getTime() + i * 600000), fr = frame(d, loc.lat, loc.lon);
        const s = sun(d), m = moon(d), sa = altAz(fr.ofDate(s.ra, s.dec)).alt, ma = altAz(fr.ofDate(m.ra, m.dec)).alt, ga = altAz(fr.j2000(GC[0], GC[1]));
        samples.push({ d, sa, ma, ga: ga.alt, gaz: ga.az });
      }
      const illum = moonIllumination(new Date(start.getTime() + 12 * 3600000)).fraction;
      const good = x => x.sa < -18 && x.ga > 10 && (x.ma < 0 || illum < .25);
      let best = null, run = null;
      for (const x of samples) { if (good(x)) { run = run || { from: x.d, to: x.d, max: x }; run.to = x.d; if (x.ga > run.max.ga) run.max = x; } else if (run) { if (!best || run.to - run.from > best.to - best.from) best = run; run = null; } }
      if (run && (!best || run.to - run.from > best.to - best.from)) best = run;
      const gcMax = samples.reduce((a, x) => x.sa < -12 && x.ga > a.ga ? x : a, { ga: -99 });
      night = { samples, best, illum, gcMax, start };
      at = best ? best.max.d : (gcMax.ga > -99 ? gcMax.d : new Date());
      timeline();
    }
    function timeline() {
      const dpr = Math.min(2, devicePixelRatio || 1), W = tlWrap.clientWidth, H = tlWrap.clientHeight; if (!W) return;
      tl.width = W * dpr; tl.height = H * dpr; const g = tl.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const S = night.samples, n = S.length - 1, x = i => i / n * W;
      for (let i = 0; i < n; i++) { const sa = S[i].sa; g.fillStyle = sa > 0 ? '#3b6cb8' : sa > -6 ? '#2a3a78' : sa > -12 ? '#18214a' : sa > -18 ? '#0f1532' : '#050713'; g.fillRect(x(i), 0, x(i + 1) - x(i) + .5, H); }
      if (night.best) { const i0 = S.findIndex(s => s.d >= night.best.from), i1 = S.findIndex(s => s.d >= night.best.to); g.fillStyle = 'rgba(125,122,255,.28)'; g.fillRect(x(i0), 0, x(i1) - x(i0), H); }
      g.strokeStyle = '#c9c7ff'; g.lineWidth = 2; g.beginPath(); S.forEach((s, i) => { const y = H - 6 - Math.max(0, s.ga) / 60 * (H - 12); i ? g.lineTo(x(i), y) : g.moveTo(x(i), y); }); g.stroke();
      g.strokeStyle = 'rgba(239,232,207,.55)'; g.setLineDash([3, 3]); g.lineWidth = 1.2; g.beginPath(); S.forEach((s, i) => { const y = H - 6 - Math.max(0, s.ma) / 60 * (H - 12); i ? g.lineTo(x(i), y) : g.moveTo(x(i), y); }); g.stroke(); g.setLineDash([]);
      const ai = S.findIndex(s => s.d >= at); if (ai >= 0) { g.fillStyle = '#fff'; g.fillRect(x(ai) - 1, 0, 2, H); }
      g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '600 10px system-ui'; g.textBaseline = 'top';
      for (let i = 0; i <= n - 9; i += 18) g.fillText(S[i].d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), Math.min(W - 30, x(i) + 3), 3);
    }
    let pointer = false;
    tlWrap.addEventListener('pointerdown', e => { pointer = true; tlWrap.setPointerCapture(e.pointerId); seek(e); });
    tlWrap.addEventListener('pointermove', e => { if (pointer) seek(e); });
    tlWrap.addEventListener('pointerup', () => { pointer = false; }); tlWrap.style.touchAction = 'none';
    function seek(e) { const r = tlWrap.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), S = night.samples; at = S[Math.round(k * (S.length - 1))].d; timeline(); draw(); }
    function render() {
      if (!skyData() || !cv.w || !night) return;
      const loc = place.get(), fr = frame(at, loc.lat, loc.lon);
      drawSky(cv.g, cv.w, cv.h, fr, { mode: 'dome', rot }, { mwBoost: true, names: true, lines: true });
      // the galactic centre
      const g = cv.g, v = fr.j2000(GC[0], GC[1]), R0 = Math.min(cv.w, cv.h) / 2 - 22;
      if (v[2] > -.2) { const hh = Math.hypot(v[0], v[1]) || 1e-9, r = R0 * Math.sqrt((1 - v[2]) / (1 + v[2])), s = v[0] / hh, c = v[1] / hh, cr = Math.cos(rot * Math.PI / 180), sr = Math.sin(rot * Math.PI / 180);
        const X = cv.w / 2 - r * (s * cr - c * sr), Y = cv.h / 2 - r * (c * cr + s * sr);
        g.strokeStyle = '#c9c7ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, 11, 0, 7); g.stroke(); g.fillStyle = '#e6e4ff'; g.font = '700 11px system-ui'; g.textAlign = 'center'; g.fillText('Galaksi merkezi', X, Y - 18); }
      const a = altAz(v), B = night.best, il = Math.round(night.illum * 100);
      head.replaceChildren(
        h('span', h('b', at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })), ` · merkez ${a.alt > 0 ? `${fmt(a.alt, 0)}° ${compass(a.az)}` : 'ufkun altında'} · Ay %${il}`),
        h('span', B ? `En iyi: ${fmtTime(B.from)}–${fmtTime(B.to)}` : night.gcMax.ga > 0 ? 'Bu gece tam karanlıkta görünmüyor' : 'Bu gece merkez ufkun altında'));
    }
    // the year: dark hours with the core up, per month (sampled on the 1st and 15th)
    function monthsCalc() {
      const loc = place.get(), yr = new Date().getFullYear(), out = new Array(12).fill(0); let m = 0;
      const one = () => {
        if (m >= 12) { const mx = Math.max(1, ...out); months.replaceChildren(...out.map((v, i) => h(v ? 'i' : 'i.zero', { style: { height: Math.max(2, v / mx * 100) + '%' }, title: `${new Date(yr, i, 1).toLocaleDateString('tr-TR', { month: 'long' })}: gece başına ~${fmt(v / 2, 1)} saat` }))); return; }
        for (const day of [1, 15]) { const base = new Date(yr, m, day, 18); const ill = moonIllumination(new Date(yr, m, day, 24)).fraction;
          for (let k = 0; k < 36; k++) { const d = new Date(base.getTime() + k * 1200000), fr = frame(d, loc.lat, loc.lon), s = sun(d), sa = altAz(fr.ofDate(s.ra, s.dec)).alt; if (sa > -18) continue; if (altAz(fr.j2000(GC[0], GC[1])).alt <= 10) continue; const mo = moon(d); if (ill > .25 && altAz(fr.ofDate(mo.ra, mo.dec)).alt > 0) continue; out[m] += 1 / 3; } }
        m++; (window.requestIdleCallback || setTimeout)(one);
      };
      one();
    }
    gestures(cv.wrap, { drag: dx => { rot += dx * .35; draw(); } });
    cv.onResize = () => { draw(); night && timeline(); };
    const main = card(cv.wrap, head, tlWrap, h('div', months, mlbl), h('div.sky-bar', place.el)); main.classList.add('sky-card', 'grow');
    const foot = card(note('Çizgi: galaksi merkezinin yüksekliği, kesikli çizgi: Ay. Mor alan, Güneş −18°’nin altındayken merkezin 10°’den yüksek olduğu ve Ay’ın engellemediği en uzun aralık. Çubuklar: bu yıl her ay gece başına bu koşulların sağlandığı saat. Yıldızlar ve Samanyolu sınırları: d3-celestial kataloğu.'));
    foot.classList.add('fit-hide');
    const wait = loading(); main.append(wait);
    ctx.el.append(main, foot);
    loadSky().then(() => { wait.remove(); compute(); draw(); monthsCalc(); }).catch(e => { wait.textContent = 'Katalog yüklenemedi: ' + e.message; });
    ctx.share = () => night && ({ value: night.best ? `${fmtTime(night.best.from)}–${fmtTime(night.best.to)}` : '—', sub: 'Samanyolu için en iyi aralık', rows: [['Ay', `%${Math.round(night.illum * 100)}`]], image: cv.c });
  } },
};
