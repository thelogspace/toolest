// PDF merkezi: scan a document with the camera, make a PDF from pictures, join PDFs, take pages out of one.
// Everything happens on the phone: no file leaves it. The PDF code and the scanner are Toolest's own (lib/pdf.js, lib/scan.js).
import { ask } from '../ui.js';
import { h, card, row, btn, note, css, fmt, toast, download, segmented, toggle, canvasBox, field, setText } from '../ui.js';
import { PdfDoc, assemble, imagesPdf, parseRanges, zip } from '../lib/pdf.js';
import { findSheet, warp, look, jpegBytes, defaultQuad } from '../lib/scan.js';

css('paper', `
.hub-bar:has(.pp-project){flex-direction:row;align-items:center;gap:4px}
.hub-bar:has(.pp-project) .seg{min-width:0;flex:1}
.hub-bar:has(.pp-project) .seg button{font-size:clamp(11px,3.4vw,14px);padding-inline:2px}
.pp-project.btn{flex:none;min-height:42px;font-size:13px;padding:6px}

.tv-scroll.fit .tool-body>.card.pp-shrink{min-height:200px}   /* its list scrolls inside it, so the buttons under it stay on the screen */
.pp-card{display:flex;flex-direction:column;gap:10px}
.pp-empty{flex:1 1 auto;min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:18px;border-radius:18px;border:1.5px dashed color-mix(in srgb,var(--ink) 18%,transparent);color:var(--muted);font-size:14.5px;line-height:1.4}
.pp-empty .ico{width:44px;height:44px;color:var(--accent);stroke-width:1.6}
.pp-empty b{color:var(--ink);font-size:16px}
.pp-card.drag .pp-empty,.pp-card.drag .pp-grid{outline:2px solid var(--accent);outline-offset:2px}
.pp-grid{flex:1 1 auto;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-content:start;grid-auto-rows:max-content}
.pp-th{position:relative;border-radius:12px;background:var(--fill2);overflow:hidden;aspect-ratio:3/4;display:grid;place-items:center}
.pp-th img,.pp-th canvas{max-width:100%;max-height:100%;object-fit:contain;display:block}
.pp-th .n{position:absolute;left:6px;top:6px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:rgba(0,0,0,.6);color:#fff;font:700 12px/20px var(--font);text-align:center}
.pp-th .tb{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:4px;gap:4px;background:linear-gradient(transparent,rgba(0,0,0,.55))}
.pp-th .tb button{all:unset;width:30px;height:30px;border-radius:15px;display:grid;place-items:center;color:#fff;font:700 15px var(--font);cursor:pointer;background:rgba(0,0,0,.35)}
.pp-th .tb button:active{background:rgba(255,255,255,.25)}
.pp-list{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column}
.pp-row{display:flex;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px solid var(--line)}
.pp-row .ic{flex:none;width:38px;height:46px;border-radius:7px;background:var(--fill2);display:grid;place-items:center;font:800 10px var(--font);color:var(--accent);letter-spacing:.04em}
.pp-row>div{flex:1;min-width:0}.pp-row b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pp-row small{color:var(--muted);font-size:12.5px}
.pp-row button{all:unset;flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;cursor:pointer;font:700 16px var(--font);color:var(--ink)}
.pp-row button:active{background:var(--fill2)}.pp-row button[disabled]{opacity:.25;pointer-events:none}
.pp-sum{display:flex;justify-content:space-between;align-items:baseline;font-size:13.5px;color:var(--muted)}.pp-sum b{color:var(--ink);font-size:15px}
.pp-pages{flex:1 1 auto;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:7px;align-content:start;grid-auto-rows:max-content;padding:2px}
.pp-pg{all:unset;box-sizing:border-box;height:58px;border-radius:9px;background:var(--fill2);display:grid;place-items:center;font:700 14px var(--mono);cursor:pointer;border:1.5px solid transparent;position:relative}
.pp-pg.land{height:46px;margin-top:6px}
.pp-pg.on{background:color-mix(in oklab,var(--accent) 22%,transparent);border-color:var(--accent);color:var(--ink)}
.pp-pg i{position:absolute;right:4px;bottom:3px;font:600 9px var(--font);font-style:normal;color:var(--accent)}
@media(max-height:660px){.tv-scroll.fit .tool-body[data-view="pdfimg"]>.card.pp-shrink{min-height:150px}}
.pp-opts{display:grid;gap:8px}.pp-opts .seg{width:100%}
.ps-wrap{position:relative;flex:1 1 auto;min-height:180px;border-radius:16px;overflow:hidden;background:color-mix(in srgb,var(--ink) 6%,transparent)}
.ps-wrap .cv-wrap{position:absolute;inset:0;aspect-ratio:auto!important}
.ps-wrap canvas{touch-action:none}
.ps-wrap .pp-empty{position:absolute;inset:0;border:none}
.ps-strip{flex:none;display:flex;gap:8px;overflow-x:auto;padding:2px 0 2px;min-height:0;scrollbar-width:none}
.ps-strip:empty{display:none}
.ps-strip .pp-th{flex:none;width:54px;height:70px;aspect-ratio:auto;border-radius:9px}
.ps-strip .pp-th .n{left:3px;top:3px;min-width:16px;height:16px;font-size:10px;line-height:16px}
.ps-strip .pp-th button.x{all:unset;position:absolute;right:2px;top:2px;width:22px;height:22px;border-radius:11px;background:rgba(0,0,0,.6);color:#fff;display:grid;place-items:center;font:700 12px var(--font);cursor:pointer}
.ps-tools{display:grid;gap:8px}
.ps-tools .row{margin:0}
`);

