// Split-flap renderer shared by the home card and the clock. A digit has
// two resting halves and two transient leaves. Only changed digits move.
import { reduced } from './motion.js';

const pad = n => String(n).padStart(2,'0');
export function flapClock(host, options) {
  const strip = document.createElement('div');
  strip.className = 'flap-strip';
  strip.setAttribute('role','img');
  host.append(strip);
  let cells = [], timer = 0;
  function build(count) {
    strip.classList.toggle('seconds',count === 6);
    strip.replaceChildren();
    cells = Array.from({length:count}, (_,i) => {
      if (i && !(i%2)) {
        const sep = document.createElement('i');
        sep.textContent = ':';
        strip.append(sep);
      }
      const el = document.createElement('span');
      el.className = 'flap';
      el.innerHTML = '<b></b><b></b><b></b><b></b>';
      strip.append(el);
      return {el,value:''};
    });
  }
  function digit(cell,value,duration) {
    if (cell.value === value) return;
    const [top,bottom,old,next] = cell.el.children;
    for (const anim of cell.el.getAnimations({subtree:true})) anim.cancel();
    top.textContent = bottom.textContent = next.textContent = value;
    old.textContent = cell.value;
    if (duration && cell.value && !reduced() && !document.hidden) {
      // Keep the old bottom in place until the new leaf covers it.
      bottom.textContent = cell.value;
      old.animate([{transform:'scaleY(1)'},{transform:'scaleY(0)'}],
        {duration:duration/2,easing:'ease-in'});
      const lower = next.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],
        {delay:duration/2,duration:duration/2,easing:'ease-out'});
      lower.onfinish = () => { if (cell.value === value) bottom.textContent = value; };
    }
    cell.value = value;
  }
  function paint(steps = 0, duration = 290) {
    const now = new Date(), {seconds,h24} = options();
    const parts = [pad(h24 ? now.getHours() : now.getHours()%12 || 12),pad(now.getMinutes())];
    if (seconds) parts.push(pad(now.getSeconds()));
    const time = parts.join('');
    if (cells.length !== time.length) build(time.length);
    strip.setAttribute('aria-label',parts.join(':'));
    cells.forEach((c,i) => {
      const offset = Math.max(0,steps - Math.floor((time.length-1-i)/2));
      digit(c,String((Number(time[i])+10-offset)%10),duration);
    });
  }
  function enter() {
    clearTimeout(timer);
    timer = 0;
    if (reduced() || document.hidden) return paint(0,0);
    let steps = 5;
    const advance = () => {
      paint(steps,steps === 5 ? 0 : 102);
      timer = steps-- > 0 ? setTimeout(advance,125) : 0;
    };
    advance();
  }
  paint(0,0);
  return {enter, update() { if (!timer) paint(); }, cleanup() { clearTimeout(timer); }};
}
