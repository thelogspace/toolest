// Result sharing: a tool's result drawn as an image card (1080×1350) with the LogSpace signature,
// handed to the phone's own share sheet, or downloaded where sharing files isn't possible.
// The data comes from the tool itself (ctx.share) or, by default, from what the tool shows:
// its big readouts, its stat rows and its main canvas. Nothing is made up.
import { glyphSvg } from './icons.js';
import { APP_NAME, SLOGAN } from './version.js';
import { download, toast } from './ui.js';

const W = 1080, H = 1350;
const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const txt = el => (el && (el.getAttribute('aria-label') || el.textContent) || '').replace(/\s+/g, ' ').trim();

// What a tool shows, read from its page. Hidden things and empty dashes are skipped.
export function collect(body) {
  const vis = el => el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
  const out = { value: '', unit: '', sub: '', rows: [], image: null };
  const big = [...body.querySelectorAll('.readout, .big-count, .hg-time, .sw-time, .big-time, .cd-time')].find(vis);
  if (big) {
    if (big.classList.contains('readout')) { out.value = txt(big.querySelector('.ro-v')); out.unit = txt(big.querySelector('.ro-u')); }
    else out.value = txt(big);
    const sub = big.parentElement && big.parentElement.querySelector('.hg-sub, .sub, .ro-sub');
    if (sub && vis(sub)) out.sub = txt(sub);
  }
  for (const s of body.querySelectorAll('.stat')) {
    if (!vis(s) || out.rows.length >= 6) continue;
    const k = txt(s.querySelector('.stat-l')), v = txt(s.querySelector('.stat-v'));
    if (k && v && v !== '—') out.rows.push([k, v]);
  }
  const cv = [...body.querySelectorAll('canvas')].filter(vis).sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (cv && cv.width > 80 && cv.height > 80) out.image = cv;
  if (out.value === '—') out.value = '';
  return out;
}
export const hasContent = d => !!(d && (d.value || d.rows.length || d.image));

function wrapLines(g, text, maxW, maxLines) {
  const words = String(text).split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; if (lines.length === maxLines) break; } else line = t; }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}
function fitFont(g, text, weight, max, min, maxW, family) {
  let s = max; for (; s > min; s -= 4) { g.font = `${weight} ${s}px ${family}`; if (g.measureText(text).width <= maxW) break; }
  return s;
}

