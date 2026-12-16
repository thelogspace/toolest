// 02 Measure, the harder three: AR distance (WebXR), barometer (weather model, honestly labelled),
// magnetic field (WMM2025 model + the live sensor where the browser exposes one).
import { h, card, row, btn, readout, stat, segmented, note, css, fmt, canvasBox, gate, errorText, requestMotion, toast } from '../ui.js';
import { placeChip } from './stars.js';
import { magField, decimalYear } from '../lib/wmm.js';

css('sense', `
.baro-card{display:flex;flex-direction:column;gap:10px}
.baro-card .cv-wrap{flex:1 1 auto;min-height:110px;aspect-ratio:auto!important}
@media (orientation:landscape) and (max-height:560px){.baro-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);grid-template-rows:auto auto auto minmax(0,1fr) auto;column-gap:16px;row-gap:8px}.baro-card .cv-wrap{grid-column:2;grid-row:1/-1;height:100%;min-height:0}.baro-card .readout.huge .ro-v{font-size:46px}.baro-card .baro-top{gap:6px}.baro-card .stat-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;align-self:start}.baro-card .stat{padding:6px 8px}.baro-card .stat-l{font-size:10.5px}.baro-card .stat-v{font-size:15px}}
.baro-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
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

// ——— barometer ———
const UNITS = { hPa: [1, 1, 'hPa'], mmHg: [0.750061683, 1, 'mmHg'], inHg: [0.0295299831, 2, 'inHg'], kPa: [0.1, 2, 'kPa'] };
const trendText = d => { const a = Math.abs(d); const s = a < 1 ? 'sabit' : a < 3.5 ? 'yavaş' : a < 6 ? 'hızlı' : 'çok hızlı'; return a < 1 ? 'Sabit' : `${s} ${d > 0 ? 'yükseliyor' : 'düşüyor'}`; };
const hint = (p, d) => d <= -6 ? 'Hızlı düşüş: fırtına ya da sert hava değişimi olası.' : d <= -3.5 ? 'Düşüş sürüyor: hava bozabilir, yağış olasılığı artıyor.' : d >= 3.5 ? 'Yükselen basınç: hava genelde düzeliyor.' : p < 1000 ? 'Alçak basınç: bulutlu ve yağışlı havaya yatkın.' : p > 1022 ? 'Yüksek basınç: genelde açık ve durgun hava.' : 'Belirgin bir değişim yok.';

async function fetchPressure(loc) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat.toFixed(3)}&longitude=${loc.lon.toFixed(3)}&hourly=pressure_msl,surface_pressure&past_days=1&forecast_days=2&timezone=GMT`;
  const r = await fetch(u); if (!r.ok) throw new Error('Hava servisi yanıt vermedi (' + r.status + ')');
  const j = await r.json(); if (!j.hourly) throw new Error('Beklenmeyen yanıt');
  return { t: j.hourly.time.map(s => new Date(s + 'Z').getTime()), msl: j.hourly.pressure_msl, sfc: j.hourly.surface_pressure, elev: j.elevation, at: Date.now(), loc };
}

