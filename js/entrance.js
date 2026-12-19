import { reduced } from './motion.js';

// Individual transform properties leave the positioning and live sensor
// transforms alone. The final frame is always the element's resting state.
const ease = 'cubic-bezier(.2,.78,.24,1)';
const moves = {
  lift: [{opacity:0,translate:'0 10px'}, {opacity:1,translate:'0 0'}],
  settle: [{opacity:.3,scale:'.88'}, {opacity:1,scale:'1'}],
  turn: [{rotate:'-24deg',opacity:.35},{rotate:'3deg',opacity:1,offset:.65},{rotate:'0deg'}],
  draw: [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],
  scan: [{clipPath:'inset(49% 0)'},{clipPath:'inset(0% 0)'}],
  slide: [{opacity:0,translate:'-12px 0'}, {opacity:1,translate:'0 0'}],
  signal: [{scale:'1 .28',opacity:.4},{scale:'1 1',opacity:1}],
  orbit: [{opacity:0,translate:'10px 6px',rotate:'8deg'}, {opacity:1,translate:'0 0',rotate:'0deg'}],
};
const groups = ['lift','settle','turn','signal','lift','scan','turn','slide','draw','lift','settle','orbit','orbit','slide','settle'];
function play(node,kind,delay,ms=420) {
  if (!node?.animate) return;
  node.animate(moves[kind],{duration:ms,delay,easing:ease,fill:'backwards'});
}
function series(root,selector,kind,delay,step,limit) {
  const nodes = root.querySelectorAll(selector);
  for (let i=0;i<Math.min(limit,nodes.length);i++) play(nodes[i],kind,delay+i*step,360);
  return nodes.length>0;
}

// Document lifetime only. Skipped visits never extend the cooldown.
const lastEntry = new Map();
export function claimEntrance(key, now = performance.now()) {
  if (reduced() || document.hidden) return false;
  const previous = lastEntry.get(key);
  if (previous !== undefined && now - previous < 30000) return false;
  lastEntry.set(key, now);
  return true;
}

export function revealCards(page,first) {
  if (!page || reduced() || document.hidden) return;
  const allowed = new Map();
  let order = 0;
  for (const block of page.blocks.values()) {
    const id = block.data.id;
    if (!allowed.has(id)) allowed.set(id,claimEntrance('card:'+id));
    if (!allowed.get(id)) continue;
    const root = block.face, delay = order++ * 32;
    if (first) play(block.bob,'lift',delay,400);
    if (block.inst?.enter) { block.inst.enter(); continue; }
    const group = groups[Number(id.slice(0,2))] || 'lift';
    if (series(root,'.cf-keys i','lift',delay+50,48,4)) continue;
    if (series(root,'.cf-items > *, .cf-zones > *, .cf-row','slide',delay+35,42,5)) continue;
    if (root.querySelector('.cf-count')) {
      play(root.querySelector('.cf-count'),'settle',delay+45);
      play(root.querySelector('.cf-bar'),'draw',delay+75,560);
    } else if (root.querySelector('.cf-ringbox')) {
      play(root.querySelector('.cf-ringbox'),'settle',delay+15,520);
      play(root.querySelector('.cf-ring'),'turn',delay+50,630);
    } else if (root.querySelector('.cf-note')) {
      play(root.querySelector('.cf-note'),'draw',delay+40,540);
    } else if (root.querySelector('.cf-preview')) {
      play(root.querySelector('.cf-preview svg, .cf-preview strong'),id==='05.04'?'scan':group,delay+60,510);
      play(root.querySelector('.cf-preview small'),'lift',delay+90);
    } else if (root.querySelector('.cf.still')) {
      play(root.querySelector('.cf-ic'),group,delay+50);
      play(root.querySelector('.cf-blurb'),'lift',delay+100);
    } else {
      play(root.querySelector('.cf-live'),group,delay+40,480);
    }
  }
}

// Full tool surfaces use a quieter entrance. Keep tappable controls in
// place and never trigger a tool action, permission prompt or measurement.
export function revealTool(body,id,allowed) {
  if (!allowed || reduced() || document.hidden || !body.animate) return;
  const group = groups[Number(id.slice(0,2))] || 'lift';
  const cards = [...body.children].filter(el => !el.hidden && el.matches('.card'));
  cards.slice(0,5).forEach((el,i) => play(el,i && group==='slide'?'slide':'lift',35+i*38,315));
  if (id==='01.05' || id==='01.06') return;
  if (id==='04.01') {
    series(body,'.kbd button','settle',90,8,30);
    return;
  }
  if (id==='02.03') {
    play(body.querySelector('.lv-dial'),'draw',80,550);
    play(body.querySelector('.lv-display'),'settle',60,430);
  } else {
    const visual = body.querySelector('.cv-wrap, .sw-dial, .knob, .rose, .qibla, .gy-dial, .readout, .screen, .tapbig');
    if (visual) play(visual,group,70,460);
    else series(body,'.field, .li, .out, .area',group==='draw'?'draw':'lift',75,32,5);
  }
  series(body,'.stat','lift',95,35,6);
}
