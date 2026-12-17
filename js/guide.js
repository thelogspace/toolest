// First-run guide, three steps: what Toolest is; which kind of use (it fills the first cube page from a
// template); then the real screen, with one cube to tap. The other gestures are not taught up front: each is
// shown once, as a one-line hint, when it is first useful (main.js › nextHint).
// Opened again from Settings › Rehberi göster (then the template step only offers, it is not required).
import { h, css } from './ui.js';
import { fb } from './feedback.js';
import { toolById } from './registry.js';
import { toolMarkup } from './icons.js';

const STEPS = [
  { k: 'hello', t: 'Toolest’e hoş geldin', p: 'The Best Toolset. Kendi araç ekranını kur: {n} araç tek yerde. Hesap gerekmez, internetsiz de çalışır.' },
  { k: 'pick', t: 'En çok neye lazım?', p: 'İlk küp sayfan buna göre dolar. Sonra istediğin gibi değiştirirsin.' },
  { k: 'tap', t: 'Şimdi bir küpe dokun', p: 'Her küp bir araçtır; dokununca açılır. Öteki hareketleri sırası gelince tek satırla göstereceğim.' },
];
css('guide', `
.guide { position: fixed; inset: 0; z-index: 80; background: var(--bg); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; padding: calc(var(--safe-t) + 10px) calc(var(--safe-r) + 20px) calc(var(--safe-b) + 18px) calc(var(--safe-l) + 20px); animation: fadeIn .35s var(--ease); touch-action: pan-y; }
.guide.out { animation: gdOut .32s var(--ease) forwards; }
@keyframes gdOut { to { opacity: 0; transform: scale(1.03); } }
.gd-top { display: flex; justify-content: space-between; align-items: center; min-height: 44px; }
.gd-dots { display: flex; gap: 7px; }
.gd-dots i { width: 7px; height: 7px; border-radius: 4px; background: var(--fill); transition: width .3s var(--ease), background .3s; }
.gd-dots i.on { width: 22px; background: var(--accent); }
.gd-skip { border: 0; background: none; color: var(--muted); font-size: 16px; padding: 10px 4px; }
.gd-body { display: grid; grid-template-rows: minmax(0, 1fr) auto; height: 100%; align-items: center; justify-items: center; text-align: center; max-width: 520px; width: 100%; margin: 0 auto; min-height: 0; }
.gd-copy { animation: rise .45s var(--ease) both; }
.gd-copy h2 { margin: 0 0 10px; font-size: clamp(26px, 7vw, 34px); letter-spacing: -.03em; }
.gd-copy p { margin: 0; color: var(--muted); font-size: 17px; line-height: 1.45; }
.gd-foot { display: grid; gap: 10px; max-width: 520px; width: 100%; margin: 0 auto; }
.gd-foot .btn { min-height: 56px; border-radius: 18px; font-size: 18px; }
/* the phone */
.gd-phone { position: relative; height: min(calc(100% - 40px), 400px); max-width: 60vw; aspect-ratio: 9 / 18.5; border-radius: 30px; background: #0b0b0e; box-shadow: 0 0 0 7px #26262b, 0 0 0 8px #3a3a40, 0 30px 60px rgba(0,0,0,.45); overflow: hidden; margin: 14px 0 26px; align-self: center; }
.gd-scr { position: absolute; inset: 12% 9% 9%; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, 1fr); gap: 7%; }
.gd-scr b { border-radius: 22%; background: linear-gradient(160deg, color-mix(in srgb, var(--c) 70%, #fff 0%), color-mix(in srgb, var(--c) 55%, #000)); box-shadow: 0 3px 0 color-mix(in srgb, var(--c) 40%, #000); }
.gd-hand { position: absolute; width: 22%; aspect-ratio: 1; border-radius: 50%; background: rgba(255,255,255,.85); box-shadow: 0 0 0 6px rgba(255,255,255,.18); left: 30%; top: 40%; opacity: 0; }
.gd-logo { position: absolute; inset: 0; display: grid; place-items: center; }
.gd-logo img { width: 58%; filter: drop-shadow(0 14px 24px rgba(10,132,255,.35)); animation: gdFloat 3s ease-in-out infinite alternate; }
@keyframes gdFloat { from { transform: translateY(-4px); } to { transform: translateY(4px); } }
.gd-phone[data-k="hello"] .gd-scr { opacity: 0; }
.gd-phone[data-k="tap"] .gd-hand { animation: gdTap 2.2s var(--ease) infinite; left: 18%; top: 25%; }
.gd-phone[data-k="tap"] .gd-scr b:first-child { animation: gdPress 2.2s var(--ease) infinite; }
@keyframes gdTap { 0%, 15% { opacity: 0; transform: scale(1.4); } 30% { opacity: 1; transform: scale(1); } 45% { opacity: 1; transform: scale(.85); } 60%, 100% { opacity: 0; transform: scale(1); } }
@keyframes gdPress { 0%, 35% { transform: none; } 45% { transform: translateY(6%) scale(.94); } 60%, 100% { transform: none; } }
.gd-phone[data-k="swipe"] .gd-hand { animation: gdSwipe 2.4s var(--ease) infinite; }
.gd-phone[data-k="swipe"] .gd-scr { animation: gdTurn 2.4s var(--ease) infinite; transform-origin: 50% 50% -60px; }
@keyframes gdSwipe { 0%, 10% { opacity: 0; left: 62%; } 20% { opacity: 1; left: 62%; } 55% { opacity: 1; left: 12%; } 65%, 100% { opacity: 0; left: 12%; } }
@keyframes gdTurn { 0%, 22% { transform: perspective(300px) rotateY(0); } 55% { transform: perspective(300px) rotateY(-28deg); opacity: .4; } 56% { transform: perspective(300px) rotateY(28deg); opacity: .4; } 80%, 100% { transform: perspective(300px) rotateY(0); opacity: 1; } }
.gd-phone[data-k="pull"] .gd-hand { animation: gdPull 2.4s var(--ease) infinite; left: 39%; }
.gd-phone[data-k="pull"] .gd-scr { animation: gdDrop 2.4s var(--ease) infinite; }
@keyframes gdPull { 0%, 10% { opacity: 0; top: 12%; } 20% { opacity: 1; top: 12%; } 60% { opacity: 1; top: 45%; } 70%, 100% { opacity: 0; top: 45%; } }
@keyframes gdDrop { 0%, 20% { transform: none; } 60% { transform: translateY(14%); } 75%, 100% { transform: none; } }
.gd-phone[data-k="hold"] .gd-hand { animation: gdHold 2.6s var(--ease) infinite; left: 64%; top: 46%; }
.gd-phone[data-k="hold"] .gd-scr b { animation: gdJiggle 2.6s ease-in-out infinite; }
@keyframes gdHold { 0%, 10% { opacity: 0; transform: scale(1.4); } 22%, 62% { opacity: 1; transform: scale(.9); box-shadow: 0 0 0 14px rgba(255,255,255,.12); } 75%, 100% { opacity: 0; } }
@keyframes gdJiggle { 0%, 55% { transform: none; } 62% { transform: rotate(-3deg); } 70% { transform: rotate(3deg); } 78% { transform: rotate(-2deg); } 86%, 100% { transform: none; } }
.gd-phone[data-k="back"] .gd-scr { opacity: 0; }
.gd-phone[data-k="tap"] .gd-scr b:not(:first-child) { opacity: .55; }
.gd-tool { position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 30%, #16161a), #0e0e12); border-radius: inherit; opacity: 0; }
.gd-phone[data-k="back"] .gd-tool { opacity: 1; animation: gdBack 2.6s var(--ease) infinite; }
.gd-tool i { position: absolute; left: 12%; right: 12%; height: 5%; border-radius: 6px; background: rgba(255,255,255,.14); }
.gd-tool i:nth-child(1) { top: 14%; width: 46%; } .gd-tool i:nth-child(2) { top: 26%; } .gd-tool i:nth-child(3) { top: 34%; } .gd-tool i:nth-child(4) { bottom: 8%; height: 9%; background: var(--accent); }
.gd-phone[data-k="back"] .gd-hand { animation: gdSwipeR 2.6s var(--ease) infinite; top: 50%; }
@keyframes gdBack { 0%, 22% { transform: none; } 60% { transform: translateX(46%) scale(.7); opacity: 0; } 61%, 80% { transform: none; opacity: 0; } 100% { opacity: 1; } }
@keyframes gdSwipeR { 0%, 10% { opacity: 0; left: 18%; } 20% { opacity: 1; left: 18%; } 58% { opacity: 1; left: 62%; } 68%, 100% { opacity: 0; left: 62%; } }
/* step 2: the four templates */
.gd-picks { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; align-self: center; margin: 10px 0 18px; }
.gd-pick { display: grid; gap: 8px; justify-items: start; text-align: left; padding: 14px; border-radius: 20px; border: 0; background: var(--surface2, #1c1c1f); box-shadow: inset 0 0 0 1.5px transparent; transition: box-shadow .2s, transform var(--pop-ms) var(--pop); }
.gd-pick:active { transform: scale(.97); }
.gd-pick[aria-checked="true"] { box-shadow: inset 0 0 0 2.5px var(--accent); }
.gd-pick b { font-size: 17px; } .gd-pick small { color: var(--muted); font-size: 13px; line-height: 1.3; }
.gd-ics { display: grid; grid-template-columns: repeat(4, 22px); gap: 6px; min-height: 50px; align-content: start; }
.gd-ics span { width: 22px; height: 22px; color: var(--c); } .gd-ics .ico { width: 22px; height: 22px; stroke-width: 1.9; }
.gd-phone[data-k="pick"] { display: none; }
@media (max-height: 640px) { .gd-pick { padding: 10px 12px; } .gd-ics { min-height: 0; } }
@media (prefers-reduced-motion: reduce) { .gd-phone * { animation: none !important; } .gd-hand { opacity: 1; } }
@media (orientation: landscape) and (max-height: 560px) { .gd-body { grid-template-columns: auto 1fr; grid-template-rows: 1fr; gap: 28px; text-align: left; max-width: 760px; } .gd-phone { height: min(calc(100% - 10px), 300px); margin: 0; } }
@media (orientation: landscape) and (max-height: 560px) { .gd-ics { display: none; } .gd-pick { padding: 10px 14px; gap: 2px; } .gd-picks { margin: 0; } .gd-foot { grid-template-columns: auto 1fr; max-width: 760px; } .gd-foot .btn { min-height: 48px; } .gd-foot .btn.ghost { order: -1; } }
`);

