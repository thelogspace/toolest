// Teknik hesaplar: electricity (Ohm's law and power, cable cross-section, the bill), drawing scales, and the
// weight of metal bars, tubes, sheets and steel sections. Pure arithmetic; the tables are textbook values.
import { h, card, btn, download, row, toast, grid, readout, stat, field, select, segmented, note, label, css, num, fmt } from '../ui.js';

css('tech', `.tq-tabs{margin:0}.tq-tabs button{padding:0 4px;font-size:13.5px}
.tq-f .input.auto{color:var(--accent-text,var(--accent));font-weight:650}
.tq-f .field-l{white-space:nowrap}
.tq-res .readout{margin:2px 0 4px}
.tq-total{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.tq-total .btn{flex:0 1 auto;min-height:44px;max-width:49%;padding:6px 10px;font-size:14px}
.tq-total .tq-res{min-width:0;flex:1}
.tq-total .readout{font-size:clamp(21px,7vw,32px)}
.tv-scroll.compact [data-view="tmass"] .stat{padding:6px}
.tq-sc{display:flex;flex-wrap:wrap;gap:6px}.tq-sc button{all:unset;cursor:pointer;padding:0 11px;height:34px;line-height:34px;border-radius:10px;background:var(--fill2);font:600 13.5px var(--mono)}
.tq-sc button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink,#000)}`);

const f3 = (v, d = 3) => Number.isFinite(v) ? fmt(Math.abs(v) >= 1000 ? Math.round(v) : v, Math.abs(v) >= 100 ? 1 : d) : '—';
const keep = (S, f, key) => { const v = S.get(key, null); if (v != null) f.value = v; f.input.addEventListener('input', () => S.set(key, f.value)); return f; };
const live = (fields, run) => { fields.forEach(f => f.input.addEventListener('input', run)); run(); return run; };
const sub = (S, key, opts, def, onChange) => { let v = S.get(key, def); if (!opts.some(o => o[0] === v)) v = def; const s = segmented(opts, v, x => { S.set(key, x); onChange(x); }); return s; };

// standard copper cable sizes (mm²) and a cautious carrying capacity for each (A; PVC, in conduit, 30 °C)
const CABLE = [[1.5, 15], [2.5, 21], [4, 28], [6, 36], [10, 50], [16, 66], [25, 84], [35, 104], [50, 125], [70, 160], [95, 194], [120, 225], [150, 260], [185, 297], [240, 350]];
const RHO = { cu: .0178, al: .0286 };   // Ω·mm²/m at 20 °C

