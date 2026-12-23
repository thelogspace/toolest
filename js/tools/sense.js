// 02 Measure, the harder three: AR distance (WebXR), pressure ↔ altitude (standard atmosphere, offline),
// magnetic field (WMM2025 model + the live sensor where the browser exposes one).
import { h, card, row, btn, readout, stat, segmented, note, css, fmt, canvasBox, gate, errorText, requestMotion, toast, num, getPosition, field, grid, startTab, measInfo } from '../ui.js';
import { geoWatch } from './metric.js';
import { placeChip } from './stars.js';
import { magField, decimalYear } from '../lib/wmm.js';

css('sense', `
.baro-card{display:flex;flex-direction:column;gap:10px}
.baro-card .cv-wrap{flex:1 1 auto;min-height:110px;aspect-ratio:auto!important}
.baro-in{display:flex;gap:10px;align-items:flex-end}.baro-in .field{flex:1}.baro-in .btn{flex:0 0 auto;min-height:50px;font-size:15px;padding:0 14px}
.baro-out{text-align:center}.baro-gps{display:flex;flex-direction:column;gap:10px;text-align:center}.baro-gps[hidden]{display:none}.baro-out .readout{margin:0}
.baro-card .stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.baro-card .stat{padding:6px 10px}.baro-card .stat-v{font-size:15px}
@media (max-height:700px){.baro-card .cv-wrap{display:none}.baro-card:has(~ details[open]) .stat-grid{display:none}.baro-card .readout.big .ro-v{font-size:44px}}
@media (max-height:900px){.baro-card:has(~ details[open]) .cv-wrap{display:none}}
@media (orientation:landscape) and (max-height:560px){.baro-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);grid-template-rows:auto auto minmax(0,1fr);column-gap:16px;row-gap:8px}.baro-card>*{grid-column:1;align-self:start}.baro-card .stat-grid .stat:nth-child(n+3){display:none}.baro-out{align-self:center!important}.baro-card .stat-grid{grid-column:2;grid-row:1}.baro-card .cv-wrap{grid-column:2;grid-row:2/-1;height:100%;min-height:0;display:block!important}.baro-card:has(~ details[open]) .cv-wrap{display:none!important}.tv-scroll.fit .tool-body>.baro-card:has(~ details[open]){flex:none}.baro-card .stat-l{font-size:10.5px}.baro-card .stat-v{font-size:14px}}
.baro-trend{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--muted)}
.baro-trend b{font-size:22px;color:var(--ink)}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px}
.stat-grid .stat{background:var(--fill2);border-radius:12px;padding:8px 10px}
.mag-live{display:grid;gap:8px}
.ar-ov{position:fixed;inset:0;pointer-events:none;font-family:var(--font);color:#fff}
.ar-ov .ar-top{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 16px);text-align:center;text-shadow:0 2px 8px rgba(0,0,0,.6)}
.ar-ov .ar-top b{display:block;font:700 46px/1.05 var(--mono)}.ar-ov .ar-top small{font-size:15px;opacity:.9}
.ar-ov .ar-bot{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;gap:10px;pointer-events:auto}
.ar-ov .ar-bot button{flex:1;min-height:56px;border-radius:18px;border:0;font:600 17px var(--font);background:rgba(28,28,30,.78);color:#fff;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
.ar-ov .ar-bot button.primary{background:#FFD60A;color:#000}
.ar-hint{position:absolute;left:0;right:0;top:50%;text-align:center;font-size:15px;text-shadow:0 2px 8px rgba(0,0,0,.7);transform:translateY(48px)}
`);

