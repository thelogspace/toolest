// DesignSystem — shared components. Model-independent: every control takes values + callbacks.
import { tr, locale } from './locale.js';
import { fb } from './feedback.js';
import { openSheet } from './sheet.js';
import { IN_APP } from './version.js';

export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.');
  const el = document.createElement(t || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || (v === false && !(k in el))) continue;
    if (k === 'class') el.className += ' ' + v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list' && k !== 'type' || k === 'value') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids); return el;
}
function append(el, kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k))); }
export const svg = (tag, attrs = {}, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); kids.forEach(k => el.append(k)); return el; };

export const fmt = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '—';
export const fmtFixed = (n, d = 1) => Number.isFinite(n) ? n.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d }) : '—';
export const pad = (n, w = 2) => String(Math.floor(n)).padStart(w, '0');
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const num = v => { if (typeof v === 'number') return v; const s = String(v).trim().replace(/\s/g, ''); return parseFloat(/,\d*$/.test(s) && !/\.\d*,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')); };
export function hms(ms, cs = false) {
  const neg = ms < 0; ms = Math.abs(ms);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100;
  return (neg ? '−' : '') + (h ? `${h}:${pad(m)}` : pad(m)) + `:${pad(s)}` + (cs ? `.${pad(c)}` : '');
}

// ——— Toast ———
let toastT = 0;
// action: { label, run } adds a button (e.g. "Geri al"); the toast then stays a little longer and can be tapped
export function toast(msg, ms = 1800, action = null) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  t.classList.toggle('act', !!action);
  if (action) {
    ms = Math.max(ms, 4500);
    const b = h('button.toast-act', { type: 'button' }, action.label);
    b.onclick = () => { clearTimeout(toastT); t.classList.remove('show', 'act'); action.run(); };
    t.append(b);
  }
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show', 'act'), ms);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Kopyalandı'); fb.select(); return true; }
  catch {
    const area = h('textarea.input', { readOnly:true, value:text, rows:5, 'aria-label':'Kopyalanacak metin' });
    const dialog = h('dialog.manual-copy', { 'aria-label':'Elle kopyala' },
      h('b','Panoya erişilemedi'), h('p.note','Seçili metne basılı tutup Kopyala’yı seç veya Ctrl+C kullan.'),
      area, btn('Kapat', () => dialog.close()));
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    document.body.append(dialog);
    dialog.showModal(); area.focus(); area.select(); return false;
  }
}
// Saving a file. The store app has no downloads folder: there the system share sheet takes it ("Save to Files").
// Resolves to 'shared', 'cancelled' or 'downloaded'.
export async function download(data, name, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (globalThis.ToolestDevice?.save) {
    try { return await globalThis.ToolestDevice.save(blob,name); }
    catch { toast('Dosya kaydedilemedi. Depolama alanını kontrol et.');return 'failed'; }
  }
  if (IN_APP) {
    const f = blob instanceof File && blob.name === name ? blob : new File([blob], name, { type: blob.type || type });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; } }
  }
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

// ——— Layout primitives ———
export const card = (...kids) => h('section.card', ...kids);
export const row = (...kids) => h('div.row', ...kids);
export const grid = (cols, ...kids) => h('div.grid', { style: { '--cols': cols } }, ...kids);
export const label = t => h('div.label', t);
export const note = t => h('p.note', t);
// The native dialog provides modal focus, Escape and screen-reader isolation.
export function ask(message, accept='Devam et') {
  if(document.querySelector('dialog.tool-question[open]'))return Promise.resolve(false);
  return new Promise(resolve=>{
    const dialog=h('dialog.tool-question',{'aria-labelledby':'question-text'});
    const finish=ok=>{dialog.close(ok?'accept':'cancel');};
    const cancel=btn('Vazgeç',()=>finish(false),'ghost');
    dialog.append(h('p',{id:'question-text'},message),row(cancel,btn(accept,()=>finish(true),'primary')));
    const dismiss=()=>finish(false);
    dialog.onclose=()=>{
      window.removeEventListener('popstate',dismiss);
      dialog.remove();
      resolve(dialog.returnValue==='accept');
    };
    document.body.append(dialog);
    window.addEventListener('popstate',dismiss,{once:true});
    dialog.showModal();cancel.focus({preventScroll:true});
  });
}
export function btn(text, onClick, variant = '') {
  return h('button.btn' + (variant ? '.' + variant.split(' ').join('.') : ''), { type: 'button', onclick: e => { fb.select(); onClick && onClick(e); } }, tr(text));
}
// Write text only when it changes: an identical write still dirties layout on every animation frame.
// A merged tool remembers its tab under `key`. The app may leave a one-shot 'tab' hint (an old tool's link, a
// search word like "kdv"); it wins once, is saved as the tool's tab and is cleared.
export function startTab(S, key, def, allowed) {
  const t = S.get('tab', null); if (t != null) S.set('tab', null);
  const ok = v => v != null && (!allowed || allowed.includes(v));
  if (ok(t)) { S.set(key, t); return t; }
  const v = S.get(key, def); return ok(v) ? v : def;
}
export const setText = (node, t) => { t = String(t); if (node.textContent !== t) node.textContent = t; };

