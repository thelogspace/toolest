// 01.14 Multi timer and 07.13 Device centre.
import { measInfo, h, card, btn, row, note, css, roller, toast, stat, segmented, fmt, copy, startTab } from '../ui.js';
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
.mt-name{all:unset;position:relative;font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 44px);cursor:text}
.mt-name:focus{outline:1.5px solid var(--accent);border-radius:6px;padding:0 4px}
.mt-time{position:relative;font:500 clamp(28px,9vw,40px)/1 var(--mono);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.mt.hours .mt-time{font-size:clamp(22px,5vw,26px)}
.mt-sub{position:relative;font-size:12px;color:var(--muted);display:flex;justify-content:space-between;align-items:center}
.mt-x{position:absolute;top:6px;right:6px;display:flex;gap:2px}
.mt-x button{all:unset;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--muted);font-size:17px;cursor:pointer}
.mt-x button:active{background:var(--fill)}
.mt-empty{display:grid;place-items:center;text-align:center;color:var(--muted);font-size:15px;line-height:1.5;padding:20px;grid-column:1/-1;grid-row:1/3}
.mt-form .input{background:var(--fill2);box-shadow:inset 0 0 0 1px var(--line)}
.mt-form .input:focus{box-shadow:inset 0 0 0 2px var(--accent)}
.mt-form{display:grid;gap:14px}.mt-form label{display:grid;gap:6px;font-size:14px;font-weight:600}.mt-add button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--accent);color:var(--accent)}
.mt-add{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:2px}
.mt-add button{min-width:0;height:50px;border-radius:16px;border:0;background:var(--surface2);color:var(--ink);font:650 16px var(--font);display:grid;place-items:center;line-height:1.05;padding:0 4px}
.mt-add button small{display:block;font-size:10.5px;font-weight:500;color:var(--muted)}
.mt-add button:active{transform:scale(.94)}
.dc-card{gap:10px}.dc-tabs{margin:0}.dc-tabs button{padding:0 2px;font-size:clamp(11px,3.4vw,13px);min-width:0}
.dc-card .dc-grid{flex:none;overflow:visible}.dc-fill{flex:1 1 0;min-height:0}.dc-chosen{margin:0;text-align:center}
.dc-extra{display:flex;flex-direction:column;gap:8px}.dc-extra .row{justify-content:center}
.stat-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.stat-row.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.dc-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0;font-size:13.5px}.dc-kv dt{color:var(--muted)}.dc-kv dd{margin:0;text-align:right;overflow-wrap:anywhere}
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
const PRESETS = [[1, 'dk'], [3, 'dk'], [5, 'dk'], [10, 'dk'], [15, 'dk'], [25, 'dk'], [30, 'dk'], [60, 'sa']];

