// 12 Voyager — solar system & space science. Physical data: NASA Planetary Fact Sheets (nssdc.gsfc.nasa.gov).
import { pageResults } from '../ui.js';
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, toast, locationCard, canvasBox, num, list, li, select } from '../ui.js';
import { helio, PLANETS, sunTimes, moonTimes, moonIllumination, moonPhases, PHASE_NAMES, PHASE_ICONS, sun, planetHorizontal, moonHorizontal, sunHorizontal, fmtTime, fmtDate, fmtDur, compass, localMidnight, moon } from '../lib/astro.js';
import { drawMoon } from '../lib/sky.js';

// NASA fact sheet values. diameter km, mass 10^24 kg, gravity m/s², escape km/s, rotation h (sidereal, − = retrograde), day h (solar), a 10^6 km, period d, mean temp °C
const BODIES = [
  { k: 'sun', n: 'Güneş', c: '#ffd36b', d: 1392700, m: 1988500, g: 274, v: 617.6, rot: 609.12, day: null, a: null, p: null, t: 5505, info: 'G2V türü anakol yıldızı. Güneş Sistemi kütlesinin %99,86’sı.' },
  { k: 'mercury', n: 'Merkür', c: '#b9b2a8', d: 4879, m: 0.330, g: 3.7, v: 4.3, rot: 1407.6, day: 4222.6, a: 57.9, p: 88.0, t: 167, info: 'En küçük gezegen. Atmosferi yok denecek kadar ince; gece-gündüz farkı 600 °C’yi aşar.' },
  { k: 'venus', n: 'Venüs', c: '#f3d9a4', d: 12104, m: 4.87, g: 8.9, v: 10.4, rot: -5832.5, day: 2802.0, a: 108.2, p: 224.7, t: 464, info: 'Yoğun CO₂ atmosferi nedeniyle en sıcak gezegen. Ters yönde döner.' },
  { k: 'earth', n: 'Dünya', c: '#6fb3ff', d: 12756, m: 5.97, g: 9.8, v: 11.2, rot: 23.9, day: 24.0, a: 149.6, p: 365.2, t: 15, info: 'Yüzeyinde sıvı su ve bilinen yaşam barındıran tek gezegen.' },
  { k: 'moon', n: 'Ay', c: '#d9d4c3', d: 3475, m: 0.073, g: 1.62, v: 2.4, rot: 655.7, day: 708.7, a: 0.384, p: 27.3, t: -20, info: 'Dünya’nın tek doğal uydusu. Gelgit kilitlidir; hep aynı yüzü bize döner.', moon: true },
  { k: 'mars', n: 'Mars', c: '#ff8a5c', d: 6792, m: 0.642, g: 3.7, v: 5.0, rot: 24.6, day: 24.7, a: 228.0, p: 687.0, t: -65, info: 'Demir oksit tozu nedeniyle kızıl. Güneş Sistemi’nin en yüksek yanardağı Olympus Mons buradadır.' },
  { k: 'jupiter', n: 'Jüpiter', c: '#e8c39e', d: 142984, m: 1898, g: 23.1, v: 59.5, rot: 9.9, day: 9.9, a: 778.5, p: 4331, t: -110, info: 'En büyük gezegen; kütlesi diğer tüm gezegenlerin toplamının 2,5 katı. Büyük Kırmızı Leke dev bir fırtınadır.' },
  { k: 'saturn', n: 'Satürn', c: '#f0dca0', d: 120536, m: 568, g: 9.0, v: 35.5, rot: 10.7, day: 10.7, a: 1432.0, p: 10747, t: -140, info: 'Belirgin halka sistemiyle bilinir. Ortalama yoğunluğu sudan düşüktür.' },
  { k: 'uranus', n: 'Uranüs', c: '#9be7f0', d: 51118, m: 86.8, g: 8.7, v: 21.3, rot: -17.2, day: 17.2, a: 2867.0, p: 30589, t: -195, info: 'Dönme ekseni yaklaşık 98° eğik; yörüngesinde “yan yatmış” ilerler.' },
  { k: 'neptune', n: 'Neptün', c: '#7aa2ff', d: 49528, m: 102, g: 11.0, v: 23.5, rot: 16.1, day: 16.1, a: 4515.0, p: 59800, t: -200, info: 'Güneş Sistemi’nde ölçülen en hızlı rüzgârlara (≈ 2000 km/sa) sahiptir.' },
  { k: 'pluto', n: 'Plüton', c: '#d8c3a5', d: 2376, m: 0.0130, g: 0.7, v: 1.3, rot: -153.3, day: 153.3, a: 5906.4, p: 90560, t: -225, info: '2006’dan beri cüce gezegen. Kalp biçimli azot buzulu Tombaugh Regio ile tanınır.' },
];
const B = k => BODIES.find(b => b.k === k);
const G = 6.6743e-11, C = 299792.458, AU = 149597870.7;

css('voyager', `
.ac-card{display:flex;flex-direction:column;min-height:0}.ac-card>.seg{flex:none;margin-bottom:8px}.ac-list.list{grid-auto-rows:max-content;align-content:start;overflow-y:auto}.ac-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.ac-mo{position:sticky;top:0;z-index:1;background:var(--card);padding:8px 0 4px;font:800 12px var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ac-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}.ac-row>div:nth-child(2){flex:1;min-width:0}
.ac-ic{flex:none;width:28px;text-align:center;font-size:20px}.ac-row b{display:block;font-size:15px;font-weight:700}.ac-row small{color:var(--muted);font-size:12.5px}
.ac-row.good b{color:var(--accent-text,var(--accent))}.ac-row.bad b{opacity:.7}.ac-when{flex:none;text-align:right}.ac-when span{display:block;font-size:13.5px;font-weight:600;white-space:nowrap}
.sizes{display:flex;align-items:flex-end;gap:8px;overflow-x:auto;padding:16px 6px 8px;scroll-snap-type:x mandatory}
.sizes>div{flex:none;text-align:center;scroll-snap-align:center}.sizes i{display:block;border-radius:50%;margin:0 auto 6px}
.sizes small{font:600 11px var(--font);color:var(--dim)}
.starsw{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.starsw>div{border-radius:14px;padding:10px 6px;text-align:center;background:rgba(255,255,255,.03)}
.starsw i{display:block;width:44px;height:44px;border-radius:50%;margin:0 auto 6px}
.bcard{display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:center}.bcard i{width:110px;height:110px;border-radius:50%;display:block}
.red-ui,.red-ui *{color:#ff3b30!important;border-color:rgba(255,59,48,.35)!important}.redscreen{position:fixed;inset:0;z-index:90;background:#000;display:grid;place-items:center;touch-action:none}`);

