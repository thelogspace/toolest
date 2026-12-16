// 01.14 Multi timer and 07.13 Device status.
import { h, card, btn, note, css, roller, toast } from '../ui.js';
import { multi } from '../timers.js';
import { battery, cpuWatch, readAll, refreshStorage, measureHz, METRIC_KEYS, cpuHistory } from '../lib/device.js';

css('extra', `
.mt-card{display:flex;flex-direction:column;gap:12px}
.mt-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-auto-rows:minmax(118px,1fr);gap:10px;overflow:auto;align-content:start}
.mt{position:relative;border-radius:20px;background:var(--fill2);overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:12px 12px 10px;cursor:pointer;user-select:none;transition:transform .2s var(--ease),background .3s;-webkit-tap-highlight-color:transparent}
.mt:active{transform:scale(.97)}
.mt-fill{position:absolute;inset:0;transform-origin:left;background:color-mix(in srgb,var(--accent) 22%,transparent);transform:scaleX(0);pointer-events:none}
.mt.run .mt-fill{background:color-mix(in srgb,var(--accent) 30%,transparent)}
.mt.done{background:color-mix(in srgb,var(--accent) 55%,var(--fill2));animation:mtPulse 1s ease-in-out infinite alternate}
@keyframes mtPulse{to{background:color-mix(in srgb,var(--accent) 30%,var(--fill2))}}
.mt-name{all:unset;position:relative;font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 64px);cursor:text}
.mt-name:focus{outline:1.5px solid var(--accent);border-radius:6px;padding:0 4px}
.mt-time{position:relative;font:500 clamp(28px,9vw,40px)/1 var(--mono);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.mt-sub{position:relative;font-size:12px;color:var(--muted);display:flex;justify-content:space-between;align-items:center}
.mt-x{position:absolute;top:6px;right:6px;display:flex;gap:2px}
.mt-x button{all:unset;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:var(--muted);font-size:17px;cursor:pointer}
.mt-x button:active{background:var(--fill)}
.mt-empty{display:grid;place-items:center;text-align:center;color:var(--muted);font-size:15px;line-height:1.5;padding:20px;grid-column:1/-1;grid-row:1/3}
.mt-add{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;padding:2px}
.mt-add button{min-width:0;height:50px;border-radius:16px;border:0;background:var(--surface2);color:var(--ink);font:650 16px var(--font);display:grid;place-items:center;line-height:1.05;padding:0 4px}
.mt-add button small{display:block;font-size:10.5px;font-weight:500;color:var(--muted)}
.mt-add button:active{transform:scale(.94)}
.dv-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start;overflow:auto}
.dv{position:relative;border-radius:18px;background:var(--fill2);padding:12px 12px 11px;display:grid;gap:3px;cursor:pointer;user-select:none;border:0;color:var(--ink);text-align:left;font:inherit}
.dv small{font-size:12.5px;color:var(--muted);font-weight:600}
.dv b{font:600 22px var(--font);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.dv span{font-size:12px;color:var(--dim);line-height:1.3}
.dv i{display:block;height:5px;border-radius:3px;background:var(--line);overflow:hidden;margin-top:4px}.dv i em{display:block;height:100%;background:var(--accent);border-radius:3px;transition:width .6s var(--ease)}
.dv.off{opacity:.55}
.dv.pick{box-shadow:inset 0 0 0 2px var(--accent)}
.dv.pick::after{content:'';position:absolute;top:10px;right:10px;width:18px;height:18px;border-radius:50%;background:var(--accent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/12px no-repeat}
.dv-spark{height:34px;width:100%;display:block;margin-top:2px}
`);

const pad = n => String(n).padStart(2, '0');
const clock = ms => { const s = Math.ceil(Math.max(0, ms) / 1000), hh = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (hh ? `${hh}:${pad(m)}` : pad(m)) + ':' + pad(s % 60); };
const PRESETS = [[1, 'dk'], [3, 'dk'], [5, 'dk'], [10, 'dk'], [15, 'dk'], [30, 'dk'], [60, 'sa']];

