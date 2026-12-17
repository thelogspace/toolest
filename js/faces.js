// Live cube faces. Each entry draws real, current data into the cube's front face.
// mount(el, api) → { update?(now), cleanup?() }. update runs ~1×/s while the face is visible.
// api: { ink(), accent(), active(), store(id), loc(), size() }
import { sunTimes, sunHorizontal, moonIllumination, phaseName, prayerTimes, fmtTime, helio, PLANETS, moonPhases, PHASE_NAMES } from './lib/astro.js';
import { drawMoon } from './lib/sky.js';
import { stopwatch, countdown, pomodoro, hourglass, multi } from './timers.js';
import { battery as devBattery, cpuWatch, readAll as devRead } from './lib/device.js';
import { Hourglass } from './lib/hourglass.js';
import { fb } from './feedback.js';
import { headingFrom } from './lib/heading.js';
import { store } from './store.js';

const NS = 'http://www.w3.org/2000/svg';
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
function animLoop(api, fps, fn) {
  let on = true, last = 0;
  // Wakes only when it has work: every frame at high rates, on a timer at low ones, and twice a second
  // while the cube is off screen or covered (no frame callbacks at all then).
  const later = ms => setTimeout(() => on && requestAnimationFrame(f), ms);
  const f = now => { if (!on) return;
    if (!api.active()) { last = 0; later(400); return; }
    if (last && now - last < 1000 / fps - 2) { requestAnimationFrame(f); return; } // 60 fps cap on 90/120 Hz screens
    const r = fn(last ? Math.min(.1, (now - last) / 1000) : .016); last = now;
    if (r === false) later(500);   // nothing to show yet (a sensor that has not spoken): look again in a while
    else if (fps >= 30) requestAnimationFrame(f); else later(1000 / fps - 8); };
  requestAnimationFrame(f);
  return () => { on = false; };
}

