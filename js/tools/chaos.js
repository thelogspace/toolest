// 06 Chaos — randomness. Results come from crypto.getRandomValues (rejection sampling, no modulo bias)
// and are decided BEFORE any animation starts; animation never changes the outcome.
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, copy, toast, textarea, toggle, knob, canvasBox, num, placeButton, setText } from '../ui.js';
import { hslRgb, rgbHex, rgbHsl } from './optic.js';
import { mint } from './coins.js';
import { reduced } from '../motion.js';

export function rint(n) { // uniform integer in [0, n)
  if (n <= 1) return 0; const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n;
}
const rfloat = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53; };
export function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

// ——— Karar ve kura merkezi (06.03): one option list for the wheel, the draw, the teams and the order ———
// Every tab mounts with the store of 06.03 and keeps the list under 'opts', one option a line.
const MAXOPT = 40, DEF_OPTS = 'Pizza\nSuşi\nKebap\nMakarna\nSalata\nBurger';
const WHEEL_COL = ['#E0393E', '#0E9384', '#EE6A12', '#7A3FE4', '#1C9A4A', '#D42A7C', '#2163E0', '#E5A800'];
const XI = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';
// The list's own bottom panel: one line per option, edited in place; an emptied line goes when you leave it.
// The caller owns the array (get/set) and saves it in changed().
function optionPanel(ctx, { get, set, max = MAXOPT, color = i => WHEEL_COL[i % WHEEL_COL.length], busy = () => false, changed = () => {}, pre = () => {}, onOpen = () => {}, onClose = () => {}, onKb = () => {}, foot = [] }) {
  const list = h('div.wh-list'), count = h('small'), listBtn = btn('Liste', () => open(), 'ghost');
  const upd = keep => { changed(keep); setText(count, `${get().length}`); listBtn.textContent = `Liste · ${get().length}`; };
  const newIn = h('input.input', { type: 'text', placeholder: 'Yeni seçenek yaz', maxLength: 40, enterkeyhint: 'next', 'aria-label': 'Yeni seçenek' });
  const newRow = h('div.wh-row.new', h('i'), newIn);
  function addNew(again) {
    const v = newIn.value.trim(); if (!v) return false;
    if (get().length >= max) { toast(`En çok ${max} seçenek`); return false; }
    get().push(v); newIn.value = ''; render(); upd(); ctx.fb.tick();
    requestAnimationFrame(() => { newRow.scrollIntoView({ block: 'nearest' }); if (again) newIn.focus(); });
    return true;
  }
  newIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!addNew(true)) newIn.blur(); } });
  newIn.addEventListener('blur', () => addNew());
  let clearArm = 0;
  const clearB = btn('Temizle', () => {
    if (busy()) return;
    if (Date.now() - clearArm > 2500) { clearArm = Date.now(); clearB.textContent = 'Emin misin?'; setTimeout(() => { clearB.textContent = 'Temizle'; }, 2500); return; }
    clearArm = 0; clearB.textContent = 'Temizle'; set([]); render(); upd(); newIn.focus();
  }, 'ghost');
  function render() {
    pre(); const L = get();
    const rows = L.map((o, i) => {
      const inp = h('input.input', { type: 'text', value: o, maxLength: 40, enterkeyhint: 'next', 'aria-label': `Seçenek ${i + 1}` });
      inp.addEventListener('input', () => { if (busy()) return; const v = inp.value.trim(); if (v) { get()[i] = v; upd(true); } });
      inp.addEventListener('blur', () => { const A = get(); if (!inp.value.trim() && A[i] != null && !busy()) { A.splice(i, 1); render(); upd(); } else inp.value = A[i] ?? inp.value; });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const nx = list.querySelectorAll('.input')[i + 1]; (nx || newIn).focus(); } });
      return h('div.wh-row', { style: { '--c': color(i) } }, h('i'), inp,
        h('button', { type: 'button', 'aria-label': `${o} sil`, html: XI, onmousedown: e => e.preventDefault(), onclick: () => { if (busy()) return; get().splice(i, 1); render(); upd(); ctx.fb.tick(); } }));
    });
    newRow.hidden = L.length >= max;
    list.replaceChildren(...rows, newRow, h('div.wh-clr', clearB)); clearB.hidden = !L.length;
  }
  const mixB = btn('Karıştır', () => { if (busy()) return; set(shuffle(get())); render(); upd(); ctx.fb.tick(); }, 'ghost');
  const scrim = h('div.wh-scrim', { hidden: true, onclick: () => close() });
  const pan = h('div.wh-pan', { hidden: true, role: 'dialog', 'aria-label': 'Seçenekler' },
    h('div.wh-grab'), h('div.wh-hd', h('h3', 'Seçenekler', count), mixB, btn('Bitti', () => close(), 'primary')),
    list, foot.length ? h('div.wh-ft', ...foot) : null);
  let hideT = 0;
  function open() {
    if (busy()) return;
    clearTimeout(hideT); document.body.append(scrim, pan); pan.hidden = scrim.hidden = false; fitKb();
    requestAnimationFrame(() => requestAnimationFrame(() => { pan.classList.add('on'); scrim.classList.add('on'); onOpen(); }));
    ctx.fb.tick();
  }
  function close() {
    if (!pan.classList.contains('on')) return;
    if (document.activeElement && pan.contains(document.activeElement)) document.activeElement.blur();
    pan.classList.remove('on'); scrim.classList.remove('on'); onClose();
    hideT = setTimeout(() => { pan.hidden = scrim.hidden = true; }, 340);
  }
  // the on-screen keyboard: the panel sits on top of it, not under it
  const vv = window.visualViewport;
  function fitKb() {
    if (!vv || pan.hidden) return;
    const kb = Math.max(0, innerHeight - (vv.offsetTop + vv.height));
    pan.style.bottom = kb > 60 ? kb + 'px' : ''; pan.style.height = kb > 60 ? Math.max(200, Math.min(vv.height * .6, 560)) + 'px' : '';
    onKb();
  }
  if (vv) { ctx.listen(vv, 'resize', fitKb); ctx.listen(vv, 'scroll', fitKb); }
  ctx.listen(window, 'keydown', e => { if (e.key === 'Escape' && pan.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  ctx.cleanup(() => { clearTimeout(hideT); pan.remove(); scrim.remove(); });
  return { open, close, render, pan, btn: listBtn, changed: upd };
}
// For the tabs other than the wheel: the list, its panel, and a call back when it changes.
function sharedList(ctx, onChange) {
  const S = ctx.store; let opts = lines(S.get('opts', DEF_OPTS)).slice(0, MAXOPT);
  const P = optionPanel(ctx, { get: () => opts, set: v => { opts = v; }, changed: keep => { S.set('opts', opts.join('\n')); onChange(keep); } });
  P.render(); P.changed(true);
  return { P, get: () => opts };
}
// a small − n + stepper
function stepper(text, value, min, max, onChange) {
  let v = value; const out = h('b.mono', String(v));
  const set = x => { const n = Math.max(min(), Math.min(max(), x)); v = n; out.textContent = String(n); onChange(n); };
  const el = h('div.kr-step', h('span', text), h('button', { type: 'button', 'aria-label': `${text} azalt`, onclick: () => set(v - 1) }, '−'), out, h('button', { type: 'button', 'aria-label': `${text} artır`, onclick: () => set(v + 1) }, '+'));
  return { el, get value() { return v; }, clamp: () => set(v) };
}
const dotOf = (L, name) => WHEEL_COL[Math.max(0, L.indexOf(name)) % WHEEL_COL.length];

const NAMES = {
  k: 'Zeynep Elif Defne Ecrin Asel Azra Nehir Eylül Ela Meryem Ada Duru Lina Mira Hiranur İkra Zümra Asya Nisa Yağmur Selin Derya Ayşe Fatma Emine Hatice Elif Merve Büşra Esra Gizem Ceren İrem Damla Buse Melis Sude Beren Su'.split(' '),
  e: 'Yusuf Eymen Ömer Mustafa Mehmet Ahmet Ali Miraç Göktuğ Kerem Aras Alparslan Hamza Emir Çınar Efe Kuzey Poyraz Yiğit Berat Can Burak Emre Murat Hakan Oğuz Serkan Tolga Onur Deniz Kaan Arda Barış Cem Furkan Tuna Doruk Atlas Rüzgar'.split(' '),
  s: 'Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Erdem Korkmaz Güneş Aksoy Tekin Uçar Bulut Ateş Sarı Duman Turan Akın Bozkurt Ekinci Güler Karaca Toprak Erdoğan Avcı'.split(' '),
};
const WORDS = 'ada ağaç akşam alev ana anahtar ateş ayna bahar balık bulut çağ çam çiçek dağ dalga deniz dere dost duman dünya ekmek elma fener fırtına gece gemi gök göl gölge gül güneş hava ışık ırmak kale kalem kanat kar kartal kedi kelebek kitap köprü kum kurt kuş liman martı mavi meşe mum nehir orman pamuk pencere rüzgar saat sabah sahil sis su şehir şimşek tarla taş tepe toprak tuz uzay vadi yaprak yağmur yıldız yol yunus zaman zeytin akrep anka atlas bal bilye çakıl çınar defne demir ekin fidan geyik gümüş hasat iz kayık kristal lale maden nar pusula sarmaşık sedef sırma tohum turna yosun zümrüt'.split(' ');

css('chaos', `
.wh-card{display:flex;flex-direction:column;gap:10px;padding-left:8px;padding-right:8px}
.wh-cv{flex:1 1 auto;min-height:220px;aspect-ratio:auto!important;background:none;box-shadow:none;border-radius:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wh-out{display:flex;align-items:center;justify-content:center;gap:10px;min-height:36px;font-size:17px;color:var(--muted);text-align:center}
.wh-out i{flex:none;width:14px;height:14px;border-radius:50%}
.wh-out b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wh-out.won{color:var(--ink);font-size:24px}.wh-out.won b{font-weight:800;animation:wh-pop .4s cubic-bezier(.2,.9,.3,1.3)}
@keyframes wh-pop{from{transform:scale(.7);opacity:0}}
.wh-pan{position:fixed;left:0;right:0;bottom:0;z-index:95;height:min(60vh,560px);display:flex;flex-direction:column;background:var(--card);border-radius:24px 24px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.28);padding:8px 16px calc(var(--safe-b,0px) + 14px);transform:translateY(105%);transition:transform .34s cubic-bezier(.2,.9,.25,1);max-width:760px;margin:0 auto}
.wh-pan.on{transform:none}
.wh-scrim{position:fixed;inset:0;z-index:94;background:rgba(0,0,0,.12);opacity:0;transition:opacity .3s}
.wh-scrim.on{opacity:1}
.wh-pan[hidden],.wh-scrim[hidden]{display:none}
.wh-grab{flex:none;width:40px;height:5px;border-radius:3px;background:var(--fill2);margin:0 auto 8px}
.wh-hd{flex:none;display:flex;align-items:center;gap:10px;margin-bottom:8px;padding-bottom:6px}
.wh-hd h3{flex:1;margin:0;font-size:19px;font-weight:800}.wh-hd h3 small{font-size:14px;font-weight:600;color:var(--muted);margin-left:6px}
.wh-hd .btn{min-height:40px;padding:0 18px}
.wh-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -4px;padding:0 4px}
.wh-row{display:flex;align-items:center;gap:10px;height:50px;border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.wh-row>i{flex:none;width:14px;height:14px;border-radius:50%;background:var(--c)}
.wh-row .input{flex:1 1 auto;padding:10px 0;font-size:17px;font-weight:600}
.wh-row.new>i{background:none;box-shadow:inset 0 0 0 2px var(--fill2)}
.wh-row.new .input{font-weight:400}
.wh-row button{all:unset;flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:var(--muted)}
.wh-row button:active{background:var(--fill2)}
.wh-row svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.wh-ft{flex:none;display:flex;flex-direction:column;gap:8px;padding-top:10px}
.wh-hd .btn.ghost{padding:0 10px}
.wh-clr{display:flex;justify-content:center;padding:6px 0 2px}.wh-clr .btn{min-height:40px;color:var(--muted)}.wh-clr .btn[hidden]{display:none}
.kr-card{display:flex;flex-direction:column;gap:12px;min-height:0;overflow-y:auto}
.kr-stage{display:grid;place-items:center;min-height:120px;flex:none;text-align:center;font:800 clamp(26px,8vw,40px)/1.15 var(--font);color:var(--muted);padding:8px}
.kr-stage b{font-weight:800;overflow-wrap:anywhere}.kr-stage.won{color:var(--ink)}.kr-stage.won b{animation:wh-pop .4s cubic-bezier(.2,.9,.3,1.3)}
.kr-res,.kr-ord{display:flex;flex-direction:column;gap:6px}.kr-ord.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.kr-w{display:flex;align-items:center;gap:10px;min-height:42px;padding:0 12px;border-radius:12px;background:var(--fill2);font-size:16.5px;font-weight:600;min-width:0}
.kr-w em{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#fff;font:800 12px var(--font);font-style:normal}
.kr-w span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kr-res .kr-w:first-child{min-height:50px;font-size:19px;font-weight:800}
.kr-step{display:flex;align-items:center;gap:12px;font-size:16px}.kr-step span{flex:1;font-weight:600}
.kr-step button{all:unset;width:44px;height:40px;border-radius:12px;background:var(--fill2);display:grid;place-items:center;font-size:22px;cursor:pointer}.kr-step button:active{background:var(--card-hi)}
.kr-step b{min-width:34px;text-align:center;font-size:20px}
.kr-teams{display:grid;grid-template-columns:repeat(var(--cols,2),minmax(0,1fr));gap:8px;align-content:start}
.kr-team{background:var(--fill2);border-radius:14px;padding:10px 12px;min-width:0}
.kr-th{display:flex;align-items:center;gap:8px;margin-bottom:4px}.kr-th i{width:12px;height:12px;border-radius:50%;background:var(--c)}.kr-th small{margin-left:auto;color:var(--muted);font-weight:700}
.kr-tm{padding:3px 0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kr-hd{display:flex;align-items:center;justify-content:space-between}.kr-hd b{font-size:15px;color:var(--muted)}
.kr-cp{all:unset;cursor:pointer;color:var(--accent-text,var(--accent));font-weight:600;font-size:15px;padding:4px 2px}
.kr-empty{color:var(--muted);text-align:center;margin:auto;padding:20px 10px;font-size:15px}
.dice-card{display:flex;flex-direction:column}
.dice-card .roll-history{min-height:1.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dice-card .cv-wrap{flex:1 1 auto;min-height:150px;aspect-ratio:auto!important;border-radius:18px;overflow:hidden;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;background:#10141c}
.coin-card{display:flex;flex-direction:column;align-items:stretch;gap:6px}
.tap-tip{position:absolute;bottom:12%;left:50%;transform:translateX(-50%);padding:9px 14px;border-radius:18px;background:#10141ce8;color:white;font:600 14px var(--font);white-space:nowrap;pointer-events:none;z-index:2}
.coin-stage{position:relative;display:grid;place-items:center;flex:1;min-height:118px;container-type:size;perspective:900px;cursor:pointer;border:0;background:transparent;padding:0}
.coin-stage:before{content:"";position:absolute;inset:15% 12% 5%;background:radial-gradient(ellipse,#0006,transparent 69%);pointer-events:none}
.coin{width:min(84cqw,82cqh,280px);aspect-ratio:1;position:relative;transform-style:preserve-3d}
.coin canvas,.coin i{position:absolute;inset:0;border-radius:50%;width:100%;height:100%;background:linear-gradient(125deg,#836028,#ffe8a1,#b79450,#fff1cb,#7d6029)}
.coin canvas{transform:translateZ(6px);backface-visibility:hidden}
.coin canvas.reverse{transform:rotateX(180deg) translateZ(6px)}
.coin.flying canvas{filter:blur(1px)}
.coin-card .note,.num-history{margin:0;line-height:22px;height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
.num-card{display:flex;flex-direction:column;min-height:0}
.num-card .lot{flex:1;min-height:54px;overflow:auto;overflow-wrap:anywhere;align-content:safe center;padding:6px;user-select:text;font-variant-numeric:tabular-nums}
.num-card .lot.many{font-size:18px;line-height:1.5}
.random-colors{display:flex;gap:6px;overflow-x:auto;min-height:48px;align-items:center}
.random-colors button{flex:none}
.tool-body[data-view="06.05"] .random-colors{scrollbar-width:none}
.rps~.lot{font-size:clamp(18px,5vw,24px);min-height:0;height:3em;padding:0;align-content:center}
.rps~.note{height:22px;margin:0;white-space:nowrap}
.rps{font-size:76px;display:flex;justify-content:center;gap:40px;padding:16px}.rps span{display:inline-block;transition:transform .2s}.rps.shake span{animation:rpsShake .35s ease-in-out 3}
@keyframes rpsShake{50%{transform:translateY(-22px) rotate(-10deg)}}
.lot{font:700 clamp(28px,9vw,44px)/1.2 var(--font);text-align:center;padding:18px 6px;min-height:90px}
.strength{height:10px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden}.strength i{display:block;height:100%;transition:width .3s,background .3s}`);

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// ——— 06.01 dice: seen from above on a table, drawn on a canvas ———
// Orthographic projection of a rotating die. Opposite faces add up to seven.
const rr = (g, x, y, w, h_, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h_, r); g.arcTo(x + w, y + h_, x, y + h_, r); g.arcTo(x, y + h_, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function dieSprite(f, s, dpr) {
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
  const r = s * .23, e = s * .065;
  rr(g, 0, 0, s, s, r); const lg = g.createLinearGradient(0, 0, s, s); lg.addColorStop(0, '#ffffff'); lg.addColorStop(.5, '#e4e8f0'); lg.addColorStop(1, '#a9b1c3'); g.fillStyle = lg; g.fill();
  rr(g, e, e, s - 2 * e, s - 2 * e, r * .72); const rg = g.createRadialGradient(s * .42, s * .38, s * .04, s * .5, s * .5, s * .72); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#dde1ea'); g.fillStyle = rg; g.fill();
  const pr = s * .083;
  for (const k of PIPS[f]) {
    const x = s * (.26 + (k % 3) * .24), y = s * (.26 + Math.floor(k / 3) * .24), red = f === 1, R = red ? pr * 1.55 : pr;
    const pg = g.createRadialGradient(x - R * .25, y - R * .35, R * .1, x, y, R); pg.addColorStop(0, red ? '#ff6b6b' : '#3d465f'); pg.addColorStop(1, red ? '#a50f1c' : '#0b0f1c');
    g.fillStyle = pg; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = s * .014; g.beginPath(); g.arc(x, y, R + s * .007, .15 * Math.PI, .85 * Math.PI); g.stroke();
  }
  return c;
}
function maskSprite(s, dpr) {
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
  rr(g, 0, 0, s, s, s * .23); g.fillStyle = '#0b0e16'; g.fill(); return c;
}
function shadowSprite(s, dpr) {
  const P = s * 2, c = document.createElement('canvas'); c.width = c.height = Math.ceil(P * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = s * .22 * dpr; g.shadowOffsetX = P * 4 * dpr; rr(g, s * .5 - P * 4, s * .5, s, s, s * .23); g.fillStyle = '#000'; g.fill();
  return c;
}
function tableSprite(W, H, dpr) {
  const c = document.createElement('canvas'); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
  const rg = g.createRadialGradient(W * .5, H * .42, 0, W * .5, H * .5, Math.hypot(W, H) * .62); rg.addColorStop(0, '#222a38'); rg.addColorStop(.6, '#151a24'); rg.addColorStop(1, '#0a0d13');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  const n = document.createElement('canvas'); n.width = n.height = 96; const ng = n.getContext('2d'), id = ng.createImageData(96, 96);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 10; } ng.putImageData(id, 0, 0);
  g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H);
  return c;
}
const quarter = Math.PI / 2;
const angles = [null,[0,0],[0,-quarter],[quarter,0],[-quarter,0],[0,quarter],[Math.PI,0]];

function firstTapHint(ctx,area,key) {
  if(ctx.store.get(key,false))return;
  ctx.store.set(key,true);
  const hint=h('span.tap-tip','Rastgele için dokun');
  area.append(hint);
  ctx.listen(area,'pointerdown',()=>hint.remove(),{once:true});
  ctx.later(()=>hint.remove(),2000);
}

export default {
  'x06.01': { mount(ctx) { // Zar (a tab of 06.01 Rastgele seçici)
    ctx.fit = true;
    const S = ctx.store; let n = S.get('n', 2), last = S.get('last', null);
    const cv = canvasBox(ctx, 1, 'dice-cv', 2);
    const sum = readout('—', '', 'mid'), hist = h('p.note.roll-history.keep'), results = [];
    let dice = [], s = 64, faces = null, mask = null, shadow = null, table = null, rolling = false, res = null, T = 0, dirty = true, buzz = 0;
    const R = () => Math.random();
    const sizeFor = () => Math.round(Math.max(36, Math.min(112, Math.min(cv.w, cv.h) * (n <= 2 ? .27 : n === 3 ? .24 : .21))));
    const sprites = () => { s = sizeFor(); faces = [0, 1, 2, 3, 4, 5, 6].map(f => f && dieSprite(f, s, cv.dpr)); mask = maskSprite(s, cv.dpr); shadow = shadowSprite(s, cv.dpr); table = tableSprite(cv.w, cv.h, cv.dpr); };
    const mk = (face, x, y) => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, a: (R() - .5) * .3, va: 0, rx:angles[face][0], ry:angles[face][1], done:true });
    // resting layout: centred rows
    const layout = fs => {
      const cols = Math.max(1, Math.min(n, Math.floor((cv.w - s * .3) / (s * 1.3)))), rows = Math.ceil(n / cols);
      dice = fs.map((f, i) => { const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i - r * cols;
        return mk(f, cv.w / 2 + (c - (inRow - 1) / 2) * s * 1.3, cv.h / 2 + (r - (rows - 1) / 2) * s * 1.3); });
      dirty = true;
    };
    const restFaces = () => (last && last.length === n ? last : [5, 2, 6, 3, 4].slice(0, n));
    cv.onResize = () => { sprites(); if (dice.length === n) { const m = s * .71; for (const d of dice) { d.x = Math.min(Math.max(d.x, m), cv.w - m); d.y = Math.min(Math.max(d.y, m), cv.h - m); } } else layout(restFaces()); dirty = true; };
    const tick = (strong, k = 1) => { const now = performance.now(); if (now - buzz < 55) return; buzz = now; ctx.fb.tick(strong); };
    function roll(vel) {
      if (rolling || !cv.w) return;
      res = dice.map(() => rint(6) + 1); rolling = true; T = 0;   // the outcome is decided first; the motion only shows it
      ctx.fb.play('select', .4); ctx.fb.haptic([8, 30, 8]);
      const W = cv.w, H = cv.h;
      let [ux, uy] = vel || [(R() - .5) * W * 1.1, -H * (1.45 + R() * .35)];
      const sp = Math.hypot(ux, uy), cap = H * 2.4, mn = H * 1.2; const k = sp > cap ? cap / sp : sp < mn ? mn / (sp || 1) : 1; ux *= k; uy *= k;
      dice.forEach((d, i) => {
        d.vx = ux + (R() - .5) * W * .65;
        d.vy = uy * (.85 + R() * .3);
        d.z = 0; d.vz = s * (7 + R() * 1.6);
        d.va = (R() - .5) * 8;
        d.done = false;
        d.startX = d.rx; d.startY = d.ry;
        const [rx,ry] = angles[res[i]];
        const turn = (a,sign) => Math.atan2(Math.sin(a),Math.cos(a)) + sign * 2 * Math.PI;
        d.turnX = turn(rx-d.rx, Math.sign(d.vy) || 1);
        d.turnY = turn(ry-d.ry, Math.sign(d.vx) || 1);
        d.duration = .78 + R() * .18;
      });
      sum.set('…', ''); dirty = true;
    }
    function step(d, h_) {
      const g_ = s * 34, mu = (T > 2 ? 3 : 1) * Math.max(cv.h, s * 4) * 1.15;
      d.vz -= g_ * h_; d.z += d.vz * h_;
      if (d.z <= 0) { d.z = 0; if (-d.vz > s * 2) { d.vz = -d.vz * .4; d.va += (R() - .5) * 8; tick(false); } else d.vz = 0; }
      const ground = d.z === 0, sp = Math.hypot(d.vx, d.vy);

      if (ground && sp > 0) { const k = Math.max(0, sp - mu * h_) / sp; d.vx *= k; d.vy *= k; d.va *= Math.max(0, 1 - 4 * h_); } else d.va *= 1 - .3 * h_;
      d.x += d.vx * h_; d.y += d.vy * h_; d.a += d.va * h_;
      const m = s * (.71 + .15 * d.z/s), e = .55;
      if (d.x < m) { d.x = m; d.vx = Math.abs(d.vx) * e; tick(true); } else if (d.x > cv.w - m) { d.x = cv.w - m; d.vx = -Math.abs(d.vx) * e; tick(true); }
      if (d.y < m) { d.y = m; d.vy = Math.abs(d.vy) * e; tick(true); } else if (d.y > cv.h - m) { d.y = cv.h - m; d.vy = -Math.abs(d.vy) * e; tick(true); }
      const u = Math.min(1,T/d.duration);
      const ease = u * (2-u);
      d.rx = d.startX + d.turnX * ease;
      d.ry = d.startY + d.turnY * ease;
      if (ground && u === 1 && sp < s * .05) {
        d.vx = d.vy = d.va = 0;
        d.done = true;
      }
    }
    function collide() {
      for (let i = 0; i < dice.length; i++) for (let j = i + 1; j < dice.length; j++) {
        const A = dice[i], B = dice[j]; if (Math.abs(A.z - B.z) > s * .5) continue;
        const dx = B.x - A.x, dy = B.y - A.y, dd = Math.hypot(dx, dy) || .01, min = s * 1.28; if (dd >= min) continue;
        const nx = dx / dd, ny = dy / dd, push = (min - dd) / 2;
        const m = s * .71;
        for (const [d,delta] of [[A,-push],[B,push]]) {
          d.x = Math.max(m,Math.min(cv.w-m,d.x+nx*delta));
          d.y = Math.max(m,Math.min(cv.h-m,d.y+ny*delta));
        }
        const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (rv < 0) { const j_ = -(1.6) * rv / 2; A.vx -= j_ * nx; A.vy -= j_ * ny; B.vx += j_ * nx; B.vy += j_ * ny; A.va += (R() - .5) * 6; B.va += (R() - .5) * 6; if (-rv > s) tick(true); }
      }
    }
    function put(g,d) {
      const sx=Math.sin(d.rx), cx=Math.cos(d.rx), sy=Math.sin(d.ry), cy=Math.cos(d.ry);
      const X=[cy,sx*sy,-cx*sy], Y=[0,cx,sx], Z=[sy,-sx*cy,cx*cy];
      g.save();
      g.translate(d.x,d.y); g.rotate(d.a);
      const scale = 1 + .14*d.z/s;
      g.scale(scale,scale);
      // A rounded solid joins the three face textures along their bevels.
      g.lineJoin='round'; g.lineWidth=s*.26;
      g.fillStyle=g.strokeStyle='#adb6c6';
      function core(normal,u,v) {
        const side = Math.sign(normal[2]);
        if (!side) return;
        g.beginPath();
        for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
          g.lineTo(s*.37*(side*normal[0]+a*u[0]+b*v[0]),s*.37*(side*normal[1]+a*u[1]+b*v[1]));
        }
        g.closePath(); g.fill(); g.stroke();
      }
      core(Z,X,Y); core(X,Z,Y); core(Y,X,Z);
      function face(normal,u,v,front,back) {
        const depth = Math.abs(normal[2]);
        if (depth < .005) return;
        const side = Math.sign(normal[2]);
        g.save();
        g.transform(u[0],u[1],v[0],v[1],side*normal[0]*s/2,side*normal[1]*s/2);
        g.drawImage(faces[side>0?front:back],-s/2,-s/2,s,s);
        g.globalAlpha = .52*(1-depth);
        g.drawImage(mask,-s/2,-s/2,s,s);
        g.restore();
      }
      face(Z,X,Y,1,6); face(X,Z,Y,2,5); face(Y,X,Z,3,4);
      g.restore();
    }
    function draw() {
      const g = cv.g;
      g.setTransform(cv.dpr,0,0,cv.dpr,0,0);
      g.drawImage(table,0,0,cv.w,cv.h);
      for (const d of dice) {
        const k = d.z/s;
        g.save(); g.globalAlpha = .6/(1+2*k);
        g.translate(d.x+d.z*.18,d.y+s*.08+d.z*.34);
        g.rotate(d.a); g.scale(1+k*.2,1+k*.2);
        g.drawImage(shadow,-s,-s,s*2,s*2); g.restore();
      }
      for (const d of [...dice].sort((a,b)=>a.z-b.z)) put(g,d);
    }
    const finish = () => {
      rolling = false; last = res; S.set('last', res); const t = res.reduce((a, b) => a + b, 0);
      sum.set(String(t), n > 1 ? `(${res.join(' + ')})` : '');
      results.unshift(t); hist.textContent = 'Son atışlar: ' + results.slice(0, 12).join(' · '); ctx.fb.tick(true);
    };
    ctx.loop(dt => {
      if (!faces) return;
      if (rolling) {
        if (!reduced()) {
          const steps = Math.max(1,Math.ceil(dt*180));
          for (let k=0;k<steps;k++) {
            T += dt/steps;
            dice.forEach(d=>{ if (!d.done) step(d,dt/steps); });
            collide();
          }
        }
        if (reduced() || T > 2 || dice.every(d=>d.done)) {
          dice.forEach((d,i)=>{ [d.rx,d.ry]=angles[res[i]]; d.z=0; d.done=true; });
          finish();
        }
        draw();
      } else if (dirty) { dirty = false; draw(); }
    });
    // Keep each die in place until the impulse from a tap or flick.
    let fl = null;
    cv.c.addEventListener('pointerdown', e => { fl = { cx: e.clientX, cy: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp }; try { cv.c.setPointerCapture(e.pointerId); } catch {} });
    cv.c.addEventListener('pointermove', e => { if (fl) { fl.vx = (e.clientX - fl.lx) / Math.max(8, e.timeStamp - fl.lt) * 1000; fl.vy = (e.clientY - fl.ly) / Math.max(8, e.timeStamp - fl.lt) * 1000; fl.lx = e.clientX; fl.ly = e.clientY; fl.lt = e.timeStamp; } });
    cv.c.addEventListener('pointerup', e => { if (!fl) return; const f = fl; fl = null; const dist = Math.hypot(e.clientX - f.cx, e.clientY - f.cy);
      if (dist > 24 && f.vx !== undefined) roll([f.vx * 1.4, f.vy * 1.4]); else roll(); });
    cv.c.addEventListener('pointercancel', () => { fl = null; });
    const seg = segmented([1, 2, 3, 4, 5].map(i => [i, String(i)]), n, v => { if (rolling) { seg.set(n); return; } n = +v; S.set('n', n); sprites(); layout(restFaces()); sum.set('—', ''); });
    cv.wrap.setAttribute('role','button'); cv.wrap.tabIndex=0; cv.wrap.setAttribute('aria-label','Zar at');
    ctx.listen(cv.wrap,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();roll();}});
    firstTapHint(ctx,cv.wrap,'diceHintSeen');
    const main = card(seg.el, cv.wrap, sum.el, hist); main.classList.add('dice-card', 'grow');
    const info = card(note('Sonuç kriptografik rastgele sayı üretecinden, zarlar atılmadan önce seçilir; yuvarlanma yalnızca gösterimdir. Zarları parmağınla fiskeleyerek de atabilirsin.')); info.classList.add('fit-hide');
    ctx.listen(main,'click',e=>{if(!e.target.closest('.seg,.cv-wrap,button'))roll();});
    ctx.el.append(main, info);
    ctx.share = () => res && !rolling && ({ value: sum.el.firstChild.textContent, sub: n > 1 ? `${n} zar · ${res.join(' + ')}` : '1 zar', rows: results.slice(1, 5).map((v, i) => [`${i + 2}. önceki`, String(v)]), image: cv.c });
  } },

  '06.02': { mount(ctx) { // Yazı tura
    ctx.fit = true;
    const S=ctx.store, face=h('canvas'), reverse=h('canvas.reverse'), coin=h('span.coin',...Array.from({length:12},(_,i)=>h('i',{style:{transform:`translateZ(${i-6}px)`}})),face,reverse);
    const out=readout('—','','mid'), stats=h('p.note.center.keep');
    let unit=S.get('currency','try'), busy=false, y=0, t=0;
    const tally=()=>{stats.textContent=`Yazı ${y} · Tura ${t} · Toplam ${y+t}`;};
    const choices=segmented([['try','1 TL'],['eur','1 €'],['usd','1 $']],unit,v=>{
      if(busy){choices.set(unit);return;}
      unit=v; S.set('currency',v); mint(face,unit,false); out.set('—');
    });
    const stage=h('button.coin-stage',{type:'button','aria-label':'Paraya dokunarak at',onclick:flip},coin);
    firstTapHint(ctx,stage,'coinHintSeen');
    function flip(){
      if(busy)return;
      busy=true;
      const heads=rint(2)===1;
      ctx.fb.play('select',.4);
      const finish=()=>{
        busy=false;coin.classList.remove('flying');mint(face,unit,heads);
        out.set(heads?'TURA':'YAZI');heads?t++:y++;tally();ctx.fb.tick(true);
      };
      if(reduced()){finish();return;}
      out.set('…');
      mint(face,unit,false);mint(reverse,unit,unit!=='try');
      coin.classList.add('flying');
      const turn=coin.animate(Array.from({length:49},(_,i)=>{
        const f=i/48, height=4*f*(1-f);
        return {transform:`translateY(${-11*height}%) rotateZ(${height*13}deg) rotateX(${(heads && unit!=='try' ? 1260 : 1080)*f}deg)`};
      }),{duration:960,easing:'cubic-bezier(.22,.32,.55,1)'});
      turn.onfinish=finish;
    }
    ctx.cleanup(()=>coin.getAnimations().forEach(a=>a.cancel()));
    mint(face,unit,false);tally();
    const main=h('section.card.grow.coin-card',choices.el,stage,out.el,stats);
    ctx.listen(main,'click',e=>{if(!e.target.closest('.seg,.coin-stage,button'))flip();});
    ctx.el.append(main);

  } },

  'x06.03': { mount(ctx) { // Karar çarkı (the Çark tab of 06.03): a big flat wheel, the pointer on top, a hub to spin it; the options live in their own panel
    ctx.fit = true;
    const S = ctx.store; let opts = lines(S.get('opts', DEF_OPTS)).slice(0, MAXOPT);
    const cv = canvasBox(ctx, 1); cv.wrap.classList.add('wh-cv');
    const out = h('div.wh-out', h('i'), h('b', 'Dokun ya da elinle savur'));
    let ang = 0, spinning = false, win = -1, dim = 0, flick = 0, rm = S.get('rm', false), pend = -1, T = null, tKey = '';
    const save = () => S.set('opts', opts.join('\n'));
    // colours: deep, full tones (warm and cool alternate), only a touch of the theme's card in the dark themes
    const BASE = WHEEL_COL;
    const hexRgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
    const theme = () => {
      const key = document.documentElement.dataset.skin || ''; if (T && key === tKey) return T; tKey = key;
      const cs = getComputedStyle(document.documentElement), v = (k, d) => { const x = cs.getPropertyValue(k).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : d; };
      const card = v('--card', '#1b1d22'), light = key === 'light';
      return (T = { card, hi: v('--card-hi', '#24272e'), ink: cs.getPropertyValue('--ink').trim() || '#fff', light, font: cs.getPropertyValue('--font').trim() || 'system-ui', pal: BASE.map(c => light ? c : mixHex(c, card, .06)) });
    };
    const colOf = i => { const n = opts.length, P = (T || theme()).pal; let k = i % P.length; if (n > 1 && i === n - 1 && k === 0) k = 2; return P[k]; };
    const darkText = c => { const [r, g, b] = hexRgb(c); return .2126 * r + .7152 * g + .0722 * b > 165; };
    // as big as the card allows: room above for the pointer, a little below for the rim's shadow
    // While the list is open the wheel moves into the space above it (sh 0 → 1), so new slices show as they are typed.
    let sh = 0, shGoal = 0, shRaf = 0;
    const fitIn = (W, H) => { const R = Math.max(10, Math.min(W / 2 - 10, (H - 46) / 2)); return { R, cy: 32 + R + Math.max(0, (H - 46 - 2 * R) / 2) }; };
    const geo = () => {
      const W = cv.w, H = cv.h, a = fitIn(W, H); let { R, cy } = a;
      if (sh > 0) {
        const top = cv.c.getBoundingClientRect().top, kb = parseFloat(pan.style.bottom) || 0;
        const b = fitIn(W, Math.max(70, Math.min(H, innerHeight - kb - pan.offsetHeight - top - 6))), e = sh * sh * (3 - 2 * sh);
        R += (b.R - R) * e; cy += (b.cy - cy) * e;
      }
      return { W, H, R, cx: W / 2, cy };
    };
    function shrinkTo(goal) {
      shGoal = goal; if (shRaf) return; let lt = performance.now();
      const st = t => { const d = (t - lt) / 300; lt = t; sh = goal > sh ? Math.min(goal, sh + d) : Math.max(goal, sh - d); if (!spinning) draw(); shRaf = sh !== shGoal ? requestAnimationFrame(st) : 0; };
      shRaf = requestAnimationFrame(st);
    }
    function draw() {
      const g = cv.g, { W, H, R, cx, cy } = geo(); if (!W || !H) return; theme(); g.clearRect(0, 0, W, H);
      const n = opts.length, seg = Math.PI * 2 / Math.max(1, n);
      // the rim: a ring in the card's lighter tone, with a soft shadow under the wheel
      g.save(); g.shadowColor = T.light ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 9;
      g.fillStyle = T.hi; g.beginPath(); g.arc(cx, cy, R + 10, 0, 7); g.fill(); g.restore();
      if (!n) { g.fillStyle = T.card; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = T.ink; g.globalAlpha = .6; g.font = `600 16px ${T.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Listeye seçenek ekle', cx, cy + R * .45); g.globalAlpha = 1; }
      for (let i = 0; i < n; i++) {
        const a0 = ang + i * seg, c = colOf(i);
        g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a0 + seg); g.closePath(); g.fill();
        if (dim > 0 && i !== win) { g.globalAlpha = dim * .62; g.fillStyle = T.card; g.fill(); g.globalAlpha = 1; }
      }
      if (n) {
        // depth: a faint light in the middle, a shade toward the rim
        const sh = g.createRadialGradient(cx, cy, R * .2, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(.72, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.16)');
        g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      }
      // gaps between the slices, in the rim's colour
      if (n > 1) { g.strokeStyle = T.hi; g.lineWidth = Math.max(2, R * .012); g.beginPath(); for (let i = 0; i < n; i++) { const a = ang + i * seg; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke(); }
      // pegs on the rim, one per slice edge
      g.fillStyle = T.ink; g.globalAlpha = .35; for (let i = 0; i < n; i++) { const a = ang + i * seg; g.beginPath(); g.arc(cx + Math.cos(a) * (R + 5), cy + Math.sin(a) * (R + 5), Math.max(1.6, R * .012), 0, 7); g.fill(); } g.globalAlpha = 1;
      // labels along each slice, shortened to fit
      const fs = Math.max(10, Math.min(R * .1, R * seg * .36, 24)), maxW = R * .66;
      g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `700 ${fs}px ${T.font}`;
      for (let i = 0; i < (R < 110 || R * seg < 20 ? 0 : n); i++) {   // a wheel made small for the list shows its colours only
        let t = opts[i]; if (g.measureText(t).width > maxW) { while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }
        g.save(); g.translate(cx, cy); g.rotate(ang + (i + .5) * seg); g.fillStyle = darkText(colOf(i)) ? 'rgba(24,20,10,.88)' : '#fff';
        if (dim > 0 && i !== win) g.globalAlpha = 1 - dim * .55; g.fillText(t, R - Math.max(24, R * .13), 1); g.restore();
      }
      // the hub: the card's colour, a soft shadow, and its word
      const hr = Math.max(26, R * .2);
      g.save(); g.shadowColor = T.light ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = T.card; g.beginPath(); g.arc(cx, cy, hr, 0, 7); g.fill(); g.restore();
      g.strokeStyle = T.hi; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, hr - 4, 0, 7); g.stroke();
      g.fillStyle = T.ink; g.globalAlpha = spinning ? .35 : .9; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.max(11, hr * .32)}px ${T.font}`; g.fillText('ÇEVİR', cx, cy + 1); g.globalAlpha = 1;
      // the pointer on top: a rounded pin that kicks back as each peg passes
      const py = cy - R - 10;
      g.save(); g.translate(cx, py - 6); g.rotate(flick); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = T.ink;
      g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-5, 19, -14, 11, -14, 2); g.arc(0, 2, 14, Math.PI, 0); g.bezierCurveTo(14, 11, 5, 19, 0, 26); g.fill();
      g.shadowColor = 'transparent'; g.fillStyle = T.card; g.beginPath(); g.arc(0, 2, 5.5, 0, 7); g.fill(); g.restore();
    }
    const idxAt = a => { const n = opts.length, seg = Math.PI * 2 / n; return Math.floor((((-Math.PI / 2 - a) % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2) / seg) % n; };
    const showOut = (txt, color) => { out.firstChild.style.background = color || 'transparent'; out.firstChild.hidden = !color; setText(out.lastChild, txt); out.classList.toggle('won', !!color); };
    const idle = () => showOut(opts.length < 2 ? 'Listeye en az 2 seçenek ekle' : 'Dokun ya da elinle savur');
    // A spin is either the tap kind (the result decided first, then shown) or thrown by hand (pure physics: the result is
    // wherever friction and the pegs leave it). `run` numbers the spins, so grabbing the wheel stops the one in progress.
    let run = 0;
    const finish = w => { spinning = false; flick = 0; win = w; pend = w; showOut(opts[w], colOf(w)); ctx.fb.success(); const d0 = performance.now(), my = run; const fade = t => { if (my !== run) return; dim = Math.min(1, (t - d0) / 300); draw(); if (dim < 1 && win >= 0) requestAnimationFrame(fade); }; requestAnimationFrame(fade); };
    const begin = () => {   // what every spin does first; false when there is nothing to spin
      if (pan.classList.contains('on')) closePanel();
      if (pend >= 0 && rm && opts.length > 2) { opts.splice(pend, 1); save(); renderList(); }
      pend = -1;
      if (opts.length < 2) { idle(); openPanel(); return false; }
      win = -1; dim = 0; return true;
    };
    function spin() {
      if (spinning || !begin()) return;
      spinning = true; showOut('…'); const n = opts.length, seg = Math.PI * 2 / n, my = ++run;
      const w = rint(n), target = -Math.PI / 2 - (w + .15 + rfloat() * .7) * seg, start = ang, turns = 5 + rint(3);   // decided first
      const end = start + turns * Math.PI * 2 + ((((target - start) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
      const DUR = reduced() ? 900 : 5200, t0 = performance.now(); let last = idxAt(start), lt = t0;
      ctx.fb.haptic(8);
      const step = now => {
        if (!cv.c.isConnected || my !== run) return;
        const p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 4); ang = start + (end - start) * e;
        const s = idxAt(ang); if (s !== last) { last = s; flick = -.42; ctx.fb.tick(); }
        flick *= Math.pow(.0009, (now - lt) / 1000); lt = now; draw();
        if (p < 1) requestAnimationFrame(step); else finish(w);
      };
      requestAnimationFrame(step);
    }
    // ——— by hand: the wheel follows the finger; let go and it keeps the speed it was thrown with ———
    // Friction is a constant part plus a part that grows with speed (≈ 6 s and 6 turns from a hard throw). Every peg
    // that passes the pointer takes a little speed; a wheel too slow to push the pointer over a peg bounces back off it.
    const FR_C = 1.2, FR_V = .35, W_MAX = 45, CATCH = .75, NUDGE = 'Daha hızlı savur: en az bir tur dönmeli';
    function coast(w0) {
      const n = opts.length, my = ++run; let w = Math.max(-W_MAX, Math.min(W_MAX, w0)), lt = performance.now(), last = idxAt(ang), went = 0;
      spinning = true; showOut('…');
      const step = now => {
        if (!cv.c.isConnected || my !== run) return;
        const dt = Math.min(.05, (now - lt) / 1000); lt = now;
        w = Math.sign(w) * Math.max(0, Math.abs(w) - (FR_C + FR_V * Math.abs(w)) * dt);
        const prev = ang; ang += w * dt;
        if (idxAt(ang) !== last) {
          if (Math.abs(w) < CATCH) { ang = prev; w = -w * .4; flick = .3 * Math.sign(w || 1); ctx.fb.tick(); }   // caught on the peg: back it comes
          else { last = idxAt(ang); flick = -.42 * Math.sign(w); w -= Math.sign(w) * .9 / n; ctx.fb.tick(); }
        }
        went += Math.abs(ang - prev);
        flick *= Math.pow(.0009, dt); draw();
        if (Math.abs(w) > .04) return requestAnimationFrame(step);
        spinning = false; flick = 0; draw();
        if (went < Math.PI * 2) { showOut(NUDGE); return; }   // a nudge is not a spin
        finish(idxAt(ang));
      };
      requestAnimationFrame(step);
    }
    // drag: grab the wheel anywhere outside the hub; a tap that does not move spins as before
    let drag = null;
    const polar = e => { const r = cv.c.getBoundingClientRect(), { cx, cy, R } = geo(), x = e.clientX - r.left - cx, y = e.clientY - r.top - cy; return { a: Math.atan2(y, x), d: Math.hypot(x, y), R }; };
    cv.c.style.touchAction = 'none';
    cv.c.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const q = polar(e), onWheel = q.d <= q.R + 14 && q.d > Math.max(26, q.R * .2) && opts.length >= 2;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: q.a, moved: false, onWheel, was: spinning, s: [[performance.now(), ang]], last: idxAt(ang) };
      if (onWheel) {
        try { cv.c.setPointerCapture(e.pointerId); } catch {}
        if (spinning) { run++; spinning = false; flick = 0; ctx.fb.haptic(10); showOut('Bırakınca döner'); draw(); }   // grabbing stops it
      }
    });
    cv.c.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id || !drag.onWheel) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!drag.moved) { drag.moved = true; if (!begin()) { drag = null; return; } showOut('Bırakınca döner'); draw(); }
      const q = polar(e); if (q.d < 12) return;   // too close to the middle for a steady angle
      let da = q.a - drag.a; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI; drag.a = q.a; ang += da;
      const now = performance.now(); drag.s.push([now, ang]); while (drag.s.length > 2 && now - drag.s[0][0] > 120) drag.s.shift();
      const s = idxAt(ang); if (s !== drag.last) { drag.last = s; flick = -.42 * Math.sign(da || 1); ctx.fb.tick(); }
      flick *= .7; draw();
    });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
      if (!d.moved) { if (!d.was) spin(); else if (d.onWheel) idle(); return; }   // a tap; a tap that only stopped the wheel leaves it stopped
      if (e.type === 'pointercancel') { flick = 0; idle(); draw(); return; }
      const now = performance.now(), s = d.s.filter(p => now - p[0] <= 120), a = s[0], b = s[s.length - 1];
      const w = a && b && b[0] - a[0] > 8 && now - b[0] < 90 ? (b[1] - a[1]) / ((b[0] - a[0]) / 1000) : 0;   // held still before letting go: no throw
      if (Math.abs(w) < 1.5) { flick = 0; draw(); showOut(NUDGE); return; }
      coast(w);
    };
    cv.c.addEventListener('pointerup', up); cv.c.addEventListener('pointercancel', up);
    ctx.cleanup(() => { run++; });
    const mo = new MutationObserver(() => { draw(); renderList(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin'] }); ctx.cleanup(() => mo.disconnect());

    // ——— the list: the shared option panel (optionPanel); a new line is a new slice ———
    const P = optionPanel(ctx, {
      get: () => opts, set: v => { opts = v; }, color: colOf, busy: () => spinning, pre: theme,
      changed(keep) { if (!keep) { win = -1; pend = -1; dim = 0; } save(); if (!spinning) idle(); draw(); },
      onOpen: () => shrinkTo(1), onClose: () => shrinkTo(0), onKb: () => { if (sh > 0 && !spinning) draw(); },
      foot: [toggle('Kazanan bir sonraki turda çıksın', rm, v => { rm = v; S.set('rm', v); }).el],
    });
    const pan = P.pan, openPanel = P.open, closePanel = P.close, renderList = P.render;
    ctx.cleanup(() => cancelAnimationFrame(shRaf));
    cv.onResize = draw;
    renderList(); P.changed(true);
    ctx.el.append(h('section.card.grow.wh-card', cv.wrap, out, row(P.btn, btn('Çevir', spin, 'primary big'))));
  } },

  '06.04': { mount(ctx) { // Rastgele sayı
    const S = ctx.store, mn = field('En az', { value: S.get('mn', 1) }), mx = field('En çok', { value: S.get('mx', 100) }), cnt = field('Adet', { value: 1, inputmode: 'numeric' });
    ctx.fit=true;
    const uniq = toggle('Tekrarsız', true), out = h('div.lot','—'), hist = h('p.note.keep.num-history','Sonuçlar burada gösterilir');
    const history=[];
    let anim, value='';
    const copyBtn=btn('Kopyala',()=>copy(value),'ghost');
    copyBtn.disabled=true;
    ctx.cleanup(()=>clearInterval(anim));
    const go = () => {
      const a = Math.ceil(num(mn.value)), b = Math.floor(num(mx.value)), c = Math.max(1, Math.min(1000, Math.round(num(cnt.value)) || 1)); S.set('mn', a); S.set('mx', b);
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || b<a || b-a>=4294967296) return toast('Geçerli tam sayılar girin. Aralık en fazla 4.294.967.296 sayı içerebilir.'); const span = b - a + 1; if (uniq.checked && c > span) return toast('Aralıkta yeterli sayı yok');
      const res = []; const seen = new Set(); while (res.length < c) { const v = a + rint(span); if (uniq.checked && seen.has(v)) continue; seen.add(v); res.push(v); }
      clearInterval(anim);
      copyBtn.disabled=true;
      out.classList.toggle('many',c>4);
      const finish=()=>{
        value=res.join(', ');out.textContent=value;out.scrollTop=0;copyBtn.disabled=false;
        hist.textContent=history.length?'Önceki · '+history.join(' · '):c+' sayı üretildi';
        history.unshift(res.slice(0,4).join(', ')+(c>4?'…':''));history.length=Math.min(8,history.length);
        ctx.fb.tick(true);
      };
      if(reduced()){finish();return;}
      let k=0;
      anim=setInterval(()=>{if(++k>8){clearInterval(anim);finish();}else out.textContent=String(a+rint(span));},55);
    };
    ctx.el.append(card(grid(3,mn.el,mx.el,cnt.el),uniq.el),h('section.card.grow.num-card',out,hist));
    ctx.dock(row(btn('Üret',go,'primary big'),copyBtn));
  } },

  '06.05': { mount(ctx) { // Rastgele renk (the Rastgele tab of 05.01 Renk stüdyosu: each new colour becomes the studio's colour)
    const S = ctx.store;
    const sw = h('div', { style: { height: 'clamp(90px,24svh,220px)', borderRadius: '22px', display: 'grid', placeItems: 'center', font: '700 30px var(--mono)', transition: 'background .4s', cursor: 'pointer' } }), info = h('p.note.center'), hist = h('div.random-colors');
    let mode = 'pleasant'; const seg = segmented([['pleasant', 'Uyumlu'], ['any', 'Tamamen rastgele'], ['pastel', 'Pastel']], mode, v => { mode = v; });
    const show = (rgb, keep) => {
      const hex = rgbHex(rgb), hsl = rgbHsl(rgb); if (!keep) S.set('c', hex); sw.style.background = hex; sw.style.color = hsl[2] > 60 ? '#111' : '#fff'; sw.textContent = hex; info.textContent = `rgb(${rgb.map(Math.round).join(', ')}) · hsl(${hsl.map(Math.round).join(', ')})`;
      hist.prepend(h('button.swatch', { style: { background: hex, width: '40px', height: '40px', padding: 0 }, title: hex, onclick: () => copy(hex) })); while (hist.children.length > 12) hist.lastChild.remove(); if (!keep) ctx.fb.tick(true);
    };
    const go = () => show(mode === 'any' ? [rint(256), rint(256), rint(256)] : hslRgb([rint(360), mode === 'pastel' ? 55 + rint(25) : 60 + rint(30), mode === 'pastel' ? 78 + rint(10) : 45 + rint(20)]));
    const hx = /^#[0-9a-f]{6}$/i.test(S.get('c', '')) ? S.get('c') : null;
    sw.addEventListener('click', () => copy(sw.textContent)); if (hx) show([1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16)), true); else go();
    ctx.el.append(card(seg.el, sw, info, row(btn('Yeni renk', go, 'primary big'))), card(label('GEÇMİŞ'), hist));
  } },

  '06.06': { mount(ctx) { // Rastgele isim
    let g = 'any'; const seg = segmented([['any', 'Karışık'], ['k', 'Kız'], ['e', 'Erkek']], g, v => { g = v; }), out = h('div.list'), sur = toggle('Soyadı ekle', true);
    const go = () => { out.replaceChildren(...Array.from({ length: 6 }, () => { const pool = g === 'any' ? (rint(2) ? NAMES.k : NAMES.e) : NAMES[g]; const nm = pool[rint(pool.length)] + (sur.checked ? ' ' + NAMES.s[rint(NAMES.s.length)] : ''); return h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(nm) }, h('div.grow', { style: { fontSize: '18px' } }, nm)); })); ctx.fb.tick(true); };
    go(); ctx.el.append(card(seg.el, sur.el, row(btn('Üret', go, 'primary'))), card(out, note('Türkiye’de yaygın isim ve soyadlarından rastgele birleşimler. Gerçek kişileri temsil etmez.')));
  } },

  '06.07': { mount(ctx) { // Kura (a tab of 06.03 Karar ve kura merkezi): winners drawn from the shared list
    ctx.fit = true;
    const S = ctx.store, stage = h('div.kr-stage', h('b', 'Kura için hazır')), res = h('div.kr-res');
    let busy = false, k = null;
    const L = sharedList(ctx, () => { if (!busy && k) k.clamp(); });
    const uniq = () => [...new Set(L.get())];
    k = stepper('Kazanan', S.get('kN', 1), () => 1, () => Math.max(1, uniq().length - 1), n => S.set('kN', n));
    function show(w) {
      res.replaceChildren(...w.map((x, j) => h('div.kr-w', { style: { '--c': dotOf(L.get(), x), animation: `rise .45s ${j * 60}ms var(--ease) both` } }, h('em', `${j + 1}`), h('span', x))));
    }
    function go() {
      if (busy) return; const A = uniq(); if (A.length < 2) { toast('Listeye en az 2 seçenek ekle'); L.P.open(); return; }
      const w = shuffle(A).slice(0, Math.min(k.value, A.length - 1)); busy = true; res.replaceChildren(); stage.classList.remove('won');   // decided first
      let delay = reduced() ? 400 : 40;
      const spin = () => {
        if (!stage.isConnected) return;
        stage.firstChild.textContent = A[rint(A.length)]; ctx.fb.tick(); delay *= 1.13;
        if (delay < 360) setTimeout(spin, delay);
        else { busy = false; stage.firstChild.textContent = w.length > 1 ? `${w.length} kazanan` : w[0]; stage.classList.add('won'); ctx.fb.success(); show(w); S.set('last', w); }
      };
      spin();
    }
    const last = S.get('last', null); if (last && last.length) { stage.firstChild.textContent = last.length > 1 ? `${last.length} kazanan` : last[0]; show(last); }
    ctx.el.append(h('section.card.grow.kr-card', stage, res), card(k.el),
      row(L.P.btn, btn('Kurayı çek', go, 'primary big')));
  } },

  '06.08': { mount(ctx) { // Takım (a tab of 06.03 Karar ve kura merkezi): the shared list split into teams
    ctx.fit = true;
    const S = ctx.store, out = h('div.kr-teams');
    let n = null; const L = sharedList(ctx, () => n && n.clamp());
    n = stepper('Takım', S.get('tN', 2), () => 2, () => Math.max(2, Math.min(10, L.get().length)), v => S.set('tN', v));
    function show(T) {
      out.style.setProperty('--cols', T.length > 4 ? 3 : 2);
      out.replaceChildren(...T.map((t, i) => h('div.kr-team', { style: { '--c': WHEEL_COL[i % WHEEL_COL.length], animation: `rise .45s ${i * 70}ms var(--ease) both` } },
        h('div.kr-th', h('i'), h('b', `Takım ${i + 1}`), h('small', `${t.length}`)), ...t.map(p => h('div.kr-tm', p)))));
    }
    function go() {
      const A = shuffle([...new Set(L.get())]); if (A.length < 2) { toast('Listeye en az 2 kişi ekle'); L.P.open(); return; }
      const m = Math.max(2, Math.min(n.value, A.length)), T = Array.from({ length: m }, () => []); A.forEach((p, i) => T[i % m].push(p));
      show(T); S.set('teams', T); ctx.fb.success();
    }
    const last = S.get('teams', null); if (last) show(last); else out.append(h('p.kr-empty', 'Listedeki kişiler eşit sayıda takımlara bölünür.'));
    ctx.el.append(h('section.card.grow.kr-card', out), card(n.el), row(L.P.btn, btn('Takımları kur', go, 'primary big')));
  } },

  'x06.09': { mount(ctx) { // Rastgele parola (a tab of 06.09 Rastgele veri)
    const S = ctx.store; let mode = 'chars';
    const sets = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789', sym: '!@#$%^&*()-_=+[]{};:,.?/' };
    const opt = S.get('opt', { lower: true, upper: true, digit: true, sym: true, amb: true });
    const tg = Object.entries({ lower: 'Küçük harf', upper: 'Büyük harf', digit: 'Rakam', sym: 'Sembol', amb: 'Benzer karakterleri çıkar (Il1O0)' }).map(([k, t]) => toggle(t, opt[k], v => { opt[k] = v; S.set('opt', opt); gen(); }));
    const k = knob({ min: 4, max: 64, step: 1, value: S.get('len', 20), label: 'UZUNLUK', size: 200, sweep: 300, major: 4, format: v => String(v), onChange: () => gen(), onEnd: v => S.set('len', v) });
    const seg = segmented([['chars', 'Karakter'], ['words', 'Kelime (passphrase)']], mode, v => { mode = v; k.set(mode === 'words' ? 6 : 20); k.setLabel(mode === 'words' ? 'KELİME' : 'UZUNLUK'); gen(); });
    const out = h('div.out', { style: { fontSize: '20px', textAlign: 'center' } }), bar = h('i'), info = note('');
    function gen() {
      let pw = '', bits = 0;
      if (mode === 'words') { const n = Math.min(12, k.value); if (k.value > 12) k.set(12); const w = Array.from({ length: n }, () => WORDS[rint(WORDS.length)]); pw = w.join('-') + '-' + rint(100); bits = n * Math.log2(WORDS.length) + Math.log2(100); }
      else {
        let pool = Object.keys(sets).filter(s => opt[s]).map(s => sets[s]).join(''); if (opt.amb) pool = pool.replace(/[Il1O0]/g, ''); if (!pool) { out.textContent = 'En az bir karakter türü seç'; return; }
        const n = k.value; for (let i = 0; i < n; i++) pw += pool[rint(pool.length)]; bits = n * Math.log2(pool.length);
      }
      out.textContent = pw; const pct = Math.min(100, bits / 128 * 100); bar.style.width = pct + '%'; bar.style.background = bits < 50 ? '#fca5a5' : bits < 80 ? '#fbbf24' : '#86efac';
      info.textContent = `${Math.round(bits)} bit entropi · ${bits < 50 ? 'zayıf' : bits < 80 ? 'orta' : bits < 110 ? 'güçlü' : 'çok güçlü'} · bilinen kalıp içermez`;
    }
    gen();
    ctx.el.append(card(out, h('div.spacer'), h('div.strength', bar), info, h('div.spacer'), row(btn('Yeni', gen, 'primary'), btn('Kopyala', () => copy(out.textContent)))), card(seg.el, k.el), ctx.extra('Karakter seçenekleri',...tg.map(t => t.el), note('Parolalar crypto.getRandomValues ile cihazda üretilir, saklanmaz ve hiçbir yere gönderilmez.')));
  } },

  '06.10': { mount(ctx) { // Rastgele koordinat
    let mode = 'earth'; const seg = segmented([['earth', 'Tüm Dünya'], ['near', 'Bir yerin çevresinde']], mode, v => { mode = v; nb.hidden = v !== 'near'; });
    const center = placeButton(ctx, () => {}), rad = field('Yarıçap', { value: 5 }, 'km'); const nb = h('div', center.el, h('div.spacer'), rad.el); nb.hidden = true;
    const out = readout('—', '', 'mid'), links = h('div.row'); let last = null;
    const go = () => {
      let lat, lon;
      if (mode === 'earth') { lat = Math.asin(2 * rfloat() - 1) * 180 / Math.PI; lon = rfloat() * 360 - 180; }
      else { const c = center.get(), R = 6371, d = Math.sqrt(rfloat()) * num(rad.value) / R, th = rfloat() * 2 * Math.PI, la = c.lat * Math.PI / 180, lo = c.lon * Math.PI / 180;
        const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(th)), lo2 = lo + Math.atan2(Math.sin(th) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2)); lat = la2 * 180 / Math.PI; lon = ((lo2 * 180 / Math.PI + 540) % 360) - 180; }
      const s = `${lat.toFixed(5)}, ${lon.toFixed(5)}`; out.set(s); ctx.fb.tick(true); last = { lat, lon };
      links.replaceChildren(btn('Kopyala', () => copy(s)), btn('Kürede göster', () => ctx.showPlace({ lat, lon, name: s }, { zoom: mode === 'near' ? 6 : 2.4 })));
    };
    ctx.el.append(card(seg.el, h('div.spacer'), nb), card(out.el, h('div.spacer'), row(btn('Üret', go, 'primary big')), links, note('Tüm Dünya modu küre yüzeyinde alan-eşit dağılım kullanır (kutuplara yığılma olmaz). Yaklaşık %71’i okyanusa düşer. Nokta, uygulamanın kendi küresinde gösterilir; hiçbir harita servisine bağlanılmaz.')));
  } },

  '06.11': { mount(ctx) { // Taş-kâğıt-makas
    const E = ['✊', '✋', '✌️'], N = ['Taş', 'Kâğıt', 'Makas']; let sc = { w: 0, l: 0, d: 0 }, busy = false;
    const st = h('div.rps', h('span', '✊'), h('span', '✊')), out = h('div.lot', 'Seç!'), score = h('p.note.center','Sen 0 · Cihaz 0 · Berabere 0');
    const play = me => {
      if (busy) return; busy = true; const cpu = rint(3); st.firstChild.textContent = '✊'; st.lastChild.textContent = '✊'; st.classList.add('shake'); ctx.fb.haptic([10, 100, 10, 100, 10]);
      ctx.later(() => { st.classList.remove('shake'); st.firstChild.textContent = E[me]; st.lastChild.textContent = E[cpu]; const r = (me - cpu + 3) % 3; if (r === 0) { sc.d++; out.textContent = 'Berabere'; ctx.fb.tick(); } else if (r === 1) { sc.w++; out.textContent = `Kazandın! ${N[me]} > ${N[cpu]}`; ctx.fb.success(); } else { sc.l++; out.textContent = `Kaybettin: ${N[cpu]} > ${N[me]}`; ctx.fb.error(); } score.textContent = `Sen ${sc.w} · Cihaz ${sc.l} · Berabere ${sc.d}`; busy = false; }, 1100);
    };
    ctx.el.append(card(h('div.row.between', h('small', 'SEN'), h('small', 'CİHAZ')), st, out, score), card(grid(3, ...E.map((e, i) => h('button.btn.big', { type: 'button', style: { fontSize: '34px', minHeight: '84px' }, onclick: () => play(i) }, e)))));
  } },

  '06.12': { mount(ctx) { // Sırala (a tab of 06.03 Karar ve kura merkezi): the shared list in a random order
    ctx.fit = true;
    const S = ctx.store, out = h('div.kr-ord');
    const L = sharedList(ctx, () => {});
    function show(r) { out.classList.toggle('two', r.length > 9); out.replaceChildren(...r.map((x, i) => h('div.kr-w', { style: { '--c': dotOf(L.get(), x), animation: `rise .4s ${Math.min(i, 20) * 35}ms var(--ease) both` } }, h('em', `${i + 1}`), h('span', x)))); }
    function go() { const A = L.get(); if (A.length < 2) { toast('Listeye en az 2 seçenek ekle'); L.P.open(); return; } const r = shuffle(A); show(r); S.set('ord', r); ctx.fb.success(); }
    const last = S.get('ord', null); if (last) show(last); else out.append(h('p.kr-empty', 'Liste rastgele bir sıraya dizilir: sunum sırası, nöbet listesi, oyun sırası…'));
    const cp = h('button.kr-cp', { type: 'button', onclick: () => { const r = S.get('ord', null); if (r) copy(r.map((x, i) => `${i + 1}. ${x}`).join('\n')); } }, 'Kopyala');
    ctx.el.append(h('section.card.grow.kr-card', h('div.kr-hd', h('b', 'Sıra'), cp), out), row(L.P.btn, btn('Karıştır', go, 'primary big')));
  } },
};
void stat; void fmt;
