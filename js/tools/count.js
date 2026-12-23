// Counting: Sayaç (13.01, formerly Tık sayacı + Sonsuz sayaç) and Zikirmatik (13.13).
import { ask } from '../ui.js';
import { h, card, row, btn, roller, segmented, toggle, css, fmt, toast } from '../ui.js';
import { tallyNow, tallyRebase } from '../lib/tally.js';

css('count', `.sy-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;position:relative;overflow:hidden}
.sy-sub{color:var(--muted);font-size:15px;text-align:center;min-height:20px}
.sy-num{font:800 clamp(56px,22vw,120px)/1 var(--mono,ui-monospace,monospace);letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--ink);text-align:center;max-width:100%;overflow:hidden;white-space:nowrap}
.sy-words{color:var(--muted);font-size:14px;text-align:center;max-width:92%;line-height:1.35;min-height:19px}
.sy-bar{width:min(78%,320px);height:8px;border-radius:5px;background:var(--fill2);overflow:hidden}.sy-bar i{display:block;height:100%;width:0;background:var(--accent);border-radius:5px;transition:width .3s}
.sy-bar[hidden]{display:none}
.sy-card.done .sy-num{color:var(--accent-text,var(--accent))}
.sy-set{display:flex;flex-direction:column;gap:8px}
.sy-set .seg{margin:0}
.sy-line{display:flex;align-items:center;gap:10px;min-height:40px}.sy-line>span{flex:1;font-size:15px}
.sy-line input{width:110px;text-align:right;background:var(--fill2);border:0;border-radius:10px;color:var(--ink);font:600 16px var(--font);padding:8px 10px}
.sy-set>.seg button{padding:0 2px;min-width:0;font-size:clamp(12px,3.6vw,14px)}.sy-line .seg{flex:1;min-width:0}.sy-line .seg button{flex:1 1 0;padding:0 3px;min-width:0;min-height:36px;font-size:13px}
.sy-line .seg.rate-options{flex:0 0 182px}.sy-line .seg.rate-options button{min-width:44px}.sy-line .switch{flex:1;min-width:0;gap:6px;font-size:14px}
.tv-scroll.fit .tool-body>.sy-card.grow{min-height:170px}
@media(max-width:365px){.sy-line{gap:6px}.sy-line .seg button{padding:0 1px;font-size:12px}.sy-line .seg{flex:1.12}}
.sy-set .switch{min-height:36px}

.zk-top{display:flex;justify-content:center}
.zk-pick{all:unset;display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:8px 16px;border-radius:99px;background:var(--fill2);font-weight:700;font-size:16px;cursor:pointer;box-shadow:inset 0 0 0 1px var(--line)}
.zk-pick span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zk-pick svg{flex:none;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:.7}
.zk-card{position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;overflow:hidden;padding:8px}
.zk-svg{width:100%;height:100%;max-height:100%;display:block;overflow:visible}
.zk-ring{transition:transform .42s cubic-bezier(.2,.9,.3,1.15);transform-origin:0 0}
.zk-b{transition:fill .25s}
.zk-mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center}
.zk-ar{font:500 clamp(18px,5.4vw,26px)/1.5 "Noto Naskh Arabic","Geeza Pro","Arabic Typesetting",serif;color:var(--muted);direction:rtl;max-width:56%}
.zk-n{font:800 clamp(54px,18vw,92px)/1 var(--mono,ui-monospace,monospace);font-variant-numeric:tabular-nums;color:var(--ink);letter-spacing:-.03em}
.zk-of{color:var(--muted);font-size:15px;font-weight:600;margin-top:2px}
.zk-card.done .zk-n{color:var(--accent-text,var(--accent))}
.zk-card.done .zk-of{color:var(--accent-text,var(--accent))}
.zk-pulse{position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;pointer-events:none;background:color-mix(in srgb,var(--accent) 30%,transparent);opacity:0}
.zk-pulse.go{animation:zk-pulse .5s ease-out}
@keyframes zk-pulse{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(34)}}
.zk-stats{display:flex;justify-content:center;gap:18px;color:var(--muted);font-size:14px}.zk-stats b{color:var(--ink);font-variant-numeric:tabular-nums}
.zk-pan{position:fixed;left:0;right:0;bottom:0;z-index:95;height:min(64vh,600px);display:flex;flex-direction:column;background:var(--card);border-radius:24px 24px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.28);padding:8px 16px calc(var(--safe-b,0px) + 14px);transform:translateY(105%);transition:transform .34s cubic-bezier(.2,.9,.25,1);max-width:760px;margin:0 auto}
.zk-pan.on{transform:none}
.zk-scrim{position:fixed;inset:0;z-index:94;background:rgba(0,0,0,.3);opacity:0;transition:opacity .3s}.zk-scrim.on{opacity:1}
.zk-pan[hidden],.zk-scrim[hidden]{display:none}
.zk-grab{flex:none;width:40px;height:5px;border-radius:3px;background:var(--fill2);margin:0 auto 8px}
.zk-hd{flex:none;display:flex;align-items:center;gap:10px;margin-bottom:6px}.zk-hd h3{flex:1;margin:0;font-size:19px;font-weight:800}
.zk-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -4px;padding:0 4px}
.zk-row{display:flex;align-items:center;gap:8px;min-height:56px;border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.zk-row.cur{background:color-mix(in srgb,var(--accent) 9%,transparent);margin:0 -8px;padding:0 8px;border-radius:12px}
.zk-row .zk-nm{flex:1;min-width:0;display:flex;flex-direction:column;cursor:pointer}
.zk-row .zk-nm b{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zk-row .zk-nm small{color:var(--muted);font-size:12.5px}
.zk-row input{width:64px;text-align:center;background:var(--fill2);border:0;border-radius:10px;color:var(--ink);font:600 16px var(--font);padding:8px 4px}
.zk-row button.x{all:unset;flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:var(--muted);cursor:pointer}
.zk-row button.x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.zk-add{display:flex;gap:8px;padding:10px 0 4px}.zk-add input{flex:1;min-width:0;background:var(--fill2);border:0;border-radius:12px;color:var(--ink);font:400 16px var(--font);padding:10px 12px}
.zk-add input.t{flex:none;width:70px;text-align:center}
.zk-ft{flex:none;display:flex;flex-direction:column;gap:6px;padding-top:8px}`);

