// 08 Script — text tools. Everything runs locally; Turkish-aware (İ/ı, locale casing and sorting).
import { h, card, row, grid, btn, stat, field, segmented, note, label, css, fmt, toast, copy, download, textarea, toggle, select, list, li } from '../ui.js';

css('script', `
.area.tall{min-height:42vh;font-size:16px;line-height:1.55}
.qn{display:flex;flex-direction:column;gap:10px}.qn-bar{display:flex;align-items:center;gap:8px}.qn-bar .btn{flex:none;width:44px;min-height:44px;padding:0;font-size:22px}.qn-bar .btn:disabled{opacity:.35}.qn-t{flex:1;min-width:0;text-align:center;line-height:1.25}.qn-t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.qn-t small{color:var(--dim);font-size:12px}
.qn .qn-area{flex:1 1 auto;min-height:0;resize:none;font-size:18px;line-height:1.5}.qn .qn-info{margin:0}.qn .row{flex-wrap:nowrap}.qn .row .btn{min-width:0;padding-left:6px;padding-right:6px}
.diff{font:13px/1.55 var(--mono);white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto;border-radius:12px;background:var(--fill2);box-shadow:inset 0 0 0 1px var(--line);padding:10px}
.diff .add{background:rgba(74,222,128,.16);color:#bbf7d0}html[data-theme="light"] .diff .add{color:#0b5223}html[data-theme="light"] .diff .del{color:#7f1219}.diff .del{background:rgba(248,113,113,.16);color:#fecaca;text-decoration:line-through;text-decoration-color:rgba(248,113,113,.6)}
.diff div{padding:0 6px;border-radius:4px}.diff div.add::before{content:'+ ';opacity:.6}.diff div.del::before{content:'− ';opacity:.6}.diff div.same::before{content:'  '}
.morse-lamp{width:110px;height:110px;margin:8px auto;border-radius:50%;background:#1b2030;transition:background .03s,box-shadow .03s}.morse-lamp.on{background:#fff7d6;box-shadow:0 0 60px 10px rgba(255,240,180,.7)}
.chips .chip.on{border-color:var(--accent);box-shadow:0 0 22px -8px var(--accent);color:var(--accent-ink)}
.chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.chars>div{background:var(--fill2);border-radius:10px;padding:8px;text-align:center}.chars b{display:block;font-size:26px}.chars small{font-family:var(--mono);color:var(--dim)}`);

const TR = 'tr-TR';
const persistArea = (ctx, key, def, attrs = {}) => { const t = textarea({ value: ctx.store.get(key, def), ...attrs }); t.addEventListener('input', () => ctx.store.set(key, t.value)); return t; };
const words = s => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []);
const sentences = s => (s.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || []).filter(x => x.trim());

