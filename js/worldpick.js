// "Dünya" place picker: a globe you spin, zoom and tap, a city search and the GPS button.
// Opens in a sheet; resolves with { lat, lon, name, cc, tz } or null when closed without a choice.
import { h, css, btn, getPosition, errorText, fmt, clearButton } from './ui.js';
import { store } from './store.js';
import { fb } from './feedback.js';
import { reduced } from './motion.js';
import { icon } from './icons.js';

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const DEVICE_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })();
let regionNames = null;
try { regionNames = new Intl.DisplayNames(['tr'], { type: 'region' }); } catch {}
export const countryName = cc => { if (!cc) return ''; try { return regionNames ? regionNames.of(cc) : cc; } catch { return cc; } };
export const coordText = (lat, lon) => `${fmt(Math.abs(lat), 2)}° ${lat >= 0 ? 'K' : 'G'}, ${fmt(Math.abs(lon), 2)}° ${lon >= 0 ? 'D' : 'B'}`;
export function placeLabel(p) { return p ? (p.name || coordText(p.lat, p.lon)) : 'Konum seç'; }

css('worldpick', `
.wpick .sheet-body{display:flex;flex-direction:column;gap:10px;overflow:hidden;padding-bottom:calc(var(--off,0px) + var(--safe-b) + 14px)}
.wp-search{display:flex;align-items:center;gap:8px;background:var(--fill2);border-radius:12px;padding:0 12px;min-height:44px;flex:0 0 auto}
.wp-search .ico{width:18px;height:18px;color:var(--dim);flex:0 0 auto}
.wp-search input{all:unset;flex:1;font-size:17px;min-width:0;color:var(--ink)}
.wp-search input::placeholder{color:var(--dim)}
.wp-stage{position:relative;flex:1 1 auto;min-height:160px;border-radius:18px;overflow:hidden;touch-action:none;background:radial-gradient(circle at 50% 45%,rgba(80,140,220,.10),transparent 70%)}
.wp-stage canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
.wp-stage.off{display:none}
@media (orientation:landscape) and (max-height:560px){.wpick .sheet-body{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;column-gap:14px}.wp-stage,.wp-stage.off{display:block;grid-column:1;grid-row:1/5;min-height:0}.wp-search,.wp-list,.wp-sel,.wp-acts{grid-column:2}.wp-list{grid-row:2}.wp-sel{grid-row:3;align-self:end}.wp-acts{grid-row:4}.wp-acts{min-width:0}.wp-acts .btn{min-height:44px;font-size:14px;padding:0 6px;min-width:0;overflow:hidden;text-overflow:ellipsis}}
.wp-zoom{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:6px}
.wp-zoom button{all:unset;cursor:pointer;width:38px;height:38px;border-radius:12px;background:var(--surface2);color:var(--ink);display:grid;place-items:center;font:600 22px/1 system-ui;box-shadow:0 2px 10px rgba(0,0,0,.25)}
.wp-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -6px}
.wp-list button{all:unset;cursor:pointer;display:flex;align-items:baseline;gap:8px;width:calc(100% - 12px);padding:11px 6px;border-bottom:.5px solid var(--line)}
.wp-list button b{font-weight:600}
.wp-list button span{color:var(--muted);font-size:14px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wp-list button small{color:var(--dim);font:12px var(--mono)}
.wp-list p{color:var(--dim);text-align:center;margin:30px 0}
.wp-sel{flex:0 0 auto;display:flex;align-items:center;gap:10px;min-height:44px}
.wp-sel div{flex:1;min-width:0}
.wp-sel b{display:block;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wp-sel small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wp-acts{flex:0 0 auto;display:flex;gap:10px}
.wp-acts .btn{flex:1 1 0;padding:0 12px}
`);

