// 11 Cosmos — real-sky astronomy. Only bodies computed by lib/astro.js (Sun, Moon, planets; validated vs PyEphem).
// Star map / constellation atlas / Milky Way explorer are intentionally NOT shipped until a verified star catalogue is bundled.
import { h, card, row, grid, btn, readout, stat, field, select, segmented, note, label, css, fmt, toast, locationCard, canvasBox, num, list, li } from '../ui.js';
import { sun, sunHorizontal, moon, moonHorizontal, moonIllumination, moonTimes, moonPhases, PHASE_NAMES, PHASE_ICONS, PLANETS, planetHorizontal, planetTimes, sunTimes, fmtTime, fmtDate, fmtDur, raStr, decStr, compass, localMidnight, phaseName } from '../lib/astro.js';
import { drawMoon, refraction, moonInfo } from '../lib/sky.js';

css('cosmos', `
.mcal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.mcal .hd{font:700 11px var(--font);color:var(--dim);padding:4px 0}
.mcal .d{position:relative;border-radius:10px;padding:4px 0 6px;background:rgba(255,255,255,.03);min-height:62px}
.mcal .d.today{outline:1.5px solid var(--accent)}.mcal .d.ph{background:rgba(255,255,255,.08)}
.mcal .d b{display:block;font:600 12px var(--font);opacity:.8}.mcal canvas{width:30px;height:30px;margin:2px auto 0;display:block}
.mcal .d i{position:absolute;right:4px;top:3px;font-style:normal;font-size:10px}
.tl{position:relative;height:46px;border-radius:12px;overflow:hidden;margin:12px 0 4px;display:flex}
.tl span{height:100%}.tl-now{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff;box-shadow:0 0 8px #fff}
.tl-lbl{display:flex;justify-content:space-between;font:11px var(--mono);color:var(--dim)}
.hj-top{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}.hj-top small{color:var(--muted);font-size:14px}.hj-top b{font-size:26px;font-weight:800}
.hj-cv{display:flex;align-items:center;gap:10px;margin-top:12px}.hj-cv .input{flex:none;width:160px}.hj-cv span{color:var(--muted)}.hj-conv{flex:1;font-size:16px;font-weight:700;min-width:0}
.hj-card{display:flex;flex-direction:column;min-height:0}.hj-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.hj-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}.hj-row>div:first-child{flex:1;min-width:0}
.hj-row b{display:block;font-weight:700;font-size:15.5px}.hj-row small{color:var(--muted);font-size:12.5px}.hj-row.eve b{color:var(--accent-text,var(--accent))}
.hj-when{text-align:right;flex:none}.hj-when span{display:block;font-size:14px;font-weight:600}`);

const D = { day: 'numeric', month: 'long', year: 'numeric' };
const timeIn = (v = new Date()) => { const d = new Date(v); d.setSeconds(0, 0); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const miniMoon = (date, size = 30) => { const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = size * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); const m = moonIllumination(date); drawMoon(g, size / 2, size / 2, size / 2 - 1.5, m.fraction, m.waxing); return c; };

// Bodies for tables/sky
function bodies(date, lat, lon) {
  const s = sunHorizontal(date, lat, lon), m = moonHorizontal(date, lat, lon), mi = moonIllumination(date);
  return [{ key: 'sun', name: 'Güneş', color: '#ffd36b', r: 9, ...s, distStr: `${fmt(s.dist, 4)} AB` },
    { key: 'moon', name: 'Ay', color: '#efe8cf', r: 8, ...m, frac: mi.fraction, waxing: mi.waxing, distStr: `${fmt(m.dist, 0)} km` },
    ...PLANETS.map(p => { const q = planetHorizontal(p.key, date, lat, lon); return { ...p, r: p.key === 'jupiter' || p.key === 'venus' ? 5 : 4, ...q, distStr: `${fmt(q.dist, 3)} AB` }; })];
}