const DOC_SVG = '<svg viewBox="0 0 24 24" class="ico" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6.5V3.5h7.5l4 4V17h-3"/><path d="M4.5 7h8l4 4v9.5h-12z"/><path d="M12.5 7v4h4"/><path d="M7.5 14.5h6M7.5 17.5h4"/></svg>';
const CAM_SVG = '<svg viewBox="0 0 24 24" class="ico" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16"/><path d="M8 7.5h8v9H8z"/><path d="M10 10.5h4M10 13.5h3"/></svg>';
const A4 = [595.28, 841.89];
const size = n => n < 1048576 ? `${fmt(n / 1024, 0)} KB` : `${fmt(n / 1048576, 1)} MB`;
const stamp = () => { const d = new Date(), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
const empty = (svg, title, text) => h('div.pp-empty', { html: svg }, h('b', title), h('span', text));
const picker = (accept, multiple, onFiles, capture) => { const i = h('input', { type: 'file', accept, multiple, hidden: true }); if (capture) i.setAttribute('capture', 'environment'); i.addEventListener('change', () => { const f = [...i.files]; i.value = ''; if (f.length) onFiles(f); }); return i; };
// files dropped on a card (a computer)
function dropZone(el, accept, onFiles) {
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag'); });
  el.addEventListener('dragleave', () => el.classList.remove('drag'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('drag'); const f = [...e.dataTransfer.files].filter(accept); if (f.length) onFiles(f); });
}
// save the file, or hand it to another app (the phone's share sheet)
const canShareFiles = () => { if(globalThis.ToolestDevice?.share)return true; try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], 'a.pdf', { type: 'application/pdf' })] })); } catch { return false; } };
async function give(data, name, type, how) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (how==='share' && globalThis.ToolestDevice?.share) return globalThis.ToolestDevice.share(blob,name);
  if (how === 'share') { try { await navigator.share({ files: [new File([blob], name, { type })], title: name }); return; } catch (e) { if (e && e.name === 'AbortError') return; throw Error('Dosya paylaşılamadı'); } }
  if (await download(blob,name,type)==='downloaded') toast(`${name} · ${size(blob.size)}`);
}
// a long job: the button waits, an error is said in words
async function busy(b, job) { if (b.disabled) return; const t = b.textContent; b.disabled = true; b.textContent = 'Hazırlanıyor…'; try { await new Promise(r => setTimeout(r, 30)); await job(); } catch (e) { console.error(e); toast(e && e.message ? e.message : 'Olmadı'); } finally { b.disabled = false; b.textContent = t; } }