export async function renderCard({ tool, color, data, light = false }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), cs = getComputedStyle(document.documentElement);
  const font = cs.getPropertyValue('--font') || 'system-ui, sans-serif', mono = cs.getPropertyValue('--mono') || 'monospace';
  const ink = light ? '#111114' : '#f5f5f7', muted = light ? 'rgba(17,17,20,.62)' : 'rgba(235,235,245,.66)', line = light ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.1)';
  // background: the tool's colour as a soft light over a quiet base
  g.fillStyle = light ? '#f2f2f7' : '#0b0b0e'; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * .15, H * .05, 0, W * .15, H * .05, W * 1.05);
  glow.addColorStop(0, color + (light ? '40' : '55')); glow.addColorStop(1, color + '00'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const pad = 84;
  // header: tool glyph on a keycap, tool name, category
  const kx = pad, ky = pad, ks = 112;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(kx, ky + 10, ks, ks, 30); g.fill();
  g.fillStyle = color; g.beginPath(); g.roundRect(kx, ky, ks, ks, 30); g.fill();
  try { const gi = await img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(glyphSvg(tool.id, '#0b0b0f', 96))); g.drawImage(gi, kx + 8, ky + 8, 96, 96); } catch {}
  g.fillStyle = ink; g.font = `800 ${fitFont(g, tool.name, 800, 64, 36, W - pad * 2 - ks - 36, font)}px ${font}`; g.textBaseline = 'alphabetic';
  g.fillText(tool.name, kx + ks + 36, ky + 64);
  g.fillStyle = muted; g.font = `600 30px ${font}`; g.fillText(tool.sys.name.toLocaleUpperCase('tr'), kx + ks + 36, ky + 108);
  let y = ky + ks + 70;
  // the main value
  if (data.value) {
    const vs = fitFont(g, data.value + (data.unit ? ' ' + data.unit : ''), 700, 190, 60, W - pad * 2, mono);
    g.font = `700 ${vs}px ${mono}`; g.fillStyle = ink; y += vs * .92; g.fillText(data.value, pad, y);
    if (data.unit) { const vw = g.measureText(data.value + ' ').width; g.font = `600 ${Math.round(vs * .36)}px ${font}`; g.fillStyle = muted; g.fillText(data.unit, pad + vw, y); }
    y += 26;
  }
  if (data.sub) { g.font = `500 34px ${font}`; g.fillStyle = muted; for (const l of wrapLines(g, data.sub, W - pad * 2, 2)) { y += 46; g.fillText(l, pad, y); } y += 10; }
  // the picture (canvas) if there is one, fitted into the free band
  const footY = H - 210, rowsH = Math.min(data.rows.length, 6) * 72;
  if (data.image) {
    const top = y + 30, room = footY - rowsH - 40 - top;
    if (room > 180) {
      const r = Math.min((W - pad * 2) / data.image.width, room / data.image.height), iw = data.image.width * r, ih = data.image.height * r, ix = (W - iw) / 2;
      g.save(); g.beginPath(); g.roundRect(ix, top, iw, ih, 34); g.clip(); g.fillStyle = cs.getPropertyValue('--bg').trim() || '#050507'; g.fillRect(ix, top, iw, ih); g.drawImage(data.image, ix, top, iw, ih); g.restore();
      y = top + ih + 20;
    }
  }
  // the rows
  if (data.rows.length) {
    let ry = Math.max(y + 20, footY - rowsH - 30);
    for (const [k, v] of data.rows.slice(0, 6)) {
      g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.moveTo(pad, ry); g.lineTo(W - pad, ry); g.stroke();
      g.font = `500 32px ${font}`; g.fillStyle = muted; g.textAlign = 'left'; g.fillText(k.slice(0, 32), pad, ry + 48);
      g.font = `700 34px ${mono}`; g.fillStyle = ink; g.textAlign = 'right'; g.fillText(v.slice(0, 26), W - pad, ry + 48); g.textAlign = 'left';
      ry += 72;
    }
  }
  // footer: when, the app, and the LogSpace signature
  g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.moveTo(pad, footY + 20); g.lineTo(W - pad, footY + 20); g.stroke();
  const when = new Date().toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  // name and slogan on one line; the date and time below, faint and unweighted
  let logo = null; try { logo = await img(light ? 'assets/brand/logspace-on-light.svg' : 'assets/brand/logspace-on-dark.svg'); } catch {}
  const lh = 92, lw = logo ? lh * logo.width / logo.height : 170, room = W - pad * 2 - lw - 32;
  let ns = 36; const line1 = () => { g.font = `700 ${ns}px ${font}`; const a = g.measureText(APP_NAME + '  ').width; g.font = `500 ${Math.round(ns * .8)}px ${font}`; return a + g.measureText(SLOGAN).width; };
  while (ns > 24 && line1() > room) ns -= 2;
  g.font = `700 ${ns}px ${font}`; g.fillStyle = ink; g.fillText(APP_NAME, pad, footY + 96);
  const nw = g.measureText(APP_NAME + '  ').width;
  g.font = `500 ${Math.round(ns * .8)}px ${font}`; g.fillStyle = muted; g.fillText(SLOGAN, pad + nw, footY + 96);
  g.font = `400 26px ${font}`; g.fillStyle = light ? 'rgba(17,17,20,.4)' : 'rgba(235,235,245,.38)'; g.fillText(when, pad, footY + 138);
  if (logo) g.drawImage(logo, W - pad - lw, footY + 58, lw, lh);
  else { g.font = `700 32px ${font}`; g.textAlign = 'right'; g.fillStyle = ink; g.fillText('LogSpace', W - pad, footY + 110); g.textAlign = 'left'; }
  return c;
}

// Share the card through the device's share sheet; fall back to a download.
export async function shareCard(opts, canvas = null) {
  const c = canvas || await renderCard(opts);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return shareFile(new File([blob], `${fileBase(opts.tool)}.png`, { type: 'image/png' }), `${opts.tool.name} · ${APP_NAME}`);
}

// ——— the same result as text: one contract for every tool (copy, .txt, .csv) ———
// The text says what the card says: the tool, the main value, the stat rows, when, and Toolest.
const stamp = (d = new Date()) => d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const p2 = n => String(n).padStart(2, '0');
export const fileBase = (tool, d = new Date()) => `toolest-${tool.id}-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`;
export function resultText(tool, d, when = new Date()) {
  const L = [tool.name];
  if (d.value) L.push([d.value, d.unit].filter(Boolean).join(' '));
  if (d.sub) L.push(d.sub);
  for (const [k, v] of d.rows) L.push(`${k}: ${v}`);
  L.push('', `${APP_NAME} · ${stamp(when)}`);
  return L.join('\n');
}
// Semicolon separated with a BOM, so spreadsheet apps set to Turkish (decimal comma) open it in columns.
export function resultCsv(tool, d, when = new Date()) {
  const q = s => /[";\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
  const rows = [['Alan', 'Değer'], ['Araç', tool.name]];
  if (d.value) rows.push(['Sonuç', [d.value, d.unit].filter(Boolean).join(' ')]);
  if (d.sub) rows.push(['Ayrıntı', d.sub]);
  for (const [k, v] of d.rows) rows.push([k, v]);
  rows.push(['Zaman', stamp(when)]);
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n') + '\r\n';
}
export const textFile = (tool, text, ext, type) => new File([text], `${fileBase(tool)}.${ext}`, { type });
// the phone's share sheet where it takes files, otherwise a download
export async function shareFile(file, title) {
  if (globalThis.ToolestDevice?.share) {
    try { return await globalThis.ToolestDevice.share(file,file.name); }
    catch { toast('Dosya paylaşılamadı'); return 'failed'; }
  }
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  return saveFile(file);
}
export const saveFile = file => download(file, file.name);
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
}