// Rolling digits. set(text) slides each changed character in (down when the value grows, up when it
// shrinks); count(from, to, format) runs through the values in between first, so a big jump (flipping
// the hourglass, picking a preset) spins the digits like an odometer instead of snapping.
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function roller(el) {
  let txt = el.textContent || '', job = 0;
  const put = (t, dir = 1, fast = false) => {
    t = String(t); if (t === txt) return;
    const old = txt; txt = t; el.setAttribute('aria-label', t);
    if (reducedMotion() || !old || old.length !== t.length) { el.textContent = t; return; }
    const frag = document.createDocumentFragment();
    for (let i = 0; i < t.length; i++) {
      if (old[i] === t[i]) { frag.append(t[i]); continue; }
      frag.append(h('span.rl' + (dir < 0 ? '.up' : '') + (fast ? '.fast' : ''), { 'aria-hidden': 'true' }, t[i]));
    }
    el.replaceChildren(frag);
  };
  return {
    el,
    set(t, dir) { job++; put(t, dir); },
    count(from, to, format, ms = 750) {
      const my = ++job, t0 = performance.now(), dir = to >= from ? 1 : -1; let last = 0;
      if (reducedMotion() || from === to) { put(format(to), dir); return; }
      // ~16 steps a second: each new digit gets to land before the next one rolls in
      const step = now => { if (my !== job) return;
        const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        if (p >= 1) { put(format(to), dir); return; }
        if (now - last >= 60) { last = now; put(format(from + (to - from) * e), dir, true); }
        requestAnimationFrame(step); };
      requestAnimationFrame(step);
    },
    get text() { return txt; },
  };
}
export function readout(value = '—', unit = '', cls = '') {
  const v = h('span.ro-v', value), u = h('span.ro-u', unit), el = h('div.readout' + (cls ? '.' + cls : ''), v, u);
  return { el, set(val, un) { setText(v, val); if (un != null) setText(u, un); } };
}
export function stat(labelText, value = '—') {
  const v = h('div.stat-v', value); const el = h('div.stat', h('div.stat-l', labelText), v);
  return { el, set: x => { setText(v, x); } };
}

export function field(labelText, attrs = {}, unit) {
  const input = h('input.input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: false, ...attrs });
  const el = h('label.field', h('span.field-l', tr(labelText)), h('span.field-box', input, unit ? h('span.field-u', unit) : null));
  if (input.type === 'text' && input.inputMode !== 'text') scrubNumber(el, input);
  return { el, input, get value() { return input.value; }, set value(v) { input.value = v; }, get num() { return num(input.value); } };
}

// One finger on a number field: slide sideways to change it (a tick per step, faster the further
// you go), tap to type. Vertical movement still scrolls the page.
const NUMERIC = /^\s*[-−]?[\d\s.,]*\d[\d\s.,]*$|^\s*$/;
function scrubNumber(el, input) {
  el.classList.add('scrubbable');
  let g = null, block = 0;
  const int = input.inputMode === 'numeric';
  el.addEventListener('pointerdown', e => {
    if (document.activeElement === input || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const raw = input.value; if (!NUMERIC.test(raw)) return;
    const v = raw.trim() ? num(raw.replace('−', '-')) : 0; if (!Number.isFinite(v)) return;
    const m = raw.match(/[.,](\d+)\s*$/), dec = int ? 0 : Math.min(4, m ? m[1].length : 0);
    g = { x: e.clientX, y: e.clientY, id: e.pointerId, v, dec, comma: raw.includes(','), n: 0, on: false,
      lo: input.min !== '' && Number.isFinite(+input.min) ? +input.min : int ? 0 : -Infinity, hi: input.max !== '' && Number.isFinite(+input.max) ? +input.max : Infinity };
  });
  el.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) { g = null; return; }
      g.on = true; g.x = e.clientX; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('scrubbing'); input.blur(); fb.press();
      return;
    }
    const d = e.clientX - g.x, n = Math.sign(d) * Math.floor((Math.abs(d) / 11) ** 1.3);
    if (n === g.n) return;
    const step = 10 ** -g.dec, val = Math.min(g.hi, Math.max(g.lo, +(g.v + n * step).toFixed(g.dec)));
    const txt = g.dec ? val.toFixed(g.dec) : String(Math.round(val));
    if (txt === input.value) { if ((n > g.n && val >= g.hi) || (n < g.n && val <= g.lo)) fb.limit(); g.n = n; return; }
    g.n = n; input.value = g.comma ? txt.replace('.', ',') : txt;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fb.tick(Math.round(val / step) % 10 === 0);
  });
  const end = () => { if (!g) return; const was = g; g = null; if (!was.on) return; el.classList.remove('scrubbing'); block = performance.now(); fb.release(); input.dispatchEvent(new Event('change', { bubbles: true })); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (performance.now() - block < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
}
// Limit long result lists without truncating a row or trapping touch scrolling.
export function pageResults(ctx,list,limit) {
  let first = 0, count = 1;
  const status = h('span.grow.center',{'aria-live':'polite'});
  const prev = btn('Önceki',()=>{ first=Math.max(0,first-count); draw(); },'ghost');
  const next = btn('Sonraki',()=>{ first+=count; draw(); },'ghost');
  const nav = row(prev,status,next);
  list.after(nav);
  function draw() {
    const items = [...list.children];
    count = Math.max(1,limit - (innerHeight<660 ? 2 : 0) + Math.floor(Math.max(0,innerHeight-780)/110));
    first = Math.floor(Math.min(first,Math.max(0,items.length-1))/count)*count;
    items.forEach((item,i)=>item.hidden=i<first || i>=first+count);
    nav.hidden = items.length<=count;
    prev.disabled = !first;
    next.disabled = first+count>=items.length;
    status.textContent = (first+1)+'–'+Math.min(first+count,items.length)+' / '+items.length;
  }
  const observer = new MutationObserver(draw);
  observer.observe(list,{childList:true});
  window.addEventListener('resize',draw);
  ctx.cleanup(()=>{observer.disconnect();window.removeEventListener('resize',draw);});
  draw();
}

export function select(labelText, options, value, onChange) {
  const s = h('select.input', { onchange: () => onChange && onChange(s.value) }, options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: String(v) === String(value) }, tr(t)); }));
  const el = h('label.field', h('span.field-l', tr(labelText)), h('span.field-box', s));
  return { el, input: s, get value() { return s.value; }, set value(v) { s.value = v; } };
}
export function textarea(attrs = {}) { return h('textarea.input.area', { spellcheck: false, ...attrs }); }

