// 13 Forge — personal productivity & developer tools. Local-only storage; crypto via Web Crypto.
import { ask } from '../ui.js';
import { h, card, row, grid, btn, readout, roller, stat, field, segmented, note, label, css, fmt, toast, copy, download, textarea, toggle, select, canvasBox, num, list, li, setText } from '../ui.js';
import { compile } from '../lib/expr.js';
import { sunTimes, moonIllumination, phaseName, fmtTime } from '../lib/astro.js';
import { toolById } from '../registry.js';

css('forge', `
.fp-name{display:block;font-size:12px;font-weight:500;color:var(--muted);max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fp-name:empty{display:none}
.fp-card{display:flex;flex-direction:column;gap:10px}.fp-card>.row{flex:none;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fp-card>.row .btn{min-height:40px;padding:0 6px}.fp-fs{display:grid;gap:8px}
.fp-f{grid-template-columns:64px 1fr;align-items:center;gap:8px}.fp-f .field-l{text-transform:none;font:600 14px var(--mono);letter-spacing:0;padding:0}.fp-f .input{font:600 16px var(--mono)}
.ar-pres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}.ar-pres button{all:unset;text-align:center;min-height:40px;line-height:1.15;border-radius:10px;background:var(--fill2);font-weight:600;font-size:13.5px;cursor:pointer;white-space:normal;overflow-wrap:anywhere;padding:0 4px}
.gr-ang{display:flex;align-items:center;gap:14px}.gr-ang input{flex:1}.gr-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.gr-hd .label{margin:0}.gr-add{all:unset;cursor:pointer;color:var(--accent-text,var(--accent));font-weight:600;font-size:14.5px;padding:4px 2px}
.tally{font:800 clamp(72px,28vw,160px)/1 var(--mono);text-align:center;user-select:none;-webkit-user-select:none;cursor:pointer;padding:28px 0;border-radius:24px;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 16%,transparent),transparent 70%);transition:transform .08s}
.tally:active{transform:scale(.97)}
.heat{display:grid;grid-template-columns:repeat(15,1fr);gap:4px}.heat i{aspect-ratio:1;border-radius:4px;background:rgba(255,255,255,.06)}.heat i.on{background:var(--accent);box-shadow:0 0 8px -2px var(--accent)}.heat i.today{outline:1.5px solid #fff}
.habit{display:flex;align-items:center;gap:12px}.habit .done{width:44px;height:44px;border-radius:14px;border:2px solid var(--line);background:transparent;font-size:20px;min-height:0;padding:0;flex:none}.habit .done.on{background:var(--accent);border-color:var(--accent);color:#000}
.shop-form{display:flex;flex-direction:column;gap:12px}.shop-item{display:flex;align-items:center;flex:1;min-width:0;gap:9px;min-height:44px}.shop-item b{font-size:13px;color:var(--accent-text,var(--accent));white-space:nowrap}
.shop-quick{display:flex;flex-wrap:wrap;gap:6px}.shop-quick .label{width:100%}.shop-quick .btn{flex:0 1 auto;padding:7px 10px;font-size:13px;overflow-wrap:anywhere}
.chk{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--line)}.chk input[type=checkbox]{width:24px;height:24px;accent-color:var(--accent);flex:none}.chk.done span{text-decoration:line-through;opacity:.5}.chk span{flex:1;word-break:break-word}.chk button{min-height:0;padding:6px 10px}
.tline{position:relative;padding-left:26px}.tline::before{content:'';position:absolute;left:8px;top:6px;bottom:6px;width:2px;background:linear-gradient(var(--accent),transparent)}
.tline>div{position:relative;padding:6px 0 14px}.tline>div::before{content:'';position:absolute;left:-23px;top:10px;width:12px;height:12px;border-radius:50%;background:var(--accent);box-shadow:0 0 10px var(--accent)}.tline>div.past::before{background:rgba(255,255,255,.3);box-shadow:none}
.csv{overflow:auto;max-height:60vh;border-radius:12px;border:1px solid var(--line)}.csv table{border-collapse:collapse;font:13px var(--mono);min-width:100%}.csv th,.csv td{padding:6px 10px;border-bottom:1px solid var(--line);white-space:nowrap;text-align:left}.csv th{position:sticky;top:0;background:#141a2b;color:#f5f5f7;cursor:pointer}html[data-theme="light"] .csv th{background:#e5e5ea;color:var(--ink)}
.jtree{font:13px/1.6 var(--mono);max-height:60vh;overflow:auto}.jtree details{padding-left:14px}.jtree summary{cursor:pointer;list-style:none}.jtree .k{color:#8ab4ff}.jtree .s{color:#a7f3d0}.jtree .n{color:#fbbf24}.jtree .b{color:#f472b6}
html[data-theme="light"] .jtree .k{color:#1f5fbf}html[data-theme="light"] .jtree .s{color:#17803d}html[data-theme="light"] .jtree .n{color:#8a5a00}html[data-theme="light"] .jtree .b{color:#b0237a}
.dash{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.dash>div{border-radius:18px;padding:14px;background:rgba(255,255,255,.04);border:1px solid var(--line)}.dash .wide{grid-column:span 2}
.dash-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.dash-tools .chip{min-height:44px;padding:4px 6px;line-height:1.2;font-size:13px;white-space:normal;text-align:center;justify-content:center}
.tv-scroll.compact .dash{gap:6px}
.tv-scroll.compact .dash>div{padding:8px 10px;border-radius:14px}
.tv-scroll.compact .dash>div>small:first-child{margin-bottom:3px}
.tv-scroll.compact .dash small{font-size:12px}
@media(min-width:650px){.dash-tools{grid-template-columns:repeat(5,minmax(0,1fr))}}.dash b{display:block;font:700 24px var(--mono)}.dash>div>small:first-child{display:block;font:700 10.5px var(--font);letter-spacing:.12em;color:var(--dim);margin-bottom:6px}.dash>div>small{display:block}
.prog{height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:8px}.prog i{display:block;height:100%;background:var(--accent)}`);

const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayKeyOffset = n => { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); };

