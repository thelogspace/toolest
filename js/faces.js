// Live cube faces. Each entry draws real, current data into the cube's front face.
// mount(el, api) → { update?(now), cleanup?() }. update runs ~1×/s while the face is visible.
// api: { ink(), accent(), active(), store(id), loc(), size() }
import {locale,tr,english} from './locale.js';
import { flapClock } from './clockface.js';
import { sunTimes, sunHorizontal, moonIllumination, phaseName, prayerTimes, fmtTime, helio, PLANETS, moonPhases, PHASE_NAMES } from './lib/astro.js';
import { drawMoon } from './lib/sky.js';
import { stopwatch, countdownFor, pomodoro, hourglass, multi } from './timers.js';
import { battery as devBattery, cpuWatch, readAll as devRead } from './lib/device.js';
import { Hourglass } from './lib/hourglass.js';
import { fb } from './feedback.js';
import { headingTracker } from './lib/heading.js';
import { attitude } from './lib/attitude.js';
import { store } from './store.js';
import { tallyNow, tallyRebase } from './lib/tally.js';
import { PAL, BOX, ROT, fits, bag, fullRows, collapse, bestMove, block, rrect, mix, firefly, reeds, berry, SNAKE, snakeAuto, brick, slab, theme } from './lib/arcade.js';
import { TOOL_ICONS } from './toolicons.js';