// Segmented control with a sliding thumb. One finger: tap an option, or press and slide across.
export function segmented(options, value, onChange) {
  const thumb = h('i.seg-thumb', { 'aria-hidden': 'true' });
  const el = h('div.seg', { role: 'radiogroup', 'aria-label':options.map(x=>tr(Array.isArray(x)?x[1]:x)).filter(x=>typeof x==='string').join(' · ')||'Seçenekler' }, thumb);
  const btns = [];
  const place = () => {
    const b = btns.find(x => x.dataset.v === String(value)); if (!b || !b.offsetWidth) return;
    thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = `translateX(${b.offsetLeft - 3}px)`;
  };
  const set = v => { value = v; btns.forEach(b => {const checked=b.dataset.v===String(v);b.setAttribute('aria-checked',checked);b.tabIndex=checked?0:-1;}); place(); };
  options.forEach(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; const b = h('button', { type: 'button', role: 'radio', 'data-v': v, 'aria-label': typeof t === 'string' ? tr(t) : null }, tr(t)); btns.push(b); el.append(b); });
  let drag = null;
  const at = (x,y) => btns.find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y>=r.top && y<=r.bottom; });
  el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; drag = { start: value, moved: false }; el.setPointerCapture(e.pointerId); el.classList.add('pressing'); if (b.dataset.v !== String(value)) { set(b.dataset.v); fb.tick(); } });
  el.addEventListener('pointermove', e => { if (!drag) return; const b = at(e.clientX,e.clientY); if (b && b.dataset.v !== String(value)) { drag.moved = true; set(b.dataset.v); fb.tick(); } });
  const end = () => { if (!drag) return; const d = drag; drag = null; el.classList.remove('pressing'); if (String(d.start) !== String(value)) { const o = options.map(x => Array.isArray(x) ? x[0] : x).find(x => String(x) === String(value)); onChange && onChange(o ?? value); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (e.detail !== 0) return; const b = e.target.closest('button'); if (b && b.dataset.v !== String(value)) { set(b.dataset.v); fb.tick(); onChange && onChange(options.map(x => Array.isArray(x) ? x[0] : x).find(x => String(x) === b.dataset.v)); } });
  el.addEventListener('keydown', e => { const i = btns.findIndex(b => b.dataset.v === String(value)), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && btns[i + d]) { e.preventDefault(); set(btns[i + d].dataset.v); fb.tick(); onChange && onChange(options.map(x => Array.isArray(x) ? x[0] : x)[i + d]); btns[i + d].focus(); } });
  new ResizeObserver(() => { thumb.classList.add('instant'); place(); requestAnimationFrame(() => thumb.classList.remove('instant')); }).observe(el);
  set(value); return { el, set, get value() { return value; } };
}
export function toggle(labelText, checked, onChange) {
  const input = h('input', { type: 'checkbox', checked, onchange: () => { fb.tick(true); onChange && onChange(input.checked); } });
  const el = h('label.switch', h('span.switch-l', tr(labelText)), input, h('span.switch-track', h('span.switch-knob')));
  return { el, input, get checked() { return input.checked; }, set checked(v) { input.checked = v; } };
}

// Scrubber: a wide pill you drag anywhere with one finger. Relative drag (no jumps), detent ticks,
// rubber-band stretch at the ends. o: { label, min, max, step, value, format, onInput, onChange, ticks }
export function scrubber(o) {
  const opt = { min: 0, max: 1, step: .01, value: 0, ticks: 10, format: v => Math.round(v * 100) + '%', ...o };
  const fill = h('i.scrub-fill'), val = h('span.scrub-v'), lab = h('span.scrub-l', opt.label || '');
  const el = h('div.scrub', { role: 'slider', tabindex: 0, 'aria-label': opt.label || '', 'aria-valuemin': opt.min, 'aria-valuemax': opt.max }, fill, h('span.scrub-row', lab, val));
  let value = opt.value, drag = null;
  const span = opt.max - opt.min, fr = v => (v - opt.min) / span;
  const render = () => { fill.style.transform = `scaleX(${Math.max(.0001, fr(value))})`; val.textContent = opt.format(value); el.setAttribute('aria-valuenow', value); el.setAttribute('aria-valuetext', opt.format(value)); };
  const tickIdx = v => Math.round(fr(v) * opt.ticks);
  function setV(v, user) {
    const q = Math.min(opt.max, Math.max(opt.min, Math.round((v - opt.min) / opt.step) * opt.step + opt.min)), nv = +q.toFixed(6);
    if (nv === value) return;
    const before = tickIdx(value); value = nv; render();
    if (user) { const ti = tickIdx(value); if (ti !== before) fb.tick(ti === 0 || ti === opt.ticks); }
    opt.onInput && opt.onInput(value);
  }
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); drag = { x: e.clientX, v: value, w: el.getBoundingClientRect().width, start: value, hit: false }; el.classList.add('active'); });
  el.addEventListener('pointermove', e => {
    if (!drag) return;
    const raw = drag.v + (e.clientX - drag.x) / drag.w * span * 1.08;
    const over = raw < opt.min ? raw - opt.min : raw > opt.max ? raw - opt.max : 0;
    if (over) { if (!drag.hit) { fb.limit(); drag.hit = true; } const s = Math.min(.06, Math.log1p(Math.abs(over) / span * 6) * .035); el.style.transformOrigin = over < 0 ? 'right center' : 'left center'; el.style.transform = `scaleX(${1 + s}) scaleY(${1 - s * .6})`; }
    else { drag.hit = false; el.style.transform = ''; }
    setV(raw, true);
  });
  const end = () => { if (!drag) return; const d = drag; drag = null; el.classList.remove('active'); el.style.transform = ''; if (d.start !== value) opt.onChange && opt.onChange(value); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); setV(value + k * span / opt.ticks, true); opt.onChange && opt.onChange(value); } });
  render();
  return { el, get value() { return value; }, set(v) { value = v; render(); } };
}

