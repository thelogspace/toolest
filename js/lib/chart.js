// Small realtime line chart (WaveDisplay) used by sensor tools.
import { h, canvasBox } from '../ui.js';

export function lineChart(ctx, { series, min = -1, max = 1, len = 240, aspect = .45, auto = false, grid = 4, unit = '' }) {
  const cv = canvasBox(ctx, aspect), data = series.map(() => new Float32Array(len)); let n = 0, lo = min, hi = max;
  const legend = h('div.row', { style: { gap: '14px', marginTop: '8px', fontSize: '12px' } },
    series.map((s, i) => h('span', h('i', { style: { color: s.color, fontStyle: 'normal' }, 'aria-hidden': 'true' }, '● '), h('span', s.name), ' ', s.val = h('b.mono', '—'))));
  let dirty = true;
  function push(vals) {
    const i = n % len; vals.forEach((v, k) => { data[k][i] = v; if (series[k].val) series[k].val.textContent = Number.isFinite(v) ? v.toFixed(2) + unit : '—'; }); n++; dirty = true;
  }
  ctx.loop(() => {
    if (!dirty) return; dirty = false;
    const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H);
    if (auto && n) { let a = Infinity, b = -Infinity; const m = Math.min(n, len); for (const d of data) for (let i = 0; i < m; i++) { a = Math.min(a, d[i]); b = Math.max(b, d[i]); } const pad = (b - a) * .15 || 1; lo = a - pad; hi = b + pad; }
    g.strokeStyle = 'rgba(170,195,255,.09)'; g.lineWidth = 1;
    for (let k = 0; k <= grid; k++) { const y = k / grid * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = 'rgba(200,210,235,.45)'; g.font = '10px ui-monospace,monospace'; g.fillText(hi.toFixed(1), 6, 12); g.fillText(lo.toFixed(1), 6, H - 6);
    const m = Math.min(n, len), y = v => H - (v - lo) / (hi - lo) * H;
    data.forEach((d, k) => {
      g.strokeStyle = series[k].color; g.lineWidth = 1.8; g.shadowColor = series[k].color; g.shadowBlur = 6; g.beginPath();
      for (let j = 0; j < m; j++) { const idx = (n - m + j) % len, x = (len - m + j) / (len - 1) * W; j ? g.lineTo(x, y(d[idx])) : g.moveTo(x, y(d[idx])); }
      g.stroke(); g.shadowBlur = 0;
    });
  });
  return { el: h('div', cv.wrap, legend), push };
}