const pad = n => String(n).padStart(2, '0');
const dh = (s, html = '') => { const e = document.createElement('div'); e.className = s; e.innerHTML = html; return e; };
const svgEl = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
// m:ss or h:mm:ss, digits that never jump around (tabular)
const clock = (ms, tenths = false) => { ms = Math.max(0, ms); const t = tenths ? Math.floor(ms / 100) : Math.ceil(ms / 1000) * 10, s = Math.floor(t / 10), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? `${h}:${pad(m)}` : pad(m)) + `:${pad(s % 60)}` + (tenths ? `,${t % 10}` : ''); };
const PLAY = '<svg viewBox="0 0 24 24" class="ico fill"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" class="ico fill"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
const FLIP = '<svg viewBox="0 0 24 24" class="ico"><path d="M7 4h10M7 20h10M8 4c0 4 8 5 8 8s-8 4-8 8M16 4c0 4-8 5-8 8"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14"/></svg>';
// The round button in a face's corner. Tapping it acts in place (the board routes the tap here).
function actButton(el) { const b = dh('cf-act'); b.setAttribute('role', 'button'); el.closest('.cf').append(b); return b; }
const fmtClock = d => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
// the cube's shape: s one cell, w wide (2×1), t tall (1×2). Big cubes show more of the same live data.
const sizeOf = api => (api && api.size ? api.size() : 's');
let fontFam = '';
const FONT = () => fontFam || (fontFam = getComputedStyle(document.body).fontFamily);
// a month as a small grid (Monday first), today marked
function monthGrid(n) {
  const y = n.getFullYear(), m = n.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  let html = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => `<b>${d}</b>`).join('');
  for (let i = 0; i < first; i++) html += '<i></i>';
  for (let d = 1; d <= days; d++) html += `<i${d === n.getDate() ? ' class="on"' : ''}>${d}</i>`;
  return html;
}
// A big cube: the face's own block, and beside it (wide) or under it (tall) a list of rows. On a single cube the
// parts go straight in and there is no list (null).
function bigSplit(el, api, ...parts) {
  if (sizeOf(api) === 's') { el.append(...parts); return null; }
  const col = dh('cf-col'), list = dh('cf-pt'); col.append(...parts); el.classList.add('split'); el.append(col, list); return list;
}
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rowsHtml = rows => rows.map(([k, v, on]) => `<div class="cf-row${on ? ' on' : ''}"><span>${esc(k)}</span><b class="mono">${esc(v)}</b></div>`).join('');
function setRows(list, rows) { if (!list) return; const html = rowsHtml(rows); if (list._h !== html) { list._h = html; list.innerHTML = html; } }
const durTR = ms => { const m = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h} sa ${m % 60} dk` : `${m} dk`; };

function canvasIn(el, draw) {
  const c = document.createElement('canvas'); c.className = 'cf-canvas'; el.append(c);
  const g = c.getContext('2d'); let w = 0, h = 0;
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = el.clientWidth; h = el.clientHeight; if (!w || !h) return; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw && draw(g, w, h); };
  const ro = new ResizeObserver(fit); ro.observe(el);
  return { c, g, get w() { return w; }, get h() { return h; }, fit, stop: () => ro.disconnect() };
}
// a game cube's screen: inside the face, clear of the name at the bottom
const gameBox = (el, round = false) => { const b = dh('cf-gbox' + (round ? ' round' : '')); el.append(b); return b; };
// The figure-eight solution of three equal masses (G = m = 1, period ≈ 6.3259): body 1 over one period, 240 samples.
// The others follow the same curve a third and two thirds of a period later. RK4, computed once per page.
let EIGHT = null;
function eight() {
  if (EIGHT) return EIGHT;
  const T = 6.32591398, steps = 4800, h = T / steps, out = [];
  let s = [0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0, 0.466203685, 0.43236573, 0.466203685, 0.43236573, -0.93240737, -0.86473146];
  const f = s => { const a = new Array(12).fill(0); for (let i = 0; i < 6; i++) a[i] = s[i + 6];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i === j) continue; const dx = s[j * 2] - s[i * 2], dy = s[j * 2 + 1] - s[i * 2 + 1], r3 = Math.pow(dx * dx + dy * dy, 1.5); a[6 + i * 2] += dx / r3; a[7 + i * 2] += dy / r3; }
    return a; };
  for (let n = 0; n < steps; n++) {
    if (n % 20 === 0) out.push([s[0], -s[1]]);
    const k1 = f(s), k2 = f(s.map((v, i) => v + k1[i] * h / 2)), k3 = f(s.map((v, i) => v + k2[i] * h / 2)), k4 = f(s.map((v, i) => v + k3[i] * h));
    s = s.map((v, i) => v + (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * h / 6);
  }
  return (EIGHT = out);
}
function animLoop(api, fps, fn) {
  let on = true, last = 0, sleep = 0;
  // A neighbour can enter mid-gesture. Replace its pending poll, never fork the loop.
  api.onWake?.(() => {
    if (!on || !sleep) return;
    clearTimeout(sleep);
    sleep = 0;
    requestAnimationFrame(f);
  });
  const later = ms => setTimeout(() => on && requestAnimationFrame(f), ms);
  const f = now => { if (!on) return;
    if (!api.active()) { last = 0;
      sleep = setTimeout(() => { sleep = 0; if (on) requestAnimationFrame(f); }, 400);
      return; }
    const rate = api.sliding?.() ? Math.min(24, fps) : fps;
    if (last && now - last < 1000 / rate - 2) { requestAnimationFrame(f); return; } // 60 fps cap on 90/120 Hz screens
    const r = fn(last ? Math.min(.1, (now - last) / 1000) : .016); last = now;
    if (r === false) later(500);   // nothing to show yet (a sensor that has not spoken): look again in a while
    else if (rate >= 30) requestAnimationFrame(f); else later(1000 / rate - 8); };
  requestAnimationFrame(f);
  return () => { on = false; clearTimeout(sleep); };
}

// Use only local preferences and the current date. No recording or permission requests.
function preview(id, content, caption) {
  return { mount(el,api) {
    const wrap = dh('cf-preview', content + '<small></small>');
    el.append(wrap);
    const data = api.store(id), text = wrap.querySelector('small');
    const update = () => {
      const current = caption(data, wrap);
      const value = api.target || (['04.01','05.04','04.06'].includes(id)?tr(current):current);
      if (text.textContent !== value) text.textContent = value;
    };
    update(); return { update };
  } };
}
const waveform = '<svg viewBox="0 0 108 40" aria-hidden="true">' +
  [6,14,10,22,32,18,10,24,38,26,14,8,18,30,20,12,8,4].map((v,i) =>
    '<rect x="'+(1+6*i)+'" y="'+(20-v/2)+'" width="4" height="'+v+'" rx="2" fill="currentColor"/>').join('') + '</svg>';
const keys = labels => '<div class="cf-keys">'+labels.map(x => '<i>'+x+'</i>').join('')+'</div>';
const lastTab = (s, names, fallback) => names[s.get('hub','')] || fallback;
// Only read saved state. No sensor activation or additional timers.
function eventPreview(id, timeline) {
  return preview(id, '<strong></strong>', (s,el) => {
    const now = new Date(), year = now.getFullYear()+1;
    const events = timeline
      ? s.get('ev',[{t:'Yılbaşı',d:year+'-01-01'}]).map(e => ({name:e.t,at:new Date(e.d+'T00:00:00').getTime()}))
      : s.get('events',[{name:'Yılbaşı',at:new Date(year,0,1).getTime()}]);
    const start = new Date(now).setHours(0,0,0,0);
    const next = events.reduce((a,e) => e.at >= (timeline ? start : +now) && (!a || e.at < a.at) ? e : a, null);
    const days = next && Math.round((new Date(next.at).setHours(0,0,0,0)-start)/86400000);
    el.querySelector('strong').textContent = !next ? '+' : timeline ? new Date(next.at).toLocaleDateString(locale,{day:'2-digit',month:'2-digit'}) : days ? days+' gün' : 'Bugün';
    return next?.name || 'Etkinlik ekle';
  });
}
// Static miniatures use only local artwork. They never start sensors, audio or a camera.
const diagrams = {
  '02.01':['M5 30H103M6 30V8m12 22V18m12 12V13m12 17V18m12 12V8m12 22V18m12 12V13m12 17V18m12 12V8','mm · cm'],
  '02.02':['M12 34a42 31 0 0 1 84 0H12M54 34L81 9M54 4v6M28 11l4 5','0° — 180°'],
  '02.03':['M16 9H92a11 11 0 0 1 0 22H16a11 11 0 0 1 0-22M40 9v22M68 9v22M46 20a8 8 0 1 0 16 0a8 8 0 1 0-16 0','Yatay · Dikey'],
  '02.05':['M9 7v26M99 7v26M9 20h90M17 13l-8 7 8 7M91 13l8 7-8 7','Kamera kapalı'],
  '02.08':['M4 34L33 9l18 16L72 4l32 30M23 18l10 4 9-5M62 14l10 4 9-5','m · hPa'],
  '02.09':['M6 31Q12 3 33 17T67 17T100 10M6 31h1M100 10h1','Hız · Rota'],
  '02.10':['M3 20h23l7-11 11 24L56 4l8 24 6-8h35','X · Y · Z'],
  '02.12':['M26 5v8a28 24 0 0 0 56 0V5H69v9a15 12 0 0 1-30 0V5ZM26 11h13M69 11h13','Manyetik akı · µT'],
  '03.03':['M2 20Q15-11 28 20T54 20T80 20T106 20','Sinüs · Hz'],
  '03.08':['M4 21l5-3 4 15 5-25 5 18 4-8 5 5 5-14 5 21 6-26 6 32 5-23 6 15 5-11 5 7 6-12 5 20 6-24 4 18 7-5','Beyaz · Pembe'],
  '03.10':['M9 13h7l10-8v30l-10-8H9zM34 13q7 7 0 14M99 13h-7L82 5v30l10-8h7zM74 13q-7 7 0 14','Sol · Sağ'],
  '04.10':['M18 34L53 4l37 30H18M53 4v30h7v-6h-7','Açı · Kenar'],
  '04.11':['M26 12l28-9 28 9v19l-28 6-28-6zM26 12l28 8 28-8M54 20v17','m² · m³'],
  '05.05':['M10 14V4h18M80 4h18v10M98 26v10H80M28 36H10V26M44 20h20M54 10v20','Kamera kapalı'],
  '05.06':['M44 35l-6-29h32l-6 29zM42 25h24M23 13l7 5M85 13l-7 5M18 28h11M90 28H79','Fener · Ekran'],
  '06.03':['M37 20a17 17 0 1 1 34 0a17 17 0 1 1-34 0M37 20h34M54 3v34M42 8l24 24M42 32L66 8M76 15l-6 5 6 5','Çark · Kura'],
  '07.08':['M37 20a17 17 0 1 1 34 0a17 17 0 1 1-34 0M46 20a8 8 0 1 1 16 0a8 8 0 1 1-16 0M54 20L77 5','Tarama kapalı'],
  '07.10':['M10 4h88v32H10zM32 4v32M54 4v32M76 4v32M10 20h88','Piksel · Renk'],
  '07.12':['M16 31V16m15 15V5m15 26V20m15 11V9m15 22V14m15 17V6','Sensörler kapalı'],
  '08.05':['M5 6h38M5 15h25M5 24h35M5 33h18M65 6h38M65 15h35M65 24h22M65 33h18M54 4v32','Satır farkları'],
  '08.11':['M8 8h37M8 19h25M8 30h32M57 14h8l9-8v28l-9-8h-8zM82 13q6 7 0 14M90 7q12 13 0 26','Metin → Ses'],
  '09.01':['M54 37Q27 5 54 4Q81 5 54 37M50 16a4 4 0 1 1 8 0a4 4 0 1 1-8 0M28 35h12M68 35h12','Enlem · Boylam'],
  '09.03':['M14 29a5 5 0 1 0 10 0a5 5 0 1 0-10 0M84 11a5 5 0 1 0 10 0a5 5 0 1 0-10 0M24 27Q55 1 84 11','A → B'],
  '09.06':['M36 20a18 18 0 1 0 36 0a18 18 0 1 0-36 0M44 31L63 8l-4 17z','Mekke yönü'],
  '09.10':['M8 34h18L38 22h19L75 5h24M90 6v28M85 29l5 5 5-5','Δh · metre'],
  '10.02':['M15 6l28 13-25 15M43 19L68 5l26 16-22 14zM43 19h51M68 5l4 30','Parçacık ağı'],
  '10.04':['M16 3h75M29 3L14 21M42 3v21M55 3v21M68 3v21M81 3v21M36 30a6 6 0 1 0 12 0a6 6 0 1 0-12 0m13 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0m13 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0m13 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M5 26a6 6 0 1 0 12 0a6 6 0 1 0-12 0','Momentum'],
  '10.05':['M10 22a12 12 0 1 0 24 0a12 12 0 1 0-24 0M44 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M68 22a14 14 0 1 0 28 0a14 14 0 1 0-28 0M75 20q1-5 6-5','Dokun ve patlat'],
  '10.06':['M4 12Q25 0 48 14T104 12M4 21Q25 9 48 23T104 21M4 30Q25 18 48 32T104 30','Akış'],
  '10.07':['M6 35l23-12 8 3 17-13 34 17 14 5zM54 4v1M48 9v1M60 7v1','Kum tepeleri'],
  '10.08':['M14 36L54 4l40 32zM34 20h40L54 36zM44 12h20L54 20zM24 28h20L34 36zM64 28h20L74 36z','Fraktal'],
  '10.11':['M4 20Q29-10 54 20T104 20M4 20Q29 50 54 20T104 20M4 20h100','Girişim'],
  '11.02':['M9 12l20 7 17-7 17 11 14-15 20 21M63 23l-9 12M7 12h4M75 8h4M95 29h4','Yıldız haritası'],
  '12.08':['M7 20h94M8 16v8M20 12v16M43 8v24M99 3v34','Atom → Evren'],
  '12.09':['M10 30L50 7M25 33L64 9M72 22a12 12 0 1 0 18-13a14 14 0 0 1-18 13','Gök olayları'],
  '13.06':['M8 4h92v32H8zM8 14h92M8 25h92M38 4v32M70 4v32','Satır · Sütun'],
  '13.12':['M8 3v33h92M15 28l21-13 22 9 32-19','Veri → Grafik'],
};
const samples = {
  '01.09':['+1 yıl','Doğum günü'], '04.07':['a:b = c:x','Oran'],
  '04.08':['½ + ¼','Kesirler'], '04.12':['ax² + b','Kökler'],
  '04.13':['V = I·R','Ohm yasası'], '06.09':['A7 • z4','Örnek'],
  '06.11':['✊ ✋ ✌','Hamleni seç'], '07.07':['?a=1&b=2','Parametreler'],
  '08.04':['Aa → AA','Harf dönüşümü'], '08.08':['A → 41','Hex'],
  '08.12':['Lorem…','Örnek metin'], '13.08':['8-4-4-4-12','UUID v4'],
  '13.09':['SHA-256','Metin · Dosya']
};
export const FACES = {
  ...Object.fromEntries(Object.entries(diagrams).map(([id,[path,label]])=>[id,preview(id,
    '<svg viewBox="0 0 108 40" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="'+path+'"/></svg>',()=>label)])),
  ...Object.fromEntries(Object.entries(samples).map(([id,[sample,label]])=>[id,preview(id,'<strong class="sample">'+sample+'</strong>',()=>label)])),
  '12.03':preview('12.03','<div class="star-band"></div>',()=> 'Sıcaklık · K'),
  '01.10': eventPreview('01.10',false),
  '13.05': eventPreview('13.05',true),
  '01.11': preview('01.11','<strong></strong><i class="cf-period"></i>', (s,el) => {
    const {work,rest,rounds} = s.get('cfg',{work:40,rest:20,rounds:8});
    el.querySelector('strong').textContent = rounds+' tur';
    el.querySelector('i').style.setProperty('--work',100*work/(work+rest || 1)+'%');
    return work+' sn / '+rest+' sn';
  }),
  '03.11': preview('03.11','<strong></strong>', (s,el) => {
    const last = s.get('lastBpm',null);
    el.querySelector('strong').textContent = last || '♪';
    return last ? 'Son ölçüm · BPM' : 'Ritme dokun';
  }),
  '08.02': preview('08.02','<strong></strong>', (s,el) => {
    const value = s.get('text','');
    if (el.lastText === value) return el.lastCaption;
    el.lastText = value;
    const count = value.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu)?.length || 0;
    el.querySelector('strong').textContent = count.toLocaleString('tr-TR');
    el.lastCaption = count ? 'Kelime · '+Math.ceil(count / 200)+' dk okuma' : 'Kelime';
    return el.lastCaption;
  }),
  '03.02': preview('03.02', waveform, s => (s.get('wA',true) ? 'dB(A)' : 'dB(Z)')+' · Mikrofon kapalı'),
  '03.06': preview('03.06','<svg viewBox="0 0 108 40" aria-hidden="true"><rect x="6" y="3" width="96" height="34" rx="17" fill="currentColor" opacity=".12"/><circle cx="24" cy="20" r="8" fill="currentColor"/><path d="M42 20h48" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/></svg>', () => 'Kayıt kapalı'),
  '03.05': preview('03.05', '<svg viewBox="0 0 108 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 35Q54 -18 102 35" opacity=".35"/><path d="M54 4v8M22 16l4 5m60-5-4 5M54 35V19"/><circle cx="54" cy="35" r="3"/></svg>', () => 'Mikrofon kapalı'),
  '03.04': preview('03.04','<strong></strong>', (s,el) => {
    const value = s.get('bpm',100)+' BPM';
    if (el.firstChild.textContent !== value) el.firstChild.textContent=value;
    return s.get('beats',4)+' zamanlı';
  }),
  '04.01': preview('04.01', keys(['+','−','×','÷']), s => s.get('mode','std') === 'sci' ? 'Bilimsel' : 'Standart'),
  '04.03': preview('04.03', keys(['%','₺','±','=']), s => ({pct:'Yüzde',chg:'Değişim',disc:'İndirim',kdv:'KDV',profit:'Kâr',fuel:'Yakıt'})[s.get('sec','pct')]),
  '04.06': preview('04.06','<strong>⇄</strong>', s => s.get('cat','Uzunluk')),
  '05.04': preview('05.04','<svg viewBox="0 0 108 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M29 12V3h10m30 0h10v9M29 28v9h10m30 0h10v-9"/><path stroke-width="2" d="M23 20h62"/><path opacity=".5" d="M40 10v4m7-4v4m9-4v4m5-4v4m7-4v4M40 26v4m7-4v4m9-4v4m5-4v4m7-4v4"/></svg>',s => lastTab(s,{read:'QR okut',hist:'Geçmiş'},'QR oluştur')),
  '05.08': preview('05.08','<svg viewBox="0 0 108 40" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="20" y="2" width="68" height="36" rx="6"/><circle cx="68" cy="13" r="4"/><path d="M21 31l21-16 18 14 13-8 14 11"/></svg>',s => lastTab(s,{exif:'EXIF temizle',ratio:'En-boy oranı'},'Düzenle')),
  '13.07': preview('13.07','<strong>{ … }</strong>',s => lastTab(s,{convert:'CSV ↔ JSON'},'Biçimlendir')),
  '13.14': preview('13.14','<svg viewBox="0 0 108 40" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M37 37V3h25l9 9v25zM62 3v10h9M44 21h20M44 28h14"/></svg>',s => lastTab(s,{img:'Görselden',join:'Birleştir',pages:'Sayfalar'},'Belge tara')),
  '13.03': preview('13.03','<strong></strong>',(s,el) => {
    const d=new Date(), value=d.toLocaleDateString(locale,{day:'numeric',month:'short'});
    if (el.firstChild.textContent!==value) el.firstChild.textContent=value;
    return d.toLocaleDateString(locale,{weekday:'long'});
  }),
  // ——— Zaman ———
  '01.05': { full: true, bare: true, mount(el, api) { // analog clock, no title: the dial says what it is (small: the date in the dial; big: the time in digits and the date beside or under it)
    let ticks = '';
    for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r0 = big ? 38 : 41.5; ticks += `<line x1="${50 + Math.sin(a) * r0}" y1="${50 - Math.cos(a) * r0}" x2="${50 + Math.sin(a) * 44}" y2="${50 - Math.cos(a) * 44}" class="${big ? 'big' : ''}"/>`; }
    const s = svgEl(`<svg viewBox="0 0 100 100" class="cf-clock"><circle cx="50" cy="50" r="47" class="dial"/>${ticks}${sizeOf(api) === 's' ? '<text x="50" y="71" class="dt"></text>' : ''}<line class="hh" x1="50" y1="50" x2="50" y2="27"/><line class="mm" x1="50" y1="50" x2="50" y2="14"/><g class="ss"><line x1="50" y1="58" x2="50" y2="10"/><circle cx="50" cy="50" r="2.2"/></g><circle cx="50" cy="50" r="1" class="pin"/></svg>`);
    el.append(s);
    const [hh, mm, ss, dtx] = ['.hh', '.mm', '.ss', '.dt'].map(q => s.querySelector(q));
    const side = sizeOf(api) === 's' ? null : dh('cf-side', '<div class="cf-big mono"></div><div class="cf-sub"></div><div class="cf-sub"></div>');
    if (side) el.append(side);
    const clockStore = api.store('01.05');
    let sweep;
    const set = () => {
      const style = clockStore.get('dialStyle','classic');
      if (s.dataset.style !== style) s.dataset.style = style;
      const d = new Date(), smooth = clockStore.get('mode','sweep') === 'sweep';
      const phase = d.getSeconds()*1000 + d.getMilliseconds();
      const sec = smooth ? phase/1000 : d.getSeconds(), m = d.getMinutes() + sec / 60, h = (d.getHours() % 12) + m / 60;
      if (smooth) {
        if (!sweep) sweep = ss.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}], {duration:60000, iterations:Infinity});
        // Resync after sleep or a wall-clock change without restarting each second.
        if (Math.abs(sweep.currentTime % 60000 - phase) > 80) sweep.currentTime = phase;
      } else if (sweep) { sweep.cancel(); sweep = null; }
      hh.style.transform = `rotate(${h * 30}deg)`; mm.style.transform = `rotate(${m * 6}deg)`; ss.style.transform = `rotate(${sec * 6}deg)`;
      if (side) { const [t, w, dt] = side.children; t.innerHTML = `${pad(d.getHours())}<i>:</i>${pad(d.getMinutes())}`; w.textContent = d.toLocaleDateString(locale, { weekday: 'long' }); dt.textContent = d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }); }
      if (dtx) dtx.textContent = d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }); };
    set();
    return { update:set, cleanup(){ sweep?.cancel(); }, enter() {
      set();
      [hh,mm,ss].forEach((hand,i) => hand.animate(
        [{transform:'rotate(0deg)'},{transform:i===2 && sweep ? `rotate(${(sweep.currentTime % 60000 + 910)*.006}deg)` : hand.style.transform}],
        {duration:700+i*105,easing:'cubic-bezier(.17,.72,.22,1)'}));
    } };
  } },
  '01.06': { mount(el, api) { // flip clock (big: with the seconds and the full date)
    const store = api.store('01.06'), wide = sizeOf(api) === 'w';
    const wrap = dh('cf-flaps'), date = dh('cf-sub cf-date');
    el.append(wrap,date);
    const clock = flapClock(wrap,() => ({seconds:wide && store.get('sec',true),h24:store.get('h24',true)}));
    const format = new Intl.DateTimeFormat(locale,{weekday:'long',day:'numeric',month:wide?'long':'short'});
    const update = () => { clock.update(); date.textContent = format.format(new Date()); };
    update();
    return { ...clock, update };
  } },
  '01.01': { mount(el, api) { // stopwatch: live count, start / stop in place (big: the last laps)
    const t = dh('cf-count mono'), sub = dh('cf-sub'), laps = bigSplit(el, api, t, sub), nl = sizeOf(api) === 't' ? 6 : 3;
    const act = actButton(el);
    let raf = 0;
    const draw = () => {
      const st = stopwatch.st(), ms = stopwatch.elapsed();
      t.textContent = clock(ms, true);
      sub.textContent = st.running ? (st.laps.length ? `Tur ${st.laps.length + 1}` : tr('Çalışıyor')) : ms ? tr('Durdu') : tr('Hazır');
      if (laps) { const L = st.laps || []; setRows(laps, L.length ? L.map((x, i) => [`Tur ${i + 1}`, clock(x - (L[i - 1] || 0), true)]).slice(-nl).reverse() : [['Tur yok', '—']]); }
      act.innerHTML = st.running ? PAUSE : PLAY; act.classList.toggle('on', st.running);
      act.setAttribute('aria-label', st.running ? 'Durdur' : 'Başlat');
    };
    let tm = 0;
    const loop = () => { raf = 0; if (!stopwatch.st().running) return; if (api.active()) { draw(); raf = requestAnimationFrame(loop); } else tm = setTimeout(() => { tm = 0; if (!raf) raf = requestAnimationFrame(loop); }, 400); };
    api.onWake?.(() => {
      if (tm) { clearTimeout(tm); tm = 0; if (!raf) raf = requestAnimationFrame(loop); }
    });
    const kick = () => { draw(); if (stopwatch.st().running && !raf && !tm) raf = requestAnimationFrame(loop); };
    kick();
    return { update: kick, action() { const on = stopwatch.toggle(); on ? fb.select() : fb.thock(.6); kick(); }, cleanup() { cancelAnimationFrame(raf); clearTimeout(tm); } };
  } },
  '01.02': { mount(el, api) { // countdown: time left + progress, start / pause in place (big: end, length, gone)
    const t = dh('cf-count mono'), bar = dh('cf-bar acc', '<i></i>'), sub = dh('cf-sub'), info = bigSplit(el, api, t, bar, sub);
    const act = actButton(el);
    const countdown = countdownFor(api.instance ? '01.02@'+api.instance : '01.02');
    const countdownLast = () => api.store('01.02').get('last',300);
    const set = () => {
      const st = countdown.st(), busy = countdown.busy(), r = countdown.remaining();
      const ms = busy ? r : countdownLast() * 1000;
      t.textContent = clock(ms); t.classList.toggle('l', ms < 3600000);
      bar.firstChild.style.width = (busy && st.total ? (1 - r / st.total) * 100 : 0) + '%';
      sub.textContent = st.running ? `${english?'Ends':'Bitiş'} ${fmtClock(new Date(st.deadline))}` : busy ? tr('Duraklatıldı') : tr('Hazır');
      const total = busy && st.total ? st.total : countdownLast() * 1000;
      setRows(info, [['Bitiş', st.running ? fmtClock(new Date(st.deadline)) : '—', st.running], ['Süre', clock(total)], ['Geçen', clock(busy ? total - r : 0)]]);
      act.innerHTML = st.running ? PAUSE : PLAY; act.classList.toggle('on', st.running); act.setAttribute('aria-label', st.running ? 'Duraklat' : 'Başlat');
    };
    set(); return { update: set, action() { const on = countdown.toggle(); on ? fb.select() : fb.thock(.6); set(); } };
  } },
  '01.13': { mount(el, api) { // hourglass: the glass itself, time left, run / pause / flip in place
    const wrap = dh('cf-hg'), box = dh('cf-hg-glass'), info = dh('cf-hg-info'), t = dh('cf-count mono'), sub = dh('cf-sub');
    info.append(t, sub); wrap.append(box, info); el.append(wrap);
    const glass = new Hourglass(), COL = { sand: '#e9c47e', sand2: '#b98a46', glass: 'rgba(230,240,255,.55)', glassFill: 'rgba(160,200,255,.07)', frame: '#5a5a62', frame2: '#2c2c32' };
    const act = actButton(el);
    let cv = null;
    const draw = () => {
      const st = hourglass.st(), top = hourglass.top(st), rem = top * st.dur;
      t.textContent = clock(rem);
      sub.textContent = st.running ? 'Akıyor' : top <= 0 ? 'Bitti' : top >= 1 ? 'Hazır' : 'Duraklatıldı';
      act.innerHTML = st.running ? PAUSE : top <= 0 ? FLIP : PLAY; act.classList.toggle('on', st.running);
      act.setAttribute('aria-label', st.running ? 'Duraklat' : top <= 0 ? 'Çevir' : 'Başlat');
      if (cv && cv.w) { cv.g.clearRect(0, 0, cv.w, cv.h); glass.draw(cv.g, cv.w, cv.h, { top, angle: !st.running && top > 0 ? 90 : 0, running: st.running, colors: COL, detail: 0 }); }
    };
    cv = canvasIn(box, () => draw());
    draw();
    return { update: draw, action() { const on = hourglass.toggle(); on ? fb.select() : fb.thock(.6); draw(); }, cleanup() { cv.stop(); } };
  } },
  '01.14': { mount(el, api) { // multi timer: the soonest one, and how many run (big: the list)
    const t = dh('cf-count mono'), bar = dh('cf-bar acc', '<i></i>'), sub = dh('cf-sub'), info = bigSplit(el, api, t, bar, sub), nl = sizeOf(api) === 't' ? 6 : 3;
    const set = () => {
      const l = multi.list(), n = multi.next(), run = l.filter(x => x.running).length, done = l.filter(x => x.done).length;
      if (n) { const r = multi.rem(n); t.textContent = clock(r); t.classList.toggle('l', r < 3600000); bar.firstChild.style.width = (1 - r / n.dur) * 100 + '%'; sub.textContent = run > 1 ? `${n.name} · +${run - 1} daha` : n.name; }
      else { t.textContent = l.length ? '00:00' : '—'; t.classList.add('l'); bar.firstChild.style.width = '0%'; sub.textContent = done ? `${done} tanesi bitti` : l.length ? `${l.length} zamanlayıcı hazır` : 'Zamanlayıcı yok'; }
      setRows(info, l.length ? [...l].sort((a, b) => (b.running - a.running) || multi.rem(a) - multi.rem(b)).slice(0, nl).map(x => [x.name, x.done ? 'bitti' : clock(multi.rem(x)), x.running]) : [['Liste boş', '—']]);
    };
    set(); return { update: set };
  } },
  '01.03': { mount(el, api) { // pomodoro: phase, time left, start / pause in place (big: the cycle and what comes next)
    const lab = dh('cf-sub up'), t = dh('cf-count mono l'), bar = dh('cf-bar acc', '<i></i>'), info = bigSplit(el, api, lab, t, bar);
    const act = actButton(el), NAMES = { focus: 'Odak', short: 'Kısa mola', long: 'Uzun mola' };
    const set = () => {
      const st = pomodoro.st(), ph = pomodoro.phase(), cfg = pomodoro.cfg(), busy = st.running || st.remaining > 0;
      const ms = busy ? pomodoro.remaining() : cfg[ph.phase] * 60000;
      lab.textContent = `${NAMES[ph.phase]} · ${ph.done % cfg.every}/${cfg.every}`;
      t.textContent = clock(ms);
      bar.firstChild.style.width = (busy && st.total ? (1 - ms / st.total) * 100 : 0) + '%';
      act.innerHTML = st.running ? PAUSE : PLAY; act.classList.toggle('on', st.running); act.setAttribute('aria-label', st.running ? 'Duraklat' : 'Başlat');
      if (info) { const k = ph.done % cfg.every, next = ph.phase === 'focus' ? (k + 1 >= cfg.every ? 'long' : 'short') : 'focus';
        setRows(info, [['Döngü', '●'.repeat(k) + '○'.repeat(Math.max(0, cfg.every - k))], [next === 'focus' ? 'Sonra odak' : next === 'long' ? 'Sonra uzun mola' : 'Sonra mola', `${cfg[next]} dk`], ['Biten odak', String(ph.done)]]); }
    };
    set(); return { update: set, action() { const on = pomodoro.toggle(); on ? fb.select() : fb.thock(.6); set(); } };
  } },
  '01.04': { mount(el, api) { // world clock (big: six cities)
    const personal = api.instance && api.store('01.04').get('zones',[])[0];
    if (personal) {
      const time = dh('cf-count mono'), day = dh('cf-sub');
      el.append(time,day);
      const update = () => {
        const now = new Date();
        time.textContent = now.toLocaleTimeString('tr-TR',{timeZone:personal,hour:'2-digit',minute:'2-digit'});
        day.textContent = now.toLocaleDateString(locale,{timeZone:personal,weekday:'short',day:'numeric',month:'short'});
      };
      update(); return {update};
    }
    const Z = [['Londra', 'Europe/London'], ['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai'], ['Sidney', 'Australia/Sydney'], ['Los Angeles', 'America/Los_Angeles']].slice(0, sizeOf(api) === 's' ? 3 : 6);
    const box = dh('cf-zones'); el.append(box);
    const rows = Z.map(([n]) => { const r = dh('cf-row', `<span>${n}</span><b class="mono"></b>`); box.append(r); return r.querySelector('b'); });
    const set = () => { const n = new Date(); Z.forEach(([, z], i) => { try { rows[i].textContent = n.toLocaleTimeString('tr-TR', { timeZone: z, hour: '2-digit', minute: '2-digit' }); } catch { rows[i].textContent = '—'; } }); };
    set(); return { update: set };
  } },
  '01.07': { place: true, bare: true, src: 'Seçili yöntemle hesaplanır (varsayılan Diyanet).', mount(el, api) { // next prayer
    const N = [['fajr', 'İmsak'], ['sunrise', 'Güneş'], ['dhuhr', 'Öğle'], ['asr', 'İkindi'], ['maghrib', 'Akşam'], ['isha', 'Yatsı']];
    const lab = dh('cf-sub up'), t = dh('cf-count mono'), left = dh('cf-sub'), big = sizeOf(api) !== 's';
    const main = big ? dh('cf-col') : el, list = big ? dh('cf-pt cf-pray') : null, well = dh('cf-well cf-pwell');
    well.append(t); main.append(lab, well, left);
    if (big) { el.classList.add('split'); el.append(main, list); }
    let day = '', times = null, tomorrow = null;
    const set = () => {
      const now = new Date(), loc = api.loc(), method = api.store('01.07').get('method', 'diyanet'), k = [now.toDateString(), loc.lat, loc.lon, method].join();
      if (k !== day) { day = k; times = prayerTimes(now, loc.lat, loc.lon, method); tomorrow = prayerTimes(new Date(now.getTime() + 864e5), loc.lat, loc.lon, method); }
      let nx = N.find(([key]) => times[key] && times[key] > now), when;
      if (nx) when = times[nx[0]]; else { nx = N[0]; when = tomorrow.fajr; }
      const ms = when ? when - now : 0;
      lab.textContent = `${nx[1]} · ${fmtTime(when)}`;
      t.textContent = clock(ms); t.classList.toggle('l', ms < 3600000);
      left.textContent = 'kaldı';
      if (list) list.innerHTML = N.map(([key, name]) => `<div class="cf-row${key === nx[0] ? ' on' : ''}"><span>${name}</span><b class="mono">${times[key] ? fmtTime(times[key]) : '—'}</b></div>`).join('');
    };
    set(); return { update: set };
  } },
  '01.08': { mount(el, api) { // calendar page (big: with the month beside or under it)
    const w = dh('cf-cal-w'), d = dh('cf-cal-d'), m = dh('cf-sub'), big = sizeOf(api) !== 's';
    const main = big ? dh('cf-col') : el, grid = big ? dh('cf-month') : null;
    main.append(w, d, m);
    if (big) { el.classList.add('split'); el.append(main, grid); }
    let shown = '';
    const set = () => { const n = new Date(); w.textContent = n.toLocaleDateString(locale, { weekday: 'long' }); d.textContent = n.getDate(); m.textContent = n.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
      if (grid && shown !== n.toDateString()) { shown = n.toDateString(); grid.innerHTML = monthGrid(n); } };
    set(); return { update: set };
  } },
  '01.12': { mount(el, api) { // unix time (big: UTC, day of the year, ISO week)
    const lab = dh('cf-sub up', 'UNIX'), t = dh('cf-mid mono'), info = bigSplit(el, api, lab, t);
    const set = () => { const n = new Date(); t.textContent = Math.floor(n.getTime() / 1000);
      if (info) { const y0 = Date.UTC(n.getUTCFullYear(), 0, 1), doy = Math.floor((n.getTime() - y0) / 864e5) + 1, d = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())), wd = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - wd); const wk = Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
        setRows(info, [['UTC', n.toISOString().slice(11, 19)], ['Yılın günü', String(doy)], ['ISO hafta', String(wk)]]); } };
    set(); return { update: set };
  } },

  // ——— Ölçüm ———
  '02.06': { full: true, mount(el, api) { // compass: the live heading when the sensor already reports one, never a made-up north
    let ticks = '';
    for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, big = i % 18 === 0, r0 = big ? 36 : i % 2 ? 41 : 39; ticks += `<line x1="${50 + Math.sin(a) * r0}" y1="${50 - Math.cos(a) * r0}" x2="${50 + Math.sin(a) * 44}" y2="${50 - Math.cos(a) * 44}" class="${big ? 'big' : ''}"/>`; }
    const svg = svgEl(`<svg viewBox="0 0 100 100" class="cf-compass wait"><circle cx="50" cy="50" r="47" class="dial"/><g class="rose">${ticks}<text x="50" y="27">K</text><g class="n"><path class="nb" d="M50 30.5 54.6 50H45.4z"/><path class="nb2" d="M50 30.5V50H45.4z"/><path class="nw" d="M45.4 50H54.6L50 69.5z"/><path class="nw2" d="M50 50H54.6L50 69.5z"/></g></g><circle cx="50" cy="50" r="2.4" class="pin"/></svg>`);
    const rose = svg.querySelector('.rose'), msg = dh('cf-compass-msg', 'Başlatmak için dokun'), deg = dh('cf-compass-deg mono');
    const word = sizeOf(api) !== 's' ? dh('cf-compass-word') : null, W8 = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
    el.append(svg, msg, deg); if (word) el.append(word);
    // Android reports an absolute heading without asking; iOS only after the permission is given in the tool
    // one source, stray readings dropped, eased per frame: the same tracker as the tool (lib/heading.js)
    const hdg = headingTracker(.12), onAbs = e => hdg.read(e, 'abs'), onIos = e => hdg.read(e, 'dev');
    addEventListener('deviceorientationabsolute', onAbs); addEventListener('deviceorientation', onIos);
    let started = false;
    const stop = animLoop(api, 20, dt => {
      const r = hdg.step(dt); if (!r) return false;
      if (!started) { started = true; svg.classList.remove('wait'); msg.remove(); }
      rose.setAttribute('transform', `rotate(${(-r.deg).toFixed(2)} 50 50)`); deg.textContent = `${Math.round(r.deg) % 360}°`;
      if (word) word.textContent = W8[Math.round(r.deg / 45) % 8];
    });
    return { cleanup() { stop(); removeEventListener('deviceorientationabsolute', onAbs); removeEventListener('deviceorientation', onIos); } };
  } },

  '13.02': { mount(el, api) { // habits, two views: today's ring (done / all) and the recent days as a heat map (big: 5 weeks; tall: the streaks)
    const sz = sizeOf(api), K = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const ring = dh('cf-hring', '<svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="41"/><circle class="pr" cx="50" cy="50" r="41" pathLength="100" stroke-dasharray="0 100"/></svg><div class="cf-hr-t"><b class="mono"></b><span>bugün</span></div>');
    const pr = ring.querySelector('.pr'), num = ring.querySelector('b'), weeks = sz === 's' ? 1 : 5, heat = dh('cf-heat' + (weeks === 1 ? ' wk' : '')), list = sz === 't' ? dh('cf-hlist') : null;
    const side = dh('cf-hside'); side.append(heat); if (list) side.append(list);
    el.classList.add('cf-habit'); el.append(ring, side);
    let sig = '';
    const set = () => {
      const H = api.store('13.02').get('habits', [{ name: 'Su iç (8 bardak)', days: {} }, { name: '10 dakika yürüyüş', days: {} }]), now = new Date(), tk = K(now), n = H.length;
      const s = tk + JSON.stringify(H.map(x => Object.keys(x.days || {}).length + x.name)); if (s === sig) return; sig = s;
      const done = H.filter(x => x.days && x.days[tk]).length; pr.setAttribute('stroke-dasharray', `${n ? done / n * 100 : 0} 100`); num.textContent = `${done}/${n}`; ring.classList.toggle('full', n > 0 && done === n);
      const dow = (now.getDay() + 6) % 7, start = new Date(now); start.setDate(now.getDate() - dow - (weeks - 1) * 7);
      heat.replaceChildren(...Array.from({ length: weeks * 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const k = K(d), c = document.createElement('i');
        if (d > now && k !== tk) c.className = 'fut'; else { const f = n ? H.filter(x => x.days && x.days[k]).length / n : 0; if (f) { c.className = 'on'; c.style.setProperty('--f', f.toFixed(2)); } }
        if (k === tk) c.classList.add('today'); return c; }));
      if (list) { const streak = x => { let c = 0; for (let i = x.days && x.days[tk] ? 0 : 1; i < 400; i++) { const d = new Date(now); d.setDate(now.getDate() - i); if (x.days && x.days[K(d)]) c++; else break; } return c; };
        list.innerHTML = H.slice(0, 4).map(x => `<div class="cf-row${x.days && x.days[tk] ? ' on' : ''}"><span>${x.name.replace(/[<&]/g, '')}</span><b class="mono">${streak(x)}</b></div>`).join(''); }
    };
    set(); return { update: set };
  } },
  '10.13': { full: true, mount(el, api) { // orbit lab: the figure-eight three-body orbit (Chenciner–Montgomery), computed once, then only three dots move
    const path = eight(), N = path.length, sz = sizeOf(api);
    const d = path.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`).join('') + 'Z';
    const up = sz === 't';   // tall: the eight stands upright
    const s = svgEl(`<svg viewBox="${up ? '-0.62 -1.25 1.24 2.5' : '-1.25 -0.62 2.5 1.24'}" class="cf-eight"><g${up ? ' transform="rotate(90)"' : ''}><path d="${d}" class="orb"/>${[0, 1, 2].map(i => `<polyline class="tl t${i}"/><circle r="0.075" class="bd b${i}"/>`).join('')}</g></svg>`);
    const tails = [...s.querySelectorAll('.tl')], bodies = [...s.querySelectorAll('.bd')];
    el.append(s); if (sz !== 's') el.append(dh('cf-eight-t', 'Üç eşit kütle, tek bir sekiz'));
    let t = 0;
    const draw = () => { for (let b = 0; b < 3; b++) { const k = (Math.floor(t) + Math.round(b * N / 3)) % N, [x, y] = path[k]; bodies[b].setAttribute('cx', x.toFixed(3)); bodies[b].setAttribute('cy', y.toFixed(3));
      let pts = ''; for (let j = 18; j >= 0; j -= 2) { const q = path[(k - j + N) % N]; pts += `${q[0].toFixed(3)},${q[1].toFixed(3)} `; } tails[b].setAttribute('points', pts); } };
    draw();
    return { cleanup: animLoop(api, 24, dt => { t = (t + dt * N / 7) % N; draw(); }) };
  } },
  '02.11': { full: true, mount(el, api) { // gyroscope: a live attitude indicator (pitch, roll), the same instrument as the tool
    const a = attitude({ lite: true }), msg = dh('cf-compass-msg', 'Başlatmak için dokun'), deg = dh('cf-compass-deg mono');
    const word = sizeOf(api) !== 's' ? dh('cf-compass-word') : null;
    a.el.classList.add('cf-att', 'wait'); a.set(0, 0); el.append(a.el, msg, deg); if (word) el.append(word);
    let tgt = null, cur = null; const on = e => { if (e.beta != null) tgt = [e.beta, e.gamma || 0]; };
    addEventListener('deviceorientation', on);
    const stop = animLoop(api, 30, dt => {
      if (!tgt) return false;
      if (!cur) { cur = [...tgt]; a.el.classList.remove('wait'); msg.remove(); }
      const f = Math.min(1, dt * 12); cur = cur.map((v, i) => v + (tgt[i] - v) * f); a.set(cur[0], cur[1]);
      deg.textContent = `${Math.round(cur[1])}°`; if (word) word.textContent = `yatış · yunuslama ${Math.round(cur[0])}°`;
    });
    return { cleanup() { stop(); removeEventListener('deviceorientation', on); } };
  } },

  // ——— Şans ———
  '06.01': { full: true, mount(el, api) { // die face (big: a pair)
    const die = () => { const n = 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 6), P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
      const d = dh('cf-die'); for (let i = 0; i < 9; i++) d.append(dh(P.includes(i) ? 'pip on' : 'pip')); return d; };
    if (sizeOf(api) === 's') el.append(die()); else { const pair = dh('cf-dice'); pair.append(die(), die()); el.append(pair); }
    return {};
  } },
  '05.01': { full: true, mount(el, api) { // Renk stüdyosu: the studio's colour (big: in RGB and HSL too); the button draws a new one
    const sw = dh('cf-swatch'), big = sizeOf(api) !== 's', j = sizeOf(api) === 't' ? ',' : ', '; el.append(sw);
    const act = actButton(el); act.innerHTML = PLUS; act.setAttribute('aria-label', 'Rastgele renk');
    sw.style.top = '32cqmin';   // below the button
    const S = () => api.store('05.01');
    const set = () => {
      const hex = /^#[0-9a-f]{6}$/i.test(S().get('c', '')) ? S().get('c').toUpperCase() : '#6EE7D2', rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      const mx = Math.max(...rgb) / 255, mn = Math.min(...rgb) / 255, l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
      const [r, g, b] = rgb.map(v => v / 255), hh = !d ? 0 : mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
      sw.style.background = hex; sw.style.color = l > .62 ? '#111' : '#fff';
      sw.textContent = big ? `${hex}\nrgb(${rgb.join(j)})\nhsl(${Math.round((hh + 360) % 360)}${j}${Math.round(s * 100)}%${j}${Math.round(l * 100)}%)` : hex;
    };
    set();
    return { update: set, action() { const h = Math.floor(Math.random() * 360); S().set('c', hslHex(h, 62 + Math.random() * 25, 48 + Math.random() * 14).toUpperCase()); set(); fb.tick(true); } };
  } },

  // ——— Cihaz ———
  '07.13': { mount(el, api) { // device status: the 1–3 metrics chosen in the tool
    const box = dh('cf-dv'); el.append(box);
    const big = sizeOf(api) !== 's';
    // big cubes: the chosen metrics first, then the others the device reports, up to six
    const keys = () => { const k = store.tool('07.13').get('face', ['battery', 'rate', 'cpu']); return big ? [...new Set([...k, ...Object.keys(devRead())])].slice(0, 6) : k; };
    let watching = false, shown = '';
    const set = () => {
      const ks = keys(), m = devRead();
      const wantCpu = ks.includes('cpu') && api.active();
      if (wantCpu !== watching) { cpuWatch(wantCpu); watching = wantCpu; }
      const show = ks.filter(k => m[k]), key = show.join();
      if (key !== shown) { shown = key; box.replaceChildren(...show.map(() => { const r = dh('cf-dv-r'); r.append(dh('cf-dv-l'), dh('cf-dv-v mono')); return r; })); box.dataset.n = ks.length; }
      show.forEach((k, i) => { const x = m[k], [l, v] = box.children[i].children, a = x.tag || x.label, b = x.short || x.value; if (l.textContent !== a) l.textContent = a; if (v.textContent !== b) v.textContent = b; });
    };
    devBattery().then(set); set();
    return { update: set, cleanup() { if (watching) cpuWatch(false); } };
  } },
  '07.04': { mount(el, api) { // network state (big: type, speed, delay, data saver)
    const v = dh('cf-mid'), s = dh('cf-sub'), info = bigSplit(el, api, v, s);
    const set = () => { const c = navigator.connection; v.textContent = navigator.onLine ? 'Çevrimiçi' : 'Çevrimdışı'; v.classList.toggle('bad', !navigator.onLine); s.textContent = c ? [c.effectiveType && c.effectiveType.toUpperCase(), c.downlink ? `~${c.downlink} Mb/sn` : ''].filter(Boolean).join(' · ') : 'Ağ durumu';
      setRows(info, c ? [['Tür', c.type ? ({ wifi: 'Wi-Fi', cellular: 'Hücresel', ethernet: 'Kablolu', none: 'Yok' }[c.type] || c.type) : (c.effectiveType || '—').toUpperCase()], ['Hız', c.downlink ? `~${c.downlink} Mb/sn` : '—'], ['Gecikme', c.rtt != null ? `~${c.rtt} ms` : '—'], ['Tasarruf', c.saveData ? 'Açık' : 'Kapalı']] : [['Ayrıntı', 'Cihaz bildirmiyor']]); };
    set(); return { update: set };
  } },

  // ——— Metin ———
  '08.01': { mount(el, api) { // note preview
    const p = dh('cf-note cf-well'); el.append(p);
    const set = () => { const S = api.store('08.01'), notes = S.get('notes', []), cur = S.get('cur', null), n = notes.find(x => x.id === cur) || notes[0]; const t = n && n.text.trim(); p.textContent = t || (n?.ink?.length ? 'Kroki · '+n.ink.length+' çizgi' : tr('Not yaz veya çiz')); p.classList.toggle('empty', !t); };
    set(); return { update: set };
  } },

  // ——— Dünya ———
  '09.04': { full: true, place: true, src: 'Gün doğumu ve batımı konuma göre hesaplanır.', mount(el, api) { // sun arc with today's rise/set and current position
    const box = dh('cf-sunbox'), times = dh('cf-row two'), more = sizeOf(api) !== 's' ? dh('cf-row two cf-sunx') : null; el.append(box, times); if (more) el.append(more);
    const cv = canvasIn(box, () => draw());
    let st = null, day = '';
    function draw() {
      const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h);
      const now = new Date(), loc = api.loc();
      const k = [now.toDateString(), loc.lat, loc.lon].join(); if (k !== day) { day = k; st = sunTimes(now, loc.lat, loc.lon); }
      const ink = api.ink(), acc = '#FFB340', cx = w / 2, by = h * .86, R = Math.min(w * .44, h * .78);
      g.strokeStyle = ink; g.globalAlpha = .18; g.lineWidth = 1; g.beginPath(); g.moveTo(w * .03, by); g.lineTo(w * .97, by); g.stroke();
      g.setLineDash([2, 3]); g.beginPath(); g.arc(cx, by, R, Math.PI, 0); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      if (st.rise && st.set) {
        const f = (now - st.rise) / (st.set - st.rise), up = f >= 0 && f <= 1, a = Math.PI * (1 - Math.min(1, Math.max(0, f)));
        if (up) { g.strokeStyle = acc; g.lineWidth = 2.2; g.beginPath(); g.arc(cx, by, R, Math.PI, Math.PI + Math.PI * f); g.stroke(); }
        const x = cx + Math.cos(a) * R, y = by - Math.sin(a) * R * (up ? 1 : 0);
        const grd = g.createRadialGradient(x, y, 0, x, y, 13); grd.addColorStop(0, up ? 'rgba(255,190,80,.75)' : 'rgba(140,140,160,.4)'); grd.addColorStop(1, 'rgba(255,190,80,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
        g.fillStyle = up ? '#FFD36B' : '#8E8E93'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill();
      }
      times.innerHTML = `<span>↑ <b class="mono">${fmtTime(st.rise)}</b></span><span>↓ <b class="mono">${fmtTime(st.set)}</b></span>`;
      if (more) more.innerHTML = `<span>Öğle <b class="mono">${fmtTime(st.noon)}</b></span><span>Gün <b>${durTR(st.dayLength)}</b></span>`;
    }
    let n = 0, at = '';
    return { update() { const l = api.loc(), k = l.lat + ',' + l.lon; if (++n % 30 === 0 || !st || k !== at) { at = k; draw(); } }, cleanup: cv.stop };
  } },
  '09.05': { full: true, mount: moonFace },
  '11.06': { full: true, mount: moonFace },
  '09.09': { place: true, src: 'Gün ışığı süresi konuma göre hesaplanır.', mount(el, api) { // day length
    const lab = dh('cf-sub up', 'Gün ışığı'), v = dh('cf-mid'), s = dh('cf-sub'), info = bigSplit(el, api, lab, v, s);
    const set = () => { const n = new Date(), l = api.loc(), a = sunTimes(n, l.lat, l.lon), b = sunTimes(new Date(n.getTime() - 864e5), l.lat, l.lon); v.textContent = durTR(a.dayLength); const d = Math.round((a.dayLength - b.dayLength) / 60000 * 10) / 10; s.textContent = `${d >= 0 ? '+' : '−'}${Math.abs(d).toLocaleString('tr-TR')} dk dünden`;
      setRows(info, [['Doğuş', fmtTime(a.rise)], ['Öğle', fmtTime(a.noon)], ['Batış', fmtTime(a.set)], ['Alacakaranlık', a.civil && a.civil.set ? fmtTime(a.civil.set) : '—']]); };
    set(); let n = 0, at = ''; return { update() { const l = api.loc(), k = l.lat + ',' + l.lon; if (++n % 60 === 0 || k !== at) { at = k; set(); } } };
  } },

  // ——— Deney ———
  '10.09': { full: true, mount(el, api) { // Game of Life, live
    const sz = sizeOf(api), NX = sz === 'w' ? 52 : 26, NY = sz === 't' ? 52 : 26;   // a big cube gets a board as long as itself
    const cv = canvasIn(el, () => draw()); let a = new Uint8Array(NX * NY), b = new Uint8Array(NX * NY), gen = 0;
    const seed = () => { for (let i = 0; i < a.length; i++) a[i] = Math.random() < .3 ? 1 : 0; gen = 0; };
    seed();
    const draw = () => { const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h); const s = Math.min(w / NX, h / NY), ox = (w - s * NX) / 2, oy = (h - s * NY) / 2; g.fillStyle = api.accent(); g.globalAlpha = .9; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (a[y * NX + x]) g.fillRect(ox + x * s + .5, oy + y * s + .5, s - 1, s - 1); g.globalAlpha = 1; };
    const step = () => { let alive = 0; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) c += a[((y + dy + NY) % NY) * NX + (x + dx + NX) % NX]; const v = a[y * NX + x]; b[y * NX + x] = (c === 3 || (v && c === 2)) ? 1 : 0; alive += b[y * NX + x]; } [a, b] = [b, a]; if (++gen > 400 || alive < 12 * NX * NY / 676) seed(); };
    draw(); const stop = animLoop(api, 8, () => { step(); draw(); });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '10.01': { full: true, mount(el, api) { // double pendulum, live (RK4)
    const cv = canvasIn(el, () => draw()); let s = [Math.PI * .75, Math.PI * .9, 0, 0]; const trail = [];
    const G = 9.81, L = 1, M = 1;
    const der = ([a1, a2, w1, w2]) => { const d = a1 - a2, den = 2 * M + M - M * Math.cos(2 * d);
      const dw1 = (-G * (2 * M + M) * Math.sin(a1) - M * G * Math.sin(a1 - 2 * a2) - 2 * Math.sin(d) * M * (w2 * w2 * L + w1 * w1 * L * Math.cos(d))) / (L * den);
      const dw2 = (2 * Math.sin(d) * (w1 * w1 * L * (M + M) + G * (M + M) * Math.cos(a1) + w2 * w2 * L * M * Math.cos(d))) / (L * den);
      return [w1, w2, dw1, dw2]; };
    const rk = h => { const k1 = der(s), k2 = der(s.map((v, i) => v + k1[i] * h / 2)), k3 = der(s.map((v, i) => v + k2[i] * h / 2)), k4 = der(s.map((v, i) => v + k3[i] * h)); s = s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); };
    const draw = () => { const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h); const cx = w / 2, cy = h * .42, r = Math.min(w, h) * .23;
      const x1 = cx + Math.sin(s[0]) * r, y1 = cy + Math.cos(s[0]) * r, x2 = x1 + Math.sin(s[1]) * r, y2 = y1 + Math.cos(s[1]) * r;
      trail.push([x2, y2]); if (trail.length > 90) trail.shift();
      g.strokeStyle = api.accent(); g.lineWidth = 1.4; for (let i = 1; i < trail.length; i++) { g.globalAlpha = i / trail.length * .8; g.beginPath(); g.moveTo(...trail[i - 1]); g.lineTo(...trail[i]); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = api.ink(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.fillStyle = api.ink(); [[cx, cy, 2], [x1, y1, 3.6], [x2, y2, 3.6]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }); };
    draw(); const stop = animLoop(api, 60, dt => { for (let i = 0; i < 4; i++) rk(Math.min(dt, .033) / 4 * 1.4); draw(); });
    return { cleanup() { stop(); cv.stop(); } };
  } },

  // ——— Gezegenler ———
  '12.01': { full: true, mount(el, api) { // today's inner solar system, true heliocentric positions
    const cv = canvasIn(el, () => draw());
    const P = [['mercury', .387], ['venus', .723], ['earth', 1], ['mars', 1.524]];
    const col = { earth: '#64D2FF' }; PLANETS.forEach(p => { col[p.key] = p.color; });
    function draw() { const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, k = Math.min(w, h) * .43 / 1.6, now = new Date();
      g.strokeStyle = api.ink(); g.lineWidth = 1; P.forEach(([, a]) => { g.globalAlpha = .16; g.beginPath(); g.arc(cx, cy, a * k, 0, 7); g.stroke(); }); g.globalAlpha = 1;
      const sg = g.createRadialGradient(cx, cy, 0, cx, cy, 11); sg.addColorStop(0, '#FFE8A3'); sg.addColorStop(.45, '#FFB340'); sg.addColorStop(1, 'rgba(255,179,64,0)'); g.fillStyle = sg; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill();
      P.forEach(([key]) => { const p = helio(key, now); g.fillStyle = col[key]; g.beginPath(); g.arc(cx + p.x * k, cy - p.y * k, key === 'earth' ? 3.6 : 3, 0, 7); g.fill(); }); }
    let n = 0; return { update() { if (++n % 300 === 0) draw(); }, cleanup: cv.stop };
  } },

  // ——— Üretkenlik ———
  '13.01': { mount(el, api) { // tally
    const v = dh('cf-huge mono'), s = dh('cf-sub'), big = sizeOf(api) !== 's', bar = big ? dh('cf-bar acc', '<i></i>') : null; el.append(v, s); if (bar) el.append(bar);
    const act = actButton(el); act.innerHTML = PLUS; act.setAttribute('aria-label', '1 artır');
    let last = ''; // auto count goes on here too (it runs on the clock)
    const set = () => { const S = api.store('13.01'), t = tallyNow(S), n = t.n, goal = S.get('goal', 0); if (t.hit) fb.success(); const key = n + '/' + goal + t.on; if (key === last) return; last = key; v.textContent = n.toLocaleString('tr-TR'); s.textContent = goal ? (big ? `hedef ${goal.toLocaleString('tr-TR')} · %${Math.min(100, Math.round(n / goal * 100))}` : `hedef ${goal.toLocaleString('tr-TR')}`) : t.on ? 'otomatik' : 'sayım';
      if (bar) { bar.hidden = !goal; bar.firstChild.style.width = (goal ? Math.min(100, n / goal * 100) : 0) + '%'; } };
    set();
    return { update: set, action() {
      const S = api.store('13.01'), n = tallyNow(S).n + 1, goal = S.get('goal', 0); tallyRebase(S, n); set();
      fb.tick(n % 10 === 0); if (goal && n === goal) fb.success();
      v.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    } };
  } },
  '13.13': { mount(el, api) { // zikirmatik: the current zikir, count and target ring; the button counts in place
    const ring = svgEl('<svg viewBox="0 0 40 40" class="cf-ring"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="fg" pathLength="100"/></svg>'), v = dh('cf-mid mono'), nm = dh('cf-sub');
    const rb = dh('cf-ringbox'); rb.append(ring, v); el.append(rb, nm);
    const act = actButton(el); act.innerHTML = PLUS; act.setAttribute('aria-label', 'Zikir say');
    const cur = () => { const S = api.store('13.13'), L = S.get('list', null); if (!L || !L.length) return { S, L: null, z: { name: 'Sübhanallah', target: 33, n: 0 } }; return { S, L, z: L.find(x => x.id === S.get('cur', L[0].id)) || L[0] }; };
    const set = () => { const { z } = cur(); v.textContent = z.n.toLocaleString('tr-TR'); nm.textContent = z.target ? `${z.name} · ${z.target}` : z.name; ring.querySelector('.fg').style.strokeDasharray = `${z.target ? Math.min(100, z.n / z.target * 100) : 0} 100`; };
    set();
    return { update: set, action() {
      let { S, L, z } = cur();
      if (!L) { L = [{ id: 1, name: 'Sübhanallah', ar: 'سُبْحَانَ اللّٰهِ', target: 33, n: 0 }, { id: 2, name: 'Elhamdülillah', ar: 'الْحَمْدُ لِلّٰهِ', target: 33, n: 0 }, { id: 3, name: 'Allahu ekber', ar: 'اللّٰهُ أَكْبَرُ', target: 33, n: 0 }, { id: 4, name: 'Lâ ilâhe illallah', ar: 'لَا إِلٰهَ إِلَّا اللّٰهُ', target: 100, n: 0 }, { id: 5, name: 'Estağfirullah', ar: 'أَسْتَغْفِرُ اللّٰهَ', target: 100, n: 0 }, { id: 6, name: 'Salavat', ar: 'اللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ', target: 100, n: 0 }]; z = L[0]; S.set('cur', z.id); }
      z.n++; const d = new Date().toISOString().slice(0, 10), day = S.get('day', { d, n: 0 }); S.set('day', day.d === d ? { d, n: day.n + 1 } : { d, n: 1 }); S.set('total', S.get('total', 0) + 1); S.set('list', L); set();
      if (z.target && z.n === z.target) { fb.success(); const i = L.indexOf(z); if (S.get('seq', true) && i < L.length - 1) { S.set('cur', L[i + 1].id); setTimeout(set, 900); } } else fb.tick(z.n % 33 === 0);
      v.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    } };
  } },
  '13.04': { mount(el, api) { // checklist progress (big: the items too)
    const ring = svgEl('<svg viewBox="0 0 40 40" class="cf-ring"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="fg" pathLength="100"/></svg>'), v = dh('cf-mid mono'), size = sizeOf(api);
    const main = size !== 's' ? dh('cf-col') : el, items = size !== 's' ? dh('cf-items') : null;
    const rb = dh('cf-ringbox'); rb.append(ring, v); main.append(rb);
    if (items) { el.classList.add('split'); el.append(main, items); }
    const set = () => { const S=api.store('13.04'), shop=(api.tab || S.get('hub','check'))==='shop', L = shop ? [...S.get('shopping',[])].sort((a,b)=>Number(a.d)-Number(b.d)) : S.get('list', []), d = L.filter(x => x.d).length; v.textContent = L.length ? `${d}/${L.length}` : '+'; ring.querySelector('.fg').style.strokeDasharray = `${L.length ? d / L.length * 100 : 0} 100`;
      if (items) items.innerHTML = L.slice(0, size === 't' ? 9 : 5).map(x => `<div class="${x.d ? 'done' : ''}">${x.d ? '✓' : '○'} ${esc(x.t)}${shop ? ' · '+esc(String(x.qty)+' '+x.unit) : ''}</div>`).join(''); };
    set(); return { update: set };
  } },
  // ——— Oyun: the cubes play by themselves (an autopilot); a tap opens the game ———
  '14.01': { full: true, mount(el, api) { // Blok Yağmuru: blocks fall, stack and clear (wide: the next piece and the best score beside)
    const sz = sizeOf(api), C = 8, R = sz === 't' ? 17 : 10, cv = canvasIn(gameBox(el), () => draw());
    const B = new Uint8Array(C * R), nx = bag(); let k = nx(), nk = nx(), p = null, plan = null, acc = 0, clear = null, ct = 0;
    const fresh = () => {
      k = nk; nk = nx(); p = { r: 0, x: Math.floor((C - BOX[k]) / 2), y: 0 };
      if (!fits(B, C, R, ROT[k][0], p.x, 0)) B.fill(0);
      plan = bestMove(B, C, R, k) || { r: 0, x: p.x };
    };
    const tick = () => {
      if (clear) { collapse(B, C, R, clear); clear = null; return; }
      if (p.r !== plan.r) { const r = (p.r + 1) % 4; if (fits(B, C, R, ROT[k][r], p.x, p.y)) p.r = r; else plan.r = p.r; return; }
      if (p.x !== plan.x) { const d = Math.sign(plan.x - p.x); if (fits(B, C, R, ROT[k][p.r], p.x + d, p.y)) p.x += d; else plan.x = p.x; return; }
      if (fits(B, C, R, ROT[k][p.r], p.x, p.y + 1)) { p.y++; return; }
      for (const [cx, cy] of ROT[k][p.r]) { const Y = p.y + cy; if (Y >= 0) B[Y * C + p.x + cx] = k + 1; }
      const f = fullRows(B, C, R); if (f.length) { clear = f; ct = 0; }
      fresh();
    };
    function draw() {
      const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h);
      const side = sz === 'w' ? 6.5 : 0, top = Math.min(h * .2, w * .2), s = Math.min(w * .9 / (C + side), (h - top - h * .04) / R), bw = s * C, bh = s * R, ox = (w - bw - s * side) / 2, oy = top + (h - top - bh) / 2;
      const T = theme(); g.fillStyle = T.ink(.035); g.fillRect(ox, oy, bw, bh);   // no background: the cube's own card shows, like every other cube
      for (let y = 0; y < R; y++) {
        const fl = clear && clear.includes(y);
        for (let x = 0; x < C; x++) { const v = B[y * C + x]; if (v) g.drawImage(block(PAL[v - 1], s), ox + x * s, oy + y * s, s, s); }
        if (fl) { g.fillStyle = `rgba(255,255,255,${.7 * (1 - Math.min(1, ct / .25))})`; g.fillRect(ox, oy + y * s, bw, s); }
      }
      if (p) { const im = block(PAL[k], s); for (const [cx, cy] of ROT[k][p.r]) if (p.y + cy >= 0) g.drawImage(im, ox + (p.x + cx) * s, oy + (p.y + cy) * s, s, s); }
      if (sz === 'w') {
        const px = ox + bw + s * .9, cw = s * 5.6, ink = T.light ? '#1c2030' : '#fff', best = api.store('14.01').get('best', 0), lf = Math.max(7, h * .085);
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.globalAlpha = .65; g.font = `700 ${lf}px ${FONT()}`; g.fillText('Sıradaki', px + cw / 2, oy + lf);
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of ROT[nk][0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const q = s * .85, qx = px + cw / 2 - (x1 - x0 + 1) * q / 2 - x0 * q, qy = oy + lf * 1.5 + s * 1.2 - (y1 - y0 + 1) * q / 2 - y0 * q;
        g.globalAlpha = 1; for (const [x, y] of ROT[nk][0]) g.drawImage(block(PAL[nk], q), qx + x * q, qy + y * q, q, q);
        if (best) { g.globalAlpha = .65; g.fillText('Rekor', px + cw / 2, oy + bh - lf * 2.1); g.globalAlpha = 1; g.font = `800 ${Math.max(9, h * .15)}px ${FONT()}`; g.fillText(best.toLocaleString('tr-TR'), px + cw / 2, oy + bh - 1); }
        g.globalAlpha = 1;
      }
    }
    fresh();
    const stop = animLoop(api, 30, dt => { ct += dt; acc += dt; const T = clear ? .26 : p.r !== plan.r || p.x !== plan.x ? .1 : .055; while (acc >= T) { acc -= T; tick(); } draw(); });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '14.02': { full: true, mount(el, api) { // Yılancık: the snake hunts berries by itself, smoothly between cells
    const sz = sizeOf(api), C = sz === 'w' ? 22 : 11, R = sz === 't' ? 21 : 9, cv = canvasIn(gameBox(el), () => draw());
    let body, prev, dir, food, acc = 0, grow = 0, t = 0;
    const place = () => { const occ = new Set(body.map(([x, y]) => y * C + x)), f = []; for (let i = 0; i < C * R; i++) if (!occ.has(i)) f.push(i); const i = f[Math.floor(Math.random() * f.length)]; food = [i % C, Math.floor(i / C)]; };
    const reset = () => { const y = Math.floor(R / 2), x = Math.floor(C / 2); body = [[x, y], [x - 1, y], [x - 2, y]]; prev = body.map(q => q.slice()); dir = [1, 0]; grow = 0; place(); };
    const step = () => {
      dir = snakeAuto(body, food, C, R, dir);
      const nx = body[0][0] + dir[0], ny = body[0][1] + dir[1];
      if (nx < 0 || ny < 0 || nx >= C || ny >= R || body.slice(0, body.length - (grow ? 0 : 1)).some(([x, y]) => x === nx && y === ny) || body.length > C * R * .45) return reset();
      prev = body.map(q => q.slice()); body.unshift([nx, ny]);
      if (grow) { grow--; prev.push(prev[prev.length - 1].slice()); } else body.pop();
      if (nx === food[0] && ny === food[1]) { grow += 2; place(); }
    };
    function draw() {
      const { g, w, h } = cv; if (!w || !body) return; g.clearRect(0, 0, w, h);
      const s = Math.min(w / C, h / R), ox = (w - s * C) / 2, oy = (h - s * R) / 2, a = Math.min(1, acc), X = x => ox + (x + .5) * s, Y = y => oy + (y + .5) * s;
      const T = theme();
      berry(g, X(food[0]), Y(food[1]), s * .36 * (1 + .07 * Math.sin(t * 6)));
      const n = body.length, P = [];
      for (let i = 0; i < n; i++) { const b = body[i], q = prev[i] || b; P.push([q[0] + (b[0] - q[0]) * a, q[1] + (b[1] - q[1]) * a, i / Math.max(1, n - 1)]); if (i < n - 1) P.push([body[i + 1][0], body[i + 1][1], (i + .5) / Math.max(1, n - 1)]); }
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [wd, col] of [[.86, () => 'rgba(3,20,18,.5)'], [.72, f => mix(SNAKE[0], SNAKE[1], f)]]) {
        g.lineWidth = s * wd; for (let i = 0; i < P.length - 1; i++) { g.strokeStyle = col(P[i][2]); g.beginPath(); g.moveTo(X(P[i][0]), Y(P[i][1])); g.lineTo(X(P[i + 1][0]), Y(P[i + 1][1])); g.stroke(); }
      }
      const cx = X(P[0][0]), cy = Y(P[0][1]), [dx, dy] = dir;
      g.fillStyle = SNAKE[0]; g.beginPath(); g.arc(cx, cy, s * .46, 0, 7); g.fill();
      for (const sd of [-1, 1]) { const ex = cx + dx * s * .14 - dy * s * .22 * sd, ey = cy + dy * s * .14 + dx * s * .22 * sd; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, s * .14, 0, 7); g.fill(); g.fillStyle = '#0b1a1a'; g.beginPath(); g.arc(ex + dx * s * .05, ey + dy * s * .05, s * .075, 0, 7); g.fill(); }
      const best = api.store('14.02').get('best', 0);
      if (best && sz !== 's') { g.fillStyle = T.light ? '#1c2030' : '#fff'; g.globalAlpha = .8; g.textAlign = 'right'; g.textBaseline = 'top'; g.font = `700 ${s * .8}px ${FONT()}`; g.fillText(`Rekor ${best.toLocaleString('tr-TR')}`, ox + s * C - s * .4, oy + s * .3); g.globalAlpha = 1; }
    }
    reset();
    const stop = animLoop(api, 30, dt => { t += dt; acc += dt * 7; while (acc >= 1) { acc -= 1; step(); } draw(); });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '14.03': { full: true, mount(el, api) { // Ateşböceği: the firefly flies itself through the reeds under the moon
    const sz = sizeOf(api), cv = canvasIn(gameBox(el, true), () => draw());
    const OW = 12, GAP = 36, stars = Array.from({ length: 26 }, () => [Math.random(), Math.random() * .62, Math.random() * 7]);
    let y = 45, vy = 0, obs = [], dist = 0, t = 0, Wu = 100, sky = null;
    const add = x => { const prev = obs.length ? obs[obs.length - 1].gc : 45; obs.push({ x, gc: Math.max(GAP / 2 + 10, Math.min(100 - 11 - GAP / 2 - 6, prev + (Math.random() - .5) * 40)), k: Math.random() * 9 }); };
    const reset = () => { obs = []; y = 45; vy = 0; for (let x = Wu * .75; x < Wu * 2.2; x += 50) add(x); };
    function draw() {
      const { g, w, h } = cv; if (!w) return; const u = h / 100, fx = Math.min(Wu * .3, 40), floor = 89 * u;
      const T = theme();
      if (!sky || sky.w !== w || sky.h !== h) { sky = { w, h }; if (Wu !== w / u) { Wu = w / u; reset(); } }
      g.clearRect(0, 0, w, h);   // no sky: the cube's own card shows
      if (!T.light) for (const [sx, sy, ph] of stars) { g.fillStyle = `rgba(235,235,255,${.35 + .3 * Math.sin(t * 2 + ph)})`; g.fillRect(sx * w, sy * h, 1.2, 1.2); }
      const mr = Math.max(5, Math.min(w, h) * .075); g.fillStyle = 'rgba(255,240,210,.12)'; g.beginPath(); g.arc(w * .8, h * .2, mr * 2.2, 0, 7); g.fill(); g.fillStyle = '#f6ecd4'; g.beginPath(); g.arc(w * .8, h * .2, mr, 0, 7); g.fill();
      for (const o of obs) reeds(g, o.x * u, OW * u, (o.gc - GAP / 2) * u, (o.gc + GAP / 2) * u, floor, t, o.k);
      g.fillStyle = mix(T.card, '#2f7a45', .35); g.fillRect(0, floor, w, h - floor);
      firefly(g, fx * u, y * u, Math.max(4.5, 6 * u), t, Math.max(-.45, Math.min(.8, vy / 140)), .9 + .1 * Math.sin(t * 5));
      const best = api.store('14.03').get('best', 0);
      if (best && sz !== 's') { g.fillStyle = T.ink(.85); g.textAlign = 'left'; g.textBaseline = 'top'; g.font = `700 ${Math.max(9, Math.min(w, h) * .085)}px ${FONT()}`; g.fillText(`Rekor ${best.toLocaleString('tr-TR')}`, u * 4, u * 4); }
    }
    const stop = animLoop(api, 60, dt => {
      t += dt; const sp = 28, fx = Math.min(Wu * .3, 40);
      if (!obs.length) reset();
      for (const o of obs) o.x -= sp * dt; dist += sp * dt;
      if (obs[0].x < -OW * 2) obs.shift();
      if (obs[obs.length - 1].x < Wu + 10) add(obs[obs.length - 1].x + 50 + Math.random() * 8);
      const nxt = obs.find(o => o.x + OW > fx - 3) || obs[0], target = nxt.gc + 5;
      vy = Math.min(118, vy + 255 * dt); y += vy * dt;
      if (y > target && vy > 0) vy = -70;
      if (y < 3) { y = 3; vy = 0; } if (y > 86) { y = 86; vy = -70; }
      draw();
    });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '14.04': { full: true, mount(el, api) { // Işık Topu: the paddle follows the ball by itself; a new wall when the old one is gone
    const sz = sizeOf(api), cv = canvasIn(gameBox(el, true), () => draw()), C = sz === 'w' ? 12 : 7, R = sz === 't' ? 7 : 4;
    let tiles = [], b = { x: 50, y: 60, dx: .5, dy: -.866 }, px = 50, aim = 0, Hh = 100, hdr = 9, wait = 0, tr = [];
    const geo = () => { const tw = (100 - 8 - 1.4 * (C - 1)) / C, th = Math.min(tw * .45, Hh * .075); return { tw, th, top: Math.max(Hh * .09, hdr) }; };   // the wall starts under the cube's name
    const wall = () => { tiles = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) tiles.push({ c, r }); };
    const step = d => {
      const { tw, th, top } = geo(), py = Hh - 7, br = 2;
      b.x += b.dx * d; b.y += b.dy * d;
      if (b.x < br) { b.x = br; b.dx = Math.abs(b.dx); } if (b.x > 100 - br) { b.x = 100 - br; b.dx = -Math.abs(b.dx); } if (b.y < br) { b.y = br; b.dy = Math.abs(b.dy); }
      if (b.dy > 0 && b.y + br >= py) { const off = Math.max(-1, Math.min(1, (b.x - px) / 12)), a = off * .95 || .3; b.dx = Math.sin(a); b.dy = -Math.cos(a); b.y = py - br; aim = (Math.random() - .5) * 16; }
      for (let i = 0; i < tiles.length; i++) { const q = tiles[i], x = 4 + q.c * (tw + 1.4), y = top + q.r * (th + 1.4);
        if (b.x + br < x || b.x - br > x + tw || b.y + br < y || b.y - br > y + th) continue;
        if (b.x > x && b.x < x + tw) b.dy = -b.dy; else b.dx = -b.dx; tiles.splice(i, 1); break; }
    };
    function draw() {
      const { g, w, h } = cv; if (!w) return; const u = w / 100; Hh = h / u; hdr = Math.min(w, h) * .27 / u; const { tw, th, top } = geo(), py = Hh - 7;
      const T = theme(); g.clearRect(0, 0, w, h);   // no background: the cube's own card shows
      for (const q of tiles) g.drawImage(brick(PAL[q.r % 7], tw * u, th * u), (4 + q.c * (tw + 1.4)) * u, (top + q.r * (th + 1.4)) * u, tw * u, th * u);
      tr.forEach(([x, y], i) => { g.fillStyle = `rgba(150,235,255,${i / tr.length * .35})`; g.beginPath(); g.arc(x * u, y * u, 2 * u * (.4 + .6 * i / tr.length), 0, 7); g.fill(); });
      const pw = 24 * u, pg = g.createLinearGradient(0, py * u, 0, (py + 2.6) * u); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#5fc9e0');
      rrect(g, px * u - pw / 2, py * u, pw, 2.6 * u, 1.3 * u); g.fillStyle = pg; g.fill();
      const r = Math.max(2.2, 2 * u), gl = g.createRadialGradient(b.x * u, b.y * u, 0, b.x * u, b.y * u, r * 3); gl.addColorStop(0, 'rgba(150,230,255,.5)'); gl.addColorStop(1, 'rgba(150,230,255,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(b.x * u, b.y * u, r * 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x * u, b.y * u, r, 0, 7); g.fill(); if (T.light) { g.strokeStyle = '#2a7fa8'; g.lineWidth = 1; g.stroke(); }
      const best = api.store('14.04').get('best', 0);
      if (best && sz !== 's') { g.fillStyle = T.ink(.8); g.textAlign = 'right'; g.textBaseline = 'bottom'; g.font = `700 ${Math.max(9, Math.min(w, h) * .085)}px ${FONT()}`; g.fillText(`Rekor ${best.toLocaleString('tr-TR')}`, w - 4 * u, (py - 3) * u); }
    }
    wall();
    const stop = animLoop(api, 60, dt => {
      if (!tiles.length) { wait += dt; if (wait > .7) { wait = 0; wall(); } }
      const sp = 52 * dt, n = Math.ceil(sp); for (let i = 0; i < n; i++) step(sp / n);
      px += Math.max(-95 * dt, Math.min(95 * dt, b.x + aim * (b.dy > 0 ? 1 : .3) - px)); px = Math.max(12, Math.min(88, px));
      tr.push([b.x, b.y]); if (tr.length > 8) tr.shift();
      draw();
    });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '14.05': { full: true, mount(el, api) { // Kat Kat: the tower builds itself, mostly exact, now and then a cut; the sky darkens as it rises
    const sz = sizeOf(api), cv = canvasIn(gameBox(el, true), () => draw()), SH = 7;
    let tower, mv, deb = [], cam = 0, hue0 = 0, err = 0, pause = 0;
    const reset = () => { hue0 = Math.floor(Math.random() * 360); tower = [{ x: 22, w: 56 }]; cam = 0; next(); };
    const next = () => { const top = tower[tower.length - 1], l = tower.length % 2 === 1; mv = { x: l ? -10 : 110 - top.w, w: top.w, d: l ? 1 : -1 }; err = Math.random() < .55 ? 0 : (Math.random() < .5 ? -1 : 1) * (2 + Math.random() * 7); };
    const drop = () => {
      const top = tower[tower.length - 1], L = Math.max(mv.x, top.x), R = Math.min(mv.x + mv.w, top.x + top.w), y = tower.length * SH;
      if (Math.abs(mv.x - top.x) < 1) tower.push({ x: top.x, w: top.w });
      else { deb.push({ x: mv.x > top.x ? R : mv.x, w: mv.x > top.x ? mv.x + mv.w - R : L - mv.x, y, h: (hue0 + tower.length * 9) % 360, vx: Math.sign(mv.x - top.x) * 10, vy: 0, a: 0 }); tower.push({ x: L, w: R - L }); }
      if (tower[tower.length - 1].w < 12 || tower.length > 60) { pause = 1.2; mv = null; } else next();
    };
    function draw() {
      const { g, w, h } = cv; if (!w || !tower) return; const u = Math.min(w / 100, h / 60), gy = h - 6 * u, SX = x => w / 2 + (x - 50) * u, SY = y => gy - (y - cam) * u;
      const T = theme(); g.clearRect(0, 0, w, h);   // no sky: the cube's own card shows
      const g0 = SY(0); if (g0 < h) { g.fillStyle = mix(T.card, '#4aa957', .42); g.fillRect(0, g0, w, h - g0); }
      for (let i = 0; i < tower.length; i++) { const f = tower[i], y = SY((i + 1) * SH); if (y > h || y + SH * u < 0) continue; slab(g, SX(f.x), y, f.w * u, SH * u + .5, (hue0 + i * 9) % 360); }
      if (mv) slab(g, SX(mv.x), SY((tower.length + 1) * SH), mv.w * u, SH * u, (hue0 + tower.length * 9) % 360);
      for (const d of deb) { g.save(); g.translate(SX(d.x + d.w / 2), SY(d.y + SH / 2)); g.rotate(d.a); slab(g, -d.w * u / 2, -SH * u / 2, d.w * u, SH * u, d.h); g.restore(); }
      const best = api.store('14.05').get('best', 0);
      if (best && sz !== 's') { g.fillStyle = T.ink(.85); g.textAlign = 'left'; g.textBaseline = 'top'; g.font = `700 ${Math.max(9, Math.min(w, h) * .085)}px ${FONT()}`; g.fillText(`Rekor ${best.toLocaleString('tr-TR')}`, 4 * u, 4 * u); }
    }
    reset();
    const stop = animLoop(api, 60, dt => {
      const h = cv.h, u = Math.min(cv.w / 100, h / 60) || 1;
      if (pause > 0) { pause -= dt; if (pause <= 0) { deb = []; reset(); } }
      else if (mv) { const top = tower[tower.length - 1], sp = 34 + Math.min(30, tower.length); mv.x += mv.d * sp * dt; const goal = top.x + err;
        if ((mv.d > 0 && mv.x >= goal) || (mv.d < 0 && mv.x <= goal)) { mv.x = goal; drop(); } }
      const want = Math.max(0, (tower.length + 1) * SH - (h - 6 * u - h * .4) / u); cam += (want - cam) * Math.min(1, dt * 4);
      for (const d of deb) { d.vy -= 150 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += Math.sign(d.vx) * 2 * dt; } deb = deb.filter(d => d.y > cam - 80);
      draw();
    });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '14.06': { full: true, mount(el, api) { // Eşini Bul: a small table of cards turns itself over two at a time, remembering what it saw
    const sz = sizeOf(api), [C, R] = sz === 'w' ? [6, 2] : sz === 't' ? [3, 4] : [3, 2], box = gameBox(el), grid = dh('cf-mm');
    grid.style.gridTemplateColumns = `repeat(${C},1fr)`; grid.style.gridTemplateRows = `repeat(${R},1fr)`; box.append(grid);
    const ids = Object.keys(TOOL_ICONS).filter(k => !k.startsWith('14.'));
    let cards = [], open = [], seen = new Map(), acc = 0, done = 0;
    const turn = (c, up) => { c.up = up; c.el.style.transform = 'scaleX(0)'; setTimeout(() => { c.el.classList.toggle('up', up); c.el.style.transform = ''; }, 140); };
    const deal = () => {
      const pick = []; while (pick.length < C * R / 2) { const k = ids[Math.floor(Math.random() * ids.length)]; if (!pick.includes(k)) pick.push(k); }
      const list = pick.flatMap((k, i) => [[k, i], [k, i]]); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      cards = list.map(([k, i]) => { const e = document.createElement('i'); e.style.color = PAL[i % 7]; e.innerHTML = `<svg viewBox="0 0 24 24">${TOOL_ICONS[k]}</svg>`; return { el: e, k, up: false, ok: false }; });
      grid.replaceChildren(...cards.map(c => c.el)); open = []; seen = new Map(); done = 0;
    };
    const note = c => { const l = seen.get(c.k) || []; if (!l.includes(c)) l.push(c); seen.set(c.k, l); };
    const move = () => {
      if (cards.every(c => c.ok)) { if (++done > 4) deal(); return; }
      if (open.length === 2) { for (const c of open) turn(c, false); open = []; return; }
      const down = cards.filter(c => !c.up && !c.ok), rnd = l => l[Math.floor(Math.random() * l.length)];
      let c;
      if (!open.length) { const known = [...seen.values()].find(l => l.length === 2 && !l[0].ok); c = known && Math.random() < .85 ? known[0] : rnd(down.filter(x => !(seen.get(x.k) || []).includes(x))) || rnd(down); }
      else { const twin = (seen.get(open[0].k) || []).find(x => x !== open[0] && !x.ok); c = twin && Math.random() < .8 ? twin : rnd(down.filter(x => x !== open[0])); }
      if (!c) return;
      turn(c, true); note(c); open.push(c);
      if (open.length === 2 && open[0].k === open[1].k) { for (const x of open) { x.ok = true; setTimeout(() => x.el.classList.add('ok'), 160); } open = []; }
    };
    deal();
    const stop = animLoop(api, 5, dt => { acc += dt; if (acc >= .6) { acc = 0; move(); } });
    return { cleanup() { stop(); } };
  } },
};


function moonFace(el, api) {
  const box = dh('cf-moonbox'), s = dh('cf-sub'), big = sizeOf(api) !== 's', list = big ? dh('cf-pt cf-moonlist') : null; el.append(box, s); if (list) el.append(list);
  const cv = canvasIn(box, () => draw());
  const day = d => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  function draw() { const { g, w, h } = cv; if (!w) return; const now = new Date(), m = moonIllumination(now), r = Math.min(w, h) * .42; g.clearRect(0, 0, w, h); drawMoon(g, w / 2, h / 2, r, m.fraction, m.waxing, api.loc().lat < 0); s.textContent = `%${Math.round(m.fraction * 100)} · ${phaseName(m.elongation)}`;
    if (list) setRows(list, moonPhases(now, 4).map(p => [PHASE_NAMES[p.type], day(p.date)])); }
  let n = 0; return { update() { if (++n % 600 === 0) draw(); }, cleanup: cv.stop };
}

function hslHex(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); }