// Planckian locus → sRGB (CIE 1931 2° CMFs via Krystek 1985 polynomial for chromaticity, valid 1000–15000 K)
export function starRGB(T) {
  T = Math.max(1000, Math.min(40000, T)); const u = (0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T * T) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T * T), v = (0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T * T) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T * T);
  const x = 3 * u / (2 * u - 8 * v + 4), y = 2 * v / (2 * u - 8 * v + 4), X = x / y, Z = (1 - x - y) / y;
  let r = 3.2406 * X - 1.5372 - .4986 * Z, g = -.9689 * X + 1.8758 + .0415 * Z, b = .0557 * X - .2040 + 1.0570 * Z; const m = Math.max(r, g, b); [r, g, b] = [r, g, b].map(c => Math.max(0, c / m));
  const gam = c => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055; return [r, g, b].map(c => Math.round(gam(c) * 255));
}
const sphere = (c, size) => `radial-gradient(circle at 35% 30%, #fff8 0, ${c} 35%, color-mix(in srgb, ${c} 45%, #000) 100%)`;

// IMO Meteor Shower Calendar typical maxima (solar-longitude based; the date can shift ±1 day by year) and typical ZHR: [name, month, day, ZHR, radiant]
const METEORS = [['Quadrantidler', 0, 3, 110, 'Çoban (Boötes)'], ['Liridler', 3, 22, 18, 'Çalgı (Lyra)'], ['Eta Akuaridler', 4, 6, 50, 'Kova (Aquarius)'], ['Güney Delta Akuaridler', 6, 30, 25, 'Kova'], ['Perseidler', 7, 12, 100, 'Kahraman (Perseus)'],
      ['Drakonidler', 9, 8, 10, 'Ejderha (Draco)'], ['Orionidler', 9, 21, 20, 'Avcı (Orion)'], ['Leonidler', 10, 17, 15, 'Aslan (Leo)'], ['Geminidler', 11, 14, 150, 'İkizler (Gemini)'], ['Ursidler', 11, 22, 10, 'Küçük Ayı']];

