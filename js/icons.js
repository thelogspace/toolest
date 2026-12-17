// Line glyphs, 24×24, drawn for a 1.7 stroke. Category glyphs + interface icons.
import { TOOL_ICONS } from './toolicons.js';
const NS = 'http://www.w3.org/2000/svg';
const P = {
  // categories (by SYSTEMS key)
  time: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2.1"/>',
  measure: '<path d="M3.6 16.4a8.4 8.4 0 0 1 16.8 0"/><path d="M3.6 16.4h16.8M12 16.4l4.6-5.4"/><path d="M6.4 11.2l1.1 1M12 8v1.5"/>',
  sound: '<path d="M4 10.5v3M8 7.5v9M12 4.5v15M16 8.5v7M20 11v2"/>',
  calc: '<path d="M7.5 4.5v6M4.5 7.5h6M13.5 7.5h6M5 15l5 5M10 15l-5 5M13.5 16h6M13.5 19.5h6"/>',
  image: '<path d="M2.8 12s3.4-6.4 9.2-6.4 9.2 6.4 9.2 6.4-3.4 6.4-9.2 6.4S2.8 12 2.8 12z"/><circle cx="12" cy="12" r="3.1"/>',
  chance: '<rect x="4" y="4" width="16" height="16" rx="4.2"/><circle cx="8.6" cy="8.6" r=".7"/><circle cx="15.4" cy="15.4" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="15.4" cy="8.6" r=".7"/><circle cx="8.6" cy="15.4" r=".7"/>',
  device: '<rect x="7" y="7" width="10" height="10" rx="2.2"/><path d="M10 7V4M14 7V4M10 20v-3M14 20v-3M7 10H4M7 14H4M20 10h-3M20 14h-3"/>',
  text: '<path d="M4.5 6h15M4.5 10h15M4.5 14h15M4.5 18h9"/>',
  earth: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.5 2.6 3.8 5.5 3.8 8.6s-1.3 6-3.8 8.6M12 3.4C9.5 6 8.2 8.9 8.2 12s1.3 6 3.8 8.6"/>',
  lab: '<path d="M9.4 3.6h5.2M10.4 3.6v5.3l-5.3 9.3a1.8 1.8 0 0 0 1.6 2.7h10.6a1.8 1.8 0 0 0 1.6-2.7l-5.3-9.3V3.6"/><path d="M7.4 14.6h9.2"/>',
  sky: '<path d="M15.2 4.4a7.8 7.8 0 1 0 4.5 11.1A6.3 6.3 0 0 1 15.2 4.4z"/><path d="M19.2 3.4v3.4M17.5 5.1h3.4"/>',
  planets: '<circle cx="12" cy="12" r="5.4"/><path d="M6.7 13.9c-3 2.1-4.4 4-3.8 5 .9 1.5 6.3-.3 11.9-4.4S22.7 6.6 21.1 5.1c-.7-.7-2.6-.3-5 1"/>',
  make: '<path d="M4 6.6l1.6 1.6L8.4 5.4M4 12.6l1.6 1.6 2.8-2.8M4 18.6l1.6 1.6 2.8-2.8M11.4 7h8.6M11.4 13h8.6M11.4 19h8.6"/>',
  game: '<path d="M7.6 7.5h8.8a4.6 4.6 0 0 1 4.5 5.5l-.7 3.4a2.4 2.4 0 0 1-4.1 1.2L13.9 15.5h-3.8l-2.2 2.1a2.4 2.4 0 0 1-4.1-1.2l-.7-3.4a4.6 4.6 0 0 1 4.5-5.5z"/><path d="M7.8 10v3.6M6 11.8h3.6"/><circle cx="15.6" cy="10.9" r=".7" fill="currentColor"/><circle cx="17.6" cy="12.9" r=".7" fill="currentColor"/>',
  // interface
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6l4.6 4.6"/>',
  gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.8l1.6 2.3 2.7-.7.7 2.7 2.7.7-.7 2.7 2.3 1.5-2.3 1.6.7 2.7-2.7.7-.7 2.7-2.7-.7L12 21.2l-1.6-2.3-2.7.7-.7-2.7-2.7-.7.7-2.7L2.8 12l2.3-1.6-.7-2.7 2.7-.7.7-2.7 2.7.7z"/>',
  back: '<path d="M14.8 5.2L8 12l6.8 6.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M6 12h12"/>',
  check: '<path d="M5.4 12.6l4.2 4.2 9-9.6"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  edit: '<rect x="3.8" y="3.8" width="7" height="7" rx="1.8"/><rect x="13.2" y="3.8" width="7" height="7" rx="1.8"/><rect x="3.8" y="13.2" width="7" height="7" rx="1.8"/><path d="M16.7 13.6v6.2M13.6 16.7h6.2"/>',
  cube: '<path d="M12 3.2l7.6 4.4v8.8L12 20.8l-7.6-4.4V7.6z"/><path d="M4.4 7.6L12 12l7.6-4.4M12 12v8.8"/>',
  cubeFill: '<path d="M12 3.2l7.6 4.4v8.8L12 20.8l-7.6-4.4V7.6z" fill="currentColor" fill-opacity=".22"/><path d="M4.4 7.6L12 12l7.6-4.4M12 12v8.8"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.6h5v1.9M6.5 6.5l.9 13h9.2l.9-13M10.2 10v6.5M13.8 10v6.5"/>',
  shuffle: '<path d="M4 7h3.2l9.6 10H20M4 17h3.2l3-3.1m3.6-3.8l3-3.1H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  chart: '<path d="M4.5 19.5h15"/><path d="M7.5 16.5v-5M12 16.5V7M16.5 16.5v-8"/>',
  play: '<path d="M8 5.6v12.8a.6.6 0 0 0 .9.5l10-6.4a.6.6 0 0 0 0-1L8.9 5.1a.6.6 0 0 0-.9.5z"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4M12 7.7v.2"/>',
  list: '<path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5"/><circle cx="5" cy="6.5" r=".6"/><circle cx="5" cy="12" r=".6"/><circle cx="5" cy="17.5" r=".6"/>',
  net: '<path d="M4.5 9.8a10.6 10.6 0 0 1 15 0M7.3 12.8a6.6 6.6 0 0 1 9.4 0M10.1 15.8a2.6 2.6 0 0 1 3.8 0"/><circle cx="12" cy="18.6" r=".9" fill="currentColor"/>',
  shield: '<path d="M12 3.4l7 2.7v5.2c0 4.5-3 7.9-7 9.3-4-1.4-7-4.8-7-9.3V6.1z"/><path d="M9 12.2l2.2 2.2 4-4.4"/>',
  share: '<path d="M12 3.8v11M8.2 7.4L12 3.6l3.8 3.8"/><path d="M8 10.5H6.5A1.5 1.5 0 0 0 5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16"/>',
  flipPhone: '<rect x="8.2" y="4" width="7.6" height="16" rx="2"/><path d="M4 9.2a8.2 8.2 0 0 1 2.6-4.1M20 14.8a8.2 8.2 0 0 1-2.6 4.1M3.4 5.6l.6 3.6 3.5-.8M20.6 18.4l-.6-3.6-3.5.8"/>',
  // what a tool needs from the device (library badges, Settings › İzinler)
  cam: '<path d="M4 8.2h3l1.6-2.2h6.8L17 8.2h3v10.3H4z"/><circle cx="12" cy="13" r="3.3"/>',
  mic: '<rect x="9" y="3.6" width="6" height="10.4" rx="3"/><path d="M5.8 11.4a6.2 6.2 0 0 0 12.4 0M12 17.6v2.8"/>',
  pin: '<path d="M12 20.6s-6-5.6-6-10.4a6 6 0 0 1 12 0c0 4.8-6 10.4-6 10.4z"/><circle cx="12" cy="10.2" r="2.2"/>',
  motion: '<rect x="8" y="3.6" width="8" height="16.8" rx="2"/><path d="M4.6 8.4a8 8 0 0 0 0 7.2M19.4 8.4a8 8 0 0 1 0 7.2"/>',
  battery: '<rect x="3.6" y="7.6" width="15" height="8.8" rx="2"/><path d="M20.6 10.6v2.8M6.6 10.6v2.8M9.4 10.6v2.8"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.6-2-.4-1.4.6-2.6 2-2.6h1.6a3.3 3.3 0 0 0 3.3-3.3C20.5 7.6 16.7 3.5 12 3.5z"/><circle cx="7.8" cy="11.5" r=".8"/><circle cx="10.4" cy="7.6" r=".8"/><circle cx="15" cy="7.8" r=".8"/>',
};

export function icon(name, cls = '') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'ico' + (cls ? ' ' + cls : ''));
  s.innerHTML = P[name] || P.cube;
  return s;
}
// standalone SVG of a glyph (for drawing into a canvas)
export const glyphSvg = (name, color = '#000', size = 96) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${(P[name] || TOOL_ICONS[name] || P.cube).replace(/currentColor/g, color)}</svg>`;
export const glyphMarkup = name => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${P[name] || P.cube}</svg>`;
// a tool's own glyph (its category's if it has none)
export const toolMarkup = t => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${TOOL_ICONS[t.id] || P[t.sys.key] || P.cube}</svg>`;