// ——— pressure ↔ altitude (International Standard Atmosphere), all on the device ———
const UNITS = { hPa: [1, 1, 'hPa'], mmHg: [0.750061683, 1, 'mmHg'], inHg: [0.0295299831, 2, 'inHg'], kPa: [0.1, 2, 'kPa'] };
const EXP = 5.25588, L = 0.0065;                       // ISA troposphere lapse rate (K/m) and g·M/(R·L)
// altitude from pressure, with the sea-level pressure (QNH) and the air temperature at that height (hypsometric form)
const altFrom = (p, qnh, tC) => ((Math.pow(qnh / p, 1 / EXP) - 1) * (tC + 273.15)) / L;
const pressFrom = (hm, qnh) => qnh * Math.pow(1 - L * hm / 288.15, EXP);              // standard atmosphere (chart)
const pressAt = (hm, qnh, tC) => qnh * Math.pow(1 - L * hm / (tC + L * hm + 273.15), EXP); // inverse of seaLevel / altFrom
const seaLevel = (p, hm, tC) => p * Math.pow(1 - L * hm / (tC + L * hm + 273.15), -EXP);
const boiling = p => { const mm = p * 0.750061683; return 1730.63 / (8.07131 - Math.log10(mm)) - 233.426; };   // Antoine, water 1–100 °C
const density = (p, tC) => p * 100 / (287.058 * (tC + 273.15));
const PEAKS = [['Ankara', 938], ['Erzurum', 1758], ['Uludağ', 2543], ['Erciyes', 3917], ['Ağrı Dağı', 5137], ['Everest', 8849]];

