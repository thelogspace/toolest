// 08 Script — text tools. Everything runs locally; Turkish-aware (İ/ı, locale casing and sorting).
import { ask } from '../ui.js';
import { sketch } from '../lib/sketch.js';
import { h, card, row, grid, btn, stat, field, segmented, note, label, css, fmt, toast, copy, download, textarea, toggle, select, list, li } from '../ui.js';

css('script', `
.cd-fmts,.te-ops{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.cd-card{display:flex;flex-direction:column;gap:6px}.cd-card textarea{flex:1 1 0;min-height:70px;resize:none}
.cd-l{display:flex;align-items:center;gap:8px;min-height:34px}.cd-l>span{font-weight:700;font-size:14px;letter-spacing:.02em}.cd-l small{flex:1;color:var(--muted);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cd-l>span+.btn,.cd-l>span+button{margin-left:auto}.cd-l .btn{min-height:32px;padding:0 10px;font-size:13.5px}
.cd-err:empty{display:none}.cd-err{margin:0}
.cd-lamp{flex:none;width:16px;height:16px;border-radius:50%;background:var(--fill2);transition:background .03s,box-shadow .03s}.cd-lamp.on{background:#fff2b8;box-shadow:0 0 14px 4px rgba(255,220,120,.7)}.cd-lamp[hidden]{display:none}
.te-chain{display:flex;flex-wrap:wrap;gap:6px}
.te-step{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 4px 0 10px;border-radius:99px;background:color-mix(in srgb,var(--accent) 14%,var(--fill2));font-size:13.5px;font-weight:600}
.te-step em{font-style:normal;font-size:11px;font-weight:800;color:var(--accent-text,var(--accent))}
.te-step button{all:unset;width:32px;height:34px;margin-right:-4px;border-radius:99px;display:grid;place-items:center;color:var(--muted);cursor:pointer;font-size:17px}
.te-add{all:unset;height:34px;padding:0 12px;border-radius:99px;box-shadow:inset 0 0 0 1.5px var(--line);font-size:13.5px;font-weight:600;color:var(--accent-text,var(--accent));cursor:pointer}
.te-pick{display:flex;flex-direction:column;gap:8px;margin-top:10px}.te-pick[hidden]{display:none}.te-g small{display:block;color:var(--muted);font-size:12px;margin-bottom:4px}
.te-st{color:var(--muted);font-size:12.5px;margin-left:auto}
.te-area{min-height:96px;height:15vh;max-height:240px}
.ta-in{min-height:96px;height:16vh;max-height:220px}.ta-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px}.ta-grid .stat{padding:8px 11px}.ta-grid .stat-l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ta-grid .stat-v{white-space:nowrap;margin-top:1px}
.ta-top{display:flex;flex-wrap:wrap;gap:6px}.ta-top small{color:var(--muted)}
.ta-w{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:99px;background:var(--fill2);font-size:13.5px}.ta-w b{color:var(--accent-text,var(--accent));font-size:12.5px}
.ta-lim{display:flex;flex-direction:column;gap:6px;margin-top:8px;font-size:14px}.ta-lim[hidden]{display:none}.ta-lim i{display:block;height:8px;border-radius:5px;background:var(--fill2);overflow:hidden}.ta-lim b{display:block;height:100%;background:var(--accent);border-radius:5px}.ta-lim.over b{background:#f87171}.ta-lim.over span{color:#f87171}
.area.tall{min-height:42vh;font-size:16px;line-height:1.55}
.qn{display:flex;flex-direction:column;gap:10px}.qn-bar{display:flex;align-items:center;gap:8px}.qn-bar .btn{flex:none;width:44px;min-height:44px;padding:0;font-size:22px}.qn-bar .btn:disabled{opacity:.35}.qn-t{flex:1;background:var(--fill2);border:none;border-radius:12px;min-height:44px;min-width:0;text-align:center;line-height:1.25}.qn-t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.qn-t small{color:var(--dim);font-size:12px}
.qn .qn-area{flex:1 1 auto;min-height:0;resize:none;font-size:18px;line-height:1.5}.qn .qn-info{margin:0}.qn .row{flex-wrap:nowrap}.qn .sketch .row{gap:5px}.qn .sketch .row button{font-size:13px;min-height:42px;flex:1!important}.qn .row .btn{min-width:0;padding-left:6px;padding-right:6px}
.diff{font:13px/1.55 var(--mono);white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto;border-radius:12px;background:var(--fill2);box-shadow:inset 0 0 0 1px var(--line);padding:10px}
.diff .add{background:rgba(74,222,128,.16);color:#bbf7d0}html[data-theme="light"] .diff .add{color:#0b5223}html[data-theme="light"] .diff .del{color:#7f1219}.diff .del{background:rgba(248,113,113,.16);color:#fecaca;text-decoration:line-through;text-decoration-color:rgba(248,113,113,.6)}
.diff div{padding:0 6px;border-radius:4px}.diff div.add::before{content:'+ ';opacity:.6}.diff div.del::before{content:'− ';opacity:.6}.diff div.same::before{content:'  '}
.morse-lamp{width:110px;height:110px;margin:8px auto;border-radius:50%;background:#1b2030;transition:background .03s,box-shadow .03s}.morse-lamp.on{background:#fff7d6;box-shadow:0 0 60px 10px rgba(255,240,180,.7)}
.chips .chip.on{border-color:var(--accent);box-shadow:0 0 22px -8px var(--accent);color:var(--accent-ink)}
.chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.chars>div{background:var(--fill2);border-radius:10px;padding:8px;text-align:center}.chars b{display:block;font-size:26px}.chars small{font-family:var(--mono);color:var(--dim)}`);