export default {
  '01.14': { mount(ctx) { // Çoklu zamanlayıcı
    ctx.fit = true;
    const gridEl = h('div.mt-grid'), tiles = new Map();
    function customTimer() {
      const panel = ctx.sheet({title:'Zamanlayıcı ekle',detent:'tall'});
      const minutes = h('input.input',{type:'number',min:1,max:1440,step:1,inputmode:'numeric',value:5,'aria-label':'Dakika'});
      const name = h('input.input',{placeholder:'Örn. Çay, mola, ders',maxLength:42,'aria-label':'Zamanlayıcı adı'});
      const choices = h('div.mt-add',PRESETS.map(([n,u])=>h('button',{type:'button',onclick:()=>{
        minutes.value=n; mark();
      }},n===60?'1':String(n),h('small',u))));
      const mark = () => PRESETS.forEach(([n],i)=>choices.children[i].setAttribute('aria-pressed',Number(minutes.value)===n));
      minutes.oninput=mark; minutes.onfocus=()=>minutes.select(); mark();
      const add = start => {
        const n = Number(minutes.value);
        if (!Number.isInteger(n) || n < 1 || n > 1440) return toast('1 ile 1440 arasında dakika girin');
        if (!multi.add(n*60000,name.value.trim() || n+' dakika',start)) return toast('Zamanlayıcı sınırına ulaşıldı');
        panel.close(); build(); gridEl.scrollTop=gridEl.scrollHeight;
      };
      panel.body.append(h('div.mt-form', choices, h('label','Süre (dakika) · Kendin de girebilirsin',minutes),
        h('label','Zamanlayıcı adı (isteğe bağlı)',name),
        row(btn('Listeye ekle',()=>add(false),'ghost'),btn('Hemen başlat',()=>add(true),'primary'))));
    }
    const tile = t => {
      const fill = h('div.mt-fill'), time = h('div.mt-time'), name = h('span.mt-name', { contenteditable: 'plaintext-only', spellcheck: 'false', role: 'textbox', 'aria-label': 'Ad' }, t.name), sub = h('div.mt-sub');
      const reset = h('button', { type: 'button', 'aria-label': 'Sıfırla', title: 'Sıfırla' }, '↺'), del = h('button', { type: 'button', 'aria-label': 'Sil', title: 'Sil' }, '✕');
      const el = h('div.mt', { role: 'button', tabindex: '0' }, fill, h('div.mt-x', reset, del), name, time, sub);
      const r = roller(time);
      const prefs=btn('•••',e=>{
        e.stopPropagation();
        const s=ctx.sheet({title:'Zamanlayıcı ayarları',detent:'half'});
        const current=multi.list().find(x=>x.id===t.id);
        if(!current)return;
        const title=h('input.input',{value:current.name,maxLength:42,'aria-label':'Zamanlayıcı adı'});
        const color=h('input',{type:'color',value:current.color||'#3283ee',style:{width:'100%',height:'48px'},'aria-label':'Renk'});
        const tone=segmented([['alarm','Alarm'],['soft','Kısa'],['silent','Sessiz']],current.tone||'alarm',()=>{});
        s.body.append(h('label','Zamanlayıcı adı',title),color,tone.el,note('Kısa ses uygulama açıkken çalar. Arka planda sistemin bildirim sesi geçerlidir.'),
          btn('Kaydet',()=>{
            const label=title.value.trim()||current.name;
            multi.save(multi.list().map(x=>x.id===t.id?{...x,name:label,color:color.value,tone:tone.value}:x));
            name.textContent=label;el.style.setProperty('--accent',color.value);s.close();
          },'primary'),row(btn('Sıfırla',()=>{reset.click();s.close();}),
            btn('Sil',()=>{del.click();s.close();},'danger')));
      });
      prefs.setAttribute('aria-label','Zamanlayıcı ayarları');
      prefs.onkeydown=e=>e.stopPropagation();
      el.querySelector('.mt-x').replaceChildren(prefs);
      if(t.color)el.style.setProperty('--accent',t.color);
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
      if (!l.length && !empty) gridEl.append(h('div.mt-empty', h('div', h('b', 'Aynı anda birden çok süre'), h('br'), 'Süreleri listeye ekle ve hepsini birlikte başlat.')));
      if (l.length && empty) empty.remove();
      custom.disabled = l.length >= multi.MAX;
      group.hidden = l.length < 2;
      draw();
    }
    function draw() {
      const now = Date.now();
      for (const t of multi.due(now)) { if(t.tone!=='silent')ctx.fb.alarm(t.tone==='soft'?1:3); toast(`${t.name} bitti`); }
      const list = multi.list();
      const action = list.every(t=>t.running) ? 'Tümünü duraklat' : 'Tümünü başlat';
      if (group.textContent !== action) group.textContent = action;
      for (const t of list) {
        const v = tiles.get(t.id); if (!v) continue;
        const rem = multi.rem(t, now);
        v.el.classList.toggle('hours',rem>3599000);
        v.r.set(clock(rem));
        v.fill.style.transform = `scaleX(${t.dur ? (1 - rem / t.dur).toFixed(4) : 0})`;
        v.el.classList.toggle('run', t.running); v.el.classList.toggle('done', !!t.done);
        v.sub.textContent = t.done ? 'Bitti · dokun: yeniden' : t.running ? `Bitiş ${new Date(t.deadline).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : rem < t.dur ? 'Duraklatıldı' : `${clock(t.dur)} · dokun: başlat`;
        if (document.activeElement !== v.name && v.name.textContent !== t.name) v.name.textContent = t.name;
      }
    }
    const custom = btn('＋ Süre ekle',customTimer,'primary');
    const group = btn('Tümünü başlat',()=>{
      multi.setRunning(!multi.list().every(t=>t.running)); ctx.fb.select(); draw();
    },'ghost');
    ctx.every(draw, 250);
    const main = card(gridEl); main.classList.add('mt-card', 'grow');
    ctx.el.append(main);
    ctx.dock(row(group,custom));
    build();
    ctx.share = () => { const l = multi.list(); return l.length && { value: String(l.length), unit: 'zamanlayıcı', rows: l.slice(0, 6).map(t => [t.name, t.done ? 'bitti' : clock(multi.rem(t))]) }; };
  } },

  '07.13': { mount(ctx) { // Cihaz merkezi: pil, donanım, depolama, bellek ve performans bir arada (eski Batarya durumu,
    // Cihaz bilgileri, Depolama bilgileri ve Cihaz durumu). Any card can be put on the home cube (up to 3).
    ctx.fit = true;
    const S = ctx.store, TABS = [['bat', 'Batarya'], ['hw', 'Donanım'], ['store', 'Depolama'], ['mem', 'Bellek'], ['perf', 'Performans']];
    const OF = { bat: ['battery', 'rate'], hw: ['cores', 'screen'], store: ['storage'], mem: ['ram', 'heap'], perf: ['cpu', 'net'] };
    ctx.currentTab = () => ({tab,label:TABS.find(t=>t[0]===tab)[1]});
    let tab = startTab(S, 'sec', 'bat', TABS.map(t => t[0])), pick = S.get('face', ['battery', 'rate', 'cpu']);
    const cards = {}, chosen = h('p.note.dc-chosen.keep');
    for (const k of METRIC_KEYS) {
      const el = h('button.dv', { type: 'button', 'aria-pressed': 'false' }, h('small'), h('b'), h('span'));
      if (k === 'cpu') { el.append(h('canvas.dv-spark')); }
      if (k === 'battery' || k === 'heap' || k === 'storage') el.append(h('i', h('em')));
      el.onclick = () => {
        const on = pick.includes(k);
        if (on) pick = pick.filter(x => x !== k); else { if (pick.length >= 3) pick = pick.slice(1); pick = [...pick, k]; }
        S.set('face', pick); ctx.fb.tick(!on); paint();
      };
      cards[k] = el;
    }
    const gridEl = h('div.dv-grid.dc-grid'), extra = h('div.dc-extra');
    // tab details
    const bst = stat('Durum'), bfull = stat('Dolmasına'), bempty = stat('Bitmesine');
    const sUsed = stat('Toolest’in kullandığı'), sQuota = stat('Uygulamaya ayrılan'), sLs = stat('Ayarlar ve notlar'), sPers = stat('Kalıcı depolama');
    const nav = navigator, uad = nav.userAgentData, mq = q => matchMedia(q).matches;
    const bytes = n => !Number.isFinite(n) ? '—' : n < 1024 ? `${n} B` : n < 1048576 ? `${fmt(n / 1024, 1)} KB` : n < 1073741824 ? `${fmt(n / 1048576, 1)} MB` : `${fmt(n / 1073741824, 2)} GB`;
    const kv = pairs => h('dl.dc-kv', pairs.flatMap(([k, v]) => [h('dt', k), h('dd', v ?? '—')]));
    const gpu = (() => { try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl?.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? 'WebGL (model gizli)' : 'WebGL yok'; } catch { return '—'; } })();
    const hwRows = () => [
      ['Platform', uad?.platform || nav.platform], ['Tarayıcı', uad?.brands?.filter(b => !/Not.?A.?Brand/i.test(b.brand)).map(b => `${b.brand} ${b.version}`).join(', ') || nav.userAgent.match(/(Firefox|Edg|Chrome|Version)\/[\d.]+/)?.[0]],
      ['Ekran (CSS px)', `${screen.width} × ${screen.height} · ${fmt(devicePixelRatio, 2)}x`], ['Renk', `${mq('(color-gamut: p3)') ? 'Display P3' : 'sRGB'}${mq('(dynamic-range: high)') ? ' · HDR' : ''} · ${screen.colorDepth} bit`],
      ['Dokunma noktası', nav.maxTouchPoints], ['GPU', gpu], ['Dil · saat dilimi', `${nav.language} · ${Intl.DateTimeFormat().resolvedOptions().timeZone}`],
      ['Uygulama modu', mq('(display-mode: standalone)') || nav.standalone ? 'Uygulama' : 'Web sayfası'],
    ];
    const refreshStore = async () => {
      let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } sLs.set(bytes(n));
      const e = await refreshStorage(); if (e) { sUsed.set(bytes(e.usage)); sQuota.set(bytes(e.quota)); } else { sUsed.set('desteklenmiyor'); sQuota.set('desteklenmiyor'); }
      sPers.set(nav.storage?.persisted ? (await nav.storage.persisted() ? 'Evet' : 'Hayır') : '—'); paint();
    };
    const ask = btn('Kalıcı depolama iste', async () => { if (!nav.storage?.persist) return toast('Desteklenmiyor'); const ok = await nav.storage.persist(); toast(ok ? 'Veriler kalıcı olarak işaretlendi' : 'Sistem reddetti'); refreshStore(); }, 'ghost');
    const DETAIL = {
      bat: () => [h('div.stat-row', bst.el, bfull.el, bempty.el)],
      hw: () => [kv(hwRows()), row(btn('Tümünü kopyala', () => copy(hwRows().map(([k, v]) => `${k}: ${v}`).join('\n')), 'ghost'))],
      store: () => [h('div.stat-row.two', sUsed.el, sQuota.el, sLs.el, sPers.el), row(btn('Yenile', refreshStore, 'ghost'), ask)],
      mem: () => [],
      perf: () => [],
    };
    const mi = measInfo(ctx,{src:'Sistemin verdiği cihaz bilgileri ve uygulamanın yerel örnekleri',short:'Cihaz · sistem verileri',unit:'Pil ve tahmini yük %, kapasite MB/GB',sensor:'Pil, bellek ve donanım bilgileri sistem tarafından gizlenebilir.',cal:'Depolama sadece uygulama kotasıdır. Zaman, panelin son yenilemesini gösterir.',acc:'İşlemci yükü dolaylı tahmindir. Bellek bilgisi yuvarlanabilir.'});
    const tabs = segmented(TABS, tab, v => { tab = v; S.set('sec', v); build(); }); tabs.el.classList.add('dc-tabs');
    function build() { gridEl.replaceChildren(...OF[tab].map(k => cards[k])); extra.replaceChildren(...DETAIL[tab]()); if (tab === 'store') refreshStore(); paint(); }
    const spark = () => {
      const c = cards.cpu.querySelector('canvas'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return;
      if (c.width !== W * d) { c.width = W * d; c.height = H * d; }
      const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      const hs = cpuHistory(); if (hs.length < 2) return;
      const acc = getComputedStyle(c).getPropertyValue('--accent').trim() || '#63E6BE';
      g.beginPath(); hs.forEach((v, i) => { const x = i / 59 * W, y = H - 2 - v * (H - 4); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.strokeStyle = acc; g.lineWidth = 1.6; g.stroke();
    };
    let bt = null;
    function paint() {
      mi.stamp(); const m = readAll();
      for (const k of METRIC_KEYS) {
        const v = m[k], el = cards[k]; if (!v) continue;
        el.children[0].textContent = v.label; el.children[1].textContent = v.value; el.children[2].textContent = v.sub;
        const bar = el.querySelector('em'); if (bar) bar.style.width = Math.round((v.pct || 0) * 100) + '%';
        el.classList.toggle('off', !v.ok); el.classList.toggle('pick', pick.includes(k)); el.setAttribute('aria-pressed', pick.includes(k));
      }
      chosen.textContent = pick.length ? `Kartta: ${pick.map(k => (m[k] && (m[k].tag || m[k].label)) || k).join(' · ')} · bir karta dokun: ekle ya da çıkar (en fazla 3)` : 'Ana ekran kartında göstermek için bir karta dokun (en fazla 3).';
      if (bt) { const f = s => Number.isFinite(s) && s > 0 ? `${Math.floor(s / 3600)} sa ${Math.round(s / 60) % 60} dk` : '?'; bst.set(bt.charging ? 'Şarjda' : 'Pilde'); bfull.set(bt.charging ? f(bt.chargingTime) : '—'); bempty.set(!bt.charging ? f(bt.dischargingTime) : '—'); }
      else { bst.set(navigator.getBattery ? '…' : 'Bilgi yok'); }
      if (tab === 'perf') spark();
    }
    cpuWatch(true); ctx.cleanup(() => cpuWatch(false));
    battery().then(b => { bt = b || null; paint(); }); refreshStorage().then(paint); measureHz().then(paint);
    ctx.every(paint, 1000); ctx.every(refreshStorage, 30000);
    const main = card(gridEl, extra, h('div.dc-fill'), mi.el, chosen);
    main.classList.add('mt-card', 'grow', 'dc-card');
    ctx.el.append(h('div.hub-bar',tabs.el), main, card(note('Değerler sistemin verdiği kadardır: model, tam bellek ve GPU gizli ya da yuvarlanmış olabilir. İşlemci yükü kısa bir ölçüm döngüsünün ne kadar hızlı koştuğundan tahmin edilir; şarj hızı pil yüzdesi değiştikçe ölçülür. Uygulamalar diskin toplamını göremez: depolama, sistemin Toolest’e ayırdığı kotadır.')));
    build();
    ctx.share = () => { const m = readAll(); return { value: m.battery.value, unit: '', sub: m.battery.sub, rows: ['rate', 'cpu', 'ram', 'net', 'screen'].map(k => [m[k].label, m[k].value]) }; };
  } },
};
