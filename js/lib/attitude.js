// Attitude indicator (artificial horizon), as in a cockpit: sky and ground move behind a fixed aircraft symbol.
// Pitch moves the horizon up and down (K px per degree), roll turns it; the roll pointer runs on a scale at the top.
// Used by the gyroscope tool (02.11) and its cube face (lite: fewer marks, no numbers).
const NS = 'http://www.w3.org/2000/svg';
const K = 2.1;   // px per degree of pitch in the 200×200 view: ±40° fits inside the dial

export function attitude({ lite = false } = {}) {
  let ladder = '';
  if (!lite) for (let p = -80; p <= 80; p += 5) {
    if (!p) continue; const y = -p * K, w = p % 10 ? 9 : 22;
    ladder += `<line x1="${-w}" x2="${w}" y1="${y}" y2="${y}" class="lad${p % 10 ? '' : ' big'}"/>`;
    if (!(p % 10)) ladder += `<text x="${-w - 5}" y="${y + 3}" class="lt" text-anchor="end">${Math.abs(p)}</text><text x="${w + 5}" y="${y + 3}" class="lt">${Math.abs(p)}</text>`;
  } else for (const p of [-20, -10, 10, 20]) ladder += `<line x1="-16" x2="16" y1="${-p * K}" y2="${-p * K}" class="lad big"/>`;
  let scale = '';
  for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    if (lite && Math.abs(a) % 30 && a) continue;
    const r = a * Math.PI / 180, big = !(a % 30), r0 = 84, r1 = big ? 75 : 79;
    scale += a ? `<line x1="${Math.sin(r) * r0}" y1="${-Math.cos(r) * r0}" x2="${Math.sin(r) * r1}" y2="${-Math.cos(r) * r1}" class="rs${big ? ' big' : ''}"/>` : '<path d="M0 -76 -4.5 -84H4.5z" class="rz"/>';
  }
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200'); svg.setAttribute('class', 'att' + (lite ? ' lite' : '')); svg.setAttribute('aria-hidden', 'true');
  const id = 'attc' + Math.random().toString(36).slice(2, 8);
  svg.innerHTML = `<defs><clipPath id="${id}"><circle r="90"/></clipPath>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk0"/><stop offset="1" class="sk1"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gr0"/><stop offset="1" class="gr1"/></linearGradient></defs>
    <g clip-path="url(#${id})"><g class="world">
      <rect x="-400" y="-500" width="800" height="500" fill="url(#${id}s)"/><rect x="-400" y="0" width="800" height="500" fill="url(#${id}g)"/>
      <line x1="-400" x2="400" y1="0" y2="0" class="hz"/>${ladder}</g></g>
    <circle r="90" class="bezel"/>${scale}
    <g class="rollp"><path d="M0 -74 -5 -66H5z" class="rp"/></g>
    <g class="plane"><path d="M-56 0H-20L-12 9M56 0H20L12 9"/><circle r="3.2"/></g>`;
  const world = svg.querySelector('.world'), rollp = svg.querySelector('.rollp');
  return {
    el: svg,
    // pitch: nose up +, roll: right wing down + (degrees)
    set(pitch, roll) {
      const p = Math.max(-90, Math.min(90, pitch));
      world.setAttribute('transform', `rotate(${(-roll).toFixed(2)}) translate(0 ${(p * K).toFixed(2)})`);
      rollp.setAttribute('transform', `rotate(${(-roll).toFixed(2)})`);
    },
  };
}
