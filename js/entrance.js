import { reduced } from './motion.js';

// Individual transform properties leave the positioning and live sensor
// transforms alone. The final frame is always the element's resting state.
const ease = 'cubic-bezier(.2,.78,.24,1)';
const moves = {
  drop: [{translate:'0 -10px',opacity:.3},{translate:'0 1px',offset:.75},{translate:'0 0',opacity:1}],
  unfold: [{clipPath:'inset(0 50% 0 50%)'},{clipPath:'inset(0)'}],
  focus: [{clipPath:'circle(0% at center)'},{clipPath:'circle(75% at center)'}],
  pendulum: [{rotate:'-8deg'},{rotate:'4deg',offset:.45},{rotate:'-1deg',offset:.78},{rotate:'0deg'}],
  pulse: [{scale:'.93'},{scale:'1.025',offset:.38},{scale:'.99',offset:.7},{scale:'1'}],
  sweep: [{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],
  rise: [{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],
  swap: [{translate:'10px 0',opacity:.2},{translate:'0 0',opacity:1}],
  lift: [{opacity:0,translate:'0 10px'}, {opacity:1,translate:'0 0'}],
  settle: [{opacity:.3,scale:'.88'}, {opacity:1,scale:'1'}],
  turn: [{rotate:'-24deg',opacity:.35},{rotate:'3deg',opacity:1,offset:.65},{rotate:'0deg'}],
  draw: [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],
  scan: [{clipPath:'inset(49% 0)'},{clipPath:'inset(0% 0)'}],
  slide: [{opacity:0,translate:'-12px 0'}, {opacity:1,translate:'0 0'}],
  signal: [{scale:'1 .28',opacity:.4},{scale:'1 1',opacity:1}],
  orbit: [{opacity:0,translate:'10px 6px',rotate:'8deg'}, {opacity:1,translate:'0 0',rotate:'0deg'}],
};
// Main visual, secondary rows and duration (ms). Hub tabs inherit their tool.
const cues = {
  '01.01':'turn draw 480','01.02':'settle drop 500','01.03':'pulse lift 640','01.04':'slide sweep 450',
  '01.07':'rise slide 570','01.08':'unfold swap 440','01.09':'lift rise 410','01.10':'drop slide 440',
  '01.11':'signal drop 430','01.12':'draw lift 380','01.13':'sweep drop 610','01.14':'slide settle 410',
  '02.01':'draw slide 520','02.02':'turn unfold 510','02.03':'unfold settle 550','02.05':'focus draw 420',
  '02.06':'turn lift 630','02.08':'rise drop 500','02.09':'slide draw 480','02.10':'signal slide 510',
  '02.11':'pendulum unfold 660','02.12':'pulse unfold 550',
  '03.02':'signal rise 430','03.03':'draw signal 490','03.04':'pendulum lift 570','03.05':'turn signal 480',
  '03.06':'pulse draw 520','03.08':'scan signal 480','03.10':'unfold slide 450','03.11':'pulse settle 420',
  '04.01':'settle rise 350','04.03':'rise slide 380','04.06':'swap slide 440','04.07':'unfold draw 410',
  '04.08':'scan drop 420','04.10':'draw turn 530','04.11':'settle unfold 500','04.12':'draw sweep 450','04.13':'sweep slide 400',
  '05.01':'unfold lift 490','05.04':'scan draw 470','05.05':'focus settle 520','05.06':'pulse rise 480','05.08':'focus sweep 460',
  '06.01':'turn settle 460','06.03':'turn slide 600','06.09':'draw drop 370','06.11':'pulse swap 430',
  '07.04':'signal draw 560','07.07':'slide unfold 390','07.08':'focus pulse 580','07.10':'scan unfold 510',
  '07.12':'signal lift 450','07.13':'sweep settle 420',
  '08.01':'draw lift 460','08.02':'rise settle 440','08.04':'sweep draw 390','08.05':'unfold slide 430',
  '08.08':'swap draw 400','08.11':'signal sweep 460','08.12':'draw slide 410',
  '09.01':'focus drop 510','09.03':'draw swap 500','09.04':'rise lift 640','09.05':'orbit unfold 570',
  '09.06':'turn rise 530','09.10':'rise draw 490',
  '10.01':'pendulum settle 620','10.02':'focus lift 540','10.04':'pendulum slide 680','10.05':'pulse focus 400',
  '10.06':'scan rise 590','10.07':'drop sweep 460','10.08':'settle focus 610','10.09':'unfold settle 440',
  '10.11':'signal draw 500','10.13':'orbit pulse 650',
  '11.02':'focus orbit 620','12.01':'orbit slide 600','12.03':'unfold rise 520','12.08':'settle orbit 580','12.09':'sweep slide 540',
  '13.01':'pulse drop 380','13.02':'settle sweep 470','13.03':'lift signal 460','13.04':'slide lift 360',
  '13.05':'draw drop 460','13.06':'sweep unfold 480','13.07':'unfold sweep 400','13.08':'draw settle 390',
  '13.09':'scan slide 410','13.14':'sweep lift 460','13.13':'pulse rise 450','13.12':'rise draw 560',
  '14.01':'drop settle 410','14.02':'draw slide 470','14.03':'rise pulse 500','14.04':'orbit settle 470',
  '14.05':'drop lift 450','14.06':'unfold settle 430',
  pdfscan:'scan lift 510',pdfjoin:'slide drop 440',pdfimg:'focus lift 430',pdfpages:'sweep slide 400',
  shopping:'slide settle 390',csvjson:'swap sweep 450'
};
function cue(id,parent) {
  const [main,rows,ms]=(cues[id] || cues[parent] || 'lift slide 420').split(' ');
  return [main,rows,Number(ms)];
}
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
    // During a swipe keep previews opaque. One transform per face, no stagger or redraw.
    if (!first) {
      const [kind] = cue(id);
      const start = kind === 'drop' ? {translate:'0 -5px'}
        : kind === 'rise' ? {translate:'0 5px'}
        : kind === 'orbit' || kind === 'turn' ? {rotate:'-3deg'}
        : {scale:'.965'};
      block.face.animate?.([start, {translate:'0 0',rotate:'0deg',scale:'1'}],
        {id:'card-swipe', duration:240, easing:ease});
      continue;
    }
    const root = block.face, delay = order++ * 32;
    play(block.bob,'lift',delay,400);
    if (block.inst?.enter) { block.inst.enter(); continue; }
    const [group,rows,ms] = cue(id);
    const path = root.querySelector('.cf-preview path[pathLength]');
    if (path) {
      path.animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],
        {duration:ms+130,delay,easing:ease,fill:'backwards'});
      play(root.querySelector('.cf-preview small'),rows,delay+70,ms);
      continue;
    }
    if (series(root,'.cf-keys i','lift',delay+50,48,4)) continue;
    if (series(root,'.cf-items > *, .cf-zones > *, .cf-row',rows,delay+35,42,5)) continue;
    if (root.querySelector('.cf-count')) {
      play(root.querySelector('.cf-count'),'settle',delay+45);
      play(root.querySelector('.cf-bar'),'draw',delay+75,560);
    } else if (root.querySelector('.cf-ringbox')) {
      play(root.querySelector('.cf-ringbox'),'settle',delay+15,520);
      play(root.querySelector('.cf-ring'),'turn',delay+50,630);
    } else if (root.querySelector('.cf-note')) {
      play(root.querySelector('.cf-note'),'draw',delay+40,540);
    } else if (root.querySelector('.cf-preview')) {
      play(root.querySelector('.cf-preview svg, .cf-preview strong, .star-band'),group,delay+60,ms);
      play(root.querySelector('.cf-preview small'),rows,delay+90);
    } else if (root.querySelector('.cf.still')) {
      play(root.querySelector('.cf-ic'),group,delay+50);
      play(root.querySelector('.cf-blurb'),'lift',delay+100);
    } else {
      play(root.querySelector('.cf-live'),group,delay+40,ms);
    }
  }
}