export default {
  'hijri': { mount(ctx) { // Hicri takvim (a tab of 09.05 Ay merkezi): today in the Hijri calendar, any day converted, the coming holy days and nights
    ctx.fit = true;
    const MONTHS = ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'];
    // the Umm al-Qura calendar the browser knows; without it, the arithmetic (tabular) calendar, which may be a day off
    let F = null; try { F = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); if (F.resolvedOptions().calendar !== 'islamic-umalqura') F = null; } catch { F = null; }
    const tabular = d => {
      const jd = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) + 2440588, l0 = jd - 1948440 + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
      const j = Math.floor((10985 - l1) / 5316) * Math.floor(50 * l1 / 17719) + Math.floor(l1 / 5670) * Math.floor(43 * l1 / 15238);
      const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29, m = Math.floor(24 * l2 / 709);
      return { d: l2 - Math.floor(709 * m / 24), m, y: 30 * n + j - 30 };
    };
    const hij = d => {
      if (!F) return tabular(d);
      const p = {}; for (const x of F.formatToParts(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)))) if (x.type === 'day' || x.type === 'month' || x.type === 'year') p[x.type] = parseInt(x.value, 10);
      return { d: p.day, m: p.month, y: p.year };
    };
    const hStr = x => `${x.d} ${MONTHS[x.m - 1]} ${x.y}`;
    const dayAt = (base, k) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + k, 12);
    const today = dayAt(new Date(), 0), H = hij(today);
    // the coming holy days; a kandil is the night before its day, so its evening is the day before
    const EV = [[1, 1, 'Hicri yılbaşı'], [1, 10, 'Aşure günü'], [3, 12, 'Mevlid Kandili', true], [7, 27, 'Miraç Kandili', true], [8, 15, 'Berat Kandili', true],
      [9, 1, 'Ramazan başlangıcı'], [9, 27, 'Kadir Gecesi', true], [10, 1, 'Ramazan Bayramı (3 gün)'], [12, 9, 'Arefe'], [12, 10, 'Kurban Bayramı (4 gün)']];
    const found = [];
    let prev = hij(dayAt(today, -1)), regaib = null;
    for (let k = 0; k < 400; k++) {
      const d = dayAt(today, k), x = hij(d);
      for (const [m, dd, name, eve] of EV) if (x.m === m && x.d === dd) found.push({ when: eve ? dayAt(d, -1) : d, name, x, eve });
      if (x.m === 10 && x.d === 1 && prev.m === 9) found.push({ when: dayAt(d, -1), name: 'Ramazan Bayramı arefesi', x: prev });
      if (x.m === 7 && x.d <= 7 && d.getDay() === 5 && regaib !== x.y) { regaib = x.y; found.push({ when: dayAt(d, -1), name: 'Regaib Kandili', x, eve: true }); }
      prev = x;
    }
    found.sort((a, b) => a.when - b.when);
    const L = found.filter(e => e.when >= dayAt(today, e.eve ? -1 : 0)).slice(0, 14);
    const left = d => { const n = Math.round((d - today) / 86400000); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`; };
    const list = h('div.hj-list', ...L.map(e => h('div.hj-row' + (e.eve ? '.eve' : ''), h('div', h('b', e.name), h('small', `${hStr(e.x)}${e.eve ? ' gecesi' : ''}`)),
      h('div.hj-when', h('span', e.when.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' }) + (e.eve ? ' akşamı' : '')), h('small', left(e.when))))));
    // any day converted
    const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const di = h('input.input', { type: 'date', value: ymd(today), 'aria-label': 'Miladi tarih' }), conv = h('b.hj-conv');
    const doConv = () => { const [y, m, d] = di.value.split('-').map(Number); conv.textContent = y ? hStr(hij(new Date(y, m - 1, d, 12))) : '—'; };
    di.addEventListener('change', doConv); doConv();
    ctx.el.append(card(h('div.hj-top', h('small', today.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), h('b', hStr(H))), h('div.hj-cv', di, h('span', '→'), conv)),
      h('section.card.grow.hj-card', label('YAKLAŞAN MÜBAREK GÜN VE GECELER'), list),
      card(note(`Hicri tarihler ${F ? 'Ümmü’l-Kurâ takvimine' : 'aritmetik (tablo) Hicri takvime'} göre hesaplanır. Diyanet’in takvimi hilalin gözlem hesabıyla belirlendiğinden bazı aylarda bir gün farklı olabilir; resmî tarihler için Diyanet takvimine bak. Kandiller, günlerinden önceki gece kutlanır: tarih o gecenin akşamıdır. Regaib, Recep ayının ilk cumasından önceki gecedir.`)));
  } },

  '11.01': { mount(ctx) { // Ay takvimi
    let off = 0; const title = h('h3', { style: { margin: 0, textTransform: 'capitalize' } }), cal = h('div.mcal'), info = h('div.list');
    const render = () => { const now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + off, 1), y = base.getFullYear(), mo = base.getMonth(), days = new Date(y, mo + 1, 0).getDate(), lead = (base.getDay() + 6) % 7;
      title.textContent = base.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
      const ph = moonPhases(new Date(y, mo, 1), 6).filter(p => p.date.getMonth() === mo && p.date.getFullYear() === y);
      cal.replaceChildren(...['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => h('div.hd', d)), ...Array.from({ length: lead }, () => h('div')),
        ...Array.from({ length: days }, (_, i) => { const d = new Date(y, mo, i + 1, 21), p = ph.find(x => x.date.getDate() === i + 1), isT = d.toDateString() === now.toDateString();
          return h('div.d' + (isT ? '.today' : '') + (p ? '.ph' : ''), { title: `%${fmt(moonIllumination(d).fraction * 100, 0)} aydınlık (21:00)` }, h('b', String(i + 1)), miniMoon(d), p ? h('i', PHASE_ICONS[p.type]) : null); }));
      info.replaceChildren(...ph.map(p => li(`${PHASE_ICONS[p.type]} ${PHASE_NAMES[p.type]}`, fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'long' }), h('b.mono', fmtTime(p.date))))); };
    render();
    ctx.el.append(card(row(btn('‹', () => { off--; render(); ctx.fb.tick(); }, 'ghost'), h('div.grow.center', title), btn('›', () => { off++; render(); ctx.fb.tick(); }, 'ghost')), h('div.spacer'), cal, row(btn('Bugün', () => { off = 0; render(); }, 'ghost'))), card(label('BU AYIN EVRELERİ'), info), card(note('Her gün için Ay’ın 21:00’deki görünümü gerçek aydınlanma oranıyla çizilir. Evre anları Meeus yöntemiyle, dakikadan iyi doğrulukla hesaplanır.')));
  } },

  '11.04': { mount(ctx) { // Gezegen görünürlüğü
    let loc = null; const out = h('div.list'), when = h('p.note');
    const calc = () => { if (!loc) return; const now = new Date(), st = sunTimes(now, loc.lat, loc.lon), dusk = st.civil.set || st.set || new Date(localMidnight(now).getTime() + 20 * 3600000), dawn = sunTimes(new Date(now.getTime() + 86400000), loc.lat, loc.lon).civil.rise;
      when.textContent = `Bu gece: ${fmtTime(dusk)} – ${fmtTime(dawn)} (sivil alacakaranlık sonrası)`;
      out.replaceChildren(...PLANETS.map(p => {
        // sample the night every 10 min: max altitude & when
        let best = { alt: -90, t: null }; for (let t = dusk.getTime(); dawn && t <= dawn.getTime(); t += 600000) { const a = planetHorizontal(p.key, new Date(t), loc.lat, loc.lon).alt; if (a > best.alt) best = { alt: a, t: new Date(t) }; }
        const q = planetHorizontal(p.key, best.t || now, loc.lat, loc.lon), tt = planetTimes(p.key, now, loc.lat, loc.lon), vis = best.alt > 10 && q.elongation > 12, hard = best.alt > 0 && !vis;
        const badge = h('span', { style: { font: '700 11px var(--font)', padding: '4px 8px', borderRadius: '8px', background: vis ? 'rgba(74,222,128,.16)' : hard ? 'rgba(251,191,36,.14)' : 'rgba(255,255,255,.06)', color: vis ? 'var(--good-text)' : hard ? 'var(--warn-text)' : 'var(--dim)' } }, vis ? 'Görünür' : hard ? 'Zor' : 'Görünmez');
        return h('div.li', h('span', { style: { width: '14px', height: '14px', borderRadius: '50%', background: p.color, boxShadow: `0 0 10px ${p.color}`, flex: 'none' } }),
          h('div.grow', h('div', p.name), h('small', best.alt > 0 ? `En yüksek ${fmt(best.alt, 0)}° · ${fmtTime(best.t)} · ${compass(q.az)} · Güneş’ten ${fmt(q.elongation, 0)}°` : `Gece boyunca ufkun altında · Güneş’ten ${fmt(q.elongation, 0)}°`), h('small', `Doğuş ${fmtTime(tt.rise)} · Batış ${fmtTime(tt.set)}`)), badge); })); };
    ctx.every(calc, 5 * 60000);
    ctx.el.append(card(label('BU GECE GEZEGENLER'), when, out), locationCard(ctx, v => { loc = v; calc(); }), card(note('“Görünür”: karanlıkta ufkun 10° üzerine çıkar ve Güneş’e en az 12° uzaktadır. Uranüs ve Neptün çıplak gözle görülmez (dürbün/teleskop gerekir). Konumlar JPL yörünge elemanlarından hesaplanır; doğruluk ≈ 0,1°.')));
  } },

  '11.05': { mount(ctx) { // Ay doğuş-batış
    let loc = null; const out = h('div.list'), now_ = h('div.grid', { style: { '--cols': 3 } });
    const calc = () => { if (!loc) return; const n = new Date(), m = moonHorizontal(n, loc.lat, loc.lon), a = stat('Yükseklik'), z = stat('Azimut'), d = stat('Durum'); a.set(`${fmt(m.alt + refraction(m.alt), 1)}°`); z.set(`${fmt(m.az, 0)}° ${compass(m.az)}`); d.set(m.alt > 0 ? 'Ufkun üstünde' : 'Ufkun altında'); now_.replaceChildren(a.el, z.el, d.el);
      out.replaceChildren(...Array.from({ length: 10 }, (_, i) => { const day = new Date(n.getFullYear(), n.getMonth(), n.getDate() + i, 12), t = moonTimes(day, loc.lat, loc.lon), mi = moonIllumination(t.rise || day);
        const az = t.rise ? moonHorizontal(t.rise, loc.lat, loc.lon).az : null;
        return h('div.li', miniMoon(day, 28), h('div.grow', h('div', fmtDate(day, { weekday: 'short', day: 'numeric', month: 'short' })), h('small', `%${fmt(mi.fraction * 100, 0)} · ${t.alwaysUp ? 'gün boyu ufkun üstünde' : t.alwaysDown ? 'gün boyu ufkun altında' : `doğuş ${az != null ? compass(az) : '—'}`}`)), h('div.mono', { style: { textAlign: 'right', fontSize: '13px' } }, h('div', `↑ ${fmtTime(t.rise)}`), h('div', `↓ ${fmtTime(t.set)}`))); })); };
    ctx.every(calc, 60000);
    ctx.el.append(card(label('ŞU AN'), now_), ctx.extra('10 günlük tablo',out), locationCard(ctx, v => { loc = v; calc(); }), card(note('Ay yaklaşık her gün 50 dakika geç doğar; bu yüzden bazı günler doğuş veya batış olmaz (“—”). Paralaks ve kırılma dahil edilir; PyEphem’e göre fark 1 dakikanın altındadır.')));
  } },

  '11.06': { mount(ctx) { // Ay aydınlanma oranı
    const cv = canvasBox(ctx, .6), big = readout('—', '%', 'big'), name = h('div.label.center'), ch = canvasBox(ctx, .4), s = { e: stat('Elongasyon'), p: stat('Faz açısı'), t: stat('Eğilim'), d: stat('Uzaklık') };
    const draw = () => { const n = new Date(), m = moonIllumination(n), g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H); drawMoon(g, W / 2, H / 2, Math.min(W, H) * .38, m.fraction, m.waxing, (ctx.globalLoc()?.lat ?? 41) < 0);
      big.set(fmt(m.fraction * 100, 2)); name.textContent = phaseName(m.elongation).toUpperCase(); s.e.set(`${fmt(m.elongation, 1)}°`); s.p.set(`${fmt(m.phaseAngle, 1)}°`); s.t.set(m.waxing ? 'Büyüyor ↑' : 'Küçülüyor ↓'); s.d.set(`${fmt(m.distance, 0)} km`);
      const G = ch.g, w = ch.w, hh = ch.h; G.clearRect(0, 0, w, hh); const N = 120, d0 = n.getTime() - 15 * 86400000, pts = Array.from({ length: N + 1 }, (_, i) => moonIllumination(new Date(d0 + i * 30 * 86400000 / N)).fraction);
      G.strokeStyle = 'rgba(255,255,255,.08)'; [0, .5, 1].forEach(v => { G.beginPath(); G.moveTo(0, 8 + (1 - v) * (hh - 26)); G.lineTo(w, 8 + (1 - v) * (hh - 26)); G.stroke(); });
      G.strokeStyle = ctx.color; G.lineWidth = 2; G.beginPath(); pts.forEach((v, i) => { const x = i / N * w, y = 8 + (1 - v) * (hh - 26); i ? G.lineTo(x, y) : G.moveTo(x, y); }); G.stroke();
      G.fillStyle = '#fff'; G.beginPath(); G.arc(w / 2, 8 + (1 - m.fraction) * (hh - 26), 5, 0, 7); G.fill(); G.fillStyle = 'rgba(255,255,255,.5)'; G.font = '10px system-ui'; G.fillText('−15 gün', 2, hh - 4); G.fillText('bugün', w / 2 - 14, hh - 4); G.fillText('+15 gün', w - 42, hh - 4); };
    cv.onResize = draw; ch.onResize = draw; ctx.every(draw, 30000);
    ctx.el.append(card(cv.wrap, big.el, name), card(grid(2, ...Object.values(s).map(x => x.el))), ctx.extra('30 günlük aydınlanma',ch.wrap), card(note('Aydınlanma oranı Ay ve Güneş’in gerçek konumlarından faz açısıyla hesaplanır (Meeus 48). PyEphem’e göre fark %0,1’den küçüktür.')));
  } },

  '11.07': { mount(ctx) { // Yeni ay - dolunay takvimi
    let showQ = false; const out = h('div.list'); const yr = new Date().getFullYear();
    const render = () => { const L = moonPhases(new Date(), 60).filter(p => showQ || p.type % 2 === 0).slice(0, 26); let lastY = null;
      out.replaceChildren(...L.flatMap(p => { const y = p.date.getFullYear(), items = []; if (y !== lastY) { items.push(h('div.label', { style: { marginTop: '8px' } }, String(y))); lastY = y; }
        const full = p.type === 2, d = moonIllumination(p.date).distance, sup = full && d < 360000 ? ' · Süper Ay' : full && d > 405000 ? ' · Mini Ay' : '';
        items.push(h('div.li', h('span', { style: { fontSize: '24px' } }, PHASE_ICONS[p.type]), h('div.grow', h('div', PHASE_NAMES[p.type] + sup), h('small', fmtDate(p.date, { weekday: 'long', day: 'numeric', month: 'long' }))), h('b.mono', fmtTime(p.date)))); return items; })); };
    render();
    ctx.el.append(card(row(h('span.grow', 'Dördünleri de göster'), (() => { const t = h('label.switch', h('input', { type: 'checkbox', onchange: e => { showQ = e.target.checked; render(); } }), h('span.switch-track', h('span.switch-knob'))); return t; })()), h('div.spacer'), out),
      card(note(`Gelecek yaklaşık bir yılın yeni ay ve dolunay anları (${yr}–${yr + 1}), cihazının saat diliminde. “Süper Ay”: Dünya’ya 360 000 km’den yakın dolunay (yaygın tanımlardan biri).`)));
  } },

  '11.08': { mount(ctx) { // Alacakaranlık
    let loc = null; const di = h('input.input', { type: 'date', value: timeIn().slice(0, 10) }), bar = h('div.tl'), lbl = h('div.tl-lbl', h('span', '00:00'), h('span', '06:00'), h('span', '12:00'), h('span', '18:00'), h('span', '24:00')), out = h('div.list'), cur = h('p.note.center');
    if (ctx.sky) { ctx.sky.used.day = true; ctx.sky.listen(ctx, k => k === 'day' && calc()); }
    const calc = () => { if (!loc) return; const day = ctx.sky ? ctx.sky.day() : (([y, m, d]) => new Date(y, m - 1, d, 12))(di.value.split('-').map(Number)), t = sunTimes(day, loc.lat, loc.lon), m0 = localMidnight(day).getTime();
      const segs = []; let prev = null, start = 0; const cls = a => a > -0.833 ? 0 : a > -6 ? 1 : a > -12 ? 2 : a > -18 ? 3 : 4, C = ['#5b8def', '#3d5bb5', '#24357a', '#141d48', '#070a1c'];
      for (let i = 0; i <= 288; i++) { const c = i === 288 ? -1 : cls(sunHorizontal(new Date(m0 + i * 300000), loc.lat, loc.lon).alt); if (c !== prev) { if (prev != null) segs.push([prev, i - start]); prev = c; start = i; } }
      bar.replaceChildren(...segs.map(([c, n]) => h('span', { style: { width: n / 288 * 100 + '%', background: C[c] } })));
      const now = new Date(); if (now - m0 >= 0 && now - m0 < 86400000) { bar.append(h('div.tl-now', { style: { left: (now - m0) / 864000 + '%' } })); const a = sunHorizontal(now, loc.lat, loc.lon).alt; cur.textContent = `Şu an: ${['Gündüz', 'Sivil alacakaranlık', 'Denizcilik alacakaranlığı', 'Astronomik alacakaranlık', 'Tam karanlık (astronomik gece)'][cls(a)]} · Güneş ${fmt(a, 1)}°`; } else cur.textContent = '';
      const R = (n, o, c) => li(n, c, h('div.mono', { style: { textAlign: 'right', fontSize: '13px' } }, h('div', `sabah ${fmtTime(o.rise)}`), h('div', `akşam ${fmtTime(o.set)}`)));
      out.replaceChildren(R('Güneş doğuş / batış', t, `Gün uzunluğu ${fmtDur(t.dayLength)}`), R('Sivil (−6°)', t.civil, 'Dışarıda yapay ışık gerekmez'), R('Denizcilik (−12°)', t.nautical, 'Ufuk çizgisi seçilemez hâle gelir'), R('Astronomik (−18°)', t.astronomical, 'Gökyüzü tamamen kararır'),
        li('Astronomik karanlık süresi', null, h('b.mono', t.astronomical.set && sunTimes(new Date(day.getTime() + 86400000), loc.lat, loc.lon).astronomical.rise ? fmtDur(sunTimes(new Date(day.getTime() + 86400000), loc.lat, loc.lon).astronomical.rise - t.astronomical.set) : 'Yok (beyaz gece)'))); };
    di.addEventListener('change', calc); ctx.every(calc, 60000);
    ctx.el.append(card(bar, lbl, cur), card(out), locationCard(ctx, v => { loc = v; calc(); }), card(ctx.sky ? null : h('label.field', h('span.field-l', 'Tarih'), h('span.field-box', di)), note('Yaz aylarında yüksek enlemlerde (ör. 48,5° K üstü) astronomik gece hiç oluşmayabilir; bu durumda “—” görünür.')));
  } },

  '11.09': { mount(ctx) { // Gök cismi koordinatları
    let loc = null; const out = h('div.list'), ti = h('input.input', { type: 'datetime-local', value: timeIn() }); let live = true;
    const calc = () => { if (!loc) return; const d = live ? new Date() : new Date(ti.value); if (live) ti.value = timeIn(d);
      out.replaceChildren(...bodies(d, loc.lat, loc.lon).map(b => { const app = b.alt + refraction(b.alt); return h('div.li', h('span', { style: { width: '12px', height: '12px', borderRadius: '50%', background: b.color, flex: 'none', boxShadow: `0 0 8px ${b.color}` } }),
        h('div.grow', h('div', b.name, h('small', { style: { marginLeft: '8px', color: app > 0 ? 'var(--good-text)' : 'var(--dim)' } }, app > 0 ? 'ufkun üstünde' : 'ufkun altında')), h('small.mono', `RA ${raStr(b.ra)} · Dec ${decStr(b.dec)}`), h('small.mono', `Yük ${fmt(app, 1)}° · Az ${fmt(b.az, 1)}° ${compass(b.az)} · ${b.distStr}`))); })); };
    ti.addEventListener('change', () => { live = false; lv.checked = false; calc(); }); const lv = h('input', { type: 'checkbox', checked: true, onchange: e => { live = e.target.checked; calc(); } });
    ctx.every(() => live && calc(), 2000);
    ctx.el.append(card(row(h('label.switch', lv, h('span.switch-track', h('span.switch-knob')), h('span', 'Canlı')), h('div.grow')), h('label.field', h('span.field-l', 'Zaman'), h('span.field-box', ti))), card(out), locationCard(ctx, v => { loc = v; calc(); }),
      card(note('RA/Dec: tarihin gerçek ekinoksuna göre görünür ekvatoral koordinatlar (Ay için yer-merkezli). Yükseklik kırılma dahildir. AB = astronomik birim (149,6 milyon km).')));
  } },

  '11.10': { mount(ctx) { // Gökyüzü zaman makinesi
    let loc = null, t = Date.now(), playing = 0; const cv = canvasBox(ctx, 1, 'sky-time'), stamp = h('div.readout.mid', { style: { textAlign: 'center' } }), info = h('p.note.center');
    const slider = h('input', { type: 'range', min: -720, max: 720, step: 1, value: 0, oninput: () => { t = Date.now() + +slider.value * 60000 * (scale === 'day' ? 1 : 60 * 24 / 60); draw(); } }); let scale = 'day';
    const seg = segmented([['day', '±12 saat'], ['month', '±12 gün']], scale, v => { scale = v; slider.value = 0; t = Date.now(); draw(); });
    function draw() { if (!loc) return; const d = new Date(t), g = cv.g, W = cv.w, H = cv.h, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 18; if (R < 20) return;
      const s = sunHorizontal(d, loc.lat, loc.lon), sa = s.alt; // sky colour from sun altitude
      const sky = sa > 0 ? ['#3b78d8', '#8cc0ff'] : sa > -6 ? ['#22356f', '#c27a5a'] : sa > -12 ? ['#121c46', '#2a2f63'] : sa > -18 ? ['#0a0f2a', '#141a3d'] : ['#04060f', '#0a0e22'];
      g.clearRect(0, 0, W, H); const grd = g.createRadialGradient(cx, cy, 0, cx, cy, R); grd.addColorStop(0, sky[0]); grd.addColorStop(1, sky[1]); g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)'; [30, 60].forEach(a => { g.beginPath(); g.arc(cx, cy, R * (90 - a) / 90, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['K', 0], ['D', 90], ['G', 180], ['B', 270]].forEach(([n, az]) => { const a = az * Math.PI / 180; g.fillText(n, cx + Math.sin(a) * (R + 10), cy - Math.cos(a) * (R + 10)); });
      // zenithal projection, viewed from below looking up: east on the right when facing north on top would be mirrored; we use map-like (east right) for intuitiveness
      const P = (alt, az) => { const r = R * (90 - alt) / 90, a = az * Math.PI / 180; return [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; };
      const B = bodies(d, loc.lat, loc.lon), up = [];
      for (const b of B) { const app = b.alt + refraction(b.alt); if (app < 0) continue; up.push(b.name); const [x, y] = P(app, b.az);
        if (b.key === 'moon') drawMoon(g, x, y, 10, b.frac, b.waxing, loc.lat < 0); else { g.shadowColor = b.color; g.shadowBlur = b.key === 'sun' ? 30 : 10; g.fillStyle = b.color; g.beginPath(); g.arc(x, y, b.r, 0, 7); g.fill(); g.shadowBlur = 0; }
        g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '11px system-ui'; g.fillText(b.name, x, y + b.r + 11); }
      stamp.textContent = d.toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      info.textContent = up.length ? `Ufkun üstünde: ${up.join(', ')}` : 'Güneş, Ay ve gezegenlerin hiçbiri ufkun üstünde değil'; }
    const play = btn('▶ Oynat', () => { if (playing) { cancelAnimationFrame(playing); playing = 0; play.textContent = '▶ Oynat'; return; } play.textContent = '❚❚ Durdur'; const step = () => { t += scale === 'day' ? 4 * 60000 : 3 * 3600000; const v = Math.round((t - Date.now()) / 60000 / (scale === 'day' ? 1 : 24)); if (v > 720) t = Date.now() - 720 * 60000 * (scale === 'day' ? 1 : 24); slider.value = Math.max(-720, Math.min(720, v)); draw(); playing = requestAnimationFrame(step); }; playing = requestAnimationFrame(step); });
    ctx.cleanup(() => cancelAnimationFrame(playing)); cv.onResize = draw;
    ctx.el.append(card(cv.wrap, stamp, info), card(seg.el, h('div.spacer'), slider, row(play, btn('Şimdi', () => { t = Date.now(); slider.value = 0; draw(); }, 'ghost'))), locationCard(ctx, v => { loc = v; draw(); }),
      card(note('Yukarıdan bakış haritası: merkez başucu, kenar ufuk, kuzey yukarıda. Güneş, Ay ve 7 gezegenin konumları seçilen anda gerçek olarak hesaplanır. Yıldızlar, doğrulanmış katalog eklenene kadar gösterilmez.')));
  } },

  '11.12': { mount(ctx) { // Işık yılı dönüştürücü
    const U = [['ly', 'Işık yılı', 9.4607304725808e15], ['pc', 'Parsek', 3.0856775814913673e16], ['au', 'Astronomik birim', 1.495978707e11], ['km', 'Kilometre', 1e3], ['lm', 'Işık dakikası', 1.798754748e10], ['ls', 'Işık saniyesi', 2.99792458e8], ['kpc', 'Kiloparsek', 3.0856775814913673e19], ['Mpc', 'Megaparsek', 3.0856775814913673e22]];
    const S = ctx.store; let from = S.get('from', 'ly'); const v = field('Değer', { value: S.get('v', '4.2465') }), source = select('Birim',U.map(u => [u[0],u[1]]),from,x => { from=x; calc(); });
    const out = h('div.list'), extra = h('div.list');
    const change = (value,unit) => { v.value = String(value); source.value = from = unit; calc(); };
    const sci = x => Math.abs(x) >= 1e9 || (Math.abs(x) < 1e-3 && x) ? x.toExponential(4).replace(/0+e/, 'e').replace('.e', 'e').replace('.', ',').replace('e+', ' × 10^').replace('e-', ' × 10^−') : fmt(x, 6);
    const calc = () => { const n = num(v.value);
      S.set('v', v.value); S.set('from',from);
      if (!Number.isFinite(n)) { out.replaceChildren(note('Sayı gir.')); extra.replaceChildren(); return; }
      const m = n * U.find(u => u[0] === from)[2];
      const results = U.filter(u => u[0] !== from).map(([key,name,scale]) => {
        const result = m / scale;
        return h('button.li.unit-row',{type:'button',onclick:() => change(+result.toPrecision(8),key)},
          h('span.grow',name),h('span.mono',sci(result)));
      });
      out.replaceChildren(...results.slice(0,3));
      extra.replaceChildren(...results.slice(3),
        li('Işığın bu yolu alma süresi', null, h('b.mono', (() => { const s = m / 2.99792458e8; return s < 60 ? `${fmt(s, 2)} sn` : s < 3600 ? `${fmt(s / 60, 2)} dk` : s < 86400 * 365.25 ? `${fmt(s / 3600, 2)} sa` : `${sci(s / 31557600)} yıl`; })())),
        li('Yolcu uçağıyla (900 km/sa)', null, h('b.mono', `${sci(m / 1000 / 900 / 8766)} yıl`)), li('Voyager 1 hızıyla (17 km/sn)', null, h('b.mono', `${sci(m / 1000 / 17 / 31557600)} yıl`))); };
    v.input.addEventListener('input', calc); calc();
    const ex = [['Proxima Centauri', 4.2465, 'ly'], ['Sirius', 8.6, 'ly'], ['Güneş', 1, 'au'], ['Samanyolu merkezi', 26000, 'ly'], ['Andromeda Galaksisi', 2.5e6, 'ly'], ['Ay', 384400, 'km']];
    ctx.el.append(card(grid(2,source.el,v.el)), card(out), ctx.extra('Diğer birimler ve yolculuk süreleri',extra), ctx.extra('Örnekler', h('div.row', { style: { flexWrap: 'wrap' } }, ex.map(([n, x, u]) => btn(n, () => { change(x,u); }, 'ghost')))),
      card(note('Tanımlar: 1 AB = 149 597 870 700 m (IAU 2012), 1 ışık yılı = Jülyen yılında ışığın aldığı yol, 1 parsek = 648 000/π AB. Örnek uzaklıklar yaklaşıktır.')));
  } },
};
void sun; void moon; void moonInfo; void toast;