// Colour strip: drag a finger along it, the swatch under the finger grows (dock-style) and snaps.
export function swatches(colors, value, onChange, { auto = null } = {}) {
  const items = (auto ? [[null, auto]] : []).concat(colors.map(c => [c, c]));
  const el = h('div.swatches', { role: 'radiogroup' });
  const btns = items.map(([v, c]) => h('button.sw', { type: 'button', role: 'radio', 'aria-label': v || 'Otomatik', 'data-v': v ?? '', style: { '--c': c }, class: v ? '' : 'auto' }));
  el.append(...btns);
  let cur = value ?? '', drag = false;
  const mark = () => btns.forEach(b => b.setAttribute('aria-checked', b.dataset.v === cur));
  const mag = x => btns.forEach(b => { const r = b.getBoundingClientRect(), d = x == null ? 99 : Math.abs(x - (r.left + r.width / 2)) / r.width; b.style.setProperty('--m', x == null ? 0 : Math.max(0, 1 - d / 2.2)); });
  const pick = x => { const b = btns.find(b => { const r = b.getBoundingClientRect(); return x >= r.left - 3 && x <= r.right + 3; }); if (b && b.dataset.v !== cur) { cur = b.dataset.v; mark(); fb.tick(); onChange && onChange(cur || null); } };
  el.addEventListener('pointerdown', e => { drag = true; el.setPointerCapture(e.pointerId); mag(e.clientX); pick(e.clientX); });
  el.addEventListener('pointermove', e => { if (drag) { mag(e.clientX); pick(e.clientX); } });
  const end = () => { drag = false; mag(null); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  mark();
  return { el, set(v) { cur = v ?? ''; mark(); } };
}

// Press and hold to confirm. Progress fills; letting go early springs back.
export function holdButton(text, onDone, { ms = 900, variant = 'danger' } = {}) {
  const fill = h('i.hold-fill'), el = h('button.btn.hold.' + variant, { type: 'button' }, fill, h('span', text));
  let t0 = 0, raf = 0, done = false;
  const step = () => { const p = Math.min(1, (performance.now() - t0) / ms); fill.style.transform = `scaleX(${p})`; if (p >= 1) { done = true; el.classList.remove('holding'); fb.success(); onDone && onDone(); setTimeout(() => { fill.style.transform = 'scaleX(0)'; }, 500); return; } if (Math.floor(p * 6) !== Math.floor((p - .016) * 6)) fb.tick(); raf = requestAnimationFrame(step); };
  el.addEventListener('pointerdown', () => { done = false; t0 = performance.now(); el.classList.add('holding'); fb.press(); raf = requestAnimationFrame(step); });
  const cancel = () => { cancelAnimationFrame(raf); el.classList.remove('holding'); if (!done) fill.style.transform = 'scaleX(0)'; };
  el.addEventListener('pointerup', cancel); el.addEventListener('pointerleave', cancel); el.addEventListener('pointercancel', cancel);
  return el;
}

// ——— Rotary knob ———
// atan2 angle, unwrap across ±π, accumulate delta, one detent per step, min/max clamp, centre dead-zone.
export function knob(o) {
  const opt = { min: 0, max: 100, step: 1, value: 0, size: 230, sweep: 270, perRev: null, major: 5, label: '', format: v => fmt(v), ...o };
  const N = 60, el = h('div.knob', { role: 'slider', tabindex: 0, 'aria-label': opt.label || 'Kadran', style: { '--size': opt.size + 'px' } });
  const ticks = svg('svg', { class: 'knob-ticks', viewBox: '-110 -110 220 220' });
  const tickEls = [];
  const sweepRad = (opt.sweep === 360 ? 360 : opt.sweep) * Math.PI / 180, start = -Math.PI / 2 - sweepRad / 2;
  for (let i = 0; i <= (opt.sweep === 360 ? N - 1 : N); i++) {
    const a = start + sweepRad * i / N, big = i % 5 === 0, r0 = big ? 92 : 96;
    const l = svg('line', { x1: Math.cos(a) * r0, y1: Math.sin(a) * r0, x2: Math.cos(a) * 104, y2: Math.sin(a) * 104, class: big ? 'big' : '' });
    ticks.append(l); tickEls.push(l);
  }
  const mark = h('div.knob-mark'), cap = h('div.knob-cap', mark);
  const vEl = h('span'), sub = h('small', opt.label), val = h('button.knob-value', { type: 'button', 'aria-label': 'Sayısal giriş' }, vEl, sub);
  el.append(ticks, cap, val);
  let value = opt.value, angle = 0, limitHit = false, accum = 0, custom = false;
  const tail = h('i.knob-cs');
  const frac = () => (value - opt.min) / (opt.max - opt.min);
  function render(v = value) {
    const fr = (v - opt.min) / (opt.max - opt.min);
    if (opt.perRev) angle = (v - opt.min) / opt.perRev * 2 * Math.PI;
    else angle = -sweepRad / 2 + fr * sweepRad;
    cap.style.transform = `rotate(${angle}rad)`;
    const f = opt.perRev ? ((v - opt.min) % opt.perRev) / opt.perRev : fr;
    const on = Math.round(f * (tickEls.length - (opt.sweep === 360 ? 0 : 1)));
    tickEls.forEach((t, i) => t.classList.toggle('on', opt.perRev ? i === on : i <= on && v > opt.min));
    if (!custom) vEl.textContent = opt.format(v);
    el.setAttribute('aria-valuenow', value); el.setAttribute('aria-valuetext', opt.format(value));
  }
  el.setAttribute('aria-valuemin', opt.min); el.setAttribute('aria-valuemax', opt.max);
  function setValue(v, user) {
    const q = Math.round(v / opt.step) * opt.step, c = Math.min(opt.max, Math.max(opt.min, q));
    if (c !== q) { if (user && !limitHit) { fb.limit(); el.classList.add('limit'); setTimeout(() => el.classList.remove('limit'), 160); } limitHit = true; } else limitHit = false;
    const nv = +c.toFixed(10);
    if (nv !== value) {
      const prev = value; value = nv;
      if (user) { const steps = Math.round(value / opt.step); fb.tick(opt.major && steps % opt.major === 0); }
      render(); opt.onChange && opt.onChange(value, prev);
    }
  }
  let last = null;
  const center = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.knob-value') && e.detail >= 2) return;
    el.setPointerCapture(e.pointerId); const [cx, cy] = center(); last = Math.atan2(e.clientY - cy, e.clientX - cx); accum = 0; el.classList.add('active'); opt.onStart && opt.onStart();
  });
  el.addEventListener('pointermove', e => {
    if (last === null) return; const [cx, cy] = center();
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 12) return; // dead zone
    const a = Math.atan2(e.clientY - cy, e.clientX - cx); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a;
    const perRad = opt.perRev ? opt.perRev / (2 * Math.PI) : (opt.max - opt.min) / sweepRad;
    accum += d * perRad;
    if (Math.abs(accum) >= opt.step * .999) { const n = Math.trunc(accum / opt.step); accum -= n * opt.step; setValue(value + n * opt.step, true); }
  });
  const end = () => { if (last === null) return; last = null; el.classList.remove('active'); opt.onEnd && opt.onEnd(value); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => {
    const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (k) { e.preventDefault(); setValue(value + k * opt.step, true); opt.onEnd && opt.onEnd(value); }
  });
  val.addEventListener('dblclick', () => {
    const inp = h('input.knob-input', { type: 'number', inputmode: 'decimal', value, step: opt.step, min: opt.min, max: opt.max });
    val.replaceWith(inp); inp.focus(); inp.select();
    const done = () => { const v = parseFloat(inp.value); inp.replaceWith(val); if (Number.isFinite(v)) { setValue(v, false); fb.select(); opt.onEnd && opt.onEnd(value); } };
    inp.addEventListener('blur', done); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  });
  render();
  return { el, get value() { return value; }, set(v) { setValue(v, false); }, setLabel(t) { setText(sub, t); }, setDisplay(t, cs) {
    // t, with an optional small tail (centiseconds); null gives the display back to the dial's own value
    if (t == null) { custom = false; render(); return; }
    custom = cs != null;
    if (!custom) { setText(vEl, t); return; }
    const head = vEl.firstChild;
    if (!head || head.nodeType !== 3 || head.data !== t || !tail.isConnected) vEl.replaceChildren(t, tail);
    setText(tail, cs);
  }, refresh: () => render(), show: v => render(v), lock(on) { el.classList.toggle('locked', on); } };
}