// MD5 (RFC 1321) — not in Web Crypto; provided for checksums only (not secure).
function md5(bytes) {
  const K = new Uint32Array(64).map((_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32)), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const len = bytes.length, n = ((len + 8 >> 6) + 1) * 16, M = new Uint32Array(n); for (let i = 0; i < len; i++) M[i >> 2] |= bytes[i] << (i % 4 * 8); M[len >> 2] |= 0x80 << (len % 4 * 8); M[n - 2] = len * 8 >>> 0; M[n - 1] = Math.floor(len / 0x20000000);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let o = 0; o < n; o += 16) { let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) { let F, g; if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = 7 * i % 16; }
      F = (F + A + K[i] + M[o + g]) | 0; A = D; D = C; C = B; const s = S[(i >> 4) * 4 + i % 4]; B = (B + ((F << s) | (F >>> (32 - s)))) | 0; }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0; }
  return [a0, b0, c0, d0].map(x => [0, 8, 16, 24].map(s => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
}
function crc32(bytes) { let c, crc = ~0; for (let i = 0; i < bytes.length; i++) { c = (crc ^ bytes[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return ((~crc) >>> 0).toString(16).padStart(8, '0'); }
export { md5, crc32 };

import { parseCSV, convertTable } from '../lib/tables.js';

export default {
  '13.02': { mount(ctx) { // Alışkanlık
    const S = ctx.store; let H = S.get('habits', [{ id: 1, name: 'Su iç (8 bardak)', days: {} }, { id: 2, name: '10 dakika yürüyüş', days: {} }]); const box = h('div'), nf = field('Yeni alışkanlık', { inputmode: 'text', placeholder: 'ör. Kitap oku' });
    const streak = hb => { let s = 0; for (let i = hb.days[todayKey()] ? 0 : 1; ; i++) { if (hb.days[dayKeyOffset(i)]) s++; else break; } return s; };
    const render = () => { S.set('habits', H); box.replaceChildren(...H.map(hb => { const on = !!hb.days[todayKey()], s = streak(hb), total = Object.keys(hb.days).length;
      const heat = h('div.heat', Array.from({ length: 45 }, (_, i) => { const k = dayKeyOffset(44 - i); return h('i' + (hb.days[k] ? '.on' : '') + (i === 44 ? '.today' : ''), { title: k }); }));
      return card(h('div.habit', h('button.done' + (on ? '.on' : ''), { type: 'button', 'aria-label': hb.name + ' · Bugün yapıldı', 'aria-pressed': String(on), onclick: () => { if (on) delete hb.days[todayKey()]; else hb.days[todayKey()] = 1; ctx.fb[on ? 'tick' : 'success'](); render(); } }, on ? '✓' : ''),
        h('div.grow', h('div', { style: { fontWeight: 600 } }, hb.name), h('small', `🔥 ${s} gün seri · toplam ${total} gün`)), h('button.btn.ghost', { type: 'button', 'aria-label': hb.name + ' alışkanlığını sil', onclick: async () => {
          if (await ask(`“${hb.name}” silinsin mi?`)) {
            const i = H.indexOf(hb); if (i < 0) return;
            H.splice(i,1); render();
            toast('Alışkanlık silindi',4500,{label:'Geri al',run:()=>{ H.splice(i,0,hb); render(); }});
          }
        } }, '✕')), h('div.spacer'), heat); })); };
    const add = () => { const n = nf.value.trim(); if (!n) return; H.push({ id: Date.now(), name: n, days: {} }); nf.value = ''; render(); ctx.fb.select(); };
    nf.input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); }); render();
    ctx.el.append(box, card(nf.el, row(btn('Ekle', add, 'primary'))), card(note('Her alışkanlık için son 45 gün ısı haritası olarak görünür. Veriler yalnızca bu cihazda saklanır.')));
  } },

  '13.03': { mount(ctx) { // Kişisel kontrol paneli
    const g = h('div.dash'); const loc = ctx.globalLoc() || { lat: 41.0082, lon: 28.9784 };
    const clock = h('b'), date = h('small'), dayP = h('i'), yearP = h('i'), dayT = h('small'), yearT = h('small'), sunE = h('div'), moonE = h('div'), weekE = h('div'), favs = h('div.dash-tools');
    g.append(h('div.wide', h('small', 'ŞİMDİ'), clock, date), h('div', h('small', 'GÜN'), dayT, h('div.prog', dayP)), h('div', h('small', 'YIL'), yearT, h('div.prog', yearP)), h('div', h('small', 'GÜNEŞ'), sunE), h('div', h('small', 'AY'), moonE), h('div.wide', h('small', 'HAFTA'), weekE), h('details.card.wide.fold',h('summary','Favoriler'),favs));
    const daily=ctx.daily();
    const metrics=[dayT.parentElement,yearT.parentElement,sunE.parentElement,moonE.parentElement,weekE.parentElement];
    const hiddenMetrics=new Set(ctx.store.get('hiddenMetrics',[]));
    const links=h('div.dash-tools');
    const options=[
      ['notes','08.01',daily.notes.length+' not','Son notlar'],
      ['habits','13.02',daily.habits.filter(x=>x.days?.[todayKey()]).length+'/'+daily.habits.length+' alışkanlık','Alışkanlıklar'],
      ['tasks','13.04',daily.tasks+' açık görev','Kontrol listesi'],
      ['event','01.10',daily.event?daily.event.name+' · '+new Date(daily.event.at).toLocaleDateString():'Etkinlik ekle','Yaklaşan etkinlik']
    ];
    const chosen=ctx.store.get('dashboardFields',['tasks','event']);
    function refresh(){
      metrics.forEach((el,i)=>{el.hidden=hiddenMetrics.has(i);});
      links.replaceChildren(...options.filter(([key])=>chosen.includes(key)).map(([,id,text])=>
        h('a.chip',{href:'#/t/'+id,style:{textDecoration:'none',color:'inherit',maxWidth:'100%',overflow:'hidden'}},text)));
    }
    const settings=btn('Günüm',()=>{
      const panel=ctx.sheet({title:'Panelde göster',detent:'tall'});
      for(const [key,,,label] of options)panel.body.append(toggle(label,chosen.includes(key),on=>{
        if(on)chosen.push(key);else chosen.splice(chosen.indexOf(key),1);
        ctx.store.set('dashboardFields',chosen);refresh();
      }).el);
      for (const [i,label] of ['Gün ilerlemesi','Yıl ilerlemesi','Güneş','Ay','Hafta'].entries()) {
        panel.body.append(toggle(label,!hiddenMetrics.has(i),on=>{
          if(on) hiddenMetrics.delete(i); else hiddenMetrics.add(i);
          ctx.store.set('hiddenMetrics',[...hiddenMetrics]); refresh();
        }).el);
      }
      panel.body.append(btn('Bitti',()=>panel.close(),'primary'));
    },'ghost');
    settings.setAttribute('aria-label','Günüm panelini düzenle');
    refresh();
    g.firstChild.after(h('div.wide',settings,links));
    const tick = () => { const n = new Date(), m0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), y0 = new Date(n.getFullYear(), 0, 1), y1 = new Date(n.getFullYear() + 1, 0, 1);
      clock.textContent = n.toLocaleTimeString('tr-TR'); date.textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const dp = (n - m0) / 864e5, yp = (n - y0) / (y1 - y0); dayP.style.width = dp * 100 + '%'; yearP.style.width = yp * 100 + '%'; dayT.textContent = `%${fmt(dp * 100, 1)} geçti`; yearT.textContent = `%${fmt(yp * 100, 2)} · ${Math.ceil((y1 - n) / 864e5)} gün kaldı`;
      const wk = (() => { const d = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); const dn = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - dn); const ys = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return Math.ceil(((d - ys) / 864e5 + 1) / 7); })();
      weekE.textContent = `ISO ${wk}. hafta · yılın ${Math.floor((n - y0) / 864e5) + 1}. günü`; };
    const slow = () => { const n = new Date(), t = sunTimes(n, loc.lat, loc.lon), mi = moonIllumination(n); sunE.replaceChildren(h('b', { style: { fontSize: '18px' } }, `↑ ${fmtTime(t.rise)}`), h('b', { style: { fontSize: '18px' } }, `↓ ${fmtTime(t.set)}`)); moonE.replaceChildren(h('b', { style: { fontSize: '18px' } }, `%${fmt(mi.fraction * 100, 0)}`), h('small', phaseName(mi.elongation)));
      const F = (ctx.favorites ? ctx.favorites() : JSON.parse(localStorage.getItem('uselessless.v1') || '{}').favorites || []).map(id => toolById[id]).filter(Boolean);
      favs.replaceChildren(...(F.length ? F.slice(0, 10).map(t => h('a.chip', { href: `#/t/${t.id}`, style: { '--accent': t.sys.color, textDecoration: 'none', color: 'inherit' } }, h('span.chip-n', t.name))) : [h('small', 'Araç ekranından kart ekle')])); };
    tick(); slow(); ctx.every(tick, 1000); ctx.every(slow, 60000);
    ctx.el.append(card(g), card(note(`Güneş ve Ay bilgileri ${ctx.globalLoc() ? 'kayıtlı konumuna' : 'İstanbul’a'} göredir; konumu herhangi bir Terra/Cosmos aracından değiştirebilirsin.`)));
  } },

  '13.04': { mount(ctx) {
    ctx.hub([['check','Kontrol','checklist','13.04'],['shop','Alışveriş','shopping','13.04']]);
  } },
  shopping: { noDock:true, mount(ctx) {
    const S = ctx.store, items = S.get('shopping', []), frequent = S.get('frequent', []);
    const product = field('Ürün', { inputmode:'text', placeholder:'Ör. Süt', maxlength:100 });
    const qty = field('Miktar', { inputmode:'decimal', value:'1' });
    const unit = select('Birim', ['adet','kg','g','L','ml','paket','kutu','demet','şişe'], 'adet');
    const quick = h('div.shop-quick'), box = h('div'), status = h('p.note.keep', {role:'status'});
    const key = s => s.trim().toLocaleLowerCase('tr-TR');
    const amount = it => fmt(it.qty,3) + ' ' + it.unit;
    const undo = (message, run) => toast(message, 5000, { label:'Geri al', run: () => { run(); render(); } });
    const save = () => { S.set('shopping', items); S.set('frequent', frequent); };
    function insert(t, n, u) {
      const old = items.find(x => key(x.t) === key(t) && x.unit === u);
      const item = old || { t, unit:u };
      if (!old) items.push(item);
      item.qty = Math.round(1000 * (old && !old.d ? old.qty + n : n)) / 1000;
      item.d = false;
      let f = frequent.find(x => key(x.t) === key(t) && x.unit === u);
      if (!f) { f = { t, unit:u, count:0 }; frequent.unshift(f); }
      f.qty = n; f.count++; frequent.sort((a,b) => b.count-a.count); frequent.splice(24);
      save(); render(); ctx.fb.select();
    }
    function add() {
      const t = product.value.trim(), n = Number(qty.value.replace(',', '.'));
      if (!t) return product.input.focus();
      if (!(n > 0 && n <= 1e6 && Math.abs(n*1000 - Math.round(n*1000)) < 1e-6)) return toast('Pozitif miktar gir · en fazla 3 ondalık');
      insert(t,n,unit.value); product.value = ''; qty.value = '1'; unit.value = 'adet'; product.input.focus();
    }
    const clear = btn('Alınanları sil', () => {
      const removed = items.filter(x => x.d);
      items.splice(0,items.length,...items.filter(x => !x.d)); save(); render();
      undo('Alınanlar silindi', () => { items.push(...removed); save(); });
    }, 'ghost');
    const cp = btn('Kopyala', () => copy(sorted().map(it => (it.d?'✓ ':'□ ') + it.t + ' · ' + amount(it)).join('\n')), 'ghost');
    const sorted = () => [...items].sort((a,b) => Number(a.d)-Number(b.d));
    function render() {
      const remaining = items.filter(x => !x.d).length;
      status.textContent = !items.length ? 'İlk ürünü ekle. Sık aldıkların burada görünecek.' : remaining ? remaining+' ürün kaldı' : 'Alışveriş tamamlandı';
      clear.hidden = items.length === remaining; cp.hidden = !items.length;
      quick.hidden = !frequent.length;
      quick.replaceChildren(label('SIK ALINANLAR'), ...frequent.slice(0,6).map(f => btn('+ '+f.t+' · '+amount(f), () => insert(f.t,f.qty,f.unit), 'ghost')));
      box.replaceChildren(...sorted().map(it => {
        const check = h('input',{type:'checkbox',checked:it.d,'aria-label':it.t, onchange:() => {
          it.d = check.checked; save(); render(); ctx.fb.tick();
        }});
        const remove = btn('×', () => {
          const i = items.indexOf(it); items.splice(i,1); save(); render();
          undo('Ürün silindi', () => { items.splice(i,0,it); save(); });
        },'ghost');
        remove.setAttribute('aria-label',it.t+' sil');
        return h('div.chk'+(it.d?'.done':''),h('label.shop-item',check,h('span',it.t),h('b',amount(it))),remove);
      }));
    }
    for (const f of [product,qty]) f.input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    const form = card(product.el,grid(2,qty.el,unit.el),row(btn('Ürün ekle',add,'primary')),quick);
    form.classList.add('shop-form');
    ctx.hero=card(status,box,row(clear,cp)); ctx.hero.classList.add('hero-top');
    ctx.el.append(form,ctx.hero);
    render();
  } },
  checklist: { noDock:true, mount(ctx) { // Kontrol listesi
    const S = ctx.store; let L = S.get('list', []); /* starts empty: no sample items posing as the user's own */ const box = h('div'), nf = field('Yeni madde', { inputmode: 'text', placeholder: 'Ekle ve Enter’a bas' }), st = h('p.note');
    const clear = btn('Tamamlananları sil', () => {
      const removed = L.map((item,i) => ({item,i})).filter(x => x.item.d);
      L = L.filter(x => !x.d); render();
      toast('Tamamlananlar silindi',5000,{label:'Geri al',run:() => { for (const {item,i} of removed) L.splice(i,0,item); render(); }});
    },'ghost');
    const cp = btn('Kopyala', () => copy(L.map(x => (x.d ? '[x] ' : '[ ] ')+x.t).join('\n')), 'ghost');
    const render = () => { clear.hidden = !L.some(x=>x.d); cp.hidden = !L.length; S.set('list', L); const done = L.filter(x => x.d).length; st.textContent = L.length ? `${done}/${L.length} tamamlandı` : 'Liste boş';
      box.replaceChildren(...L.map((it, i) => h('div.chk' + (it.d ? '.done' : ''), h('input', { type: 'checkbox', checked: it.d, 'aria-label':it.t, onchange: e => { it.d = e.target.checked; if (it.d) ctx.fb.success(); else ctx.fb.tick(); if (L.length && L.every(x => x.d)) toast('Hepsi tamam! 🎉'); render(); } }), h('span', it.t),
        h('button.btn.ghost', { type: 'button', 'aria-label': 'Yukarı', onclick: () => { if (i) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; render(); } } }, '↑'), h('button.btn.ghost', { type: 'button', 'aria-label': 'Sil', onclick: () => { L.splice(i, 1); render(); toast('Madde silindi',5000,{label:'Geri al',run:()=>{L.splice(i,0,it);render();}}); } }, '✕')))); };
    const add = () => { const t = nf.value.trim(); if (!t) return; L.push({ t, d: false }); nf.value = ''; render(); ctx.fb.select(); };
    nf.input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); }); render();
    ctx.el.append(card(nf.el,h('div.spacer'),row(btn('Ekle', add, 'primary'))), card(st, box, row(clear,cp)));
    ctx.hero = box.parentNode; ctx.hero.classList.add('hero-top');   // the list grows, not the field
  } },

  '13.05': { mount(ctx) { // Zaman çizelgesi
    const S = ctx.store; let E = S.get('ev', [{ t: 'Yılbaşı', d: `${new Date().getFullYear() + 1}-01-01` }]); const box = h('div.tline'), nf = field('Olay', { inputmode: 'text' }), df = h('input.input', { type: 'date' });
    const rel = d => { const days = Math.round((new Date(d + 'T00:00') - new Date(new Date().toDateString())) / 864e5); return days === 0 ? 'bugün' : days > 0 ? `${fmt(days, 0)} gün sonra` : `${fmt(-days, 0)} gün önce`; };
    const exportEvents = card(row(btn('JSON dışa aktar', () => download(JSON.stringify(E, null, 2), 'zaman-cizelgesi.json', 'application/json'), 'ghost')));
    const render = () => { exportEvents.hidden = !E.length; E.sort((a, b) => a.d.localeCompare(b.d)); S.set('ev', E); const today = todayKey();
      box.replaceChildren(...(E.length ? E.map((e, i) => h('div' + (e.d < today ? '.past' : ''), h('div.row.between', h('b', e.t), h('button.btn.ghost', { type: 'button', 'aria-label':'Olayı sil', style: { minHeight:'44px', minWidth:'44px', padding:'4px 10px', flex:'none' }, onclick: () => { const [removed]=E.splice(i,1); render(); toast('Olay silindi',4500,{label:'Geri al',run:()=>{E.splice(i,0,removed);render();}}); } }, '✕')), h('small', `${new Date(e.d + 'T00:00').toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${rel(e.d)}`))) : [note('Henüz olay yok.')])); };
    const add = () => { if (!nf.value.trim() || !df.value) return toast('Olay ve tarih gir'); E.push({ t: nf.value.trim(), d: df.value }); nf.value = ''; render(); ctx.fb.success(); };
    render();
    ctx.el.append(card(nf.el, h('label.field', h('span.field-l', 'Tarih'), h('span.field-box', df)), row(btn('Ekle', add, 'primary'))), card(box), exportEvents);
  } },

  '13.06': { mount(ctx) { // CSV görüntüleyici
    let data = null, sortC = -1, asc = true, hasHeader = ctx.transferOptions.head ?? true; const box = h('div.csv'), info = h('p.note'), ta = textarea({ rows: 5, placeholder: 'CSV metnini yapıştır veya dosya seç…', value: ctx.incoming ?? 'şehir;nüfus;bölge\nİstanbul;15655924;Marmara\nAnkara;5803482;İç Anadolu\nİzmir;4479525;Ege\nBursa;3214571;Marmara\nAntalya;2696249;Akdeniz' }), stats = h('div.list');
    const coll = new Intl.Collator('tr-TR', { numeric: true });
    const render = () => { if (!data?.rows.length) { info.textContent = 'CSV verisi bekleniyor'; box.replaceChildren(); stats.replaceChildren(); return; } const head = hasHeader ? data.rows[0] : data.rows[0].map((_, i) => `S${i + 1}`), body = hasHeader ? data.rows.slice(1) : data.rows.slice();
      if (sortC >= 0) body.sort((a, b) => { const x = a[sortC] ?? '', y = b[sortC] ?? '', nx = num(x), ny = num(y); const r = Number.isFinite(nx) && Number.isFinite(ny) ? nx - ny : coll.compare(x, y); return asc ? r : -r; });
      const shown = body.slice(0, 1000);
      box.replaceChildren(h('table', h('thead', h('tr', head.map((c, i) => h('th', { onclick: () => { asc = sortC === i ? !asc : true; sortC = i; render(); ctx.fb.tick(); } }, c + (sortC === i ? (asc ? ' ▲' : ' ▼') : ''))))), h('tbody', shown.map(r => h('tr', head.map((_, i) => h('td', r[i] ?? '')))))));
      info.textContent = (source===sample ? 'Örnek · ' : '') + `${fmt(body.length, 0)} satır × ${head.length} sütun · ayraç “${data.delim === '\t' ? 'TAB' : data.delim}”${body.length > 1000 ? ' · ilk 1000 satır gösteriliyor' : ''}`;
      stats.replaceChildren(...head.map((c, i) => { const v = body.map(r => num(r[i] ?? '')).filter(Number.isFinite); if (v.length < body.length * .8 || !v.length) return null; const s = v.reduce((a, b) => a + b, 0); return li(c, `min ${fmt(Math.min(...v))} · maks ${fmt(Math.max(...v))}`, h('div.mono', { style: { textAlign: 'right', fontSize: '13px' } }, h('div', `Σ ${fmt(s)}`), h('div', `ort ${fmt(s / v.length)}`))); }).filter(Boolean)); };
    let source;
    const sample = ctx.incoming == null ? ta.value : null;
    const load = t => { source = t; data = parseCSV(t.replace(/^﻿/, '')); sortC = -1; render(); };
    const file = h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; setText(fpick.lastChild, f.name); if (f.size > 2e7) return toast('Dosya çok büyük (20 MB sınırı)'); ta.value = (await f.text()).slice(0, 2e5); load(await f.text()); } });
    const fpick = btn('CSV dosyası aç', () => file.click(), 'ghost'); fpick.append(h('small.fp-name'));
    ta.addEventListener('input', () => load(ta.value)); load(ta.value);
    const convert = btn('JSON’a çevir',()=> {
      if (source.length > 2000000) return toast('Dönüşüm için en fazla 2 milyon karakter seç');
      ctx.sendText('13.07',source,{tab:'convert',sep:data?.delim,head:hasHeader});
    });
    ctx.el.append(card(file, row(fpick,convert), ta, toggle('İlk satır başlık', hasHeader, v => { hasHeader = v; render(); }).el), card(info, box), card(label('SAYISAL SÜTUNLAR'), stats), card(note('Ayraç (virgül, noktalı virgül, sekme, dikey çizgi) otomatik algılanır; tırnak içindeki ayraçlar ve satır sonları doğru işlenir. Başlığa dokunarak sırala. Dosya cihazdan çıkmaz.')));
  } },

  '13.07': { mount(ctx) {
    ctx.hub([['format', 'Biçimlendir', 'jsonfmt', '13.07'], ['convert', 'CSV ↔ JSON', 'csvjson', '13.07']]);
  } },
  csvjson: { noDock: true, mount(ctx) {
    const draft = ctx.session.table ??= { csv: ctx.incoming ?? '', json: '', dir: 'csv', sep: ctx.transferOptions.sep || ';', head: ctx.transferOptions.head ?? true };
    const input = textarea({ rows: 6, class: 'mono', 'aria-label': 'Kaynak veri' });
    const output = textarea({ rows: 6, class: 'mono', readOnly: true, 'aria-label': 'Dönüşüm sonucu' });
    const status = h('p.note.keep', { role: 'status' });
    const direction = segmented([['csv','CSV → JSON'],['json','JSON → CSV']], draft.dir, v => { draft.dir = v; show(); });
    const sep = select('Ayraç', [[';', 'Noktalı virgül (;)'], [',','Virgül (,)'], ['\t','Sekme'], ['|','Dikey çizgi (|)']], draft.sep, v => { draft.sep = v; run(); });
    const head = toggle('İlk satır başlık', draft.head, v => { draft.head = v; run(); });
    const cp = btn('Kopyala', () => copy(output.value), 'primary');
    const view = btn('Tablo',()=>ctx.sendText('13.06',output.value,{head:draft.head}));
    const dl = btn('İndir', () => draft.dir === 'csv' ? download(output.value, 'veri.json','application/json') : download('\uFEFF'+output.value, 'veri.csv','text/csv;charset=utf-8'));
    const file = h('input', { type:'file', hidden:true, onchange:async () => {
      const f = file.files[0], dir = draft.dir; file.value = '';
      if (!f) return;
      if (f.size > 2000000) return toast('En fazla 2 MB seç');
      try { draft[dir] = await f.text(); if (dir === draft.dir) show(); }
      catch { toast('Dosya okunamadı'); }
    } });
    function run() {
      draft[draft.dir] = input.value;
      output.value = '';
      try {
        if (input.value.length > 2000000) throw Error('Veriyi daha küçük parçalara ayır.');
        output.value = convertTable(input.value, draft.dir === 'csv', draft.sep, draft.head);
        status.textContent = !output.value ? 'Dosya seç veya metin yapıştır.' : draft.dir === 'csv' ?
          'CSV değerleri metin olarak korunur.' : 'İç içe veriler metne, boş değerler boş hücreye çevrilir.';
        status.classList.remove('warn');
      } catch (e) { status.textContent = e instanceof SyntaxError ? 'Geçersiz JSON · ' + e.message : e.message; status.classList.add('warn'); }
      cp.disabled = dl.disabled = !output.value;
      view.hidden = draft.dir !== 'json' || !output.value;
    }
    function show() {
      const csv = draft.dir === 'csv';
      file.accept = csv ? '.csv,.tsv,.txt' : '.json,.txt';
      input.value = draft[draft.dir];
      input.placeholder = csv ? 'ürün;adet\nElma;2' : '[{"ürün":"Elma","adet":2}]';
      run();
    }
    input.oninput = run;
    input.classList.add('table-editor'); output.classList.add('table-editor');
    ctx.el.append(card(direction.el, sep.el, head.el, file, row(btn('Dosya seç', () => file.click(), 'ghost'),btn('Temizle', () => { input.value = ''; run(); },'ghost')),input,status), card(output,row(cp,dl,view)));
    show();
  } },
  jsonfmt: { noDock:true, mount(ctx) { // JSON
    const ta = textarea({ rows: 10, class: 'mono', 'aria-label': 'JSON girişi', value: ctx.store.get('j', '{"ad":"Örnek","renkler":["mavi","yeşil"],"aktif":true}') }), out = textarea({ rows: 10, class: 'mono', 'aria-label': 'JSON sonucu', readOnly: true }), err = h('p.note'), tree = h('div.jtree'); let ind = 2;
    const node = (k, v) => { const key = k != null ? h('span.k', JSON.stringify(k) + ': ') : null; if (v && typeof v === 'object') { const arr = Array.isArray(v), ent = Object.entries(v); return h('details', { open: true }, h('summary', key, arr ? `[ ${ent.length} ]` : `{ ${ent.length} }`), ...ent.map(([kk, vv]) => node(arr ? null : kk, vv))); }
      return h('div', key, h('span.' + (typeof v === 'string' ? 's' : typeof v === 'number' ? 'n' : 'b'), JSON.stringify(v))); };
    const run = () => { ctx.store.set('j', ta.value); try { const v = JSON.parse(ta.value); out.value = ind === 0 ? JSON.stringify(v) : JSON.stringify(v, null, ind === 9 ? '\t' : ind); err.textContent = `✓ Geçerli JSON · ${fmt(new TextEncoder().encode(out.value).length, 0)} bayt`; err.style.color = 'var(--good-text)'; tree.replaceChildren(node(null, v)); }
      catch (e) { out.value = ''; tree.replaceChildren(); const m = /position (\d+)/.exec(e.message), pos = m ? +m[1] : null; let where = ''; if (pos != null) { const before = ta.value.slice(0, pos), line = before.split('\n').length, col = pos - before.lastIndexOf('\n'); where = ` (satır ${line}, sütun ${col})`; } err.textContent = `✕ Geçersiz JSON${where}: ${e.message.replace(/^JSON\.parse: |^Unexpected/, 'Beklenmeyen')}`; err.style.color = 'var(--bad-text)'; } };
    const seg = segmented([[2, '2 boşluk'], [4, '4 boşluk'], [9, 'Sekme'], [0, 'Sıkıştır']], 2, v => { ind = +v; run(); });
    const sync = () => { run(); actions.querySelectorAll('button').forEach(b => b.disabled = !out.value); };
    const actions = row(btn('Sonucu kopyala', () => copy(out.value), 'primary'), btn('İndir', () => download(out.value, 'veri.json', 'application/json'), 'ghost'));
    ta.addEventListener('input', sync); sync();
    ta.classList.add('json-editor'); out.classList.add('json-editor');
    ctx.el.append(card(ta, err), card(seg.el, h('div.spacer'), out, actions), ctx.extra('Ağaç görünümü',tree));
  } },

  '13.08': { mount(ctx) { // UUID
    let ver = 'v4', upper = false; const out = h('div.list'), n = field('Adet', { value: 5, inputmode: 'numeric' });
    const v7 = () => { const b = crypto.getRandomValues(new Uint8Array(16)), t = BigInt(Date.now()); for (let i = 0; i < 6; i++) b[i] = Number((t >> BigInt(8 * (5 - i))) & 255n); b[6] = (b[6] & 0x0f) | 0x70; b[8] = (b[8] & 0x3f) | 0x80; const x = [...b].map(v => v.toString(16).padStart(2, '0')).join(''); return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`; };
    const v4 = () => crypto.randomUUID ? crypto.randomUUID() : (() => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const x = [...b].map(v => v.toString(16).padStart(2, '0')).join(''); return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`; })();
    const gen = () => { const k = Math.max(1, Math.min(500, Math.round(num(n.value)) || 1)); const L = Array.from({ length: k }, () => { const u = ver === 'v4' ? v4() : v7(); return upper ? u.toUpperCase() : u; }); out.replaceChildren(...L.map(u => h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(u) }, h('div.grow.mono', { style: { fontSize: '14px' } }, u)))); out.dataset.all = L.join('\n'); ctx.fb.tick(true); };
    gen();
    ctx.el.append(card(segmented([['v4', 'v4 (rastgele)'], ['v7', 'v7 (zaman sıralı)']], ver, v => { ver = v; gen(); }).el, h('div.spacer'), n.el, toggle('Büyük harf', false, v => { upper = v; gen(); }).el, row(btn('Üret', gen, 'primary'), btn('Hepsini kopyala', () => copy(out.dataset.all), 'ghost'))), card(out), card(note('UUID v4: 122 bit kriptografik rastgelelik. UUID v7 (RFC 9562): ilk 48 bit milisaniye zaman damgası, veritabanı indekslerinde sıralı ekleme sağlar. Dokun: kopyala.')));
  } },

  '13.09': { mount(ctx) { // Hash
    const alg = select('Algoritma',crypto.subtle ? ['SHA-256','SHA-384','SHA-512','SHA-1','MD5','CRC32'] : ['MD5','CRC32'],crypto.subtle?'SHA-256':'MD5',()=>paint());
    let results = [], turn = 0;
    const ta = textarea({ rows: 2, value: ctx.store.get('t', 'Toolest') }), out = h('div.list'), info = h('p.note'); let bytes = null, fname = null; const cmp = field('Karşılaştır (beklenen hash)', { inputmode: 'text', autocapitalize: 'off' });
    const run = async () => { const ticket = ++turn; const b = bytes || new TextEncoder().encode(ta.value); if (!bytes) ctx.store.set('t', ta.value); info.textContent = fname ? `${fname} · ${fmt(b.length, 0)} bayt` : `${fmt(b.length, 0)} bayt (UTF-8)`;
      const R = [['MD5', md5(b), 'yalnızca bütünlük kontrolü, güvenli değil'], ['CRC32', crc32(b), 'sağlama toplamı']];
      if (crypto.subtle) for (const a of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) { const d = await crypto.subtle.digest(a, b); R.push([a, [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''), a === 'SHA-1' ? 'eski, çakışma bulundu' : 'güvenli']); }
      if (ticket !== turn) return;
      results = R; paint();
    };
    function paint() {
      const c = cmp.value.trim().toLowerCase();
      const match = results.find(r=>r[1]===c);
      if (match && document.activeElement !== alg.input) alg.value = match[0];
      out.replaceChildren(...results.filter(r=>r[0]===alg.value).map(([n, v, s]) => h('div.li', { style: { cursor: 'pointer', outline: c && v === c ? '1.5px solid #86efac' : '' }, onclick: () => copy(v) }, h('div.grow', h('small', `${n} · ${s}${c && v === c ? ' · ✓ EŞLEŞTİ' : ''}`), h('div.mono', { style: { wordBreak: 'break-all', fontSize: '12.5px' } }, v))))); };
    const file = h('input', { type: 'file', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; setText(fpick2.lastChild, f.name); if (f.size > 2e8) return toast('En fazla 200 MB'); info.textContent = 'Okunuyor…'; bytes = new Uint8Array(await f.arrayBuffer()); fname = f.name; run(); } });
    const fpick2 = btn('Dosya seç', () => file.click(), 'ghost'); fpick2.append(h('small.fp-name'));
    ta.addEventListener('input', () => { bytes = null; fname = null; setText(fpick2.lastChild, ''); run(); }); cmp.input.addEventListener('input', paint); run();
    ctx.el.append(card(ta, h('div.spacer'), label('VEYA DOSYA'), file, row(fpick2), info), card(alg.el,out), card(cmp.el, note('SHA ailesi cihazın yerleşik şifreleme kitaplığıyla (Web Crypto) hesaplanır. Dosyalar cihazdan çıkmaz. İndirdiğin bir dosyanın yayımlanan hash’ini yukarıya yapıştırarak doğrulayabilirsin.')));
  } },

  '13.10': { mount(ctx) { // Gradyan (the Gradyan tab of 05.01 Renk stüdyosu: its first stop is the studio's colour)
    const S = ctx.store; let st = S.get('stops', [['#6ee7d2', 0], ['#8ab4ff', 50], ['#f472b6', 100]]), type = S.get('type', 'linear'), ang = S.get('ang', 135);
    if (/^#[0-9a-f]{6}$/i.test(S.get('c', ''))) st[0][0] = S.get('c').toLowerCase();
    const prev = h('div', { style: { height: '96px', borderRadius: '18px', border: '1px solid var(--line)', marginBottom: '10px' } }), code = h('div.out.mono', { style: { fontSize: '12px', wordBreak: 'break-all', padding: '10px 12px' } }), stopsBox = h('div');
    const css_ = () => { const s = st.map(([c, p]) => `${c} ${p}%`).join(', '); return type === 'linear' ? `linear-gradient(${ang}deg, ${s})` : type === 'radial' ? `radial-gradient(circle at center, ${s})` : `conic-gradient(from ${ang}deg at 50% 50%, ${s})`; };
    const render = () => { S.set('stops', st); S.set('type', type); S.set('ang', ang); if (st[0]) S.set('c', st[0][0].toUpperCase()); prev.style.background = css_(); code.textContent = `background: ${css_()};`;
      stopsBox.replaceChildren(...st.map((s, i) => h('div', { style: { display: 'grid', gridTemplateColumns: '48px 1fr 46px 44px', gap: '10px', alignItems: 'center', marginBottom: '8px' } }, h('input', { type: 'color', value: s[0], style: { width: '48px', height: '40px', border: 0, background: 'none', padding: 0 }, oninput: e => { s[0] = e.target.value; render(); } }), h('input', { type: 'range', min: 0, max: 100, value: s[1], oninput: e => { s[1] = +e.target.value; prev.style.background = css_(); code.textContent = `background: ${css_()};`; }, onchange: () => render() }), h('b.mono', { style: { width: '42px' } }, `${s[1]}%`), st.length > 2 ? h('button.btn.ghost', { type: 'button', style: { minHeight: 0, padding: '6px' }, onclick: () => { st.splice(i, 1); render(); } }, '✕') : h('span')))); };
    const angIn = h('input', { type: 'range', min: 0, max: 360, value: ang, oninput: e => { ang = +e.target.value; render(); } });
    render();
    code.hidden = true; ctx.el.append(card(prev, segmented([['linear', 'Doğrusal'], ['radial', 'Dairesel'], ['conic', 'Konik']], type, v => { type = v; render(); }).el, h('div.gr-ang', h('span', 'Açı'), angIn), code, row(btn('CSS’i kopyala', () => copy(`background: ${css_()};`), 'primary'), btn('Rastgele', () => { const r = () => '#' + [...crypto.getRandomValues(new Uint8Array(3))].map(x => x.toString(16).padStart(2, '0')).join(''); st = [[r(), 0], [r(), 100]]; if (Math.random() < .5) st.splice(1, 0, [r(), 50]); ang = Math.floor(Math.random() * 360); angIn.value = ang; render(); ctx.fb.tick(true); }, 'ghost'))),
      card(h('div.gr-hd', label('RENK DURAKLARI'), h('button.gr-add', { type: 'button', onclick: () => { if (st.length >= 6) return; st.push(['#ffffff', 100]); st.sort((a, b) => a[1] - b[1]); render(); } }, '+ Durak ekle')), stopsBox));
  } },

  '13.11': { mount(ctx) { // En-boy oranı
    const S = ctx.store, w = field('Genişlik', { value: S.get('w', 1920), inputmode: 'numeric' }, 'px'), hh = field('Yükseklik', { value: S.get('h', 1080), inputmode: 'numeric' }, 'px'), big = readout('—', '', 'big'), info = h('p.note.center'), box = h('div', { style: { margin: '10px auto', border: '2px solid var(--accent)', borderRadius: '10px', maxWidth: '100%', transition: 'aspect-ratio .3s', background: 'color-mix(in srgb, var(--accent) 10%, transparent)' } });
    const nw = field('Yeni genişlik', { value: '', inputmode: 'numeric' }, 'px'), nh = field('Yeni yükseklik', { value: '', inputmode: 'numeric' }, 'px');
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const calc = () => { const a = Math.round(num(w.value)), b = Math.round(num(hh.value)); S.set('w', a); S.set('h', b); if (!(a > 0 && b > 0)) return; const g = gcd(a, b); big.set(`${a / g}:${b / g}`); const r = a / b; const near = [['16:9', 16 / 9], ['4:3', 4 / 3], ['3:2', 1.5], ['21:9', 64 / 27], ['1:1', 1], ['9:16', 9 / 16], ['4:5', .8], ['2:1', 2], ['1,85:1', 1.85], ['2,39:1', 2.39]].reduce((p, c) => Math.abs(c[1] - r) < Math.abs(p[1] - r) ? c : p);
      info.textContent = `${fmt(r, 4)}:1 · en yakın standart ${near[0]}${Math.abs(near[1] - r) < .01 ? ' (aynı)' : ''} · ${fmt(a * b / 1e6, 2)} MP`; box.style.aspectRatio = `${a} / ${b}`; box.style.width = `${Math.min(300, 84 * r)}px`; box.style.maxWidth = '100%'; };
    nw.input.addEventListener('input', () => { const v = num(nw.value); if (v > 0) nh.value = String(Math.round(v * num(hh.value) / num(w.value))); });
    nh.input.addEventListener('input', () => { const v = num(nh.value); if (v > 0) nw.value = String(Math.round(v * num(w.value) / num(hh.value))); });
    [w, hh].forEach(f => f.input.addEventListener('input', calc));
    const P = [['Full HD', 1920, 1080], ['4K', 3840, 2160], ['Instagram dikey', 1080, 1350], ['Hikâye', 1080, 1920], ['A4', 2480, 3508], ['Bu ekran', Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)]];
    calc();
    ctx.el.append(card(big.el, info, box), card(grid(2, w.el, hh.el), h('div.ar-pres', P.map(([n, a, b]) => h('button', { type: 'button', onclick: () => { w.value = a; hh.value = b; calc(); } }, n)))), card(label('ORANI KORUYARAK BOYUTLANDIR'), grid(2, nw.el, nh.el)));
  } },

  '13.12': { mount(ctx) { // Fonksiyon çizici
    ctx.fit = true;   // the graph takes the room the three formula lines leave
    const S = ctx.store, cv = canvasBox(ctx, .85); cv.wrap.classList.add('cv-flex'); let F = S.get('f', ['sin(x)', 'x^2/4 - 1', '']), view = { cx: 0, cy: 0, s: 40 }, fns = [], trace = null;
    const C = ['#f472b6', '#8ab4ff', '#86efac'], ins = F.map((f, i) => { const fld = field(`f${i + 1}(x) =`, { value: f, inputmode: 'text', autocapitalize: 'off', enterkeyhint: i < 2 ? 'next' : 'done', placeholder: i ? 'boş bırakılabilir' : 'örn. sin(x)', style: { color: C[i] } }); fld.el.classList.add('fp-f');
      fld.input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i < 2 ? ins[i + 1].input.focus() : fld.input.blur(); } }); fld.input.addEventListener('input', () => { F[i] = fld.value; S.set('f', F); build(); }); return fld; }), err = h('p.note');
    const build = () => { const errs = []; fns = F.map((s, i) => { if (!s.trim()) return null; try { const f = compile(s.replace(/^y\s*=/, '')); f({ x: 1 }); return f; } catch (e) { errs.push(`f${i + 1}: ${e.message}`); return null; } }); err.textContent = errs.join(' · '); draw(); };
    function draw() { const g = cv.g, W = cv.w, H = cv.h, { cx, cy, s } = view, X = x => W / 2 + (x - cx) * s, Y = y => H / 2 - (y - cy) * s; g.clearRect(0, 0, W, H); g.fillStyle = '#060912'; g.fillRect(0, 0, W, H);
      const step = 10 ** Math.floor(Math.log10(80 / s)) * ([1, 2, 5].find(m => 10 ** Math.floor(Math.log10(80 / s)) * m * s >= 50) || 10); g.lineWidth = 1; g.font = '10px system-ui'; g.fillStyle = 'rgba(255,255,255,.4)';
      for (let x = Math.ceil((cx - W / 2 / s) / step) * step; x < cx + W / 2 / s; x += step) { g.strokeStyle = Math.abs(x) < step / 2 ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); if (Math.abs(x) > step / 2) g.fillText(+x.toPrecision(6), X(x) + 2, Math.min(H - 4, Math.max(10, Y(0) + 12))); }
      for (let y = Math.ceil((cy - H / 2 / s) / step) * step; y < cy + H / 2 / s; y += step) { g.strokeStyle = Math.abs(y) < step / 2 ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); if (Math.abs(y) > step / 2) g.fillText(+y.toPrecision(6), Math.min(W - 30, Math.max(2, X(0) + 4)), Y(y) - 2); }
      fns.forEach((f, i) => { if (!f) return; g.strokeStyle = C[i]; g.lineWidth = 2.2; g.beginPath(); let pen = false, py = null; for (let px = 0; px <= W; px += .5) { const x = cx + (px - W / 2) / s; let y; try { y = f({ x }); } catch { y = NaN; } const sy = Y(y);
        if (!Number.isFinite(y) || (py != null && Math.abs(sy - py) > H * 2)) { pen = false; py = Number.isFinite(y) ? sy : null; continue; } pen ? g.lineTo(px, sy) : g.moveTo(px, sy); pen = true; py = sy; } g.stroke(); });
      if (trace) { const x = cx + (trace - W / 2) / s; g.strokeStyle = 'rgba(255,255,255,.3)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(trace, 0); g.lineTo(trace, H); g.stroke(); g.setLineDash([]); let ty = 14;
        fns.forEach((f, i) => { if (!f) return; const y = f({ x }); if (!Number.isFinite(y)) return; g.fillStyle = C[i]; g.beginPath(); g.arc(trace, Y(y), 5, 0, 7); g.fill(); g.font = '12px var(--mono), monospace'; g.fillText(`f${i + 1}(${+x.toPrecision(5)}) = ${+y.toPrecision(6)}`, 8, ty += 16); }); } }
    const P = new Map(); let pd = null; cv.c.style.touchAction = 'none';
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const r = cv.c.getBoundingClientRect(); P.set(e.pointerId, [e.clientX - r.left, e.clientY - r.top]); if (P.size === 1) trace = e.clientX - r.left; draw(); });
    cv.c.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const r = cv.c.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top], o = P.get(e.pointerId); P.set(e.pointerId, p);
      if (P.size === 1) { if (e.pointerType === 'mouse' && !(e.buttons & 1)) return; view.cx -= (p[0] - o[0]) / view.s; view.cy += (p[1] - o[1]) / view.s; trace = p[0]; }
      else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) view.s = Math.max(.5, Math.min(1e5, view.s * d / pd)); pd = d; trace = null; } draw(); });
    const end = e => { P.delete(e.pointerId); if (P.size < 2) pd = null; }; cv.c.addEventListener('pointerup', end); cv.c.addEventListener('pointercancel', end);
    cv.c.addEventListener('wheel', e => { e.preventDefault(); view.s = Math.max(.5, Math.min(1e5, view.s * Math.exp(-e.deltaY * .0015))); draw(); }, { passive: false });
    cv.onResize = draw; build();
    ctx.el.append(h('section.card.grow.fp-card', cv.wrap, row(btn('Ortala', () => { view = { cx: 0, cy: 0, s: 40 }; trace = null; draw(); }, 'ghost'), btn('Yakınlaş', () => { view.s *= 1.5; draw(); }, 'ghost'), btn('Uzaklaş', () => { view.s /= 1.5; draw(); }, 'ghost'))), card(h('div.fp-fs', ...ins.map(f => f.el)), err),
      card(note('Desteklenen: + − × ÷ ^, sin cos tan asin acos atan sinh cosh tanh, ln log sqrt √ abs floor ceil round, π e. Örtük çarpma çalışır (2x, 3sin(x)). Açılar radyandır. Sürükle: kaydır, iki parmak/tekerlek: yakınlaştır, dokun: değer oku.')));
  } },
};
void stat; void select; void list; void grid;