export default {
  'x12.01': { mount(ctx) { // Güneş sistemi atlası (the Atlas tab of 12.01 Güneş sistemi merkezi)
    const cv = canvasBox(ctx, 1), stamp = h('div.readout.mid', { style: { textAlign: 'center' } }), S = ctx.store; let t = Date.now(), speed = 0, scaleMode = S.get('scale', 'log'), zoom = 1, sel = null;
    const seg = segmented([['log', 'Sıkıştırılmış ölçek'], ['lin', 'Gerçek ölçek']], scaleMode, v => { scaleMode = v; S.set('scale', v); });
    const sp = segmented([[0, 'Durdur'], [1, '1 gün/sn'], [10, '10 gün/sn'], [100, '100 gün/sn']], 0, v => { speed = +v; });
    const info = h('p.note.center', 'Bir gezegene dokun'); const keys = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    const orbitCache = {}; const orbit = k => { const c = orbitCache[k]; if (c && Math.abs(c.t - t) < 3.15e11) return c.pts; const b = B(k), pts = []; for (let i = 0; i <= 120; i++) { const q = helio(k, new Date(t + (i / 120) * b.p * 86400000)); pts.push([Math.hypot(q.x, q.y), Math.atan2(q.y, q.x)]); } orbitCache[k] = { t, pts }; return pts; };
    let hits = []; cv.c.addEventListener('click', e => { const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const hit = hits.find(p => Math.hypot(p.x - x, p.y - y) < 18); sel = hit ? hit.k : null; ctx.fb.tick(); });
    cv.c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.5, Math.min(40, zoom * Math.exp(-e.deltaY * .0015))); }, { passive: false });
    let pd = null; cv.c.addEventListener('touchmove', e => { if (e.touches.length === 2) { e.preventDefault(); const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pd) zoom = Math.max(.5, Math.min(40, zoom * d / pd)); pd = d; } }, { passive: false }); cv.c.addEventListener('touchend', () => { pd = null; });
    ctx.loop(dt => { t += speed * 86400000 * dt; const g = cv.g, W = cv.w, H = cv.h, cx = W / 2, cy = H / 2, Rm = Math.min(W, H) / 2 - 16, d = new Date(t);
      const rr = r => scaleMode === 'log' ? Rm * Math.log10(1 + r * 3) / Math.log10(1 + 30.5 * 3) * zoom : Rm * r / 30.5 * zoom * (zoom < 2 ? 1 : 1);
      g.clearRect(0, 0, W, H); g.fillStyle = '#03050c'; g.fillRect(0, 0, W, H);
      const sg = g.createRadialGradient(cx, cy, 0, cx, cy, 26); sg.addColorStop(0, '#fff6c8'); sg.addColorStop(.3, '#ffd36b'); sg.addColorStop(1, 'transparent'); g.fillStyle = sg; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill();
      hits = []; for (const k of keys) { const b = B(k), p = helio(k, d), a = b.a * 1e6 / AU; g.strokeStyle = sel === k ? b.c : 'rgba(255,255,255,.1)'; g.lineWidth = sel === k ? 1.5 : 1;
        // orbit: sample the real ellipse
        g.beginPath(); orbit(k).forEach(([r, an], i) => { const R = rr(r), x = cx + Math.cos(an) * R, y = cy - Math.sin(an) * R; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
        const r = Math.hypot(p.x, p.y), an = Math.atan2(p.y, p.x), R = rr(r), x = cx + Math.cos(an) * R, y = cy - Math.sin(an) * R; void a;
        g.fillStyle = b.c; g.shadowColor = b.c; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, k === 'jupiter' || k === 'saturn' ? 6 : 4, 0, 7); g.fill(); g.shadowBlur = 0;
        if (k === 'saturn') { g.strokeStyle = 'rgba(240,220,160,.7)'; g.beginPath(); g.ellipse(x, y, 10, 3.5, -.4, 0, 7); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '11px system-ui'; const tw = g.measureText(b.n).width; g.fillText(b.n, x + 8 + tw > W - 4 ? x - 8 - tw : x + 8, Math.max(12, y - 6)); hits.push({ k, x, y }); }
      stamp.textContent = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
      if (sel) { const b = B(sel), p = helio(sel, d), e = helio('earth', d), de = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); info.textContent = `${b.n}: Güneş’e ${fmt(p.r, 3)} AB · Dünya’ya ${fmt(de, 3)} AB (${fmt(de * AU / 1e6, 1)} milyon km) · ışık ${fmtDur(de * AU / C * 1000)}`; } });
    ctx.el.append(card(cv.wrap, stamp, info), card(sp.el, row(btn('Bugün', () => { t = Date.now(); }, 'ghost'), btn('−1 yıl', () => { t -= 365.25 * 86400000; }, 'ghost'), btn('+1 yıl', () => { t += 365.25 * 86400000; }, 'ghost'))),
      h('details.card.fold', h('summary','Uzaklık ölçeği'),seg.el),
      card(note('Gezegen konumları JPL’nin yaklaşık yörünge elemanlarından (1800–2050 için geçerli) gerçek tarihe göre hesaplanır; görünüm ekliptik düzlemine kuzeyden bakıştır. Sıkıştırılmış ölçekte uzaklıklar logaritmiktir; gezegen boyutları hiçbir modda ölçekli değildir. Yakınlaştırmak için iki parmak veya fare tekerleği.')));
  } },

  '12.02': { mount(ctx) { // Ölçek karşılaştırma
    let ref = 'earth'; const wrap = h('div.sizes'), info = h('p.note.center'); const keys = ['sun', 'jupiter', 'saturn', 'uranus', 'neptune', 'earth', 'venus', 'mars', 'mercury', 'moon', 'pluto'];
    const sel = select('Karşılaştır', keys.filter(k => k !== 'sun').map(k => [k, B(k).n]), ref, v => { ref = v; render(); }); let withSun = false;
    const render = () => { const list_ = keys.filter(k => withSun || k !== 'sun'), mx = Math.max(...list_.map(k => B(k).d)), W = Math.min(innerWidth - 80, 560), px = d => Math.max(2, d / mx * W * (withSun ? 1 : .42));
      wrap.replaceChildren(...list_.map(k => { const b = B(k), s = px(b.d); return h('div', h('i', { style: { width: s + 'px', height: s + 'px', background: k === 'sun' ? 'radial-gradient(circle,#fff4c2,#ffb347 60%,#ff7a2f)' : sphere(b.c), boxShadow: k === ref ? `0 0 0 2px ${ctx.color}` : 'none' } }), h('small', b.n)); }));
      const r = B(ref); info.textContent = keys.filter(k => k !== ref && k !== 'sun').map(k => `${B(k).n} ${fmt(B(k).d / r.d, 2)}×`).join(' · ') + ` · Güneş ${fmt(B('sun').d / r.d, 0)}×`; };
    render();
    ctx.el.append(card(wrap, h('label.switch', h('input', { type: 'checkbox', onchange: e => { withSun = e.target.checked; render(); } }), h('span.switch-track', h('span.switch-knob')), h('span', 'Güneş’i de göster'))), card(sel.el, h('div.spacer'), label('ÇAPLARIN ORANI'), info), ctx.extra('Gezegen çapları',list(keys.map(k => li(B(k).n, null, h('b.mono', `${fmt(B(k).d, 0)} km`))))), card(note('Çaplar NASA Gezegen Bilgi Sayfaları’ndan (ekvator çapı). Küreler birbirine göre gerçek ölçektedir; uzaklıklar ölçekli değildir. Dünya hacmi Güneş’e yaklaşık 1,3 milyon kez sığar.')));
  } },

  '12.03': { mount(ctx) { // Yıldız renk atlası
    const S = ctx.store; let T = S.get('T', 5772); const sw = h('div', { style: { height: '150px', borderRadius: '50%', width: '150px', margin: '10px auto', transition: 'background .2s, box-shadow .2s' } }), big = readout('', 'K', 'big'), cls = h('div.label.center');
    const sl = h('input', { type: 'range', min: Math.log(2000), max: Math.log(40000), step: .001, value: Math.log(T), oninput: () => { T = Math.round(Math.exp(+sl.value)); S.set('T', T); up(); } });
    const spec = T => T >= 30000 ? ['O', 'mavi'] : T >= 10000 ? ['B', 'mavi-beyaz'] : T >= 7500 ? ['A', 'beyaz'] : T >= 6000 ? ['F', 'sarı-beyaz'] : T >= 5200 ? ['G', 'sarı'] : T >= 3700 ? ['K', 'turuncu'] : ['M', 'kırmızı'];
    const up = () => { const [r, g, b] = starRGB(T), c = `rgb(${r},${g},${b})`; sw.style.background = `radial-gradient(circle at 40% 35%, #fff, ${c} 45%, ${c})`; sw.style.boxShadow = `0 0 60px 10px rgba(${r},${g},${b},.45)`; big.set(fmt(T, 0)); const [s, n] = spec(T); cls.textContent = `${s} TÜRÜ · ${n.toUpperCase()} · rgb(${r}, ${g}, ${b}) · Wien tepe ${fmt(2.897771955e6 / T, 0)} nm`; };
    const STARS = [['Betelgeuse', 3600, 'M1–2 Ia'], ['Antares', 3570, 'M1.5 Iab'], ['Aldebaran', 3910, 'K5 III'], ['Arcturus', 4290, 'K1.5 III'], ['Güneş', 5772, 'G2 V'], ['Capella', 4970, 'G3 III'], ['Procyon', 6530, 'F5 IV–V'], ['Polaris', 6015, 'F7 Ib'], ['Altair', 7670, 'A7 V'], ['Vega', 9600, 'A0 V'], ['Sirius A', 9940, 'A1 V'], ['Rigel', 12100, 'B8 Ia']];
    up(); const grid_ = h('div.starsw', STARS.map(([n, t, s]) => { const [r, g, b] = starRGB(t); return h('div', { style: { cursor: 'pointer' }, onclick: () => { T = t; sl.value = Math.log(t); up(); ctx.fb.tick(); } }, h('i', { style: { background: `radial-gradient(circle at 40% 35%, #fff, rgb(${r},${g},${b}) 50%)`, boxShadow: `0 0 18px rgba(${r},${g},${b},.6)` } }), h('div', n), h('small', `${fmt(t, 0)} K · ${s}`)); }));
    ctx.el.append(card(sw, big.el, cls, h('div.spacer'), sl, h('div.row.between', h('small', '2 000 K'), h('small', '40 000 K'))), ctx.extra('Bilinen yıldızlar', grid_), card(note('Renk, kara cisim ışımasının (Planck eğrisi) CIE 1931 renk uzayından sRGB’ye dönüştürülmesiyle elde edilir. Renk dönüşümü 1 000–15 000 K aralığında hassastır, daha sıcak yıldızlarda yaklaşıktır. Gerçek yıldızların görünen rengi atmosfer ve göz duyarlılığıyla biraz değişir. Sıcaklıklar yayımlanmış ortalama değerlerdir, yuvarlanmıştır.')));
  } },

  '12.04': { mount(ctx) { // Yörünge simülatörü (vis-viva)
    const cv = canvasBox(ctx, 1), S = ctx.store; let v0 = S.get('v0', 1.0), trail = [], st;
    const reset = () => { st = { x: 1, y: 0, vx: 0, vy: v0 }; trail = []; }; reset();
    const k = h('input', { type: 'range', min: .3, max: 1.6, step: .01, value: v0, oninput: () => { v0 = +k.value; S.set('v0', v0); reset(); up(); } });
    const s = { t: stat('Yörünge türü'), e: stat('Basıklık (e)'), a: stat('Yarı büyük eksen'), p: stat('Periyot') }, vr = readout('', '× dairesel hız', 'mid');
    const up = () => { const r = 1, v = v0, eps = v * v / 2 - 1 / r, hh = r * v, e = Math.sqrt(Math.max(0, 1 + 2 * eps * hh * hh)); vr.set(fmt(v0, 2)); s.e.set(fmt(e, 3));
      if (eps < 0) { const a = -1 / (2 * eps); s.a.set(`${fmt(a, 3)} r₀`); s.p.set(`${fmt(Math.pow(a, 1.5), 2)} × dairesel`); s.t.set(e < .005 ? 'Dairesel' : 'Elips'); } else { s.a.set('∞'); s.p.set('—'); s.t.set(Math.abs(v0 - Math.SQRT2) < .005 ? 'Parabol (kaçış)' : 'Hiperbol (kaçış)'); } }; up();
    ctx.loop(dt => { const g = cv.g, W = cv.w, H = cv.h, sc = Math.min(W, H) / 7.2, cx = W * .62, cy = H / 2;
      for (let i = 0; i < 40; i++) { const h_ = dt * 1.6 / 40, r3 = Math.pow(st.x * st.x + st.y * st.y, 1.5); st.vx -= st.x / r3 * h_ / 2; st.vy -= st.y / r3 * h_ / 2; st.x += st.vx * h_; st.y += st.vy * h_; const r3b = Math.pow(st.x * st.x + st.y * st.y, 1.5); st.vx -= st.x / r3b * h_ / 2; st.vy -= st.y / r3b * h_ / 2; }
      trail.push([st.x, st.y]); if (trail.length > 1600) trail.shift(); if (Math.hypot(st.x, st.y) > 30) reset();
      g.fillStyle = 'rgba(3,5,12,1)'; g.fillRect(0, 0, W, H); const pg = g.createRadialGradient(cx, cy, 0, cx, cy, 22); pg.addColorStop(0, '#9fd0ff'); pg.addColorStop(1, '#1d4f9e'); g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.setLineDash([3, 5]); g.beginPath(); g.arc(cx, cy, sc, 0, 7); g.stroke(); g.setLineDash([]);
      g.strokeStyle = ctx.color; g.lineWidth = 1.6; g.beginPath(); trail.forEach(([x, y], i) => { const X = cx + x * sc, Y = cy - y * sc; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + st.x * sc, cy - st.y * sc, 4, 0, 7); g.fill(); });
    cv.wrap.classList.add('orbit-view');
    ctx.el.append(card(cv.wrap), card(vr.el, k, h('div.row.between', h('small', 'yavaş: merkeze düşer'), h('small', '√2 ≈ 1,414: kaçış')), h('div.spacer'), grid(2, ...Object.values(s).map(x => x.el)), row(btn('Yeniden fırlat', reset, 'primary'))), card(note('Uydu, kesikli çemberden yatay olarak fırlatılır. Newton’un kütle çekim yasası simplektik (leapfrog) yöntemle sayısal olarak çözülür; değerler vis-viva denklemiyle analitik olarak gösterilir. Hız dairesel yörünge hızına göre oranlanmıştır.')));
  } },

  '12.05': { mount(ctx) { // Kaçış hızı
    let k = 'earth'; const big = readout('', 'km/sn', 'big'), s = { kmh: stat('km/sa'), mach: stat('Ses hızının katı'), orb: stat('Yüzeyde dairesel yörünge hızı'), ratio: stat('Dünya’ya oranla') };
    const M = field('Kütle', { value: '5.972e24' }, 'kg'), R = field('Yarıçap', { value: '6371' }, 'km');
    const calc = () => { const m = num(M.value.replace(/×10\^/, 'e')), r = num(R.value) * 1000; if (!(m > 0 && r > 0)) return; const v = Math.sqrt(2 * G * m / r) / 1000; big.set(fmt(v, 2)); s.kmh.set(fmt(v * 3600, 0)); s.mach.set(`${fmt(v * 1000 / 343, 1)}×`); s.orb.set(`${fmt(v / Math.SQRT2, 2)} km/sn`); s.ratio.set(`${fmt(v / 11.186, 2)}×`); };
    const pick = select('Gök cismi', [...BODIES.map(b => [b.k, b.n]), ['custom', 'Özel']], k, v => { k = v; if (v !== 'custom') { const b = B(v); M.value = (b.m * 1e24).toExponential(4); R.value = String(b.d / 2); } calc(); });
    [M, R].forEach(f => f.input.addEventListener('input', () => { pick.value = 'custom'; calc(); })); calc();
    ctx.el.append(card(pick.el, h('div.spacer'), big.el), card(grid(2, ...Object.values(s).map(x => x.el))), card(grid(2, M.el, R.el), note('v = √(2GM/r). Atmosfer sürtünmesi ve gezegenin dönüşü hesaba katılmaz. Kara delik sınırı: kaçış hızının ışık hızına eşit olduğu yarıçap (Schwarzschild).')), card(row(btn('Kara delik yap', () => { const m = num(M.value); if (!(m > 0)) return; R.value = String(2 * G * m / (299792458 ** 2) / 1000); pick.value = 'custom'; calc(); toast('Bu kütle için olay ufku yarıçapı'); }, 'ghost'))));
  } },

  '12.06': { mount(ctx) { // Yerçekimi karşılaştırma
    const S = ctx.store, w = field('Dünya’daki kütlen', { value: S.get('w', '70') }, 'kg'), out = h('div.list'), jump = field('Dünya’da zıplama yüksekliği', { value: S.get('j', '0.5') }, 'm');
    const calc = () => { const m = num(w.value), j = num(jump.value); S.set('w', w.value); S.set('j', jump.value); if (!(m > 0)) return; const ge = 9.8;
      out.replaceChildren(...BODIES.map(b => { const f = b.g / ge, bar = h('i', { style: { display: 'block', height: '6px', borderRadius: '3px', marginTop: '6px', background: b.c, width: Math.min(100, Math.log10(1 + f * 9) / Math.log10(1 + 28 * 9) * 100) + '%' } });
        return h('div.li', h('span', { style: { width: '26px', height: '26px', borderRadius: '50%', background: sphere(b.c), flex: 'none' } }), h('div.grow', h('div', b.n), h('small', `${fmt(b.g, 1)} m/s² · zıplama ${j > 0 ? fmt(j / f, 2) + ' m' : '—'}`), bar), h('b.mono', `${fmt(m * f, 1)} kg`)); })); };
    [w, jump].forEach(f => f.input.addEventListener('input', calc)); calc();
    ctx.el.append(card(grid(2, w.el, jump.el)), card(label('TARTININ GÖSTERECEĞİ DEĞER'), out), card(note('Kütle her yerde aynıdır; değişen ağırlıktır. Burada Dünya’ya göre ayarlı bir tartının yüzeyde göstereceği değer verilir. Gaz devlerinde katı yüzey yoktur; değerler 1 bar basınç seviyesi içindir. Kaynak: NASA Gezegen Bilgi Sayfaları.')));
    pageResults(ctx,out,5);
  } },

  '12.07': { mount(ctx) { // Işık seyahat süresi
    const out = h('div.list'), big = h('div.readout.mid', { style: { textAlign: 'center' } }), cv = canvasBox(ctx, .22); let anim = 0;
    const calc = () => { const d = new Date(), e = helio('earth', d), L = [];
      const mm = moon(d).dist; L.push(['Ay', mm, 'Dünya’dan']); L.push(['Güneş', e.r * AU, 'Dünya’dan']);
      for (const p of PLANETS) { const q = helio(p.key, d), de = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) * AU; L.push([p.name, de, 'Dünya’dan · şu an']); }
      L.push(['Voyager 1 (≈)', 25.3e9, 'Dünya’dan · 2026 sonu tahmini']); L.push(['Proxima Centauri', 4.2465 * 9.4607e12, 'en yakın yıldız']);
      out.replaceChildren(...L.map(([n, km, s]) => li(n, `${s} · ${km < 1e7 ? fmt(km, 0) + ' km' : fmt(km / 1e6, 1) + ' milyon km'}`, h('b.mono', (() => { const sec = km / C; return sec < 60 ? `${fmt(sec, 2)} sn` : sec < 86400 ? fmtDur(sec * 1000).replace(/^0 sa /, '') + (sec < 3600 ? ` ${Math.round(sec % 60)} sn` : '') : sec < 86400 * 365 ? `${fmt(sec / 3600, 1)} sa` : `${fmt(sec / 31557600, 2)} yıl`; })()))));
      big.textContent = `Gördüğün Güneş ışığı ${fmt(e.r * AU / C / 60, 2)} dakika önce yola çıktı`; };
    ctx.loop((dt, now) => { const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H); const x0 = 20, x1 = W - 20, y = H / 2, T = 8.3 * 1000 / 4; anim = (now % T) / T;
      g.fillStyle = '#ffd36b'; g.shadowColor = '#ffd36b'; g.shadowBlur = 20; g.beginPath(); g.arc(x0, y, 10, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#6fb3ff'; g.beginPath(); g.arc(x1, y, 6, 0, 7); g.fill();
      const px = x0 + (x1 - x0) * anim; const gr = g.createLinearGradient(px - 60, 0, px, 0); gr.addColorStop(0, 'transparent'); gr.addColorStop(1, '#fff6c8'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.max(x0, px - 60), y); g.lineTo(px, y); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '10px system-ui'; g.fillText('Güneş → Dünya (4× hızlandırılmış)', x0 + 16, H - 4); });
    calc(); ctx.every(calc, 30000);
    ctx.el.append(card(cv.wrap, big), ctx.extra('Gezegenlere ışık süresi',out), card(note('Gezegen uzaklıkları bugünün gerçek konumlarından hesaplanır ve gün içinde değişir. Işık hızı 299 792,458 km/sn. Voyager 1 değeri yaklaşık bir tahmindir.')));
  } },

  'x12.08': { mount(ctx) { // Uzay mesafe ölçeği (a tab of 12.08 Kozmik ölçek)
    const O = [['İnsan', 1.7, '🧍'], ['Everest', 8849, '🏔'], ['Türkiye (doğu-batı)', 1.6e6, '🗺'], ['Dünya çapı', 1.2756e7, '🌍'], ['Ay uzaklığı', 3.844e8, '🌙'], ['Güneş çapı', 1.3927e9, '☀️'], ['1 AB (Dünya–Güneş)', 1.496e11, '🪐'],
      ['Neptün yörüngesi', 4.5e12, '🔵'], ['Voyager 1', 2.5e13, '🛰'], ['1 ışık yılı', 9.461e15, '✨'], ['Proxima Centauri', 4.017e16, '⭐'], ['Samanyolu çapı (≈)', 9.5e20, '🌌'], ['Andromeda', 2.4e22, '🌀'], ['Gözlenebilir evren çapı (≈)', 8.8e26, '🔭']];
    const sl = h('input', { type: 'range', min: 0, max: 26.95, step: .01, value: 7 }), big = h('div', { style: { textAlign: 'center', padding: '12px 0' } }), lst = h('div.list');
    const fmtM = m => m < 1e3 ? `${fmt(m, 1)} m` : m < 1e11 ? `${fmt(m / 1e3, 0)} km` : m < 1e15 ? `${fmt(m / 1.496e11, 2)} AB` : `${fmt(m / 9.461e15, m < 1e18 ? 2 : 0)} ışık yılı`;
    const up = () => { const L = +sl.value, m = 10 ** L, near = O.reduce((p, c) => Math.abs(Math.log10(c[1]) - L) < Math.abs(Math.log10(p[1]) - L) ? c : p);
      big.replaceChildren(h('div', { style: { fontSize: '64px', lineHeight: 1 } }, near[2]), h('div.readout.mid', h('span.ro-v', `10^${fmt(L, 1)} m`)), h('div', fmtM(m)), h('p.note', `En yakın ölçek: ${near[0]} (${fmtM(near[1])})`));
      lst.querySelectorAll('.li').forEach((e, i) => { e.style.opacity = Math.abs(Math.log10(O[i][1]) - L) < 1.2 ? 1 : .75; }); if (Math.round(L * 2) !== up.l) { up.l = Math.round(L * 2); ctx.fb.tick(); } };
    lst.append(...O.map(([n, m, e]) => h('div.li', { style: { cursor: 'pointer', transition: 'opacity .3s' }, onclick: () => { sl.value = Math.log10(m); up(); } }, h('span', { style: { fontSize: '22px' } }, e), h('div.grow', n), h('b.mono', fmtM(m)))));
    sl.addEventListener('input', up); up();
    ctx.el.append(card(big, sl, h('div.row.between', h('small', '1 m'), h('small', '10²⁷ m'))), ctx.extra('Uzaklık örnekleri',lst), card(note('Kaydırıcı logaritmiktir: her adım 10 katlık büyümedir. Galaksi ve evren boyutları yaklaşık değerlerdir.')));
  } },

  'acal': { mount(ctx) { // Astronomi takvimi (the Takvim tab of 12.09): meteor peaks, new and full moons, equinoxes and solstices in one list for the year ahead
    ctx.fit = true;
    const S = ctx.store, now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), end = day0.getTime() + 366 * 864e5;
    const ev = [];
    for (const [n, mo, d, z, rad] of METEORS) {
      let dt = new Date(now.getFullYear(), mo, d, 23); if (dt < new Date(now - 2 * 864e5)) dt = new Date(now.getFullYear() + 1, mo, d, 23);
      const il = moonIllumination(dt).fraction;
      ev.push({ t: dt, k: 'met', icon: '☄️', name: `${n} tepe gecesi`, sub: `Saatte ~${z} meteor · radyant: ${rad} · Ay %${fmt(il * 100, 0)}`, tone: il < .3 ? 'good' : il > .6 ? 'bad' : '' });
    }
    for (const p of moonPhases(day0, 60)) {
      if (p.type % 2 || p.date.getTime() > end) continue;
      const full = p.type === 2, dist = moonIllumination(p.date).distance;
      ev.push({ t: p.date, k: 'moon', icon: PHASE_ICONS[p.type], name: PHASE_NAMES[p.type] + (full && dist < 360000 ? ' · Süper Ay' : full && dist > 405000 ? ' · Mini Ay' : ''),
        sub: full ? 'Ay bütün gece gökte: sönük cisimler için zor gece' : 'Ay’sız karanlık gökyüzü: gözlem için en iyi günler', tone: full ? '' : 'good' });
    }
    // equinoxes and solstices: the sun's apparent longitude crosses 0°, 90°, 180°, 270°
    const SEAS = [['İlkbahar ekinoksu', 'Gece ve gündüz eşit; kuzeyde ilkbahar başlar'], ['Yaz gündönümü', 'Kuzey yarıkürede yılın en uzun günü'], ['Sonbahar ekinoksu', 'Gece ve gündüz eşit; kuzeyde sonbahar başlar'], ['Kış gündönümü', 'Kuzey yarıkürede yılın en kısa günü']];
    const q = t => Math.floor(sun(new Date(t)).lon / 90) % 4;
    for (let t = day0.getTime(), pq = q(t); t < end; t += 864e5) {
      const nq = q(t + 864e5); if (nq === pq) continue;
      let a = t, b = t + 864e5; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (q(m) === pq) a = m; else b = m; }
      ev.push({ t: new Date(b), k: 'sea', icon: ['🌱', '☀️', '🍂', '❄️'][nq], name: SEAS[nq][0], sub: SEAS[nq][1], tone: '' }); pq = nq;
    }
    ev.sort((a, b) => a.t - b.t);
    let filt = S.get('filt', 'all');
    const list = h('div.ac-list');
    const left = t => { const n = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - day0) / 864e5); return n <= 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün`; };
    function render() {
      let mo = null; const rows = [];
      for (const e of ev) {
        if (filt !== 'all' && e.k !== filt) continue;
        const m = e.t.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); if (m !== mo) { rows.push(h('div.ac-mo', m)); mo = m; }
        rows.push(h('div.ac-row' + (e.tone ? '.' + e.tone : ''), h('button.ghost-btn',{type:'button','aria-label':e.name+' için geri sayım',title:'Etkinliğe geri sayım ekle',onclick:()=>ctx.planEvent(e.name,e.t)},'Geri sayım'), h('div', h('b', e.name), h('small', e.sub)),
          h('div.ac-when', h('span', e.t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' })), h('small', e.k === 'met' ? left(e.t) : `${fmtTime(e.t)} · ${left(e.t)}`))));
      }
      list.replaceChildren(...rows);
    }
    const seg = select('Etkinlik türü',[['all', 'Tüm etkinlikler'], ['met', 'Meteor'], ['moon', 'Ay'], ['sea', 'Mevsim']], filt, v => { filt = v; S.set('filt', v); render(); list.scrollTop = 0; });
    render();
    seg.input.setAttribute('aria-label','Etkinlik türü');
    ctx.el.append(h('section.card.grow.ac-card', seg.input, list),
      card(note('Meteor tepe geceleri Uluslararası Meteor Organizasyonu (IMO) takvimindeki tipik tarihlerdir ve ±1 gün kayabilir; yeşil satırlar Ay’ın az aydınlık olduğu, gözlem için iyi gecelerdir. Ay evreleri ve ekinoks-gündönümü anları cihazının saat diliminde, astronomik formüllerle hesaplanır.')));
  } },

  'x12.09': { mount(ctx) { // Meteor yağmurları (the Meteorlar tab of 12.09 Astronomi takvimi)
    ctx.fit = true;
    const now = new Date(), out = h('div.list.ac-list');
    const L = METEORS.map(([n, mo, d, z, rad]) => { let dt = new Date(now.getFullYear(), mo, d, 23); if (dt < new Date(now - 2 * 86400000)) dt = new Date(now.getFullYear() + 1, mo, d, 23); return { n, dt, z, rad }; }).sort((a, b) => a.dt - b.dt);
    out.append(...L.map(m => { const il = moonIllumination(m.dt).fraction, days = Math.round((new Date(m.dt.getFullYear(), m.dt.getMonth(), m.dt.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5), moonBad = il > .6; const c = document.createElement('canvas'); c.width = c.height = 56; c.style.cssText = 'width:28px;height:28px;flex:none'; const g = c.getContext('2d'); const mi = moonIllumination(m.dt); drawMoon(g, 28, 28, 26, mi.fraction, mi.waxing);
      return h('div.li', c, h('div.grow', h('div', m.n), h('small', `${fmtDate(m.dt, { day: 'numeric', month: 'long', year: 'numeric' })} gecesi · ${days <= 0 ? 'şimdi aktif' : days + ' gün sonra'} · radyant: ${m.rad}`), h('small', { style: { color: moonBad ? 'var(--bad-text)' : 'var(--good-text)' } }, `Ay %${fmt(il * 100, 0)} aydınlık → ${moonBad ? 'Ay ışığı gözlemi zorlaştırır' : 'koşullar iyi'}`)), h('b.mono', { title: 'Saatlik zenit oranı' }, `ZHR ${m.z}`)); }));
    ctx.el.append(h('section.card.grow.ac-card', out), card(note('Tarihler Uluslararası Meteor Organizasyonu (IMO) takvimindeki tipik tepe gecelerine göredir ve yıldan yıla ±1 gün kayabilir; ZHR ideal koşullardaki saatlik sayıdır, gerçekte genellikle daha azını görürsün. Ay aydınlanma oranı gerçek olarak hesaplanır. En iyi gözlem: gece yarısından sonra, şehir ışıklarından uzakta.')));
  } },

  '12.10': { mount(ctx) { // Gözlem planlayıcı
    let loc = null; const sum = h('div'), tl = h('div', { style: { position: 'relative', height: '64px', margin: '10px 0' } }), plan = h('div.list');
    const calc = () => { if (!loc) return; const now = new Date(), base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), t0 = base.getTime(), N = 144; // 12:00 → 12:00 next day
      const sunA = [], moonA = []; for (let i = 0; i <= N; i++) { const d = new Date(t0 + i * 600000); sunA.push(sunHorizontal(d, loc.lat, loc.lon).alt); moonA.push(moonHorizontal(d, loc.lat, loc.lon).alt); }
      const mi = moonIllumination(new Date(t0 + 12 * 3600000)), dark = sunA.map(a => a < -18), good = sunA.map((a, i) => a < -18 && (moonA[i] < 0 || mi.fraction < .25));
      const span = arr => { const s = []; let st = null; arr.forEach((v, i) => { if (v && st == null) st = i; if ((!v || i === arr.length - 1) && st != null) { s.push([st, v ? i : i - 1]); st = null; } }); return s; };
      const tt = i => new Date(t0 + i * 600000), mins = arr => arr.filter(Boolean).length * 10;
      tl.replaceChildren(...sunA.map((a, i) => h('i', { style: { position: 'absolute', left: i / (N + 1) * 100 + '%', width: 100 / (N + 1) + .1 + '%', top: 0, height: '40px', background: a > 0 ? '#5b8def' : a > -6 ? '#3d5bb5' : a > -12 ? '#24357a' : a > -18 ? '#141d48' : good[i] ? '#060912' : '#1a1a2e' } })),
        ...moonA.map((a, i) => a > 0 ? h('i', { style: { position: 'absolute', left: i / (N + 1) * 100 + '%', width: 100 / (N + 1) + .1 + '%', top: '44px', height: '6px', background: `rgba(239,232,207,${.3 + mi.fraction * .7})` } }) : null).filter(Boolean),
        ...[12, 18, 0, 6, 12].map((hr, k) => h('small', { style: { position: 'absolute', top: '52px', left: `calc(${k * 25}% - ${k === 4 ? 30 : 0}px)`, font: '10px var(--mono)', color: 'var(--dim)' } }, `${String(hr).padStart(2, '0')}:00`)));
      const gs = span(good), ds = span(dark);
      sum.replaceChildren(h('div.readout.mid', { style: { textAlign: 'center' } }, h('span.ro-v', mins(good) ? fmtDur(mins(good) * 60000) : 'Yok')), h('p.note.center', mins(good) ? `En iyi pencere: ${gs.map(([a, b]) => `${fmtTime(tt(a))}–${fmtTime(tt(b + 1))}`).join(', ')}` : ds.length ? 'Karanlık var, ancak Ay ışığı gökyüzünü aydınlatıyor' : 'Bu gece astronomik karanlık oluşmuyor'));
      const items = [li(`🌙 Ay %${fmt(mi.fraction * 100, 0)} aydınlık`, moonA.some(a => a > 0) ? `Ufkun üstünde: ${span(moonA.map(a => a > 0)).map(([a, b]) => `${fmtTime(tt(a))}–${fmtTime(tt(b + 1))}`).join(', ')}` : 'Gece boyunca ufkun altında')];
      for (const p of PLANETS) { let best = -90, bi = 0; for (let i = 0; i <= N; i += 3) if (sunA[i] < -10) { const a = planetHorizontal(p.key, tt(i), loc.lat, loc.lon).alt; if (a > best) { best = a; bi = i; } } if (best > 10) { const q = planetHorizontal(p.key, tt(bi), loc.lat, loc.lon); items.push(li(`${p.name}${['uranus', 'neptune'].includes(p.key) ? ' (teleskop)' : ''}`, `En iyi ${fmtTime(tt(bi))} · ${fmt(best, 0)}° yükseklik · ${compass(q.az)}`)); } }
      plan.replaceChildren(...items); };
    ctx.every(calc, 5 * 60000);
    ctx.el.append(card(label('BU GECE KARANLIK GÖKYÜZÜ (AY YOKKEN)'), sum, tl, h('p.note', 'Üst şerit: gökyüzü (siyah = Ay’sız astronomik karanlık). Alt çizgi: Ay ufkun üstünde.')), ctx.extra('Gözlem listesi',plan), locationCard(ctx, v => { loc = v; calc(); }), card(note('Pencere: güneş ufkun 18° altında ve Ay batmış (ya da %25’ten az aydınlık). Hava durumu ve ışık kirliliği hesaba katılmaz.')));
  } },

  '12.11': { mount(ctx) { // Gece görüş ekranı
    const S = ctx.store; let br = S.get('br', .35); const scr = h('div.redscreen'), dot = h('div', { style: { width: '70vmin', height: '70vmin', borderRadius: '50%', transition: 'background .2s' } });
    const sl = h('input', { type: 'range', min: .02, max: 1, step: .01, value: br, oninput: () => { br = +sl.value; S.set('br', br); paint(); } });
    const paint = () => { const v = Math.round(br * 255); scr.style.background = `rgb(${v},0,0)`; dot.style.background = `radial-gradient(circle, rgba(${Math.min(255, v + 40)},0,0,1), rgba(${v},0,0,1) 70%)`; };
    scr.append(dot); scr.addEventListener('click', () => { scr.remove(); document.exitFullscreen?.().catch(() => {}); }); ctx.cleanup(() => scr.remove());
    const red = h('label.switch', h('input', { type: 'checkbox', checked: S.get('ui', false), onchange: e => { S.set('ui', e.target.checked); document.documentElement.classList.toggle('red-ui', e.target.checked); } }), h('span.switch-track', h('span.switch-knob')), h('span', 'Uygulamanın tamamını kırmızı yap'));
    if (S.get('ui', false)) document.documentElement.classList.add('red-ui'); ctx.cleanup(() => document.documentElement.classList.remove('red-ui'));
    paint();
    ctx.el.append(card(h('p', 'Kırmızı ışık gözün karanlığa uyumunu (rodopsin) neredeyse bozmaz; gözlem sırasında harita okumak veya ekipman ayarlamak için kullan.'), h('div.spacer'), row(h('span', 'Parlaklık'), h('small', 'düşük tut')), sl, row(btn('Kırmızı ekranı aç', () => { document.body.append(scr); paint(); document.documentElement.requestFullscreen?.().catch(() => {}); navigator.wakeLock?.request('screen').then(l => ctx.cleanup(() => l.release())).catch(() => {}); }, 'primary big')), h('div.spacer'), red),
      card(note('Ekran parlaklığını sistemden de en aza indir. Tam karanlık uyumu 20–30 dakika sürer; beyaz ışık bunu saniyeler içinde sıfırlar. Çıkmak için ekrana dokun.')));
  } },

  '12.12': { mount(ctx) { // Bilgi kartları
    let i = 0; const box = h('div'), dots = h('div.row', { style: { justifyContent:'center', flexWrap:'wrap', gap:'0' } });
    const render = () => { const b = BODIES[i]; box.replaceChildren(h('div.bcard', h('i', { style: { background: b.k === 'sun' ? 'radial-gradient(circle at 40% 35%,#fff4c2,#ffb347 60%,#ff7a2f)' : sphere(b.c), boxShadow: `0 0 40px -6px ${b.c}`, animation: 'rise .5s var(--ease) both' } }), h('div', h('h2', { style: { margin: '0 0 4px' } }, b.n), h('p.note', b.info))),
      h('div.spacer'), h('dl.kv', { style: { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px' } }, ...[['Çap', `${fmt(b.d, 0)} km`], ['Kütle', `${fmt(b.m, b.m < 1 ? 4 : 2)} × 10²⁴ kg`], ['Yüzey çekimi', `${fmt(b.g, 1)} m/s²`], ['Kaçış hızı', `${fmt(b.v, 1)} km/sn`], ['Dönüş (yıldız günü)', `${fmt(Math.abs(b.rot), 1)} sa${b.rot < 0 ? ' (ters yönde)' : ''}`],
        ...(b.day ? [['Güneş günü', `${fmt(b.day, 1)} sa`]] : []), ...(b.a ? [[b.moon ? 'Dünya’ya uzaklık' : 'Güneş’e uzaklık', `${fmt(b.a, b.a < 1 ? 3 : 1)} milyon km`], [b.moon ? 'Yörünge süresi' : 'Yıl', `${fmt(b.p, 1)} gün`]] : []), ['Ortalama sıcaklık', `${fmt(b.t, 0)} °C`]].flatMap(([k, v]) => [h('dt', { style: { color: 'var(--dim)' } }, k), h('dd', { style: { margin: 0, textAlign: 'right', fontFamily: 'var(--mono)' } }, v)])));
      dots.replaceChildren(...BODIES.map((x, j) => h('button', { type: 'button', 'aria-label': x.n, onclick: () => { i = j; render(); ctx.fb.tick(); }, style: { width: '32px', height: '36px', minHeight: 0, padding: 0, border: 0, background: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer' } },   // a finger-sized target around a small dot
        h('i', { style: { width: '10px', height: '10px', borderRadius: '50%', background: j === i ? ctx.color : 'color-mix(in srgb, var(--ink) 22%, transparent)' } })))); };
    let sx = null; box.addEventListener('pointerdown', e => { sx = e.clientX; }); box.addEventListener('pointerup', e => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) { i = (i + (d < 0 ? 1 : -1) + BODIES.length) % BODIES.length; render(); ctx.fb.tick(true); } });
    render();
    ctx.el.append(card(box, h('div.spacer'), dots, row(btn('‹ Önceki', () => { i = (i - 1 + BODIES.length) % BODIES.length; render(); ctx.fb.tick(); }, 'ghost'), btn('Sonraki ›', () => { i = (i + 1) % BODIES.length; render(); ctx.fb.tick(); }, 'ghost'))), card(note('Değerler NASA Goddard Uzay Uçuş Merkezi Gezegen Bilgi Sayfaları’ndan alınmıştır (yuvarlanmış). Kaydırarak geçiş yapabilirsin.')));
  } },
};
void stat; void sunTimes; void moonTimes; void localMidnight; void list; void B;