// ——— Analog gauge ———
export function gauge(o) {
  // value NaN (the default): nothing measured yet — the dial shows “—” and the needle rests, dimmed, at the start
  const opt = { min: 0, max: 100, value: NaN, label: '', unit: '', ticks: 10, sweep: 240, format: v => fmt(v, 1), ...o };
  const sw = opt.sweep * Math.PI / 180, a0 = Math.PI / 2 + (2 * Math.PI - sw) / 2;
  const s = svg('svg', { viewBox: '-120 -120 240 200', class: 'gauge' });
  const arcPath = (r, f0, f1) => { const A = a0 + sw * f0, B = a0 + sw * f1; return `M ${Math.cos(A) * r} ${Math.sin(A) * r} A ${r} ${r} 0 ${(B - A) > Math.PI ? 1 : 0} 1 ${Math.cos(B) * r} ${Math.sin(B) * r}`; };
  s.append(svg('path', { d: arcPath(100, 0, 1), class: 'g-track' }));
  const fill = svg('path', { d: arcPath(100, 0, .001), class: 'g-fill' }); s.append(fill);
  for (let i = 0; i <= opt.ticks * 5; i++) {
    const A = a0 + sw * i / (opt.ticks * 5), big = i % 5 === 0;
    s.append(svg('line', { x1: Math.cos(A) * (big ? 80 : 86), y1: Math.sin(A) * (big ? 80 : 86), x2: Math.cos(A) * 92, y2: Math.sin(A) * 92, class: big ? 'g-tick big' : 'g-tick' }));
    if (big) { const t = svg('text', { x: Math.cos(A) * 66, y: Math.sin(A) * 66 + 4, class: 'g-num' }); t.textContent = fmt(opt.min + (opt.max - opt.min) * i / (opt.ticks * 5), 1); s.append(t); }
  }
  const needle = svg('g', { class: 'g-needle' }, svg('line', { x1: 0, y1: 0, x2: 0, y2: -84 }), svg('circle', { r: 7 }));
  s.append(needle);
  const vt = svg('text', { x: 0, y: 46, class: 'g-val' }), ut = svg('text', { x: 0, y: 64, class: 'g-unit' }); ut.textContent = opt.unit; s.append(vt, ut);
  const el = h('div.gauge-wrap', s, opt.label ? h('div.label.center', opt.label) : null);
  function set(v) {
    const ok = Number.isFinite(v), f = ok ? Math.min(1, Math.max(0, (v - opt.min) / (opt.max - opt.min))) : 0;
    s.classList.toggle('idle', !ok);
    // with nothing measured the needle rests at zero when the scale runs through it (−90…90), else at the start
    const rest = opt.min < 0 && opt.max > 0 ? -opt.min / (opt.max - opt.min) : 0, ang = (a0 + sw * (ok ? f : rest)) * 180 / Math.PI + 90;
    needle.style.transform = `rotate(${ang}deg)`; fill.setAttribute('d', arcPath(100, 0, Math.max(.001, f)));
    setText(vt, Number.isFinite(v) ? opt.format(v) : '—');
  }
  set(opt.value);
  return { el, set, setUnit: u => { ut.textContent = u; } };
}

