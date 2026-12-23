// 04 Logic — pure calculation. Business logic is UI-independent (see lib/expr.js).
import { h, card, row, grid, btn, readout, stat, field, select, segmented, note, label, css, num, fmt, copy, toast, startTab } from '../ui.js';
import { compile, clean, fmtNum, factorial } from '../lib/expr.js';

css('logic', `
.unit-pair{display:grid;grid-template-columns:minmax(0,1fr) 44px minmax(0,1fr);align-items:end;gap:6px;margin-top:10px}
.unit-pair .btn{padding:0;min-height:46px;font-size:23px}
.unit-result{display:block;text-align:left;border:0;background:var(--fill2);padding:12px;border-radius:14px;width:100%;margin-top:12px}
.unit-result .readout{flex-wrap:wrap;overflow-wrap:anywhere}
.unit-result .ro-v{font-size:clamp(21px,8vw,36px)}
.unit-result .ro-u{max-width:100%;white-space:normal}
.ratio-output .ro-v{overflow-wrap:anywhere}
.fraction-result{overflow-wrap:anywhere;font-size:22px;padding:8px 0}
.unit-result small{color:var(--muted);display:block;text-align:center;margin-top:5px}
.calc-card{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(clamp(70px,13svh,170px),1fr) auto auto;row-gap:10px;padding-bottom:14px}
.calc-histw{min-height:0;display:flex;flex-direction:column;border-radius:14px;background:var(--fill2);box-shadow:inset 0 0 0 1px var(--line);padding:6px 2px 4px}
.calc-hl{flex:none;padding:0 10px 2px;font:700 10.5px var(--font);letter-spacing:.09em;text-transform:uppercase;color:var(--dim)}
.calc-hist b{font-weight:500;color:var(--ink);opacity:.85}
.calc-card .calc-mode{margin:0}.calc-card .calc-mode button{min-height:32px}
.calc-hist{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;font:14px var(--mono);color:var(--muted);-webkit-mask:linear-gradient(to bottom,transparent,#000 30px);mask:linear-gradient(to bottom,transparent,#000 30px)}
.calc-hist button{all:unset;cursor:pointer;text-align:right;padding:3px 8px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:8px}.calc-hist button:hover,.calc-hist button:focus-visible{color:var(--ink);background:rgba(255,255,255,.06)}
.calc-hist .empty{text-align:right;padding:3px 8px;opacity:.78;font-family:var(--font);font-size:13px}
.calc-card .screen{cursor:copy;padding:8px 12px 4px;border-radius:16px;background:var(--well);box-shadow:inset 0 0 0 1px var(--well-line);--res-fs:clamp(40px,12vw,68px)}.calc-card .screen .expr{color:var(--ink);font-size:19px}.calc-card .screen .expr .caret{flex:none;width:2px;height:20px;margin:2px 0 0 3px;border-radius:1px;background:var(--accent);animation:cblink 1.06s steps(1) infinite}@keyframes cblink{50%{opacity:0}}.calc-card .screen .expr{display:flex;justify-content:flex-end;white-space:nowrap;overflow:hidden;overflow-wrap:normal;height:24px;min-height:0;line-height:24px}
/* the display never changes height: a long number is set smaller inside the same box, so nothing below it moves */
.calc-card .screen .res{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--res-fs);height:calc(var(--res-fs) * 1.15);line-height:calc(var(--res-fs) * 1.15)}
.calc-card .kbd{min-height:0;grid-auto-rows:minmax(34px,min(72px,7.4svh))}.calc-card .kbd button{min-height:0}
.calc-card .kbd.k5{grid-auto-rows:minmax(28px,min(56px,5.6svh));gap:7px}
@media (max-height:700px){.calc-card .kbd{gap:8px}.calc-card .screen{--res-fs:clamp(34px,10vw,52px)}}
@media (orientation:landscape) and (max-height:560px){.calc-card{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:18px}
.calc-card .calc-mode{grid-area:1/1}.calc-card .calc-hist{grid-area:2/1}.calc-card .screen{grid-area:3/1}.calc-card .kbd{grid-area:1/2/4/3;grid-auto-rows:minmax(22px,1fr);gap:7px}
.calc-card .kbd.k5{gap:5px}.calc-card .kbd button{font-size:22px}.calc-card .kbd.k5 button{font-size:15px}.calc-card .screen{--res-fs:clamp(32px,7vh,56px)}}
.biz-tabs{margin:0}.biz-tabs button{padding:0 2px;font-size:13px}
.frac{display:inline-grid;text-align:center;font:600 26px var(--mono);vertical-align:middle}.frac i{display:block;border-top:2px solid var(--ink);font-style:normal}`);

