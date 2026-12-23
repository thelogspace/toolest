// 09 Terra — geography & sun/moon on Earth. All astronomy from lib/astro.js (validated against PyEphem).
import { ask } from '../ui.js';
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, fmtFixed, toast, copy, download, locationCard, canvasBox, getPosition, errorText, num, list, li, toggle, gauge, hms, startTab, measInfo } from '../ui.js';
import { store } from '../store.js';
import { sunTimes, sunHorizontal, moonTimes, moonPhases, PHASE_NAMES, PHASE_ICONS, haversine, bearing, vincenty, KAABA, fmtTime, fmtDate, fmtDur, compass, localMidnight } from '../lib/astro.js';
import { toUTM, fromUTM, fmtLat, fmtLon, ddm, parseAngle } from '../lib/geo.js';
import { refraction, drawMoon, moonInfo } from '../lib/sky.js';
import { sensors, geoWatch } from './metric.js';
import { headingTracker } from '../lib/heading.js';
import { encodeQR, qrToCanvas } from '../lib/qr.js';

css('terra', `
.coord{font:600 clamp(20px,6vw,30px)/1.3 var(--mono);text-align:center;letter-spacing:.01em}
.qibla{position:relative;width:min(80vw,320px);aspect-ratio:1;margin:8px auto}.qibla svg{width:100%;height:100%}
.qibla .kaaba{position:absolute;left:50%;top:-4px;transform:translateX(-50%);font-size:26px}
.qibla.on svg circle.ring{stroke:#86efac;stroke-width:3}
.timeline{position:relative;height:34px;border-radius:10px;overflow:hidden;margin:10px 0}.timeline i{position:absolute;top:0;bottom:0}
.timeline b{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;box-shadow:0 0 8px #fff}
.mt-main{display:flex;flex-direction:column;gap:10px;min-height:0}.mt-main [hidden]{display:none!important}
.mt-g{position:relative;flex:1 1 auto;min-height:120px}.mt-g .gauge{position:absolute;inset:0;width:100%;height:100%}
.mt-cv{flex:1 1 auto;min-height:150px;aspect-ratio:auto!important;border-radius:14px}
.mt-info{margin:0;text-align:center;color:var(--muted);font-size:14px}
.mt-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.mt-st .stat{padding:8px 10px}.mt-st .stat-l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mt-st .stat-v{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt-tools{display:flex;justify-content:space-between;margin-top:8px}.mt-tools button{all:unset;cursor:pointer;color:var(--accent-text,var(--accent));font-weight:600;font-size:14.5px;padding:4px 2px}`);