// ——— data (lazy) ———
let DATA = null;
async function loadData() {
  if (DATA) return DATA;
  const W = await import('./lib/world.js');
  const rings = (list, unit) => list.map(a => {
    const n = a.length / 2, la = new Float32Array(n), lo = new Float32Array(n);
    let x = 0, y = 0, cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < n; i++) { x += a[2 * i]; y += a[2 * i + 1]; lo[i] = x * unit * D2R; la[i] = y * unit * D2R; }
    // precomputed unit vectors: projection is then a few multiply-adds per point
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const c = Math.cos(la[i]); X[i] = c * Math.cos(lo[i]); Y[i] = c * Math.sin(lo[i]); Z[i] = Math.sin(la[i]); cx += X[i]; cy += Y[i]; cz += Z[i]; }
    const m = Math.hypot(cx, cy, cz) || 1; cx /= m; cy /= m; cz /= m;
    let rad = 0; for (let i = 0; i < n; i++) rad = Math.max(rad, Math.acos(Math.max(-1, Math.min(1, X[i] * cx + Y[i] * cy + Z[i] * cz))));
    return { X, Y, Z, n, c: [cx, cy, cz], rad, big: m < n * .2 };
  });
  const norm = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const cities = W.CITIES.map(([name, cc, lat, lon, tz, rank]) => {
    const country = countryName(cc), la = lat * D2R, lo = lon * D2R;
    return { name, cc, lat, lon, tz: W.TZ[tz], rank, country, key: norm(name), ckey: norm(country), v: [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)] };
  });
  DATA = { land: rings(W.LAND, .1), land50: rings(W.LAND50, .05), borders: rings(W.BORDERS, .1), cities, norm };
  return DATA;
}
const unit = (lat, lon) => { const la = lat * D2R, lo = lon * D2R; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; };
function nearestCity(cities, lat, lon) {
  const v = unit(lat, lon); let best = null, bd = -2;
  for (const c of cities) { const d = c.v[0] * v[0] + c.v[1] * v[1] + c.v[2] * v[2]; if (d > bd) { bd = d; best = c; } }
  return best ? { city: best, km: Math.acos(Math.min(1, bd)) * 6371 } : null;
}
// A place from a raw coordinate: named after the nearest listed city when it is close.
export async function placeAt(lat, lon, tz) {
  const D = await loadData(), n = nearestCity(D.cities, lat, lon);
  const near = n && n.km < 40;
  return { lat, lon, name: near ? n.city.name : coordText(lat, lon), cc: n && n.km < 400 ? n.city.cc : '', tz: tz || (n ? n.city.tz : DEVICE_TZ) };
}