// Myers-free simple LCS line diff (O(n·m) limited to 2000×2000 lines)
function diffLines(a, b) {
  const A = a.split('\n'), B = b.split('\n'), n = A.length, m = B.length;
  if (n * m > 4e6) return null;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (A[i] === B[j]) { out.push(['same', A[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['del', A[i++]]); else out.push(['add', B[j++]]); }
  while (i < n) out.push(['del', A[i++]]); while (j < m) out.push(['add', B[j++]]);
  return out;
}

const MORSE = { A: '.-', B: '-...', C: '-.-.', Ç: '-.-..', D: '-..', E: '.', F: '..-.', G: '--.', Ğ: '--.-.', H: '....', I: '..', İ: '.-..-', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', Ö: '---.', P: '.--.', Q: '--.-', R: '.-.', S: '...', Ş: '.--..', T: '-', U: '..-', Ü: '..--', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '@': '.--.-.' };
const RMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
// Turkish letters Ç Ğ Ö Ş Ü İ use the commonly cited extended codes; plain I (dotless) shares ".." with I.

const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const TRDOLGU = 'bir zamanlar uzak bir kıyı kasabasında sabah rüzgarı denizden gelirdi insanlar limanda toplanır balıkçılar ağlarını onarır çocuklar taşların üzerinde koşardı gün ilerledikçe gökyüzü maviden altına dönerdi akşam olunca fenerler yanar sokaklar sessizleşirdi herkes kendi hikayesini anlatır yıldızlar birer birer belirirdi'.split(' ');

export default {
  '08.01': { mount(ctx) { // Hızlı not: one screen, no scrolling. Notes page with ‹ ›; long text shrinks the type to fit
    ctx.fit = true;
    const S = ctx.store, notes = S.get('notes', [{ id: 1, text: '', t: Date.now() }]); let cur = S.get('cur', notes[0].id);
    const ta = textarea({ class: 'qn-area', placeholder: 'Yazmaya başla… Her şey otomatik kaydedilir.' }), info = h('p.note.qn-info.keep');
    const ttl = h('b'), pos = h('small'), prev = btn('‹', () => go(-1)), next = btn('›', () => go(1)), add = btn('+', () => { const n = { id: Date.now(), text: '', t: Date.now() }; notes.unshift(n); cur = n.id; ta.value = ''; save(); ta.focus(); });
    [[prev, 'Önceki not'], [next, 'Sonraki not'], [add, 'Yeni not']].forEach(([b, l]) => b.setAttribute('aria-label', l));
    const get = () => notes.find(n => n.id === cur) || notes[0];
    const title = n => (n.text.trim().split('\n')[0] || 'Boş not').slice(0, 40);
    // the type steps down (18 → 12 px) until the note fits the box; only a note longer than that scrolls inside the box
    const fitType = () => { if (!ta.clientHeight) return; let f = 18; ta.style.fontSize = f + 'px'; while (f > 12 && ta.scrollHeight > ta.clientHeight + 1) ta.style.fontSize = --f + 'px'; };
    const bar = () => { const i = notes.indexOf(get()); ttl.textContent = title(get()); pos.textContent = notes.length > 1 ? `${i + 1} / ${notes.length}` : 'Tek not'; prev.disabled = i <= 0; next.disabled = i >= notes.length - 1; };
    const save = () => { const n = get(); n.text = ta.value; n.t = Date.now(); S.set('notes', notes); S.set('cur', cur); info.textContent = `${words(ta.value).length} kelime · ${ta.value.length} karakter · ${new Date(n.t).toLocaleTimeString(TR, { hour: '2-digit', minute: '2-digit' })}`; bar(); fitType(); };
    const go = d => { const i = notes.indexOf(get()) + d; if (i < 0 || i >= notes.length) return; ta.value === get().text || save(); cur = notes[i].id; ta.value = notes[i].text; save(); ctx.fb.tick(); };
    let tm = 0; ta.addEventListener('input', () => { fitType(); clearTimeout(tm); tm = setTimeout(save, 300); }); ctx.cleanup(() => { clearTimeout(tm); if (ta.value !== get().text) save(); });
    const ro = new ResizeObserver(fitType); ro.observe(ta); ctx.cleanup(() => ro.disconnect());
    const del = btn('Sil', () => { if (!confirm('Bu not silinsin mi?')) return; const i = notes.findIndex(n => n.id === cur); notes.splice(i, 1); if (!notes.length) notes.push({ id: Date.now(), text: '', t: Date.now() }); cur = notes[Math.min(i, notes.length - 1)].id; ta.value = get().text; save(); }, 'ghost danger');
    ta.value = get().text; save();
    ctx.el.append(h('section.card.grow.qn', h('div.qn-bar', prev, h('div.qn-t', ttl, pos), next, add), ta, info,
      row(btn('Kopyala', () => copy(ta.value)), btn('İndir', () => download(ta.value, `not-${new Date().toISOString().slice(0, 10)}.txt`)), navigator.share ? btn('Paylaş', () => navigator.share({ text: ta.value }).catch(() => {})) : null, del)),
      card(note('Notlar yalnızca bu cihazda, tarayıcının yerel deposunda saklanır. ‹ › ile notlar arasında geçersin, + yeni not açar. Uzun bir notta yazı küçülerek kutuya sığar.')));
  } },

  '08.02': { mount(ctx) { // Kelime sayacı
    const ta = persistArea(ctx, 'text', '', { class: 'tall', placeholder: 'Metni yapıştır veya yaz…' }), s = { w: stat('Kelime'), u: stat('Farklı kelime'), se: stat('Cümle'), p: stat('Paragraf'), r: stat('Okuma süresi'), sp: stat('Konuşma süresi') }, top = h('div.list');
    const up = () => { const t = ta.value, w = words(t), wl = w.map(x => x.toLocaleLowerCase(TR)); s.w.set(fmt(w.length)); s.u.set(fmt(new Set(wl).size)); s.se.set(fmt(sentences(t).length)); s.p.set(fmt(t.split(/\n\s*\n/).filter(x => x.trim()).length));
      const m = x => x < 1 ? `${Math.max(1, Math.round(x * 60))} sn` : `${fmt(x, 1)} dk`; s.r.set(m(w.length / 200)); s.sp.set(m(w.length / 130));
      const freq = {}; wl.filter(x => x.length > 2).forEach(x => freq[x] = (freq[x] || 0) + 1); top.replaceChildren(...Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => li(k, null, h('b.mono', v)))); };
    ta.addEventListener('input', up); up();
    ctx.el.append(card(ta), card(grid(3, ...Object.values(s).map(x => x.el))), card(label('EN SIK KELİMELER'), top), card(note('Okuma hızı dakikada 200, konuşma hızı dakikada 130 kelime varsayılır (Türkçe ortalaması).')));
    ctx.hero = ta.parentNode; ctx.hero.classList.add('hero-area');
  } },

  '08.03': { mount(ctx) { // Karakter sayacı
    const ta = persistArea(ctx, 'text', '', { class: 'tall', placeholder: 'Metni yaz…' }); let limit = ctx.store.get('lim', 280);
    const big = h('div.readout.big', h('span.ro-v', '0')), bar = h('i', { style: { display: 'block', height: '100%', borderRadius: '6px' } }), s = { a: stat('Boşluklu'), b: stat('Boşluksuz'), g: stat('Grafem (görünen)'), by: stat('UTF-8 bayt'), l: stat('Satır'), sms: stat('SMS parçası') };
    const seg = segmented([[160, 'SMS 160'], [280, 'X 280'], [2200, 'Instagram 2200'], [0, 'Limitsiz']], limit, v => { limit = +v; ctx.store.set('lim', limit); up(); });
    const seg_ = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(TR, { granularity: 'grapheme' }) : null;
    function up() {
      const t = ta.value, gr = seg_ ? [...seg_.segment(t)].length : [...t].length, gsm = /^[\x20-\x7E\n\r£¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¡ÄÖÑÜ§¿äöñüà€]*$/.test(t);
      big.firstChild.textContent = limit ? `${gr} / ${limit}` : String(gr); big.classList.toggle('warn', limit && gr > limit);
      bar.style.width = limit ? Math.min(100, gr / limit * 100) + '%' : '0'; bar.style.background = limit && gr > limit ? '#f87171' : gr > limit * .9 ? '#fbbf24' : 'var(--accent)';
      s.a.set(fmt(t.length)); s.b.set(fmt(t.replace(/\s/g, '').length)); s.g.set(fmt(gr)); s.by.set(fmt(new TextEncoder().encode(t).length)); s.l.set(fmt(t ? t.split('\n').length : 0));
      const per = gsm ? (t.length <= 160 ? 160 : 153) : (t.length <= 70 ? 70 : 67); s.sms.set(t.length ? `${Math.ceil(t.length / per)} (${gsm ? 'GSM-7' : 'UCS-2'})` : '0');
    }
    ta.addEventListener('input', up); up();
    ctx.el.append(card(seg.el, big, h('div.strength', { style: { height: '8px', borderRadius: '6px', background: 'rgba(255,255,255,.08)', overflow: 'hidden' } }, bar)), card(ta), card(grid(3, ...Object.values(s).map(x => x.el))), card(note('Grafem, ekranda tek karakter olarak görünen birimdir (emoji ve birleşik harfler tek sayılır). Türkçe harfler (ş, ğ, ı) SMS’i UCS-2 kodlamaya geçirir ve parça başına 70 karakter sınırı uygulanır.')));
  } },

  '08.04': { mount(ctx) { // Harf dönüştürücü
    const ta = persistArea(ctx, 'text', 'istanbul’da ılık bir İLKBAHAR sabahı', { rows: 5 }), out = h('div.list');
    const title = s => s.toLocaleLowerCase(TR).replace(/(^|[\s\-“"'(])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(TR));
    const sentence = s => s.toLocaleLowerCase(TR).replace(/(^\s*|[.!?…]\s+)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(TR));
    const parts = s => s.normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const ascii = s => s.replace(/[çÇğĞıİöÖşŞüÜ]/g, c => ({ ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' })[c]);
    const F = [['BÜYÜK HARF', s => s.toLocaleUpperCase(TR)], ['küçük harf', s => s.toLocaleLowerCase(TR)], ['Başlık Biçimi', title], ['Cümle biçimi', sentence], ['tERS bÜYÜKLÜK', s => [...s].map(c => c === c.toLocaleUpperCase(TR) ? c.toLocaleLowerCase(TR) : c.toLocaleUpperCase(TR)).join('')],
      ['camelCase', s => parts(ascii(s)).map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join('')], ['PascalCase', s => parts(ascii(s)).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')],
      ['snake_case', s => parts(ascii(s)).map(w => w.toLowerCase()).join('_')], ['kebab-case', s => parts(ascii(s)).map(w => w.toLowerCase()).join('-')], ['Türkçe karaktersiz', ascii]];
    const up = () => out.replaceChildren(...F.map(([n, f]) => { const v = f(ta.value); return h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(v) }, h('div.grow', h('small', n), h('div', { style: { wordBreak: 'break-word' } }, v))); }));
    ta.addEventListener('input', up); up();
    ctx.el.append(card(ta), card(out, note('Dokun: kopyala. Türkçe kurallar uygulanır: i → İ, ı → I (standart JavaScript’te “i”.toUpperCase() yanlışlıkla “I” verir).')));
  } },

  '08.05': { mount(ctx) { // Metin karşılaştırma
    const a = persistArea(ctx, 'a', 'Elma\nArmut\nKiraz\nÜzüm', { rows: 6, placeholder: 'Eski metin' }), b = persistArea(ctx, 'b', 'Elma\nKiraz\nÜzüm\nKarpuz', { rows: 6, placeholder: 'Yeni metin' }), out = h('div.diff'), st = note(''); let ignCase = false, ignWs = false;
    const run = () => { const norm = s => { if (ignWs) s = s.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).join('\n'); if (ignCase) s = s.toLocaleLowerCase(TR); return s; };
      const d = diffLines(norm(a.value), norm(b.value)); if (!d) { out.textContent = 'Metinler bu cihazda karşılaştırmak için çok uzun (≈2000 satır sınırı).'; return; }
      out.replaceChildren(...d.map(([k, t]) => h('div.' + k, t || ' '))); const add = d.filter(x => x[0] === 'add').length, del = d.filter(x => x[0] === 'del').length; st.textContent = add || del ? `${add} satır eklendi · ${del} satır silindi · ${d.length - add - del} aynı` : 'Metinler aynı.'; };
    [a, b].forEach(t => t.addEventListener('input', run));
    ctx.el.append(card(grid(2, h('div', label('ESKİ'), a), h('div', label('YENİ'), b)), toggle('Büyük-küçük harfi yok say', false, v => { ignCase = v; run(); }).el, toggle('Boşlukları yok say', false, v => { ignWs = v; run(); }).el), card(st, out)); run();
  } },

  '08.06': { mount(ctx) { // Tekrar temizleyici
    const ta = persistArea(ctx, 'text', 'elma\narmut\nElma\nkiraz\narmut\n\nüzüm', { rows: 8 }), out = textarea({ rows: 8, readOnly: true }), st = note(''); let ci = true, trim = true, empty = true;
    const run = () => { const seen = new Set(), res = []; let dup = 0; for (let l of ta.value.split('\n')) { if (trim) l = l.trim(); if (empty && !l) continue; const k = ci ? l.toLocaleLowerCase(TR) : l; if (seen.has(k)) { dup++; continue; } seen.add(k); res.push(l); } out.value = res.join('\n'); st.textContent = `${dup} tekrar kaldırıldı · ${res.length} benzersiz satır`; };
    ta.addEventListener('input', run); run();
    ctx.el.append(card(ta, toggle('Büyük-küçük harf duyarsız', ci, v => { ci = v; run(); }).el, toggle('Baş/son boşlukları kırp', trim, v => { trim = v; run(); }).el, toggle('Boş satırları kaldır', empty, v => { empty = v; run(); }).el), card(st, out, row(btn('Sonucu kopyala', () => copy(out.value), 'primary'), btn('Girdiye uygula', () => { ta.value = out.value; ctx.store.set('text', ta.value); run(); }))));
  } },

  '08.07': { mount(ctx) { // Satır sıralayıcı
    const ta = persistArea(ctx, 'text', 'Şule\nçınar\nZeynep\nIşık\nİpek\nAhmet\nümit\nOğuz\n10. madde\n2. madde', { rows: 9 }), out = textarea({ rows: 9, readOnly: true }); let mode = 'az';
    const coll = new Intl.Collator(TR, { numeric: true, sensitivity: 'base' });
    const seg = segmented([['az', 'A→Z'], ['za', 'Z→A'], ['len', 'Uzunluk'], ['rev', 'Ters çevir'], ['rnd', 'Karıştır']], mode, v => { mode = v; run(); });
    function run() { let L = ta.value.split('\n'); if (mode === 'az') L.sort(coll.compare); else if (mode === 'za') L.sort((x, y) => coll.compare(y, x)); else if (mode === 'len') L.sort((x, y) => [...x].length - [...y].length || coll.compare(x, y)); else if (mode === 'rev') L.reverse(); else { const a = new Uint32Array(L.length); crypto.getRandomValues(a); for (let i = L.length - 1; i > 0; i--) { const j = a[i] % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } } out.value = L.join('\n'); }
    ta.addEventListener('input', run); run();
    ctx.el.append(card(ta), card(seg.el, h('div.spacer'), out, row(btn('Kopyala', () => copy(out.value), 'primary'))), card(note('Türkçe alfabe sırası kullanılır (Ç, Ğ, I/İ, Ö, Ş, Ü doğru yerde) ve sayılar doğal sıralanır: 2 < 10.')));
  } },

  '08.08': { mount(ctx) { // ASCII/Unicode
    const ta = persistArea(ctx, 'text', 'Şğ €😀', { rows: 3 }), grid_ = h('div.chars'); let fmt_ = 'hex';
    const seg = segmented([['hex', 'U+ / Hex'], ['dec', 'Ondalık'], ['bin', 'İkili'], ['utf8', 'UTF-8 bayt']], fmt_, v => { fmt_ = v; up(); });
    const conv = h('div'), enc = h('div.list');
    function up() {
      const cps = [...ta.value].slice(0, 400);
      grid_.replaceChildren(...cps.map(c => { const cp = c.codePointAt(0), u8 = [...new TextEncoder().encode(c)].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
        const v = fmt_ === 'hex' ? 'U+' + cp.toString(16).toUpperCase().padStart(4, '0') : fmt_ === 'dec' ? String(cp) : fmt_ === 'bin' ? cp.toString(2).padStart(8, '0') : u8; return h('div', { title: v, onclick: () => copy(v), style: { cursor: 'pointer' } }, h('b', c === ' ' ? '␠' : c === '\n' ? '↵' : c), h('small', v)); }));
      const all = { 'Ondalık kodlar': cps.map(c => c.codePointAt(0)).join(' '), 'Hex (U+)': cps.map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' '), 'HTML varlıkları': cps.map(c => `&#${c.codePointAt(0)};`).join(''), 'JS kaçış': cps.map(c => { const p = c.codePointAt(0); return p < 128 ? c : `\\u{${p.toString(16)}}`; }).join(''), 'URL kodlama': encodeURIComponent(ta.value) };
      enc.replaceChildren(...Object.entries(all).map(([k, v]) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(v) }, h('div.grow', h('small', k), h('div.mono', { style: { wordBreak: 'break-all', fontSize: '13px' } }, v)))));
    }
    const back = field('Koddan metne (ondalık, hex veya U+ ile ayrılmış)', { value: '', placeholder: '72 101 U+1F600 0x41', inputmode: 'text' }), backOut = h('div.out');
    back.input.addEventListener('input', () => { try { backOut.textContent = back.value.trim().split(/[\s,]+/).filter(Boolean).map(t => String.fromCodePoint(/^(u\+|0x)/i.test(t) ? parseInt(t.replace(/^(u\+|0x)/i, ''), 16) : parseInt(t, 10))).join(''); } catch { backOut.textContent = 'Geçersiz kod'; } });
    ta.addEventListener('input', up); up(); void conv;
    ctx.el.append(card(ta, h('div.spacer'), seg.el), card(grid_), card(label('KODLAMALAR (DOKUN: KOPYALA)'), enc), card(back.el, backOut));
  } },

  '08.09': { mount(ctx) { // Mors
    const ta = persistArea(ctx, 'text', 'SOS MERHABA', { rows: 3 }), mo = textarea({ rows: 3, class: 'mono' }), lamp = h('div.morse-lamp'); let wpm = ctx.store.get('wpm', 15), playing = null;
    const enc = s => s.toLocaleUpperCase(TR).split(/\s+/).filter(Boolean).map(w => [...w].map(c => MORSE[c] || '').filter(Boolean).join(' ')).join(' / ');
    const dec = s => s.trim().split(/\s*\/\s*|\s{3,}/).map(w => w.split(/\s+/).map(c => RMORSE[c.replace(/·/g, '.').replace(/[−–—_]/g, '-')] || (c ? '�' : '')).join('')).join(' ');
    ta.addEventListener('input', () => { mo.value = enc(ta.value); }); mo.addEventListener('input', () => { ta.value = dec(mo.value); ctx.store.set('text', ta.value); }); mo.value = enc(ta.value);
    const sp = segmented([[10, '10 WPM'], [15, '15'], [20, '20'], [25, '25']], wpm, v => { wpm = +v; ctx.store.set('wpm', wpm); });
    const play = (light, sound, vib) => {
      if (playing) { playing.stop = true; playing = null; lamp.classList.remove('on'); return; }
      const unit = 1.2 / wpm, seq = []; mo.value.trim().split('').forEach(c => { if (c === '.') seq.push([1, 1], [0, 1]); else if (c === '-') seq.push([1, 3], [0, 1]); else if (c === ' ') seq.push([0, 2]); else if (c === '/') seq.push([0, 2]); });
      const st = { stop: false }; playing = st; const ac = ctx.fb.unlock && ctx.fb.unlock();
      let t = 0; const t0 = performance.now(); void ac;
      seq.forEach(([on, d]) => { const at = t; if (on) { const ms = d * unit * 1000; ctx.later(() => { if (st.stop) return; if (light) lamp.classList.add('on'); if (sound) ctx.fb.beep(650, d * unit, .35, 0, 'sine'); if (vib) navigator.vibrate?.(ms); }, at * 1000); ctx.later(() => lamp.classList.remove('on'), (at + d * unit) * 1000); } t += d * unit; });
      ctx.later(() => { if (playing === st) playing = null; }, t * 1000); void t0;
    };
    ctx.el.append(card(label('METİN'), ta, h('div.spacer'), label('MORS (· − , harf arası boşluk, kelime arası /)'), mo, row(btn('Kopyala', () => copy(mo.value)))),
      card(lamp, sp.el, h('div.spacer'), row(btn('Ses + ışık', () => play(true, true, false), 'primary'), btn('Sadece ışık', () => play(true, false, false)), 'vibrate' in navigator ? btn('Titreşim', () => play(false, false, true)) : null)),
      card(note('Uluslararası Mors kodu. Ç, Ğ, Ö, Ş, Ü ve İ için yaygın kullanılan genişletilmiş kodlar uygulanır. Zamanlama PARIS standardına göre: 1 birim = 1,2 / WPM saniye.')));
  } },

  '08.10': { mount(ctx) { // Base64
    const a = persistArea(ctx, 'text', 'Merhaba Dünya! 🌍', { rows: 5 }), b = textarea({ rows: 5, class: 'mono' }), err = note(''); let url = false;
    const toB64 = s => { const by = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode(...by.subarray(i, i + 0x8000)); let r = btoa(bin); if (url) r = r.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return r; };
    const fromB64 = s => { s = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))); };
    const enc = () => { b.value = toB64(a.value); err.textContent = ''; }, dec = () => { try { a.value = fromB64(b.value); ctx.store.set('text', a.value); err.textContent = ''; } catch { err.textContent = 'Geçerli bir Base64 metni değil veya UTF-8 olmayan ikili veri içeriyor.'; } };
    a.addEventListener('input', enc); b.addEventListener('input', dec); enc();
    const file = h('input', { type: 'file', onchange: () => { const f = file.files[0]; if (!f) return; if (f.size > 5e6) return toast('En fazla 5 MB'); const r = new FileReader(); r.onload = () => { b.value = r.result; err.textContent = `${f.name} → data URL (${fmt(r.result.length / 1024, 0)} KB)`; }; r.readAsDataURL(f); } });
    ctx.el.append(card(label('METİN (UTF-8)'), a, h('div.spacer'), label('BASE64'), b, err, toggle('URL güvenli (base64url)', false, v => { url = v; enc(); }).el, row(btn('Base64’ü kopyala', () => copy(b.value), 'primary'), btn('Metni kopyala', () => copy(a.value)))), card(label('DOSYAYI DATA URL’YE ÇEVİR'), file));
  } },

  '08.11': { mount(ctx) { // TTS
    if (!('speechSynthesis' in window)) { ctx.el.append(card(note('Bu tarayıcı metin seslendirmeyi desteklemiyor.'))); return; }
    const ss = speechSynthesis, ta = persistArea(ctx, 'text', 'Merhaba! Ben Toolest. Yazdığın her şeyi sesli okuyabilirim.', { rows: 6 }), vs = h('select.input'); let voices = [];
    const rate = h('input', { type: 'range', min: .5, max: 2, step: .05, value: ctx.store.get('rate', 1) }), pitch = h('input', { type: 'range', min: 0, max: 2, step: .05, value: ctx.store.get('pitch', 1) }), prog = h('div.out', { style: { minHeight: '2.6em' } });
    const load = () => { voices = ss.getVoices().sort((a, b) => (b.lang.startsWith('tr') - a.lang.startsWith('tr')) || a.lang.localeCompare(b.lang)); const keep = ctx.store.get('voice', ''); vs.replaceChildren(...voices.map((v, i) => h('option', { value: i, selected: v.voiceURI === keep }, `${v.name} · ${v.lang}${v.localService ? '' : ' (çevrimiçi)'}`))); if (!voices.length) vs.append(h('option', 'Varsayılan ses')); };
    load(); ctx.listen(ss, 'voiceschanged', load); vs.addEventListener('change', () => ctx.store.set('voice', voices[+vs.value]?.voiceURI || ''));
    const speak = () => { ss.cancel(); const u = new SpeechSynthesisUtterance(ta.value); const v = voices[+vs.value]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'tr-TR'; u.rate = +rate.value; u.pitch = +pitch.value; ctx.store.set('rate', +rate.value); ctx.store.set('pitch', +pitch.value);
      u.onboundary = e => { if (e.name !== 'word') return; const t = ta.value, s = e.charIndex, en = s + (e.charLength || (t.slice(s).match(/^\S+/) || [''])[0].length); prog.replaceChildren(t.slice(Math.max(0, s - 60), s), h('mark', { style: { background: 'var(--accent)', color: '#000', borderRadius: '4px', padding: '0 2px' } }, t.slice(s, en)), t.slice(en, en + 60)); };
      u.onend = () => prog.textContent = ''; ss.speak(u); };
    ctx.cleanup(() => ss.cancel());
    ctx.el.append(card(ta, h('div.spacer'), prog, row(btn('Oku', speak, 'primary big'), btn('Duraklat', () => ss.paused ? ss.resume() : ss.pause()), btn('Durdur', () => ss.cancel()))),
      card(h('label.field', h('span.field-l', 'Ses'), h('span.field-box', vs)), h('div.spacer'), row(h('span', 'Hız'), h('small', '0,5× – 2×')), rate, row(h('span', 'Ton'), h('small', 'düşük – yüksek')), pitch), card(note('Sesler cihazın işletim sistemi tarafından sağlanır; Türkçe ses yüklü değilse sistem ayarlarından indirilebilir. “Çevrimiçi” sesler metni sağlayıcının sunucusuna gönderebilir.')));
  } },

  '08.12': { mount(ctx) { // Lorem
    let lang = 'la', unit = 'p'; const n = field('Adet', { value: 3, inputmode: 'numeric' }), out = textarea({ rows: 12, readOnly: true });
    const ls = segmented([['la', 'Lorem ipsum'], ['tr', 'Türkçe dolgu']], lang, v => { lang = v; gen(); }), us = segmented([['p', 'Paragraf'], ['s', 'Cümle'], ['w', 'Kelime']], unit, v => { unit = v; gen(); });
    const R = k => crypto.getRandomValues(new Uint32Array(1))[0] % k;
    const sent = W => { const k = 6 + R(10), s = Array.from({ length: k }, () => W[R(W.length)]); s[0] = s[0][0].toLocaleUpperCase(lang === 'tr' ? TR : 'en') + s[0].slice(1); return s.join(' ') + (R(6) ? '.' : '?'); };
    const para = (W, first) => { const s = Array.from({ length: 3 + R(4) }, () => sent(W)); if (first && lang === 'la') s[0] = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'; return s.join(' '); };
    function gen() { const W = lang === 'la' ? LOREM : TRDOLGU, k = Math.max(1, Math.min(200, Math.round(+n.value) || 1));
      out.value = unit === 'p' ? Array.from({ length: k }, (_, i) => para(W, i === 0)).join('\n\n') : unit === 's' ? Array.from({ length: k }, () => sent(W)).join(' ') : Array.from({ length: k }, () => W[R(W.length)]).join(' '); }
    n.input.addEventListener('input', gen); gen();
    ctx.el.append(card(ls.el, h('div.spacer'), us.el, h('div.spacer'), n.el, row(btn('Yeniden üret', gen), btn('Kopyala', () => copy(out.value), 'primary'))), card(out));
  } },
};
void select; void list;
