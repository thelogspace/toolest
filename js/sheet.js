// Bottom sheet. Drag the grabber/header with one finger: it follows, rubber-bands, and settles
// on a detent (half / tall / full) or closes, carrying the finger's velocity into the spring.
import { Spring, Velocity, rubber } from './motion.js';
import { fb } from './feedback.js';
import { icon } from './icons.js';

const div = (cls) => { const e = document.createElement('div'); e.className = cls; return e; };

import { tr } from './locale.js';
export function openSheet({ title = '', detent = 'half', cls = '', onClose, headerExtra = null } = {}) {
  const root = div('sheet-root ' + cls), scrim = div('scrim'), panel = div('sheet'), grab = div('grabber'), head = div('sheet-head'), body = div('sheet-body');
  const h2 = document.createElement('h2'); h2.textContent = tr(title);
  const close = document.createElement('button'); close.className = 'round-btn'; close.setAttribute('aria-label', tr('Kapat')); close.append(icon('close'));
  head.append(h2); if (headerExtra) head.append(headerExtra); head.append(close);
  panel.append(grab, head, body); root.append(scrim, panel);
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', tr(title));
  // A sheet opened on pointerup can receive the same touch's synthesized
  // click. Only accept touch clicks whose press began inside this sheet.
  let pressed = false, forwarded = null;
  root.addEventListener('pointerdown', () => { pressed = true; }, true);
  root.addEventListener('click', e => {
    // A label forwards the same touch to its control as a second click.
    const control = forwarded;
    forwarded = null;
    if (!pressed && e.pointerType === 'touch' && e.target !== control) {
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (pressed) {
      forwarded = e.target.closest('label')?.control;
      if (forwarded) setTimeout(()=>{ forwarded = null; },0);
    }
    pressed = false;
  }, true);
  const previousFocus=document.activeElement;
  panel.setAttribute('aria-modal','true');
  panel.tabIndex=-1;
  document.body.append(root);
  if(previousFocus?.matches(':focus-visible') && !previousFocus.matches('input,textarea'))panel.focus({preventScroll:true});
  panel.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const items=Array.from(panel.querySelectorAll('button,a[href],input,textarea,select,summary,[tabindex="0"]'))
      .filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length);
    const first=items[0],last=items.at(-1);
    if(!first)return;
    if(event.shiftKey && (document.activeElement===first||document.activeElement===panel)){
      event.preventDefault();last.focus();
    } else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });

  const H = () => innerHeight;
  const top = () => Math.max(10, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0) + 10;
  const stops = () => ({ full: 0, tall: Math.round((H() - top()) * .12), half: Math.round((H() - top()) * .42) });
  let state = detent, closing = false;
  // at the half detent the panel's lower part is off-screen: pad the scroll body by that much
  const setOff = () => panel.style.setProperty('--off', stops()[state] + 'px');
  const y = new Spring(H(), { kind: 'sheet', precision: .3, onUpdate: v => {
    panel.style.transform = `translate3d(0, ${v}px, 0)`;
    scrim.style.opacity = Math.max(0, Math.min(1, 1 - v / (H() * .55)));
  } });
  y.set(H());
  setOff();
  const opened = new Promise(r => requestAnimationFrame(() => y.to(stops()[state]).then(r)));
  fb.lift();

  async function dismiss(v = 0) {
    if (closing) return; closing = true;
    root.classList.add('closing'); removeEventListener('resize', onResize);
    await y.to(H() + 40, { v, kind: 'sheet' });
    const restore=root.contains(document.activeElement);
    root.remove(); if(restore && previousFocus?.isConnected && previousFocus.matches('button,a,[tabindex]'))previousFocus.focus({preventScroll:true});
    onClose && onClose();
  }
  const api = { el: root, panel, body, head, opened, get state() { return state; }, close: () => (api.onRequestClose ? api.onRequestClose() : dismiss()), dismiss, setDetent(d) { state = d; setOff(); y.to(stops()[d]); } };
  scrim.addEventListener('click', () => api.close());
  close.addEventListener('click', () => { fb.select(); if(api.onCloseButton)api.onCloseButton(); else api.close(); });

  // drag on grabber/header
  let g = null; const vel = new Velocity();
  const startDrag = e => { if (e.target.closest('button, input, select, textarea, .swatches, .scrub, .seg')) return; g = { y0: e.clientY, base: y.value }; vel.reset(); vel.add(0, e.clientY); y.stop(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} };
  for (const el of [grab, head]) {
    el.addEventListener('pointerdown', startDrag);
    el.addEventListener('pointermove', e => { if (!g) return; vel.add(0, e.clientY); let v = g.base + (e.clientY - g.y0); if (v < 0) v = rubber(v, 80); y.set(v); });
    const end = () => { if (!g) return; g = null; const v = vel.get()[1], s = stops(), cur = y.value, proj = cur + v * .2;
      if (proj > s.half + (H() - s.half) * .35 || (v > 900 && cur > s.full + 20)) { dismiss(v); api.onRequestClose && api.onRequestClose(); return; }
      state = ['full', 'tall', 'half'].reduce((a, k) => Math.abs(proj - s[k]) < Math.abs(proj - s[a]) ? k : a, 'full');
      setOff(); y.to(s[state], { v }); fb.tick(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  const onResize = () => { if (!closing) { setOff(); y.set(stops()[state]); } };
  addEventListener('resize', onResize);
  return api;
}