export default {
  // ——— Elektrik ———
  elec: { mount(ctx) {
    const S = ctx.store; let mode = S.get('emode', 'ohm');
    const panes = {};
    const tabs = sub(S, 'emode', [['ohm', 'Ohm ve güç'], ['cable', 'Kablo kesiti'], ['bill', 'Tüketim']], 'ohm', v => { mode = v; show(); ctx.fb.tick(); }); tabs.el.classList.add('tq-tabs');
    const show = () => { for (const [k, els] of Object.entries(panes)) for (const e of els) e.hidden = k !== mode; };

    { // Ohm: any two of U, I, R, P give the other two. The two typed last are the known ones.
      const F = { U: field('Gerilim', { inputmode: 'decimal', placeholder: '—' }, 'V'), I: field('Akım', { inputmode: 'decimal', placeholder: '—' }, 'A'), R: field('Direnç', { inputmode: 'decimal', placeholder: '—' }, 'Ω'), P: field('Güç', { inputmode: 'decimal', placeholder: '—' }, 'W') };
      Object.values(F).forEach(f => f.el.classList.add('tq-f'));
      let known = S.get('known', ['U', 'R']); const saved = S.get('ohm', { U: '230', R: '52,9' });
      for (const k of known) if (saved[k] != null) F[k].value = saved[k];
      const msg = note('');
      const solve = () => {
        const v = Object.fromEntries(known.map(k => [k, num(F[k].value)]));
        if (known.length < 2 || known.some(k => !Number.isFinite(v[k]))) return null;
        let { U, I, R, P } = v; const has = k => k in v;
        if (has('U') && has('I')) { R = U / I; P = U * I; }
        else if (has('U') && has('R')) { I = U / R; P = U * U / R; }
        else if (has('U') && has('P')) { I = P / U; R = U * U / P; }
        else if (has('I') && has('R')) { U = I * R; P = I * I * R; }
        else if (has('I') && has('P')) { U = P / I; R = P / (I * I); }
        else if (has('R') && has('P')) { U = Math.sqrt(P * R); I = Math.sqrt(P / R); }
        return { U, I, R, P };
      };
      const run = () => {
        const r = solve();
        for (const k of 'UIRP') { const f = F[k], auto = !known.includes(k); f.input.classList.toggle('auto', auto); if (auto) f.value = r && Number.isFinite(r[k]) ? f3(r[k]) : ''; }
        msg.textContent = r ? `${known.map(k => ({ U: 'gerilim', I: 'akım', R: 'direnç', P: 'güç' })[k]).join(' ve ')} verildi; ötekiler hesaplandı.` : 'İkisini yaz, öteki ikisi hesaplanır.';
        S.set('ohm', Object.fromEntries(known.map(k => [k, F[k].value]))); S.set('known', known);
      };
      for (const [k, f] of Object.entries(F)) f.input.addEventListener('input', () => { if (!known.includes(k)) { known = [known[known.length - 1], k].filter(Boolean); } run(); });
      run();
      panes.ohm = [card(grid(2, F.U.el, F.I.el), grid(2, F.R.el, F.P.el), msg), card(label('FORMÜLLER'), note('U = I × R · P = U × I = I² × R = U² / R. Renkli değerler hesaplanandır; birine yazınca o da bilinen olur.'))];
    }
    { // Kablo kesiti: by the voltage drop and by the current it can carry, the larger wins
      let phase = S.get('ph', '1'), mat = S.get('mat', 'cu'), by = S.get('by', 'w');
      const load = keep(S, field('Yük', { value: 3500, inputmode: 'decimal' }, 'W'), 'load'), len = keep(S, field('Kablo boyu', { value: 25, inputmode: 'decimal' }, 'm'), 'len');
      const volt = keep(S, field('Gerilim', { value: 230, inputmode: 'decimal' }, 'V'), 'volt'), drop = keep(S, field('İzin verilen düşüm', { value: 3, inputmode: 'decimal' }, '%'), 'drop');
      const sPh = segmented([['1', 'Tek faz'], ['3', 'Üç faz']], phase, v => { phase = v; S.set('ph', v); if (num(volt.value) === (v === '3' ? 230 : 400)) volt.value = v === '3' ? 400 : 230; run(); });
      const sMat = segmented([['cu', 'Bakır'], ['al', 'Alüminyum']], mat, v => { mat = v; S.set('mat', v); run(); });
      const sBy = segmented([['w', 'Güç (W)'], ['a', 'Akım (A)']], by, v => { by = v; S.set('by', v); load.el.querySelector('.field-u') && (load.el.querySelector('.field-u').textContent = v === 'w' ? 'W' : 'A'); run(); });
      const big = readout('—', 'mm²', 'mid'), sI = stat('Akım'), sDrop = stat('Düşüm'), sMin = stat('En az (düşüme göre)'), why = note('');
      const run = live([load, len, volt, drop], () => {
        const L = num(load.value), m = num(len.value), V = num(volt.value), pct = num(drop.value), k = phase === '3' ? Math.sqrt(3) : 2;
        if (!(L > 0 && m > 0 && V > 0 && pct > 0)) { big.set('—'); return; }
        const I = by === 'a' ? L : phase === '3' ? L / (Math.sqrt(3) * V) : L / V, rho = RHO[mat];
        const sDropMin = k * m * I * rho / (V * pct / 100);
        const amp = mat === 'al' ? .78 : 1;   // aluminium carries about four fifths of copper
        const pick = CABLE.find(([s, a]) => s >= sDropMin && a * amp >= I);
        sI.set(`${f3(I, 1)} A`); sMin.set(`${f3(sDropMin, 2)} mm²`);
        if (!pick) { big.set('> 240'); sDrop.set('—'); why.textContent = 'Bu yük için tek kablo yetmez: paralel hat ya da daha yüksek gerilim gerekir.'; return; }
        const dU = k * m * I * rho / pick[0]; big.set(fmt(pick[0], 1)); sDrop.set(`${f3(dU, 2)} V · %${f3(dU / V * 100, 2)}`);
        why.textContent = pick[0] > CABLE.find(([s]) => s >= sDropMin)[0] ? `Gerilim düşümüne göre daha incesi yeterdi; ${f3(I, 1)} A akımı taşıyabilmesi için ${fmt(pick[0], 1)} mm² seçildi (en çok ~${Math.round(pick[1] * amp)} A).` : `Düşüm %${fmt(pct, 1)} sınırında kalsın diye seçildi; bu kesit ~${Math.round(pick[1] * amp)} A taşır.`;
      });
      panes.cable = [card(grid(2, sPh.el, sMat.el), sBy.el, grid(2, load.el, len.el), grid(2, volt.el, drop.el)),
        card(h('div.tq-res', label('ÖNERİLEN KESİT'), big.el), grid(3, sI.el, sDrop.el, sMin.el), why, note('Güç faktörü 1 kabul edilir; akım taşıma değerleri boru içinde PVC kablo içindir. Sigorta ve yönetmelik için bir elektrikçiye danış.'))];
    }
    { // Tüketim: what a device costs to run
      const w = keep(S, field('Cihaz gücü', { value: 2000, inputmode: 'decimal' }, 'W'), 'bw'), hrs = keep(S, field('Günde', { value: 2, inputmode: 'decimal' }, 'saat'), 'bh');
      const days = keep(S, field('Ayda', { value: 30, inputmode: 'decimal' }, 'gün'), 'bd'), price = keep(S, field('Birim fiyat', { value: 2.6, inputmode: 'decimal' }, '₺/kWh'), 'bp');
      const big = readout('—', '₺ / ay', 'mid'), kwh = stat('Aylık tüketim'), day = stat('Günlük'), year = stat('Yıllık');
      live([w, hrs, days, price], () => {
        const W = num(w.value), H = num(hrs.value), D = num(days.value), P = num(price.value); if (![W, H, D, P].every(Number.isFinite)) { big.set('—'); return; }
        const k = W / 1000 * H * D; big.set(fmt(k * P, 2)); kwh.set(`${f3(k, 1)} kWh`); day.set(`${fmt(W / 1000 * H * P, 2)} ₺`); year.set(`${fmt(k * P * 12, 0)} ₺`);
      });
      panes.bill = [card(grid(2, w.el, hrs.el), grid(2, days.el, price.el)), card(h('div.tq-res', label('AYLIK MALİYET'), big.el), grid(3, kwh.el, day.el, year.el), note('Birim fiyatı faturandan yaz (vergiler dahil). Buzdolabı gibi açılıp kapanan cihazlarda güç, etiketteki yıllık kWh ÷ 8760 saat kadardır.'))];
    }
    ctx.el.append(card(tabs.el), ...Object.values(panes).flat());
    ctx.hero = h('i'); show();
  } },

  // ——— Teknik ölçek ———
  tscale: { mount(ctx) {
    const S = ctx.store; let mode = S.get('smode', 'real'), unit = S.get('unit', 'cm');
    const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000];
    const tabs = sub(S, 'smode', [['real', 'Gerçeğe'], ['draw', 'Çizime'], ['find', 'Ölçeği bul'], ['fit', 'Kâğıda']], 'real', v => { mode = v; lay(); run(); ctx.fb.tick(); }); tabs.el.classList.add('tq-tabs');
    const N = keep(S, field('Ölçek  1 :', { value: 50, inputmode: 'decimal' }), 'n'), chips = h('div.tq-sc');
    const U = { mm: 1, cm: 10, m: 1000, km: 1e6 }, uSel = select('Birim', Object.keys(U), unit, v => { unit = v; S.set('unit', v); run(); });
    const a = keep(S, field('Çizimdeki', { value: 12, inputmode: 'decimal' }, 'cm'), 'a'), b = keep(S, field('Gerçek', { value: 6, inputmode: 'decimal' }, 'm'), 'b');
    const fw = keep(S, field('Gerçek en', { value: 18, inputmode: 'decimal' }, 'm'), 'fw'), fh = keep(S, field('Gerçek boy', { value: 12, inputmode: 'decimal' }, 'm'), 'fh');
    let paper = S.get('paper', 'A3'); const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594], A0: [1189, 841] };
    const sPaper = segmented(Object.keys(PAPERS).map(k => [k, k]), paper, v => { paper = v; S.set('paper', v); run(); });
    const big = readout('—', '', 'mid'), s1 = stat(''), s2 = stat(''), ex = note('');
    const inputs = h('div');
    const lay = () => {
      a.el.querySelector('.field-l').textContent = mode === 'draw' ? 'Gerçek' : 'Çizimdeki';
      inputs.replaceChildren(...(mode === 'fit' ? [grid(2, fw.el, fh.el), sPaper.el] : mode === 'find' ? [grid(2, a.el, b.el)] : [grid(2, N.el, uSel.el), chips, grid(1, a.el)]));
    };
    chips.replaceChildren(...[20, 50, 100, 200, 500, 1000].map(n => h('button', { type: 'button', onclick: () => { N.value = n; S.set('n', n); run(); ctx.fb.tick(); } }, `1:${n}`)));
    const best = (n) => SCALES.find(s => s >= n - 1e-9);
    const fmtLen = mm => mm >= 1e6 ? `${f3(mm / 1e6)} km` : mm >= 1000 ? `${f3(mm / 1000)} m` : mm >= 10 ? `${f3(mm / 10)} cm` : `${f3(mm)} mm`;
    const run = live([N, a, b, fw, fh], () => {
      const n = num(N.value); chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === `1:${n}`));
      for (const f of [a]) { const u = f.el.querySelector('.field-u'); if (u) u.textContent = mode === 'find' ? 'cm' : unit; }
      if (mode === 'real' || mode === 'draw') {
        const v = num(a.value); if (!(n > 0) || !Number.isFinite(v)) { big.set('—'); return; }
        const mm = v * U[unit], out = mode === 'real' ? mm * n : mm / n;
        const show = x => x >= 1e6 ? [x / 1e6, 'km'] : x >= 1000 ? [x / 1000, 'm'] : x >= 10 ? [x / 10, 'cm'] : [x, 'mm'];
        const [val, u] = show(out); big.set(f3(val, 3), u);
        s1.el.firstChild.textContent = 'Çizimde 1 cm'; s1.set(fmtLen(10 * n)); s2.el.firstChild.textContent = 'Gerçekte 1 m'; s2.set(fmtLen(1000 / n));
        ex.textContent = mode === 'real' ? `1:${fmt(n)} ölçekli çizimde ${fmt(v)} ${unit}, gerçekte ${f3(val)} ${u}.` : `Gerçekte ${fmt(v)} ${unit}, 1:${fmt(n)} ölçekte ${f3(val)} ${u} çizilir.`;
      } else if (mode === 'find') {
        const d = num(a.value) * 10, r = num(b.value) * 1000; if (!(d > 0 && r > 0)) { big.set('—'); return; }
        const k = r / d; big.set(`1 : ${f3(k, 2)}`, ''); s1.el.firstChild.textContent = 'En yakın standart'; s1.set(`1:${fmt(best(k) || k)}`); s2.el.firstChild.textContent = 'Büyütme'; s2.set(k < 1 ? `${f3(1 / k, 2)} : 1` : '—');
        ex.textContent = `Çizimdeki ${fmt(num(a.value))} cm, gerçekte ${fmt(num(b.value))} m ise ölçek 1:${f3(k, 2)}.`;
      } else {
        const W = num(fw.value) * 1000, H = num(fh.value) * 1000, [pw, ph] = PAPERS[paper].map(x => x - 20); if (!(W > 0 && H > 0)) { big.set('—'); return; }
        const need = Math.min(Math.max(W / pw, H / ph), Math.max(W / ph, H / pw)), sc = best(need), land = Math.max(W / pw, H / ph) <= Math.max(W / ph, H / pw);
        big.set(sc ? `1 : ${fmt(sc)}` : '—', ''); s1.el.firstChild.textContent = 'Çizim boyutu'; s1.set(sc ? `${fmt(W / sc / 10, 1)} × ${fmt(H / sc / 10, 1)} cm` : '—'); s2.el.firstChild.textContent = 'Kâğıt'; s2.set(`${paper} ${land ? 'yatay' : 'dikey'}`);
        ex.textContent = `${fmt(num(fw.value))} × ${fmt(num(fh.value))} m, ${paper} kâğıda (1 cm kenar boşluğuyla) en büyük bu standart ölçekte sığar.`;
      }
    });
    lay();
    ctx.el.append(card(tabs.el), card(inputs), card(h('div.tq-res', label('SONUÇ'), big.el), ex, grid(2, s1.el, s2.el)));
    ctx.hero = h('i');
  } },

  // ——— Malzeme ağırlığı ———
  tmass: { mount(ctx) {
    const S = ctx.store;
    const MAT = [['7850', 'Çelik'], ['7930', 'Paslanmaz çelik'], ['2700', 'Alüminyum'], ['8960', 'Bakır'], ['8500', 'Pirinç'], ['7200', 'Dökme demir'], ['4500', 'Titanyum'], ['11340', 'Kurşun'], ['7140', 'Çinko'],
      ['2400', 'Beton'], ['2500', 'Cam'], ['1390', 'PVC'], ['950', 'Polietilen'], ['1190', 'Akrilik (pleksi)'], ['520', 'Ahşap (çam)'], ['750', 'Ahşap (meşe)']];
    const SHAPES = [['flat', 'Lama'], ['sq', 'Kare dolu'], ['rod', 'Yuvarlak dolu'], ['hex', 'Altıgen dolu'], ['pipe', 'Boru'], ['box', 'Kutu profil'], ['angle', 'Köşebent (L)'], ['sheet', 'Sac / levha'], ['ipe', 'IPE'], ['hea', 'HEA'], ['upn', 'UPN (NPU)']];
    // kg/m of standard steel sections (EN 10365)
    const STD = {
      ipe: { 80: 6.0, 100: 8.1, 120: 10.4, 140: 12.9, 160: 15.8, 180: 18.8, 200: 22.4, 220: 26.2, 240: 30.7, 270: 36.1, 300: 42.2, 330: 49.1, 360: 57.1, 400: 66.3, 450: 77.6, 500: 90.7, 550: 106, 600: 122 },
      hea: { 100: 16.7, 120: 19.9, 140: 24.7, 160: 30.4, 180: 35.5, 200: 42.3, 220: 50.5, 240: 60.3, 260: 68.2, 280: 76.4, 300: 88.3, 320: 97.6, 340: 105, 360: 112, 400: 125, 450: 140, 500: 155, 550: 166, 600: 178 },
      upn: { 80: 8.64, 100: 10.6, 120: 13.4, 140: 16.0, 160: 18.8, 180: 22.0, 200: 25.3, 220: 29.4, 240: 33.2, 260: 37.9, 280: 41.8, 300: 46.2 },
    };
    let shape = S.get('shape', 'pipe'), rho = S.get('rho', '7850'), std = S.get('std', null);
    const mat = select('Malzeme', MAT, rho, v => { rho = v; S.set('rho', v); run(); });
    const shp = select('Profil', SHAPES, shape, v => { shape = v; S.set('shape', v); lay(); run(); });
    const fld = (k, l, v, u = 'mm') => keep(S, field(l, { value: v, inputmode: 'decimal' }, u), 'm_' + k);
    const F = { a: fld('a', 'En (a)', 40), b: fld('b', 'Yükseklik (b)', 20), t: fld('t', 'Et kalınlığı (t)', 2), d: fld('d', 'Çap (d)', 20), D: fld('D', 'Dış çap (D)', 48.3), s: fld('s', 'Anahtar ağzı (s)', 17) };
    const len = keep(S, field('Boy', { value: 6, inputmode: 'decimal' }, 'm'), 'len'), qty = keep(S, field('Adet', { value: 1, inputmode: 'numeric' }), 'qty');
    const sizeSel = h('div'), dims = h('div');
    const big = readout('—', 'kg', 'mid'), sKg = stat('Metre ağırlığı'), sA = stat('Kesit alanı'), sL = stat('Toplam boy'), ex = note('');
    const NEED = { flat: ['a', 'b'], sq: ['a'], rod: ['d'], hex: ['s'], pipe: ['D', 't'], box: ['a', 'b', 't'], angle: ['a', 'b', 't'], sheet: ['a', 't'] };
    const lay = () => {
      const isStd = !!STD[shape];
      F.a.el.querySelector('.field-l').textContent = shape === 'sheet' ? 'En' : shape === 'sq' ? 'Kenar (a)' : 'En (a)';
      F.b.el.querySelector('.field-l').textContent = shape === 'angle' ? 'Diğer kol (b)' : 'Yükseklik (b)';
      F.t.el.querySelector('.field-l').textContent = shape === 'sheet' ? 'Kalınlık' : 'Et kalınlığı (t)';
      if (isStd) { const keys = Object.keys(STD[shape]); if (!keys.includes(String(std))) std = keys[Math.min(4, keys.length - 1)]; sizeSel.replaceChildren(select('Boyut', keys.map(k => [k, `${shape.toUpperCase()} ${k}`]), std, v => { std = v; S.set('std', v); run(); }).el); dims.replaceChildren(); }
      else { sizeSel.replaceChildren(); dims.replaceChildren(grid(Math.min(3, NEED[shape].length), ...NEED[shape].map(k => F[k].el))); }
      mat.el.hidden = isStd; len.el.querySelector('.field-l').textContent = shape === 'sheet' ? 'Boy' : 'Boy';
    };
    const area = () => { // mm²
      const v = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, num(f.value)]));
      switch (shape) {
        case 'flat': return v.a * v.b; case 'sq': return v.a * v.a; case 'rod': return Math.PI * v.d * v.d / 4; case 'hex': return Math.sqrt(3) / 2 * v.s * v.s;
        case 'pipe': return v.t * 2 > v.D ? NaN : Math.PI / 4 * (v.D ** 2 - (v.D - 2 * v.t) ** 2);
        case 'box': return v.t * 2 > Math.min(v.a, v.b) ? NaN : v.a * v.b - (v.a - 2 * v.t) * (v.b - 2 * v.t);
        case 'angle': return v.t * (v.a + v.b - v.t); case 'sheet': return v.a * v.t;
      } return NaN;
    };
    let current = null;
    const materials = S.get('materials',[]);
    const run = live([...Object.values(F), len, qty], () => {
      current = null;
      ex.textContent = '';
      const L = num(len.value), n = Math.max(1, Math.round(num(qty.value)) || 1);
      let kgm, A;
      if (STD[shape]) { kgm = STD[shape][std]; A = kgm / 7850 * 1e6; } else { A = area(); kgm = A * 1e-6 * num(rho); }
      if (!Number.isFinite(kgm) || !(kgm > 0) || !(L > 0)) { big.set('—'); sKg.set('—'); sA.set('—'); sL.set('—'); return; }
      big.set(f3(kgm * L * n, 2)); sKg.set(`${f3(kgm, 3)} kg/m`); sA.set(`${f3(A, 1)} mm²`); sL.set(`${fmt(L * n, 2)} m`);
      const m = STD[shape] ? 'Çelik' : MAT.find(x => x[0] === rho)[1];
      ex.textContent = `${n > 1 ? n + ' adet ' : ''}${fmt(L, 2)} m ${m.toLocaleLowerCase('tr')} ${SHAPES.find(x => x[0] === shape)[1].toLocaleLowerCase('tr')}${STD[shape] ? ' ' + std : ''} · yoğunluk ${fmt(STD[shape] ? 7850 : num(rho), 0)} kg/m³`;
      const section = STD[shape] ? std : NEED[shape].map(k=>k+'='+num(F[k].value)).join(' ')+' mm';
      current = {profile:SHAPES.find(x=>x[0]===shape)[1]+' '+section,material:m,length:L,count:n,kg:kgm*L*n};
    });
    lay(); run();
    const listBtn = btn('Malzeme listesi',()=>{
      const sheet = ctx.sheet({title:'Malzeme listesi',detent:'tall'});
      const render = ()=>{
        const total = materials.reduce((sum,m)=>sum+m.kg,0);
        const add = btn('Bu profili ekle',()=>{
          if (!current || !Number.isFinite(current.kg)) return toast('Ölçüleri kontrol et');
          materials.push(current); S.set('materials',materials); render();
        },'primary');
        const csv = btn('CSV indir',()=>{
          const rows = materials.map(m=>[m.profile,m.material,m.length,m.count,m.kg.toFixed(3)].join(';'));
          download('\uFEFFProfil;Malzeme;Boy (m);Adet;Kütle (kg)\r\n'+rows.join('\r\n')+'\r\nToplam;;;;'+total.toFixed(3),'malzemeler.csv','text/csv');
        });
        csv.disabled = !materials.length;
        listBtn.textContent = materials.length ? 'Malzemeler · '+fmt(total,2)+' kg' : 'Malzeme listesi';
        sheet.body.replaceChildren(h('h3',materials.length+' kalem · '+fmt(total,2)+' kg'),row(add,csv),
          ...materials.map((m,i)=>h('div.li',h('div.grow',m.profile,h('small',m.material+' · '+m.count+' × '+m.length+' m · '+fmt(m.kg,2)+' kg')),
            btn('Sil',()=>{materials.splice(i,1); S.set('materials',materials); render();},'ghost'))));
      };
      render();
    });
    if (materials.length) listBtn.textContent = 'Malzemeler · '+fmt(materials.reduce((a,m)=>a+m.kg,0),2)+' kg';
    ctx.el.append(card(grid(2, mat.el, shp.el), sizeSel, dims, grid(2, len.el, qty.el)), card(h('div.tq-total',h('div.tq-res', label('TOPLAM AĞIRLIK'), big.el),listBtn), ex, grid(3, sKg.el, sA.el, sL.el), note('Köşe yuvarlatmaları ve toleranslar hesaba katılmaz; gerçek ağırlık birkaç yüzde farklı olabilir. Standart profiller (IPE, HEA, UPN) çelik tablosundan gelir.')));
    ctx.hero = h('i');
  } },
};
