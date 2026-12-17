// 02 Metric — sensors. Every reading shows its uncertainty / source; permission denial keeps the tool alive.
import { h, card, row, grid, btn, readout, stat, segmented, note, label, requestMotion, errorText, gauge, canvasBox, css, fmt, fmtFixed, toast } from '../ui.js';
import { lineChart } from '../lib/chart.js';
import { haversine } from '../lib/astro.js';
import { headingFrom } from '../lib/heading.js';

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
    } else status.textContent = errorText(e);
  });
  go();
}
export function sensors(ctx, handlers) {
  const status = note(''); let got = false, on = false;
  const start = async () => {
    await requestMotion();
    if (on) return; on = true;
    for (const [ev, fn] of Object.entries(handlers)) ctx.listen(window, ev, e => { got = true; fn(e); });
    ctx.later(() => { if (!got) status.textContent = 'Sensör verisi gelmiyor. Bu cihazda uygun sensör yok olabilir (masaüstü bilgisayarlarda normaldir) ya da tarayıcı engelliyor. Uygulama HTTPS üzerinden açılmalıdır.'; }, 1800);
  };
  motionStart(ctx, start, status);
  return status;
}
export function geoWatch(ctx, onPos, onErr) {
  // starts on arrival (the browser asks once if it has to); the position is used on this screen only, never stored
  const status = note('Konum aranıyor… Konum yalnızca bu ekranda işlenir, saklanmaz.');
  if (!navigator.geolocation) { status.textContent = 'Konum servisi desteklenmiyor.'; return status; }
  const id = navigator.geolocation.watchPosition(p => { status.textContent = ''; onPos(p); }, e => { status.textContent = errorText(e); onErr && onErr(e); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  ctx.cleanup(() => navigator.geolocation.clearWatch(id));
  return status;
}
const normAngle = a => { while (a > 90) a -= 180; while (a < -90) a += 180; return a; };

css('metric', `
.vial{position:relative;width:min(78vw,300px);aspect-ratio:1;margin:8px auto;border-radius:50%;background:radial-gradient(circle at 40% 35%,rgba(180,255,170,.18),rgba(40,90,50,.35) 60%,rgba(10,25,15,.8));border:2px solid rgba(255,255,255,.12);box-shadow:inset 0 0 40px rgba(0,0,0,.6),0 20px 40px -20px #000}
.vial::before,.vial::after{content:'';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid rgba(255,255,255,.35);border-radius:50%}
.vial::before{width:18%;height:18%}.vial::after{width:56%;height:56%;border-style:dashed;opacity:.4}
.bubble{position:absolute;left:50%;top:50%;width:16%;height:16%;margin:-8% 0 0 -8%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#d9ffcf 40%,rgba(200,255,190,.4));box-shadow:0 0 18px rgba(210,255,200,.8);transition:transform .08s linear}
.vial.level{box-shadow:inset 0 0 40px rgba(0,0,0,.6),0 0 40px -6px #86efac}
.tube{position:relative;height:34px;border-radius:17px;background:linear-gradient(180deg,rgba(40,90,50,.5),rgba(10,25,15,.8));border:1px solid rgba(255,255,255,.12);margin:12px 0;overflow:hidden}
.tube i{position:absolute;top:5px;left:50%;width:44px;height:22px;margin-left:-22px;border-radius:11px;background:radial-gradient(circle at 35% 30%,#fff,#d9ffcf 50%,rgba(200,255,190,.4));transition:transform .08s linear}
.tube::before,.tube::after{content:'';position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.4);left:calc(50% - 26px)}.tube::after{left:calc(50% + 26px)}
.rose{position:relative;width:min(82vw,320px);aspect-ratio:1;margin:6px auto}
.rose svg{width:100%;height:100%;transition:transform .12s linear}
.rose .lubber{position:absolute;left:50%;top:-9px;width:4px;height:22px;margin-left:-2px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px var(--surface)}
.cube-stage{perspective:700px;height:200px;display:grid;place-items:center}
.cube{position:relative;width:110px;height:110px;transform-style:preserve-3d;transition:transform .06s linear}
.cube b{position:absolute;inset:0;border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);display:grid;place-items:center;font:700 12px var(--mono);color:var(--ink);backface-visibility:visible}
`);

export default {
  '02.01': { mount(ctx) { // Cetvel
    const S = ctx.store; let pxmm = S.get('pxmm', 96 / 25.4), unit = S.get('unit', 'cm'), mark = null;
    const cv = canvasBox(ctx, 1.55), info = readout('—', '', 'mid');
    const u = segmented([['cm', 'cm / mm'], ['in', 'inç']], unit, v => { unit = v; S.set('unit', v); draw(); });
    function draw() {
      const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#dfe6f6'; g.fillStyle = '#c8d2ea'; g.font = '600 11px ui-monospace,monospace'; g.lineWidth = 1;
      const step = unit === 'cm' ? pxmm : pxmm * 25.4 / 16, n = Math.floor(H / step);
      for (let i = 0; i <= n; i++) {
        const y = i * step + .5, big = unit === 'cm' ? i % 10 === 0 : i % 16 === 0, mid = unit === 'cm' ? i % 5 === 0 : i % 8 === 0;
        const L = big ? 40 : mid ? 26 : unit === 'in' && i % 4 === 0 ? 20 : 13;
        g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); g.beginPath(); g.moveTo(W, y); g.lineTo(W - L, y); g.stroke();
        if (big && i) g.fillText(unit === 'cm' ? i / 10 : i / 16, 46, y + 4);
      }
      if (mark != null) {
        g.strokeStyle = ctx.color; g.lineWidth = 2; g.shadowColor = ctx.color; g.shadowBlur = 10; g.beginPath(); g.moveTo(0, mark); g.lineTo(W, mark); g.stroke(); g.shadowBlur = 0;
        const mm = mark / pxmm; info.set(unit === 'cm' ? fmtFixed(mm / 10, 2) : fmtFixed(mm / 25.4, 3), unit === 'cm' ? 'cm' : 'inç');
      }
    }
    cv.onResize = draw;
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const r = cv.c.getBoundingClientRect(); mark = e.clientY - r.top; draw(); ctx.fb.tick(); });
    cv.c.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') { const r = cv.c.getBoundingClientRect(); const m = e.clientY - r.top; if (Math.round(m / pxmm) !== Math.round((mark || 0) / pxmm)) ctx.fb.tick(); mark = m; draw(); } });
    // calibration with an ID-1 card (85.60 mm)
    const cardBox = h('div', { style: { height: '54px', border: '2px dashed var(--accent)', borderRadius: '8px', margin: '10px 0', display: 'grid', placeItems: 'center', fontSize: '12px', color: 'var(--muted)' } }, 'Banka kartını buraya koy');
    const sl = h('input', { type: 'range', min: 2, max: 9, step: .005, value: pxmm, oninput: () => { pxmm = +sl.value; cardBox.style.width = (85.6 * pxmm) + 'px'; S.set('pxmm', pxmm); draw(); } });
    cardBox.style.width = (85.6 * pxmm) + 'px';
    ctx.el.append(card(u.el, cv.wrap, h('div.spacer'), info.el, note('Cetvelin üzerine dokunup sürükleyerek ölç. 0 noktası kutunun üst kenarıdır.')),
      card(label('KALİBRASYON'), cardBox, sl, note('Ekran fiziksel boyutunu tarayıcıya bildirmez. Kesikli kutunun genişliğini standart bir banka kartıyla (85,60 mm) eşitle; ayar bu cihaz için saklanır.')));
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
    cv.c.addEventListener('pointerup', () => { drag = null; });
    ctx.el.append(card(cv.wrap, h('div.spacer'), out.el, note('Kolların uçlarını sürükle. Nesneyi ekranın üzerine koyup kolları kenarlarına hizala.')));
  } },

  '02.03': { mount(ctx) { // Su terazisi
    const S = ctx.store; let off = S.get('off', { b: 0, g: 0 }), cur = { b: 0, g: 0 }, wasLevel = false;
    const bub = h('i.bubble'), vial = h('div.vial', bub), tx = h('i'), tube = h('div.tube', tx);
    const sx = stat('Sağ–sol'), sy = stat('Ön–arka');
    const sens = sensors(ctx, { deviceorientation: e => {
      if (e.beta == null) return; cur = { b: e.beta, g: e.gamma };
      const b = e.beta - off.b, gm = e.gamma - off.g, k = 3.2;
      const x = Math.max(-42, Math.min(42, -gm * k)), y = Math.max(-42, Math.min(42, -b * k));
      bub.style.transform = `translate(${x * 2.4}%, ${y * 2.4}%)`; tx.style.transform = `translateX(${Math.max(-120, Math.min(120, -gm * 8))}px)`;
      sx.set(fmtFixed(gm, 1) + '°'); sy.set(fmtFixed(b, 1) + '°');
      const lv = Math.abs(b) < .5 && Math.abs(gm) < .5; vial.classList.toggle('level', lv); if (lv && !wasLevel) ctx.fb.tick(true); wasLevel = lv;
    } });
    ctx.el.append(card(vial, tube, grid(2, sx.el, sy.el), h('div.spacer'), row(btn('Sıfırla (kalibre et)', () => { off = { ...cur }; S.set('off', off); toast('Bu konum sıfır kabul edildi'); }), btn('Fabrika', () => { off = { b: 0, g: 0 }; S.set('off', off); }, 'ghost')), sens),
      card(note('Telefonu düz bir yüzeye koy. Merkezde ±0,5° içinde yeşil parıltı ve tık hissedilir. Kamera çıkıntısı varsa “Sıfırla” ile bilinen düz bir yüzeyde kalibre et.')));
  } },

  '02.04': { mount(ctx) { // Eğimölçer
    let mode = 'edge';
    const gg = gauge({ min: -90, max: 90, unit: 'DERECE', ticks: 6, format: v => fmtFixed(v, 1) });
    const pct = stat('Eğim (%)'), ratio = stat('Oran');
    const seg = segmented([['edge', 'Kenar üstünde'], ['flat', 'Yüzeyde']], mode, v => { mode = v; });
    const sens = sensors(ctx, { devicemotion: e => {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
      let deg;
      if (mode === 'edge') deg = normAngle(Math.atan2(a.x, a.y) * 180 / Math.PI);
      else { const m = Math.hypot(a.x, a.y, a.z) || 9.81; deg = Math.acos(Math.min(1, Math.abs(a.z) / m)) * 180 / Math.PI; }
      gg.set(deg); const t = Math.tan(Math.abs(deg) * Math.PI / 180);
      pct.set(Math.abs(deg) > 89 ? '∞' : fmtFixed(t * 100, 1) + ' %'); ratio.set(t < 1e-3 ? 'düz' : `1 : ${fmtFixed(1 / t, 1)}`);
    } });
    ctx.el.append(card(seg.el, gg.el, grid(2, pct.el, ratio.el), sens), card(note('“Kenar üstünde”: telefonu uzun kenarı üzerine dik koy, eğimi ölç. “Yüzeyde”: telefonu eğimli yüzeye yatır. İvmeölçer yer çekimi vektöründen hesaplanır; titreşim ölçümü etkiler.')));
  } },

  '02.06': { mount(ctx) { // Pusula
    const ticks = [];
    for (let d = 0; d < 360; d += 5) { const big = d % 30 === 0, a = d * Math.PI / 180; ticks.push(`<line x1="${100 + Math.sin(a) * 92}" y1="${100 - Math.cos(a) * 92}" x2="${100 + Math.sin(a) * (big ? 80 : 86)}" y2="${100 - Math.cos(a) * (big ? 80 : 86)}" stroke="${d === 0 ? '#ff6b6b' : 'rgba(220,230,250,' + (big ? .8 : .35) + ')'}" stroke-width="${big ? 2 : 1}"/>`); if (big && d % 90) ticks.push(`<text x="${100 + Math.sin(a) * 70}" y="${100 - Math.cos(a) * 70 + 3}" fill="#8e9ab6" font-size="8" text-anchor="middle" font-family="monospace">${d}</text>`); }
    const card4 = [['K', 0, '#ff6b6b'], ['D', 90, '#dfe6f6'], ['G', 180, '#dfe6f6'], ['B', 270, '#dfe6f6']].map(([t, d, c]) => { const a = d * Math.PI / 180; return `<text x="${100 + Math.sin(a) * 66}" y="${100 - Math.cos(a) * 66 + 5}" fill="${c}" font-size="15" font-weight="700" text-anchor="middle" font-family="system-ui">${t}</text>`; }).join('');
    const rose = h('div.rose', { html: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="97" fill="rgba(10,14,26,.8)" stroke="rgba(255,255,255,.12)"/>${ticks.join('')}${card4}<path d="M100 34 L108.5 104 Q100 99 91.5 104Z" fill="#ff5a52"/><circle cx="100" cy="100" r="5" fill="#fff"/></svg><div class="lubber"></div>` });
    rose.classList.add('wait');   // no needle until the sensor has spoken
    const deg = readout('—', '°', 'mid'), dir = h('div.label.center', 'SENSÖR BEKLENİYOR'), src = note('');
    const names = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
    // turn: the dial's angle kept unwrapped (it may pass 360 or go below 0), so crossing north moves it a few
    // degrees, never a full spin back the long way (that spin read as a second, ghost needle)
    let smooth = null, turn = 0, lastTick = -1;
    const apply = hd => {
      if (smooth == null) { smooth = hd; turn = hd; rose.classList.remove('wait'); } let d = hd - smooth; if (d > 180) d -= 360; if (d < -180) d += 360;
      smooth = (smooth + d * .25 + 360) % 360; turn += d * .25;
      rose.firstChild.style.transform = `rotate(${(-turn).toFixed(2)}deg)`; const sh = Math.round(smooth) % 360; deg.set(sh); dir.textContent = names[Math.round(smooth / 45) % 8].toUpperCase();
      const t = Math.round(smooth / 15) % 24; if (t !== lastTick) { if (lastTick >= 0) ctx.fb.tick(t % 6 === 0); lastTick = t; }
    };
    const sens = sensors(ctx, {
      deviceorientation: e => {
        if (e.webkitCompassHeading != null) { src.textContent = `Kaynak: iOS manyetik pusula · doğruluk ±${Math.round(e.webkitCompassAccuracy ?? 0)}°`; apply(e.webkitCompassHeading); }
        else if (e.absolute) { const hd = headingFrom(e); if (hd != null) { src.textContent = 'Kaynak: mutlak yönelim sensörü (manyetik kuzey), eğime göre düzeltilmiş.'; apply(hd); } }
      },
      deviceorientationabsolute: e => { const hd = headingFrom(e); if (hd != null) { src.textContent = 'Kaynak: mutlak yönelim sensörü (manyetik kuzey), eğime göre düzeltilmiş.'; apply(hd); } },
    });
    ctx.el.append(card(rose, deg.el, dir, src, sens), card(note('Gösterilen yön manyetik kuzeydir; coğrafi kuzeyle farkı (sapma) Türkiye’de yaklaşık 5–6° doğudur. Metal nesneler ve mıknatıslar ölçümü bozar. Kalibrasyon için telefonu havada “8” çiz.')));
  } },

  '02.07': { mount(ctx) { // Rakımölçer
    const alt = readout('—', 'm', 'huge'), acc = stat('Dikey doğruluk'), mn = stat('En düşük'), mx = stat('En yüksek'), sp = stat('Örnek sayısı');
    let lo = Infinity, hi = -Infinity, n = 0;
    const g = geoWatch(ctx, p => {
      const a = p.coords.altitude; if (a == null) { alt.set('—'); acc.set('Cihaz rakım vermiyor'); return; }
      n++; lo = Math.min(lo, a); hi = Math.max(hi, a); alt.set(fmt(a, 0)); acc.set(p.coords.altitudeAccuracy != null ? `±${Math.round(p.coords.altitudeAccuracy)} m` : 'bilinmiyor'); mn.set(fmt(lo, 0) + ' m'); mx.set(fmt(hi, 0) + ' m'); sp.set(n);
    });
    ctx.el.append(card(alt.el, grid(2, acc.el, sp.el, mn.el, mx.el), g), card(note('GPS rakımı yataydaki konumdan daha belirsizdir (tipik ±10–30 m). Standarda göre değer WGS84 elipsoidine göredir; bazı cihazlar deniz seviyesine çevrilmiş değer verir. Barometrik sensöre web üzerinden erişilemez.')));
  } },

  '02.09': { mount(ctx) { // GPS hızölçer
    const S = ctx.store; let unit = S.get('unit', 'kmh');
    const U = { kmh: [3.6, 'km/sa', 200], mph: [2.236936, 'mph', 130], ms: [1, 'm/s', 60], kn: [1.943844, 'knot', 110] };
    let gg; const wrap = h('div');
    const mk = () => { gg = gauge({ min: 0, max: U[unit][2], unit: U[unit][1].toUpperCase(), ticks: 10, format: v => fmt(v, 0) }); wrap.replaceChildren(gg.el); };
    mk();
    const seg = segmented(Object.entries(U).map(([k, v]) => [k, v[1]]), unit, v => { unit = v; S.set('unit', v); mk(); });
    const mxS = stat('Maksimum'), avS = stat('Ortalama'), dS = stat('Mesafe'), aS = stat('Konum doğruluğu');
    let last = null, dist = 0, max = 0, t0 = null, tl = 0;
    const g = geoWatch(ctx, p => {
      const c = p.coords; let v = c.speed;
      if (last) { const d = haversine(last.coords.latitude, last.coords.longitude, c.latitude, c.longitude), dt = (p.timestamp - last.timestamp) / 1000; if (c.accuracy < 30 && d > c.accuracy * .3) { dist += d; } if ((v == null || isNaN(v)) && dt > 0) v = d / dt; }
      if (t0 == null) t0 = p.timestamp; tl = p.timestamp; last = p; v = Math.max(0, v || 0); max = Math.max(max, v);
      const k = U[unit][0]; gg.set(v * k); mxS.set(fmt(max * k, 1)); avS.set(tl > t0 ? fmt(dist / ((tl - t0) / 1000) * k, 1) : '—'); dS.set(dist > 1000 ? fmt(dist / 1000, 2) + ' km' : fmt(dist, 0) + ' m'); aS.set(`±${Math.round(c.accuracy)} m`);
    });
    ctx.el.append(card(seg.el, wrap, grid(2, mxS.el, avS.el, dS.el, aS.el), h('div.spacer'), row(btn('Sıfırla', () => { dist = 0; max = 0; t0 = null; }, 'ghost')), g), card(note('Hız, GPS Doppler ölçümünden (varsa) veya ardışık konumlardan hesaplanır. Kapalı alanda ve düşük hızlarda belirsizlik artar. Araç kullanırken ekrana bakma.')));
  } },

  '02.10': { mount(ctx) { // İvmeölçer
    const ch = lineChart(ctx, { series: [{ name: 'x', color: '#ff7a90' }, { name: 'y', color: '#86efac' }, { name: 'z', color: '#8ab4ff' }], min: -15, max: 15, unit: '' });
    const tot = readout('0,00', 'm/s²', 'mid'), pk = stat('Tepe'), gs = stat('g cinsinden'); let peak = 0, inc = false;
    const seg = segmented([['lin', 'Doğrusal (yerçekimsiz)'], ['grav', 'Yerçekimi dahil']], 'lin', v => { inc = v === 'grav'; peak = 0; });
    const sens = sensors(ctx, { devicemotion: e => {
      const a = (!inc && e.acceleration && e.acceleration.x != null) ? e.acceleration : e.accelerationIncludingGravity; if (!a || a.x == null) return;
      ch.push([a.x, a.y, a.z]); const m = Math.hypot(a.x, a.y, a.z); peak = Math.max(peak, m);
      tot.set(fmtFixed(m, 2)); pk.set(fmtFixed(peak, 2) + ' m/s²'); gs.set(fmtFixed(m / 9.80665, 3) + ' g');
    } });
    ctx.el.append(card(seg.el, tot.el, h('div.spacer'), ch.el, h('div.spacer'), grid(2, pk.el, gs.el), h('div.spacer'), row(btn('Tepeyi sıfırla', () => { peak = 0; }, 'ghost')), sens));
  } },

  '02.11': { mount(ctx) { // Jiroskop
    const ch = lineChart(ctx, { series: [{ name: 'α', color: '#ff7a90' }, { name: 'β', color: '#86efac' }, { name: 'γ', color: '#8ab4ff' }], min: -400, max: 400 });
    const faces = [['ÖN', 'translateZ(55px)'], ['ARKA', 'rotateY(180deg) translateZ(55px)'], ['SAĞ', 'rotateY(90deg) translateZ(55px)'], ['SOL', 'rotateY(-90deg) translateZ(55px)'], ['ÜST', 'rotateX(90deg) translateZ(55px)'], ['ALT', 'rotateX(-90deg) translateZ(55px)']];
    const cube = h('div.cube', faces.map(([t, tr]) => h('b', { style: { transform: tr } }, t)));
    const o = stat('Yönelim (α, β, γ)');
    const sens = sensors(ctx, {
      devicemotion: e => { const r = e.rotationRate; if (r && r.alpha != null) ch.push([r.alpha, r.beta, r.gamma]); },
      deviceorientation: e => { if (e.beta == null) return; cube.style.transform = `rotateX(${e.beta}deg) rotateY(${-e.gamma}deg) rotateZ(${e.alpha || 0}deg)`; o.set(`${Math.round(e.alpha || 0)}°, ${Math.round(e.beta)}°, ${Math.round(e.gamma)}°`); },
    });
    ctx.el.append(card(h('div.cube-stage', cube), o.el, sens), card(label('DÖNÜŞ HIZI (°/s)'), ch.el));
  } },
};