// ——— canvas helper ———
// The backing store follows the layout size (clientWidth/Height), never the on-screen rect: a tool is
// measured while it is still growing out of its cube (scaled down), and a rect would leave it blurry.
export function canvasBox(ctx, aspect = .75, cls = '', maxDpr = 2) {
  const c = h('canvas.cv' + (cls ? '.' + cls : '')), wrap = h('div.cv-wrap', { style: { aspectRatio: String(1 / aspect) } }, c);
  const st = { c, wrap, g: c.getContext('2d'), w: 0, h: 0, dpr: 1 };
  const fit = () => { const w = wrap.clientWidth, hh = wrap.clientHeight; if (!w || !hh) return; const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    if (st.w === w && st.h === hh && st.dpr === dpr) return;
    st.w = w; st.h = hh; st.dpr = dpr; c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(hh * dpr)); st.g.setTransform(dpr, 0, 0, dpr, 0, 0); st.onResize && st.onResize(); };
  const ro = new ResizeObserver(fit); ro.observe(wrap); ctx.cleanup(() => ro.disconnect());
  requestAnimationFrame(fit);
  return st;
}

// ——— capability / permission gate ———
// Measurement info, the same in every measuring tool: where the value comes from, its unit, whether the
// device has the sensor, the calibration, the uncertainty and when the value last changed. One line on the
// page (source · unit · uncertainty, then the age); a tap opens all six. set({...}) updates the fields,
// stamp() marks a fresh reading (cheap enough to call every frame); stamp(time) a reading made earlier.
const MI_ROWS = [['src', 'Veri kaynağı'], ['unit', 'Ölçüm birimi'], ['sensor', 'Sensör desteği'], ['cal', 'Kalibrasyon'], ['acc', 'Hassasiyet / belirsizlik']];
export function measInfo(ctx, o = {}) {
  const st = { src: '', unit: '', sensor: '', cal: '', acc: '', short: null, ...o }; let t = 0, live = false;
  const txt = h('span.mi-t'), age = h('span.mi-a');
  const el = h('button.mi', { type: 'button', 'aria-label': 'Ölçüm bilgisi' }, h('i.mi-dot', { 'aria-hidden': 'true' }), txt, age);
  const ago = () => { if (!t) return st.empty || 'bekleniyor'; const s = (Date.now() - t) / 1000;
    return s < 2 ? (st.fresh || 'canlı') : s < 60 ? `${Math.floor(s)} sn önce` : s < 3600 ? `${Math.floor(s / 60)} dk önce` : new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
  const when = () => t ? `${new Date(t).toLocaleTimeString('tr-TR')} · ${ago()}` : 'Henüz ölçüm yok';
  let sheetAge = null;
  let readings=[], unit='', reference=null, source='';
  function sample(value,u,src=st.src,interval=100) {
    if (!Number.isFinite(value)) return;
    if (unit!==u || source!==src) { readings=[]; reference=null; unit=u; source=src; }
    const at = Date.now();
    if (readings.length && at-readings.at(-1).at<interval) return;
    if (readings.length>=1200) readings.splice(0,100);
    readings.push({at,value});
  }
  function historySection(sheet) {
    const box = h('div.group'), rows = readings.slice();
    const log = ctx.store.get('measurementLog',[]);
    if (!rows.length && !log.length) return;
    sheet.body.append(box);
    const last=rows.at(-1), u=unit, src=source;
    const format = v=>fmt(v,3);
    function render() {
      box.replaceChildren();
      if (last) {
        const values=rows.map(r=>r.value);
        const summary={at:last.at,unit:u,src,min:Math.min(...values),max:Math.max(...values),
          avg:values.reduce((sum,v)=>sum+v,0)/values.length};
        const previous=log.find(x=>x.unit===u && x.src===src && x.at!==last.at);
        box.append(h('b',rows.length+' örnek · '+u),h('small',src),
          h('p.note','Min '+format(summary.min)+' · Ort '+format(summary.avg)+' · Maks '+format(summary.max)),
          h('p.note',previous ? 'Önceki ortalamadan fark '+format(summary.avg-previous.avg)+' '+u : 'Son örnekler · Bilgi ekranını açtığın andaki değerler'),
          row(btn('Özeti kaydet',()=>{
            if (log.some(x=>x.at===last.at)) return toast('Bu ölçüm kayıtlı');
            log.unshift(summary); log.splice(20); ctx.store.set('measurementLog',log); render();
          }),btn('CSV indir',()=>download('Zaman;Değer;Birim;Kaynak\n'+rows.map(r=>[new Date(r.at).toISOString(),r.value,u,src.replace(/[;\n]/g,' ')].join(';')).join('\n'),'olcum.csv','text/csv'))),
          btn(reference==null?'Son değeri referans al':'Referansı kaldır · Δ '+format(last.value-reference)+' '+u,()=>{
            reference=reference==null ? last.value : null; render();
          },'ghost'));
      }
      if (log.length) box.append(h('b','Kayıtlar · Ortalama'),...log.map(x=>h('div.li',new Date(x.at).toLocaleString(locale)+' · '+format(x.avg)+' '+x.unit)),
        btn('Ölçüm geçmişini temizle',async()=>{if(await ask('Bu aracın ölçüm geçmişi silinsin mi?')){log.length=0;ctx.store.set('measurementLog',[]);render();}},'danger'));
    }
    render();
  }
  const paint = () => { live = !!t && Date.now() - t < 2000; el.classList.toggle('live', live);
    setText(txt, st.short || [st.src, st.unit, st.acc].filter(Boolean).join(' · ')); setText(age, ago());
    if (sheetAge && sheetAge.isConnected) setText(sheetAge, when()); };
  el.addEventListener('click', () => {
    const o = { title: 'Ölçüm bilgisi', detent: 'half' }, s = ctx.sheet ? ctx.sheet(o) : openSheet(o); sheetAge = h('dd', when());
    s.body.append(h('dl.mi-dl', ...MI_ROWS.flatMap(([k, l]) => [h('dt', l), h('dd', st[k] || '—')]), h('dt', 'Son güncelleme'), sheetAge));
    historySection(s);
    st.actions?.(s.body);
    fb.tick && fb.tick();
  });
  ctx.every(paint, 1000); paint();
  return { el, sample, reset() { t=0; readings=[]; reference=null; paint(); }, set(p) { Object.assign(st, p); paint(); }, warn(on) { el.classList.toggle('warn', !!on); }, stamp(at) { t = at || Date.now(); if (el.classList.contains('warn')) el.classList.remove('warn'); if (!live || at) paint(); } };
}

// A permission dialog can outlive its tool. Invalidate the request before teardown.
export const torch = {
  on:false, running:false, generation:0, timer:0,
  publish(on) {
    this.on=on;
    window.dispatchEvent(new Event('toolest:light'));
  },
  stop() {
    this.generation++;
    clearTimeout(this.timer);
    const needed=this.running || this.on;
    this.running=false;
    if (needed) globalThis.ToolestDevice?.torch(false).catch(()=>toast('Fener kapatılamadı'));
    this.publish(false);
  },
  async start(mode='steady') {
    const native=globalThis.ToolestDevice;
    if (!native?.torch || document.hidden) throw Error('Fener için telefon uygulaması gerekiyor.');
    const id=++this.generation;
    const delays=mode==='sos' ? [...'...---...'].flatMap(c=>[c==='.'?200:600,200]) : [350,350];
    if (mode==='sos') delays[delays.length-1]=1800;
    this.running=true;
    const step=async i=>{
      if (id!==this.generation || document.hidden) return;
      try {
        const enabled=await native.torch(i%2===0);
        if (id!==this.generation || document.hidden) {
          if (!this.running && enabled) await native.torch(false);
          return;
        }
        this.publish(enabled);
        if(mode!=='steady') this.timer=setTimeout(()=>step((i+1)%delays.length),delays[i]);
      } catch(e) {
        if(id!==this.generation) return;
        this.stop();
        if(i===0) throw e;
        toast('Fener durduruldu');
      }
    };
    await step(0);
  }
};
window.addEventListener('pagehide',()=>torch.stop());
window.addEventListener('toolest:pause',()=>torch.stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden)torch.stop();});
export function mediaSession(ctx, onStop) {
  let serial=0, current=null, closed=false;
  function stop() {
    serial++;
    current?.getTracks().forEach(t=>t.stop());
    current=null;
    onStop?.();
  }
  const hide=()=>{ if (document.hidden) stop(); };
  ctx.listen(document,'visibilitychange',hide);
  ctx.listen(window,'pagehide',stop);
  ctx.listen(window,'toolest:pause',stop);
  ctx.cleanup(()=>{closed=true;stop();});
  return {
    stop,
    async acquire(options) {
      if (closed || document.hidden) throw new DOMException('Kapalı','AbortError');
      const request=++serial;
      const stream=await navigator.mediaDevices.getUserMedia(options);
      if (closed || document.hidden || request!==serial) {
        stream.getTracks().forEach(t=>t.stop());
        throw new DOMException('Kapalı','AbortError');
      }
      current?.getTracks().forEach(t=>t.stop());
      current=stream;
      for(const t of stream.getTracks()) t.addEventListener?.('ended',()=>{if(current===stream)stop();},{once:true});
      return stream;
    }
  };
}