const posStr = (lat, lon) => `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
const osm = (lat, lon, z = 16) => `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=${z}/${lat.toFixed(5)}/${lon.toFixed(5)}`;
const dist = m => m < 1000 ? `${fmt(m, 1)} m` : `${fmt(m / 1000, m < 1e5 ? 3 : 1)} km`;
const dateInput = (ctx, onChange) => { if (ctx.sky) { ctx.sky.used.day = true; ctx.sky.listen(ctx, k => k === 'day' && onChange(ctx.sky.day())); return { el: h('div', { hidden: true }), day: () => ctx.sky.day() }; } const d = h('input.input', { type: 'date', value: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) }); d.addEventListener('change', () => onChange(day())); const day = () => { const [y, m, dd] = d.value.split('-').map(Number); return y ? new Date(y, m - 1, dd, 12) : new Date(); }; return { el: h('label.field', h('span.field-l', 'Tarih'), h('span.field-box', d)), day }; };

// Day-arc of the sun (altitude through the day) with twilight bands
function sunArc(ctx, cv, loc, day) {
  const g = cv.g, W = cv.w, H = cv.h, m0 = localMidnight(day).getTime(); g.clearRect(0, 0, W, H);
  const N = 145, alts = []; for (let i = 0; i < N; i++) alts.push(sunHorizontal(new Date(m0 + i * 600000), loc.lat, loc.lon).alt);
  const mx = Math.max(10, ...alts) + 5, mn = Math.min(-20, ...alts) - 2, Y = a => H * .08 + (mx - a) / (mx - mn) * H * .84, X = i => i / (N - 1) * W;
  [[-90, -18, '#060914'], [-18, -12, '#0c1430'], [-12, -6, '#17265a'], [-6, -.833, '#2b3f8a'], [-.833, 90, '#3a5ba8']].forEach(([a, b, c]) => { g.fillStyle = c; g.globalAlpha = .55; const y1 = Y(Math.min(b, mx)), y2 = Y(Math.max(a, mn)); g.fillRect(0, y1, W, y2 - y1); });
  g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '11px system-ui'; for (let hr = 0; hr <= 24; hr += 3) { g.fillText(String(hr).padStart(2, '0'), Math.min(W - 16, X(hr * 6) + 2), H - 4); }
  const grd = g.createLinearGradient(0, Y(mx), 0, Y(0)); grd.addColorStop(0, '#ffe58a'); grd.addColorStop(1, '#ff8a4c');
  g.strokeStyle = grd; g.lineWidth = 3; g.beginPath(); alts.forEach((a, i) => i ? g.lineTo(X(i), Y(a)) : g.moveTo(X(i), Y(a))); g.stroke();
  const now = new Date(); if (now - m0 >= 0 && now - m0 < 86400000) { const i = (now - m0) / 600000, a = sunHorizontal(now, loc.lat, loc.lon).alt; g.fillStyle = '#fff4c2'; g.shadowColor = '#ffd36b'; g.shadowBlur = 18; g.beginPath(); g.arc(X(i), Y(a), 7, 0, 7); g.fill(); g.shadowBlur = 0; }
}

export default {
  'x09.01': { mount(ctx) { // GPS koordinatları (the Konum tab of 09.01 Konum merkezi)
    const c = h('div.coord', '—'), dmsEl = h('p.note.center'), s = { acc: stat('Yatay doğruluk'), alt: stat('Rakım'), aacc: stat('Dikey doğruluk'), hd: stat('Yön'), sp: stat('Hız'), t: stat('Zaman damgası') }; let last = null;
    const links = row(btn('Kopyala', () => last && copy(posStr(last.latitude, last.longitude)), 'primary'), btn('Haritada aç', () => last && open(osm(last.latitude, last.longitude), '_blank', 'noopener')));
    const values = grid(2, ...Object.values(s).map(x => x.el));
    values.hidden = links.hidden = true;
    const mi = measInfo(ctx, { src: 'GPS / konum servisi (uydu, Wi-Fi ve baz istasyonu)', unit: 'Enlem-boylam derece (WGS-84), metre', short: 'GPS · WGS-84 · ±3–10 m',
      cal: 'Gerekmez; cihaz konumu kendisi düzeltir. Açık gökyüzünde birkaç saniye beklemek doğruluğu artırır.',
      acc: 'Yatay doğruluk, konumun %68 olasılıkla bu yarıçap içinde olduğunu gösterir (cihazın bildirdiği). Açık havada tipik ±3–10 m, kapalı alanda ±20–100 m.' });
    const gw = geoWatch(ctx, p => { const k = p.coords; last = k; values.hidden = links.hidden = false; mi.set({ short: `GPS · WGS-84 · ±${fmt(k.accuracy, 0)} m` }); c.textContent = posStr(k.latitude, k.longitude); dmsEl.textContent = `${fmtLat(k.latitude)}  ·  ${fmtLon(k.longitude)}`;
      s.acc.set(`±${fmt(k.accuracy, 0)} m`); s.alt.set(k.altitude != null ? `${fmt(k.altitude, 1)} m` : '—'); s.aacc.set(k.altitudeAccuracy != null ? `±${fmt(k.altitudeAccuracy, 0)} m` : '—');
      s.hd.set(k.heading != null && !isNaN(k.heading) ? `${fmt(k.heading, 0)}° ${compass(k.heading)}` : '—'); s.sp.set(k.speed != null ? `${fmt(k.speed * 3.6, 1)} km/sa` : '—'); s.t.set(new Date(p.timestamp).toLocaleTimeString('tr-TR')); ctx.fb.tick(); }, () => {
      values.hidden = links.hidden = true; last = null; c.textContent = '—'; dmsEl.textContent = '';
      for (const item of Object.values(s)) item.set('—');
    }, mi);
    gw.classList.add('keep');
    ctx.el.append(card(c, dmsEl, links, gw), card(values, mi.el), card(note('Koordinatlar WGS-84 datumundadır. Doğruluk, konumun %68 olasılıkla bu yarıçap içinde olduğunu gösterir. Kapalı alanda ve binalar arasında hata büyür.')));
  } },

  '09.02': { mount(ctx) { // Koordinat dönüştürücü
    const lat = field('Enlem', { value: '41.0082' }), lon = field('Boylam', { value: '28.9784' }), out = h('div.list.coord-list'), err = note('');
    const z = field('UTM dilim', { value: '', inputmode: 'numeric' }), hm = segmented([['N', 'Kuzey'], ['S', 'Güney']], 'N', () => {}), ue = field('Doğu (E)', { value: '' }, 'm'), un = field('Kuzey (N)', { value: '' }, 'm');
    const show = (la, lo) => { const u = toUTM(la, lo); const L = [['Ondalık derece', posStr(la, lo)], ['Derece-dakika-saniye', `${fmtLat(la)}, ${fmtLon(lo)}`], ['Derece-ondalık dakika', `${ddm(la, 'K', 'G')}, ${ddm(lo, 'D', 'B')}`],
        ['UTM (WGS-84)', u ? `${u.zone}${u.band} ${fmt(u.E, 1).replace(/\./g, ' ')} E  ${fmt(u.N, 1).replace(/\./g, ' ')} N` : 'Kutup bölgesi (UTM dışında, UPS kullanılır)'], ['Uluslararası (GPS)', `${la >= 0 ? 'N' : 'S'} ${Math.abs(la).toFixed(5)}° ${lo >= 0 ? 'E' : 'W'} ${Math.abs(lo).toFixed(5)}°`]];
      out.replaceChildren(...L.map(([k, v]) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(v) }, h('div.grow', h('small', k), h('div.mono', v)))));
      if (u) { z.value = u.zone; hm.set(u.hemi); ue.value = u.E.toFixed(2); un.value = u.N.toFixed(2); } };
    const fromLL = () => { const la = parseAngle(lat.value), lo = parseAngle(lon.value); if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) { err.textContent = 'Geçersiz koordinat. Örnek: 41.0082 veya 41° 0′ 29.5″ K'; return; } err.textContent = ''; show(la, lo); };
    const fromU = () => { const zz = +z.value, E = num(ue.value), N = num(un.value); if (!(zz >= 1 && zz <= 60 && E > 100000 && E < 900000 && N >= 0 && N <= 10000000)) { err.textContent = 'Geçersiz UTM değeri.'; return; } const r = fromUTM(zz, hm.value, E, N); lat.value = r.lat.toFixed(7); lon.value = r.lon.toFixed(7); err.textContent = ''; show(r.lat, r.lon); };
    [lat, lon].forEach(f => f.input.addEventListener('input', fromLL));
    ctx.el.append(card(label('ENLEM / BOYLAM (her biçim kabul edilir)'), grid(2, lat.el, lon.el), row(btn('Konumumu kullan', async () => { try { const p = await getPosition(); lat.value = p.coords.latitude.toFixed(6); lon.value = p.coords.longitude.toFixed(6); fromLL(); } catch (e) { err.textContent = errorText(e); } })), err),
      card(out, note('Dokun: kopyala.')), ctx.extra('UTM → enlem ve boylam', grid(2, z.el, h('div', h('span.field-l', 'Yarıküre'), hm.el)), grid(2, ue.el, un.el), row(btn('Dönüştür', fromU, 'primary')), note('UTM dönüşümü WGS-84 elipsoidi üzerinde Krüger serisiyle yapılır; bağımsız referans kütüphanesine (PROJ) göre hata 1 mm’nin altındadır.')));
    fromLL();
  } },

  '09.03': { mount(ctx) { // Mesafe
    const S = ctx.store, a1 = field('A enlem', { value: S.get('a1', '41.0082') }), o1 = field('A boylam', { value: S.get('o1', '28.9784') }), a2 = field('B enlem', { value: S.get('a2', '39.9334') }), o2 = field('B boylam', { value: S.get('o2', '32.8597') });
    const big = readout('—', 'km', 'big'), s = { h: stat('Küresel (haversine)'), b: stat('İlk yön (A→B)'), m: stat('Orta nokta'), mi: stat('Deniz mili'), t: stat('Uçuş süresi (≈850 km/sa)') };
    const mi = measInfo(ctx,{ src:'A ve B koordinatları · Vincenty, gerektiğinde haversine', short:'Koordinatlar · km', fresh:'hesaplandı', unit:'Kilometre, derece ve deniz mili', sensor:'Elle giriş veya Konumum ile cihaz konumu', cal:'Enlem ±90°, boylam ±180° sınırında olmalı.', acc:'Sonuç koordinatların hassasiyetine bağlı. Yol mesafesini ve araziyi içermez.' });
    const calc = () => { const v = [a1, o1, a2, o2].map(f => f.value.trim() ? parseAngle(f.value) : NaN);
      if (v.some((x,i) => !Number.isFinite(x) || Math.abs(x) > (i%2 ? 180 : 90))) {
        big.set('—'); Object.values(s).forEach(x => x.set('—')); mi.reset(); mi.warn(true); return;
      }
      mi.stamp(); S.set('a1', a1.value); S.set('o1', o1.value); S.set('a2', a2.value); S.set('o2', o2.value);
      const d = vincenty(...v) ?? haversine(...v), hv = haversine(...v), br = bearing(...v); big.set(fmt(d / 1000, d < 1e5 ? 3 : 1));
      s.h.set(`${fmt(hv / 1000, 2)} km`); s.b.set(d < .001 ? '—' : `${fmt(br, 1)}° ${compass(br)}`); s.mi.set(`${fmt(d / 1852, 1)} nmi`); s.t.set(fmtDur(d / 1000 / 850 * 3600000 + 30 * 60000));
      const R = Math.PI / 180, [la1, lo1, la2, lo2] = v.map(x => x * R), Bx = Math.cos(la2) * Math.cos(lo2 - lo1), By = Math.cos(la2) * Math.sin(lo2 - lo1); const lm = Math.atan2(Math.sin(la1) + Math.sin(la2), Math.hypot(Math.cos(la1) + Bx, By)), om = lo1 + Math.atan2(By, Math.cos(la1) + Bx); s.m.set(`${(lm / R).toFixed(4)}, ${(((om / R) + 540) % 360 - 180).toFixed(4)}`); };
    [a1, o1, a2, o2].forEach(f => f.input.addEventListener('input', calc));
    const here = (A, O) => btn('Konumum', async () => { try { const p = await getPosition(); A.value = p.coords.latitude.toFixed(6); O.value = p.coords.longitude.toFixed(6); calc(); } catch (e) { toast(errorText(e)); } }, 'ghost');
    ctx.el.append(card(big.el, h('p.note.center', 'Yüzey boyunca en kısa mesafe'),mi.el), card(label('A NOKTASI'), grid(2, a1.el, o1.el), here(a1, o1), h('div.spacer'), label('B NOKTASI'), grid(2, a2.el, o2.el), here(a2, o2)), ctx.extra('Yön, orta nokta ve diğer ölçüler',grid(2, ...Object.values(s).map(x => x.el))), card(note('Varsayılan: İstanbul → Ankara. Vincenty yöntemi milimetre düzeyinde doğrudur; haversine küresel Dünya varsayar ve %0,5’e kadar sapabilir. Uçuş süresine 30 dk kalkış/iniş eklenir.')));
    calc();
  } },

  'x09.04': { mount(ctx) { // Güneş doğuş-batış (a tab of 09.04 Güneş merkezi)
    let loc = null; const di = dateInput(ctx, () => calc()), cv = canvasBox(ctx, .5), out = h('div.grid', { style: { '--cols': 2 } }), gold = h('div.list'), twilight = grid(2);
    const calc = () => { if (!loc) return; const d = di.day(), t = sunTimes(d, loc.lat, loc.lon);
      const S = [['🌅 Doğuş', t.rise ? fmtTime(t.rise) : t.alwaysUp ? 'Batmıyor' : 'Doğmuyor'], ['🌇 Batış', t.set ? fmtTime(t.set) : '—'], ['☀️ Öğle (en yüksek)', `${fmtTime(t.noon)} · ${fmt(t.noonAlt, 1)}°`], ['⏱ Gün uzunluğu', fmtDur(t.dayLength)],
        ['Sivil alacakaranlık', `${fmtTime(t.civil.rise)} – ${fmtTime(t.civil.set)}`], ['Denizcilik', `${fmtTime(t.nautical.rise)} – ${fmtTime(t.nautical.set)}`], ['Astronomik', `${fmtTime(t.astronomical.rise)} – ${fmtTime(t.astronomical.set)}`], ['Doğuş yönü', t.rise ? `${fmt(sunHorizontal(t.rise, loc.lat, loc.lon).az, 0)}° ${compass(sunHorizontal(t.rise, loc.lat, loc.lon).az)}` : '—']];
      const stats = S.map(([k,v]) => stat(k,v).el);
      out.replaceChildren(...stats.slice(0,4));
      twilight.replaceChildren(...stats.slice(4));
      // golden hour: sun between −4° and +6°; blue hour: −6° to −4°
      const gh = (lo, hi) => { const m0 = localMidnight(d).getTime(), segs = []; let st = null; for (let i = 0; i <= 1440; i += 2) { const a = sunHorizontal(new Date(m0 + i * 60000), loc.lat, loc.lon).alt, inn = a >= lo && a <= hi; if (inn && st == null) st = i; if (!inn && st != null) { segs.push([st, i]); st = null; } } if (st != null) segs.push([st, 1440]); return segs.map(([a, b]) => `${fmtTime(new Date(m0 + a * 60000))}–${fmtTime(new Date(m0 + b * 60000))}`).join(' · ') || '—'; };
      gold.replaceChildren(li('✨ Altın saat', gh(-4, 6)), li('🔷 Mavi saat', gh(-6, -4)),
        ...[[t.rise,'Gün doğumu'],[t.set,'Gün batımı']].filter(([time])=>time && time>Date.now())
          .map(([time,name])=>btn(name+' için geri sayım',()=>ctx.planEvent([name,loc.name].filter(Boolean).join(' · '),time),'ghost')));
      sunArc(ctx, cv, loc, d); };
    cv.onResize = calc; ctx.every(() => calc(), 60000);
    ctx.el.append(card(cv.wrap), card(out), ctx.extra('Alacakaranlık ve fotoğraf ışığı',twilight,gold), locationCard(ctx, v => { loc = v; calc(); }), ctx.sky ? card(note('Doğuş/batış ve gün uzunluğu seçili konum ve tarihe göre hesaplanır. Ufukta yükseltiler varsa sonuç değişebilir.')) : card(di.el, note('Doğuş/batış, güneşin üst kenarının ufka değdiği an (−0,833°, ortalama kırılma dahil). Hesap cihazda yapılır, internet gerekmez. Dağlık ufuk ve yükseklik birkaç dakika fark yaratabilir.')));
  } },

  'x09.05': { mount(ctx) { // Ay evreleri (a tab of 09.05 Ay merkezi)
    const cv = canvasBox(ctx, .62), name = h('div.label.center', { style: { fontSize: '16px' } }), s = { f: stat('Aydınlanma'), a: stat('Ay yaşı'), d: stat('Uzaklık'), n: stat('Sonraki evre') }, up = h('div.list');
    const draw = () => { const now = new Date(), m = moonInfo(now), g = cv.g, W = cv.w, H = cv.h, r = Math.min(W, H) * .36; g.clearRect(0, 0, W, H);
      const glow = g.createRadialGradient(W / 2, H / 2, r * .8, W / 2, H / 2, r * 1.8); glow.addColorStop(0, `rgba(255,245,210,${.05 + m.fraction * .18})`); glow.addColorStop(1, 'transparent'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
      drawMoon(g, W / 2, H / 2, r, m.fraction, m.waxing, (ctx.globalLoc()?.lat ?? 41) < 0);
      name.textContent = m.name.toUpperCase(); s.f.set(`%${fmt(m.fraction * 100, 1)}`); s.a.set(m.age != null ? `${fmt(m.age, 1)} gün` : '—'); s.d.set(`${fmt(m.distance, 0)} km`);
      const nx = moonPhases(now, 1)[0]; s.n.set(`${PHASE_NAMES[nx.type]} · ${fmtDate(nx.date, { day: 'numeric', month: 'short' })}`); };
    up.replaceChildren(...moonPhases(new Date(), 8).map(p => li(`${PHASE_ICONS[p.type]} ${PHASE_NAMES[p.type]}`, fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), h('b.mono', fmtTime(p.date)))));
    cv.onResize = draw; ctx.every(draw, 60000);
    ctx.el.append(card(cv.wrap, name), card(grid(2, ...Object.values(s).map(x => x.el))), ctx.extra('Yaklaşan evreler',up), card(note('Evre anları Meeus (Astronomical Algorithms, böl. 49) yöntemiyle hesaplanır; PyEphem’e göre sapma 1 dakikanın altındadır. Saatler cihazının saat dilimindedir. Güney yarıkürede görünüm aynalanır.')));
  } },

  '09.06': { mount(ctx) { // Kıble
    let loc = null, q = 0, heading = null; const deg = readout('—', '°', 'big'), dd = h('b', '—'), st = h('p.note.center');
    const svgEl = h('div', { html: `<svg viewBox="0 0 200 200"><circle class="ring" cx="100" cy="100" r="96" fill="rgba(10,14,26,.8)" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>${Array.from({ length: 72 }, (_, i) => { const a = i * 5 * Math.PI / 180, b = i % 6 === 0; return `<line x1="${100 + Math.sin(a) * 92}" y1="${100 - Math.cos(a) * 92}" x2="${100 + Math.sin(a) * (b ? 82 : 87)}" y2="${100 - Math.cos(a) * (b ? 82 : 87)}" stroke="rgba(220,230,250,${b ? .7 : .3})"/>`; }).join('')}<text x="100" y="26" fill="#5b9dff" font-size="14" font-weight="700" text-anchor="middle">K</text><g id="qa"><path d="M100 22 L110 100 L100 112 L90 100Z" fill="var(--accent)"/><circle cx="100" cy="100" r="6" fill="#fff"/></g></svg>` }).firstChild;
    const dial = h('div.qibla', svgEl, h('div.kaaba', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.2 12 4l8.5 3.2v10L12 20.5l-8.5-3.3z" fill="#15171c" stroke="#3a3f4a" stroke-width=".8" stroke-linejoin="round"/><path d="M3.5 7.2 12 10.4l8.5-3.2M12 10.4v10.1" fill="none" stroke="#3a3f4a" stroke-width=".8"/><path d="M3.5 9.6 12 12.8l8.5-3.2" fill="none" stroke="#d9b45a" stroke-width="1.5"/></svg>' }));
    const render = () => { if (!loc) return; const qa = svgEl.querySelector('#qa'); qa.style.transformOrigin = '100px 100px'; qa.style.transform = `rotate(${q}deg)`;
      if (heading != null) { svgEl.style.transform = `rotate(${(-(turn ?? heading)).toFixed(2)}deg)`; const diff = Math.abs(((q - heading + 540) % 360) - 180); const on = diff < 3; if (on && !dial.classList.contains('on')) ctx.fb.success(); dial.classList.toggle('on', on); dial.querySelector('.kaaba').style.opacity = on ? 1 : .25; st.textContent = on ? 'Kıble yönündesin' : `Telefonu ${(((q - heading + 540) % 360) - 180) > 0 ? 'sağa' : 'sola'} çevir · ${fmt(diff, 0)}°`; }
      else dial.querySelector('.kaaba').style.opacity = 0; };
    const mi = measInfo(ctx, { src: 'Hesap: konumundan Kâbe’ye büyük daire yönü; canlı gösterge için pusula', unit: 'Derece (°), kuzeyden saat yönünde · uzaklık km', short: 'Hesap + pusula · derece · ±5°',
      acc: 'Hesaplanan yön ±0,1° (konum doğruysa; uzaklık Vincenty ile milimetre düzeyinde). Canlı göstergede pusulanın ±5° payı ve manyetik sapma (Türkiye’de ≈ 5–6° doğu) vardır; telefonun yönü bu kadar kayabilir.' });
    const calc = v => { loc = v; mi.set({ cal: `Konum: ${v.name || `${fmt(v.lat, 4)}°, ${fmt(v.lon, 4)}°`}. Pusulanın kalibrasyonu cihazındır: sapıyorsa havada “8” çiz.` }); mi.stamp(); q = bearing(v.lat, v.lon, KAABA.lat, KAABA.lon); deg.set(fmt(q, 1)); dd.textContent = (`${fmt((vincenty(v.lat, v.lon, KAABA.lat, KAABA.lon) ?? haversine(v.lat, v.lon, KAABA.lat, KAABA.lon)) / 1000, 0)} km`); render(); };
    // one source, stray readings dropped, eased per frame (lib/heading.js); the dial turns by the unwrapped angle
    const hdg = headingTracker(); let turn = null;
    ctx.loop(dt => { const r = hdg.step(dt); if (!r) return false; heading = r.deg; if (turn == null || Math.abs(r.turn - turn) > .05) { turn = r.turn; render(); } });
    const sens = sensors(ctx, { deviceorientation: e => hdg.read(e, 'dev'), deviceorientationabsolute: e => hdg.read(e, 'abs') }, mi, 'Pusula');
    // one screen: the dial takes what the readout, the location and the sensor line leave
    ctx.fit = true; const main = card(dial, deg.el, h('p.note.center', 'Kuzeyden saat yönünde · Kâbe’ye ', dd), st, mi.el, sens); main.classList.add('grow', 'fcg');
    ctx.el.append(main, locationCard(ctx, calc), card(note('Yön, konumundan Kâbe’ye (21,4225° K, 39,8262° D) olan büyük daire başlangıç açısıdır. Pusula manyetik kuzeyi gösterir; Türkiye’de manyetik sapma ≈ 5–6° doğudur, bu nedenle canlı gösterge birkaç derece kayabilir. Metal ve mıknatıslardan uzak tut.')));
  } },

  '09.07': { mount(ctx) { // Güneş açısı
    let loc = null; const alt = readout('—', '°', 'big'), az = stat('Azimut'), ap = stat('Görünür yükseklik (kırılma dahil)'), ha = stat('Durum'), sh = stat('1 m çubuğun gölgesi'), cv = canvasBox(ctx, .55);
    const tick = () => { if (!loc) return; const now = new Date(), p = sunHorizontal(now, loc.lat, loc.lon), app = p.alt + refraction(p.alt); alt.set(fmt(p.alt, 2)); az.set(`${fmt(p.az, 1)}° ${compass(p.az)}`); ap.set(`${fmt(app, 2)}°`);
      ha.set(app > 0 ? (p.ha > 180 ? 'Yükseliyor' : 'Alçalıyor') : p.alt > -6 ? 'Sivil alacakaranlık' : p.alt > -12 ? 'Denizcilik alacakaranlığı' : p.alt > -18 ? 'Astronomik alacakaranlık' : 'Gece'); sh.set(app > .5 ? `${fmt(1 / Math.tan(app * Math.PI / 180), 2)} m` : '—');
      // horizon dome: azimuth on x, altitude on y
      const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H); const Y = a => H * .9 - a / 90 * H * .8, X = z => z / 360 * W;
      const sky = g.createLinearGradient(0, 0, 0, H * .9); sky.addColorStop(0, app > 0 ? '#1d4fa3' : '#060b1f'); sky.addColorStop(1, app > 0 ? '#7ab6ff' : '#1a2550'); g.fillStyle = sky; g.fillRect(0, 0, W, H * .9); g.fillStyle = '#0d1a12'; g.fillRect(0, H * .9, W, H * .1);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '11px system-ui'; ['K', 'D', 'G', 'B', 'K'].forEach((t, i) => g.fillText(t, Math.min(W - 10, X(i * 90) + 3), H * .9 + 14));
      g.strokeStyle = 'rgba(255,220,120,.5)'; g.setLineDash([3, 5]); g.beginPath(); const m0 = localMidnight(now).getTime(); let first = true; for (let i = 0; i <= 288; i++) { const q = sunHorizontal(new Date(m0 + i * 300000), loc.lat, loc.lon); if (q.alt < -2) { first = true; continue; } const x = X(q.az), y = Y(q.alt); first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; } g.stroke(); g.setLineDash([]);
      if (app > -2) { g.fillStyle = '#fff3b0'; g.shadowColor = '#ffd36b'; g.shadowBlur = 24; g.beginPath(); g.arc(X(p.az), Y(Math.max(0, app)), 9, 0, 7); g.fill(); g.shadowBlur = 0; } };
    cv.onResize = tick; ctx.every(tick, 5000);
    ctx.el.append(card(alt.el, h('p.note.center', 'Geometrik yükseklik (ufkun üstü +)'), cv.wrap), card(grid(2, az.el, ap.el, ha.el, sh.el)), locationCard(ctx, v => { loc = v; tick(); }), card(note('Azimut coğrafi kuzeyden saat yönünde ölçülür. Kesikli çizgi bugünkü güneş yolu. Kırılma Bennett formülüyle (standart basınç ve sıcaklık) eklenir.')));
  } },

  '09.08': { mount(ctx) { // Gölge uzunluğu
    let loc = null, mode = 'shadow'; const ht = field('Cisim yüksekliği', { value: '1.80' }, 'm'), sl = field('Ölçülen gölge', { value: '3' }, 'm'), tm = h('input.input', { type: 'datetime-local' }); const nowStr = () => { const d = new Date(); d.setSeconds(0, 0); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }; tm.value = nowStr();
    const big = readout('—', 'm', 'big'), info = h('p.note.center'), dir = stat('Gölge yönü'), sa = stat('Güneş yüksekliği'), cv = canvasBox(ctx, .5);
    const seg = segmented([['shadow', 'Gölgeyi bul'], ['height', 'Yüksekliği bul']], mode, v => { mode = v; ht.el.hidden = v === 'height'; sl.el.hidden = v === 'shadow'; calc(); }); sl.el.hidden = true;
    function calc() { if (!loc) return; const t = new Date(tm.value || Date.now()), p = sunHorizontal(t, loc.lat, loc.lon), a = p.alt + refraction(p.alt); sa.set(`${fmt(a, 2)}°`); dir.set(`${fmt((p.az + 180) % 360, 0)}° ${compass(p.az + 180)}`);
      const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H);
      if (a <= 0.5) { big.set('—'); info.textContent = 'Güneş ufkun altında veya çok alçakta; gölge tanımsız.'; return; }
      const tn = Math.tan(a * Math.PI / 180); let hh, L; if (mode === 'shadow') { hh = num(ht.value); L = hh / tn; big.set(fmt(L, 2)); info.textContent = `Gölge, cismin ${fmt(1 / tn, 2)} katı`; } else { L = num(sl.value); hh = L * tn; big.set(fmt(hh, 2)); info.textContent = 'Tahmini cisim yüksekliği'; }
      if (!(hh > 0 && L > 0)) return; const sc = Math.min(W * .8 / (L + .001), H * .7 / hh), gx = W * .1, gy = H * .85; g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, gy, W, 2);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + L * sc, gy); g.lineTo(gx, gy - 3); g.fill(); g.fillRect(gx, gy - 2, L * sc, 6);
      g.fillStyle = 'var(--accent)'; g.fillStyle = ctx.color; g.fillRect(gx - 4, gy - hh * sc, 8, hh * sc);
      g.strokeStyle = 'rgba(255,230,140,.7)'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(gx + L * sc, gy); g.lineTo(gx - 4 + (gx + L * sc - gx) * -.6, gy - hh * sc * 1.6); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(Math.max(16, gx - L * sc * .6), Math.max(16, gy - hh * sc * 1.6), 10, 0, 7); g.fill(); }
    [ht, sl].forEach(f => f.input.addEventListener('input', calc)); tm.addEventListener('change', calc); cv.onResize = calc;
    cv.wrap.classList.add('sun-shadow');
    ctx.el.append(card(seg.el, h('div.spacer'), grid(2, ht.el, sl.el),
      h('div.sun-time',h('label.field',h('span.field-l','Zaman'),h('span.field-box',tm)),btn('Şimdi',() => { tm.value=nowStr(); calc(); },'ghost'))), card(big.el, info, cv.wrap, grid(2, sa.el, dir.el)), locationCard(ctx, v => { loc = v; calc(); }), card(note('Düz ve yatay zemin varsayılır. Güneş alçaldıkça küçük açı hataları gölge uzunluğunu büyük ölçüde değiştirir. “Yüksekliği bul” modu ağaç, bina gibi ulaşılamayan cisimleri gölgeyle ölçmeni sağlar.')));
  } },

  '09.09': { mount(ctx) { // Gün uzunluğu
    let loc = null; const cv = canvasBox(ctx, .55), s = { t: stat('Bugün'), d: stat('Düne göre'), mx: stat('En uzun gün'), mn: stat('En kısa gün') };
    function calc() { if (!loc) return; const y = new Date().getFullYear(), L = [];
      for (let d = 0; d < 366; d += 3) { const day = new Date(y, 0, 1 + d, 12); if (day.getFullYear() !== y) break; L.push([day, sunTimes(day, loc.lat, loc.lon).dayLength / 3600000]); }
      const today = new Date(), yest = new Date(Date.now() - 86400000), a = sunTimes(today, loc.lat, loc.lon).dayLength, b = sunTimes(yest, loc.lat, loc.lon).dayLength, dm = (a - b) / 60000;
      s.t.set(fmtDur(a)); s.d.set(`${dm >= 0 ? '+' : '−'}${fmt(Math.abs(dm), 1)} dk`); const mx = L.reduce((p, c) => c[1] > p[1] ? c : p), mn = L.reduce((p, c) => c[1] < p[1] ? c : p);
      s.mx.set(`${fmtDur(mx[1] * 3600000)} · ${fmtDate(mx[0], { day: 'numeric', month: 'short' })}`); s.mn.set(`${fmtDur(mn[1] * 3600000)} · ${fmtDate(mn[0], { day: 'numeric', month: 'short' })}`);
      const g = cv.g, W = cv.w, H = cv.h, X = i => 28 + i / (L.length - 1) * (W - 36), Y = v => H - 22 - v / 24 * (H - 34); g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '10px system-ui'; for (let v = 0; v <= 24; v += 6) { g.fillText(String(v), 4, Y(v) + 3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(28, Y(v), W - 36, 1); g.fillStyle = 'rgba(255,255,255,.45)'; }
      'OŞMNMHTAEEKA'.split('').forEach((m, i) => g.fillText(m, 28 + i / 12 * (W - 36) + 4, H - 6));
      const grd = g.createLinearGradient(0, Y(24), 0, Y(0)); grd.addColorStop(0, ctx.color); grd.addColorStop(1, 'transparent'); g.fillStyle = grd; g.beginPath(); g.moveTo(X(0), Y(0)); L.forEach(([, v], i) => g.lineTo(X(i), Y(v))); g.lineTo(X(L.length - 1), Y(0)); g.fill();
      g.strokeStyle = ctx.color; g.lineWidth = 2; g.beginPath(); L.forEach(([, v], i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke();
      const doy = (today - new Date(y, 0, 1)) / 86400000 / 3; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(Math.min(L.length - 1, doy)), Y(a / 3600000), 5, 0, 7); g.fill(); }
    cv.onResize = calc;
    ctx.el.append(card(label(`${new Date().getFullYear()} GÜN IŞIĞI SÜRESİ (SAAT)`), cv.wrap), card(grid(2, ...Object.values(s).map(x => x.el))), locationCard(ctx, v => { loc = v; calc(); }), card(note('Gün uzunluğu, güneşin doğuşundan batışına kadar geçen süredir (−0,833° ölçütü). Kutup bölgelerinde 0 veya 24 saat olabilir.')));
  } },

  '09.10': { mount(ctx) { // İrtifa farkı
    const S = ctx.store, h1 = field('A noktası rakımı', { value: S.get('h1', '120') }, 'm'), h2 = field('B noktası rakımı', { value: S.get('h2', '480') }, 'm'), dx = field('Yatay mesafe', { value: S.get('dx', '2.5') }, 'km');
    const big = readout('—', 'm', 'big'), s = { g: stat('Eğim'), a: stat('Eğim açısı'), sd: stat('Eğik mesafe'), p: stat('Basınç farkı (≈)') }, info = note('');
    const mi = measInfo(ctx,{ src:'B rakımı eksi A rakımı', short:'Rakım farkı · m', fresh:'hesaplandı', unit:'Metre, eğim yüzdesi ve derece', sensor:'Elle giriş veya GPS rakımı', cal:'İki nokta için aynı yükseklik referansını kullan.', acc:'İki rakımdaki hatalar birlikte etkiler. Basınç farkı standart atmosfer tahminidir.' });
    const calc = () => { const a = num(h1.value), b = num(h2.value), d = num(dx.value) * 1000; S.set('h1', h1.value); S.set('h2', h2.value); S.set('dx', dx.value); if (![a, b].every(Number.isFinite) || !h1.value.trim() || !h2.value.trim()) { big.set('—'); Object.values(s).forEach(x => x.set('—')); mi.reset(); return; } mi.stamp(); const dh = b - a; big.set((dh > 0 ? '+' : '') + fmt(dh, 1));
      const P = z => 1013.25 * Math.pow(1 - 2.25577e-5 * z, 5.25588); s.p.set(`${fmt(P(a) - P(b), 1)} hPa`);
      if (d > 0) { s.g.set(`%${fmt(dh / d * 100, 1)}`); s.a.set(`${fmt(Math.atan2(dh, d) * 180 / Math.PI, 2)}°`); s.sd.set(dist(Math.hypot(dh, d))); } else { s.g.set('—'); s.a.set('—'); s.sd.set('—'); } };
    const cap = f => btn('GPS rakımı', async () => { try { const p = await getPosition({ maximumAge: 0 }); if (p.coords.altitude == null) { info.textContent = 'Bu cihaz GPS rakımı vermiyor.'; return; } f.value = p.coords.altitude.toFixed(1); info.textContent = `GPS dikey doğruluğu ±${fmt(p.coords.altitudeAccuracy ?? NaN, 0)} m`; calc(); } catch (e) { info.textContent = errorText(e); } }, 'ghost');
    [h1, h2, dx].forEach(f => f.input.addEventListener('input', calc));
    ctx.el.append(card(big.el, h('p.note.center', 'B − A yükseklik farkı'),mi.el), card(grid(2, h1.el, h2.el), row(cap(h1), cap(h2)), info, dx.el), card(grid(2, ...Object.values(s).map(x => x.el))), card(note('Eğim = yükseklik farkı / yatay mesafe. Basınç farkı uluslararası standart atmosfer modeliyle tahmin edilir. GPS rakımı tipik olarak ±10–30 m hatalıdır; harita veya barometrik değer daha güvenilirdir.')));
    calc();
  } },

  '02.09': { mount(ctx) { // Hareket takipçisi: speed now, average and top, time, distance, climb and the route, in one recording
    const mi = measInfo(ctx, { src: 'GPS / konum servisi: ardışık konumlar ve cihazın bildirdiği hız', unit: 'km/sa (ya da mph, m/s, knot) · km · m', short: 'GPS · km/sa · ±5–30 m',
      sensor: navigator.geolocation ? 'Konum servisi var · kayıt başlayınca izin istenir' : 'Konum servisi bu tarayıcıda yok',
      cal: 'Gerekmez. ±35 m’den kötü noktalar atlanır; en yüksek hız yalnızca ±30 m’den iyi noktalardan alınır.',
      acc: 'Hız ≈ ±1 km/sa (cihaz Doppler hızı verdiğinde); mesafe yaklaşık ±%2–5, sık dönemeçlerde ve binalar arasında daha kötü. Ekran kapanınca tarayıcı konumu durdurabilir.' });
    ctx.fit = true;
    const S = ctx.store; ctx.currentTab = () => ({tab:view,label:view==='speed'?'Hız':'Rota'});
    let unit = S.get('unit', 'kmh'), view = startTab(S, 'view', 'speed', ['speed', 'route']);
    const U = { kmh: [3.6, 'km/sa', 200], mph: [2.236936, 'mph', 130], ms: [1, 'm/s', 60], kn: [1.943844, 'knot', 110] };
    // the track: [lat, lon, alt, time] points; null marks a pause, so stopped time and the jump after it do not count
    let pts = S.get('track', null), top = S.get('top', 0), rec = false, wid = null, now = NaN, prev = null;
    if (!Array.isArray(pts)) { const old = store.tool('09.11').get('track', []); pts = Array.isArray(old) ? old : []; S.set('track', pts); }
    const gWrap = h('div.mt-g'), cv = canvasBox(ctx, .8); cv.wrap.classList.add('mt-cv');
    let gg; const mk = () => { gg = gauge({ min: 0, max: U[unit][2], unit: U[unit][1].toUpperCase(), ticks: 10, format: v => fmt(v, 0) }); gWrap.replaceChildren(gg.el); if (!isNaN(now)) gg.set(now * U[unit][0]); };
    mk();
    const unitSeg = segmented(Object.entries(U).map(([k, v]) => [k, v[1]]), unit, v => { unit = v; S.set('unit', v); mk(); stats(); });
    const viewSeg = segmented([['speed', 'Hız'], ['route', 'Rota']], view, v => { view = v; S.set('view', v); show(); });
    const has = () => pts.some(Boolean);
    const info = h('p.mt-info', has() ? 'Önceki kayıt duruyor. Devam et ya da sıfırla.' : 'Başlat: hız, mesafe ve rota birlikte kaydedilir.');
    const st = { av: stat('Ortalama'), mx: stat('Maksimum'), d: stat('Mesafe'), t: stat('Süre'), up: stat('Tırmanış'), a: stat('Doğruluk') };
    const segs = () => { const out = []; let cur = []; for (const p of pts) { if (!p) { if (cur.length) out.push(cur); cur = []; } else cur.push(p); } if (cur.length) out.push(cur); return out; };
    const len = () => segs().reduce((s, g) => { for (let i = 1; i < g.length; i++) s += haversine(g[i - 1][0], g[i - 1][1], g[i][0], g[i][1]); return s; }, 0);
    const dur = () => segs().reduce((s, g) => s + (g.length > 1 ? g[g.length - 1][3] - g[0][3] : 0), 0);
    // climb: rises of more than 3 m from the lowest point since the last counted rise (GPS height jitters)
    const climb = () => segs().reduce((up, g) => { let base = null; for (const p of g) { if (p[2] == null) continue; if (base == null || p[2] < base) base = p[2]; else if (p[2] - base > 3) { up += p[2] - base; base = p[2]; } } return up; }, 0);
    const trackActions = h('div.mt-tools', h('button', {type:'button', onclick:()=>gpx()}, 'GPX indir'), h('button',{type:'button', onclick:()=>reset()},'Sıfırla'));
    function stats() {
      trackActions.hidden = !has();
      trackActions.firstChild.hidden = !pts.some((p,i)=>p && pts[i-1]);
      const k = U[unit][0], u = U[unit][1], d = len(), t = dur();
      st.av.el.firstChild.textContent = `Ort. ${u}`; st.mx.el.firstChild.textContent = `Maks. ${u}`;
      st.d.set(dist(d)); st.t.set(t ? hms(t) : '—'); st.av.set(t > 0 ? fmt(d / (t / 1000) * k, 1) : '—');
      st.mx.set(top ? fmt(top * k, 1) : '—'); st.up.set(`${fmt(climb(), 0)} m`);
    }
    function draw() {
      if (view !== 'route') return;
      const g = cv.g, W = cv.w, H = cv.h; if (!W || !H) return; g.clearRect(0, 0, W, H);
      const P0 = pts.filter(Boolean), ink = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#999';
      if (P0.length < 2) { g.fillStyle = ink; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(P0.length ? 'İlk nokta alındı, harekete geç' : 'Kayıt başlayınca rota burada çizilir', W / 2, H / 2); g.textAlign = 'left'; return; }
      const la = P0.map(p => p[0]), lo = P0.map(p => p[1]), k = Math.cos(la[0] * Math.PI / 180), x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
      const sc = Math.min((W - 40) / Math.max(1e-6, (x1 - x0) * k), (H - 40) / Math.max(1e-6, y1 - y0));
      const P = p => [20 + (p[1] - x0) * k * sc + (W - 40 - (x1 - x0) * k * sc) / 2, H - 20 - (p[0] - y0) * sc - (H - 40 - (y1 - y0) * sc) / 2];
      g.strokeStyle = ctx.color; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round';
      for (const s of segs()) { g.beginPath(); s.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
      const [sx, sy] = P(P0[0]), [ex, ey] = P(P0[P0.length - 1]);
      g.fillStyle = '#22c55e'; g.beginPath(); g.arc(sx, sy, 6, 0, 7); g.fill(); g.fillStyle = ctx.color; g.beginPath(); g.arc(ex, ey, 7, 0, 7); g.fill();
      const m = 10 ** Math.floor(Math.log10(Math.max(1, len() / 4))), px = m / 111320 * sc;
      g.fillStyle = ink; g.fillRect(W - 20 - px, H - 14, px, 2); g.font = '11px system-ui'; g.fillText(dist(m), W - 20 - px, H - 19);
    }
    const goB = btn(has() ? 'Devam et' : 'Başlat', () => rec ? stop() : start(), 'primary big');
    function start() {
      if (!navigator.geolocation) return toast('Konum desteklenmiyor');
      rec = true; goB.textContent = 'Durdur'; info.textContent = 'GPS bekleniyor…'; prev = null;
      if (pts.length && pts[pts.length - 1]) pts.push(null);
      wid = navigator.geolocation.watchPosition(p => {
        const c = p.coords; st.a.set(`±${fmt(c.accuracy, 0)} m`); mi.stamp(); mi.set({ sensor: `Konum servisi açık · son doğruluk ±${fmt(c.accuracy, 0)} m`, short: `GPS · km/sa · ±${fmt(c.accuracy, 0)} m` });
        let v = c.speed;
        if (prev) { const d = haversine(prev.lat, prev.lon, c.latitude, c.longitude), dt = (p.timestamp - prev.t) / 1000; if ((v == null || isNaN(v)) && dt > 0 && c.accuracy < 30) v = d / dt; }
        prev = { lat: c.latitude, lon: c.longitude, t: p.timestamp };
        now = Math.max(0, v || 0); gg.set(now * U[unit][0]);
        if (c.accuracy < 30 && now < 120 && now > top) { top = now; S.set('top', top); }
        if (c.accuracy > 35) { info.textContent = `Zayıf sinyal (±${fmt(c.accuracy, 0)} m): nokta atlandı`; stats(); return; }
        info.textContent = 'Kaydediliyor';
        const last = pts[pts.length - 1], np = [c.latitude, c.longitude, c.altitude, p.timestamp];
        if (last && haversine(last[0], last[1], np[0], np[1]) < Math.max(3, c.accuracy * .5)) { stats(); return; }
        pts.push(np); S.set('track', pts); stats(); draw(); ctx.fb.tick();
      }, e => { info.textContent = errorText(e); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    }
    function stop() {
      rec = false; if (wid != null) navigator.geolocation.clearWatch(wid); wid = null;
      if (pts.length && !pts[pts.length - 1]) pts.pop(); S.set('track', pts);
      now = NaN; mk(); goB.textContent = has() ? 'Devam et' : 'Başlat'; info.textContent = has() ? 'Durduruldu.' : '';
    }
    ctx.cleanup(() => { if (wid != null) navigator.geolocation.clearWatch(wid); });
    const gpx = () => {
      const G = segs().filter(s => s.length > 1); if (!G.length) return toast('Kaydedilmiş rota yok');
      download(`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Toolest" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Toolest rota</name>${G.map(s => `<trkseg>\n${s.map(p => `<trkpt lat="${p[0].toFixed(7)}" lon="${p[1].toFixed(7)}">${p[2] != null ? `<ele>${p[2].toFixed(1)}</ele>` : ''}<time>${new Date(p[3]).toISOString()}</time></trkpt>`).join('\n')}\n</trkseg>`).join('')}</trk></gpx>`, `toolest-rota-${new Date().toISOString().slice(0, 10)}.gpx`, 'application/gpx+xml');
    };
    const reset = async () => { if (has() && !await ask('Kayıt silinsin mi?')) return; if (rec) stop(); pts = []; top = 0; S.set('track', pts); S.set('top', 0); stats(); draw(); goB.textContent = 'Başlat'; info.textContent = 'Başlat: hız, mesafe ve rota birlikte kaydedilir.'; };
    const unitBox = h('div.mt-unit', unitSeg.el);
    function show() { gWrap.hidden = unitBox.hidden = view !== 'speed'; cv.wrap.hidden = view !== 'route'; if (view === 'route') requestAnimationFrame(draw); }
    cv.onResize = draw;
    stats(); show();
    ctx.el.append(h('section.card.grow.mt-main', viewSeg.el, gWrap, cv.wrap, unitBox, info),
      card(h('div.mt-st', ...Object.values(st).map(x => x.el)), mi.el, trackActions),
      row(goB));
  } },

  '09.12': { mount(ctx) { // Konum paylaşımı
    let pos = null; const c = h('div.coord', '—'), acc = h('p.note.center'), qr = h('div', { style: { display: 'grid', placeItems: 'center', margin: '10px 0' } }), links = h('div.list'); let fmtSel = 'osm';
    const seg = segmented([['osm', 'OSM'], ['g', 'Google'], ['geo', 'geo:'], ['txt', 'Metin']], fmtSel, v => { fmtSel = v; render(); });
    const urlFor = (k, la, lo) => k === 'osm' ? osm(la, lo, 17) : k === 'g' ? `https://www.google.com/maps/search/?api=1&query=${la.toFixed(6)},${lo.toFixed(6)}` : k === 'geo' ? `geo:${la.toFixed(6)},${lo.toFixed(6)}` : posStr(la, lo);
    function render() { if (!pos) return; const { latitude: la, longitude: lo, accuracy } = pos; c.textContent = posStr(la, lo); acc.textContent = `±${fmt(accuracy, 0)} m · ${new Date().toLocaleTimeString('tr-TR')}`;
      const u = urlFor(fmtSel, la, lo); const q = encodeQR(u, 'M'); const cvs = document.createElement('canvas'); qrToCanvas(q, cvs, 6, 4); cvs.style.cssText = 'width:min(62vw,240px);height:auto;border-radius:14px;image-rendering:pixelated'; qr.replaceChildren(cvs);
      links.replaceChildren(h('div.li', h('div.grow', h('small', 'Bağlantı'), h('div.mono', { style: { wordBreak: 'break-all', fontSize: '13px' } }, u)), btn('Kopyala', () => copy(u)))); }
    const get = async () => { c.textContent = 'Konum alınıyor…'; try { pos = (await getPosition({ maximumAge: 0 })).coords; render(); ctx.fb.success(); } catch (e) { c.textContent = '—'; acc.textContent = errorText(e); ctx.fb.error(); } };
    const share = async () => { if (!pos) return toast('Önce konumu al'); const u = urlFor(fmtSel === 'txt' ? 'osm' : fmtSel, pos.latitude, pos.longitude); if (navigator.share) navigator.share({ title: 'Konumum', text: `Konumum: ${posStr(pos.latitude, pos.longitude)}`, url: u.startsWith('http') ? u : undefined }).catch(() => {}); else copy(u); };
    ctx.el.append(card(c, acc, row(btn('Konumu al', get, 'primary big'), btn('Paylaş', share))), card(seg.el, qr, links), card(note('Konum yalnızca sen paylaştığında cihazdan çıkar. QR kod karşı tarafın kamerayla taramasıyla haritada açılır.')));
  } },
};
void fmtFixed; void moonTimes; void toUTM; void toggle; void list;