// Full tool surfaces use a quieter entrance. Keep tappable controls in
// place and never trigger a tool action, permission prompt or measurement.
export function revealTool(body,id,allowed,parent) {
  if (!allowed || reduced() || document.hidden || !body.animate) return;
  const [group,rows,ms] = cue(id,parent);
  const cards = [...body.children].filter(el => !el.hidden && el.matches('.card'));
  cards.slice(0,5).forEach((el,i) => play(el,i ? rows : 'lift',35+i*38,315));
  if (id==='01.05' || id==='01.06') return;
  if (id==='04.01') {
    series(body,'.kbd button','settle',90,8,30);
    return;
  }
  if (id==='02.03') {
    play(body.querySelector('.lv-dial'),'draw',80,550);
    play(body.querySelector('.lv-display'),'settle',60,430);
  } else {
    const visual = [...body.querySelectorAll('.cv-wrap, .sw-dial, .knob, .rose, .qibla, .gy-dial, .readout, .screen, .tapbig, .pp-main, .qn-area, .area, canvas, .list, .grid, .field, .out')].find(el=>!el.closest('[hidden]'));
    if (visual) play(visual,group,70,ms);
    else if (cards[0]) play(cards[0],group,35,ms);
    else series(body,'.field, .li, .out, .area',group,75,32,5);
  }
  series(body,'.stat',rows,95,35,6);
}