export async function pickPlace(openSheet, current, opts = {}) {
  const D = await loadData();
  return new Promise(resolve => {
    let done = false;
    const s = openSheet({ title: opts.title || 'Konum seç', detent: 'full', cls: 'wpick', onClose: () => { finish(null); } });
    function finish(v) { if (done) return; done = true; stop(); resolve(v); }

    let sel = current && Number.isFinite(current.lat) ? { ...current } : { lat: 41.0082, lon: 28.9784, name: 'İstanbul', cc: 'TR', tz: 'Europe/Istanbul' };
    // opens on the whole globe, then glides in to the current place
    const view = { lon: sel.lon * D2R - (reduced() ? 0 : .5), lat: Math.max(-1.2, Math.min(1.2, sel.lat * D2R)) * .6, k: reduced() ? 2.4 : 1 };
    let anim = null, vel = null, dirty = true, raf = 0, alive = true;

    // ——— DOM ———
    const input = h('input', { type: 'search', placeholder: 'Şehir veya ülke ara', autocomplete: 'off', spellcheck: false, enterkeyhint: 'search' });
    const search = h('label.wp-search', icon('search'), input, clearButton(input));
    const cv = h('canvas', { role: 'img', 'aria-label': 'Dünya küresi: döndürmek için sürükle, seçmek için dokun' });
    const zin = h('button', { type: 'button', 'aria-label': 'Yakınlaştır' }, '+'), zout = h('button', { type: 'button', 'aria-label': 'Uzaklaştır' }, '−');
    const stage = h('div.wp-stage', cv, h('div.wp-zoom', zin, zout));
    const listEl = h('div.wp-list'); listEl.hidden = true;
    const selName = h('b'), selSub = h('small');
    const selRow = h('div.wp-sel', h('span', { style: { fontSize: '22px' }, 'aria-hidden': 'true' }, '📍'), h('div', selName, selSub));
    const gpsBtn = btn('Konumumu kullan', useGps);
    const okBtn = btn('Bu konumu kullan', () => { fb.success && fb.success(); finish(sel); s.close(); }, 'primary');
    const places=store.tool('_global');
    const saved=btn('★',()=>{
      const p=openSheet({title:'Gözlem noktalarım',detent:'half'});
      const points=places.get('points',[]);
      const render=()=>p.body.replaceChildren(
        btn('Seçili konumu kaydet',()=>{
          if(points.some(v=>v.lat===sel.lat&&v.lon===sel.lon))return;
          if(points.length>=30)return;
          points.unshift({...sel});places.set('points',points);render();
        },'primary'),
        ...points.map((v,i)=>h('div.row',btn(v.name||v.lat.toFixed(3)+', '+v.lon.toFixed(3),()=>{choose(v);p.close();}),
          btn('Sil',()=>{points.splice(i,1);places.set('points',points);render();},'ghost'))));
      render();
    },'ghost');
    saved.setAttribute('aria-label','Gözlem noktalarım');
    if(!opts.view) {const parent=h('div.row',search,saved);search.style.flex='1';parent.style.flex='none';s.body.append(parent);}
    s.body.append(...(opts.view?[search]:[]), stage, listEl, selRow, opts.view ? h('div.wp-acts', btn('Koordinatları kopyala', () => { navigator.clipboard && navigator.clipboard.writeText(`${sel.lat.toFixed(5)}, ${sel.lon.toFixed(5)}`).then(() => fb.success && fb.success()).catch(() => {}); })) : h('div.wp-acts', gpsBtn, okBtn));

    function showSel() {
      selName.textContent = placeLabel(sel);
      const bits = [];
      if (sel.cc) bits.push(countryName(sel.cc));
      bits.push(coordText(sel.lat, sel.lon));
      if (sel.tz) bits.push(gmt(sel.tz));
      selSub.textContent = bits.join(' · ');
    }
    showSel();

    // ——— search ———
    input.addEventListener('input', () => {
      const q = D.norm(input.value.trim());
      if (!q) { listEl.hidden = true; stage.classList.remove('off'); dirty = true; return; }
      const hits = [];
      for (const c of D.cities) {
        const i = c.key.indexOf(q), j = c.ckey.indexOf(q);
        if (i < 0 && j < 0) continue;
        hits.push([i === 0 ? 0 : i > 0 ? 1 : 2, c.rank, c]);
      }
      hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].name.localeCompare(b[2].name, 'tr'));
      listEl.replaceChildren(...(hits.length ? hits.slice(0, 60).map(([, , c]) => h('button', { type: 'button', onclick: () => choose(c) }, h('b', c.name), h('span', c.country), h('small', `${fmt(c.lat, 1)}°, ${fmt(c.lon, 1)}°`))) : [h('p', 'Eşleşen şehir yok. Küreden dokunarak da seçebilirsin.')]));
      listEl.scrollTop = 0; listEl.hidden = false; stage.classList.add('off');
    });
    function choose(c) {
      fb.select && fb.select();
      sel = { lat: c.lat, lon: c.lon, name: c.name, cc: c.cc, tz: c.tz }; showSel();
      input.value = ''; input.blur(); listEl.hidden = true; stage.classList.remove('off');
      flyTo(c.lat, c.lon, Math.max(view.k, 4));
    }
    async function useGps() {
      selSub.textContent = 'Konum alınıyor…';
      try {
        const p = await getPosition(), q = await placeAt(p.coords.latitude, p.coords.longitude, DEVICE_TZ);
        if (!alive) return;
        sel = q; if (nearestCity(D.cities, q.lat, q.lon).km >= 40) sel.name = 'Konumum'; showSel(); fb.success && fb.success();
        flyTo(q.lat, q.lon, Math.max(view.k, 5));
      } catch (e) { if (!alive) return; showSel(); selSub.textContent = errorText(e); fb.error && fb.error(); }
    }

    // ——— projection ———
    let W = 0, H = 0, dpr = 1, g = cv.getContext('2d');
    const size = () => {
      const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
      dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true;
    };
    const ro = new ResizeObserver(size); ro.observe(stage);
    const radius = () => Math.min(W, H) * .44 * view.k;
    function basis() {
      const cl = Math.cos(view.lon), sl = Math.sin(view.lon), cp = Math.cos(view.lat), sp = Math.sin(view.lat);
      // f: toward viewer, e: east, n: north (screen up)
      return { f: [cp * cl, cp * sl, sp], e: [-sl, cl, 0], n: [-sp * cl, -sp * sl, cp] };
    }
    function screenToGeo(px, py) {
      const Rr = radius(), x = (px - W / 2) / Rr, y = -(py - H / 2) / Rr, rr = x * x + y * y; if (rr > 1) return null;
      const z = Math.sqrt(1 - rr), { f, e, n } = basis();
      const v = [f[0] * z + e[0] * x + n[0] * y, f[1] * z + e[1] * x + n[1] * y, f[2] * z + e[2] * x + n[2] * y];
      return { lat: Math.asin(Math.max(-1, Math.min(1, v[2]))) * R2D, lon: Math.atan2(v[1], v[0]) * R2D };
    }

    // ——— drawing ———
    const theme = () => document.documentElement.dataset.theme === 'light';
    function drawRings(rs, B, Rr, cx, cy, close) {
      const { f, e, n } = B, horizon = Math.cos(Math.PI / 2);
      for (const r of rs) {
        // cull rings that lie entirely on the far side
        const cd = r.c[0] * f[0] + r.c[1] * f[1] + r.c[2] * f[2];
        if (!r.big && Math.acos(Math.max(-1, Math.min(1, cd))) - r.rad > Math.PI / 2) continue;
        let any = false, prevIn = false, px = 0, py = 0, first = true;
        for (let i = 0; i < r.n; i++) {
          const X = r.X[i], Y = r.Y[i], Z = r.Z[i];
          const z = X * f[0] + Y * f[1] + Z * f[2], x = X * e[0] + Y * e[1], y = X * n[0] + Y * n[1] + Z * n[2];
          const inside = z > horizon;
          let sx, sy;
          if (inside) { sx = x; sy = y; any = true; }
          else { const m = Math.hypot(x, y) || 1; sx = x / m; sy = y / m; }
          if (!close && !inside) { prevIn = false; first = true; continue; } // lines just break at the horizon
          const X2 = cx + sx * Rr, Y2 = cy - sy * Rr;
          if (first) { g.moveTo(X2, Y2); first = false; } else g.lineTo(X2, Y2);
          prevIn = inside; px = X2; py = Y2;
        }
        if (close && any) g.closePath();
      }
    }
    function draw() {
      if (!W) return;
      const light = theme(), Rr = radius(), cx = W / 2, cy = H / 2, B = basis();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      // atmosphere + ocean
      const glow = g.createRadialGradient(cx, cy, Rr * .96, cx, cy, Rr * 1.12);
      glow.addColorStop(0, light ? 'rgba(90,150,230,.35)' : 'rgba(80,150,255,.35)'); glow.addColorStop(1, 'rgba(80,150,255,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, Rr * 1.12, 0, Math.PI * 2); g.fill();
      const sea = g.createRadialGradient(cx - Rr * .35, cy - Rr * .4, Rr * .1, cx, cy, Rr);
      sea.addColorStop(0, light ? '#cfe2f6' : '#1d4c80'); sea.addColorStop(1, light ? '#9fc0e4' : '#0a2340');
      g.fillStyle = sea; g.beginPath(); g.arc(cx, cy, Rr, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.arc(cx, cy, Rr, 0, Math.PI * 2); g.clip();
      // graticule every 15°
      g.beginPath(); g.strokeStyle = light ? 'rgba(30,60,110,.12)' : 'rgba(170,210,255,.10)'; g.lineWidth = 1;
      graticule(B, Rr, cx, cy); g.stroke();
      // land
      g.beginPath(); drawRings(view.k > 2.6 ? D.land50 : D.land, B, Rr, cx, cy, true);
      g.fillStyle = light ? '#f4f1e8' : '#3f6b4e'; g.fill('evenodd');
      g.strokeStyle = light ? 'rgba(60,80,60,.45)' : 'rgba(200,235,210,.35)'; g.lineWidth = 1; g.stroke();
      // borders
      g.beginPath(); drawRings(D.borders, B, Rr, cx, cy, false);
      g.strokeStyle = light ? 'rgba(90,70,60,.38)' : 'rgba(255,255,255,.28)'; g.lineWidth = .8; g.setLineDash([3, 2]); g.stroke(); g.setLineDash([]);
      cities(B, Rr, cx, cy, light);
      g.restore();
      // limb shading
      const sh = g.createRadialGradient(cx, cy, Rr * .7, cx, cy, Rr);
      sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, light ? 'rgba(20,40,80,.16)' : 'rgba(0,0,0,.35)');
      g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, Rr, 0, Math.PI * 2); g.fill();
      pin(B, Rr, cx, cy, light);
    }
    function graticule(B, Rr, cx, cy) {
      const { f, e, n } = B, seg = (pts) => { let pen = false; for (const [X, Y, Z] of pts) { const z = X * f[0] + Y * f[1] + Z * f[2]; if (z <= 0) { pen = false; continue; } const x = cx + (X * e[0] + Y * e[1]) * Rr, y = cy - (X * n[0] + Y * n[1] + Z * n[2]) * Rr; if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; } } };
      for (let lo = -180; lo < 180; lo += 15) { const pts = []; for (let la = -80; la <= 80; la += 4) pts.push(unit(la, lo)); seg(pts); }
      for (let la = -75; la <= 75; la += 15) { const pts = []; for (let lo = -180; lo <= 180; lo += 4) pts.push(unit(la, lo)); seg(pts); }
    }
    let hits = [];
    function cities(B, Rr, cx, cy, light) {
      const { f, e, n } = B, k = view.k, maxRank = k < 2 ? 0 : k < 4.5 ? 1 : 2;
      const labelRank = k < 2.2 ? -1 : k < 4 ? 0 : k < 7 ? 1 : 2;
      const boxes = []; hits = [];
      g.font = '600 11px system-ui, -apple-system, sans-serif'; g.textBaseline = 'middle';
      for (const c of D.cities) {
        if (c.rank > maxRank) continue;
        const [X, Y, Z] = c.v, z = X * f[0] + Y * f[1] + Z * f[2]; if (z < .05) continue;
        const x = cx + (X * e[0] + Y * e[1]) * Rr, y = cy - (X * n[0] + Y * n[1] + Z * n[2]) * Rr;
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        hits.push({ x, y, c });
        g.fillStyle = light ? 'rgba(40,40,50,.75)' : 'rgba(255,255,255,.85)';
        g.beginPath(); g.arc(x, y, c.rank === 0 ? 2.6 : 2, 0, Math.PI * 2); g.fill();
        if (c.rank > labelRank) continue;
        const tw = g.measureText(c.name).width, bx = x + 5, box = [bx - 1, y - 7, bx + tw + 1, y + 7];
        if (boxes.some(b => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) continue;
        boxes.push(box);
        g.lineWidth = 3; g.strokeStyle = light ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.6)'; g.strokeText(c.name, bx, y);
        g.fillStyle = light ? '#1d1d1f' : '#fff'; g.fillText(c.name, bx, y);
      }
    }
    function pin(B, Rr, cx, cy) {
      const [X, Y, Z] = unit(sel.lat, sel.lon), { f, e, n } = B, z = X * f[0] + Y * f[1] + Z * f[2]; if (z <= 0) return;
      const x = cx + (X * e[0] + Y * e[1]) * Rr, y = cy - (X * n[0] + Y * n[1] + Z * n[2]) * Rr;
      const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0A84FF';
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = acc; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 4, y - 9, x - 10, y - 13, x - 10, y - 20); g.arc(x, y - 20, 10, Math.PI, 0); g.bezierCurveTo(x + 10, y - 13, x + 4, y - 9, x, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 20, 3.6, 0, Math.PI * 2); g.fill();
    }

    // ——— motion ———
    const clampLat = v => Math.max(-1.45, Math.min(1.45, v));
    const wrap = v => { while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; return v; };
    function flyTo(lat, lon, k) {
      const from = { lon: view.lon, lat: view.lat, k: view.k }, to = { lon: from.lon + wrap(lon * D2R - from.lon), lat: clampLat(lat * D2R), k: Math.min(14, k) };
      vel = null;
      if (reduced()) { Object.assign(view, to); dirty = true; return; }
      anim = { from, to, t0: performance.now(), dur: 700 };
    }
    function frame(now) {
      if (!alive) return;
      if (anim) {
        let t = Math.min(1, (now - anim.t0) / anim.dur); const ease = 1 - Math.pow(1 - t, 3);
        // zoom out a little in the middle of long hops, like a camera
        const hop = Math.acos(Math.max(-1, Math.min(1, Math.cos(anim.to.lat - anim.from.lat) * Math.cos(anim.to.lon - anim.from.lon))));
        const dip = Math.sin(Math.PI * ease) * Math.min(.5, hop / 2);
        view.lon = anim.from.lon + (anim.to.lon - anim.from.lon) * ease; view.lat = anim.from.lat + (anim.to.lat - anim.from.lat) * ease;
        view.k = Math.max(1, (anim.from.k + (anim.to.k - anim.from.k) * ease) * (1 - dip));
        dirty = true; if (t >= 1) anim = null;
      } else if (vel && !drag) {
        view.lon = wrap(view.lon + vel.x); view.lat = clampLat(view.lat + vel.y); vel.x *= .92; vel.y *= .92; dirty = true;
        if (Math.abs(vel.x) + Math.abs(vel.y) < 1e-4) vel = null;
      }
      if (dirty && stage.clientWidth) { dirty = false; draw(); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    if (!reduced()) setTimeout(() => { if (alive && !anim && !drag && !vel) flyTo(sel.lat, sel.lon, opts.zoom || 2.4); }, 380);
    function stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('themechange', onTheme); }
    const onTheme = () => { dirty = true; }; addEventListener('themechange', onTheme);

    // ——— gestures ———
    const pts = new Map(); let drag = null, pinch = 0, moved = 0, lastT = 0;
    const zoomBy = (f) => { anim = null; view.k = Math.max(1, Math.min(14, view.k * f)); dirty = true; };
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      anim = null; vel = null; moved = 0; drag = { x: e.clientX, y: e.clientY }; lastT = performance.now();
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(d / pinch); pinch = d; moved += 20; return; }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(1, now - lastT);
      drag = { x: e.clientX, y: e.clientY }; lastT = now; moved += Math.abs(dx) + Math.abs(dy);
      const Rr = radius(), ax = -dx / Rr, ay = dy / Rr;
      view.lon = wrap(view.lon + ax / Math.max(.3, Math.cos(view.lat)) * .9); view.lat = clampLat(view.lat + ay);
      vel = { x: ax * 16 / dt * .9, y: ay * 16 / dt }; dirty = true;
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0;
      if (pts.size) { const [p] = [...pts.values()]; drag = { x: p[0], y: p[1] }; return; }
      drag = null;
      if (performance.now() - lastT > 80) vel = null;
      if (moved < 8 && e.type === 'pointerup') { vel = null; tapAt(e); }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0016)); }, { passive: false });
    zin.onclick = () => { fb.tick && fb.tick(); flyTo(view.lat * R2D, view.lon * R2D, view.k * 1.8); };
    zout.onclick = () => { fb.tick && fb.tick(); flyTo(view.lat * R2D, view.lon * R2D, Math.max(1, view.k / 1.8)); };
    async function tapAt(e) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, bd = 22; for (const o of hits) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o.c; } }
      if (best) { sel = { lat: best.lat, lon: best.lon, name: best.name, cc: best.cc, tz: best.tz }; showSel(); fb.select && fb.select(); dirty = true; return; }
      const geo = screenToGeo(x, y); if (!geo) return;
      sel = await placeAt(geo.lat, geo.lon); showSel(); fb.tick && fb.tick(); dirty = true;
    }
  });
}

// "GMT+3" for a zone, now.
export function gmt(tz) {
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName');
    return p ? p.value.replace('GMT', 'GMT').replace(/^GMT$/, 'GMT+0') : tz;
  } catch { return tz; }
}
export { DEVICE_TZ };