export function permissionHelp(kind) {
  return globalThis.ToolestDevice?.settings
    ? kind+' izni kapalı. Ayarlar’dan izin verip tekrar deneyebilirsin.'
    : kind+' izni kapalı. Site izinlerinden erişimi açıp tekrar dene.';
}
export function settingsButton() {
  return btn('Ayarları aç',()=>globalThis.ToolestDevice?.settings().catch(()=>toast('Telefon ayarlarından Toolest’i aç')),'ghost');
}

export function gate({ title, text, button = 'Başlat', run, unsupported, auto = false, kind = title }) {
  const msg = h('p.note');
  const start = async () => {
    if (b.disabled || !el.isConnected || document.hidden) return;
    b.disabled=true; msg.textContent='';
    try { await run(); el.hidden=true; }
    catch(e) {
      if (!el.isConnected || e.name==='AbortError') return;
      const denied=e.name==='NotAllowedError' || e.name==='PermissionDeniedError';
      msg.textContent=denied ? permissionHelp(kind) : errorText(e);
      if (denied && globalThis.ToolestDevice?.settings) msg.append(settingsButton());
      fb.error();
    } finally { b.disabled=false; }
  };
  const b = btn(button, start, 'primary');
  const el = h('section.card.gate', h('h3', title), h('p', text), unsupported ? h('p.note.warn', unsupported) : b, msg);
  // starts when the card is actually on screen (a tool's page can be built before it is shown). Not a simulated
  // click: the tool view drops clicks for a moment after it opens, so the tap that opened it cannot press anything.
  if (auto && !unsupported && window.IntersectionObserver) {
    const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); start(); });
    io.observe(el);
  }
  return el;
}
export function errorText(e) {
  if(e?.code===1 || e?.code==='OS-PLUG-GLOC-0003') return permissionHelp('Konum');
  const n = e && (e.name || '');
  if (n === 'NotAllowedError' || n === 'PermissionDeniedError') return 'İzin verilmedi. Erişimi ayarlardan açıp tekrar deneyebilirsin.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Gerekli donanım bulunamadı.';
  if (n === 'NotReadableError') return 'Donanım başka bir uygulama tarafından kullanılıyor.';
  if (e?.code === 3) return 'Konum zaman aşımına uğradı. Açık alanda tekrar dene.';
  if (e?.code === 2) return 'Konum belirlenemedi.';
  return (e && e.message) || 'Beklenmeyen hata.';
}
export const secure = () => window.isSecureContext;
const injected = new Set();
// An ✕ that empties a search field (Android shows no built-in one); hidden while the field is empty.
// ✕ beside a search field: shown while the field is in use; it empties the field and closes the keyboard
export function clearButton(input, onClear) {
  const b = h('button.clear-x', { type: 'button', 'aria-label': 'Aramayı temizle ve klavyeyi kapat', tabindex: -1 }, h('span', { 'aria-hidden': 'true' }, '✕'));
  const sync = () => { b.hidden = !input.value && document.activeElement !== input; };
  b.addEventListener('pointerdown', e => e.preventDefault()); // the field keeps focus until the tap lands
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.blur(); sync(); fb.tick && fb.tick(); onClear && onClear(); });
  input.addEventListener('input', sync); input.addEventListener('focus', sync); input.addEventListener('blur', sync); sync();
  return b;
}
export function css(id, text) { if (injected.has(id)) return; injected.add(id); document.head.append(h('style', { 'data-tool': id }, text)); }
export function list(items) { return h('div.list', items); }
export function li(main, sub, right) { return h('div.li', h('div.grow', h('div', main), sub ? h('small', sub) : null), right ?? null); }