const COLORS = ['#5AC8FA', '#FFD60A', '#FF375F', '#0A84FF', '#BF5AF2', '#FF9F0A', '#63E6BE', '#30D158'];

// templates: [{ k, name, desc, ids }]; pick: the key chosen first (null: none yet). onPick(k) applies it at
// once (the real screen fills behind the guide). onDone(skipped) ends it.
// optional: opened again from Settings, so the template step can be passed without choosing (the board stays).
export function openGuide({ onDone, onPick, count, templates = [], pick = null, optional = false } = {}) {
  let i = 0, x0 = null, chosen = pick;
  const dots = h('div.gd-dots', STEPS.map(() => h('i')));
  const skip = h('button.gd-skip', { type: 'button' }, 'Geç');
  const phone = h('div.gd-phone', { 'aria-hidden': 'true' },
    h('div.gd-scr', COLORS.map(c => h('b', { style: { '--c': c } }))),
    h('div.gd-tool', h('i'), h('i'), h('i'), h('i')),
    h('div.gd-logo', h('img', { src: 'assets/icon.svg', alt: '' })),
    h('div.gd-hand'));
  const picks = h('div.gd-picks', { role: 'radiogroup', 'aria-label': 'Kullanım şekli' }, templates.map(t => h('button.gd-pick', { type: 'button', role: 'radio', 'aria-checked': String(t.k === chosen), 'data-k': t.k, onclick: () => choose(t.k) },
    h('div.gd-ics', { 'aria-hidden': 'true' }, t.ids.slice(0, 8).map(id => { const tl = toolById[id.split(':')[0]]; return tl ? h('span', { style: { '--c': tl.sys.color }, html: toolMarkup(tl) }) : null; })),
    h('b', t.name), h('small', t.desc))));
  const copy = h('div.gd-copy');
  const next = h('button.btn.primary.big', { type: 'button' });
  const prev = h('button.btn.ghost', { type: 'button' }, 'Geri');
  const body = h('div.gd-body', phone, copy);
  const el = h('div.guide', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Toolest rehberi' },
    h('div.gd-top', dots, skip), body, h('div.gd-foot', next, prev));
  function choose(k) {
    chosen = k; fb.tick();
    picks.querySelectorAll('.gd-pick').forEach(b => b.setAttribute('aria-checked', String(b.dataset.k === k)));
    onPick && onPick(k); sync();
  }
  const sync = () => { next.disabled = STEPS[i].k === 'pick' && !chosen && !optional; };
  const show = () => {
    const s = STEPS[i];
    phone.dataset.k = s.k; phone.querySelector('.gd-logo').style.opacity = s.k === 'hello' ? 1 : 0;
    // restart the animations for the new step
    phone.querySelectorAll('*').forEach(n => { n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; });
    copy.replaceChildren(h('h2', s.t), h('p', s.k === 'pick' && optional ? 'İstersen küp sayfaların bir şablonla yeniden dolar; seçmezsen düzenin aynen kalır.' : s.p.replace('{n}', count || 'Yüzlerce'))); copy.style.animation = 'none'; void copy.offsetWidth; copy.style.animation = '';
    if (s.k === 'pick') body.replaceChildren(picks, copy); else body.replaceChildren(phone, copy);
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    next.textContent = s.k === 'hello' ? 'Başla' : s.k === 'pick' ? 'Devam' : 'Ekrana geç';
    prev.style.visibility = i ? 'visible' : 'hidden';
    sync();
  };
  const close = (skipped = false) => { el.classList.add('out'); setTimeout(() => el.remove(), 320); onDone && onDone(skipped); };
  const go = d => { const n = i + d; if (n < 0 || next.disabled && d > 0) return; if (n >= STEPS.length) { fb.thock(); return close(); } i = n; fb.tick(); show(); };
  next.onclick = () => go(1); prev.onclick = () => go(-1); skip.onclick = () => { fb.select(); close(true); };
  el.addEventListener('pointerdown', e => { x0 = e.target.closest('.gd-pick') ? null : e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); });
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight' && !e.target.closest('.gd-picks')) go(1); else if (e.key === 'ArrowLeft' && !e.target.closest('.gd-picks')) go(-1); else if (e.key === 'Escape') close(true); });
  document.body.append(el); show(); next.focus();
  return { close };
}