export default {
  '01.14': { mount(ctx) { // Çoklu zamanlayıcı
    ctx.fit = true;
    const gridEl = h('div.mt-grid'), tiles = new Map();
    const tile = t => {
      const fill = h('div.mt-fill'), time = h('div.mt-time'), name = h('span.mt-name', { contenteditable: 'plaintext-only', spellcheck: 'false', role: 'textbox', 'aria-label': 'Ad' }, t.name), sub = h('div.mt-sub');
      const reset = h('button', { type: 'button', 'aria-label': 'Sıfırla', title: 'Sıfırla' }, '↺'), del = h('button', { type: 'button', 'aria-label': 'Sil', title: 'Sil' }, '✕');
      const el = h('div.mt', { role: 'button', tabindex: '0' }, fill, h('div.mt-x', reset, del), name, time, sub);
      const r = roller(time);
      name.addEventListener('click', e => e.stopPropagation());
      name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); name.blur(); } e.stopPropagation(); });
      name.addEventListener('blur', () => { multi.rename(t.id, name.textContent.trim()); });
      reset.onclick = e => { e.stopPropagation(); multi.reset(t.id); ctx.fb.tick(); draw(); };
      del.onclick = e => { e.stopPropagation(); multi.remove(t.id); ctx.fb.drop ? ctx.fb.drop() : ctx.fb.tick(); el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 180, easing: 'ease-in' }).onfinish = () => build(); };
      const act = () => { const n = multi.toggle(t.id); n && n.running ? ctx.fb.select() : ctx.fb.thock(.6); draw(); };
      el.addEventListener('click', act); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      return { el, fill, r, sub, name };
    };
    function build() {
      const l = multi.list();
      for (const [id, v] of tiles) if (!l.some(t => t.id === id)) { v.el.remove(); tiles.delete(id); }
      for (const t of l) if (!tiles.has(t.id)) { const v = tile(t); tiles.set(t.id, v); gridEl.append(v.el); }
      const empty = gridEl.querySelector('.mt-empty');
      if (!l.length && !empty) gridEl.append(h('div.mt-empty', h('div', h('b', 'Aynı anda birden çok süre'), h('br'), 'Aşağıdan bir süre seç: her biri ayrı çalışır, uygulama kapalıyken de çalar. Adına dokunup değiştirebilirsin.')));
      if (l.length && empty) empty.remove();
      addRow.querySelectorAll('button').forEach(b => { b.disabled = l.length >= multi.MAX; });
      draw();
    }
    function draw() {
      const now = Date.now();
      for (const t of multi.due(now)) { ctx.fb.alarm(); toast(`${t.name} bitti`); }
      for (const t of multi.list()) {
        const v = tiles.get(t.id); if (!v) continue;
        const rem = multi.rem(t, now);
        v.r.set(clock(rem));
        v.fill.style.transform = `scaleX(${t.dur ? (1 - rem / t.dur).toFixed(4) : 0})`;
        v.el.classList.toggle('run', t.running); v.el.classList.toggle('done', !!t.done);
        v.sub.textContent = t.done ? 'Bitti · dokun: yeniden' : t.running ? `Bitiş ${new Date(t.deadline).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : rem < t.dur ? 'Duraklatıldı' : `${clock(t.dur)} · dokun: başlat`;
        if (document.activeElement !== v.name && v.name.textContent !== t.name) v.name.textContent = t.name;
      }
    }
    const addRow = h('div.mt-add', PRESETS.map(([n, u]) => h('button', { type: 'button', onclick: () => { const t = multi.add(n * 60000, n === 60 ? '1 saat' : `${n} dakika`); if (!t) { toast(`En fazla ${multi.MAX} zamanlayıcı`); return; } ctx.fb.select(); build(); } }, n === 60 ? '1' : String(n), h('small', u))));
    ctx.every(draw, 250);
    const main = card(gridEl); main.classList.add('mt-card', 'grow');
    ctx.el.append(main);
    ctx.dock(h('div', { style: { maxWidth: '760px', margin: '0 auto' } }, addRow));
    build();
    ctx.share = () => { const l = multi.list(); return l.length && { value: String(l.length), unit: 'zamanlayıcı', rows: l.slice(0, 6).map(t => [t.name, t.done ? 'bitti' : clock(multi.rem(t))]) }; };
  } },

  '07.13': { mount(ctx) { // Cihaz durumu
    ctx.fit = true;
    const S = ctx.store; let pick = S.get('face', ['battery', 'rate', 'cpu']);
    const gridEl = h('div.dv-grid'), cards = {};
    for (const k of METRIC_KEYS) {
      const el = h('button.dv', { type: 'button', 'aria-pressed': 'false' }, h('small'), h('b'), h('span'));
      if (k === 'cpu') { el.append(h('canvas.dv-spark')); }
      if (k === 'battery' || k === 'heap' || k === 'storage') el.append(h('i', h('em')));
      el.onclick = () => {
        const on = pick.includes(k);
        if (on) pick = pick.filter(x => x !== k); else { if (pick.length >= 3) pick = pick.slice(1); pick = [...pick, k]; }
        S.set('face', pick); ctx.fb.tick(!on); paint();
      };
      cards[k] = el; gridEl.append(el);
    }
    const spark = () => {
      const c = cards.cpu.querySelector('canvas'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return;
      if (c.width !== W * d) { c.width = W * d; c.height = H * d; }
      const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      const hs = cpuHistory(); if (hs.length < 2) return;
      const acc = getComputedStyle(c).getPropertyValue('--accent').trim() || '#63E6BE';
      g.beginPath(); hs.forEach((v, i) => { const x = i / 59 * W, y = H - 2 - v * (H - 4); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.strokeStyle = acc; g.lineWidth = 1.6; g.stroke();
    };
    function paint() {
      const m = readAll();
      for (const k of METRIC_KEYS) {
        const v = m[k], el = cards[k]; if (!v) continue;
        el.children[0].textContent = v.label; el.children[1].textContent = v.value; el.children[2].textContent = v.sub;
        const bar = el.querySelector('em'); if (bar) bar.style.width = Math.round((v.pct || 0) * 100) + '%';
        el.classList.toggle('off', !v.ok); el.classList.toggle('pick', pick.includes(k)); el.setAttribute('aria-pressed', pick.includes(k));
      }
      spark();
    }
    cpuWatch(true); ctx.cleanup(() => cpuWatch(false));
    battery().then(paint); refreshStorage().then(paint); measureHz().then(paint);
    ctx.every(paint, 1000); ctx.every(refreshStorage, 30000);
    const main = card(gridEl, note('Dokun: küpte göster (en fazla 3). Değerler tarayıcının verdiği kadardır; işlemci yükü, kısa bir ölçüm döngüsünün ne kadar hızlı koştuğundan tahmin edilir. Şarj hızı, pil yüzdesi değiştikçe ölçülür.'));
    main.classList.add('mt-card', 'grow');
    ctx.el.append(main);
    paint();
    ctx.share = () => { const m = readAll(); return { value: m.battery.value, unit: '', sub: m.battery.sub, rows: ['rate', 'cpu', 'ram', 'net', 'screen'].map(k => [m[k].label, m[k].value]) }; };
  } },
};