export default {
  '02.08': { mount(ctx) { // İrtifa ve basınç: the GPS altitude (measured by satellites) and the altitude worked out
    // from air pressure (an estimate from the standard atmosphere) are separate tabs and never mixed.
    ctx.fit = true;
    const S = ctx.store; let unit = S.get('unit', 'hPa'), mode = startTab(S, 'mode', 'p2h', ['gps', 'p2h', 'h2p']);
    const toU = v => v * UNITS[unit][0], fromU = v => v / UNITS[unit][0], fu = v => fmt(toU(v), UNITS[unit][1]);
    const inp = (lab, key, def, suf) => { const f = field(lab, { value: S.get(key, def) }, suf); f.input.addEventListener('input', () => { S.set(key, f.input.value); calc(); }); f.input.addEventListener('change', () => { S.set(key, f.input.value); calc(); });
      return { el: f.el, i: f.input, sfx: f.el.querySelector('.field-u') }; };
    const pIn = inp('Ölçülen basınç', 'p', '1013.25', unit), hIn = inp('Yükseklik', 'h', '0', 'm'), qIn = inp('Deniz seviyesi basıncı', 'q', '1013.25', unit), tIn = inp('Sıcaklık', 't', '15', '°C');
    const big = readout('—', '', 'big'), cap = h('div.label.center');
    const s1 = stat('Deniz seviyesine indirgenmiş'), s2 = stat('Suyun kaynama noktası'), s3 = stat('Hava yoğunluğu'), s4 = stat('Oksijen (deniz seviyesine göre)');
    const cv = canvasBox(ctx, .5, '', 2);
    const gps = btn('GPS', async () => { try { const p = await getPosition({ maximumAge: 0 }); if (p.coords.altitude == null) throw new Error('Bu cihaz GPS yüksekliği vermiyor.'); hIn.i.value = Math.round(p.coords.altitude); S.set('h', hIn.i.value); calc(); ctx.fb.success(); toast(`GPS yüksekliği ±${Math.round(p.coords.altitudeAccuracy || 0) || '?'} m`); } catch (e) { toast(errorText(e)); ctx.fb.error(); } }, 'ghost');
    ctx.currentTab = () => ({tab:mode,label:({gps:'GPS rakımı',p2h:'Basınçtan',h2p:'Basınç tahmini'})[mode]});
    const seg = segmented([['gps', 'GPS rakımı'], ['p2h', 'Basınçtan'], ['h2p', 'Basınç tahmini']], mode, v => { mode = v; S.set('mode', v); layout(); calc(); });
    // GPS: the satellites' own altitude, started only when this tab is first shown (the browser asks once)
    const gAlt = readout('—', 'm', 'huge'), gAcc = stat('Dikey doğruluk'), gN = stat('Örnek sayısı'), gLo = stat('En düşük'), gHi = stat('En yüksek');
    const gBox = h('div.baro-gps', h('div.label.center', 'GPS İLE ÖLÇÜLEN RAKIM'), gAlt.el, h('div.stat-grid', gAcc.el, gN.el, gLo.el, gHi.el),
      h('p.note.center.keep', 'Uydulardan ölçülür; basınçtan hesaplanmaz. Tipik belirsizlik ±10–30 m.'));
    let gOn = false, lo = Infinity, hi = -Infinity, n = 0, gLast = null;
    const mi = measInfo(ctx);
    const miMode = () => mi.set(mode === 'gps' ? {
      src: 'GPS / konum servisi: uydulardan ölçülen rakım', unit: 'Metre (m)', short: `GPS · m · ${gAccV != null ? '±' + gAccV + ' m' : '±10–30 m'}`,
      cal: 'Kullanıcı ayarı yok. Bazı cihazlar (çoğu Android) rakımı WGS-84 elipsoidine göre verir; Türkiye’de bu, deniz seviyesinden ≈ 30–40 m yüksek görünebilir.',
      acc: `Dikey doğruluk${gAccV != null ? ` şu an ±${gAccV} m (cihazın bildirdiği)` : ' tipik ±10–30 m'}; açık gökyüzünde ve birkaç dakika bekleyince iyileşir. Kapalı alanda büyür.`,
    } : {
      src: mode === 'p2h' ? 'Elle girilen basınç + Uluslararası Standart Atmosfer modeli' : 'Girilen yükseklik + Uluslararası Standart Atmosfer modeli',
      unit: mode === 'p2h' ? 'Metre (m)' : `${unit} (basınç)`, short: `Hesap (ISA) · ${mode === 'p2h' ? 'm · 1 hPa ≈ 8 m' : unit + ' · ±%3'}`,
      sensor: 'Tarayıcılar telefonun basınç sensörünü web uygulamalarına açmaz; değer elle girilir.',
      cal: `Deniz seviyesi basıncı ${qIn.i.value || '—'} ${unit}${Math.abs(fromU(num(qIn.i.value)) - 1013.25) < .01 ? ' (standart değer; o günün değeri girilmedi)' : ' (girilen)'} · sıcaklık ${tIn.i.value || '—'} °C`,
      acc: mode === 'p2h' ? 'Basınçtaki 1 hPa hata ≈ 8 m. Deniz seviyesi basıncı (hava raporundaki QNH) bilinmezse günlük hava değişimi sonucu ±100 m kaydırabilir.' : 'Modelin verdiği değerdir; gerçek basınç havaya göre ±%2–3 değişir.',
    });
    let gAccV = null;
    const gpsStart = () => { if (gOn) return; gOn = true; gBox.append(geoWatch(ctx, p => {
      const a = p.coords.altitude; if (a == null) { gAlt.set('—'); gAcc.set('Cihaz rakım vermiyor'); return; }
      n++; lo = Math.min(lo, a); hi = Math.max(hi, a); gLast = a; gAlt.set(fmt(a, 0)); gAccV = p.coords.altitudeAccuracy != null ? Math.round(p.coords.altitudeAccuracy) : null; if (mode === 'gps') miMode(); gAcc.set(p.coords.altitudeAccuracy != null ? `±${Math.round(p.coords.altitudeAccuracy)} m` : 'bilinmiyor'); gLo.set(fmt(lo, 0) + ' m'); gHi.set(fmt(hi, 0) + ' m'); gN.set(n);
    }, null, mi)); };
    const useg = segmented(Object.keys(UNITS).map(k => [k, k]), unit, v => {
      const p = num(pIn.i.value), q = num(qIn.i.value); const P = Number.isFinite(p) ? fromU(p) : null, Q = Number.isFinite(q) ? fromU(q) : null;
      unit = v; S.set('unit', v); if (P != null) pIn.i.value = +toU(P).toFixed(UNITS[unit][1] + 1); if (Q != null) qIn.i.value = +toU(Q).toFixed(UNITS[unit][1] + 1);
      S.set('p', pIn.i.value); S.set('q', qIn.i.value); pIn.sfx.textContent = qIn.sfx.textContent = unit; calc(); });
    const primary = h('div.baro-in'), out = h('div.baro-out', cap, big.el), sg = h('div.stat-grid', s1.el, s2.el, s3.el, s4.el);
    const layout = () => {
      const g = mode === 'gps'; if (g) gpsStart(); miMode();
      if (!g) mi.set({ sensor: 'Tarayıcılar telefonun basınç sensörünü web uygulamalarına açmaz; değer elle girilir.' });
      gBox.hidden = !g; for (const e of [primary, out, cv.wrap, sg, ctx.el.querySelector('details.fold')]) if (e) e.hidden = g;
      if (!g) primary.replaceChildren(...(mode === 'p2h' ? [pIn.el] : [hIn.el, gps]));
    };
    let cur = null;
    function calc() {
      const q = fromU(num(qIn.i.value)), t = num(tIn.i.value);
      if (!(q > 300 && q < 1100) || !Number.isFinite(t)) { big.set('—'); cap.textContent = 'Değerleri kontrol et'; cur = null; draw(); return; }
      let p, hm;
      if (mode === 'gps') { cur = null; return; }
      if (mode === 'p2h') { p = fromU(num(pIn.i.value)); if (!(p > 100 && p < 1100)) { big.set('—'); cur = null; draw(); return; } hm = altFrom(p, q, t); big.set(fmt(hm, 0), 'm'); cap.textContent = 'BASINÇTAN HESAPLANAN TAHMİNİ RAKIM'; }
      else { hm = num(hIn.i.value); if (!(hm > -500 && hm < 11000)) { big.set('—'); cur = null; draw(); return; } p = pressAt(hm, q, t); big.set(fu(p), unit); cap.textContent = 'BEKLENEN BASINÇ'; }
      cur = { p, hm }; miMode(); mi.stamp();
      s1.set(`${fu(seaLevel(p, hm, t))} ${unit}`); s2.set(`${fmt(boiling(p), 1)} °C`); s3.set(`${fmt(density(p, t), 3)} kg/m³`); s4.set(`%${fmt(p / 1013.25 * 100, 0)}`);
      draw();
    }
    function draw() {
      const g = cv.g, W = cv.w, H = cv.h; if (!W) return; g.clearRect(0, 0, W, H);
      const q = fromU(num(qIn.i.value)) || 1013.25, top = 9500, x = p => 46 + (p - 250) / (q + 20 - 250) * (W - 60), y = m => 10 + (1 - m / top) * (H - 30);
      const css_ = getComputedStyle(cv.wrap), acc = css_.getPropertyValue('--accent').trim() || '#0A84FF', ink = css_.getPropertyValue('--muted').trim() || 'rgba(255,255,255,.6)', line = css_.getPropertyValue('--line').trim() || 'rgba(255,255,255,.1)';
      g.font = '10px system-ui'; g.fillStyle = ink; g.strokeStyle = line; g.lineWidth = 1; g.textAlign = 'right'; g.textBaseline = 'middle';
      for (let m = 0; m <= 9000; m += 3000) { g.beginPath(); g.moveTo(46, y(m)); g.lineTo(W - 8, y(m)); g.stroke(); g.fillText(`${m / 1000} km`, 40, y(m)); }
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (const p of [300, 500, 700, 900]) if (p < q) g.fillText(fu(p), x(p), H - 4);
      g.strokeStyle = acc; g.lineWidth = 2; g.beginPath(); for (let m = 0; m <= top; m += 100) { const p = pressFrom(m, q); m ? g.lineTo(x(p), y(m)) : g.moveTo(x(p), y(m)); } g.stroke();
      g.textAlign = 'left'; g.textBaseline = 'middle';
      for (const [n, m] of PEAKS) { const px = x(pressFrom(m, q)), py = y(m); g.fillStyle = ink; g.beginPath(); g.arc(px, py, 2.2, 0, 7); g.fill(); g.fillText(n, px + 6, py); }
      if (cur) { const px = x(cur.p), py = y(Math.max(0, Math.min(top, cur.hm))); g.fillStyle = acc; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill(); }
    }
    cv.onResize = draw;
    const main = card(seg.el, gBox, primary, out, cv.wrap, sg, mi.el); main.classList.add('baro-card', 'grow');
    ctx.el.append(main, h('details.card.fold', h('summary', h('span', 'Hava koşulları'), h('small', 'deniz seviyesi basıncı, sıcaklık, birim')), grid(2, qIn.el, tIn.el), h('div.spacer'), useg.el),
      card(note('Tarayıcılar telefonun basınç sensörünü web uygulamalarına açmaz; bu yüzden basıncı bir saatten, telefonun kendi uygulamasından ya da bir barometreden okuyup buraya yaz. Hesap Uluslararası Standart Atmosfer modeline (troposfer, 11 km’ye kadar) dayanır: yükseklik, deniz seviyesi basıncı (hava raporlarındaki QNH) ve havanın sıcaklığıyla düzeltilir. Deniz seviyesi basıncını bilmiyorsan 1013,25 hPa bırak; günlük hava değişimi yüksekliği ±100 m kadar etkileyebilir. Kaynama noktası Antoine denklemiyle, hava yoğunluğu kuru hava için hesaplanır. Hiçbir veri cihazdan çıkmaz.')));
    layout(); calc();
    ctx.share = () => mode === 'gps' ? gLast != null && ({ value: fmt(gLast, 0), unit: 'm', sub: 'GPS rakımı', rows: [['Dikey doğruluk', gAcc.el.lastChild.textContent]] }) : cur && ({ value: big.el.firstChild.textContent, unit: mode === 'p2h' ? 'm' : unit, sub: cap.textContent, rows: [[s1.el.firstChild.textContent, s1.el.lastChild.textContent], [s2.el.firstChild.textContent, s2.el.lastChild.textContent]], image: cv.c });
  } },

  '02.12': { mount(ctx) { // Manyetik alan ölçümü
    const place = placeChip(ctx, () => model());
    const F = readout('—', 'µT', 'huge'), sub = h('p.note.center');
    const decl = stat('Sapma'), incl = stat('Eğim'), Hh = stat('Yatay'), Z = stat('Düşey'), dD = stat('Yıllık değişim'), north = stat('Gerçek kuzey');
    let exp = null, liveOn = false;
    const mi = measInfo(ctx, { src: 'WMM2025 modeli (NOAA/BGS) seçilen konum için; varsa canlı manyetometre', unit: 'Mikrotesla (µT) ve derece (°)', short: 'WMM2025 modeli · µT · ±0,5 µT',
      sensor: 'Manyetometre: denetleniyor…', cal: 'Model kalibrasyon gerektirmez (2025–2030 için geçerli). Canlı sensörün kalibrasyonu cihazındır.',
      acc: 'Model: ana alan için ≈ ±0,5 µT ve sapma ±0,5°; yerel kayaçlar ve binalar gerçek değeri birkaç µT – onlarca µT saptırabilir. Canlı sensör: ±1–2 µT gürültü, cihaz içi parazit dahil.' });
    function model() {
      const loc = place.get(), y = decimalYear(new Date()), m = magField(loc.lat, loc.lon, 0, y), m1 = magField(loc.lat, loc.lon, 0, y + 1);
      exp = m; mi.stamp();
      F.set(fmt(m.F / 1000, 1), 'µT');
      sub.textContent = `Dünya’nın ana manyetik alanı, ${fmt(loc.lat, 2)}°, ${fmt(loc.lon, 2)}° için (WMM2025 modeli).`;
      decl.set(`${fmt(Math.abs(m.decl), 1)}° ${m.decl >= 0 ? 'doğu' : 'batı'}`); incl.set(`${fmt(m.incl, 1)}° ${m.incl >= 0 ? 'aşağı' : 'yukarı'}`);
      Hh.set(`${fmt(m.H / 1000, 1)} µT`); Z.set(`${fmt(m.Z / 1000, 1)} µT`);
      const ch = (m1.decl - m.decl) * 60; dD.set(`${ch >= 0 ? '+' : ''}${fmt(ch, 1)}′ / yıl`);
      north.set(`${fmt(Math.abs(m.decl), 1)}° ${m.decl >= 0 ? 'solda' : 'sağda'}`);   // on the compass: true north is this far from the needle
      sub.textContent += ` Pusulada gerçek kuzey, iğnenin ${fmt(Math.abs(m.decl), 1)}° ${m.decl >= 0 ? 'solundadır (doğu sapma)' : 'sağındadır (batı sapma)'}.`;
    }
    // live sensor (Generic Sensor API). Chrome ships it behind a flag, so most browsers will say no, honestly.
    const live = h('div.mag-live'), liveRead = readout('—', 'µT', 'mid'), dev = h('p.note.center');
    const startLive = async () => {
      if (!('Magnetometer' in window)) throw Object.assign(new Error('Bu tarayıcı ham manyetometre verisini sitelere açmıyor (Chrome’da “Generic Sensor Extra Classes” ayarı gerekir; Safari’de yok). Model değerleri yine de geçerlidir.'), { name: 'Unsupported' });
      try { const p = await navigator.permissions.query({ name: 'magnetometer' }); if (p.state === 'denied') throw Object.assign(new Error('denied'), { name: 'NotAllowedError' }); } catch (e) { if (e.name === 'NotAllowedError') throw e; }
      const s = new window.Magnetometer({ frequency: 10 }); let sm = null;
      s.addEventListener('reading', () => {
        const b = Math.hypot(s.x, s.y, s.z); sm = sm == null ? b : sm + (b - sm) * .2; liveRead.set(fmt(sm, 1), 'µT'); mi.sample(sm,'µT','Manyetometre'); mi.stamp();
        if (!liveOn) { liveOn = true; mi.set({ sensor: 'Manyetometre: var · canlı ölçüm 10 ölçüm/sn', short: 'Manyetometre + WMM2025 · µT' }); }
        if (exp) { const d = sm - exp.F / 1000; dev.textContent = Math.abs(d) > 25 ? `Beklenenden ${fmt(Math.abs(d), 0)} µT ${d > 0 ? 'güçlü' : 'zayıf'}: yakında mıknatıs, metal ya da elektronik var.` : 'Ölçüm, bölgenin doğal alanıyla uyumlu.'; }
      });
      s.addEventListener('error', e => { dev.textContent = errorText(e.error || e); });
      s.start(); ctx.cleanup(() => s.stop());
      live.replaceChildren(liveRead.el, dev);
    };
    // starts on arrival: most browsers do not expose the magnetometer, and then they say so here
    const liveMsg = h('p.note'); live.append(liveMsg); startLive().catch(e => { liveMsg.textContent = errorText(e); mi.set({ sensor: 'Manyetometre: bu tarayıcı ham veriyi sitelere açmıyor; yalnızca model değerleri gösteriliyor' }); });
    F.el.style.marginBottom = '14px';
    ctx.el.append(card(h('div.row', place.el), h('div.label.source-label','MODEL TAHMİNİ · WMM2025'), F.el, sub, h('div.stat-grid', decl.el, incl.el, Hh.el, Z.el, dD.el, north.el), mi.el), card(h('div.label', 'CANLI ÖLÇÜM'), live),
      card(note('Model: NOAA/BGS World Magnetic Model 2025 (2025–2030 için geçerli; NOAA test değerleriyle doğrulandı). Yerel kayaçlar, binalar ve elektronik cihazlar gerçek değeri birkaç µT ile onlarca µT arasında saptırabilir.')));
    model();
    ctx.share = () => exp && ({ value: fmt(exp.F / 1000, 1), unit: 'µT', sub: 'Manyetik alan (WMM2025)', rows: [['Sapma', decl.el.lastChild.textContent], ['Eğim', incl.el.lastChild.textContent]] });
  } },

  '02.05': { mount(ctx) { // AR mesafe ölçümü
    const out = readout('—', '', 'mid'), list = h('div.list'), status = note(''), resCard = card(out.el, list); resCard.hidden = true;
    const can = !!(navigator.xr && navigator.xr.isSessionSupported);
    const g = gate({ title: 'Artırılmış gerçeklikle ölç', text: 'Kamerayı zemine ya da bir yüzeye tut, beliren halkayı ölçmek istediğin noktaya getir ve dokun. İkinci dokunuşta iki nokta arasındaki gerçek mesafe ölçülür.', button: 'AR’ı başlat',
      unsupported: can ? null : 'Bu tarayıcı WebXR desteklemiyor. Android’de güncel Chrome ve “Google Play Hizmetleri (AR)” gerekir; iPhone’da Safari web AR’yi desteklemiyor.', run: () => startAR(), auto: false });
    const fallback = h('a.btn', {href:'#/t/02.01'}, 'Kısa mesafeler için cetveli aç');
    if (!can) g.append(fallback);
    if (can) navigator.xr.isSessionSupported('immersive-ar').then(ok => { if (!ok) { g.querySelector('button')?.remove(); g.append(h('p.note.warn', 'Bu cihazda AR oturumu açılamıyor (ARCore yok ya da tarayıcı izin vermiyor).'),fallback); } }).catch(() => g.append(fallback));
    const results = []; const show = () => { list.replaceChildren(...results.slice(-8).reverse().map((d, i) => h('div.li', h('div.grow', h('div', `Ölçüm ${results.length - i}`)), h('b.mono', fmtLen(d))))); resCard.hidden = !results.length; if (results.length) out.set(fmtLen(results[results.length - 1])); };
    async function startAR() {
      const ov = h('div.ar-ov'), top = h('div.ar-top', h('b', '—'), h('small', 'Yüzey aranıyor… telefonu yavaşça gezdir')), hintEl = h('div.ar-hint', '');
      const undo = h('button', { type: 'button' }, 'Geri al'), done = h('button.primary', { type: 'button' }, 'Bitti');
      const bar = h('div.ar-bot', undo, done); bar.addEventListener('beforexrselect', e => e.preventDefault());
      ov.append(top, hintEl, bar); document.body.append(ov);
      const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { xrCompatible: true, alpha: true });
      let session;
      try { session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ov } }); }
      catch (e) { ov.remove(); throw e; }
      await gl.makeXRCompatible?.();
      session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl) });
      const ref = await session.requestReferenceSpace('local'), viewer = await session.requestReferenceSpace('viewer');
      const hts = await session.requestHitTestSource({ space: viewer });
      // tiny line/point renderer
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec3 p;uniform mat4 P,V;uniform float s;void main(){gl_Position=P*V*vec4(p,1.);gl_PointSize=s;}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}'));
      gl.linkProgram(prog); const loc = n => gl.getUniformLocation(prog, n), aP = gl.getAttribLocation(prog, 'p'), buf = gl.createBuffer();
      const pts = []; let reticle = null, closed = false;
      const draw = (arr, mode, color, size = 1) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0); gl.uniform4fv(loc('c'), color); gl.uniform1f(loc('s'), size); gl.drawArrays(mode, 0, arr.length / 3); };
      const ring = (p, r) => { const a = []; for (let i = 0; i <= 32; i++) { const t = i / 32 * Math.PI * 2; a.push(p[0] + Math.cos(t) * r, p[1], p[2] + Math.sin(t) * r); } return a; };
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const label = () => {
        const b = top.firstChild, s = top.lastChild;
        if (pts.length % 2 === 1 && reticle) { b.textContent = fmtLen(dist(pts[pts.length - 1], reticle)); s.textContent = 'İkinci noktaya getir ve dokun'; }
        else if (results.length) { b.textContent = fmtLen(results[results.length - 1]); s.textContent = reticle ? 'Yeni ölçüm için dokun' : 'Yüzey aranıyor…'; }
        else { b.textContent = '—'; s.textContent = reticle ? 'Başlangıç noktasına dokun' : 'Yüzey aranıyor… telefonu yavaşça gezdir'; }
      };
      session.addEventListener('select', () => {
        if (!reticle) return; pts.push(reticle.slice()); ctx.fb.tick(true);
        if (pts.length % 2 === 0) { results.push(dist(pts[pts.length - 2], pts[pts.length - 1])); mi.sample(results.at(-1),'m','AR mesafe',0); show(); ctx.fb.success(); mi.stamp(); }
        label();
      });
      undo.onclick = e => { e.stopPropagation(); if (pts.length % 2 === 0 && pts.length) results.pop(); pts.pop(); show(); label(); };
      done.onclick = e => { e.stopPropagation(); session.end(); };
      session.addEventListener('end', () => { closed = true; ov.remove(); status.textContent = results.length ? '' : 'AR oturumu kapandı.'; });
      ctx.cleanup(() => { if (!closed) session.end().catch(() => {}); });
      const frameCb = (t, fr) => {
        if (closed) return; session.requestAnimationFrame(frameCb);
        const pose = fr.getViewerPose(ref); const layer = session.renderState.baseLayer;
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const hit = fr.getHitTestResults(hts)[0]; const hp = hit && hit.getPose(ref);
        reticle = hp ? [hp.transform.position.x, hp.transform.position.y, hp.transform.position.z] : null;
        if (!pose) return;
        gl.useProgram(prog);
        for (const view of pose.views) {
          const vp = layer.getViewport(view); gl.viewport(vp.x, vp.y, vp.width, vp.height);
          gl.uniformMatrix4fv(loc('P'), false, view.projectionMatrix); gl.uniformMatrix4fv(loc('V'), false, view.transform.inverse.matrix);
          if (reticle) draw(ring(reticle, .05), gl.LINE_STRIP, [1, .84, .04, 1]);
          const lines = []; for (let i = 0; i + 1 < pts.length; i += 2) lines.push(...pts[i], ...pts[i + 1]);
          if (pts.length % 2 === 1 && reticle) lines.push(...pts[pts.length - 1], ...reticle);
          if (lines.length) draw(lines, gl.LINES, [1, 1, 1, 1]);
          if (pts.length) draw(pts.flat(), gl.POINTS, [1, .84, .04, 1], 14);
        }
        label();
      };
      session.requestAnimationFrame(frameCb);
    }
    const mi = measInfo(ctx, { src: 'Kamera ve hareket sensörleriyle AR takibi (WebXR hit-test, ARCore)', unit: 'Santimetre ve metre', short: 'AR takibi · cm/m · ±1–3 cm',
      sensor: !can ? 'Bu tarayıcı WebXR sunmuyor (iPhone Safari desteklemez)' : 'WebXR var; AR oturumu ARCore ister',
      cal: 'Kullanıcı ayarı yok; ölçek, kameranın hareketinden ve sensörlerden kendiliğinden bulunur.',
      acc: 'İyi ışıkta ve desenli yüzeyde ≈ ±1–3 cm (1 m’de); uzak noktalarda, parlak, düz renkli ya da hareketli yüzeylerde sapma artar.' });
    if (can) navigator.xr.isSessionSupported('immersive-ar').then(ok => mi.set({ sensor: ok ? 'WebXR ve AR oturumu destekleniyor' : 'WebXR var ama bu cihazda AR oturumu açılamıyor (ARCore yok)' })).catch(() => {});
    ctx.el.append(resCard, g, mi.el, status, card(note('Mesafeler telefonun AR takibiyle (ARCore) ölçülür; iyi ışıkta ve dokulu yüzeylerde birkaç santimetre doğrulukla çalışır. Parlak, düz renkli ya da hareketli yüzeylerde sapma artar.')));
    ctx.share = () => results.length && ({ value: fmtLen(results[results.length - 1]), sub: 'AR mesafe ölçümü', rows: results.slice(-4).map((d, i) => [`Ölçüm ${i + 1}`, fmtLen(d)]) });
  } },
};
const fmtLen = m => m < 1 ? `${fmt(m * 100, 1)} cm` : `${fmt(m, 2)} m`;
