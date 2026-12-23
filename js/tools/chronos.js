// 01 Chronos — time tools. Timers run on deadlines (Date.now based), never on tick counting.
import { icon } from '../icons.js';
import { flapClock } from '../clockface.js';
import { reduced } from '../motion.js';
import { h, card, row, grid, btn, readout, stat, field, select, segmented, toggle, knob, hms, pad, fmt, toast, css, note, label, locationCard, placeButton, canvasBox, copy, num, setText, requestMotion, scrubber, roller } from '../ui.js';
import { prayerTimes, PRAYER_METHODS, fmtTime, inZone } from '../lib/astro.js';
import { SandGlass, Turner } from '../lib/sandglass.js';
import { accentText } from '../cubes.js';
import { recordFocus, hourglass as HG } from '../timers.js';

const DAY = 86400000;
const tr = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });
const dateInput = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const dtInput = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function ymd(a, b) { // calendar difference a<=b
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
}
const ymdText = ({ y, m, d }) => [y && `${y} yıl`, m && `${m} ay`, `${d} gün`].filter(Boolean).join(' ');

// Shared deadline timer engine
function deadlineTimer(ctx, key, onDone) {
  const S = ctx.store; let st = S.get(key, { running: false, deadline: 0, remaining: 0, total: 0 });
  const save = () => S.set(key, st);
  const api = {
    get st() { return st; },
    remaining: () => st.running ? Math.max(0, st.deadline - Date.now()) : st.remaining,
    start(ms) { if (ms != null) { st.total = ms; st.remaining = ms; } if (st.remaining <= 0) return; st.deadline = Date.now() + st.remaining; st.running = true; save(); ctx.fb.askNotify(); },
    pause() { if (!st.running) return; st.remaining = Math.max(0, st.deadline - Date.now()); st.running = false; save(); },
    reset(ms = 0) { st = { running: false, deadline: 0, remaining: ms, total: ms }; save(); },
    check() { if (st.running && Date.now() >= st.deadline) { st.running = false; st.remaining = 0; save(); onDone(); } },
  };
  ctx.every(() => api.check(), 250);
  return api;
}

css('chronos', `
.flipclock{max-width:580px;margin:12px auto;container-type:inline-size}
.sw-panel{display:grid;place-items:center;container-type:size}
.sw-dial{transition:none!important;position:relative;width:min(95cqw,96cqh,420px);aspect-ratio:1;container-type:inline-size}
.sw-dial .sw-time{font-size:13cqw}
.sw-dial.long .sw-time{font-size:9cqw}
.sw-dial .sw-lapnow{font-size:min(12px,5cqw)}
.sw-history{flex:none;height:clamp(130px,25svh,280px);overflow:auto;overscroll-behavior:contain}
.sw-history .sw-sum .stat-v{font-size:clamp(11px,3.4vw,16px)}
.sw-dial[data-style=paper]{--accent:#ae3926;--muted:#664934;color:#38291e}
.sw-dial[data-style=paper] .sw-face{fill:#f9efd6;stroke:#c79d57;stroke-width:3}
.sw-dial[data-style=paper] .sw-time{font-family:Georgia,serif;text-shadow:none}
.sw-dial[data-style=paper] .sw-ticks line{stroke:#826847}
.sw-dial[data-style=paper] .sw-track{stroke:#e4d3af}
.sw-dial[data-style=minimal]{--accent:#55ebcc;--muted:#addcd6;color:#e5fffa}
.sw-dial[data-style=minimal] .sw-face{fill:#102e31}
.sw-dial[data-style=minimal] :is(.sw-nums,.sw-sal,.sw-ticks line:not(.big)){display:none}
.sw-dial[data-style=minimal] .sw-time{font-weight:400;font-size:14cqw}
.sw-dial[data-style=minimal].long .sw-time{font-size:10cqw}
.sw-dial[data-style=sport]{--accent:#ff6638;--muted:#ffd5be;color:#fff}
.sw-dial[data-style=sport] .sw-face{fill:#191e2a;stroke:#ff6638;stroke-width:2}
.sw-dial[data-style=sport] .sw-lap{stroke-width:9}
.sw-dial[data-style=sport] .sw-time{font-style:italic;font-weight:850}
.sw-dial:is([data-style=sport],[data-style=minimal]) .sw-ticks line.big{stroke:var(--accent);stroke-width:3}
.sw-dial:not([data-style=classic]) .sw-hand line{stroke:var(--accent)}
.sw-dial:not([data-style=classic]) .sw-tip{fill:var(--accent);filter:none}
@media(max-height:480px) and (orientation:landscape){
  .tool-body[data-view="01.01"]{display:grid!important;grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(0,1fr);gap:4px}
  .tool-body[data-view="01.01"] .hub-bar,.sw-panel:only-of-type,.sw-panel:has(+[hidden]){grid-column:1/-1}
  .sw-history{height:100%;min-height:0}
}
.sw-dial svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sw-face{fill:color-mix(in srgb,var(--fill2) 60%,transparent)}
.sw-ticks line{stroke:rgba(255,255,255,.16);stroke-width:1.2;stroke-linecap:round}.sw-ticks line.mid{stroke:rgba(255,255,255,.28)}.sw-ticks line.big{stroke:rgba(255,255,255,.6);stroke-width:2}
.sw-nums text{fill:var(--muted);font:600 8px var(--mono);text-anchor:middle}
.sw-track{fill:none;stroke:rgba(255,255,255,.07);stroke-width:5}
.sw-lap{fill:none;stroke:var(--accent);stroke-width:5;stroke-linecap:round;opacity:.85}
.sw-ghost line{stroke:#30D158;stroke-width:2.4;stroke-linecap:round}
.sw-marks circle{fill:var(--muted)}.sw-marks circle.new{fill:var(--accent)}
.sw-hand line{stroke:#FF9F0A;stroke-width:2.2;stroke-linecap:round}.sw-hub{fill:#FF9F0A}.sw-tip{fill:#FF9F0A;filter:drop-shadow(0 0 4px #FF9F0A)}
.sw-dial .sw-tail,.sw-sal .cd-tail{background:conic-gradient(from 0deg,transparent 0deg,transparent 280deg,color-mix(in srgb,var(--accent) 90%,#fff) 360deg)}
.sw-dial .sw-sal{inset:17.3%;opacity:0;transition:opacity .35s}.sw-dial.run .sw-sal{opacity:1}.sw-dial.paused .sw-sal{opacity:.35}
.sw-read{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:4px;pointer-events:none}
.sw-time{font-size:clamp(26px,8.4vw,38px);font-weight:650;letter-spacing:-.03em;font-variant-numeric:tabular-nums;text-shadow:0 2px 12px rgba(0,0,0,.6)}
.sw-time i{font-style:normal;font-size:.55em;color:var(--muted);letter-spacing:0}
.sw-lapnow{font:600 11px var(--mono);letter-spacing:.06em;color:var(--muted)}
.sw-dial.paused .sw-time{animation:blink 1.6s steps(1) infinite}
.sw-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px}.sw-sum .stat{display:grid;gap:2px;min-width:0}.sw-sum .stat-v{font-size:17px;white-space:nowrap}
.sw-history .sw-li{gap:5px;font-size:clamp(12px,3.5vw,16px);padding-inline:4px;font-variant-numeric:tabular-nums}
.sw-li .sw-d{font-size:.9em}.sw-li .sw-tot{font-size:.88em;color:var(--muted)}
.sw-history:has(.sw-tot) .sw-li{flex-wrap:wrap}
.tool-body[data-view="01.01"] + .tool-dock{animation:none}
.sw-panel{overflow:clip}
.sw-history .sw-sum .stat{padding-inline:4px}
.sw-history .sw-sum .stat-v{letter-spacing:-.045em}
html[data-theme="light"] .sw-ticks line{stroke:rgba(0,0,0,.18)} html[data-theme="light"] .sw-ticks line.mid{stroke:rgba(0,0,0,.3)} html[data-theme="light"] .sw-ticks line.big{stroke:rgba(0,0,0,.6)} html[data-theme="light"] .sw-track{stroke:rgba(0,0,0,.07)} html[data-theme="light"] .sw-time{text-shadow:none}
.cd-ring,.cd-sal{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .35s}
.knob.busy .cd-ring,.knob.busy .cd-sal{opacity:1}
.cd-ring svg{width:100%;height:100%;overflow:visible}
.cd-ring circle{fill:none;stroke-width:4}
.cd-track{stroke:rgba(255,255,255,.08)}
.cd-left{stroke:var(--accent);stroke-linecap:round;filter:drop-shadow(0 0 5px color-mix(in srgb,var(--accent) 55%,transparent));transition:stroke .4s}
.cd-sal{inset:9.5%;z-index:1;will-change:transform}
.cd-tail{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,transparent 0deg,transparent 215deg,color-mix(in srgb,var(--accent) 90%,#fff) 360deg);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3.5px),#000 calc(100% - 3px));mask:radial-gradient(farthest-side,transparent calc(100% - 3.5px),#000 calc(100% - 3px))}
.cd-dot{position:absolute;top:-2.5px;left:50%;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:#fff;box-shadow:0 0 10px 2px color-mix(in srgb,var(--accent) 70%,transparent)}
.knob.paused .cd-sal{opacity:.45}.knob.paused .knob-value{animation:blink 1.6s steps(1) infinite}
.knob.end{--accent:#FF9F0A}.knob.end .cd-left{stroke:#FF9F0A}
html[data-theme="light"] .cd-track{stroke:rgba(0,0,0,.08)} html[data-theme="light"] .cd-dot{background:var(--accent)}
.wc-time{font:600 28px var(--mono);font-variant-numeric:tabular-nums}
.lap-best{color:var(--good-text)}.lap-worst{color:var(--bad-text)}
.knob.locked{pointer-events:none}
.phase-dots{display:flex;gap:8px;justify-content:center;margin:4px 0 14px}.phase-dots i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.12)}.phase-dots i.on{background:var(--accent);box-shadow:0 0 10px var(--accent)}
.next-row{border-color:var(--accent)!important;box-shadow:0 0 24px -12px var(--accent)}
.pt-card{display:flex;flex-direction:column;gap:10px}@media (orientation:landscape) and (max-height:560px){.tv-scroll.fit .tool-body>.pt-card:has(~ details[open]){flex:none;min-height:250px}}
.pt-tz{font-size:13px;color:var(--muted);text-align:center;margin-top:-4px}
.pt-next{text-align:center;flex:0 0 auto}.pt-card>.place-btn{flex:0 0 auto}
@media (max-height:700px){.pt-card:has(~ details[open]) .pt-next{display:none}}
@media (orientation:landscape) and (max-height:560px){.pt-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);grid-template-rows:auto auto 1fr;column-gap:16px}.pt-card>.place-btn,.pt-tz,.pt-next{grid-column:1}.pt-next{align-self:center;display:block!important}.pt-rows{grid-column:2;grid-row:1/4}}
.pt-next .readout{margin:0}
.pt-rows{flex:1 1 auto;min-height:0;display:grid;grid-template-rows:repeat(6,minmax(28px,62px));align-content:center;gap:6px}
.pt-row{display:flex;align-items:center;padding:0 16px;border-radius:12px;background:var(--fill2);border:1px solid transparent;font-size:17px;font-weight:600;transition:opacity .3s}
.pt-row .pt-n{flex:1}.pt-row .mono{font-size:20px;font-weight:600}
.pt-row.past{opacity:.5}
`);