// iOS needs explicit permission for motion/orientation, on a user gesture. The tap that opens a sensor tool
// asks right away (primeMotion), so the tool starts its sensors on arrival without a button of its own.
let motionAsk = null;
export function primeMotion() {
  const D = window.DeviceOrientationEvent, M = window.DeviceMotionEvent;
  if (!D || typeof D.requestPermission !== 'function' || motionAsk) return;
  try {
    motionAsk = D.requestPermission().then(r => r === 'granted' && M && typeof M.requestPermission === 'function' ? M.requestPermission() : r);
    motionAsk.then(r => { if (r !== 'granted') motionAsk = null; }, () => { motionAsk = null; });
  } catch { motionAsk = null; }
}
export async function requestMotion() {
  const D = window.DeviceOrientationEvent, M = window.DeviceMotionEvent;
  if (!D && !M) throw new Error('Bu cihaz/tarayıcı hareket sensörlerini desteklemiyor.');
  if (motionAsk) { try { if (await motionAsk === 'granted') return; } catch {} }
  if (D && typeof D.requestPermission === 'function') { const r = await D.requestPermission(); if (r !== 'granted') throw Object.assign(new Error('denied'), { name: 'NotAllowedError' }); }
  if (M && typeof M.requestPermission === 'function') { const r = await M.requestPermission(); if (r !== 'granted') throw Object.assign(new Error('denied'), { name: 'NotAllowedError' }); }
}
export function getPosition(opts = {}) {
  if(globalThis.ToolestDevice?.position) return globalThis.ToolestDevice.position({enableHighAccuracy:true,timeout:15000,maximumAge:30000,...opts});
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Konum servisi desteklenmiyor.'));
    navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000, ...opts });
  });
}

// Place: a button showing the chosen place; tapping it opens the "Dünya" picker (globe, search, GPS).
export const DEFAULT_PLACE = { lat: 41.0082, lon: 28.9784, name: 'İstanbul', cc: 'TR', tz: 'Europe/Istanbul' };
const ns = (v, p, n) => `${Math.abs(v).toFixed(2)}° ${v >= 0 ? p : n}`;
export const placeText = p => p.name || `${ns(p.lat, 'K', 'G')}, ${ns(p.lon, 'D', 'B')}`;
export function placeButton(ctx, onChange, cls = 'place-btn') {
  // one place for every tool and cube: the last one chosen anywhere (Settings › Konum, or any tool)
  let loc = ctx.globalLoc() || ctx.store.get('loc', null) || null;
  const b = h('button.' + cls, { type: 'button', 'aria-label': 'Konum seç' });
  const label = () => {
    const p = loc || DEFAULT_PLACE;
    b.replaceChildren(h('span.pb-pin', { 'aria-hidden': 'true' }, '📍'), h('span.pb-t', placeText(p), loc ? null : h('span.pb-s', ' · varsayılan')), h('span.pb-c', { 'aria-hidden': 'true' }, '›'));
  };
  b.addEventListener('click', async () => {
    fb.select();
    const v = await ctx.pickPlace(loc || DEFAULT_PLACE);
    if (!v) return;
    loc = v; ctx.store.set('loc', v); ctx.setGlobalLoc(v); label(); onChange && onChange(v);
  });
  label();
  return { el: b, get: () => loc || DEFAULT_PLACE };
}
export function locationCard(ctx, onChange) {
  if (ctx.sky) { ctx.sky.used.place = true; ctx.sky.listen(ctx, k => k === 'place' && onChange(ctx.sky.place())); setTimeout(() => onChange(ctx.sky.place()), 0); return h('div', { hidden: true }); }
  const pb = placeButton(ctx, onChange);
  const el = card(h('div.label', 'KONUM'), pb.el);
  setTimeout(() => onChange(pb.get()), 0);
  return el;
}