// a picture, decoded the right way up, at most `max` px on its longer side
async function loadPicture(file, max = 3000) {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => rej(new Error('Bu görsel açılamadı (biçimi desteklenmiyor)')); im.src = u; }); }
  const w = bmp.width || bmp.naturalWidth, hh = bmp.height || bmp.naturalHeight, k = Math.min(1, max / Math.max(w, hh));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
  return c;
}
// A page waiting in a list is kept as a compressed picture, not a live canvas: a full-size canvas is 20–30 MB,
// and a few dozen of them are more than an iPhone allows a page (pages went blank, or the app was closed).
async function keep(cv) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .95));
  if (!blob) throw new Error('Sayfa saklanamadı');
  return { width: cv.width, height: cv.height, blob };
}
// the page as a canvas again, only while it is being written
async function canvasOf(p) {
  if (p.getContext) return p;
  const bmp = await createImageBitmap(p.blob), c = document.createElement('canvas'); c.width = p.width; c.height = p.height;
  c.getContext('2d').drawImage(bmp, 0, 0); bmp.close(); return c;
}
const thumbOf = (src, H = 160) => { const k = H / src.height, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(src.width * k)); c.height = H; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
// where a picture sits on a page: the page A4 (turned to the picture) with a margin, or the picture's own size
function place(w, hh, paper, margin) {
  if (paper === 'img') { const k = 72 / 150; const pw = w * k, ph = hh * k; return { pw, ph, x: 0, y: 0, dw: pw, dh: ph }; }   // 150 dpi
  if (paper === 'scan') { const pw = A4[0], ph = pw * hh / w; if (Math.abs(ph / A4[1] - 1) > .08) return { pw, ph, x: 0, y: 0, dw: pw, dh: ph }; paper = 'a4'; margin = 'none'; }
  const land = w > hh, pw = land ? A4[1] : A4[0], ph = land ? A4[0] : A4[1], m = { none: 0, thin: 18, wide: 42 }[margin] ?? 0;
  const s = Math.min((pw - 2 * m) / w, (ph - 2 * m) / hh), dw = w * s, dh = hh * s;
  return { pw, ph, x: (pw - dw) / 2, y: (ph - dh) / 2, dw, dh };
}
// One opt-in draft in IndexedDB. Canvas pixels and PDF input bytes are never put in settings.
async function draftDB(mode,value) {
  const db = await new Promise((resolve,reject)=>{
    const req = indexedDB.open('toolest-pdf',1);
    req.onupgradeneeded = ()=>req.result.createObjectStore('drafts');
    req.onsuccess = ()=>resolve(req.result);
    req.onerror = ()=>reject(req.error);
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction('drafts',mode==='get'?'readonly':'readwrite');
      const table = tx.objectStore('drafts');
      const req = mode==='put' ? table.put(value,'current') : table[mode]('current');
      tx.oncomplete = ()=>resolve(req.result);
      tx.onabort = ()=>reject(new Error('Taslak kaydedilemedi. Cihazda boş alanı kontrol et.'));
    });
  } finally { db.close(); }
}
function documentActions(ctx,host) {
  const device=globalThis.ToolestDevice;
  if(!device?.recognize && !device?.annotate)return;
  const menu=h('details.card.fold',h('summary','Metin ve imza'));
  host.append(menu);
  if(device.recognize){
    const text=h('textarea.input',{rows:5,'aria-label':'Okunan metin'});
    const result=h('div',{hidden:true},text,row(btn('Kopyala',()=>navigator.clipboard.writeText(text.value).catch(()=>toast('Kopyalanamadı'))),
      btn('Metin indir',()=>download(text.value,'metin.txt'))));
    const photo=h('input',{type:'file',accept:'image/*',hidden:true});
    const read=btn('Görselden metin oku',()=>photo.click());
    photo.onchange=()=>{
      const file=photo.files[0];photo.value='';if(!file)return;
      busy(read,async()=>{
        const cv=await loadPicture(file,2100);
        const controller=new AbortController();
        const observer=new MutationObserver(()=>{
          if(!host.isConnected){controller.abort();observer.disconnect();}
        });
        observer.observe(document.body,{childList:true,subtree:true});
        try {
          if(!host.isConnected)return;
          const value=await device.recognize(cv,p=>read.textContent='Okunuyor · %'+p,controller.signal);
          if(!host.isConnected)return;
          if(!value)return toast('Metin bulunamadı');
          text.value=value;result.hidden=false;
        } finally {observer.disconnect();cv.width=cv.height=0;}
      });
    };
    menu.append(note('Türkçe OCR cihazda çalışır. Sonucu kontrol et.'),photo,read,result);
  }
  if(!device.annotate)return;
  const pick=h('input',{type:'file',accept:'application/pdf',hidden:true});
  const page=h('input.input',{type:'number',min:1,value:1,'aria-label':'Sayfa numarası'});
  const line=h('input.input',{placeholder:'Metin veya ad',maxLength:64,'aria-label':'PDF metni'});
  const pad=h('canvas',{width:800,height:180,style:{width:'100%',background:'white',touchAction:'none',borderRadius:'12px'},'aria-label':'İmza çizim alanı'});
  const g=pad.getContext('2d');
  let pen=null,ink=false;
  const point=e=>{const r=pad.getBoundingClientRect();return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*180/r.height];};
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pen=e.pointerId;g.beginPath();g.moveTo(...point(e));};
  pad.onpointermove=e=>{if(pen!==e.pointerId)return;ink=true;g.strokeStyle='#153063';g.lineWidth=4;g.lineCap='round';g.lineTo(...point(e));g.stroke();};
  pad.onlostpointercapture=()=>pen=null;
  const pos=segmented([['left','Sol alt'],['right','Sağ alt'],['top','Sağ üst']],'right',()=>{});
  const save=btn('İşaretli kopyayı kaydet',()=>busy(save,async()=>{
    const file=pick.files[0],n=Number(page.value);
    if(!file || (!ink&&!line.value.trim()))return toast('PDF seçip metin veya imza ekle');
    const bytes=await file.arrayBuffer(),doc=await openPDF(bytes);
    if(!Number.isInteger(n)||n<1||n>doc.pages.length)return toast('Sayfa numarasını kontrol et');
    const cv=h('canvas',{width:800,height:ink?240:64}),c=cv.getContext('2d');
    if(ink)c.drawImage(pad,0,0);
    c.font='40px sans-serif';c.fillStyle='#102046';c.fillText(line.value,10,cv.height-16,780);
    const png=await new Promise(r=>cv.toBlob(r));
    const data=await device.annotate(bytes,n-1,await png.arrayBuffer(),pos.value==='left'?.06:.94,pos.value==='top'?.94:.06);
    await give(data,'isaretli.pdf','application/pdf','save');
  }),'primary');
  const choose=btn('PDF seç',()=>pick.click());
  pick.onchange=()=>choose.textContent=pick.files[0]?.name||'PDF seç';
  menu.append(note('İmza görsel olarak eklenir. Elektronik imza değildir. Çıktıda yerleşimi kontrol et.'),pick,choose,
    h('label','Sayfa',page),line,pad,btn('İmzayı temizle',()=>{ink=false;g.clearRect(0,0,800,180);},'ghost'),pos.el,save);
}