export default {
  '02.08': { mount(ctx) { // Barometre
    ctx.fit = true;
    const S = ctx.store; let unit = S.get('unit', 'hPa'), data = S.get('data', null);
    const big = readout('—', unit, 'huge'), trend = h('div.baro-trend'), cv = canvasBox(ctx, .5, '', 2), sub = h('p.note'), src = h('p.note');
    const stats = h('div.stat-grid'), sfc = stat('Bulunduğun yerde'), elev = stat('Yükseklik'), d24 = stat('24 saatte');
    stats.append(sfc.el, elev.el, d24.el);
    const place = placeChip(ctx, () => load(true));
    const seg = segmented(Object.keys(UNITS).map(k => [k, k]), unit, v => { unit = v; S.set('unit', v); render(); });
    const cv2 = (v) => { const [k, dp] = UNITS[unit]; return fmt(v * k, dp); };
    function idxNow(d) { const now = Date.now(); let i = d.t.findIndex(t => t > now); return i < 0 ? d.t.length - 1 : Math.max(0, i - 1); }
    function render() {
      if (!data) return;
      const i = idxNow(data), p = data.msl[i], p3 = data.msl[Math.max(0, i - 3)], d3 = p - p3, p24 = data.msl[Math.max(0, i - 24)];
      big.set(cv2(p), UNITS[unit][2]);
      trend.replaceChildren(h('b', d3 > 0.5 ? '↗' : d3 < -0.5 ? '↘' : '→'), h('span', `${trendText(d3)} · 3 saatte ${d3 > 0 ? '+' : ''}${cv2(d3)} ${UNITS[unit][2]}`));
      sfc.set(`${cv2(data.sfc[i])} ${UNITS[unit][2]}`); elev.set(`${fmt(data.elev, 0)} m`); d24.set(`${p - p24 > 0 ? '+' : ''}${cv2(p - p24)} ${UNITS[unit][2]}`);
      sub.textContent = 'Deniz seviyesine indirgenmiş basınç (hava haritalarındaki değer). ' + hint(p, d3);
      src.textContent = `Kaynak: Open-Meteo hava modeli, ${fmt(data.loc.lat, 2)}°, ${fmt(data.loc.lon, 2)}° için · güncelleme ${new Date(data.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}. Tarayıcılar telefonun basınç sensörüne erişemediği için değer ölçüm değil, bölgenin model verisidir.`;
      chart(i);
    }
    function chart(iNow) {
      const g = cv.g, W = cv.w, H = cv.h; if (!W || !data) return; g.clearRect(0, 0, W, H);
      const v = data.msl, n = v.length, lo = Math.min(...v) - 1.5, hi = Math.max(...v) + 1.5, x = i => 50 + i / (n - 1) * (W - 60), y = p => 10 + (hi - p) / (hi - lo) * (H - 30);
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '10px system-ui'; g.textAlign = 'right'; g.textBaseline = 'middle';
      for (let k = 0; k <= 3; k++) { const p = lo + (hi - lo) * k / 3; g.beginPath(); g.moveTo(50, y(p)); g.lineTo(W - 10, y(p)); g.stroke(); g.fillText(cv2(p), 45, y(p)); }
      const acc = getComputedStyle(cv.wrap).getPropertyValue('--accent').trim() || '#FFD60A';
      // past solid, forecast dashed
      g.lineWidth = 2; g.strokeStyle = acc; g.beginPath(); for (let i = 0; i <= iNow; i++) i ? g.lineTo(x(i), y(v[i])) : g.moveTo(x(i), y(v[i])); g.stroke();
      g.setLineDash([5, 4]); g.globalAlpha = .7; g.beginPath(); for (let i = iNow; i < n; i++) i > iNow ? g.lineTo(x(i), y(v[i])) : g.moveTo(x(i), y(v[i])); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillStyle = acc; g.beginPath(); g.arc(x(iNow), y(v[iNow]), 4.5, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (let i = 0; i < n; i += 12) { const d = new Date(data.t[i]); g.fillText(d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (d.getHours() === 0 ? ' ' + d.getDate() : ''), x(i), H - 4); }
      g.fillText('şimdi', x(iNow), y(v[iNow]) - 12);
    }
    async function load(force) {
      const loc = place.get();
      if (!force && data && Date.now() - data.at < 30 * 60000 && Math.abs(data.loc.lat - loc.lat) < .05 && Math.abs(data.loc.lon - loc.lon) < .05) return render();
      src.textContent = 'Basınç verisi alınıyor…';
      try { data = await fetchPressure(loc); S.set('data', data); render(); }
      catch (e) { if (data) { render(); src.textContent += ' (Çevrimdışı: son kayıtlı veri gösteriliyor.)'; } else src.textContent = (navigator.onLine === false ? 'İnternet yok. ' : '') + 'Basınç verisi alınamadı: ' + e.message; }
    }
    cv.onResize = () => data && chart(idxNow(data));
    ctx.every(() => load(false), 10 * 60000);
    const main = card(h('div.baro-top', big.el, seg.el), trend, cv.wrap, stats, h('div.baro-trend', place.el, h('button.sky-loc', { type: 'button', onclick: () => { ctx.fb.tick(); load(true); } }, '↻ Yenile'))); main.classList.add('baro-card', 'grow');
    const foot = card(sub, src); foot.classList.add('fit-hide');
    ctx.el.append(main, foot);
    if (data) render(); load(false);
    ctx.share = () => data && ({ value: big.el.firstChild.textContent, unit: UNITS[unit][2], sub: trend.textContent, rows: [['Yer seviyesi', sfc.el.lastChild.textContent], ['24 saat', d24.el.lastChild.textContent]], image: cv.c });
  } },

  '02.12': { mount(ctx) { // Manyetik alan ölçümü
    const place = placeChip(ctx, () => model());
    const F = readout('—', 'µT', 'huge'), sub = h('p.note.center');
    const decl = stat('Sapma (deklinasyon)'), incl = stat('Eğim (inklinasyon)'), Hh = stat('Yatay bileşen'), Z = stat('Düşey bileşen'), dD = stat('Sapmanın yıllık değişimi'), north = stat('Pusulada gerçek kuzey');
    let exp = null;
    function model() {
      const loc = place.get(), y = decimalYear(new Date()), m = magField(loc.lat, loc.lon, 0, y), m1 = magField(loc.lat, loc.lon, 0, y + 1);
      exp = m;
      F.set(fmt(m.F / 1000, 1), 'µT');
      sub.textContent = `Dünya’nın ana manyetik alanı, ${fmt(loc.lat, 2)}°, ${fmt(loc.lon, 2)}° için (WMM2025 modeli).`;
      decl.set(`${fmt(Math.abs(m.decl), 1)}° ${m.decl >= 0 ? 'doğu' : 'batı'}`); incl.set(`${fmt(m.incl, 1)}° ${m.incl >= 0 ? 'aşağı' : 'yukarı'}`);
      Hh.set(`${fmt(m.H / 1000, 1)} µT`); Z.set(`${fmt(m.Z / 1000, 1)} µT`);
      const ch = (m1.decl - m.decl) * 60; dD.set(`${ch >= 0 ? '+' : ''}${fmt(ch, 1)}′ / yıl`);
      north.set(`manyetik kuzeyin ${fmt(Math.abs(m.decl), 1)}° ${m.decl >= 0 ? 'batısı' : 'doğusu'}`);
    }
    // live sensor (Generic Sensor API). Chrome ships it behind a flag, so most browsers will say no, honestly.
    const live = h('div.mag-live'), liveRead = readout('—', 'µT', 'mid'), dev = h('p.note.center');
    const startLive = async () => {
      if (!('Magnetometer' in window)) throw Object.assign(new Error('Bu tarayıcı ham manyetometre verisini sitelere açmıyor (Chrome’da “Generic Sensor Extra Classes” ayarı gerekir; Safari’de yok). Model değerleri yine de geçerlidir.'), { name: 'Unsupported' });
      try { const p = await navigator.permissions.query({ name: 'magnetometer' }); if (p.state === 'denied') throw Object.assign(new Error('denied'), { name: 'NotAllowedError' }); } catch (e) { if (e.name === 'NotAllowedError') throw e; }
      const s = new window.Magnetometer({ frequency: 10 }); let sm = null;
      s.addEventListener('reading', () => {
        const b = Math.hypot(s.x, s.y, s.z); sm = sm == null ? b : sm + (b - sm) * .2; liveRead.set(fmt(sm, 1), 'µT');
        if (exp) { const d = sm - exp.F / 1000; dev.textContent = Math.abs(d) > 25 ? `Beklenenden ${fmt(Math.abs(d), 0)} µT ${d > 0 ? 'güçlü' : 'zayıf'}: yakında mıknatıs, metal ya da elektronik var.` : 'Ölçüm, bölgenin doğal alanıyla uyumlu.'; }
      });
      s.addEventListener('error', e => { dev.textContent = errorText(e.error || e); });
      s.start(); ctx.cleanup(() => s.stop());
      live.replaceChildren(liveRead.el, dev);
    };
    live.append(gate({ title: 'Canlı sensör', text: 'Telefonun manyetometresinden anlık alan şiddetini oku; mıknatıs ya da metal yaklaştırınca değer yükselir.', button: 'Sensörü başlat', run: startLive }));
    ctx.el.append(card(F.el, sub, h('div.stat-grid', decl.el, incl.el, Hh.el, Z.el, dD.el, north.el), h('div.row', place.el)), card(h('div.label', 'CANLI ÖLÇÜM'), live),
      card(note('Model: NOAA/BGS World Magnetic Model 2025 (2025–2030 için geçerli; NOAA test değerleriyle doğrulandı). Yerel kayaçlar, binalar ve elektronik cihazlar gerçek değeri birkaç µT ile onlarca µT arasında saptırabilir.')));
    model();
    ctx.share = () => exp && ({ value: fmt(exp.F / 1000, 1), unit: 'µT', sub: 'Manyetik alan (WMM2025)', rows: [['Sapma', decl.el.lastChild.textContent], ['Eğim', incl.el.lastChild.textContent]] });
  } },

  '02.05': { mount(ctx) { // AR mesafe ölçümü
    const out = readout('—', '', 'mid'), list = h('div.list'), status = note(''), resCard = card(out.el, list); resCard.hidden = true;
    const can = !!(navigator.xr && navigator.xr.isSessionSupported);
    const g = gate({ title: 'Artırılmış gerçeklikle ölç', text: 'Kamerayı zemine ya da bir yüzeye tut, beliren halkayı ölçmek istediğin noktaya getir ve dokun. İkinci dokunuşta iki nokta arasındaki gerçek mesafe ölçülür.', button: 'AR’ı başlat',
      unsupported: can ? null : 'Bu tarayıcı WebXR desteklemiyor. Android’de güncel Chrome ve “Google Play Hizmetleri (AR)” gerekir; iPhone’da Safari web AR’yi desteklemiyor.', run: () => startAR() });
    if (can) navigator.xr.isSessionSupported('immersive-ar').then(ok => { if (!ok) { g.querySelector('button')?.remove(); g.append(h('p.note.warn', 'Bu cihazda AR oturumu açılamıyor (ARCore yok ya da tarayıcı izin vermiyor).')); } }).catch(() => {});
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
        if (pts.length % 2 === 0) { results.push(dist(pts[pts.length - 2], pts[pts.length - 1])); show(); ctx.fb.success(); }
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
    ctx.el.append(resCard, g, status, card(note('Mesafeler telefonun AR takibiyle (ARCore) ölçülür; iyi ışıkta ve dokulu yüzeylerde birkaç santimetre doğrulukla çalışır. Parlak, düz renkli ya da hareketli yüzeylerde sapma artar.')));
    ctx.share = () => results.length && ({ value: fmtLen(results[results.length - 1]), sub: 'AR mesafe ölçümü', rows: results.slice(-4).map((d, i) => [`Ölçüm ${i + 1}`, fmtLen(d)]) });
  } },
};
const fmtLen = m => m < 1 ? `${fmt(m * 100, 1)} cm` : `${fmt(m, 2)} m`;