export default {
  '01.01': { mount(ctx) { // Kronometre — a 60-second dial: the hand goes round once a minute, the comet once a second
    const S = ctx.store; let st = S.get('st', { running: false, t0: 0, acc: 0, laps: [] });
    const save = () => S.set('st', st);
    const el = () => st.acc + (st.running ? Date.now() - st.t0 : 0);
    const splitsOf = () => st.laps.map((t, i) => t - (st.laps[i - 1] || 0));
    // the dial
    let ticks = '', nums = '';
    for (let i = 0; i < 120; i++) {
      const A = i * 3 * Math.PI / 180, big = i % 10 === 0, mid = i % 2 === 0, r0 = big ? 89 : mid ? 95 : 98;
      ticks += `<line x1="${(Math.sin(A) * r0).toFixed(2)}" y1="${(-Math.cos(A) * r0).toFixed(2)}" x2="${(Math.sin(A) * 103).toFixed(2)}" y2="${(-Math.cos(A) * 103).toFixed(2)}" class="${big ? 'big' : mid ? 'mid' : ''}"/>`;
      if (i % 20 === 0) nums += `<text x="${(Math.sin(A) * 80).toFixed(2)}" y="${(-Math.cos(A) * 80 + 3.2).toFixed(2)}">${i / 2 || 60}</text>`;
    }
    const dial = h('div.sw-dial', { 'aria-hidden': 'true', html: `<svg viewBox="-110 -110 220 220">
      <circle class="sw-face" r="106"/><g class="sw-ticks">${ticks}</g><g class="sw-nums">${nums}</g>
      <circle class="sw-track" r="64"/><circle class="sw-lap" r="64" pathLength="1000" transform="rotate(-90)"/>
      <g class="sw-ghost"><line y1="-57" y2="-71"/></g><g class="sw-marks"></g>
      <g class="sw-hand"><line y1="-86" y2="-106"/><circle class="sw-tip" cy="-106" r="3.2"/></g></svg>` });
    const comet = h('div.cd-sal.sw-sal', h('div.cd-tail'), h('i.cd-dot'));
    const main = h('span'), cs = h('i'), lapNow = h('div.sw-lapnow');
    const read = h('div.sw-read', h('div.sw-time.mono', main, cs), lapNow);
    ctx.fit=true;
    const theme=segmented([['classic','Klasik'],['paper','Fildişi'],['minimal','Sade'],['sport','Spor']],S.get('dialStyle','classic'),v=>{
      dial.dataset.style=v; S.set('dialStyle',v);
    });
    dial.dataset.style=theme.value;
    dial.append(comet, read);
    const hand = dial.querySelector('.sw-hand'), lapArc = dial.querySelector('.sw-lap'), ghost = dial.querySelector('.sw-ghost'), marks = dial.querySelector('.sw-marks');
    const a = btn('Başlat', () => toggle(), 'primary big');
    const b = btn('Tur', () => lapOrReset(), 'big');
    const lapsEl = h('div.list'), sum = h('div.sw-sum');
    const toggle = () => { if (st.running) { st.acc += Date.now() - st.t0; st.running = false; ctx.fb.thock(.6); } else { st.t0 = Date.now(); st.running = true; ctx.fb.select(); } save(); sync(); };
    const lapOrReset = () => { if (st.running) { st.laps.push(el()); ctx.fb.tick(true); } else if (el()) { st = { running: false, t0: 0, acc: 0, laps: [] }; ctx.fb.drop(); } else return; save(); sync(); };
    const sec = ms => (ms / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    function sync() {
      a.textContent = st.running ? 'Durdur' : el() ? 'Devam' : 'Başlat'; b.textContent = st.running ? 'Tur' : 'Sıfırla'; b.disabled = !st.running && !el();
      dial.classList.toggle('run', st.running); dial.classList.toggle('paused', !st.running && el() > 0);
      historyCard.firstElementChild.hidden=!st.laps.length;
      const splits = splitsOf(), many = splits.length > 1;
      const best = many ? Math.min(...splits) : -1, worst = many ? Math.max(...splits) : -1;
      lapsEl.replaceChildren(...splits.map((s, i) => {
        const d = i ? s - splits[i - 1] : null;
        return h('div.li.sw-li', h('span.mono.sw-n', `Tur ${i + 1}`),
          h('span.mono.sw-d' + (d == null ? '' : d < 0 ? '.lap-best' : '.lap-worst'), d == null ? '' : `${d < 0 ? '−' : '+'}${sec(Math.abs(d))}`),
          h('div.grow'), h('span.mono' + (s === best ? '.lap-best' : s === worst ? '.lap-worst' : ''), hms(s, true)), h('small.mono.sw-tot', hms(st.laps[i], true)));
      }).reverse());
      sum.replaceChildren(...(many ? [stat('En hızlı', hms(best, true)).el, stat('En yavaş', hms(worst, true)).el, stat('Ortalama', hms(splits.reduce((x, y) => x + y, 0) / splits.length, true)).el] : []));
      sum.hidden = !many;
      // a dot on the rim where each lap ended; the newest is brighter
      marks.innerHTML = st.laps.slice(-40).map((t, i, L) => { const A = (t % 60000) / 60000 * 2 * Math.PI; return `<circle cx="${(Math.sin(A) * 107).toFixed(2)}" cy="${(-Math.cos(A) * 107).toFixed(2)}" r="${i === L.length - 1 ? 3 : 2}" class="${i === L.length - 1 ? 'new' : ''}"/>`; }).join('');
      ghost.style.display = many || splits.length === 1 ? '' : 'none';
      if (splits.length) ghost.setAttribute('transform', `rotate(${((many ? best : splits[0]) % 60000) / 60000 * 360})`);
    }
    let lastArc = '', lastMain = '', lastT = -1, lastLaps = -1;
    ctx.loop(() => {
      const t = el(), lapT = t - (st.laps[st.laps.length - 1] || 0);
      if (t === lastT && st.laps.length === lastLaps) return false;   // stopped: nothing has moved, nothing to draw
      lastT = t; lastLaps = st.laps.length;
      const m = hms(Math.floor(t / 1000) * 1000); if (m !== lastMain) { main.textContent = m; dial.classList.toggle('long',m.length>5); lastMain = m; }
      cs.textContent = '.' + pad(Math.floor(t / 10) % 100);
      hand.setAttribute('transform', `rotate(${((t % 60000) / 60000 * 360).toFixed(2)})`);
      comet.style.transform = `rotate(${(t % 1000) * .36}deg)`;
      const arc = ((lapT % 60000) / 60000 * 1000).toFixed(1); if (arc !== lastArc) { lapArc.setAttribute('stroke-dasharray', `${arc} 1000`); lastArc = arc; }
      setText(lapNow, st.laps.length ? `TUR ${st.laps.length + 1} · ${hms(lapT, true)}` : t ? 'TUR 1' : 'HAZIR');
    });
    // keyboard: Space start/stop, L or Enter a lap, R reset (when stopped)
    ctx.listen(window, 'keydown', e => {
      const tg = e.target.closest ? e.target : document.body;
      if (tg.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === ' ' || e.key === 'Enter') && tg.closest('button')) return;   // a focused button takes these itself
      if (e.key === ' ') { e.preventDefault(); toggle(); }
      else if ((e.key === 'l' || e.key === 'L' || e.key === 'Enter') && st.running) { e.preventDefault(); lapOrReset(); }
      else if ((e.key === 'r' || e.key === 'R') && !st.running) { e.preventDefault(); lapOrReset(); }
    });
    // share: the total, the summary and the last laps
    ctx.share = () => {
      const splits = splitsOf(), t = el(); if (!t) return { rows: [] };
      const rows = [];
      if (splits.length > 1) rows.push(['En hızlı tur', hms(Math.min(...splits), true)], ['Ortalama tur', hms(splits.reduce((x, y) => x + y, 0) / splits.length, true)]);
      splits.slice(-4).forEach((s, i, L) => rows.push([`Tur ${splits.length - L.length + i + 1}`, hms(s, true)]));
      return { value: hms(t, true), sub: splits.length ? `${splits.length} tur` : '', rows };
    };
    ctx.dock(row(b,a));
    const historyCard=card(label('TURLAR'),sum,lapsEl);
    historyCard.classList.add('sw-history');
    ctx.el.append(h('div.hub-bar',theme.el),h('section.card.grow.sw-panel',dial),historyCard,card(
      note('İbre dakikada, parlak nokta saniyede bir tur atar. İçteki yay bu turun süresi, üstündeki çizgi en hızlı tur: çizgiyi geçmeden tur atarsan rekor. Yeşil/kırmızı: önceki tura göre hızlı/yavaş. Klavyede Boşluk başlat/durdur, L tur, R sıfırla. Kronometre arka planda da doğru sayar.')));
    sync();
  } },

  '01.02': { mount(ctx) { // Geri sayım
    const k = knob({ min: 0, max: 4 * 3600, step: 5, perRev: 300, value: ctx.store.get('last', 300), label: 'SÜRE', size: 250, format: v => hms(v * 1000), onEnd: v => { ctx.store.set('last', v); markPreset(v); } });
    const T = deadlineTimer(ctx, 'timer', () => { if (!ctx.store.get('silent',false)) { ctx.fb.alarm(); ctx.fb.notify(ctx.store.get('cardName','Toolest'), 'Geri sayım tamamlandı'); } toast('Süre doldu'); k.lock(false); k.set(T.st.total / 1000); sync(); });
    const go = btn('Başlat', () => { if (T.st.running) T.pause(); else if (T.st.remaining > 0 && T.st.remaining < T.st.total) T.start(); else T.start(k.value * 1000); ctx.fb.select(); sync(); }, 'primary big');
    const rs = btn('Sıfırla', () => { T.reset(); k.lock(false); k.refresh(); sync(); }, 'big');
    const presets = row(...[1, 3, 5, 10, 15, 30, 60].map(m => btn(`${m} dk`, () => { if (!T.st.running) { T.reset(); k.lock(false); k.set(m * 60); ctx.store.set('last', m * 60); sync(); } }, 'ghost'))); presets.classList.add('chips-row');
    function markPreset(seconds) {
      for (const [i,b] of [...presets.children].entries()) {
        b.setAttribute('aria-pressed',String([1,3,5,10,15,30,60][i]*60===seconds));
        b.disabled = !!T.st.running;
      }
    }
    // while it counts: a ring of what is left round the dial, and a comet that goes round once a second
    // (it crosses the top as the seconds change); the centre shows the centiseconds
    const ring = h('div.cd-ring', { 'aria-hidden': 'true', html: '<svg viewBox="-110 -110 220 220"><circle class="cd-track" r="107"/><circle class="cd-left" r="107" pathLength="1000" transform="rotate(-90)"/></svg>' });
    const comet = h('div.cd-sal', { 'aria-hidden': 'true' }, h('div.cd-tail'), h('i.cd-dot'));
    k.el.append(ring, comet);
    const leftArc = ring.querySelector('.cd-left');
    const busyNow = () => T.st.running || (T.st.remaining > 0 && T.st.remaining < T.st.total);
    function sync() {
      const busy = busyNow(); markPreset(k.value);
      go.textContent = T.st.running ? 'Duraklat' : busy ? 'Devam' : 'Başlat'; k.lock(busy);
      k.el.classList.toggle('busy', busy); k.el.classList.toggle('paused', busy && !T.st.running);
      if (!busy) { k.el.classList.remove('end'); k.setDisplay(null); }
    }
    let lastLeft = '';
    ctx.loop(() => {
      if (!busyNow()) return false;
      const r = T.remaining(), whole = Math.floor(r / 1000);
      k.show(r / 1000);
      // floor + centiseconds: 00:04.37 reads as "4.37 s left"; the last moment shows 00:00.00
      k.setDisplay(hms(whole * 1000), '.' + pad(Math.floor(r / 10) % 100));
      const left = (Math.max(0, Math.min(1, r / (T.st.total || 1))) * 1000).toFixed(1);
      if (left !== lastLeft) { leftArc.setAttribute('stroke-dasharray', `${left} 1000`); lastLeft = left; }
      comet.style.transform = `rotate(${((1000 - r % 1000) % 1000) * .36}deg)`;
      k.el.classList.toggle('end', r < 10000);
    });
    ctx.el.append(card(k.el, row(rs, go)), card(label('HAZIR SÜRELER'), presets, note('Kadranı çevir: her tık 5 sn, tam tur 5 dk. Ortadaki sayıya çift dokunarak saniye girebilirsin. Bildirim izni verirsen uygulama arka plandayken haber verir.')));
    sync();
  } },

  '01.03': { mount(ctx) { // Pomodoro
    const S = ctx.store; const cfg = S.get('cfg', { focus: 25, short: 5, long: 15, every: 4, auto: true });
    let ph = S.get('ph', { phase: 'focus', done: 0 });
    const names = { focus: 'ODAK', short: 'KISA MOLA', long: 'UZUN MOLA' };
    const dots = h('div.phase-dots');
    const k = knob({ min: 1, max: 90, step: 1, value: cfg.focus, label: names[ph.phase], size: 250, sweep: 300, format: v => `${pad(v)}:00`, onEnd: v => { cfg.focus = v; S.set('cfg', cfg); } });
    const T = deadlineTimer(ctx, 'timer', () => {
      ctx.fb.alarm(2);
      if (ph.phase === 'focus') { recordFocus(cfg.focus); ph.done++; ph.phase = ph.done % cfg.every === 0 ? 'long' : 'short'; } else ph.phase = 'focus';
      S.set('ph', ph); ctx.fb.notify('Odak zamanlayıcı', ph.phase === 'focus' ? 'Mola bitti — odak zamanı' : 'Harika iş! Mola zamanı');
      T.reset(cfg[ph.phase] * 60000); if (cfg.auto) T.start(); sync();
    });
    const go = btn('Başlat', () => { if (T.st.running) T.pause(); else if (T.st.remaining > 0) T.start(); else T.start(cfg[ph.phase] * 60000); sync(); }, 'primary big');
    const skip = btn('Atla', () => { T.reset(); T.check(); ph.phase = ph.phase === 'focus' ? 'short' : 'focus'; S.set('ph', ph); T.reset(); sync(); }, 'big');
    const reset = btn('Sıfırla', () => { T.reset(); ph = { phase: 'focus', done: 0 }; S.set('ph', ph); sync(); }, 'ghost');
    const fs = field('Kısa mola', { value: cfg.short, inputmode: 'numeric' }, 'dk'), fl = field('Uzun mola', { value: cfg.long, inputmode: 'numeric' }, 'dk'), fe = field('Uzun mola her', { value: cfg.every, inputmode: 'numeric' }, 'tur');
    [[fs, 'short'], [fl, 'long'], [fe, 'every']].forEach(([f, key]) => f.input.addEventListener('change', () => { const v = Math.max(1, Math.round(num(f.value)) || 1); cfg[key] = v; f.value = v; S.set('cfg', cfg); sync(); }));
    const auto = toggle('Sonraki aşamayı otomatik başlat', cfg.auto, v => { cfg.auto = v; S.set('cfg', cfg); });
    function sync() {
      const busy = T.st.running || T.st.remaining > 0;
      go.textContent = T.st.running ? 'Duraklat' : busy ? 'Devam' : 'Başlat'; k.lock(busy || ph.phase !== 'focus'); k.setLabel(names[ph.phase]);
      if (!busy) { if (ph.phase === 'focus') k.set(cfg.focus); k.show(cfg[ph.phase]); k.setDisplay(`${pad(cfg[ph.phase])}:00`); }
      ctx.el.style.setProperty('--accent', ph.phase === 'focus' ? '' : '#86efac');
      dots.replaceChildren(...Array.from({ length: cfg.every }, (_, i) => h('i' + (i < ph.done % cfg.every || (ph.phase === 'long' && ph.done && i < cfg.every) ? '.on' : ''))));
    }
    ctx.loop(() => { if (!(T.st.running || T.st.remaining > 0)) return false; const r = T.remaining(); k.show(Math.min(90, r / 60000)); k.setDisplay(hms(Math.ceil(r / 1000) * 1000)); });
    ctx.el.append(card(k.el, dots, row(skip, go), h('div.spacer'), row(reset)), h('details.card.fold', h('summary', h('span', 'Ayarlar'), h('small', `Tamamlanan odak: ${ph.done}`)), grid(3, fs.el, fl.el, fe.el), auto.el, btn('Odak geçmişi',()=>{
      const sheet = ctx.sheet({title:'Odak geçmişi',detent:'half'});
      const log = S.get('sessions',[]);
      sheet.body.append(note(log.length ? 'Son '+log.length+' oturum · '+log.reduce((a,v)=>a+v.minutes,0)+' dakika' : 'Henüz tamamlanan oturum yok.'),
        ...log.map(v=>h('div.li',new Date(v.at).toLocaleString('tr-TR')+' · '+v.minutes+' dk')));
    }), note('Kadran yalnızca odak süresini ayarlar.')));
    sync();
  } },

  '01.04': { mount(ctx) { // Dünya saati
    const S = ctx.store; let zones = S.get('zones', ['Europe/Istanbul', 'Europe/London', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney']);
    const all = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : zones);
    const listEl = h('div.list');
    const city = z => z.split('/').pop().replace(/_/g, ' ');
    const offsetMin = (z, d) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).map(x => [x.type, x.value])); return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - d.getTime()) / 60000); };
    function render() {
      const now = new Date(), localOff = -now.getTimezoneOffset();
      listEl.replaceChildren(...zones.map(z => {
        const off = offsetMin(z, now), diff = (off - localOff) / 60, hr = new Date(now.getTime() + off * 60000).getUTCHours();
        const localDay = new Date(now.getTime() + localOff * 60000).getUTCDate(), zDay = new Date(now.getTime() + off * 60000).getUTCDate();
        const dl = zDay === localDay ? 'Bugün' : (off > localOff ? 'Yarın' : 'Dün');
        return h('div.li', h('span', { style: { fontSize: '22px' } }, hr >= 6 && hr < 18 ? '☀︎' : '☾'),
          h('div.grow', h('div', city(z)), h('small', `${dl} · ${diff === 0 ? 'yerel saat' : (diff > 0 ? '+' : '') + fmt(diff, 2) + ' sa'}`)),
          h('span.wc-time', now.toLocaleTimeString('tr-TR', { timeZone: z, hour: '2-digit', minute: '2-digit' })),
          h('button.ghost-btn', { 'aria-label': city(z)+' saatini kaldır', onclick: () => {
            const index = zones.indexOf(z);
            zones = zones.filter(x => x !== z); S.set('zones', zones); render();
            toast(city(z)+' kaldırıldı',4500,{label:'Geri al',run:()=>{
              if (!zones.includes(z)) { zones.splice(index,0,z); S.set('zones',zones); render(); }
            }});
          } }, '×'));
      }));
    }
    const sel = select('Saat dilimi ekle', [['', 'Seç…'], ...all.map(z => [z, z.replace(/_/g, ' ')])], '', v => { if (v && !zones.includes(v)) { zones.push(v); S.set('zones', zones); render(); ctx.fb.success(); } sel.value = ''; });
    ctx.every(render, 1000); render();
    ctx.el.append(card(listEl), card(sel.el, note('Saat dilimleri cihazın IANA veritabanından gelir; yaz saati geçişleri otomatik hesaplanır.')));
  } },

  '01.05': { mount(ctx) { // Analog saat
    const mode = segmented([['sweep', 'Akıcı'], ['tick', 'Tık tık']], ctx.store.get('mode', 'sweep'), v => ctx.store.set('mode', v));
    const cv = canvasBox(ctx, 1), dig = h('div.center.mono', { style: { fontSize: '20px', marginTop: '12px', color: 'var(--muted)' } });
    ctx.fit = true;
    const themes = {
      classic: ['#1e2638','#0a0e18','#e8eefc',ctx.color],
      paper: ['#fffdf5','#ede2c9','#382b24','#b43821'],
      minimal: ['#24383b','#0a191c','#cefff1','#5cf6ba'],
      sport: ['#273146','#101521','#f3f6ff','#ff8258']
    };
    const style = segmented([['classic','Klasik'],['paper','Fildişi'],['minimal','Sade'],['sport','Spor']],
      ctx.store.get('dialStyle','classic'),v=>ctx.store.set('dialStyle',v));
    // Cache the dial separately from its moving hands.
    const tf = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), df = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    let start;
    let dial = null, dialKey = '', lastS = -1, lastKey = '';
    const paintDial = (w, hh, dpr, day) => {
      const key = `${w}x${hh}@${dpr}:${day}:${style.value}`; if (key === dialKey) return; dialKey = key;
      dial = dial || document.createElement('canvas'); dial.width = Math.max(1, w * dpr); dial.height = Math.max(1, hh * dpr);
      const g = dial.getContext('2d'), R = Math.min(w, hh) / 2 - 10, cx = w / 2, cy = hh / 2;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, hh);
      const face = g.createRadialGradient(cx - R * .3, cy - R * .4, R * .1, cx, cy, R);
      const [inner,outer,ink,accent] = themes[style.value];
      const simple = style.value==='minimal', sport = style.value==='sport', paper = style.value==='paper';
      face.addColorStop(0,inner); face.addColorStop(1,outer);
      g.fillStyle=face; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill();
      g.strokeStyle=paper?'#b19561':sport?accent:'rgba(255,255,255,.12)';
      g.lineWidth=paper?4:2; g.stroke();
      const angle = Math.PI/30;
      for (let i=0;i<60;i+=simple?5:1) {
        const a=i*angle, big=i%5===0;
        g.strokeStyle=big && sport ? accent : ink;
        g.globalAlpha=big?1:.38;
        g.lineWidth=big?(sport?5:3):1;
        const start=big?(simple && i%15 ? .91:.84):.91;
        g.beginPath(); g.moveTo(cx+Math.sin(a)*R*start,cy-Math.cos(a)*R*start);
        g.lineTo(cx+Math.sin(a)*R*.95,cy-Math.cos(a)*R*.95); g.stroke();
      }
      g.globalAlpha=1; g.fillStyle=ink; g.textAlign='center'; g.textBaseline='middle';
      g.font=paper?`bold ${R*.135}px Georgia,serif`:`700 ${R*(sport ? .18 : .13)}px system-ui`;
      if (!simple) for(let i=1;i<=12;i++){
        if (sport && i%3) continue;
        const a=i*5*angle;
        const numeral=paper?['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][i-1]:i;
        g.fillText(numeral,cx+Math.sin(a)*R*.7,cy-Math.cos(a)*R*.7);
      }
      if (!simple) {
        g.font=`700 ${R*.055}px system-ui`; g.fillStyle=accent; g.fillText('TOOLEST',cx,cy-R*.32);
        g.fillStyle=paper?'#dfd0b1':'rgba(0,0,0,.35)'; g.fillRect(cx+R*.36,cy-R*.07,R*.2,R*.14);
        g.fillStyle=ink; g.font=`600 ${R*.09}px monospace`; g.fillText(day,cx+R*.46,cy);
      }
    };
    ctx.loop(() => {
      const w = cv.w, hh = cv.h; if (w < 24 || hh < 24) return;
      const g = cv.g, R = Math.min(w, hh) / 2 - 10, cx = w / 2, cy = hh / 2, now = new Date();
      // ticking hands move once a second: the frames in between would draw the same picture
      start ??= performance.now();
      const progress = !ctx.animateEntry || reduced() ? 1 : Math.min(1,Math.max(0,(performance.now()-start-100)/850));
      const turn = (1-progress)**3;
      const key = turn || mode.value === 'sweep' ? '' : `${now.getSeconds()} ${w} ${hh} ${ctx.color} ${style.value}`; if (key && key === lastKey) return; lastKey = key;
      paintDial(w, hh, cv.dpr, now.getDate());
      g.clearRect(0, 0, w, hh); g.drawImage(dial, 0, 0, w, hh);
      const ms = now.getMilliseconds(), s = now.getSeconds() + (mode.value === 'sweep' ? ms / 1000 : 0), m = now.getMinutes() + s / 60, hr = now.getHours() % 12 + m / 60;
      // Soft shadow drawn as an offset translucent stroke: shadowBlur re-rasterises every frame.
      const hand = (a, len, wid, col, tail = .12) => { g.save(); g.translate(cx, cy); g.lineCap = 'round';
        g.save(); g.translate(0, 3); g.rotate(a); g.strokeStyle = 'rgba(0,0,0,.32)'; g.lineWidth = wid + 3; g.beginPath(); g.moveTo(0, R * tail); g.lineTo(0, -R * len); g.stroke(); g.restore();
        g.rotate(a); g.strokeStyle = col; g.lineWidth = wid; g.beginPath(); g.moveTo(0, R * tail); g.lineTo(0, -R * len); g.stroke(); g.restore(); };
      const [,,ink,accent] = themes[style.value];
      const width = style.value==='minimal' ? .62 : style.value==='sport' ? 1.25 : 1;
      hand(hr/12*(1-turn)*Math.PI*2,.5,R*.05*width,ink);
      hand(m/60*(1-turn)*Math.PI*2,.76,R*.032*width,ink);
      hand(s/60*(1-turn)*Math.PI*2,.86,2,accent,.2);
      g.fillStyle = accent; g.beginPath(); g.arc(cx, cy, R * .035, 0, 7); g.fill();
      if (now.getSeconds() !== lastS) { lastS = now.getSeconds(); dig.textContent = tf.format(now) + ' · ' + df.format(now); }
    });
    const main = card(cv.wrap,dig,h('div.spacer'),mode.el);
    main.classList.add('grow','fcg');
    cv.wrap.classList.add('cv-flex');
    dig.style.fontSize='clamp(14px,4vw,20px)';
    ctx.el.append(h('div.hub-bar',style.el),main);
  } },

  '01.06': { mount(ctx) { // Flip clock
    const S = ctx.store;
    const c24 = toggle('24 saat',S.get('h24',true),v => { S.set('h24',v); clock.update(); });
    const sec = toggle('Saniye',S.get('sec',true),v => { S.set('sec',v); clock.update(); });
    const wrap = h('div.flipclock'), date = h('p.center.note.keep');
    const clock = flapClock(wrap,() => ({h24:c24.checked,seconds:sec.checked}));
    const format = new Intl.DateTimeFormat('tr-TR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const tick = () => { clock.update(); setText(date,format.format(new Date())); };
    ctx.el.append(card(wrap,date),card(row(c24.el,sec.el)));
    tick(); if (ctx.animateEntry) clock.enter();
    ctx.every(tick,250);
    ctx.cleanup(clock.cleanup);
  } },

  '01.07': { mount(ctx) { // Namaz vakitleri — one screen: place, countdown, the six times; date and method fold away
    ctx.fit = true;
    const S = ctx.store; let method = S.get('method', 'diyanet');
    const DEV_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
    const place = placeButton(ctx, () => calc());
    const tzLine = h('div.pt-tz');
    const dateF = field('Tarih', { type: 'date', value: dateInput(new Date()) });
    const sel = select('Hesap yöntemi', Object.entries(PRAYER_METHODS).map(([k, v]) => [k, v.name]), method, v => { method = v; S.set('method', v); calc(); });
    const nextEl = readout('—', '', 'mid'), nextName = h('div.label.center');
    const names = [['fajr', 'İmsak'], ['sunrise', 'Güneş'], ['dhuhr', 'Öğle'], ['asr', 'İkindi'], ['maghrib', 'Akşam'], ['isha', 'Yatsı']];
    const rows = names.map(([, n]) => { const t = h('span.mono'); return { el: h('div.pt-row', h('span.pt-n', n), t), t }; });
    const sumSmall = h('small');
    let times = null, tomorrow = null, tz = '', today = dateInput(new Date());
    // the chosen place's own clock (a city picked on the globe may be in another time zone)
    const zoned = () => tz && tz !== DEV_TZ;
    const fmtZ = d => !d ? '—' : zoned() ? d.toLocaleTimeString('tr-TR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }) : fmtTime(d);
    const compute = ymd => {
      const loc = place.get(), [y, m, d] = ymd.split('-').map(Number);
      if (!zoned()) return prayerTimes(new Date(y, m - 1, d), loc.lat, loc.lon, method);
      return inZone(tz, () => prayerTimes(new Date(Date.UTC(y, m - 1, d, 12)), loc.lat, loc.lon, method));
    };
    const nextDay = ymd => { const [y, m, d] = ymd.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + 1)); return t.toISOString().slice(0, 10); };
    function calc() {
      const loc = place.get(); tz = loc.tz || '';
      if (!dateF.value) return;
      times = compute(dateF.value); tomorrow = compute(nextDay(dateF.value));
      let off = '';
      if (zoned()) { try { off = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName').value; } catch {} }
      tzLine.textContent = zoned() ? `Saatler ${loc.name || 'seçilen yerin'} yerel saatiyle${off ? ' (' + off + ')' : ''}` : '';
      tzLine.hidden = !zoned();
      sumSmall.textContent = `${dateF.value === today ? 'Bugün' : new Date(dateF.value + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} · ${PRAYER_METHODS[method].name.split(' (')[0]}`;
      tickNext();
    }
    function tickNext() {
      const t = dateInput(new Date());
      if (t !== today) { if (dateF.value === today) dateF.value = t; today = t; calc(); return; }
      if (!times) return;
      const now = Date.now(); let nx = names.find(([k]) => times[k] && times[k] > now), at = nx && times[nx[0]], tmr = false;
      if (!nx && tomorrow && tomorrow.fajr && tomorrow.fajr > now) { nx = names[0]; at = tomorrow.fajr; tmr = true; }
      rows.forEach((r, i) => {
        const k = names[i][0], v = fmtZ(times[k]);
        setText(r.t, v);
        r.el.classList.toggle('next-row', !!nx && !tmr && nx[0] === k);
        r.el.classList.toggle('past', !!times[k] && times[k] <= now);
      });
      if (nx && at - now < 2 * DAY) { setText(nextName, `${nx[1].toUpperCase()} VAKTİNE${tmr ? ' (YARIN)' : ''}`); nextEl.set(hms(at - now)); }
      else { setText(nextName, dateF.value < today ? 'GEÇMİŞ GÜNÜN VAKİTLERİ' : 'SEÇİLEN GÜNÜN VAKİTLERİ'); nextEl.set('—'); }
    }
    dateF.input.addEventListener('change', calc);
    ctx.every(tickNext, 1000);
    ctx.el.append(
      h('section.card.grow.pt-card', place.el, tzLine, h('div.pt-next', nextName, nextEl.el), h('div.pt-rows', rows.map(r => r.el))),
      h('details.card.fold', h('summary', h('span', 'Tarih ve yöntem'), sumSmall), grid(2, dateF.el, sel.el)),
      card(note('Vakitler internetten çekilmez, cihazda hesaplanır; her tarih için çalışır. Diyanet yönteminde hesap Diyanet’in kendi takvimini hazırladığı yolla yapılır: günde bir kez güneşin konumu (0h UT), imsak 18°, yatsı 17°, ikindi gölge boyu 1, Diyanet’in temkin süreleri (güneş −7, öğle +5, ikindi +4, akşam +7 dk) ve en yakın dakikaya yuvarlama. Diyanet’in 2026 takvimiyle İstanbul, Ankara, İzmir ve Silivri’de yaklaşık %99 aynı dakikayı verir, kalanlar 1 dakika farklıdır; Diyanet ilçe merkezini kullandığı için senin konumunla aranda bir dakikalık fark olabilir. Yaz aylarında kuzeyde güneş yeterince alçalmıyorsa imsak ve yatsı gösterilmez. Diğer yöntemler vakitleri saniyesine kadar hassas güneş konumuyla (Meeus/NOAA) hesaplar. Konumu değiştirmek için üstteki yer düğmesine dokun: küreden ya da aramadan şehir seçebilir, GPS ile konumunu kullanabilirsin. Seçilen yer başka bir saat dilimindeyse vakitler oranın yerel saatiyle gösterilir. İbadet için resmî takvimi esas al.')));
    calc();
  } },

  '01.08': { mount(ctx) { // Tarih farkı
    const a = field('Başlangıç', { type: 'date', value: dateInput(new Date()) }), b = field('Bitiş', { type: 'date', value: dateInput(new Date(Date.now() + 30 * DAY)) });
    const inc = toggle('Bitiş gününü dahil et', false, calc);
    const main = readout('—', 'gün', 'mid'), s1 = stat('Takvim farkı'), s2 = stat('Hafta'), s3 = stat('İş günü (Pzt–Cum)'), s4 = stat('Saat');
    function calc() {
      let A = parseDate(a.value), B = parseDate(b.value); if (isNaN(A) || isNaN(B)) return;
      const sign = B < A ? -1 : 1; if (sign < 0) [A, B] = [B, A];
      const days = Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / DAY) + (inc.checked ? 1 : 0);
      let work = 0; for (let i = 0; i < days; i++) { const d = new Date(A.getFullYear(), A.getMonth(), A.getDate() + i).getDay(); if (d && d < 6) work++; }
      main.set(fmt(sign * days, 0)); s1.set(ymdText(ymd(A, B))); s2.set(`${Math.floor(days / 7)} hf ${days % 7} g`); s3.set(fmt(work, 0)); s4.set(fmt(days * 24, 0));
    }
    [a, b].forEach(f => f.input.addEventListener('input', calc)); calc();
    ctx.el.append(card(grid(2, a.el, b.el), inc.el), card(main.el, h('div.spacer'), grid(2, s1.el, s2.el, s3.el, s4.el)));
  } },

  '01.09': { mount(ctx) { // Yaş hesaplama
    const S = ctx.store, bd = field('Doğum tarihi', { type: 'date', value: S.get('bd', '1995-06-15') });
    const age = readout('—', '', 'mid'), s1 = stat('Yaşanan gün'), s2 = stat('Doğduğun gün'), s3 = stat('Sonraki doğum günü'), s4 = stat('Yaklaşık saat');
    function calc() {
      const B = parseDate(bd.value), now = new Date(); if (isNaN(B) || B > now) { age.set('—'); return; }
      S.set('bd', bd.value); const r = ymd(B, now);
      age.set(`${r.y} yıl`, `${r.m} ay ${r.d} gün`);
      const days = Math.floor((now - B) / DAY); s1.set(fmt(days, 0)); s4.set(fmt(days * 24, 0));
      s2.set(B.toLocaleDateString('tr-TR', { weekday: 'long' }));
      let nb = new Date(now.getFullYear(), B.getMonth(), B.getDate()); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (nb < today) nb = new Date(now.getFullYear() + 1, B.getMonth(), B.getDate());
      const dn = Math.round((nb - today) / DAY); s3.set(dn === 0 ? 'Bugün! 🎉' : `${dn} gün sonra`);
      if (dn === 0) ctx.fb.success();
    }
    bd.input.addEventListener('input', calc); calc();
    ctx.el.append(card(bd.el), card(age.el, h('div.spacer'), grid(2, s1.el, s2.el, s3.el, s4.el)));
  } },

  '01.10': { mount(ctx) { // Etkinliğe geri sayım
    const S = ctx.store; let evs = S.get('events', [{ name: 'Yılbaşı', at: new Date(new Date().getFullYear() + 1, 0, 1).getTime() }]);
    const listEl = h('div.list'), nm = field('Etkinlik', { placeholder: 'Örn. Doğum günü', inputmode: 'text' }), dt = field('Tarih ve saat', { type: 'datetime-local', value: dtInput(new Date(Date.now() + 7 * DAY)) });
    if (ctx.incoming) {
      nm.value = ctx.incoming.name;
      dt.value = dtInput(new Date(ctx.incoming.at));
      toast('Tarihi kontrol edip Ekle’ye dokun');
    }
    const save = () => S.set('events', evs);
    function render() {
      const now = Date.now(); evs.sort((a, b) => a.at - b.at);
      listEl.replaceChildren(...evs.map((e, i) => {
        const d = e.at - now, past = d < 0, ad = Math.abs(d), days = Math.floor(ad / DAY);
        return h('div.li' + (i === evs.findIndex(x => x.at > now) ? '.next-row' : ''), h('div.grow', h('div', e.name), h('small', new Date(e.at).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }))),
          h('span.mono', { style: { fontSize: '17px', color: past ? 'var(--dim)' : 'var(--ink)' } }, past ? 'geçti' : `${days}g ${hms(ad % DAY)}`),
          h('button.ghost-btn', { 'aria-label': e.name+' etkinliğini sil', onclick: () => {
            const index = evs.indexOf(e);
            evs = evs.filter(x => x !== e); save(); render();
            toast('Etkinlik silindi',4500,{label:'Geri al',run:()=>{evs.splice(index,0,e); save(); render();}});
          } }, '×'));
      }));
      if (!evs.length) listEl.append(note('Henüz etkinlik yok.'));
    }
    const add = btn('Ekle', () => { const at = new Date(dt.value).getTime(); if (!nm.value.trim() || !Number.isFinite(at)) { toast('Ad ve tarih gir'); ctx.fb.error(); return; } evs.push({ name: nm.value.trim(), at }); nm.value = ''; save(); render(); ctx.fb.success(); }, 'primary');
    ctx.every(render, 1000); render();
    ctx.el.append(card(listEl), card(label('YENİ ETKİNLİK'), grid(2, nm.el, dt.el), h('div.spacer'), row(add)));
  } },

  '01.11': { mount(ctx) { // Interval timer
    const S = ctx.store, cfg = S.get('cfg', { prep: 10, work: 40, rest: 20, rounds: 8 });
    const f = { prep: field('Hazırlık', { value: cfg.prep, inputmode: 'numeric' }, 'sn'), work: field('Çalışma', { value: cfg.work, inputmode: 'numeric' }, 'sn'), rest: field('Dinlenme', { value: cfg.rest, inputmode: 'numeric' }, 'sn'), rounds: field('Tur', { value: cfg.rounds, inputmode: 'numeric' }) };
    Object.entries(f).forEach(([k, x]) => x.input.addEventListener('change', () => { cfg[k] = Math.max(k === 'prep' ? 0 : 1, Math.round(num(x.value)) || 0); x.value = cfg[k]; S.set('cfg', cfg); build(); }));
    const phaseEl = h('div.label.center', { style: { fontSize: '14px' } }), disp = readout('00:00', '', 'huge'), dispR = roller(disp.el.firstChild), roundEl = h('p.center.note'), bar = h('div.bar', h('i', { style: { width: '0%' } }));
    let plan = [], st = { running: false, t0: 0, paused: 0 }, lastSec = -1, lastIdx = -1;
    function build() { plan = []; if (cfg.prep) plan.push({ k: 'HAZIRLAN', d: cfg.prep, c: '#fde68a' }); for (let r = 1; r <= cfg.rounds; r++) { plan.push({ k: 'ÇALIŞ', d: cfg.work, r, c: '#ff7a90' }); if (r < cfg.rounds) plan.push({ k: 'DİNLEN', d: cfg.rest, r, c: '#86efac' }); } st = { running: false, t0: 0, paused: 0 }; lastIdx = -1; sync(); }
    const elapsed = () => st.running ? (Date.now() - st.t0) / 1000 : st.paused;
    const total = () => plan.reduce((a, p) => a + p.d, 0);
    const go = btn('Başlat', () => { if (st.running) { st.paused = elapsed(); st.running = false; } else { st.t0 = Date.now() - st.paused * 1000; st.running = true; ctx.fb.unlock(); } sync(); }, 'primary big');
    const rs = btn('Sıfırla', () => build(), 'big');
    function sync() { go.textContent = st.running ? 'Duraklat' : st.paused ? 'Devam' : 'Başlat'; }
    ctx.loop(() => {
      let e = elapsed(), i = 0; if (e >= total()) { if (st.running) { st.running = false; st.paused = total(); ctx.fb.alarm(1); ctx.fb.success(); sync(); } phaseEl.textContent = 'BİTTİ'; dispR.set('00:00'); bar.firstChild.style.width = '100%'; return; }
      while (i < plan.length && e >= plan[i].d) { e -= plan[i].d; i++; }
      const p = plan[i], rem = p.d - e, sec = Math.ceil(rem);
      if (st.running && i !== lastIdx) { lastIdx = i; ctx.fb.beep(p.k === 'ÇALIŞ' ? 1046 : 660, .35, .5); }
      if (st.running && sec !== lastSec && sec <= 3 && sec > 0) ctx.fb.beep(880, .08, .35);
      lastSec = sec;
      setText(phaseEl, p.k); phaseEl.style.color = document.documentElement.dataset.theme === 'light' ? accentText(p.c, true) : p.c; dispR.set(hms(sec * 1000), -1); setText(roundEl, p.r ? `Tur ${p.r} / ${cfg.rounds}` : 'Başlamaya hazırlan');
      bar.firstChild.style.width = `${(elapsed() / total()) * 100}%`; bar.firstChild.style.background = p.c;
    });
    build();
    ctx.el.append(card(phaseEl, disp.el, roundEl, bar, h('div.spacer'), row(rs, go)), card(grid(2, f.prep.el, f.work.el, f.rest.el, f.rounds.el), note('Son 3 saniyede kısa bip, aşama değişiminde uzun bip. Ekranı açık tut: sistem arka planda sesi kısıtlayabilir.')));
  } },

  '01.13': { mount(ctx) { // Kum saati — every grain is simulated (lib/sandglass.js); the timer decides only how many may pass the neck
    const S = ctx.store, sim = new SandGlass(), cv = canvasBox(ctx, 1.12, 'hg-cv', 3);
    cv.wrap.style.touchAction = 'auto';   // the glass only takes taps: a sideways swipe over it still goes back
    const COLORS = { sand: '#ecc985', sand2: '#b58440', glass: 'rgba(225,238,255,.55)', glassFill: 'rgba(170,205,255,.035)', glassEdge: 'rgba(150,185,230,.13)', glow: 'rgba(236,201,133,.09)', wood: '#7a4a24', wood2: '#3a2010', woodHi: '#b98252' };
    const time = h('div.hg-time.mono'), sub = h('div.hg-sub'), roll = roller(time);
    let st = HG.st(), dirty = true;
    // the glass's own angle on screen: a turn (flip) plus lying on its side while paused
    const turn = new Turner(0), tilt = new Turner(st.running ? 0 : 90);
    let turning = false;
    // gravity on the screen: straight down, or the phone's real tilt when the sensor is on
    let gsx = 0, gsy = 1;
    // Spread settling over frames instead of simulating 30 frames before first paint.
    let settling=0;
    const settle=seconds=>{settling=Math.ceil(seconds*60);dirty=true;};
    const reseed = () => { sim.seed(HG.top(st), -1); settle(.5); };
    reseed();
    async function flip() {
      if (turning) return; turning = true; ctx.fb.lift();
      // the clock turns at once: what has fallen is what is left. The sand cannot pass the neck while the glass
      // turns, so it is only ever behind the clock, never ahead (and the open neck catches up with it)
      st = HG.flip(); sync();
      tilt.to(0, .9);
      turn.set(0); await turn.to(180, .9);
      // drawn upside down is the same as upright with the bulbs renamed
      sim.mirror(); sim.setUpper(-1); turn.set(0); turning = false; ctx.fb.thock(.9); sync();
    }
    function toggleRun() {
      if (st.running) { st = HG.pause(); tilt.to(90); ctx.fb.thock(.5); }
      else if (HG.top(st) <= 0) return flip();
      else { st = HG.resume(); tilt.to(0); ctx.fb.select(); }
      sync();
    }
    const go = btn('Başlat', toggleRun, 'primary big'), fl = btn('Çevir', () => flip(), 'big');
    function sync() {
      const empty = HG.top(st) <= 0;
      go.textContent = st.running ? 'Duraklat' : empty ? 'Bitti' : HG.top(st) >= 1 ? 'Başlat' : 'Devam'; go.disabled = empty && !st.running;
      setText(sub, st.running ? 'Kum akıyor' : empty ? 'Kumlar bitti · çevir ve yeniden başlat' : HG.top(st) >= 1 ? 'Hazır · başlatınca dik durur' : 'Duraklatıldı · yan yatırıldı');
      dirty = true;
    }
    // durations: presets + a one-finger scrubber
    const fmtM = m => m >= 60 ? `${Math.floor(m / 60)} sa${m % 60 ? ' ' + (m % 60) + ' dk' : ''}` : `${m} dk`;
    const PRE = [1, 3, 5, 10, 15, 30, 60];
    const chips = h('div.hg-chips', { role: 'radiogroup', 'aria-label': 'Hazır süreler' }, PRE.map(m => h('button', { type: 'button', role: 'radio', 'data-m': m, onclick: () => { setDur(m); ctx.fb.select(); } }, h('b', m >= 60 ? String(m / 60) : String(m)), h('small', m >= 60 ? 'sa' : 'dk'))));
    const markChips = m => chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', +b.dataset.m === m));
    const setDur = m => { if (turning) return; st = HG.setDur(m * 60000); tilt.to(90); sim.seed(1, -1); settle(.3); dur.set(m); markChips(m); sync(); };
    const dur = scrubber({ label: 'Süre · kaydır', min: 1, max: 120, step: 1, ticks: 12, value: Math.round(st.dur / 60000), format: fmtM, onInput: v => markChips(v), onChange: v => setDur(v) });
    markChips(Math.round(st.dur / 60000));
    // the phone's tilt: gravity projected on the screen (beta/gamma, rotated to the screen orientation).
    // Lying flat there is no sideways pull worth the name, so the glass counts as standing upright.
    const onOri = e => {
      if (e.beta == null || !S.get('phys', true)) { gsx = 0; gsy = 1; return; }
      const B = e.beta * Math.PI / 180, Gm = (e.gamma || 0) * Math.PI / 180; let x = Math.sin(Gm) * Math.cos(B), y = Math.sin(B);
      const o = (screen.orientation && screen.orientation.angle || 0) * Math.PI / 180; [x, y] = [x * Math.cos(o) + y * Math.sin(o), -x * Math.sin(o) + y * Math.cos(o)];
      const m = Math.hypot(x, y), k = Math.max(0, Math.min(1, (m - .3) / .4)), tx = m ? x / m * k : 0, ty = m ? y / m * k + (1 - k) : 1, tm = Math.hypot(tx, ty) || 1;
      gsx += (tx / tm - gsx) * .25; gsy += (ty / tm - gsy) * .25;
    };
    ctx.listen(window, 'deviceorientation', onOri);
    // the physical-flip switch is a small icon button on the glass, so the screen needs no scrolling
    const physBtn = h('button.hg-phys.round-btn.glass', { type: 'button', 'aria-label': 'Kum telefonun eğimine göre aksın', 'aria-pressed': String(S.get('phys', true)) }, icon('flipPhone'));
    physBtn.addEventListener('click', async e => { e.stopPropagation(); const v = !S.get('phys', true);
      if (v) { try { await requestMotion(); } catch { toast('Hareket izni verilmedi'); return; } }
      S.set('phys', v); physBtn.setAttribute('aria-pressed', String(v)); ctx.fb.select(); toast(v ? 'Kum telefonun eğimine göre akar; ters çevirince kum saati de döner' : 'Eğim kapalı: kum ekranın altına doğru akar'); });
    // tap the glass to flip it
    cv.c.addEventListener('click', () => flip());
    let lastS = -1;
    ctx.loop((dt) => {
      turn.step(dt); tilt.step(dt);
      const now = Date.now(), top = HG.top(st, now), rem = top * st.dur;
      if (st.running && top <= 0) { if (HG.done()) { ctx.fb.alarm(); ctx.fb.notify('Kum saati', 'Kumlar bitti'); toast('Kumlar bitti'); } st = HG.st(); sync(); }
      // the shown seconds roll: one step a second while it runs, a quick spin through the values on a jump
      const sec = Math.ceil(rem / 1000);
      if (sec !== lastS) { if (lastS < 0 || Math.abs(sec - lastS) <= 1) roll.set(hms(sec * 1000), sec > lastS ? 1 : -1); else roll.count(lastS, sec, v => hms(Math.round(v) * 1000)); lastS = sec; }
      // gravity in the glass's frame
      const ang = (turn.value + tilt.value) * Math.PI / 180, c = Math.cos(ang), s_ = Math.sin(ang);
      const gx = gsx * c + gsy * s_, gy = -gsx * s_ + gsy * c;
      // which bulb is up follows gravity; turning the phone over is a real flip
      if (!turning && Math.abs(tilt.value) < 30) {
        const want = gy > .35 ? -1 : gy < -.35 ? 1 : sim.upper;
        if (want !== sim.upper) { sim.setUpper(want); st = HG.flip(); ctx.fb.thock(.8); sync(); }
      }
      // the neck is open while it runs, and once it ran out (the last grains still fall)
      const open = (st.running || HG.top(st, now) <= 0) && !turning && Math.abs(tilt.value) < 3;
      const target = Math.round(HG.top(st, now) * sim.n);
      // far from what the clock says (the app was in the background, or the timer was changed elsewhere): lay the sand anew
      if (!turning && Math.abs(sim.upperCount - target) > sim.n * .05 && (open || !st.running)) { sim.seed(HG.top(st, now), sim.upper); settle(.3); }
      const busy = open || turning || turn.moving || tilt.moving || sim.awake > 0 || Math.hypot(gsx, gsy - 1) > .05;
      if (!busy && !dirty && !settling) return false;
      dirty = false;
      if (settling && !open && !turning) {
        settling--;
        sim.step(1/60,gx,gy,null);
      } else {
        settling=0;
        sim.step(Math.min(dt, 1 / 30), gx, gy, open ? target : null);
      }
      const g = cv.g; g.clearRect(0, 0, cv.w, cv.h);
      sim.draw(g, cv.w, cv.h, turn.value + tilt.value, COLORS, open && HG.top(st, now) > 0 ? { gy } : null);
    }, { fps: 60 });
    cv.onResize = () => { dirty = true; };
    css('hourglass', `
.hg-card { position: relative; display: grid; grid-template-rows: minmax(150px, 1fr) auto auto auto auto; gap: 10px; }
.hg-card .cv-wrap { aspect-ratio: auto !important; min-height: 150px; height: 100%; }
.hg-cv { cursor: pointer; }
.hg-phys { position: absolute; top: 26px; right: 26px; z-index: 2; width: 40px; height: 40px; opacity: .55; transition: opacity .2s, background .2s; }
.hg-phys[aria-pressed="true"] { opacity: 1; color: var(--accent-text, var(--accent)); }
.hg-read { text-align: center; }
.hg-time { font-size: clamp(40px, 12vw, 60px); font-weight: 600; letter-spacing: -.02em; line-height: 1.05; }
.hg-sub { color: var(--muted); font-size: 14px; min-height: 18px; }
.hg-chips { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
.hg-chips button { min-height: 48px; border: 0; border-radius: 14px; background: var(--fill); color: var(--ink); display: grid; place-content: center; gap: 0; line-height: 1; transition: background .2s, color .2s, transform .15s var(--pop); }
.hg-chips button b { font: 650 18px/1 var(--mono); } .hg-chips button small { font-size: 11px; color: var(--muted); margin-top: 2px; }
.hg-chips button[aria-checked="true"] { background: var(--accent-fill, var(--accent)); color: var(--accent-ink); } .hg-chips button[aria-checked="true"] small { color: inherit; opacity: .8; }
.hg-chips button:active { transform: scale(.94); }
.hg-card .scrub { height: 46px; }
@media (orientation: landscape) and (max-height: 560px) {
  .hg-card { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); grid-template-rows: auto auto 1fr auto; column-gap: 18px; }
  .hg-card .cv-wrap { grid-row: 1 / -1; min-height: 0; }
}`);
    ctx.fit = true;
    ctx.el.append(h('section.card.hg-card.grow', cv.wrap, physBtn, h('div.hg-read', time, sub), chips, dur.el, row(fl, go)));
    sync();
  } },

  '01.12': { mount(ctx) { // Zaman damgası
    const s1 = stat('Unix (saniye)'), s2 = stat('Unix (milisaniye)'), s3 = stat('ISO 8601 (UTC)');
    ctx.every(() => { const n = Date.now(); s1.set(Math.floor(n / 1000)); s2.set(n); s3.set(new Date(n).toISOString()); }, 200);
    const inp = field('Unix zaman damgası', { value: Math.floor(Date.now() / 1000), inputmode: 'numeric' }), out = h('div.list');
    const dt = field('Tarih → damga', { type: 'datetime-local', value: dtInput(new Date()) }), out2 = h('div.list');
    const rowC = (k, v) => h('div.li', h('div.grow', h('small', k), h('div.mono', v)), h('button.ghost-btn', { onclick: () => copy(String(v)) }, 'Kopyala'));
    function conv() {
      const raw = inp.value.trim(); if (!/^-?\d+(\.\d+)?$/.test(raw)) { out.replaceChildren(note('Geçerli bir sayı gir.')); return; }
      const n = parseFloat(raw), ms = Math.abs(n) > 1e11 ? n : n * 1000, d = new Date(ms);
      if (isNaN(d)) { out.replaceChildren(note('Aralık dışı.')); return; }
      const diff = (ms - Date.now()) / 1000, abs = Math.abs(diff);
      const rel = abs < 60 ? tr.format(Math.round(diff), 'second') : abs < 3600 ? tr.format(Math.round(diff / 60), 'minute') : abs < 86400 ? tr.format(Math.round(diff / 3600), 'hour') : abs < 86400 * 365 ? tr.format(Math.round(diff / 86400), 'day') : tr.format(Math.round(diff / 86400 / 365.25), 'year');
      out.replaceChildren(note(Math.abs(n) > 1e11 ? 'Milisaniye olarak algılandı.' : 'Saniye olarak algılandı.'), rowC('Yerel', d.toLocaleString('tr-TR', { dateStyle: 'full', timeStyle: 'medium' })), rowC('UTC', d.toUTCString()), rowC('ISO', d.toISOString()), rowC('Göreli', rel));
    }
    function conv2() { const d = new Date(dt.value); if (isNaN(d)) return; out2.replaceChildren(rowC('Saniye', Math.floor(d / 1000)), rowC('Milisaniye', d.getTime())); }
    inp.input.addEventListener('input', conv); dt.input.addEventListener('input', conv2); conv(); conv2();
    const panes = [card(grid(1,s1.el,s2.el,s3.el)),card(inp.el,h('div.spacer'),out),card(dt.el,h('div.spacer'),out2)];
    const show = k => panes.forEach((pane,i) => { pane.hidden = i !== Number(k); });
    const tabs = segmented([['0','Şu an'],['1','Damga → tarih'],['2','Tarih → damga']], '0', show);
    show('0');
    ctx.el.append(h('div.hub-bar',tabs.el),...panes);
  } },
};