export const FACES = {
  // ——— Zaman ———
  '01.05': { full: true, mount(el, api) { // analog clock (big: with the time in digits and the date beside or under it)
    let ticks = '';
    for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r0 = big ? 38 : 41.5; ticks += `<line x1="${50 + Math.sin(a) * r0}" y1="${50 - Math.cos(a) * r0}" x2="${50 + Math.sin(a) * 44}" y2="${50 - Math.cos(a) * 44}" class="${big ? 'big' : ''}"/>`; }
    const s = svgEl(`<svg viewBox="0 0 100 100" class="cf-clock"><circle cx="50" cy="50" r="47" class="dial"/>${ticks}<line class="hh" x1="50" y1="50" x2="50" y2="27"/><line class="mm" x1="50" y1="50" x2="50" y2="14"/><g class="ss"><line x1="50" y1="58" x2="50" y2="10"/><circle cx="50" cy="50" r="2.2"/></g><circle cx="50" cy="50" r="1" class="pin"/></svg>`);
    el.append(s);
    const [hh, mm, ss] = ['.hh', '.mm', '.ss'].map(q => s.querySelector(q));
    const side = sizeOf(api) === 's' ? null : dh('cf-side', '<div class="cf-big mono"></div><div class="cf-sub"></div><div class="cf-sub"></div>');
    if (side) el.append(side);
    const set = () => { const d = new Date(), sec = d.getSeconds(), m = d.getMinutes() + sec / 60, h = (d.getHours() % 12) + m / 60;
      hh.style.transform = `rotate(${h * 30}deg)`; mm.style.transform = `rotate(${m * 6}deg)`; ss.style.transform = `rotate(${sec * 6}deg)`;
      if (side) { const [t, w, dt] = side.children; t.innerHTML = `${pad(d.getHours())}<i>:</i>${pad(d.getMinutes())}`; w.textContent = d.toLocaleDateString('tr-TR', { weekday: 'long' }); dt.textContent = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); } };
    set(); return { update: set };
  } },
  '01.06': { mount(el, api) { // flip clock (big: with the seconds and the full date)
    const t = dh('cf-big mono'), d = dh('cf-sub cf-date'), big = sizeOf(api) !== 's'; el.append(t, d);
    const set = () => { const n = new Date(); t.innerHTML = `${pad(n.getHours())}<i>:</i>${pad(n.getMinutes())}` + (big ? `<i>:</i>${pad(n.getSeconds())}` : ''); d.textContent = n.toLocaleDateString('tr-TR', big ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'short' }); };
    set(); return { update: set };
  } },
  '01.01': { mount(el, api) { // stopwatch: live count, start / stop in place (big: the last laps)
    const t = dh('cf-count mono'), sub = dh('cf-sub'), laps = bigSplit(el, api, t, sub), nl = sizeOf(api) === 't' ? 6 : 3;
    const act = actButton(el);
    let raf = 0;
    const draw = () => {
      const st = stopwatch.st(), ms = stopwatch.elapsed();
      t.textContent = clock(ms, true);
      sub.textContent = st.running ? (st.laps.length ? `Tur ${st.laps.length + 1}` : 'Çalışıyor') : ms ? 'Durdu' : 'Hazır';
      if (laps) { const L = st.laps || []; setRows(laps, L.length ? L.map((x, i) => [`Tur ${i + 1}`, clock(x - (L[i - 1] || 0), true)]).slice(-nl).reverse() : [['Tur yok', '—']]); }
      act.innerHTML = st.running ? PAUSE : PLAY; act.classList.toggle('on', st.running);
      act.setAttribute('aria-label', st.running ? 'Durdur' : 'Başlat');
    };
    let tm = 0;
    const loop = () => { raf = 0; if (!stopwatch.st().running) return; if (api.active()) { draw(); raf = requestAnimationFrame(loop); } else tm = setTimeout(() => { tm = 0; if (!raf) raf = requestAnimationFrame(loop); }, 400); };
    const kick = () => { draw(); if (stopwatch.st().running && !raf && !tm) raf = requestAnimationFrame(loop); };
    kick();
    return { update: kick, action() { const on = stopwatch.toggle(); on ? fb.select() : fb.thock(.6); kick(); }, cleanup() { cancelAnimationFrame(raf); clearTimeout(tm); } };
  } },
  '01.02': { mount(el, api) { // countdown: time left + progress, start / pause in place (big: end, length, gone)
    const t = dh('cf-count mono'), bar = dh('cf-bar acc', '<i></i>'), sub = dh('cf-sub'), info = bigSplit(el, api, t, bar, sub);
    const act = actButton(el);
    const set = () => {
      const st = countdown.st(), busy = countdown.busy(), r = countdown.remaining();
      const ms = busy ? r : countdownLast() * 1000;
      t.textContent = clock(ms); t.classList.toggle('l', ms < 3600000);
      bar.firstChild.style.width = (busy && st.total ? (1 - r / st.total) * 100 : 0) + '%';
      sub.textContent = st.running ? `Bitiş ${fmtClock(new Date(st.deadline))}` : busy ? 'Duraklatıldı' : 'Hazır';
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
    const Z = [['Londra', 'Europe/London'], ['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai'], ['Sidney', 'Australia/Sydney'], ['Los Angeles', 'America/Los_Angeles']].slice(0, sizeOf(api) === 's' ? 3 : 6);
    const box = dh('cf-zones'); el.append(box);
    const rows = Z.map(([n]) => { const r = dh('cf-row', `<span>${n}</span><b class="mono"></b>`); box.append(r); return r.querySelector('b'); });
    const set = () => { const n = new Date(); Z.forEach(([, z], i) => { try { rows[i].textContent = n.toLocaleTimeString('tr-TR', { timeZone: z, hour: '2-digit', minute: '2-digit' }); } catch { rows[i].textContent = '—'; } }); };
    set(); return { update: set };
  } },
  '01.07': { place: true, src: 'Seçili yöntemle hesaplanır (varsayılan Diyanet).', mount(el, api) { // next prayer
    const N = [['fajr', 'İmsak'], ['sunrise', 'Güneş'], ['dhuhr', 'Öğle'], ['asr', 'İkindi'], ['maghrib', 'Akşam'], ['isha', 'Yatsı']];
    const lab = dh('cf-sub up'), t = dh('cf-count mono'), left = dh('cf-sub'), big = sizeOf(api) !== 's';
    const main = big ? dh('cf-col') : el, list = big ? dh('cf-pt cf-pray') : null;
    main.append(lab, t, left);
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
    const set = () => { const n = new Date(); w.textContent = n.toLocaleDateString('tr-TR', { weekday: 'long' }); d.textContent = n.getDate(); m.textContent = n.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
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
    const svg = svgEl(`<svg viewBox="0 0 100 100" class="cf-compass wait"><circle cx="50" cy="50" r="47" class="dial"/><g class="rose">${ticks}<text x="50" y="27">K</text><path class="n" d="M50 30 54.5 52Q50 49.5 45.5 52z"/></g><circle cx="50" cy="50" r="2.4" class="pin"/></svg>`);
    const rose = svg.querySelector('.rose'), msg = dh('cf-compass-msg', 'Başlatmak için dokun'), deg = dh('cf-compass-deg mono');
    const word = sizeOf(api) !== 's' ? dh('cf-compass-word') : null, W8 = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];
    el.append(svg, msg, deg); if (word) el.append(word);
    // Android reports an absolute heading without asking; iOS only after the permission is given in the tool
    let hd = null, shown = null;
    const onAbs = e => { const v = headingFrom(e); if (v != null) hd = v; };   // tilt-compensated, see lib/heading.js
    const onIos = e => { if (e.webkitCompassHeading != null || e.absolute) onAbs(e); };
    addEventListener('deviceorientationabsolute', onAbs); addEventListener('deviceorientation', onIos);
    const stop = animLoop(api, 20, () => {
      if (hd == null) return false;
      if (shown == null) { shown = hd; svg.classList.remove('wait'); msg.remove(); }
      let d = hd - shown; if (d > 180) d -= 360; if (d < -180) d += 360; shown = (shown + d * .2 + 360) % 360;
      rose.setAttribute('transform', `rotate(${-shown} 50 50)`); deg.textContent = `${Math.round(shown) % 360}°`;
      if (word) word.textContent = W8[Math.round(shown / 45) % 8];
    });
    return { cleanup() { stop(); removeEventListener('deviceorientationabsolute', onAbs); removeEventListener('deviceorientation', onIos); } };
  } },

  // ——— Şans ———
  '06.01': { full: true, mount(el, api) { // die face (big: a pair)
    const die = () => { const n = 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 6), P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
      const d = dh('cf-die'); for (let i = 0; i < 9; i++) d.append(dh(P.includes(i) ? 'pip on' : 'pip')); return d; };
    if (sizeOf(api) === 's') el.append(die()); else { const pair = dh('cf-dice'); pair.append(die(), die()); el.append(pair); }
    return {};
  } },
  '06.05': { full: true, mount(el, api) { // random colour of the moment (big: in RGB and HSL too)
    const sw = dh('cf-swatch'), big = sizeOf(api) !== 's', j = sizeOf(api) === 't' ? ',' : ', '; el.append(sw);
    const set = () => { const h = Math.floor(Math.random() * 360), s = 62 + Math.random() * 25, l = 52 + Math.random() * 12, hex = hslHex(h, s, l); sw.style.background = `hsl(${h} ${s}% ${l}%)`;
      sw.textContent = big ? `${hex}\nrgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(j)})\nhsl(${h}${j}${Math.round(s)}%${j}${Math.round(l)}%)` : hex; };
    set(); let n = 0; return { update() { if (++n % 8 === 0) set(); } };
  } },

  // ——— Cihaz ———
  '07.01': { mount(el, api) { // battery (big: time to full or to empty, when the browser says)
    const v = dh('cf-big mono', '—'), bar = dh('cf-bar', '<i></i>'), st = dh('cf-sub', 'Pil'), info = bigSplit(el, api, v, bar, st);
    const hm = s => Number.isFinite(s) && s > 0 ? durTR(s * 1000) : '—';
    let bat = null; const set = () => { if (!bat) return; v.innerHTML = `${Math.round(bat.level * 100)}<small>%</small>`; bar.firstChild.style.width = bat.level * 100 + '%'; bar.classList.toggle('low', bat.level < .2 && !bat.charging); st.textContent = bat.charging ? 'Şarj oluyor' : 'Pil';
      setRows(info, [['Durum', bat.charging ? (bat.level >= 1 ? 'Dolu' : 'Şarjda') : 'Pilde', bat.charging], [bat.charging ? 'Dolmasına' : 'Bitmesine', hm(bat.charging ? bat.chargingTime : bat.dischargingTime)], ['Seviye', `%${Math.round(bat.level * 100)}`]]); };
    if (navigator.getBattery) navigator.getBattery().then(b => { bat = b; set(); ['levelchange', 'chargingchange'].forEach(e => b.addEventListener(e, set)); }).catch(() => { st.textContent = 'Desteklenmiyor'; });
    else st.textContent = 'Tarayıcı bildirmiyor';
    return { cleanup() { if (bat) ['levelchange', 'chargingchange'].forEach(e => bat.removeEventListener(e, set)); } };
  } },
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
  '07.03': { mount(el, api) { // screen (big: window, pixels, orientation, colour)
    const v = dh('cf-mid mono'), s = dh('cf-sub'), info = bigSplit(el, api, v, s);
    const set = () => { const d = devicePixelRatio || 1; v.textContent = `${screen.width}×${screen.height}`; s.textContent = `@${+d.toFixed(2)}x · ${innerWidth}×${innerHeight}`;
      const o = screen.orientation && screen.orientation.type || '';
      setRows(info, [['Piksel', `${Math.round(screen.width * d)}×${Math.round(screen.height * d)}`], ['Pencere', `${innerWidth}×${innerHeight}`], ['Yön', o.startsWith('land') ? 'Yatay' : o.startsWith('port') ? 'Dikey' : '—'], ['Renk', `${screen.colorDepth || 24} bit`]]); };
    set(); return { update: set };
  } },
  '07.04': { mount(el, api) { // network state (big: type, speed, delay, data saver)
    const v = dh('cf-mid'), s = dh('cf-sub'), info = bigSplit(el, api, v, s);
    const set = () => { const c = navigator.connection; v.textContent = navigator.onLine ? 'Çevrimiçi' : 'Çevrimdışı'; v.classList.toggle('bad', !navigator.onLine); s.textContent = c ? [c.effectiveType && c.effectiveType.toUpperCase(), c.downlink ? `~${c.downlink} Mb/sn` : ''].filter(Boolean).join(' · ') : 'Ağ durumu';
      setRows(info, c ? [['Tür', c.type ? ({ wifi: 'Wi-Fi', cellular: 'Hücresel', ethernet: 'Kablolu', none: 'Yok' }[c.type] || c.type) : (c.effectiveType || '—').toUpperCase()], ['Hız', c.downlink ? `~${c.downlink} Mb/sn` : '—'], ['Gecikme', c.rtt != null ? `~${c.rtt} ms` : '—'], ['Tasarruf', c.saveData ? 'Açık' : 'Kapalı']] : [['Ayrıntı', 'Tarayıcı bildirmiyor']]); };
    set(); return { update: set };
  } },

  // ——— Metin ———
  '08.01': { mount(el, api) { // note preview
    const p = dh('cf-note'); el.append(p);
    const set = () => { const S = api.store('08.01'), notes = S.get('notes', []), cur = S.get('cur', null), n = notes.find(x => x.id === cur) || notes[0]; const t = n && n.text.trim(); p.textContent = t || 'Boş not — yazmak için dokun'; p.classList.toggle('empty', !t); };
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
    const cv = canvasIn(el); let a = new Uint8Array(NX * NY), b = new Uint8Array(NX * NY), gen = 0;
    const seed = () => { for (let i = 0; i < a.length; i++) a[i] = Math.random() < .3 ? 1 : 0; gen = 0; };
    seed();
    const draw = () => { const { g, w, h } = cv; if (!w) return; g.clearRect(0, 0, w, h); const s = Math.min(w / NX, h / NY), ox = (w - s * NX) / 2, oy = (h - s * NY) / 2; g.fillStyle = api.accent(); g.globalAlpha = .9; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (a[y * NX + x]) g.fillRect(ox + x * s + .5, oy + y * s + .5, s - 1, s - 1); g.globalAlpha = 1; };
    const step = () => { let alive = 0; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) c += a[((y + dy + NY) % NY) * NX + (x + dx + NX) % NX]; const v = a[y * NX + x]; b[y * NX + x] = (c === 3 || (v && c === 2)) ? 1 : 0; alive += b[y * NX + x]; } [a, b] = [b, a]; if (++gen > 400 || alive < 12 * NX * NY / 676) seed(); };
    draw(); const stop = animLoop(api, 8, () => { step(); draw(); });
    return { cleanup() { stop(); cv.stop(); } };
  } },
  '10.01': { full: true, mount(el, api) { // double pendulum, live (RK4)
    const cv = canvasIn(el); let s = [Math.PI * .75, Math.PI * .9, 0, 0]; const trail = [];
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
    const set = () => { const S = api.store('13.01'), n = S.get('n', 0), goal = S.get('goal', 0); v.textContent = n.toLocaleString('tr-TR'); s.textContent = goal ? (big ? `hedef ${goal.toLocaleString('tr-TR')} · %${Math.min(100, Math.round(n / goal * 100))}` : `hedef ${goal.toLocaleString('tr-TR')}`) : 'sayım';
      if (bar) { bar.hidden = !goal; bar.firstChild.style.width = (goal ? Math.min(100, n / goal * 100) : 0) + '%'; } };
    set();
    return { update: set, action() {
      const S = api.store('13.01'), n = S.get('n', 0) + 1, goal = S.get('goal', 0); S.set('n', n); set();
      fb.tick(n % 10 === 0); if (goal && n === goal) fb.success();
      v.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    } };
  } },
  '13.04': { mount(el, api) { // checklist progress (big: the items too)
    const ring = svgEl('<svg viewBox="0 0 40 40" class="cf-ring"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="fg" pathLength="100"/></svg>'), v = dh('cf-mid mono'), size = sizeOf(api);
    const main = size !== 's' ? dh('cf-col') : el, items = size !== 's' ? dh('cf-items') : null;
    main.append(ring, v);
    if (items) { el.classList.add('split'); el.append(main, items); }
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const set = () => { const L = api.store('13.04').get('list', []), d = L.filter(x => x.d).length; v.textContent = L.length ? `${d}/${L.length}` : 'Boş'; ring.querySelector('.fg').style.strokeDasharray = `${L.length ? d / L.length * 100 : 0} 100`;
      if (items) items.innerHTML = L.slice(0, size === 't' ? 9 : 5).map(x => `<div class="${x.d ? 'done' : ''}">${x.d ? '✓' : '○'} ${esc(x.t)}</div>`).join(''); };
    set(); return { update: set };
  } },
};

const countdownLast = () => store.tool('01.02').get('last', 300);
function moonFace(el, api) {
  const box = dh('cf-moonbox'), s = dh('cf-sub'), big = sizeOf(api) !== 's', list = big ? dh('cf-pt cf-moonlist') : null; el.append(box, s); if (list) el.append(list);
  const cv = canvasIn(box, () => draw());
  const day = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  function draw() { const { g, w, h } = cv; if (!w) return; const now = new Date(), m = moonIllumination(now), r = Math.min(w, h) * .42; g.clearRect(0, 0, w, h); drawMoon(g, w / 2, h / 2, r, m.fraction, m.waxing, api.loc().lat < 0); s.textContent = `%${Math.round(m.fraction * 100)} · ${phaseName(m.elongation)}`;
    if (list) setRows(list, moonPhases(now, 4).map(p => [PHASE_NAMES[p.type], day(p.date)])); }
  let n = 0; return { update() { if (++n % 600 === 0) draw(); }, cleanup: cv.stop };
}

function hslHex(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); }
