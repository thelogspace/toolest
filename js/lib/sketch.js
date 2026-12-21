import { ask } from '../ui.js';
import { h, btn, download, css } from '../ui.js';

css('sketch', `
.sketch{display:flex;flex-direction:column;flex:1;min-height:185px;gap:8px}
.sk-pad{display:grid;place-items:center;flex:1;min-height:90px;container-type:size;background:var(--well);border-radius:16px}
.sk-pad canvas{background:#f8fafc;display:block;width:min(100cqw,100cqh);aspect-ratio:1;height:auto;border-radius:12px;touch-action:none;cursor:crosshair}
.sk-tools{display:flex;align-items:center;gap:8px}
.sk-tools .btn{flex:none;font-size:14px;min-height:40px;padding:0 12px}
.sk-tools input[type=range]{flex:1;min-width:50px}
.sk-tools input[type=color]{width:42px;height:40px;border:0;padding:3px;border-radius:9px;background:var(--fill2)}
.qn .seg{flex:none}
.qn .sketch[hidden],.qn [hidden]{display:none!important}
`);

// Integer coordinates on a fixed square keep strokes aligned across rotations.
export function sketch(current, changed) {
  const canvas = h('canvas', {width:1024,height:1024,'aria-label':'Çizim alanı'});
  const g = canvas.getContext('2d');
  const color = h('input',{type:'color',value:'#173e62','aria-label':'Kalem rengi',oninput:() => erase(false)});
  const weight = h('input',{type:'range',min:2,max:36,value:8,'aria-label':'Çizgi kalınlığı'});
  let erasing = false, active = null;
  const pen = btn('Silgi', () => erase(!erasing));
  function erase(value) {
    erasing = value;
    pen.classList.toggle('primary',value);
    pen.setAttribute('aria-pressed', String(value));
  }
  erase(false);
  const undo = btn('Geri al', () => { current().ink?.pop(); refresh(); changed(); });
  const clear = btn('Temizle', async () => {
    if (!await ask('Bu notun çizimi silinsin mi?')) return;
    current().ink = []; refresh(); changed();
  },'ghost danger');
  const png = btn('PNG indir', () => canvas.toBlob(b => { if (b) download(b, 'kroki.png'); }), 'primary');
  function line(s,i) {
    const p = s.p;
    g.strokeStyle = s.c; g.lineWidth = s.w; g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p[i-2] ?? p[i], p[i-1] ?? p[i]);
    g.lineTo(p[i]+(i ? 0 : .01),p[i+1]); g.stroke();
  }
  function refresh() {
    active = null;
    g.fillStyle = '#f8fafc'; g.fillRect(0,0,1024,1024);
    const strokes = current().ink || [];
    for (const s of strokes) for (let i=0;i<s.p.length;i+=2) line(s,i);
    undo.disabled = clear.disabled = png.disabled = !strokes.length;
  }
  function move(e) {
    if (!active || e.pointerId !== active.id) return;
    const r = canvas.getBoundingClientRect(), s = active.stroke;
    const x = Math.round((e.clientX-r.left)*1024/r.width), y = Math.round((e.clientY-r.top)*1024/r.height);
    const i = s.p.length;
    if (i && Math.hypot(x-s.p[i-2],y-s.p[i-1]) < 2) return;
    s.p.push(x,y); line(s,i);
  }
  canvas.onpointerdown = e => {
    if (active || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    const stroke = { c:erasing ? '#f8fafc' : color.value, w:+weight.value*(erasing?3:1), p:[] };
    (current().ink ??= []).push(stroke);
    active = {id:e.pointerId,stroke}; move(e);
    undo.disabled = clear.disabled = png.disabled = false;
  };
  canvas.onpointermove = move;
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (active?.id !== e.pointerId) return;
    if (e.type === 'pointerup') move(e);
    active = null; changed();
  };
  const el = h('div.sketch',h('div.sk-tools',color,weight,pen),h('div.sk-pad',canvas),h('div.row',undo,clear,png));
  return { el, refresh };
}