// Turkish number words (for the big-number view)
const ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'], SC = ['', 'bin', 'milyon', 'milyar', 'trilyon', 'katrilyon', 'kentilyon'];
const tri = x => { const h_ = Math.floor(x / 100), t = Math.floor(x / 10) % 10, o = x % 10; return [(h_ > 1 ? ONES[h_] : '') + (h_ ? 'yüz' : ''), TENS[t], ONES[o]].filter(Boolean).join(' '); };
export function sayTR(n) {
  let v = BigInt(Math.trunc(n)); if (v === 0n) return 'sıfır'; const neg = v < 0n; if (neg) v = -v; const parts = []; let i = 0;
  while (v > 0n) { const g = Number(v % 1000n); if (g) { if (i >= SC.length) return 'çok büyük bir sayı'; parts.unshift((i === 1 && g === 1 ? '' : tri(g) + ' ') + SC[i]); } v /= 1000n; i++; }
  return (neg ? 'eksi ' : '') + parts.join(' ').replace(/\s+/g, ' ').trim();
}
const X = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';

// A bottom panel (one tap opens it, Escape / Bitti / the scrim close it), sitting above the keyboard.
function panel(ctx, title, cls) {
  const scrim = h(`div.${cls}-scrim.zk-scrim`), body = h('div.zk-list'), done = btn('Bitti', () => close(), 'primary'), foot = h('div.zk-ft');
  const pan = h(`div.zk-pan.${cls}-pan`, { role: 'dialog', 'aria-label': title }, h('div.zk-grab'), h('div.zk-hd', h('h3', title), done), body, foot);
  scrim.hidden = pan.hidden = true; scrim.onclick = () => close();
  let t = 0, onClose = null;
  const vv = window.visualViewport;
  const fitKb = () => { if (!vv || pan.hidden) return; const kb = Math.max(0, innerHeight - (vv.offsetTop + vv.height)); pan.style.bottom = kb > 60 ? kb + 'px' : ''; pan.style.height = kb > 60 ? Math.max(220, Math.min(vv.height * .7, 600)) + 'px' : ''; };
  if (vv) { ctx.listen(vv, 'resize', fitKb); ctx.listen(vv, 'scroll', fitKb); }
  function open() { clearTimeout(t); document.body.append(scrim, pan); scrim.hidden = pan.hidden = false; fitKb(); requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('on'); pan.classList.add('on'); })); ctx.fb.tick(); }
  function close() { if (!pan.classList.contains('on')) return; if (pan.contains(document.activeElement)) document.activeElement.blur(); scrim.classList.remove('on'); pan.classList.remove('on'); t = setTimeout(() => { scrim.hidden = pan.hidden = true; }, 340); onClose && onClose(); }
  ctx.listen(window, 'keydown', e => { if (e.key === 'Escape' && pan.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  ctx.cleanup(() => { clearTimeout(t); scrim.remove(); pan.remove(); });
  return { open, close, body, foot, set onClose(f) { onClose = f; }, get isOpen() { return pan.classList.contains('on'); } };
}

export default {
  '13.01': { mount(ctx) { // Sayaç: artır, azalt, adım, hedef, otomatik sayma, büyük sayı (yazıyla)
    ctx.fit = true;
    const S = ctx.store;
    let goal = S.get('goal', 0), step = S.get('step', 1), rate = S.get('rate', 2), wordsOn = S.get('words', false), timer = 0;
    let { n, on: auto } = tallyNow(S);
    const num = h('div.sy-num', fmt(n, 0)), numR = roller(num), sub = h('div.sy-sub'), words = h('div.sy-words'), bar = h('div.sy-bar', h('i'));
    const big = h('section.card.grow.sy-card', { role: 'button', 'aria-label': 'Sayaca dokun: artır', tabIndex: 0 }, sub, num, bar, words);
    const options = btn('', () => {
      const panel = ctx.sheet({title:'Sayaç ayarları',detent:'half'});
      panel.body.append(h('div.sy-set', h('b','Adım'), stepSeg.el, h('div.sy-line', h('span','Hedef'),goalIn),
        h('div.sy-line',autoT.el, rateSeg.el),wordsT.el,btn('Bitti',()=>panel.close(),'primary')));
    },'ghost');
    function show(d = 0) {
      const s = fmt(n, 0); numR.set(s, d < 0 ? -1 : 1);
      num.style.fontSize = s.length > 12 ? 'clamp(30px,9vw,52px)' : s.length > 8 ? 'clamp(40px,13vw,76px)' : '';
      S.set('n', n);
      options.textContent = 'Ayarlar · ×' + fmt(step,0) + (auto ? ' · Otomatik' : '');
      big.setAttribute('aria-label', 'Sayacı ' + fmt(step,0) + ' artır');
      const done = goal > 0 && n >= goal;
      sub.textContent = goal ? (done ? `Hedefe ulaşıldı · ${fmt(goal, 0)}` : `Hedef ${fmt(goal, 0)} · kalan ${fmt(goal - n, 0)}`) : auto ? `Otomatik · saniyede ${rate}` : `Dokun: +${fmt(step, 0)}`;
      bar.hidden = !goal; bar.firstChild.style.width = (goal ? Math.min(100, Math.max(0, n / goal * 100)) : 0) + '%';
      big.classList.toggle('done', done);
      words.textContent = wordsOn ? sayTR(n) : ''; words.hidden = !wordsOn;
      if (d) num.animate([{ transform: `scale(${d > 0 ? 1.06 : .95})` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    }
    function add(d) {
      if (auto) n = tallyNow(S).n;
      const was = n; n = Math.max(0, n + d * step); if (n === was) return;
      if (auto) tallyRebase(S, n);
      if (goal && was < goal && n >= goal) { ctx.fb.success(); if (auto) setAuto(false); } else ctx.fb.tick(Math.floor(n / 10) !== Math.floor(was / 10));
      show(d);
    }
    big.addEventListener('click', () => add(1));
    big.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(1); } });
    ctx.listen(document, 'keydown', e => { if (e.target.closest && e.target.closest('input')) return; if (e.key === 'ArrowUp' || e.key === '+') { e.preventDefault(); add(1); } if (e.key === 'ArrowDown' || e.key === '-') { e.preventDefault(); add(-1); } });
    // otomatik: counts on the clock (lib/tally.js), so it goes on on the home screen too; it stops at the goal
    const autoT = toggle('Otomatik say', auto, v => setAuto(v));
    function tick() {
      const was = n, t = tallyNow(S); if (t.n === was && !t.hit) return;
      n = t.n; if (t.hit) { ctx.fb.success(); setAuto(false); return; }
      ctx.fb.tick(Math.floor(n / 10) !== Math.floor(was / 10)); show(1);
    }
    function setAuto(v) {
      clearInterval(timer);
      if (v) { if (!auto) S.set('auto', { at: Date.now(), base: n, rate, step }); timer = setInterval(tick, 1000 / rate); }
      else if (auto) { n = tallyNow(S).n; S.set('auto', null); }
      auto = v; autoT.el.querySelector('input').checked = v; show();
    }
    // a new rate or step while it runs: go on from the current value
    function retime() { if (!auto) return; tick(); if (!auto) return; n = tallyNow(S).n; S.set('auto', { at: Date.now(), base: n, rate, step }); clearInterval(timer); timer = setInterval(tick, 1000 / rate); show(); }
    if (auto) setAuto(true);
    ctx.cleanup(() => clearInterval(timer));
    const rateSeg = segmented([[1, '1/sn'], [2, '2'], [5, '5'], [10, '10']], rate, v => { rate = +v; S.set('rate', rate); retime(); }); rateSeg.el.classList.add('rate-options');
    const stepSeg = segmented([[1, '×1'], [10, '×10'], [100, '×100'], [1000, '×1000'], [1000000, '×1 mn']], step, v => { step = +v; S.set('step', step); retime(); show(); });
    const goalIn = h('input', { type: 'text', inputmode: 'numeric', value: goal || '', placeholder: 'yok', 'aria-label': 'Hedef' });
    goalIn.addEventListener('change', () => { goal = Math.max(0, Math.round(Number(goalIn.value.replace(/\D/g, ''))) || 0); goalIn.value = goal || ''; S.set('goal', goal); show(); });
    const wordsT = toggle('Büyük sayıyı yazıyla göster', wordsOn, v => { wordsOn = v; S.set('words', v); show(); });
    const reset = btn('Sıfırla', async () => { if (!n) return; if (await ask('Sayaç sıfırlansın mı?')) { setAuto(false); n = 0; show(-1); } }, 'ghost');
    show();
    ctx.el.append(big, row(btn('−', () => add(-1), 'big'), btn('+', () => add(1), 'primary big')),
      row(options,reset));
  } },

  '13.13': { mount(ctx) { // Zikirmatik: zikirler, her birinin hedefi, tesbih görünümü
    ctx.fit = true;
    const S = ctx.store, today = () => new Date().toISOString().slice(0, 10);
    const DEF = [
      { id: 1, name: 'Sübhanallah', ar: 'سُبْحَانَ اللّٰهِ', target: 33, n: 0 },
      { id: 2, name: 'Elhamdülillah', ar: 'الْحَمْدُ لِلّٰهِ', target: 33, n: 0 },
      { id: 3, name: 'Allahu ekber', ar: 'اللّٰهُ أَكْبَرُ', target: 33, n: 0 },
      { id: 4, name: 'Lâ ilâhe illallah', ar: 'لَا إِلٰهَ إِلَّا اللّٰهُ', target: 100, n: 0 },
      { id: 5, name: 'Estağfirullah', ar: 'أَسْتَغْفِرُ اللّٰهَ', target: 100, n: 0 },
      { id: 6, name: 'Salavat', ar: 'اللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ', target: 100, n: 0 },
    ];
    let L = S.get('list', null) || DEF.map(x => ({ ...x })), cur = S.get('cur', L[0].id), seq = S.get('seq', true);
    let day = S.get('day', { d: today(), n: 0 }), total = S.get('total', 0);
    const Z = () => L.find(x => x.id === cur) || L[0];
    const save = () => { S.set('list', L); S.set('cur', cur); S.set('day', day); S.set('total', total); };
    // the tesbih: up to 33 beads round a ring, an elongated imame on top; the ring turns one bead a count
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), ring = document.createElementNS(NS, 'g');
    svg.setAttribute('viewBox', '-120 -120 240 240'); svg.classList.add('zk-svg'); ring.classList.add('zk-ring');
    svg.innerHTML = `<defs><radialGradient id="zkOn" cx="35%" cy="30%" r="75%"><stop offset="0" style="stop-color:color-mix(in srgb,var(--accent) 45%,#fff)"/><stop offset=".4" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--accent) 58%,#000)"/></radialGradient>
      <radialGradient id="zkOff" cx="35%" cy="30%" r="75%"><stop offset="0" style="stop-color:color-mix(in srgb,var(--ink) 30%,var(--card))"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--ink) 9%,var(--card))"/></radialGradient></defs>
      <circle r="98" fill="none" style="stroke:color-mix(in srgb,var(--ink) 14%,transparent)" stroke-width="1.2"/>`;
    svg.append(ring);
    const imame = document.createElementNS(NS, 'g'); imame.innerHTML = '<path d="M0 -112 C7 -112 8 -104 6 -98 L0 -88 L-6 -98 C-8 -104 -7 -112 0 -112Z" fill="url(#zkOn)"/><circle cy="-117" r="3.4" fill="url(#zkOn)"/>';
    svg.append(imame);
    let beads = [], B = 0, rot = 0, shownN = -1;
    function build() {
      const z = Z(); B = Math.max(1, Math.min(33, z.target || 33)); ring.replaceChildren(); beads = [];
      const r = Math.max(4.2, Math.min(9.5, 98 * Math.PI / B * .72));
      for (let i = 0; i < B; i++) { const a = (i + .5) / B * Math.PI * 2 - Math.PI / 2, c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', (Math.cos(a) * 98).toFixed(2)); c.setAttribute('cy', (Math.sin(a) * 98).toFixed(2)); c.setAttribute('r', r.toFixed(2)); c.classList.add('zk-b'); ring.append(c); beads.push(c); }
      rot = 0; ring.style.transition = 'none'; ring.style.transform = ''; void ring.getBoundingClientRect(); ring.style.transition = ''; shownN = -1;
    }
    const nameBtn = h('button.zk-pick', { type: 'button', onclick: () => { renderList(); pan.open(); } }, h('span'), h('i', { html: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>' }));
    const ar = h('div.zk-ar'), nEl = h('div.zk-n'), of = h('div.zk-of'), pulse = h('i.zk-pulse');
    const big = h('section.card.grow.zk-card', { role: 'button', tabIndex: 0, 'aria-label': 'Zikir say' }, svg, h('div.zk-mid', ar, nEl, of), pulse);
    const dayEl = h('b'), totEl = h('b'), stats = h('div.zk-stats', h('span', 'Bugün ', dayEl), h('span', 'Toplam ', totEl));
    function show(bump) {
      const z = Z(), n = z.n, done = z.target > 0 && n >= z.target;
      nameBtn.firstChild.textContent = z.name; ar.textContent = z.ar || ''; ar.hidden = !z.ar;
      nEl.textContent = fmt(n, 0); of.textContent = z.target ? (done ? `${fmt(z.target, 0)} · tamamlandı` : `/ ${fmt(z.target, 0)}`) : 'hedefsiz';
      big.classList.toggle('done', done);
      // lit beads: the count within the current round of the tesbih; all of them once the target is reached
      const lit = done ? B : n % B;
      beads.forEach((c, i) => c.setAttribute('fill', i < lit ? 'url(#zkOn)' : 'url(#zkOff)'));
      if (bump && shownN >= 0) { rot += 360 / B * Math.sign(n - shownN); ring.style.transform = `rotate(${-rot}deg)`; }
      shownN = n;
      if (day.d !== today()) day = { d: today(), n: 0 };
      dayEl.textContent = fmt(day.n, 0); totEl.textContent = fmt(total, 0);
    }
    function count(d = 1) {
      const z = Z(); if (d < 0 && z.n <= 0) return;
      if (day.d !== today()) day = { d: today(), n: 0 };
      z.n += d; day.n = Math.max(0, day.n + d); total = Math.max(0, total + d); save();
      const hit = d > 0 && z.target && z.n === z.target;
      if (d > 0) { pulse.classList.remove('go'); void pulse.offsetWidth; pulse.classList.add('go'); }
      if (hit) { ctx.fb.success(); ctx.fb.haptic([30, 60, 30]); }
      else { ctx.fb.tick(d > 0 && z.n % 33 === 0); }
      show(true);
      // tesbihat: when one is complete, the next one starts (from where it was)
      if (hit && seq) { const i = L.indexOf(z); if (i >= 0 && i < L.length - 1) ctx.later(() => { if (Z() === z) { cur = L[i + 1].id; save(); build(); show(); toast(`Sıradaki: ${L[i + 1].name}`); } }, 900); }
    }
    big.addEventListener('click', () => count(1));
    big.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); count(1); } });
    ctx.listen(document, 'keydown', e => { if (e.target.closest && e.target.closest('input')) return; if (e.key === 'ArrowUp' || e.key === '+') count(1); if (e.key === 'ArrowDown' || e.key === '-' || e.key === 'Backspace') count(-1); });

    // the list: every zikir with its own target; tap one to choose it
    const pan = panel(ctx, 'Zikirler', 'zk');
    function renderList() {
      pan.body.replaceChildren(...L.map(z => {
        const t = h('input', { type: 'text', inputmode: 'numeric', value: z.target || '', 'aria-label': `${z.name} hedefi` });
        t.addEventListener('change', () => { z.target = Math.max(0, Math.min(100000, Math.round(Number(t.value.replace(/\D/g, ''))) || 0)); t.value = z.target || ''; save(); if (z === Z()) { build(); show(); } });
        return h('div.zk-row' + (z.id === cur ? '.cur' : ''),
          h('div.zk-nm', { onclick: () => { cur = z.id; save(); build(); show(); renderList(); pan.close(); } }, h('b', z.name), h('small', `${fmt(z.n, 0)} sayıldı`)),
          t,
          h('button.x', { type: 'button', 'aria-label': `${z.name} sil`, html: X, onclick: async () => { if (L.length <= 1) return toast('En az bir zikir kalmalı'); if (z.n && !await ask(`“${z.name}” silinsin mi?`)) return; L = L.filter(x => x !== z); if (cur === z.id) cur = L[0].id; save(); build(); show(); renderList(); } }));
      }));
    }
    const nIn = h('input', { type: 'text', placeholder: 'Yeni zikir', maxLength: 40, enterkeyhint: 'done', 'aria-label': 'Yeni zikir adı' }), tIn = h('input.t', { type: 'text', inputmode: 'numeric', placeholder: '33', 'aria-label': 'Hedef' });
    const addZ = () => { const name = nIn.value.trim(); if (!name) return; const target = Math.round(Number(tIn.value.replace(/\D/g, ''))) || 33; const z = { id: Date.now(), name, target, n: 0 }; L.push(z); nIn.value = tIn.value = ''; save(); renderList(); ctx.fb.tick(); };
    nIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addZ(); } }); tIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addZ(); } });
    const addRow = h('div.zk-add', nIn, tIn, btn('Ekle', addZ));
    const seqT = toggle('Hedefe ulaşınca sıradakine geç (tesbihat)', seq, v => { seq = v; S.set('seq', v); });
    pan.foot.append(addRow, seqT.el, btn('Tüm sayaçları sıfırla', async () => { if (!await ask('Bütün zikirlerin sayısı sıfırlansın mı? (Bugün ve toplam kalır)')) return; L.forEach(z => { z.n = 0; }); cur = L[0].id; save(); build(); show(); renderList(); }, 'ghost'));

    build(); show();
    ctx.el.append(h('div.zk-top', nameBtn), big, stats,
      row(btn('Geri al', () => count(-1), 'ghost'), btn('Say', () => count(1), 'primary big')));
  } },
};