const TR = 'tr-TR';
const persistArea = (ctx, key, def, attrs = {}) => {
  // A transferred result is a temporary draft. Leave the local draft intact.
  if (key === 'text' && ctx.incoming !== undefined) return textarea({value:ctx.incoming,...attrs});
  const t = textarea({ value: ctx.store.get(key, def), ...attrs }); t.addEventListener('input', () => ctx.store.set(key, t.value)); return t; };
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
  '08.01': { noDock: true, mount(ctx) { // Hızlı not: one screen, no scrolling. Notes page with ‹ ›; long text shrinks the type to fit
    ctx.fit = true;
    const S = ctx.store, notes = S.get('notes', [{ id: 1, text: '', t: Date.now() }]); let cur = S.get('cur', notes[0].id);
    const ta = textarea({ class: 'qn-area', placeholder: 'Yazmaya başla… Notun bu cihaza kaydedilir.' }), info = h('p.note.qn-info.keep');
    const ttl = h('b'), pos = h('small'), prev = btn('‹', () => go(-1)), next = btn('›', () => go(1)), add = btn('+', () => { const n = { id: Date.now(), text: '', t: Date.now() }; notes.unshift(n); cur = n.id; ta.value = ''; save(); drawing.refresh(); if (!ta.hidden) ta.focus(); });
    [[prev, 'Önceki not'], [next, 'Sonraki not'], [add, 'Yeni not']].forEach(([b, l]) => b.setAttribute('aria-label', l));
    const get = () => notes.find(n => n.id === cur) || notes[0];
    const title = n => (n.text.trim().split('\n')[0] || (n.ink?.length ? 'Kroki' : 'Boş not')).slice(0, 40);
    // the type steps down (18 → 12 px) until the note fits the box; only a note longer than that scrolls inside the box
    const fitType = () => { if (!ta.clientHeight) return; let f = 18; ta.style.fontSize = f + 'px'; while (f > 12 && ta.scrollHeight > ta.clientHeight + 1) ta.style.fontSize = --f + 'px'; };
    const bar = () => { const i = notes.indexOf(get()); ttl.textContent = title(get()); pos.textContent = notes.length > 1 ? `${i + 1} / ${notes.length} ▾` : 'Notlarım ▾'; prev.disabled = i <= 0; next.disabled = i >= notes.length - 1; };
    const save = (changed=true) => { const n = get(); n.text = ta.value; if (changed) n.t = Date.now(); S.set('notes', notes); S.set('cur', cur); info.textContent = `${words(ta.value).length} kelime · ${ta.value.length} karakter · ${new Date(n.t).toLocaleTimeString(TR, { hour: '2-digit', minute: '2-digit' })}`; bar(); fitType(); if (n.ink?.length) info.textContent += ' · Çizim var'; };
    const go = d => { const i = notes.indexOf(get()) + d; if (i < 0 || i >= notes.length) return; ta.value === get().text || save(); cur = notes[i].id; ta.value = notes[i].text; save(false); drawing.refresh(); ctx.fb.tick(); };
    ta.addEventListener('input', save);
    const ro = new ResizeObserver(fitType); ro.observe(ta); ctx.cleanup(() => ro.disconnect());
    const del = btn('Sil', async () => { if (!await ask('Bu not ve varsa çizimi silinsin mi?')) return; const i = notes.findIndex(n => n.id === cur); notes.splice(i, 1); if (!notes.length) notes.push({ id: Date.now(), text: '', t: Date.now() }); cur = notes[Math.min(i, notes.length - 1)].id; ta.value = get().text; save(false); drawing.refresh(); }, 'ghost danger');
    ta.value = get().text; save(false);
    const drawing = sketch(get,save);
    function browse() {
      const panel = ctx.sheet({title:'Notlarım',detent:'tall',cls:'notes-list'});
      const query = h('input.input',{type:'search',placeholder:'Notlarda ara', 'aria-label':'Notlarda ara'});
      const results = h('div.group');
      const fold = text => text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i');
      const render = () => {
        const q = fold(query.value.trim());
        const matches = notes.filter(n => !q || fold(n.text).includes(q));
        results.replaceChildren(...matches.map(n => h('button.set-link', {
          type:'button', onclick:() => {
            go(notes.indexOf(n)-notes.indexOf(get()));
            const mode = !n.text && n.ink?.length ? 'draw' : 'text';
            modes.set(mode); show(mode); panel.close();
          }
        },h('span.set-t',h('b',title(n)),h('small',
          (n.id === cur ? 'Açık · ' : '')+(n.ink?.length ? 'Çizim · ' : '')+new Date(n.t).toLocaleDateString('tr-TR'))))));
        if (!matches.length) results.append(note('Eşleşen not yok.'));
      };
      query.oninput = render;
      panel.body.append(query,results); render();
    }
    for(const [button,label] of [[prev,'Önceki not'],[next,'Sonraki not'],[add,'Yeni not']])button.setAttribute('aria-label',label);
    const more=btn('Diğer',()=>{
      const menu=ctx.sheet({title:'Not işlemleri',detent:'half'});
      menu.body.append(btn('Analiz',()=>ctx.afterSheet(()=>ctx.sendText('08.02',ta.value))),
        btn('Etkinlik planla',()=>{
          const name=ta.value.trim().split('\n')[0].slice(0,80);
          if(!name)return toast('Önce not yaz');
          ctx.afterSheet(()=>ctx.planEvent(name,new Date(Date.now()+86400000)));
        }),
        btn('Listeye dönüştür',()=>{
          const lines=ta.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
          if (!lines.length) return toast('Önce bir satır yaz');
          const S=ctx.listStore();
          const items=S.get('list',[]);
          S.set('list',[...items,...lines.map(t=>({t,d:false}))]);
          menu.close(); toast(lines.length+' madde kontrol listesine eklendi');
        }),btn('İndir',async()=>{await download(ta.value,'not.txt');},'ghost'),
        btn('Sil',()=>ctx.afterSheet(()=>del.click()),'danger'));
    },'ghost');
    const textActions = row(btn('Kopyala', () => copy(ta.value)), navigator.share ? btn('Paylaş', () => navigator.share({text:ta.value}).catch(()=>{})) : null,more);
    const initial = S.get('tab',null) || ((!get().text && get().ink?.length) ? 'draw':'text');
    ctx.currentTab = () => ta.hidden ? {tab:'draw',label:'Çizim'} : {tab:'text',label:'Metin'};
    S.set('tab',null);
    const modes = segmented([['text','Metin'],['draw','Çizim']], initial, show);
    function show(mode) {
      ta.hidden = textActions.hidden = mode === 'draw';
      drawing.el.hidden = !ta.hidden;
      if (ta.hidden) drawing.refresh(); else fitType();
    }
    show(initial);
    ctx.el.append(h('div.hub-bar',modes.el), h('section.card.grow.qn', h('div.qn-bar',prev,h('button.qn-t',{type:'button',onclick:browse,'aria-label':'Notlarım'},ttl,pos),next,add),ta,drawing.el,info,textActions),
      card(note('Notlar yalnızca bu cihazda, tarayıcının yerel deposunda saklanır. ‹ › ile notlar arasında geçersin, + yeni not açar. Uzun bir notta yazı küçülerek kutuya sığar.')));
  } },

  '08.02': { mount(ctx) { // Metin analizörü: one text, every count
    const S = ctx.store; let limit = S.get('lim', 0);
    const ta = persistArea(ctx, 'text', '', { class: 'ta-in', placeholder: 'Metni yapıştır veya yaz…', 'aria-label': 'Metin' });
    const seg_ = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(TR, { granularity: 'grapheme' }) : null;
    const K = [['w', 'Kelime'], ['c', 'Karakter'], ['cn', 'Boşluksuz'], ['se', 'Cümle'], ['p', 'Paragraf'], ['l', 'Satır'], ['by', 'Bayt'], ['sms', 'SMS'], ['u', 'Farklı'], ['r', 'Okuma'], ['sp', 'Konuşma'], ['al', 'Ort. harf']];
    const s = Object.fromEntries(K.map(([k, n]) => [k, stat(n)]));
    const top = h('div.ta-top'), lim = h('div.ta-lim', h('span'), h('i', h('b')));
    const limSeg = segmented([[0, 'Sınırsız'], [160, 'SMS'], [280, 'X 280'], [2200, 'Instagram']], limit, v => { limit = +v; S.set('lim', limit); up(); });
    function up() {
      const t = ta.value, w = words(t), wl = w.map(x => x.toLocaleLowerCase(TR)), gr = seg_ ? [...seg_.segment(t)].length : [...t].length;
      const gsm = /^[\x20-\x7E\n\r£¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¡ÄÖÑÜ§¿äöñüà€]*$/.test(t), per = gsm ? (t.length <= 160 ? 160 : 153) : (t.length <= 70 ? 70 : 67);
      const m = x => x < 1 ? `${Math.max(w.length ? 1 : 0, Math.round(x * 60))} sn` : `${fmt(x, 1)} dk`;
      s.w.set(fmt(w.length)); s.c.set(fmt(gr)); s.cn.set(fmt(t.replace(/\s/g, '').length)); s.se.set(fmt(sentences(t).length)); s.p.set(fmt(t.split(/\n\s*\n/).filter(x => x.trim()).length));
      s.l.set(fmt(t ? t.split('\n').length : 0)); s.by.set(fmt(new TextEncoder().encode(t).length)); s.sms.set(t.length ? `${Math.ceil(t.length / per)}${gsm ? '' : ' U'}` : '0');
      s.u.set(fmt(new Set(wl).size)); s.r.set(m(w.length / 200)); s.sp.set(m(w.length / 130)); s.al.set(w.length ? fmt(w.reduce((a, x) => a + [...x].length, 0) / w.length, 1) : '—');
      const freq = {}; wl.filter(x => [...x].length > 2).forEach(x => freq[x] = (freq[x] || 0) + 1);
      const best = Object.entries(freq).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 10);
      top.replaceChildren(...(best.length ? best.map(([k, v]) => h('span.ta-w', k, h('b', v))) : [h('small', 'En az iki kez geçen kelimeler burada görünür.')]));
      lim.hidden = !limit; if (limit) { lim.firstChild.textContent = `${fmt(gr)} / ${fmt(limit)} karakter${gr > limit ? ` · ${fmt(gr - limit)} fazla` : ''}`; const b = lim.querySelector('b'); b.style.width = Math.min(100, gr / limit * 100) + '%'; lim.classList.toggle('over', gr > limit); }
    }
    ta.addEventListener('input', up); up();
    const hero = card(ta);
    ctx.el.append(hero, card(h('div.ta-grid', ...K.map(([k]) => s[k].el)), limSeg.el, lim), card(label('SIK KULLANILAN KELİMELER'), top),
      card(note('Okuma hızı dakikada 200, konuşma hızı dakikada 130 kelime varsayılır (Türkçe ortalaması). Karakter, ekranda görünen harf sayısıdır (emoji ve birleşik harfler tek sayılır). SMS: Türkçe karakter ya da emoji varsa mesaj Unicode olur ve parça başına 70 karakter sığar (sayının yanında U görünür). Bayt: UTF-8 boyutu. Ort. harf: kelime başına ortalama harf.')));
    ctx.hero = hero; hero.classList.add('hero-area');
  } },

  '08.04': { mount(ctx) { // Metin düzenleyici: a chain of steps (case, form, lines), the result follows each change
    const S = ctx.store, coll = new Intl.Collator(TR, { numeric: true, sensitivity: 'base' });
    const title = s => s.toLocaleLowerCase(TR).replace(/(^|[\s\-“"'(])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(TR));
    const sentence = s => s.toLocaleLowerCase(TR).replace(/(^\s*|[.!?…]\s+)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(TR));
    const parts = s => s.normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const ascii = s => s.replace(/[çÇğĞıİöÖşŞüÜ]/g, c => ({ ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' })[c]);
    const perLine = f => s => s.split('\n').map(f).join('\n'), lines = f => s => f(s.split('\n')).join('\n');
    const OPS = {
      upper: ['BÜYÜK HARF', 'Harf', s => s.toLocaleUpperCase(TR)], lower: ['küçük harf', 'Harf', s => s.toLocaleLowerCase(TR)], title: ['Başlık Biçimi', 'Harf', title],
      sentence: ['Cümle biçimi', 'Harf', sentence], swap: ['bÜYÜK↔küçük', 'Harf', s => [...s].map(c => c === c.toLocaleUpperCase(TR) ? c.toLocaleLowerCase(TR) : c.toLocaleUpperCase(TR)).join('')],
      ascii: ['Türkçe karaktersiz', 'Harf', ascii],
      camel: ['camelCase', 'Biçim', perLine(l => parts(ascii(l)).map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join(''))],
      pascal: ['PascalCase', 'Biçim', perLine(l => parts(ascii(l)).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(''))],
      snake: ['snake_case', 'Biçim', perLine(l => parts(ascii(l)).map(w => w.toLowerCase()).join('_'))], kebab: ['kebab-case', 'Biçim', perLine(l => parts(ascii(l)).map(w => w.toLowerCase()).join('-'))],
      squeeze: ['Fazla boşlukları sil', 'Biçim', perLine(l => l.replace(/[ \t]+/g, ' '))],
      trim: ['Satırları kırp', 'Satır', perLine(l => l.trim())], noempty: ['Boş satırları sil', 'Satır', lines(L => L.filter(l => l.trim()))],
      dedupe: ['Tekrarları sil', 'Satır', lines(L => { const seen = new Set(); return L.filter(l => { const k = l.trim().toLocaleLowerCase(TR); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; }); })],
      az: ['Sırala A→Z', 'Satır', lines(L => [...L].sort(coll.compare))], za: ['Sırala Z→A', 'Satır', lines(L => [...L].sort((a, b) => coll.compare(b, a)))],
      len: ['Uzunluğa göre', 'Satır', lines(L => [...L].sort((a, b) => [...a].length - [...b].length || coll.compare(a, b)))],
      rev: ['Ters çevir', 'Satır', lines(L => [...L].reverse())], mix: ['Karıştır', 'Satır', lines(L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })],
      num: ['Numarala', 'Satır', lines(L => L.map((l, i) => `${i + 1}. ${l}`))],
    };
    let steps = S.get('steps', ['dedupe', 'az']).filter(k => OPS[k]);
    const ta = persistArea(ctx, 'text', 'elma\nArmut\nelma\n\nkiraz\nçilek\narmut', { rows: 4, class: 'te-area', 'aria-label': 'Metin' }), out = textarea({ rows: 4, class: 'te-area', readOnly: true, 'aria-label': 'Sonuç' }), st = h('small.te-st');
    const chain = h('div.te-chain'), pick = h('div.te-pick'); pick.hidden = true;
    function run() {
      let v = ta.value; for (const k of steps) v = OPS[k][2](v); out.value = v;
      const a = ta.value.split('\n').length, b = v.split('\n').length; st.textContent = steps.length ? `${steps.length} işlem · ${a} → ${b} satır` : 'İşlem ekle';
    }
    function renderChain() {
      S.set('steps', steps);
      chain.replaceChildren(...steps.map((k, i) => h('span.te-step', h('em', i + 1), OPS[k][0], h('button', { type: 'button', 'aria-label': `${OPS[k][0]} kaldır`, onclick: () => { steps.splice(i, 1); renderChain(); run(); ctx.fb.tick(); } }, '×'))),
        h('button.te-add', { type: 'button', 'aria-expanded': String(!pick.hidden), onclick: () => { pick.hidden = !pick.hidden; renderChain(); ctx.fb.tick(); } }, pick.hidden ? '+ İşlem ekle' : 'Kapat'));
    }
    const groups = ['Harf', 'Biçim', 'Satır'];
    pick.append(...groups.map(g => h('div.te-g', h('small', g), h('div.te-ops', Object.entries(OPS).filter(([, o]) => o[1] === g).map(([k, o]) => h('button.hub-chip', { type: 'button', onclick: () => { if (steps.length >= 12) return toast('En çok 12 işlem'); steps.push(k); renderChain(); run(); ctx.fb.tick(); } }, o[0]))))));
    ta.addEventListener('input', run); renderChain(); run();
    ctx.el.append(card(h('div.cd-l', h('span', 'Metin'), btn('Temizle', () => { ta.value = ''; if (ctx.incoming===undefined) S.set('text', ''); run(); }, 'ghost')), ta),
      card(h('div.cd-l', h('span', 'İşlemler (sırayla)'), steps.length ? btn('Hepsini kaldır', () => { steps = []; renderChain(); run(); }, 'ghost') : null), chain, pick),
      card(h('div.cd-l', h('span', 'Sonuç'), st), out, row(btn('Kopyala', () => copy(out.value), 'primary'), btn('Sonucu metne al', () => { ta.value = out.value; if (ctx.incoming===undefined) S.set('text', ta.value); steps = []; renderChain(); run(); toast('Sonuç metne alındı; yeni işlemler ekleyebilirsin'); }))));
  } },

  '08.05': { mount(ctx) { // Metin karşılaştırma
    const a = persistArea(ctx, 'a', 'Elma\nArmut\nKiraz\nÜzüm', { rows: 6, placeholder: 'Eski metin' }), b = persistArea(ctx, 'b', 'Elma\nKiraz\nÜzüm\nKarpuz', { rows: 6, placeholder: 'Yeni metin' }), out = h('div.diff'), st = note(''); let ignCase = false, ignWs = false;
    const run = () => { const norm = s => { if (ignWs) s = s.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).join('\n'); if (ignCase) s = s.toLocaleLowerCase(TR); return s; };
      const d = diffLines(norm(a.value), norm(b.value)); if (!d) { out.textContent = 'Metinler bu cihazda karşılaştırmak için çok uzun (≈2000 satır sınırı).'; return; }
      out.replaceChildren(...d.map(([k, t]) => h('div.' + k, t || ' '))); const add = d.filter(x => x[0] === 'add').length, del = d.filter(x => x[0] === 'del').length; st.textContent = add || del ? `${add} satır eklendi · ${del} satır silindi · ${d.length - add - del} aynı` : 'Metinler aynı.'; };
    [a, b].forEach(t => t.addEventListener('input', run));
    const fields = grid(2, h('div', label('ESKİ'), a), h('div', label('YENİ'), b));
    fields.classList.add('compare-fields');
    ctx.el.append(card(fields, toggle('Büyük-küçük harfi yok say', false, v => { ignCase = v; run(); }).el, toggle('Boşlukları yok say', false, v => { ignWs = v; run(); }).el), card(st, out)); run();
  } },

  'x08.08': { mount(ctx) { // Kod dönüştürücü › Metin: Unicode, ASCII, ikilik, onaltılık, Mors, Base64; both ways
    ctx.fit = true;
    const S = ctx.store, FMT = [['uni', 'Unicode'], ['ascii', 'ASCII'], ['bin', 'İkilik'], ['hex', 'Onaltılık'], ['morse', 'Mors'], ['b64', 'Base64']];
    let f = S.get('fmt', 'uni'); if (!FMT.some(x => x[0] === f)) f = 'uni';
    const u8 = s => new TextEncoder().encode(s), dec8 = b => new TextDecoder('utf-8', { fatal: true }).decode(b);
    const bytesOf = (s, radix) => { const parts = s.trim().split(/[\s,]+/).filter(Boolean); if (radix === 2 && parts.length === 1 && parts[0].length > 8 && parts[0].length % 8 === 0) return Uint8Array.from(parts[0].match(/.{8}/g), x => parseInt(x, 2)); if (radix === 16 && parts.length === 1 && parts[0].length > 2) return Uint8Array.from(parts[0].replace(/^0x/i, '').match(/.{1,2}/g), x => parseInt(x, 16)); return Uint8Array.from(parts, x => { const v = parseInt(x.replace(/^0x/i, ''), radix); if (Number.isNaN(v) || v > 255) throw 0; return v; }); };
    const C = {
      uni: { enc: s => [...s].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' '), dec: s => s.trim().split(/[\s,]+/).filter(Boolean).map(t => String.fromCodePoint(parseInt(t.replace(/^(u\+|\\u|0x)/i, ''), 16))).join(''), hint: 'Her karakterin kod noktası (U+0041 …)' },
      ascii: { enc: s => [...s].map(c => c.codePointAt(0)).join(' '), dec: s => s.trim().split(/[\s,]+/).filter(Boolean).map(t => String.fromCodePoint(parseInt(t, 10))).join(''), hint: 'Ondalık karakter kodları; 127’nin üstü ASCII dışıdır (Unicode)' },
      bin: { enc: s => [...u8(s)].map(b => b.toString(2).padStart(8, '0')).join(' '), dec: s => dec8(bytesOf(s, 2)), hint: 'UTF-8 baytları, 8 bit' },
      hex: { enc: s => [...u8(s)].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' '), dec: s => dec8(bytesOf(s, 16)), hint: 'UTF-8 baytları, onaltılık' },
      morse: { enc: s => s.toLocaleUpperCase(TR).split(/\s+/).filter(Boolean).map(w => [...w].map(c => MORSE[c] || '').filter(Boolean).join(' ')).join(' / '),
        dec: s => s.trim().split(/\s*\/\s*|\s{3,}/).map(w => w.split(/\s+/).map(c => RMORSE[c.replace(/·/g, '.').replace(/[−–—_]/g, '-')] || (c ? '?' : '')).join('')).join(' '), hint: '· ve − ; harf arası boşluk, kelime arası /' },
      b64: { enc: s => { const by = u8(s); let bin = ''; for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode(...by.subarray(i, i + 0x8000)); return btoa(bin); },
        dec: s => { s = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return dec8(Uint8Array.from(atob(s), c => c.charCodeAt(0))); }, hint: 'UTF-8 metin; URL güvenli biçimi de çözülür' },
    };
    const txt = persistArea(ctx, 'text', 'Merhaba Dünya! 🌍', { rows: 3, 'aria-label': 'Metin' }), code = textarea({ rows: 4, class: 'mono', 'aria-label': 'Kod' });
    const err = h('p.note.warn.cd-err'), hint = h('small.cd-hint'), lamp = h('i.cd-lamp');
    const chips = h('div.cd-fmts', FMT.map(([k, n]) => h('button.hub-chip', { type: 'button', 'data-k': k, onclick: () => { f = k; S.set('fmt', k); mark(); enc(); ctx.fb.tick(); } }, n)));
    const mark = () => { chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === f)); hint.textContent = C[f].hint; playB.hidden = f !== 'morse'; lamp.hidden = f !== 'morse'; };
    function enc() { try { code.value = C[f].enc(txt.value); err.textContent = ''; } catch { err.textContent = 'Bu metin bu biçime çevrilemedi.'; } }
    function dec() { try { const v = C[f].dec(code.value); if (v.includes('\uFFFD')) throw 0; txt.value = v; S.set('text', v); err.textContent = ''; } catch { err.textContent = 'Kod çözülemedi: biçimi kontrol et.'; } }
    txt.addEventListener('input', enc); code.addEventListener('input', dec);
    // Morse out loud and as light (PARIS timing, 15 words a minute)
    let playing = null;
    const playB = btn('Çal', () => {
      if (playing) { playing.stop = true; playing = null; lamp.classList.remove('on'); playB.textContent = 'Çal'; return; }
      const unit = 1.2 / 15, st = { stop: false }; playing = st; playB.textContent = 'Durdur'; let t = 0;
      for (const c of code.value.trim()) { const d = c === '.' ? 1 : c === '-' ? 3 : 0; if (d) { const at = t; ctx.later(() => { if (st.stop) return; lamp.classList.add('on'); ctx.fb.beep(650, d * unit, .35, 0, 'sine'); }, at * 1000); ctx.later(() => lamp.classList.remove('on'), (at + d * unit) * 1000); t += (d + 1) * unit; } else t += 2 * unit; }
      ctx.later(() => { if (playing === st) { playing = null; playB.textContent = 'Çal'; } }, t * 1000);
    }, 'ghost');
    mark(); enc();
    ctx.el.append(card(chips), h('section.card.grow.cd-card', h('div.cd-l', h('span', 'Metin'), btn('Metni kopyala', () => copy(txt.value), 'ghost')), txt,
      h('div.cd-l', h('span', 'Kod'), hint, lamp, playB, btn('Kodu kopyala', () => copy(code.value), 'ghost')), code, err));
  } },

  '08.11': { mount(ctx) { // TTS
    if (!('speechSynthesis' in window)) { ctx.el.append(card(note('Bu tarayıcı metin seslendirmeyi desteklemiyor.'))); return; }
    const ss = speechSynthesis, ta = persistArea(ctx, 'text', 'Merhaba! Ben Toolest. Yazdığın her şeyi sesli okuyabilirim.', { rows: 6 }), vs = h('select.input'); let voices = [];
    const rate = h('input', { type: 'range', min: .5, max: 2, step: .05, value: ctx.store.get('rate', 1) }), pitch = h('input', { type: 'range', min: 0, max: 2, step: .05, value: ctx.store.get('pitch', 1) }), prog = h('div.out', { style: { minHeight: '2.6em' } });
    const load = () => { voices = ss.getVoices().sort((a, b) => (b.lang.startsWith('tr') - a.lang.startsWith('tr')) || a.lang.localeCompare(b.lang)); const keep = ctx.store.get('voice', ''); vs.replaceChildren(...voices.map((v, i) => h('option', { value: i, selected: v.voiceURI === keep }, `${v.name} · ${v.lang}${v.localService ? '' : ' (çevrimiçi)'}`))); if (!voices.length) vs.append(h('option', 'Varsayılan ses')); };
    load(); ctx.listen(ss, 'voiceschanged', load); vs.addEventListener('change', () => ctx.store.set('voice', voices[+vs.value]?.voiceURI || ''));
    let current;
    const pauseVoice = btn('Duraklat',()=>{
      if (ss.paused) { ss.resume(); pauseVoice.textContent='Duraklat'; }
      else { ss.pause(); pauseVoice.textContent='Devam'; }
    });
    const stopVoice = btn('Durdur',()=>{ ss.cancel(); idle(); });
    function idle() {
      current = null; prog.textContent='';
      pauseVoice.hidden = stopVoice.hidden = true;
      pauseVoice.textContent = 'Duraklat';
    }
    idle();
    const speak = () => { if (!ta.value.trim()) return toast('Önce metin girin'); ss.cancel(); const u = new SpeechSynthesisUtterance(ta.value); const v = voices[+vs.value]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'tr-TR'; u.rate = +rate.value; u.pitch = +pitch.value; ctx.store.set('rate', +rate.value); ctx.store.set('pitch', +pitch.value);
      u.onboundary = e => { if (e.name !== 'word') return; const t = ta.value, s = e.charIndex, en = s + (e.charLength || (t.slice(s).match(/^\S+/) || [''])[0].length); prog.replaceChildren(t.slice(Math.max(0, s - 60), s), h('mark', { style: { background: 'var(--accent)', color: '#000', borderRadius: '4px', padding: '0 2px' } }, t.slice(s, en)), t.slice(en, en + 60)); };
      current = u;
      u.onstart = () => { if(current===u) { pauseVoice.hidden = stopVoice.hidden = false; pauseVoice.textContent='Duraklat'; } };
      u.onend = u.onerror = () => { if (current===u) idle(); };
      ss.speak(u); };
    ctx.cleanup(() => ss.cancel());
    ctx.el.append(card(ta, h('div.spacer'), prog, row(pauseVoice,stopVoice,btn('Oku', speak, 'primary big'))),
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