// Turkish possessive after a written number, by how its last word is read: %42'si (iki), %40'ı (kırk), %100'ü (yüz)
function possessive(text) {
  const d = String(text).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const ones = ['ı', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'], tens = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'];
  if (!d || +d === 0) return 'ı';
  const z = d.length - d.replace(/0+$/, '').length, last = +d[d.length - 1 - z];
  if (z === 0) return ones[last];
  if (z === 1) return tens[last];
  if (z === 2) return 'ü';                           // yüz
  return z < 6 ? 'i' : z < 9 ? 'u' : 'ı';           // bin · milyon · milyar
}
const KEYS_STD = ['AC', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', ',', '='];
const KEYS_SCI = ['DEG', '(', ')', 'AC', '⌫', 'sin', 'cos', 'tan', 'ln', 'log', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'eˣ', '√', 'x²', 'xʸ', 'n!', 'π', 'e', '7', '8', '9', '÷', '1/x', '4', '5', '6', '×', 'Ans', '1', '2', '3', '−', 'EE', '0', ',', '%', '+', '='];
// One calculator, two key sets (Standart / Bilimsel). The expression, the answer and the history carry over a switch.
function calculator(ctx) {
  const S = ctx.store; ctx.currentTab = () => sci ? {tab:'sci',label:'Bilimsel'} : {tab:'std',label:'Standart'};
  let sci = startTab(S, 'mode', 'std', ['std', 'sci']) === 'sci';
  let expr = Number.isFinite(ctx.incoming) ? String(ctx.incoming) : '', ans = S.get('ans', 0), deg = S.get('deg', true), hist = S.get('hist', []), justEval = false;
  const exprEl = h('div.expr'), resEl = h('div.res', '0'), histEl = h('div.calc-hist');
  const prep = s => s.replace(/(\d+(?:\.\d+)?|\))%/g, '($1/100)').replace(/ans/gi, `(${ans})`);
  const pretty = s => s.replace(/\./g, ',').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
  const show = () => {
    exprEl.replaceChildren(pretty(expr), h('i.caret'));   // the line being typed has the caret: never mistaken for the history above
    try { const v = compile(prep(expr), { deg })({}); resEl.textContent = expr ? fmtNum(v) : '0'; resEl.style.opacity = .55; } catch { resEl.style.opacity = .35; }
    fitRes();
  };
  // newest line sits right above the display; older ones climb up and fade out (no scrolling, at most 12 kept)
  const renderHist = () => histEl.replaceChildren(...(hist.length ? hist.slice(0, 12).reverse().map(([e, r]) => h('button', { type: 'button', title: 'Tekrar kullan', onclick: () => { expr = e; justEval = false; show(); } }, pretty(e), h('b', ` = ${r}`))) : [h('div.empty', sci ? 'Örtük çarpım: 2π, 3(4+1) · Sonuca dokun: kopyala' : 'Sonuca dokunarak kopyala · klavye de çalışır')]));
  // measured, not guessed from the length: the number is made smaller only when it really does not fit the width
  const fitRes = () => {
    resEl.style.fontSize = ''; const w = resEl.clientWidth, sw = resEl.scrollWidth; if (!w || sw <= w) return;
    const base = parseFloat(getComputedStyle(resEl).fontSize); resEl.style.fontSize = Math.max(22, Math.floor(base * w / sw)) + 'px';
  };
  let lastFormula='';
  ctx.formula=()=>{
    const panel=ctx.sheet({title:'Formüllerim',detent:'half'});
    const items=S.get('formulas',[]);
    const name=h('input.input',{placeholder:'Formül adı',maxLength:50});
    const value=justEval?lastFormula:expr;
    const render=()=>panel.body.replaceChildren(name,h('p.note',pretty(value)||'Önce bir işlem yaz'),
      btn('Formülü kaydet',()=>{
        if(!value)return;
        if(items.length>=40)return toast('Önce bir formül sil');
        items.unshift({name:name.value.trim()||pretty(value),value});S.set('formulas',items);render();
      },'primary'),...items.map((item,i)=>row(btn(item.name,()=>{
        expr=item.value;justEval=false;show();ctx.afterSheet(()=>ctx.afterSheet(()=>{}));
      }),btn('Sil',()=>{items.splice(i,1);S.set('formulas',items);render();},'ghost'))));
    render();
  };
  function equals() {
    try {
      const v = clean(compile(prep(expr), { deg })({})); const r = fmtNum(v);
      lastFormula=expr;
      if (expr) { hist = [[expr, r], ...hist].slice(0, 12); S.set('hist', hist); renderHist(); }
      ans = v; S.set('ans', v); resEl.textContent = r; resEl.style.opacity = 1; fitRes(); exprEl.textContent = pretty(expr) + ' ='; expr = Number.isFinite(v) ? String(v) : ''; justEval = true; ctx.fb.success();
    } catch (e) { resEl.textContent = 'Hata'; resEl.style.opacity = 1; exprEl.textContent = e.message; ctx.fb.error(); }
  }
  function press(k) {
    ctx.fb.tick();
    if (k === '=') return equals();
    if (k === 'AC') { expr = ''; justEval = false; return show(); }
    if (k === '⌫') { expr = expr.slice(0, -1); return show(); }
    if (k === '±') { expr = expr ? `-(${expr})` : '-'; return show(); }
    if (k === 'DEG') { deg = !deg; S.set('deg', deg); degBtn && (degBtn.textContent = deg ? 'DEG' : 'RAD'); return show(); }
    const map = { '×': '*', '÷': '/', '−': '-', ',': '.', 'x²': '^2', 'xʸ': '^', '√': '√(', 'π': 'π', 'ln': 'ln(', 'log': 'log(', 'sin': 'sin(', 'cos': 'cos(', 'tan': 'tan(', 'sin⁻¹': 'asin(', 'cos⁻¹': 'acos(', 'tan⁻¹': 'atan(', 'n!': '!', 'eˣ': 'exp(', '1/x': '^(-1)', 'Ans': 'ans', 'EE': 'e' };
    let t = map[k] ?? k;
    if (justEval && /^[\d.(πe√a-z]/.test(t) && !/^\^|!/.test(t)) expr = '';
    // like a pocket calculator: an operator first means 0 ÷ …, and a second operator replaces the first
    // (a minus after × or ÷ stays: 6 × −2)
    if (/^[*/+]$/.test(t)) {
      if (!expr || expr === '-') expr = '0';
      expr = expr.replace(/[*/+\-]+$/, '');
    } else if (t === '-' && /[+\-]$/.test(expr)) expr = expr.slice(0, -1);
    if (t === '.' && /(^|[^\d.])$/.test(expr)) t = '0.';
    if (t === '.' && /\.\d*$/.test(expr)) t = '';   // one decimal comma per number
    justEval = false; expr += t; show();
  }
  let degBtn = null;
  const keys = h('div.kbd');
  const buildKeys = () => {
    degBtn = null; keys.classList.toggle('k5', sci);
    keys.replaceChildren(...(sci ? KEYS_SCI : KEYS_STD).map(k => {
      const cls = ['=', '+', '−', '×', '÷'].includes(k) ? (k === '=' ? 'eq' : 'op') : ['AC', '⌫', '±', '%', 'DEG', '(', ')'].includes(k) || k.length > 1 && !/^\d$/.test(k) ? 'fn' : '';
      const b = h('button' + (cls ? '.' + cls : ''), { type: 'button', onclick: () => press(k) }, k === 'DEG' ? (deg ? 'DEG' : 'RAD') : k);
      if (k === 'DEG') degBtn = b; return b;
    }));
  };
  buildKeys();
  const modeSeg = segmented([['std', 'Standart'], ['sci', 'Bilimsel']], sci ? 'sci' : 'std', v => { sci = v === 'sci'; S.set('mode', v); buildKeys(); renderHist(); show(); });
  modeSeg.el.classList.add('calc-mode');
  ctx.listen(window, 'keydown', e => {
    if (e.target.closest('input,textarea')) return;
    const m = { Enter: '=', '=': '=', Backspace: '⌫', Escape: 'AC', '*': '×', '/': '÷', '-': '−', '+': '+', '.': ',', ',': ',', '(': '(', ')': ')', '^': 'xʸ', '%': '%' };
    const k = /^\d$/.test(e.key) ? e.key : m[e.key]; if (k) { e.preventDefault(); press(k); }
  });
  renderHist(); show();
  requestAnimationFrame(fitRes); ctx.listen(window, 'resize', fitRes);
  const screen = h('div.screen', exprEl, resEl);
  screen.addEventListener('click', () => copy(resEl.textContent));
  ctx.fit = true;
  ctx.share = () => ({ value: resEl.textContent, sub: exprEl.textContent.trim(), rows: hist.slice(0, 4).map(([e, r]) => [pretty(e), r]) });
  const c = card(modeSeg.el, h('div.calc-histw', h('div.calc-hl', 'Geçmiş'), histEl), screen, keys); c.classList.add('calc-card', 'grow');
  return [c];
}

const UNITS = {
  'Uzunluk': { m: 1, km: 1000, cm: .01, mm: .001, 'µm': 1e-6, nm: 1e-9, mil: 1609.344, yard: .9144, ft: .3048, 'inç': .0254, 'deniz mili': 1852, 'ışık yılı': 9.4607304725808e15, AU: 149597870700 },
  'Kütle': { kg: 1, g: .001, mg: 1e-6, ton: 1000, lb: .45359237, oz: .028349523125, 'karat': .0002, 'stone': 6.35029318 },
  'Sıcaklık': { '°C': 'c', '°F': 'f', 'K': 'k' },
  'Alan': { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 'hektar': 1e4, 'dönüm': 1000, 'acre': 4046.8564224, 'ft²': .09290304, 'inç²': .00064516 },
  'Hacim': { L: 1, mL: .001, 'm³': 1000, 'cm³': .001, 'gal (US)': 3.785411784, 'gal (UK)': 4.54609, 'fl oz (US)': .0295735295625, 'bardak (240 mL)': .24, 'yemek kaşığı': .015 },
  'Hız': { 'km/sa': 1 / 3.6, 'm/s': 1, 'mph': .44704, 'knot': .514444, 'ft/s': .3048, 'Mach (deniz s.)': 340.29 },
  'Zaman': { sn: 1, ms: .001, dk: 60, sa: 3600, gün: 86400, hafta: 604800, ay: 2629746, yıl: 31556952 },
  'Veri': { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824, bit: .125 },
  'Basınç': { Pa: 1, kPa: 1e3, bar: 1e5, atm: 101325, psi: 6894.757293168, mmHg: 133.322387415, hPa: 100 },
  'Enerji': { J: 1, kJ: 1e3, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6, eV: 1.602176634e-19, BTU: 1055.05585262 },
  'Açı': { derece: 1, radyan: 180 / Math.PI, grad: .9, 'dakika (′)': 1 / 60, 'saniye (″)': 1 / 3600, tur: 360 },
};
const toK = (v, u) => u === 'c' ? v + 273.15 : u === 'f' ? (v - 32) * 5 / 9 + 273.15 : v;
const fromK = (v, u) => u === 'c' ? v - 273.15 : u === 'f' ? (v - 273.15) * 9 / 5 + 32 : v;
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

function resetResults(...outputs) {
  for (const output of outputs) output.set('—');
}
function liveForm(ctx, fields, compute, outEl) {
  const run = () => { try { compute(); } catch (e) { outEl.replaceChildren(note(e.message)); } };
  fields.forEach(f => f.input.addEventListener('input', run)); run(); return run;
}

// Sabit ölçü şemaları, girilen değerlere göre ölçeklenmez.
function dimensionGuide(shape) {
  const circle = ['circle','Daire','Küre'].includes(shape);
  const drawings = {
    sss: ['M25 51L79 6L135 51Z', [['a',118,23],['b',41,23],['c',80,65],['α',46,47],['β',113,47],['γ',79,25]]],
    right: ['M43 6V51H117ZM43 42H52V51', [['a',33,32],['b',80,65],['c',88,22],['α',96,48],['β',50,23]]],
    circle: ['M108 34a28 28 0 1 1-56 0a28 28 0 1 1 56 0M80 34H108', [['r',92,29]]],
    Silindir: ['M43 14a37 9 0 1 0 74 0a37 9 0 1 0-74 0V53a37 9 0 0 0 74 0V14H80', [['r',98,12],['h',127,38]]],
    Koni: ['M40 53L80 5L120 53a40 9 0 1 1-80 0a40 9 0 1 1 80 0H80V5', [['r',97,51],['h',72,37]]]
  };
  const diagram = drawings[circle ? 'circle' : shape];
  if (!diagram) return [];
  const guide = h('div', { 'aria-hidden': 'true' });
  guide.innerHTML = `<svg viewBox="0 0 160 68" width="100%" height="68"><path d="${diagram[0]}" stroke="var(--accent)" stroke-width="2" fill="none"/><g text-anchor="middle" font-size="13" fill="currentColor">${diagram[1].map(([label,x,y]) => `<text x="${x}" y="${y}">${label}</text>`).join('')}</g></svg>`;
  return [guide];
}

export default {
  '04.01': { mount(ctx) { ctx.el.append(...calculator(ctx)); } },   // Hesap makinesi (standart + bilimsel)

  '04.03': { mount(ctx) { // Ticari hesaplayıcı: yüzde, yüzde değişim, indirim, KDV ve kâr marjı bir arada.
    // Search words ("kdv", "indirim", "kâr"…) and the old tools' links open it at the matching tab (startTab).
    const S = ctx.store, TABS = [['pct', 'Yüzde'], ['chg', 'Değişim'], ['disc', 'İndirim'], ['kdv', 'KDV'], ['profit', 'Kâr'], ['fuel', 'Yakıt']];
    let sec = startTab(S, 'sec', 'pct', TABS.map(t => t[0]));
    ctx.currentTab = () => ({tab:sec,label:TABS.find(t=>t[0]===sec)[1]});
    const panes = {};
    const tabs = segmented(TABS, sec, v => { sec = v; S.set('sec', v); showPane(); ctx.fb.tick(); }); tabs.el.classList.add('biz-tabs');
    const showPane = () => { for (const [k, els] of Object.entries(panes)) for (const e of els) e.hidden = k !== sec; };
    const keep = (f, key) => { const v = S.get(key, null); if (v != null) f.value = v; f.input.addEventListener('input', () => S.set(key, f.value)); return f; };

    { // Yüzde
      let mode = S.get('pmode', 'of'); const a = keep(field('A', { value: 20 }), 'pa'), b = keep(field('B', { value: 250 }), 'pb'), out = readout('—', '', 'mid'), ex = note('');
      const labels = { of: ['Yüzde (%)', 'Sayı'], what: ['Parça', 'Bütün'], add: ['Sayı', 'Yüzde (%)'] };
      const seg = select('İşlem',[['of', "Sayının %'si"], ['what', 'Yüzde kaçı'], ['add', '± Yüzde']], mode, v => { mode = v; S.set('pmode', v); relabel(); run(); });
      const relabel = () => { a.el.querySelector('.field-l').textContent = labels[mode][0]; b.el.querySelector('.field-l').textContent = labels[mode][1]; };
      const run = liveForm(ctx, [a, b], () => {
        const A = num(a.value), B = num(b.value); if (!Number.isFinite(A) || !Number.isFinite(B) || (mode === 'what' && B === 0)) { out.set('—'); ex.textContent = ''; return; }
        if (mode === 'of') { out.set(fmtNum(A / 100 * B)); ex.textContent = `${fmt(B)} sayısının %${fmt(A)}'${possessive(fmt(A))}`; }
        if (mode === 'what') { out.set('%' + fmtNum(A / B * 100)); ex.textContent = `${fmt(A)}, ${fmt(B)} sayısının yüzde kaçı`; }
        if (mode === 'add') { out.set(`${fmtNum(A * (1 + B / 100))}  /  ${fmtNum(A * (1 - B / 100))}`); ex.textContent = `${fmt(A)} + %${fmt(B)}  /  ${fmt(A)} − %${fmt(B)}`; }
      }, out.el);
      seg.input.setAttribute('aria-label','Yüzde işlemi');
      seg.input.style.marginBottom='10px';
      relabel(); panes.pct = [card(seg.input, grid(2, a.el, b.el)), card(out.el, ex)];
    }
    { // Yüzde değişim
      const a = keep(field('Eski değer', { value: 80 }), 'ca'), b = keep(field('Yeni değer', { value: 100 }), 'cb'), out = readout('—', '', 'mid'), diff = stat('Fark'), back = stat('Eskiye dönmek için'), ex = note('');
      liveForm(ctx, [a, b], () => {
        const A = num(a.value), B = num(b.value); if (!Number.isFinite(A) || !Number.isFinite(B) || !A) { resetResults(out,diff,back); ex.textContent = ''; return; }
        const c = (B - A) / Math.abs(A) * 100; out.set((c > 0 ? '+' : '') + fmtNum(c) + ' %'); diff.set((B - A > 0 ? '+' : '') + fmtNum(B - A));
        back.set(B ? `${A - B > 0 ? '+' : ''}${fmtNum((A - B) / Math.abs(B) * 100)} %` : '—'); ex.textContent = c > 0 ? 'artış' : c < 0 ? 'azalış' : 'değişim yok';
      }, out.el);
      panes.chg = [card(grid(2, a.el, b.el)), card(label('YÜZDE DEĞİŞİM'), out.el, ex, h('div.spacer'), grid(2, diff.el, back.el), note('%20 artan bir fiyat, eskiye dönmek için %20 değil %16,7 düşmelidir.'))];
    }
    { // İndirim
      const p = keep(field('Etiket fiyatı', { value: 1500 }, '₺'), 'dp'), d = keep(field('İndirim', { value: 30 }, '%'), 'dd'), d2 = keep(field('Ek indirim', { value: 0 }, '%'), 'dd2');
      const fin = readout('—', '₺', 'mid'), save = stat('Kazanç'), eff = stat('Toplam indirim');
      liveForm(ctx, [p, d, d2], () => { const P = num(p.value), D = num(d.value) || 0, D2 = num(d2.value) || 0; if (!Number.isFinite(P)) return resetResults(fin,save,eff);
        const f = P * (1 - D / 100) * (1 - D2 / 100); fin.set(fmtNum(f, 2)); save.set(fmtNum(P - f, 2) + ' ₺'); eff.set('%' + fmtNum((1 - (1 - D / 100) * (1 - D2 / 100)) * 100, 2)); }, fin.el);
      panes.disc = [card(p.el, h('div.spacer'), grid(2, d.el, d2.el)), card(label('ÖDENECEK'), fin.el, h('div.spacer'), grid(2, save.el, eff.el), note('Ek indirim, ilk indirimden sonra kalan tutara uygulanır (zincirleme).'))];
    }
    { // KDV
      let mode = S.get('vat', 'add');
      const amt = keep(field('Tutar', { value: 1000 }, '₺'), 'va'), rate = field('KDV oranı', { value: S.get('rate', 20) }, '%');
      const seg = segmented([['add', 'Hariç → dahil'], ['rem', 'Dahil → hariç']], mode, v => { mode = v; S.set('vat', v); run(); });
      const net = stat('Net (KDV hariç)'), vat = stat('KDV tutarı'), gross = readout('—', '₺', 'mid');
      const run = liveForm(ctx, [amt, rate], () => { const A = num(amt.value), R = num(rate.value) / 100; if (!(A >= 0) || !(R >= 0) || !Number.isFinite(A+R)) return resetResults(net,vat,gross); S.set('rate', num(rate.value)); const n = mode === 'add' ? A : A / (1 + R), g = n * (1 + R); net.set(fmtNum(n, 2) + ' ₺'); vat.set(fmtNum(g - n, 2) + ' ₺'); gross.set(fmtNum(g, 2)); }, gross.el);
      const chips = row(...[1, 10, 20].map(r => btn('%' + r, () => { rate.value = r; run(); }, 'ghost'))); chips.classList.add('chips-row');
      panes.kdv = [card(seg.el, grid(2, amt.el, rate.el), h('div.spacer'), chips), card(label('KDV DAHİL TOPLAM'), gross.el, h('div.spacer'), grid(2, net.el, vat.el), note('Oran kullanıcı girişidir; güncel yasal oranı kendin doğrula. Kısayollar yalnızca kolaylık içindir.'))];
    }
    { // Kâr: from a price, or the price that gives a wanted margin
      let mode = S.get('kmode', 'price');
      const cost = keep(field('Maliyet', { value: 800 }, '₺'), 'kc'), price = keep(field('Satış fiyatı', { value: 1000 }, '₺'), 'kp'), want = keep(field('İstenen kâr marjı', { value: 25 }, '%'), 'kw');
      const big = readout('—', '', 'mid'), cap = h('div.label'), s1 = stat('Kâr'), s2 = stat('Kâr marjı'), s3 = stat('Kâr oranı (maliyete)');
      const seg = segmented([['price', 'Fiyattan'], ['target', 'Hedef marjdan']], mode, v => { mode = v; S.set('kmode', v); lay(); run(); });
      const second = h('div'); const lay = () => second.replaceChildren(mode === 'price' ? price.el : want.el);
      const run = liveForm(ctx, [cost, price, want], () => {
        const C = num(cost.value); let P;
        if (mode === 'price') P = num(price.value); else { const m = num(want.value) / 100; P = m < 1 ? C / (1 - m) : NaN; }
        if (!Number.isFinite(C) || !Number.isFinite(P) || !P) return resetResults(big,s1,s2,s3);
        const k = P - C; cap.textContent = mode === 'price' ? 'KÂR MARJI' : 'SATIŞ FİYATI';
        if (mode === 'price') big.set('%' + fmtNum(k / P * 100)); else big.set(fmtNum(P, 2), '₺');
        s1.set(fmtNum(k, 2) + ' ₺'); s2.set('%' + fmtNum(k / P * 100)); s3.set(C ? '%' + fmtNum(k / C * 100) : '—');
      }, big.el);
      lay(); panes.profit = [card(seg.el, grid(2, cost.el, second)), card(cap, big.el, h('div.spacer'), grid(3, s1.el, s2.el, s3.el), note('Kâr marjı kârın satış fiyatına, kâr oranı (markup) maliyete oranıdır: 800 ₺ maliyet, 1000 ₺ fiyat → marj %20, oran %25.'))];
    }
    { // Yakıt: a trip's fuel cost (shared by the people in the car), or the car's own consumption from a fill-up
      let mode = S.get('fmode', 'trip'), en = S.get('fen', 'l');
      const dist = keep(field('Mesafe', { value: 450 }, 'km'), 'fd'), cons = keep(field('Tüketim', { value: 6.5 }, 'L/100 km'), 'fc'), price = keep(field('Yakıt fiyatı', { value: 45 }, '₺/L'), 'fp'), ppl = keep(field('Kişi', { value: 1, inputmode: 'numeric' }), 'fn');
      const km = keep(field('Gidilen yol', { value: 620 }, 'km'), 'fk'), lit = keep(field('Alınan yakıt', { value: 41 }, 'L'), 'fl');
      let both = S.get('fboth', false);
      const sEn = segmented([['l', 'Benzin · dizel · LPG'], ['e', 'Elektrik']], en, v => { en = v; S.set('fen', v); units(); run(); });
      const sMode = segmented([['trip', 'Yol masrafı'], ['cons', 'Ortalama tüketim']], mode, v => { mode = v; S.set('fmode', v); lay(); run(); });
      const sBoth = segmented([['0', 'Tek yön'], ['1', 'Gidiş-dönüş']], both ? '1' : '0', v => { both = v === '1'; S.set('fboth', both); run(); });
      const big = readout('—', '₺', 'mid'), cap = h('div.label'), s1 = stat(''), s2 = stat(''), s3 = stat(''), ex = note('');
      const u = (f, t) => { const e = f.el.querySelector('.field-u'); if (e) e.textContent = t; };
      const units = () => { const E = en === 'e'; u(cons, E ? 'kWh/100 km' : 'L/100 km'); u(price, E ? '₺/kWh' : '₺/L'); u(lit, E ? 'kWh' : 'L'); lit.el.querySelector('.field-l').textContent = E ? 'Şarj edilen' : 'Alınan yakıt'; };
      const box = h('div'), lay = () => box.replaceChildren(...(mode === 'trip' ? [grid(2, dist.el, cons.el), grid(2, price.el, ppl.el), h('div.spacer'), sBoth.el] : [grid(2, km.el, lit.el), grid(1, price.el)]));
      const run = liveForm(ctx, [dist, cons, price, ppl, km, lit], () => {
        const P = num(price.value), U = en === 'e' ? 'kWh' : 'L';
        if (mode === 'trip') {
          const D = num(dist.value) * (both ? 2 : 1), C = num(cons.value), n = Math.max(1, Math.round(num(ppl.value)) || 1); if (!(D > 0 && C > 0)) { ex.textContent = ''; return resetResults(big,s1,s2,s3); }
          const q = D * C / 100, cost = q * P; cap.textContent = 'YOL MASRAFI'; big.set(Number.isFinite(cost) ? fmtNum(cost, 2) : '—', '₺');
          s1.el.firstChild.textContent = en === 'e' ? 'Enerji' : 'Yakıt'; s1.set(`${fmtNum(q, 1)} ${U}`); s2.el.firstChild.textContent = n > 1 ? 'Kişi başı' : '100 km'; s2.set(!Number.isFinite(cost) ? '—' : n > 1 ? `${fmtNum(cost / n, 2)} ₺` : `${fmtNum(C * P, 0)} ₺`); s3.el.firstChild.textContent = 'Km başına'; s3.set(Number.isFinite(cost) ? `${fmtNum(cost / D, 2)} ₺` : '—');
          ex.textContent = `${fmt(D)} km${both ? ' (gidiş-dönüş)' : ''}, 100 km'de ${fmt(C)} ${U}${n > 1 ? `, ${n} kişi` : ''}.`;
        } else {
          const K = num(km.value), Lq = num(lit.value); if (!(K > 0 && Lq > 0)) { ex.textContent = ''; return resetResults(big,s1,s2,s3); }
          cap.textContent = 'ORTALAMA TÜKETİM'; big.set(fmtNum(Lq / K * 100, 2), `${U}/100 km`);
          s1.el.firstChild.textContent = en === 'e' ? 'Km / kWh' : 'Km / litre'; s1.set(fmtNum(K / Lq, 2)); s2.el.firstChild.textContent = 'Km başına'; s2.set(P > 0 ? `${fmtNum(Lq * P / K, 2)} ₺` : '—'); s3.el.firstChild.textContent = '100 km'; s3.set(P > 0 ? `${fmtNum(Lq * P / K * 100, 0)} ₺` : '—');
          ex.textContent = en === 'e' ? 'Şarjdan sonra gidilen yolu ve sonraki şarjda alınan kWh’i yaz.' : 'Depoyu doldur, sayacı sıfırla; bir sonraki tam doldurmada aldığın litreyi ve gidilen yolu yaz.';
        }
      }, big.el);
      units(); lay(); run();
      panes.fuel = [card(sEn.el, h('div.spacer'), sMode.el, h('div.spacer'), box), card(cap, big.el, ex, h('div.spacer'), grid(3, s1.el, s2.el, s3.el))];
    }
    ctx.el.append(h('div.hub-bar',tabs.el), ...Object.values(panes).flat());
    ctx.hero = h('i');      // no card grows: the panes change under the tabs
    showPane();
  } },

  '04.06': { mount(ctx) { // Birim dönüştürücü
    const S = ctx.store; let cat = S.get('cat', 'Uzunluk');
    const val = field('Değer', { value:S.get('amount', '1') });
    const listEl = h('div.list'), pair = h('div.unit-pair');
    const out = readout('—'), hint = h('small');
    let from, to, result;
    ctx.share = () => Number.isFinite(result) ? {
      value:fmtNum(result), unit:to.value, sub:fmtNum(num(val.value))+' '+from.value
    } : null;
    const output = h('button.unit-result', {type:'button',onclick:() => copy(String(clean(result)))},out.el,hint);
    const swap = btn('⇄', () => {
      const previous = from.value;
      from.value = to.value; to.value = previous; update();
    });
    swap.setAttribute('aria-label','Birimlerin yerini değiştir');
    function update() {
      S.set('from_'+cat,from.value); S.set('to_'+cat,to.value); run();
    }
    function units() {
      const names = Object.keys(UNITS[cat]);
      const source = S.get('from_'+cat,names[0]);
      const dest = S.get('to_'+cat,names.find(u => u !== source));
      from = select('Kaynak',names,source,() => {
        if (from.value === to.value) to.value = S.get('from_'+cat,source);
        update();
      });
      to = select('Hedef',names,dest,() => {
        if (from.value === to.value) from.value = S.get('to_'+cat,dest);
        update();
      });
      pair.replaceChildren(from.el,swap,to.el);
    }
    const catSel = select('Kategori',Object.keys(UNITS),cat,v => { cat=v; S.set('cat',v); units(); run(); });
    function run() {
      const v = num(val.value), table = UNITS[cat], source = table[from.value];
      const convert = k => cat === 'Sıcaklık' ? fromK(toK(v,source),k) : v * source / k;
      result = convert(table[to.value]);
      output.disabled = !Number.isFinite(result);
      listEl.replaceChildren();
      if (output.disabled) { out.set('—',''); hint.textContent='Geçerli bir sayı gir.'; return; }
      out.set(fmtNum(result),to.value);
      hint.textContent = fmtNum(v)+' '+from.value+' · Sonucu kopyala';
      listEl.append(...Object.entries(table).filter(([u]) => u !== from.value && u !== to.value).map(([u,k]) => {
        const r = convert(k);
        return h('button.li.unit-row',{type:'button',onclick:() => copy(String(clean(r)))},h('span.grow',u),h('span.mono',fmtNum(r)));
      }));
    }
    units();
    val.input.addEventListener('input', () => { S.set('amount',val.value); run(); });
    run();
    ctx.el.append(card(grid(2,catSel.el,val.el),pair,output),ctx.extra('Diğer birimler',listEl,note('Sonuca dokunarak kopyala. Ay ve yıl ortalama Gregoryen değerlerdir.')));
  } },

  '04.07': { mount(ctx) { // Oran-orantı
    let inv = false; const a = field('A', { value: 3 }), b = field('B', { value: 4 }), c = field('C', { value: 9 }), out = readout('—', '', 'mid'), ex = note('');
    const seg = segmented([['d', 'Doğru orantı'], ['t', 'Ters orantı']], 'd', v => { inv = v === 't'; run(); });
    out.el.classList.add('ratio-output');
    const run = liveForm(ctx, [a, b, c], () => {
      const [A,B,C] = [a,b,c].map(f => num(f.value));
      const missing = [A,B,C].findIndex(x => !Number.isFinite(x));
      if (missing >= 0 || (inv ? C : A) === 0) {
        out.set('—');
        ex.textContent = missing >= 0 ? 'ABC'[missing]+' alanına sayı gir.' : (inv ? 'C' : 'A')+' sıfır olamaz.';
        return;
      }
      const x = inv ? A * B / C : B * C / A;
      out.set('x = ' + fmtNum(x));
      ex.textContent = inv ? `${fmt(A)} × ${fmt(B)} = ${fmt(C)} × x` : `${fmt(A)} × x = ${fmt(B)} × ${fmt(C)}`;
    }, out.el);
    ctx.el.append(h('div.hub-bar',seg.el), card(grid(3, a.el, b.el, c.el)), card(out.el, ex));
  } },

  '04.08': { mount(ctx) { // Kesir
    const n1 = field('Pay 1', { value: 3 }), d1 = field('Payda 1', { value: 4 }), n2 = field('Pay 2', { value: 5 }), d2 = field('Payda 2', { value: 6 });
    let op = '+'; const seg = segmented([['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']], op, v => { op = v; run(); });
    const out = h('div.center.fraction-result', {role:'status'}), dec = stat('Ondalık'), mix = stat('Tam sayılı');
    let answer;
    ctx.share = () => answer ? {value:answer, rows:[['Ondalık',dec.el.querySelector('.stat-v').textContent],['Tam sayılı',mix.el.querySelector('.stat-v').textContent]]} : null;
    const frac = (n, d) => h('span.frac', h('span', String(n)), h('i', String(d)));
    const run = liveForm(ctx, [n1, d1, n2, d2], () => {
      const invalid = message => { answer = null; out.replaceChildren(message); dec.set('—'); mix.set('—'); };
      const [a,b,c,d] = [n1,d1,n2,d2].map(f => num(f.value));
      if (![a,b,c,d].every(Number.isSafeInteger)) return invalid('Pay ve paydalara tam sayı gir.');
      if (!b || !d) return invalid('Payda sıfır olamaz.');
      let n, m; if (op === '+') { n = a * d + c * b; m = b * d; } else if (op === '-') { n = a * d - c * b; m = b * d; } else if (op === '*') { n = a * c; m = b * d; } else { n = a * d; m = b * c; }
      if (!m) return invalid('Sıfıra bölünemez.');
      if (!Number.isSafeInteger(n) || !Number.isSafeInteger(m)) return invalid('Daha küçük sayılar gir.');
      const g = gcd(n, m) || 1; n /= g; m /= g; if (m < 0) { n = -n; m = -m; }
      answer = m === 1 ? String(n) : n+'/'+m;
      out.replaceChildren(frac(a, b), ` ${seg.value === '*' ? '×' : seg.value === '/' ? '÷' : seg.value === '-' ? '−' : '+'} `, frac(c, d), ' = ', m === 1 ? h('b.mono', String(n)) : frac(n, m));
      dec.set(fmtNum(n / m, 10)); const w = Math.trunc(n / m), r = Math.abs(n % m); mix.set(m === 1 ? String(n) : w ? `${w} ${r}/${m}` : `${n}/${m}`);
    }, out);
    ctx.el.append(card(grid(2, n1.el, d1.el), h('div.spacer'), seg.el, grid(2, n2.el, d2.el)), card(out, grid(2, dec.el, mix.el)));
  } },

  '04.09': { mount(ctx) { // Sayı tabanı
    const S = ctx.store; let base = S.get('base', 10);
    const inp = field('Sayı', { value: '255', inputmode: 'text' }), bs = select('Giriş tabanı', [[2, 'İkilik (2)'], [8, 'Sekizlik (8)'], [10, 'Onluk (10)'], [16, 'Onaltılık (16)'], [36, '36']], base, v => { base = +v; S.set('base', base); run(); });
    const listEl = h('div.list');
    function parseBig(s, b) {
      s = s.trim().toLowerCase().replace(/[_\s]/g, ''); const neg = s.startsWith('-'); if (neg) s = s.slice(1); if (!s) throw new Error('Sayı gir');
      let v = 0n; for (const ch of s) { const d = parseInt(ch, 36); if (Number.isNaN(d) || d >= b) throw new Error(`"${ch}" ${b} tabanında geçersiz`); v = v * BigInt(b) + BigInt(d); }
      return neg ? -v : v;
    }
    function run() {
      try {
        const v = parseBig(inp.value, base);
        const rowB = (n, b) => { const s = v.toString(b).toUpperCase(); return h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(s) }, h('div', { style: { width: '120px', color: 'var(--muted)' } }, n), h('div.grow.mono', { style: { overflowWrap: 'anywhere', fontSize: '16px' } }, b === 2 ? s.replace(/(?=(\d{4})+$)/g, ' ').trim() : s)); };
        listEl.replaceChildren(rowB('İkilik', 2), rowB('Sekizlik', 8), rowB('Onluk', 10), rowB('Onaltılık', 16), rowB('Taban 36', 36), h('p.note', `${v.toString(2).replace('-', '').length} bit`));
      } catch (e) { listEl.replaceChildren(note(e.message)); }
    }
    inp.input.addEventListener('input', run); run();
    ctx.el.append(card(grid(2, inp.el, bs.el)), card(listEl, note('Büyük sayılar için BigInt kullanılır; sınır yok. Satıra dokunarak kopyala.')));
  } },

  '04.10': { mount(ctx) { // Geometri
    let mode = 'sss'; const box = h('div'), out = h('div');
    const seg = segmented([['sss', 'Üçgen (3 kenar)'], ['right', 'Dik üçgen'], ['circle', 'Çember']], mode, v => { mode = v; build(); });
    const deg = r => r * 180 / Math.PI;
    function build() {
      let fs;
      if (mode === 'sss') {
        fs = [field('a', { value: 3 }), field('b', { value: 4 }), field('c', { value: 5 })];
        liveForm(ctx, fs, () => { const [a, b, c] = fs.map(f => num(f.value)); if (!(a + b > c && a + c > b && b + c > a)) { out.replaceChildren(note('Bu kenarlarla üçgen oluşmaz (üçgen eşitsizliği).')); return; } const s = (a + b + c) / 2, A = Math.sqrt(s * (s - a) * (s - b) * (s - c)); const al = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c))), be = deg(Math.acos((a * a + c * c - b * b) / (2 * a * c))); out.replaceChildren(grid(2, stat('Alan (Heron)', fmtNum(A, 6)).el, stat('Çevre', fmtNum(2 * s, 6)).el, stat('α (a karşısı)', fmtNum(al, 4) + '°').el, stat('β', fmtNum(be, 4) + '°').el, stat('γ', fmtNum(180 - al - be, 4) + '°').el, stat('Çevrel çember r', fmtNum(a * b * c / (4 * A), 6)).el)); }, out);
      } else if (mode === 'right') {
        fs = [field('Dik kenar a', { value: 3 }), field('Dik kenar b', { value: 4 })];
        liveForm(ctx, fs, () => { const [a, b] = fs.map(f => num(f.value)); const c = Math.hypot(a, b); out.replaceChildren(grid(2, stat('Hipotenüs c', fmtNum(c, 6)).el, stat('Alan', fmtNum(a * b / 2, 6)).el, stat('α = atan(a/b)', fmtNum(deg(Math.atan2(a, b)), 4) + '°').el, stat('β', fmtNum(deg(Math.atan2(b, a)), 4) + '°').el, stat('Çevre', fmtNum(a + b + c, 6)).el, stat('Yükseklik (c’ye)', fmtNum(a * b / c, 6)).el)); }, out);
      } else {
        fs = [field('Yarıçap r', { value: 5 })];
        liveForm(ctx, fs, () => { const r = num(fs[0].value); out.replaceChildren(grid(2, stat('Çap', fmtNum(2 * r, 6)).el, stat('Çevre 2πr', fmtNum(2 * Math.PI * r, 6)).el, stat('Alan πr²', fmtNum(Math.PI * r * r, 6)).el, stat('Küre hacmi', fmtNum(4 / 3 * Math.PI * r ** 3, 6)).el)); }, out);
      }
      box.replaceChildren(...dimensionGuide(mode), grid(fs.length === 1 ? 1 : fs.length, ...fs.map(f => f.el)));
    }
    build(); ctx.el.append(h('div.hub-bar',seg.el), card(box), card(out));
  } },

  '04.11': { mount(ctx) { // Alan ve hacim
    const SH = {
      'Kare': [['a'], v => [['Alan', v.a ** 2], ['Çevre', 4 * v.a]]],
      'Dikdörtgen': [['a', 'b'], v => [['Alan', v.a * v.b], ['Çevre', 2 * (v.a + v.b)], ['Köşegen', Math.hypot(v.a, v.b)]]],
      'Daire': [['r'], v => [['Alan', Math.PI * v.r ** 2], ['Çevre', 2 * Math.PI * v.r]]],
      'Üçgen': [['taban', 'yükseklik'], v => [['Alan', v['taban'] * v['yükseklik'] / 2]]],
      'Yamuk': [['a', 'c', 'h'], v => [['Alan', (v.a + v.c) / 2 * v.h]]],
      'Elips': [['a', 'b'], v => [['Alan', Math.PI * v.a * v.b], ['Çevre (Ramanujan)', Math.PI * (3 * (v.a + v.b) - Math.sqrt((3 * v.a + v.b) * (v.a + 3 * v.b)))]]],
      'Küp': [['a'], v => [['Hacim', v.a ** 3], ['Yüzey alanı', 6 * v.a ** 2]]],
      'Dikdörtgenler prizması': [['a', 'b', 'c'], v => [['Hacim', v.a * v.b * v.c], ['Yüzey alanı', 2 * (v.a * v.b + v.b * v.c + v.a * v.c)]]],
      'Silindir': [['r', 'h'], v => [['Hacim', Math.PI * v.r ** 2 * v.h], ['Yüzey alanı', 2 * Math.PI * v.r * (v.r + v.h)]]],
      'Küre': [['r'], v => [['Hacim', 4 / 3 * Math.PI * v.r ** 3], ['Yüzey alanı', 4 * Math.PI * v.r ** 2]]],
      'Koni': [['r', 'h'], v => [['Hacim', Math.PI * v.r ** 2 * v.h / 3], ['Yüzey alanı', Math.PI * v.r * (v.r + Math.hypot(v.r, v.h))]]],
      'Kare piramit': [['a', 'h'], v => [['Hacim', v.a ** 2 * v.h / 3], ['Yüzey alanı', v.a ** 2 + 2 * v.a * Math.hypot(v.a / 2, v.h)]]],
    };
    const box = h('div'), out = h('div');
    const sel = select('Şekil', Object.keys(SH), 'Silindir', build);
    function build(name = sel.value) {
      const [keys, fn] = SH[name], fs = keys.map(k => field(k, { value: 2 }));
      box.replaceChildren(...dimensionGuide(name), grid(Math.min(3, keys.length), ...fs.map(f => f.el)));
      liveForm(ctx, fs, () => { const v = Object.fromEntries(keys.map((k, i) => [k, num(fs[i].value)])); out.replaceChildren(grid(2, ...fn(v).map(([l, x]) => stat(l, fmtNum(x, 6)).el))); }, out);
    }
    build(); ctx.el.append(card(sel.el, h('div.spacer'), box), card(out, note('Birimler girdinle aynıdır: uzunluk cm ise alan cm², hacim cm³.')));
  } },

  '04.12': { mount(ctx) { // Denklem çözücü
    let mode = 'quad'; const box = h('div'), out = h('div');
    const seg = segmented([['lin', 'ax+b=0'], ['quad', 'ax²+bx+c=0'], ['sys', '2×2 sistem'], ['fx', 'f(x)=0']], mode, v => { mode = v; build(); });
    const rootsText = arr => arr.map((r, i) => stat(`x${arr.length > 1 ? i + 1 : ''}`, r).el);
    function build() {
      let fs;
      if (mode === 'lin') { fs = [field('a', { value: 2 }), field('b', { value: -8 })]; liveForm(ctx, fs, () => { const [a, b] = fs.map(f => num(f.value)); out.replaceChildren(a === 0 ? note(b === 0 ? 'Sonsuz çözüm' : 'Çözüm yok') : grid(1, ...rootsText([fmtNum(-b / a)]))); }, out); }
      if (mode === 'quad') {
        fs = [field('a', { value: 1 }), field('b', { value: -3 }), field('c', { value: 2 })];
        liveForm(ctx, fs, () => {
          const [a, b, c] = fs.map(f => num(f.value)); if (a === 0) { out.replaceChildren(note('a = 0: doğrusal denklem.'), grid(1, ...rootsText([fmtNum(-c / b)]))); return; }
          const D = b * b - 4 * a * c, v = -b / (2 * a);
          const roots = D > 0 ? [fmtNum((-b + Math.sqrt(D)) / (2 * a)), fmtNum((-b - Math.sqrt(D)) / (2 * a))] : D === 0 ? [fmtNum(-b / (2 * a))] : [`${fmtNum(-b / (2 * a))} + ${fmtNum(Math.sqrt(-D) / (2 * a))}i`, `${fmtNum(-b / (2 * a))} − ${fmtNum(Math.sqrt(-D) / (2 * a))}i`];
          out.replaceChildren(grid(2, ...rootsText(roots), stat('Diskriminant Δ', fmtNum(D)).el, stat('Tepe noktası', `(${fmtNum(v)}, ${fmtNum(a * v * v + b * v + c)})`).el));
        }, out);
      }
      if (mode === 'sys') {
        fs = [field('a₁', { value: 2 }), field('b₁', { value: 1 }), field('c₁', { value: 5 }), field('a₂', { value: 1 }), field('b₂', { value: -1 }), field('c₂', { value: 1 })];
        liveForm(ctx, fs, () => { const [a1, b1, c1, a2, b2, c2] = fs.map(f => num(f.value)), D = a1 * b2 - a2 * b1; out.replaceChildren(D === 0 ? note('Determinant 0: tek çözüm yok (paralel veya çakışık doğrular).') : grid(2, stat('x', fmtNum((c1 * b2 - c2 * b1) / D)).el, stat('y', fmtNum((a1 * c2 - a2 * c1) / D)).el)); }, out);
        box.replaceChildren(note('a₁x + b₁y = c₁ ve a₂x + b₂y = c₂'), grid(3, ...fs.map(f => f.el))); return;
      }
      if (mode === 'fx') {
        fs = [field('f(x)', { value: 'x^3 - 2x - 5', inputmode: 'text' }), field('Aralık başı', { value: -10 }), field('Aralık sonu', { value: 10 })];
        liveForm(ctx, fs, () => {
          const f = compile(fs[0].value), lo = num(fs[1].value), hi = num(fs[2].value), N = 4000, roots = [];
          let px = lo, py = f({ x: lo });
          for (let i = 1; i <= N; i++) { const x = lo + (hi - lo) * i / N, y = f({ x }); if (py === 0) roots.push(px); else if (py * y < 0) { let a = px, b = x, fa = py; for (let k = 0; k < 80; k++) { const m = (a + b) / 2, fm = f({ x: m }); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } roots.push((a + b) / 2); } px = x; py = y; }
          out.replaceChildren(roots.length ? grid(2, ...rootsText(roots.slice(0, 12).map(r => fmtNum(r, 10)))) : note('Bu aralıkta işaret değişimi bulunamadı.'));
        }, out);
        box.replaceChildren(fs[0].el, h('div.spacer'), grid(2, fs[1].el, fs[2].el)); return;
      }
      box.replaceChildren(grid(fs.length, ...fs.map(f => f.el)));
    }
    build(); ctx.el.append(h('div.hub-bar',seg.el), card(box), card(out));
  } },
};
void factorial; void toast;