function setupProject(ctx) {
  const s = ctx.session;
  if (s.dirty) return;
  const ids = new WeakMap();
  let n=0;
  const identity = o=>{ if (!ids.has(o)) ids.set(o,++n); return ids.get(o); };
  const stamp = ()=>JSON.stringify([...[s.scanPages,s.imagePages,s.pdfJoin].map(a=>(a||[]).map(identity)),
    s.edit && [identity(s.edit.doc),s.edit.range,s.edit.act,s.edit.turn]]);
  const empty = stamp();
  let saved = empty;
  s.dirty = ()=>!!s.uncommitted || stamp()!==saved;
  const bar = ctx.el.querySelector('.hub-bar');
  const project = btn('Proje',open,'ghost');
  project.classList.add('pp-project');
  bar.append(project);
  s.exit=()=>open(true);
  async function open(exiting=false) {
    exiting=exiting===true;
    const panel = ctx.sheet({title:exiting?'Kaydedilmemiş değişiklikler':'Belge projesi',detent:'half'});
    const status = note('Taslak kontrol ediliyor…');
    const compact = toggle('Görsel PDF’lerinde daha küçük dosya',!!s.compact,v=>s.compact=v);
    if(exiting) {
      panel.body.append(status,btn('Düzenlemeye dön',()=>panel.close(),'ghost'),
        btn('Kaydetmeden çık',()=>{s.discard=true;ctx.leaveTool();},'danger'));
    } else {panel.body.append(compact.el,status);documentActions(ctx,panel.body);}
    let old;
    try { old = await draftDB('get'); }
    catch { status.textContent='Bu tarayıcıda yerel taslak açılamadı.'; return; }
    status.textContent = old ? 'Kayıt · '+new Date(old.at).toLocaleString('tr-TR') : 'Henüz kayıt yok.';
    if(s.dirty()) status.textContent+=' · Kaydedilmemiş değişiklikler';
    const save = btn(exiting?'Kaydet ve çık':'Taslağı kaydet',()=>busy(save,async()=>{
      if (s.uncommitted) return toast('Önce taramayı tamamlayıp Sayfa ekle’ye dokun');
      if (old && !await ask('Cihazdaki önceki taslak değiştirilsin mi?')) return;
      const snapshot = stamp();
      const data = {at:Date.now(),tab:ctx.currentTab().tab,compact:s.compact,scan:[],images:[],
        files:(s.pdfJoin||[]).map(f=>({name:f.name,b:f.doc.b})),
        edit:s.edit && {...s.edit,doc:undefined,b:s.edit.doc.b}};
      for(const [pages,out] of [[s.scanPages,data.scan],[s.imagePages,data.images]]) {
        for (const p of pages||[]) {
          save.textContent = 'Kaydediliyor · '+(out.length+1)+' / '+pages.length;
          const blob = p.cv.blob || await new Promise(resolve=>p.cv.toBlob(resolve,'image/png'));
          if (!blob) throw Error('Görsel kaydedilemedi');
          out.push({name:p.name,blob});
        }
      }
      if (snapshot!==stamp()) throw Error('Proje değişti. Yeniden kaydet.');
      await draftDB('put',data);
      saved=snapshot;
      if (panel.body.isConnected) {if(exiting)ctx.leaveTool();else panel.onRequestClose();}
      toast('Taslak bu cihaza kaydedildi');
    }),'primary');
    if(exiting) { status.after(save); return; }
    panel.body.append(save);
    if (old) {
      const load = btn('Taslağı aç',()=>busy(load,async()=>{
        if (s.dirty() && !await ask('Kaydedilmemiş çalışma yerine taslak açılsın mı?')) return;
        const restored = {scanPages:[],imagePages:[],pdfJoin:[],edit:null,compact:old.compact};
        for (const [files,out] of [[old.scan,restored.scanPages],[old.images,restored.imagePages]]) {
          for (const f of files) {
            const cv = await loadPicture(f.blob), th = thumbOf(cv);
            out.push({cv:await keep(cv),name:f.name,th});
          }
        }
        for (const f of old.files) restored.pdfJoin.push({name:f.name,size:f.b.byteLength,doc:await PdfDoc.open(f.b)});
        if(old.edit) restored.edit = {...old.edit,doc:await PdfDoc.open(old.edit.b)};
        if (!panel.body.isConnected) return;
        Object.assign(s,restored);
        panel.onRequestClose();
        await ctx.showTab(old.tab,true);
        saved=stamp();
        toast('Taslak açıldı');
      }));
      panel.body.append(load,btn('Kayıtlı taslağı sil',async()=>{
        if (!await ask('Cihazdaki PDF taslağı silinsin mi?')) return;
        try { await draftDB('delete'); saved=empty; panel.onRequestClose(); toast('Taslak silindi'); }
        catch { toast('Taslak silinemedi'); }
      },'danger'));
    }
    panel.body.append(note('Bu cihazda tek taslak saklanır. Eklenmiş sayfalar, görseller ve PDF dosyaları dahildir. Tarayıcı verilerini temizlersen taslak silinir.'));
  }
}
async function openPDF(data) {
  const doc = await PdfDoc.open(data);
  const root = doc.get(doc.trailer.get('Root'));
  if (root.has('AcroForm')) throw Error('Form veya imza içeren PDF düzenlenemiyor. Önce düzleştirilmiş bir kopya oluştur.');
  if (root.has('OCProperties') || doc.pages.some(p=>p.dict.has('Annots'))) {
    if (!await ask('Bu PDF katmanlar, bağlantılar veya açıklamalar içeriyor. Bunlar çıktıda değişebilir. Bir kopyayla devam edilsin mi?')) throw Error('Belge eklenmedi');
  }
  return doc;
}
async function picturesPdf(cvs, paper, margin,ctx) {
  const out = [];
  for (const c of cvs) {
    if (cvs.length>1) toast('PDF hazırlanıyor · '+(out.length+1)+' / '+cvs.length,1000);
    const cv = await canvasOf(c), jpeg = await jpegBytes(cv, ctx.session.compact ? .62 : .85); cv.width = cv.height = 0;
    out.push({ jpeg, w: c.width, h: c.height, ...place(c.width, c.height, paper, margin) }); }
  return imagesPdf(out);
}
// the save and share buttons for a tab's dock
function outRow(ctx, label, make) {
  const save = btn(label, () => busy(save, async () => { const [d, n, t] = await make(); if (d) await give(d, n, t, 'save'); }), 'primary');
  const share = canShareFiles() ? btn('Paylaş', () => busy(share, async () => { const [d, n, t] = await make(); if (d) await give(d, n, t, 'share'); }), 'ghost') : null;
  const merge = ctx.id === '13.14' || ctx.id === '13.14i' ? btn('Birleştirmeye ekle', () => busy(merge, async () => {
    const [data,name] = await make();
    if (!data || !merge.isConnected) return;
    const buffer = await new Blob([data]).arrayBuffer();
    const doc = await PdfDoc.open(buffer);
    if (!merge.isConnected) return;
    (ctx.session.pdfJoin ??= []).push({doc,name,size:buffer.byteLength});
    await ctx.showTab('join');
  }), 'ghost') : null;
  const el = row(...[share, save].filter(Boolean));
  return {el, save, share, merge};
}

export default {
  // ——— Tara: the camera's photo of a sheet, its corners found, straightened and cleaned ———
  pdfscan: { noDock: true, mount(ctx) {
    setupProject(ctx);
    ctx.fit = true;
    const pages = ctx.session.scanPages ??= [], queue = []; let mode = 'empty', src = null, quad = null, straight = null, result = null, kind = ctx.store.get('look', 'doc'), drag = null;
    const wrap = h('div.ps-wrap'), cvs = canvasBox(ctx, 1.3); wrap.append(cvs.wrap);
    const hint = empty(CAM_SVG, 'Belgeyi tara', 'Kâğıdı düz, aydınlık ve kâğıttan koyu bir yüzeye koy. Fotoğrafını çek; köşeleri bulur, düzeltir.'); wrap.append(hint);
    const shoot = picker('image/*', false, f => take(f), true), gallery = picker('image/*', true, f => take(f));
    const strip = h('div.ps-strip'), sum = h('div.pp-sum');
    const looks = segmented([['doc', 'Belge'], ['color', 'Renkli'], ['gray', 'Gri'], ['bw', 'S/B']], kind, v => { kind = v; ctx.store.set('look', v); apply(); });
    const bShoot = btn('Fotoğraf çek', () => shoot.click(), 'primary'), bGal = btn('Galeriden', () => gallery.click(), 'ghost');
    const bAuto = btn('Otomatik bul', () => { quad = findSheet(src) || defaultQuad(src.width, src.height); draw(); ctx.fb.tick(); }, 'ghost');
    const bFix = btn('Düzelt', () => straighten(), 'primary'), bAgain = btn('Kırpmaya dön', () => { mode = 'crop'; sync(); }, 'ghost'), bCancel = btn('Vazgeç', () => next(), 'ghost');
    const bAdd = btn('Sayfa ekle', async () => { const th = thumbOf(result), cv = await keep(result); pages.push({ cv, th }); ctx.fb.success(); toast(`${pages.length}. sayfa eklendi`); renderStrip(); next(); }, 'primary');
    const rowStart = row(bGal, bShoot), rowCrop = row(bCancel, bAuto, bFix), rowDone = h('div.ps-tools', looks.el, row(bAgain, bAdd));
    const out = outRow(ctx, 'PDF kaydet', async () => { if (!pages.length) { toast('Önce bir sayfa ekle'); return []; } return [await picturesPdf(pages.map(p => p.cv), 'scan', 'none',ctx), `tarama-${stamp()}.pdf`, 'application/pdf']; });
    const bJpg = btn('JPEG', () => busy(bJpg, async () => { if (!pages.length) return toast('Önce bir sayfa ekle');
      if (pages.length === 1) return give(await jpegBytes(await canvasOf(pages[0].cv), .9), `tarama-${stamp()}.jpg`, 'image/jpeg', 'save');
      const files = []; for (let i = 0; i < pages.length; i++) files.push({ name: `tarama-${String(i + 1).padStart(2, '0')}.jpg`, data: await jpegBytes(await canvasOf(pages[i].cv), .9) });
      await give(zip(files), `tarama-${stamp()}.zip`, 'application/zip', 'save'); }), 'ghost');
    out.el.prepend(bJpg);
    const tools = h('div.ps-tools');
    const top = card(shoot, gallery, h('div.pp-card.fcg', wrap, tools), strip, sum, out.el, out.merge); top.classList.add('grow', 'fcg', 'pp-card', 'pp-shrink'); ctx.el.append(top);

    ctx.cleanup(()=>{ctx.session.uncommitted=false;});
    function sync() {
      ctx.session.uncommitted = mode!=='empty';
      hint.hidden = mode !== 'empty';
      tools.replaceChildren(mode === 'empty' ? rowStart : mode === 'crop' ? rowCrop : rowDone);
      out.merge.hidden = out.el.hidden = !pages.length || mode !== 'empty';
      setText(sum, ''); sum.hidden = !pages.length || mode !== 'empty';
      if (pages.length && mode === 'empty') sum.replaceChildren(h('span', 'Taranan'), h('b', `${pages.length} sayfa`));
      bShoot.textContent = pages.length ? 'Sonraki sayfa' : 'Fotoğraf çek';
      draw();
    }
    function take(files) { queue.push(...files); if (mode === 'empty') next(); }
    async function next() {
      const f = queue.shift(); if (!f) { mode = 'empty'; src = null; sync(); return; }
      try { src = await loadPicture(f, 3000); } catch (e) { toast(e.message); return next(); }
      quad = findSheet(src) || defaultQuad(src.width, src.height); mode = 'crop'; sync();
    }
    function straighten() { if (!src) return; straight = warp(src, quad, 2400); apply(); mode = 'done'; sync(); ctx.fb.success(); }
    function apply() { if (!straight) return; result = look(straight, kind); draw(); }
    // the picture fitted in the canvas
    const view = () => { const W = cvs.w, H = cvs.h, img = mode === 'done' ? result : src; if (!img || !W) return null; const pad = mode === 'crop' ? 18 : 6, s = Math.min((W - 2 * pad) / img.width, (H - 2 * pad) / img.height); return { s, x: (W - img.width * s) / 2, y: (H - img.height * s) / 2, img }; };
    function draw() {
      const g = cvs.g, W = cvs.w, H = cvs.h; if (!W) return; g.clearRect(0, 0, W, H);
      const v = view(); if (!v) return;
      g.drawImage(v.img, v.x, v.y, v.img.width * v.s, v.img.height * v.s);
      if (mode !== 'crop') return;
      const P = quad.map(([x, y]) => [v.x + x * v.s, v.y + y * v.s]), acc = getComputedStyle(ctx.el).getPropertyValue('--accent').trim() || '#3af';
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.moveTo(...P[0]); for (let i = 3; i >= 1; i--) g.lineTo(...P[i]); g.closePath(); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill('evenodd'); g.restore();
      g.beginPath(); g.moveTo(...P[0]); P.slice(1).forEach(p => g.lineTo(...p)); g.closePath(); g.lineWidth = 2.5; g.strokeStyle = acc; g.stroke();
      P.forEach((p, i) => { g.beginPath(); g.arc(p[0], p[1], drag && drag.i === i ? 15 : 12, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); g.lineWidth = 3; g.strokeStyle = acc; g.stroke(); });
      if (drag) { // a loupe away from the finger, to set the corner exactly
        const p = P[drag.i], R = 50, z = 2.6, cx = p[0] < W / 2 ? W - R - 10 : R + 10, cy = R + 10;
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip(); g.fillStyle = '#000'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
        const [qx, qy] = quad[drag.i]; g.drawImage(src, qx - R / (v.s * z), qy - R / (v.s * z), 2 * R / (v.s * z), 2 * R / (v.s * z), cx - R, cy - R, 2 * R, 2 * R);
        g.strokeStyle = acc; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy); g.moveTo(cx, cy - 10); g.lineTo(cx, cy + 10); g.stroke(); g.restore();
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      }
    }
    cvs.onResize = draw;
    const c = cvs.c, at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', e => { if (mode !== 'crop') return; const v = view(), [px, py] = at(e); let best = -1, bd = 44;
      quad.forEach(([x, y], i) => { const d = Math.hypot(v.x + x * v.s - px, v.y + y * v.s - py); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return; drag = { i: best, dx: v.x + quad[best][0] * v.s - px, dy: v.y + quad[best][1] * v.s - py }; c.setPointerCapture(e.pointerId); ctx.fb.tick(); draw(); });
    c.addEventListener('pointermove', e => { if (!drag) return; const v = view(), [px, py] = at(e);
      quad[drag.i] = [Math.max(0, Math.min(src.width, (px + drag.dx - v.x) / v.s)), Math.max(0, Math.min(src.height, (py + drag.dy - v.y) / v.s))]; draw(); });
    const up = () => { if (!drag) return; drag = null; draw(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    function renderStrip() {
      strip.replaceChildren(...pages.map((p, i) => h('div.pp-th', p.th, h('span.n', String(i + 1)), h('button.x', { type: 'button', 'aria-label': `${i + 1}. sayfayı sil`, onclick: () => { pages.splice(i, 1); renderStrip(); sync(); ctx.fb.tick(); } }, '✕'))));
      strip.scrollLeft = strip.scrollWidth;
    }
    renderStrip(); sync();
  } },

  // ——— Görselden PDF ———
  pdfimg: { noDock: true, mount(ctx) {
    setupProject(ctx);
    ctx.fit = true;
    const S = ctx.store, items = ctx.session.imagePages ??= []; let paper = S.get('paper', 'a4'), margin = S.get('margin', 'thin');
    const pick = picker('image/*', true, f => add(f));
    const grid = h('div.pp-grid'), none = empty(DOC_SVG, 'Görsellerden PDF', 'Fotoğrafları ya da ekran görüntülerini seç; sırasını değiştir, tek PDF olsun. Bilgisayarda dosyaları buraya sürükleyebilirsin.');
    const sum = h('div.pp-sum');
    const sPaper = segmented([['a4', 'A4 sayfa'], ['img', 'Görsel boyutu']], paper, v => { paper = v; S.set('paper', v); sync(); });
    const sMargin = segmented([['none', 'Kenarsız'], ['thin', 'Dar kenar'], ['wide', 'Geniş kenar']], margin, v => { margin = v; S.set('margin', v); });
    const opts = h('div.pp-opts', sPaper.el, sMargin.el);
    const main = h('div.pp-card.grow.fcg', none, grid, sum);
    const out = outRow(ctx, 'PDF oluştur', async () => { if (!items.length) { toast('Önce görsel seç'); return []; } return [await picturesPdf(items.map(x => x.cv), paper, margin,ctx), `gorseller-${stamp()}.pdf`, 'application/pdf']; });
    out.el.prepend(btn('Görsel ekle', () => pick.click(), 'ghost'));
    const top = card(pick, main); top.classList.add('grow', 'fcg', 'pp-shrink'); ctx.el.append(top, card(opts, out.el, out.merge));
    dropZone(main, f => f.type.startsWith('image/'), add);
    async function add(files) {
      for (const f of files) { try { const cv = await loadPicture(f, 2600), th = thumbOf(cv, 240); items.push({ cv: await keep(cv), th, name: f.name }); } catch (e) { toast(`${f.name}: ${e.message}`); } }
      ctx.fb.success(); render();
    }
    function render() {
      grid.replaceChildren(...items.map((it, i) => h('div.pp-th', it.th, h('span.n', String(i + 1)), h('div.tb',
        h('button', { type: 'button', 'aria-label': 'Öne al', onclick: () => { if (i) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; render(); ctx.fb.tick(); } } }, '‹'),
        h('button', { type: 'button', 'aria-label': 'Kaldır', onclick: () => { items.splice(i, 1); render(); ctx.fb.tick(); } }, '✕'),
        h('button', { type: 'button', 'aria-label': 'Sona al', onclick: () => { if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; render(); ctx.fb.tick(); } } }, '›')))));
      sync();
    }
    function sync() { out.merge.hidden = !items.length; none.hidden = !!items.length; grid.hidden = !items.length; sMargin.el.hidden = paper === 'img'; sum.hidden = !items.length; if (items.length) sum.replaceChildren(h('span', 'Sayfa'), h('b', String(items.length))); }
    render();
    if (ctx.incoming && !ctx.session.received) {
      ctx.session.received=true;
      add([new File([ctx.incoming],'Görüntü',{type:ctx.incoming.type})]);
    }
  } },

  // ——— Birleştir ———
  pdfjoin: { noDock: true, mount(ctx) {
    setupProject(ctx);
    ctx.fit = true;
    const files = ctx.session.pdfJoin ??= [], pick = picker('application/pdf,.pdf', true, f => add(f));
    const list = h('div.pp-list'), none = empty(DOC_SVG, 'PDF’leri birleştir', 'İki ya da daha çok PDF seç, sırasını ayarla, tek dosya olsun. Dosyalar telefondan çıkmaz.'), sum = h('div.pp-sum');
    const main = h('div.pp-card.grow.fcg', none, list, sum);
    const out = outRow(ctx, 'Birleştir', async () => { if (files.length < 2) { toast('En az iki PDF seç'); return []; } return [assemble(files.flatMap(f => f.doc.pages.map((_, i) => ({ doc: f.doc, i })))), `birlesik-${stamp()}.pdf`, 'application/pdf']; });
    const addButton = btn('PDF ekle', () => pick.click(), 'ghost');
    const actions = [...out.el.querySelectorAll('button')];
    out.el.prepend(addButton);
    const top = card(pick, main); top.classList.add('grow', 'fcg', 'pp-shrink'); ctx.el.append(top, card(out.el));
    dropZone(main, f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), add);
    async function add(fs) {
      let added = 0;
      for (const [index,f] of Array.from(fs).entries()) { try {
        if (fs.length>1 || f.size>5e6) toast('PDF okunuyor · '+(index+1)+' / '+fs.length);
        const doc = await openPDF(await f.arrayBuffer());
        added++; files.push({ name: f.name, size: f.size, doc }); } catch (e) { toast(`${f.name}: ${e.message}`); } }
      if (added) ctx.fb.success(); render();
    }
    function render() {
      addButton.textContent = files.length === 1 ? 'Bir PDF daha ekle' : 'PDF ekle';
      addButton.classList.toggle('primary', files.length < 2);
      addButton.classList.toggle('ghost', files.length >= 2);
      actions.forEach(b => b.hidden = files.length < 2);
      list.replaceChildren(...files.map((f, i) => h('div.pp-row', h('span.ic', 'PDF'), h('div', h('b', f.name), h('small', `${f.doc.pages.length} sayfa · ${size(f.size)}`)),
        h('button', { type: 'button', 'aria-label': 'Yukarı', disabled: !i, onclick: () => { [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); ctx.fb.tick(); } }, '↑'),
        h('button', { type: 'button', 'aria-label': 'Aşağı', disabled: i === files.length - 1, onclick: () => { [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); ctx.fb.tick(); } }, '↓'),
        h('button', { type: 'button', 'aria-label': 'Kaldır', onclick: () => { files.splice(i, 1); render(); ctx.fb.tick(); } }, '✕'))));
      none.hidden = !!files.length; list.hidden = sum.hidden = !files.length;
      sum.replaceChildren(h('span', `${files.length} dosya`), h('b', `${files.reduce((a, f) => a + f.doc.pages.length, 0)} sayfa`));
    }
    render();
  } },

  // ——— Sayfalar: take pages out, delete, turn, split ———
  pdfpages: { noDock: true, mount(ctx) {
    setupProject(ctx);
    ctx.fit = true;
    const S = ctx.store; let doc = null, name = '', sel = new Set(), act = S.get('act', 'take'), turn = 90;
    const pick = picker('application/pdf,.pdf', false, f => open(f[0]));
    const none = empty(DOC_SVG, 'Sayfaları düzenle', 'Bir PDF seç: sayfalarını ayıkla, sil, döndür ya da her sayfayı ayrı dosya yap.');
    const head = h('div.pp-row'), pagesEl = h('div.pp-pages');
    const rng = field('Sayfalar', { placeholder: 'Dokun ya da yaz: 1-3, 5, 8-', inputmode: 'text', enterkeyhint: 'done' });
    rng.input.addEventListener('input', () => { const r = doc && parseRanges(rng.value, doc.pages.length); sel = new Set(r || []); paint(); });
    const acts = segmented([['take', 'Ayıkla'], ['del', 'Sil'], ['turn', 'Döndür'], ['split', 'Ayır']], act, v => { act = v; S.set('act', v); paint(); });
    const turns = segmented([[90, '90° sağa'], [180, '180°'], [270, '90° sola']], turn, v => { turn = +v; sync(); });
    const help = h('p.note');
    const main = h('div.pp-card.grow.fcg', none, head, pagesEl);
    const out = outRow(ctx, 'Kaydet', async () => {
      if (!doc) { toast('Önce bir PDF seç'); return []; }
      const n = doc.pages.length, chosen = [...sel], base = name.replace(/\.pdf$/i, '');
      if (act !== 'split' && !chosen.length) { toast('Sayfa seç'); return []; }
      if (act === 'take') return [assemble(chosen.map(i => ({ doc, i }))), `${base}-sayfalar.pdf`, 'application/pdf'];
      if (act === 'del') { const keep = [...Array(n).keys()].filter(i => !sel.has(i)); if (!keep.length) { toast('Bütün sayfaları silemezsin'); return []; } return [assemble(keep.map(i => ({ doc, i }))), `${base}-duzenli.pdf`, 'application/pdf']; }
      if (act === 'turn') return [assemble([...Array(n).keys()].map(i => ({ doc, i, rot: sel.has(i) ? turn : 0 }))), `${base}-donduruldu.pdf`, 'application/pdf'];
      const which = chosen.length ? chosen : [...Array(n).keys()], w = String(n).length;
      return [zip(which.map(i => ({ name: `${base}-s${String(i + 1).padStart(w, '0')}.pdf`, data: assemble([{ doc, i }]) }))), `${base}-sayfalar.zip`, 'application/zip'];
    });
    const outputs = [...out.el.children];
    const choosePdf = btn('PDF seç', () => pick.click(), 'primary');
    out.el.prepend(choosePdf);
    const top = card(pick, main); top.classList.add('grow', 'fcg', 'pp-shrink'); ctx.el.append(top, card(h('div.pp-opts', acts.el, turns.el, rng.el), help, out.el));
    dropZone(main, f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), f => open(f[0]));
    async function open(f) {
      try {
        if (!f.doc && doc && !await ask('Açık PDF ve sayfa seçimi değiştirilsin mi?')) return;
        doc = f.doc || await openPDF(await f.arrayBuffer());
        name = f.name;
        rng.value = f.range || '';
        sel = new Set(parseRanges(rng.value,doc.pages.length) || []);
        if (f.act) { act=f.act; acts.set(act); turn=f.turn; turns.set(turn); }
        else ctx.fb.success();
      }
      catch (e) { toast(e.message); return; }
      const n = doc.pages.length;
      head.replaceChildren(h('span.ic', 'PDF'), h('div', h('b', name), h('small', `${n} sayfa · ${size(f.size)}`)), h('button', { type: 'button', 'aria-label': 'Hepsini seç', onclick: () => { sel = sel.size === n ? new Set() : new Set(doc.pages.keys()); writeRange(); paint(); ctx.fb.tick(); } }, '☰'));
      head.append(h('button',{type:'button','aria-label':'Sayfa sırasını ters çevir',onclick:()=>{
        sel = new Set([...(sel.size ? sel : doc.pages.keys())].reverse());
        act='take'; acts.set(act); S.set('act',act); writeRange(); paint();
      }},'⇅'));
      pagesEl.replaceChildren(...doc.pages.map((_, i) => { const s = doc.pageSize(i); return h('button.pp-pg' + (s.w > s.h ? '.land' : ''), { type: 'button', 'data-i': i, 'aria-label': `Sayfa ${i + 1}`, onclick: () => { if (sel.has(i)) sel.delete(i); else sel.add(i); writeRange(); paint(); ctx.fb.tick(); } }, String(i + 1), h('i')); }));
      sync(); paint();
    }
    // the selection as ranges ("1-3, 5"); typed text is kept as typed
    function writeRange() { const a = [...sel], parts = []; for (let i = 0; i < a.length; i++) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; parts.push(j > i ? `${a[i] + 1}-${a[j] + 1}` : `${a[i] + 1}`); i = j; } rng.value = parts.join(', '); }
    function paint() { const positions = new Map([...sel].map((v,i)=>[v,i+1])); pagesEl.querySelectorAll('.pp-pg').forEach(b => { const i = +b.dataset.i, on = sel.has(i); b.classList.toggle('on', on); b.lastChild.textContent = on && act === 'take' ? String(positions.get(i)) : ''; }); sync(); }
    function sync() {
      if (doc) ctx.session.edit = {doc,name,size:doc.b.byteLength,range:rng.value,act,turn};
      choosePdf.classList.toggle('primary', !doc);
      choosePdf.classList.toggle('ghost', !!doc);
      for (const action of outputs) action.hidden = !doc;
      acts.el.parentElement.hidden = !doc;
      none.hidden = !!doc; head.hidden = pagesEl.hidden = !doc; turns.el.hidden = act !== 'turn';
      const k = sel.size;
      help.textContent = !doc ? 'PDF dosyası seç ya da buraya sürükle.' : act === 'take' ? (k ? `${k} sayfa, seçtiğin sırayla yeni bir PDF olur.` : 'Almak istediğin sayfalara dokun.') :
        act === 'del' ? (k ? `${k} sayfa silinir, ${doc.pages.length - k} sayfa kalır.` : 'Silinecek sayfalara dokun.') :
        act === 'turn' ? (k ? `${k} sayfa döndürülür.` : 'Döndürülecek sayfalara dokun.') : (k ? `${k} sayfa ayrı PDF’ler olur (ZIP).` : 'Seçmezsen her sayfa ayrı PDF olur (ZIP).');
    }
    if (ctx.session.edit) open(ctx.session.edit); else sync();
  } },
};
