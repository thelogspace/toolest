// 10 Lab — interactive simulations. Physics uses stable integrators (RK4 / symplectic) and fixed time-steps.
import { h, card, row, grid, btn, readout, roller, stat, segmented, toggle, note, label, css, fmt, toast, canvasBox, knob, requestMotion } from '../ui.js';

css('lab', `
.cv-wrap.full{border-radius:20px;overflow:hidden;background:#04060d}
.bubbles{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:6px;touch-action:manipulation}
.bub{aspect-ratio:1;border-radius:50%;border:0;padding:0;min-height:0;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.95) 0 8%,rgba(255,255,255,.25) 18%,rgba(190,220,255,.12) 45%,rgba(150,190,255,.22) 70%,rgba(255,255,255,.35) 100%);box-shadow:inset 0 -6px 12px rgba(120,160,255,.25),0 4px 10px rgba(0,0,0,.3);transition:transform .12s}
.bub:active{transform:scale(.92)}.bub.pop{background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.04),rgba(255,255,255,.1) 70%,rgba(255,255,255,.18));box-shadow:inset 0 2px 6px rgba(0,0,0,.4);transform:scale(.86) rotate(8deg);animation:popIt .25s}
@keyframes popIt{0%{transform:scale(1.15)}100%{transform:scale(.86) rotate(8deg)}}
.big-count{font:800 clamp(44px,16vw,96px)/1 var(--mono);text-align:center;letter-spacing:-.02em;word-break:break-all;transition:transform .1s}
.big-count.bump{transform:scale(1.06)}
.sand-dock{max-width:760px;margin:0 auto}.sand-dock .seg{margin-bottom:10px}.sand-dock .seg button{min-height:46px;font-size:16px}.sand-dock .row>.seg{flex:1;margin:0}.sand-dock .row>.btn{flex:0 0 auto;padding:0 20px}`);

const fullCv = (ctx, aspect = 1) => { const c = canvasBox(ctx, aspect); c.wrap.classList.add('full'); c.c.style.touchAction = 'none'; return c; };
const ptr = (cv, e) => { const r = cv.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

export default {
  '10.01': { mount(ctx) { // Çift sarkaç (RK4, Lagrange)
    const cv = fullCv(ctx, 1), g_ = 9.81; let s, trail = [], running = true, drag = null; const m1 = 1, m2 = 1, L1 = 1, L2 = 1;
    const E = stat('Toplam enerji (sapma)'), T = stat('Süre'); let E0 = 0, time = 0;
    const reset = (a1 = Math.PI * (.55 + Math.random() * .4), a2 = Math.PI * (.5 + Math.random() * .5)) => { s = [a1, a2, 0, 0]; trail = []; time = 0; E0 = energy(s); };
    const deriv = ([t1, t2, w1, w2]) => { const d = t1 - t2, den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
      const a1 = (-g_ * (2 * m1 + m2) * Math.sin(t1) - m2 * g_ * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * Math.cos(d))) / (L1 * den);
      const a2 = (2 * Math.sin(d) * (w1 * w1 * L1 * (m1 + m2) + g_ * (m1 + m2) * Math.cos(t1) + w2 * w2 * L2 * m2 * Math.cos(d))) / (L2 * den); return [w1, w2, a1, a2]; };
    const energy = ([t1, t2, w1, w2]) => { const y1 = -L1 * Math.cos(t1), y2 = y1 - L2 * Math.cos(t2); const v1 = (L1 * w1) ** 2, v2 = v1 + (L2 * w2) ** 2 + 2 * L1 * L2 * w1 * w2 * Math.cos(t1 - t2); return .5 * m1 * v1 + .5 * m2 * v2 + m1 * g_ * y1 + m2 * g_ * y2; };
    const rk4 = (y, h_) => { const k1 = deriv(y), k2 = deriv(y.map((v, i) => v + k1[i] * h_ / 2)), k3 = deriv(y.map((v, i) => v + k2[i] * h_ / 2)), k4 = deriv(y.map((v, i) => v + k3[i] * h_)); return y.map((v, i) => v + h_ / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); };
    reset();
    const geom = () => { const W = cv.w, H = cv.h, sc = Math.min(W, H) * .22, ox = W / 2, oy = H * .42; const x1 = ox + sc * Math.sin(s[0]), y1 = oy + sc * Math.cos(s[0]), x2 = x1 + sc * Math.sin(s[1]), y2 = y1 + sc * Math.cos(s[1]); return { ox, oy, x1, y1, x2, y2, sc }; };
    cv.c.addEventListener('pointerdown', e => { const [x, y] = ptr(cv, e), G = geom(); drag = Math.hypot(x - G.x2, y - G.y2) < 40 ? 2 : Math.hypot(x - G.x1, y - G.y1) < 40 ? 1 : null; if (drag) { cv.c.setPointerCapture(e.pointerId); running = false; } });
    cv.c.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = ptr(cv, e), G = geom(); if (drag === 1) s[0] = Math.atan2(x - G.ox, y - G.oy); else s[1] = Math.atan2(x - G.x1, y - G.y1); s[2] = s[3] = 0; trail = []; });
    cv.c.addEventListener('pointerup', () => { if (drag) { drag = null; running = true; E0 = energy(s); time = 0; ctx.fb.tick(true); } });
    ctx.loop(dt => { if (running) { const n = 20; for (let i = 0; i < n; i++) s = rk4(s, dt / n); time += dt; }
      const G = geom(), g = cv.g, W = cv.w, H = cv.h; trail.push([G.x2, G.y2]); if (trail.length > 420) trail.shift();
      g.fillStyle = 'rgba(4,6,13,1)'; g.fillRect(0, 0, W, H);
      for (let i = 1; i < trail.length; i++) { const f = i / trail.length; g.strokeStyle = `hsla(${200 + f * 140} 90% 65% / ${f * .9})`; g.lineWidth = 1 + f * 2; g.beginPath(); g.moveTo(...trail[i - 1]); g.lineTo(...trail[i]); g.stroke(); }
      g.strokeStyle = 'rgba(230,235,250,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(G.ox, G.oy); g.lineTo(G.x1, G.y1); g.lineTo(G.x2, G.y2); g.stroke();
      [[G.ox, G.oy, 4, '#888'], [G.x1, G.y1, 11, '#cfd8ff'], [G.x2, G.y2, 13, ctx.color]].forEach(([x, y, r, c]) => { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = r > 10 ? 16 : 0; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowBlur = 0; });
      E.set(`%${fmt(Math.abs((energy(s) - E0) / (Math.abs(E0) || 1)) * 100, 4)}`); T.set(`${fmt(time, 1)} sn`); });
    ctx.el.append(card(cv.wrap, grid(2, E.el, T.el), row(btn('Rastgele başlat', () => { reset(); ctx.fb.tick(true); }, 'primary'), btn('Kelebek etkisi', () => { const a = s[0], b = s[1]; reset(a + 1e-9, b); toast('Açı 0,000000001 rad değişti'); }, 'ghost'))), card(note('Sarkaç kollarını sürükleyerek konumlandır. Hareket Lagrange denklemlerinin RK4 ile sayısal çözümüdür; enerji sapması doğruluğu gösterir. Kaotik sistem: başlangıçtaki milyarda birlik fark kısa sürede bambaşka bir harekete dönüşür.')));
  } },

  '10.02': { mount(ctx) { // Parçacık simülasyonu
    const cv = fullCv(ctx, 1.1); let N = 2200, P, mode = 'attract', pt = null;
    const init = () => { P = new Float32Array(N * 4); for (let i = 0; i < N; i++) { P[i * 4] = Math.random() * cv.w; P[i * 4 + 1] = Math.random() * cv.h; } }; cv.onResize = () => { if (!P) init(); };
    const seg = segmented([['attract', 'Çek'], ['repel', 'İt'], ['swirl', 'Girdap']], mode, v => { mode = v; });
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); pt = ptr(cv, e); ctx.fb.tick(); }); cv.c.addEventListener('pointermove', e => { if (pt) pt = ptr(cv, e); }); const up = () => { pt = null; }; cv.c.addEventListener('pointerup', up); cv.c.addEventListener('pointercancel', up);
    ctx.loop((dt, now) => { if (!P) return; const g = cv.g, W = cv.w, H = cv.h, k = dt * 60; g.fillStyle = 'rgba(4,6,13,.22)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      const tx = pt ? pt[0] : W / 2 + Math.cos(now / 1300) * W * .25, ty = pt ? pt[1] : H / 2 + Math.sin(now / 1700) * H * .25;
      for (let i = 0; i < N; i++) { const o = i * 4; let x = P[o], y = P[o + 1], vx = P[o + 2], vy = P[o + 3]; const dx = tx - x, dy = ty - y, d2 = dx * dx + dy * dy + 400, f = (pt ? 900 : 260) / d2, d = Math.sqrt(d2);
        if (mode === 'attract' || !pt) { vx += dx / d * f * k; vy += dy / d * f * k; } else if (mode === 'repel') { vx -= dx / d * f * 3 * k; vy -= dy / d * f * 3 * k; } else { vx += (-dy / d * f * 2 + dx / d * f * .4) * k; vy += (dx / d * f * 2 + dy / d * f * .4) * k; }
        vx *= .985; vy *= .985; x += vx * k; y += vy * k; if (x < 0 || x > W) { vx *= -.8; x = Math.max(0, Math.min(W, x)); } if (y < 0 || y > H) { vy *= -.8; y = Math.max(0, Math.min(H, y)); }
        P[o] = x; P[o + 1] = y; P[o + 2] = vx; P[o + 3] = vy; const sp = Math.min(1, Math.hypot(vx, vy) / 6); g.fillStyle = `hsl(${220 - sp * 200} 90% ${50 + sp * 25}%)`; g.fillRect(x, y, 1.6, 1.6); }
      g.globalCompositeOperation = 'source-over'; });
    ctx.el.append(card(cv.wrap, h('div.spacer'), seg.el, row(btn('Dağıt', () => { for (let i = 0; i < N; i++) { P[i * 4 + 2] = (Math.random() - .5) * 30; P[i * 4 + 3] = (Math.random() - .5) * 30; } ctx.fb.tick(true); }, 'ghost'))), card(note(`${N} parçacık. Parmağınla dokunup sürükle; renk hızı gösterir (mavi yavaş, kırmızı hızlı).`)));
  } },

  '10.03': { mount(ctx) { // Yerçekimi (n-cisim)
    const cv = fullCv(ctx, 1); let bodies = [], drag = null, trails = true; const info = h('p.note.center');
    const preset = k => { bodies = []; const cx = cv.w / 2, cy = cv.h / 2; if (k === 'solar') { bodies.push({ x: cx, y: cy, vx: 0, vy: 0, m: 4000, r: 14, c: '#ffd36b', tr: [] }); [70, 110, 160, 220].forEach((d, i) => { const v = Math.sqrt(4000 / d); bodies.push({ x: cx + d, y: cy, vx: 0, vy: -v, m: 4 + i * 3, r: 4 + i, c: ['#b9b2a8', '#f3d9a4', '#6fb3ff', '#ff8a5c'][i], tr: [] }); }); }
      else if (k === 'binary') { const d = 70, v = Math.sqrt(2000 / (4 * d)); bodies.push({ x: cx - d, y: cy, vx: 0, vy: v, m: 2000, r: 11, c: '#ffd36b', tr: [] }, { x: cx + d, y: cy, vx: 0, vy: -v, m: 2000, r: 11, c: '#9fc5ff', tr: [] }); bodies.push({ x: cx + 230, y: cy, vx: 0, vy: -Math.sqrt(4000 / 230), m: 3, r: 4, c: '#fff', tr: [] }); }
      else { // figure-8 three-body (Chenciner–Montgomery)
        const s = Math.min(cv.w, cv.h) * .28, vs = Math.sqrt(1000 / s); const p = [[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0, 0]], v3 = [-0.93240737, -0.86473146]; const vv = [[-v3[0] / 2, -v3[1] / 2], [-v3[0] / 2, -v3[1] / 2], v3];
        p.forEach((q, i) => bodies.push({ x: cx + q[0] * s, y: cy - q[1] * s, vx: vv[i][0] * vs, vy: -vv[i][1] * vs, m: 1000, r: 8, c: ['#ff7a90', '#8ab4ff', '#86efac'][i], tr: [] })); } };
    const seg = segmented([['solar', 'Yıldız sistemi'], ['binary', 'Çift yıldız'], ['eight', 'Sekiz (3 cisim)']], 'solar', v => preset(v)); cv.onResize = () => { if (!bodies.length) preset('solar'); };
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const [x, y] = ptr(cv, e); drag = { x, y, x2: x, y2: y }; });
    cv.c.addEventListener('pointermove', e => { if (drag) [drag.x2, drag.y2] = ptr(cv, e); });
    cv.c.addEventListener('pointerup', () => { if (!drag) return; bodies.push({ x: drag.x, y: drag.y, vx: (drag.x - drag.x2) * .05, vy: (drag.y - drag.y2) * .05, m: 6, r: 4, c: `hsl(${Math.random() * 360} 80% 70%)`, tr: [] }); drag = null; ctx.fb.tick(true); });
    ctx.loop(dt => { const g = cv.g, W = cv.w, H = cv.h, sub = 24, hh = Math.min(dt, .033) * 1.4 / sub;
      for (let s = 0; s < sub; s++) { for (const a of bodies) { a.ax = 0; a.ay = 0; } for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) { const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + 25, d = Math.sqrt(d2), f = 1 / (d2 * d); a.ax += dx * f * b.m; a.ay += dy * f * b.m; b.ax -= dx * f * a.m; b.ay -= dy * f * a.m; }
        for (const a of bodies) { a.vx += a.ax * hh * 60; a.vy += a.ay * hh * 60; a.x += a.vx * hh * 60; a.y += a.vy * hh * 60; } }
      // merge collisions
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) { const a = bodies[i], b = bodies[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * .7) { const m = a.m + b.m; a.vx = (a.vx * a.m + b.vx * b.m) / m; a.vy = (a.vy * a.m + b.vy * b.m) / m; a.x = (a.x * a.m + b.x * b.m) / m; a.y = (a.y * a.m + b.y * b.m) / m; if (b.m > a.m) a.c = b.c; a.m = m; a.r = Math.cbrt(a.r ** 3 + b.r ** 3); bodies.splice(j, 1); j--; ctx.fb.tick(true); } }
      bodies = bodies.filter(b => Math.abs(b.x - W / 2) < W * 3 && Math.abs(b.y - H / 2) < H * 3);
      g.fillStyle = 'rgba(4,6,13,1)'; g.fillRect(0, 0, W, H);
      for (const b of bodies) { if (trails) { b.tr.push(b.x, b.y); if (b.tr.length > 600) b.tr.splice(0, 2); g.strokeStyle = b.c; g.globalAlpha = .35; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < b.tr.length; i += 2) i ? g.lineTo(b.tr[i], b.tr[i + 1]) : g.moveTo(b.tr[0], b.tr[1]); g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = b.c; g.shadowColor = b.c; g.shadowBlur = b.r * 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.shadowBlur = 0; }
      if (drag) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(drag.x, drag.y); g.lineTo(drag.x * 2 - drag.x2, drag.y * 2 - drag.y2); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.beginPath(); g.arc(drag.x, drag.y, 4, 0, 7); g.fill(); }
      info.textContent = `${bodies.length} cisim`; });
    ctx.el.append(card(cv.wrap, info, seg.el, row(btn('Temizle', () => { bodies = []; }, 'ghost'), btn('İzleri aç/kapat', () => { trails = !trails; bodies.forEach(b => b.tr = []); }, 'ghost'))), card(note('Ekrana dokunup sürükleyerek yeni bir cisim fırlat (ok yönü ve uzunluğu = hız). Çarpışan cisimler kütle ve momentumu koruyarak birleşir. “Sekiz” çözümü, üç eşit kütlenin aynı sekiz biçimli yolu izlediği gerçek bir periyodik çözümdür (Chenciner–Montgomery, 2000); sayısal hatalar zamanla onu bozar.')));
  } },

  '10.04': { mount(ctx) { // Newton beşiği
    const cv = fullCv(ctx, .75), n = 5; let th = new Float64Array(n), om = new Float64Array(n), drag = null, lastClick = 0;
    th[0] = -.7;
    const geo = () => { const W = cv.w, H = cv.h, r = Math.min(W / (n * 2 + 4), H * .09), L = H * .55, top = H * .12, x0 = W / 2 - (n - 1) * r; return { r, L, top, x0 }; };
    cv.c.addEventListener('pointerdown', e => { const [x, y] = ptr(cv, e), G = geo(); for (let i = 0; i < n; i++) { const bx = G.x0 + i * 2 * G.r + G.L * Math.sin(th[i]), by = G.top + G.L * Math.cos(th[i]); if (Math.hypot(x - bx, y - by) < G.r * 1.6) { drag = i; cv.c.setPointerCapture(e.pointerId); } } });
    cv.c.addEventListener('pointermove', e => { if (drag == null) return; const [x, y] = ptr(cv, e), G = geo(); let a = Math.atan2(x - (G.x0 + drag * 2 * G.r), y - G.top); a = Math.max(-1.1, Math.min(1.1, a));
      for (let i = 0; i < n; i++) { om[i] = 0; if (a < 0 && i <= drag) th[i] = a; else if (a > 0 && i >= drag) th[i] = a; else th[i] = 0; } });
    cv.c.addEventListener('pointerup', () => { drag = null; });
    ctx.loop((dt, now) => { if (drag == null) { const sub = 40, hh = dt / sub, gL = 9.81 / .55 * 1.0;
        for (let s = 0; s < sub; s++) { for (let i = 0; i < n; i++) { om[i] += -gL * Math.sin(th[i]) * hh; om[i] *= .99999; th[i] += om[i] * hh; }
          // elastic collisions between neighbours (equal masses swap velocities)
          for (let i = 0; i < n - 1; i++) if (th[i] > th[i + 1] - 1e-6 && om[i] > om[i + 1]) { const v = om[i]; om[i] = om[i + 1]; om[i + 1] = v; const m = (th[i] + th[i + 1]) / 2; th[i] = th[i + 1] = m; if (Math.abs(v) > .25 && now - lastClick > 60) { lastClick = now; ctx.fb.beep(2600 + Math.random() * 300, .03, Math.min(.5, Math.abs(v) * .25), 0, 'triangle'); ctx.fb.haptic(8); } } } }
      const G = geo(), g = cv.g, W = cv.w, H = cv.h; g.fillStyle = '#04060d'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(200,210,235,.25)'; g.fillRect(G.x0 - G.r * 2.5, G.top - 6, (n - 1) * 2 * G.r + G.r * 5, 6);
      for (let i = 0; i < n; i++) { const px = G.x0 + i * 2 * G.r, bx = px + G.L * Math.sin(th[i]), by = G.top + G.L * Math.cos(th[i]); g.strokeStyle = 'rgba(220,225,240,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - G.r * .6, G.top); g.lineTo(bx, by); g.lineTo(px + G.r * .6, G.top); g.stroke();
        const gr = g.createRadialGradient(bx - G.r * .35, by - G.r * .4, G.r * .1, bx, by, G.r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#c9d2e6'); gr.addColorStop(1, '#5a6480'); g.fillStyle = gr; g.beginPath(); g.arc(bx, by, G.r * .98, 0, 7); g.fill(); } });
    ctx.el.append(card(cv.wrap, row(btn('1 top', () => { th.fill(0); om.fill(0); th[0] = -.7; }, 'ghost'), btn('2 top', () => { th.fill(0); om.fill(0); th[0] = th[1] = -.7; }, 'ghost'), btn('3 top', () => { th.fill(0); om.fill(0); th[0] = th[1] = th[2] = -.7; }, 'ghost'), btn('İki yandan', () => { th.fill(0); om.fill(0); th[0] = -.6; th[4] = .6; }, 'ghost'))), card(note('Topları sürükleyip bırak. Eşit kütleli toplar esnek çarpışmada hızlarını değiş tokuş eder: momentum ve enerji korunur, bu yüzden kaç top çekersen o kadarı fırlar. Çarpışma sesi sentezlenir.')));
  } },

  '10.05': { mount(ctx) { // Baloncuk patlatma
    let popped = 0, total = 0; const S = ctx.store, best = stat('Toplam patlatılan'), cnt = readout('0', '', 'mid'), grid_ = h('div.bubbles');
    const fill = () => { grid_.replaceChildren(...Array.from({ length: 48 }, () => { const b = h('button.bub', { type: 'button', 'aria-label': 'Baloncuk' }); b.addEventListener('pointerdown', () => { if (b.classList.contains('pop')) return; b.classList.add('pop'); popped++; total = S.get('total', 0) + 1; S.set('total', total); cnt.set(String(popped)); best.set(fmt(total, 0));
      ctx.fb.beep(180 + Math.random() * 120, .05, .5, 0, 'square'); ctx.fb.beep(900 + Math.random() * 500, .02, .25, .005, 'triangle'); ctx.fb.haptic(15);
      if (grid_.querySelectorAll('.bub:not(.pop)').length === 0) setTimeout(() => { fill(); ctx.fb.success(); toast('Yeni tabaka!'); }, 600); }); return b; })); };
    fill(); best.set(fmt(S.get('total', 0), 0));
    ctx.el.append(card(cnt.el, grid_), card(best.el, row(btn('Yeni tabaka', fill, 'ghost'))), card(note('Patlama sesi her seferinde rastgele sentezlenir; dokunsal geri bildirimi desteklenen cihazlarda titreşim de hissedersin.')));
  } },

  '10.06': { mount(ctx) { // Akışkan (Stam stable fluids)
    const cv = fullCv(ctx, 1), N = 96, sz = (N + 2) * (N + 2), IX = (i, j) => i + (N + 2) * j;
    let u = new Float32Array(sz), v = new Float32Array(sz), u0 = new Float32Array(sz), v0 = new Float32Array(sz), r = new Float32Array(sz), gC = new Float32Array(sz), b = new Float32Array(sz), r0 = new Float32Array(sz), g0 = new Float32Array(sz), b0 = new Float32Array(sz);
    const setB = (bd, x) => { for (let i = 1; i <= N; i++) { x[IX(0, i)] = bd === 1 ? -x[IX(1, i)] : x[IX(1, i)]; x[IX(N + 1, i)] = bd === 1 ? -x[IX(N, i)] : x[IX(N, i)]; x[IX(i, 0)] = bd === 2 ? -x[IX(i, 1)] : x[IX(i, 1)]; x[IX(i, N + 1)] = bd === 2 ? -x[IX(i, N)] : x[IX(i, N)]; } };
    const lin = (bd, x, x0, a, c, it = 12) => { for (let k = 0; k < it; k++) { for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) x[IX(i, j)] = (x0[IX(i, j)] + a * (x[IX(i - 1, j)] + x[IX(i + 1, j)] + x[IX(i, j - 1)] + x[IX(i, j + 1)])) / c; setB(bd, x); } };
    const diffuse = (bd, x, x0, diff, dt) => { const a = dt * diff * N * N; lin(bd, x, x0, a, 1 + 4 * a, 6); };
    const advect = (bd, d, d0, uu, vv, dt) => { const dt0 = dt * N; for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) { let x = i - dt0 * uu[IX(i, j)], y = j - dt0 * vv[IX(i, j)]; x = Math.max(.5, Math.min(N + .5, x)); y = Math.max(.5, Math.min(N + .5, y)); const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0; d[IX(i, j)] = (1 - s1) * ((1 - t1) * d0[IX(i0, j0)] + t1 * d0[IX(i0, j0 + 1)]) + s1 * ((1 - t1) * d0[IX(i0 + 1, j0)] + t1 * d0[IX(i0 + 1, j0 + 1)]); } setB(bd, d); };
    const project = (uu, vv, p, dv) => { for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) { dv[IX(i, j)] = -.5 * (uu[IX(i + 1, j)] - uu[IX(i - 1, j)] + vv[IX(i, j + 1)] - vv[IX(i, j - 1)]) / N; p[IX(i, j)] = 0; } setB(0, dv); setB(0, p); lin(0, p, dv, 1, 4, 16);
      for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) { uu[IX(i, j)] -= .5 * N * (p[IX(i + 1, j)] - p[IX(i - 1, j)]); vv[IX(i, j)] -= .5 * N * (p[IX(i, j + 1)] - p[IX(i, j - 1)]); } setB(1, uu); setB(2, vv); };
    const img = new ImageData(N, N), off = document.createElement('canvas'); off.width = off.height = N; const og = off.getContext('2d');
    let last = null, hue = 0; const inject = (x, y, dx, dy) => { const i = Math.max(1, Math.min(N, Math.round(x / cv.w * N))), j = Math.max(1, Math.min(N, Math.round(y / cv.h * N))); hue = (hue + 2) % 360; const c = [Math.cos(hue * Math.PI / 180) * .5 + .5, Math.cos((hue - 120) * Math.PI / 180) * .5 + .5, Math.cos((hue + 120) * Math.PI / 180) * .5 + .5];
      for (let a = -2; a <= 2; a++) for (let bb = -2; bb <= 2; bb++) { const k = IX(Math.max(1, Math.min(N, i + a)), Math.max(1, Math.min(N, j + bb))); u[k] += dx * 4; v[k] += dy * 4; r[k] += c[0] * 2.2; gC[k] += c[1] * 2.2; b[k] += c[2] * 2.2; } };
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); last = ptr(cv, e); }); cv.c.addEventListener('pointermove', e => { if (!last) return; const p = ptr(cv, e); inject(p[0], p[1], (p[0] - last[0]) / cv.w, (p[1] - last[1]) / cv.h); last = p; }); const upf = () => { last = null; }; cv.c.addEventListener('pointerup', upf); cv.c.addEventListener('pointercancel', upf);
    let auto = 0; ctx.loop((dt, now) => { const d = Math.min(dt, .033);
      if (!last && (auto += d) > .02) { auto = 0; const t = now / 1000, x = cv.w * (.5 + .3 * Math.cos(t * .7)), y = cv.h * (.5 + .3 * Math.sin(t * 1.1)); if (!ctx._touched) inject(x, y, -Math.sin(t * .7) * .01, Math.cos(t * 1.1) * .01); }
      u0.set(u); v0.set(v); diffuse(1, u, u0, .00001, d); diffuse(2, v, v0, .00001, d); project(u, v, u0, v0); u0.set(u); v0.set(v); advect(1, u, u0, u0, v0, d); advect(2, v, v0, u0, v0, d); project(u, v, u0, v0);
      for (const [x, x0] of [[r, r0], [gC, g0], [b, b0]]) { x0.set(x); advect(0, x, x0, u, v, d); for (let k = 0; k < sz; k++) x[k] *= .992; }
      const D = img.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = IX(i + 1, j + 1), o = (i + j * N) * 4; D[o] = Math.min(255, r[k] * 255); D[o + 1] = Math.min(255, gC[k] * 255); D[o + 2] = Math.min(255, b[k] * 255); D[o + 3] = 255; }
      og.putImageData(img, 0, 0); const g = cv.g; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(off, 0, 0, cv.w, cv.h); });
    cv.c.addEventListener('pointerdown', () => { ctx._touched = true; }, { once: true });
    ctx.el.append(card(cv.wrap, row(btn('Temizle', () => { [u, v, r, gC, b].forEach(a => a.fill(0)); }, 'ghost'))), card(note('Parmağınla sürükleyerek renkli boya ve akım ekle. Sıkıştırılamaz akışkan, Jos Stam’ın “Stable Fluids” yöntemiyle (96×96 ızgara) gerçek zamanlı çözülür: difüzyon, adveksiyon ve basınç izdüşümü.')));
  } },

  '10.07': { mount(ctx) { // Dijital kum — falling-sand cellular automaton
    const S = ctx.store, cv = fullCv(ctx, 1.3), EMPTY = 0, SAND = 1, WATER = 2, WALL = 3, ERASE = 4;
    // 8 neighbour directions in ring order; gravity is one of them, its ring neighbours are the slide
    // directions and the next ones out are "sideways" (where water spreads)
    const RING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    let W = 0, H = 0, cell = null, clr = null, vel = null, side = null, stamp = null, clock = 0, img = null, off = null, og = null;
    let gi = 2, orders = {}, tool = SAND, brush = S.get('brush', 3), pts = [], held = null, touched = false, frame = 0, hue = 0;
    const init = () => {
      const nw = Math.max(40, Math.round(cv.w / 3)), nh = Math.max(40, Math.round(cv.h / (cv.w / nw)));
      if (nw === W && nh === H) return;
      const old = cell && { cell, clr, W, H };
      W = nw; H = nh; const n = W * H;
      cell = new Uint8Array(n); clr = new Uint32Array(n); vel = new Float32Array(n); side = new Int8Array(n); stamp = new Uint16Array(n);
      orders = {}; img = new ImageData(W, H); off = document.createElement('canvas'); off.width = W; off.height = H; og = off.getContext('2d');
      if (old) for (let y = 0; y < Math.min(H, old.H); y++) for (let x = 0; x < Math.min(W, old.W); x++) {   // keep the picture on resize (bottom-aligned)
        const j = x + (old.H - 1 - y) * old.W, k = x + (H - 1 - y) * W; cell[k] = old.cell[j]; clr[k] = old.clr[j]; }
    };
    cv.onResize = init;
    // update order: cells furthest along gravity first, so a column falls together; ties alternate per frame
    const order = (g, flip) => { const key = g + (flip ? 'b' : 'a'); if (orders[key]) return orders[key];
      const [gx, gy] = RING[g], o = new Int32Array(W * H), d = new Float64Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = x + y * W; o[k] = k; d[k] = -(x * gx + y * gy) * 4096 + (flip ? -1 : 1) * (x * -gy + y * gx); }
      o.sort((a, b) => d[a] - d[b]); return (orders[key] = o); };
    // colours, packed as ABGR for a Uint32 view on ImageData
    const pack = (r, g, b) => 0xff000000 | (b << 16) | (g << 8) | r;
    const hsl = (hh, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + hh / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return pack(f(0), f(8), f(4)); };
    const sandColour = () => { const hh = 28 + 22 * Math.sin(hue) + (Math.random() - .5) * 8; return hsl(hh, .62 + Math.random() * .2, .56 + (Math.random() - .5) * .16); };
    const waterColour = () => hsl(212 + Math.random() * 8, .85, .5 + Math.random() * .06);
    const wallColour = () => { const v = 112 + Math.random() * 26 | 0; return pack(v, v + 4, v + 16); };
    const put = (k, t) => { cell[k] = t; vel[k] = 0; side[k] = Math.random() < .5 ? 1 : -1; clr[k] = t === SAND ? sandColour() : t === WATER ? waterColour() : wallColour(); };
    const dab = (cx, cy, r, t, density) => { const r2 = r * r;
      for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) {
        if (dx * dx + dy * dy > r2) continue; const x = cx + dx | 0, y = cy + dy | 0; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = x + y * W; if (t === ERASE) cell[k] = EMPTY; else if (t === WALL) { if (cell[k] !== WALL) put(k, WALL); } else if (!cell[k] && Math.random() < density) put(k, t); } };
    // pointer: every sample is kept and the stroke is drawn as a continuous line between them
    const toCell = e => { const [x, y] = ptr(cv, e); return [x / cv.w * W, y / cv.h * H]; };
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); touched = true; const p = toCell(e); pts.push(p); held = p; ctx.fb.tick(); });
    cv.c.addEventListener('pointermove', e => { if (!held) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const c of (evs.length ? evs : [e])) pts.push(toCell(c)); held = pts[pts.length - 1]; });
    const up = () => { held = null; pts = []; }; cv.c.addEventListener('pointerup', up); cv.c.addEventListener('pointercancel', up);
    let last = null;
    const paint = () => {
      const r = tool === ERASE ? brush * 1.5 : tool === WALL ? Math.max(1.2, brush * .6) : brush, dens = tool === WATER ? .45 : .32;
      if (!held) { last = null; return; }
      if (!pts.length) pts.push(held);                       // finger held still: keep pouring
      for (const p of pts) {
        if (!last) { dab(p[0], p[1], r, tool, dens); last = p; continue; }
        const L = Math.hypot(p[0] - last[0], p[1] - last[1]), n = Math.max(1, Math.ceil(L / Math.max(.7, r * .5)));
        for (let i = 1; i <= n; i++) dab(last[0] + (p[0] - last[0]) * i / n, last[1] + (p[1] - last[1]) * i / n, r, tool, dens / Math.sqrt(n));
        last = p; }
      pts = []; hue += .012;
    };
    // the simulation step
    const step = () => {
      clock = (clock + 1) & 0xffff || 1; const [gx, gy] = RING[gi];
      const o = order(gi, frame & 1), n = W * H;
      for (let q = 0; q < n; q++) { const k = o[q], t = cell[k]; if ((t !== SAND && t !== WATER) || stamp[k] === clock) continue;
        let x = k % W, y = (k - x) / W, cur = k;
        // a diagonal move may not squeeze between two wall cells
        const can = (dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return -1; const j = nx + ny * W, c = cell[j];
          if (!(c === EMPTY || (t === SAND && c === WATER))) return -1;
          if (dx && dy && cell[nx + y * W] === WALL && cell[x + ny * W] === WALL) return -1; return j; };
        const swap = j => { const tc = cell[j], cc = clr[j], v = vel[j], sd = side[j]; cell[j] = cell[cur]; clr[j] = clr[cur]; vel[j] = vel[cur]; side[j] = side[cur];
          cell[cur] = tc; clr[cur] = cc; vel[cur] = v; side[cur] = sd; if (tc) stamp[cur] = clock; cur = j; x = cur % W; y = (cur - x) / W; };
        // 1. fall, accelerating: up to `v` cells a frame
        let v = Math.min(6, vel[k] + .35), moved = 0;
        for (let s = 0, m = Math.max(1, v | 0); s < m; s++) { const j = can(gx, gy); if (j < 0) break; const into = cell[j];
          if (into === WATER && Math.random() < .45) break; swap(j); moved++; if (into === WATER) { v = Math.min(v, 1.5); break; } }
        if (moved) { vel[cur] = v; stamp[cur] = clock; continue; }
        vel[cur] = 0;
        // 2. slide down a slope
        const a = RING[(gi + 1) % 8], b = RING[(gi + 7) % 8], f = side[cur] > 0;
        let j = can(...(f ? a : b)); if (j < 0) j = can(...(f ? b : a));
        if (j >= 0 && !(t === SAND && cell[j] === WATER && Math.random() < .5)) { swap(j); stamp[cur] = clock; continue; }
        // 3. water spreads sideways, a few cells a frame, and keeps its direction until blocked
        if (t === WATER) { const sd = side[cur], s1 = RING[(gi + (sd > 0 ? 2 : 6)) % 8];
          let went = 0; for (let s = 0; s < 4; s++) { const jj = can(s1[0], s1[1]); if (jj < 0 || cell[jj]) break; swap(jj); went++; if (can(gx, gy) >= 0) break; }
          if (!went) side[cur] = -sd; stamp[cur] = clock; }
      }
    };
    // pressure: a connected body of water levels itself (communicating vessels). The cell on the body's
    // highest free surface moves to the lowest empty, supported cell touching the same body, as long as
    // that is at least two cells lower. Water still in free fall takes no part.
    let comp = null, queue = null;
    const level = () => {
      const n = W * H, [gx, gy] = RING[gi];
      if (!comp || comp.length !== n) { comp = new Int32Array(n); queue = new Int32Array(n); }
      comp.fill(0); let id = 0;
      const ht = k => { const x = k % W, y = (k - x) / W; return -(x * gx + y * gy); };
      const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : x + y * W;
      const solidBelow = k => { const x = k % W, y = (k - x) / W, j = at(x + gx, y + gy); return j < 0 || cell[j] !== EMPTY; };
      const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let s0 = 0; s0 < n; s0++) {
        if (cell[s0] !== WATER || comp[s0]) continue;
        id++; let qh = 0, qt = 0; queue[qt++] = s0; comp[s0] = id;
        const tops = [], dests = []; let size = 0;
        while (qh < qt) {
          const k = queue[qh++], x = k % W, y = (k - x) / W; size++;
          const up = at(x - gx, y - gy);
          if (up >= 0 && cell[up] === EMPTY && vel[k] === 0) tops.push(k);
          for (const [dx, dy] of N4) { const j = at(x + dx, y + dy); if (j < 0) continue;
            if (cell[j] === WATER) { if (!comp[j]) { comp[j] = id; queue[qt++] = j; } }
            else if (cell[j] === EMPTY && comp[j] !== -id && solidBelow(j)) { comp[j] = -id; dests.push(j); } }
        }
        for (const j of dests) comp[j] = 0;
        if (!tops.length || !dests.length) continue;
        tops.sort((a, b) => ht(b) - ht(a)); dests.sort((a, b) => ht(a) - ht(b));
        const moves = Math.min(tops.length, dests.length, Math.max(1, Math.min(10, size / 30 | 0)));
        for (let i = 0; i < moves; i++) {
          const a = tops[i], b = dests[i]; if (ht(a) - ht(b) < 2) break;
          cell[b] = WATER; clr[b] = clr[a]; vel[b] = 0; side[b] = side[a]; stamp[b] = clock; cell[a] = EMPTY;
        }
      }
    };
    // tilt: gravity follows the phone (quantised to 8 directions, with hysteresis)
    const onOri = e => { if (!S.get('tilt', false) || e.beta == null) return;
      const B = e.beta * Math.PI / 180, G = (e.gamma || 0) * Math.PI / 180; let x = Math.sin(G) * Math.cos(B), y = Math.sin(B);
      const ang0 = (screen.orientation && screen.orientation.angle || 0) * Math.PI / 180; [x, y] = [x * Math.cos(ang0) + y * Math.sin(ang0), -x * Math.sin(ang0) + y * Math.cos(ang0)];
      if (Math.hypot(x, y) < .35) return;                    // lying flat: keep the last direction
      const a = Math.atan2(y, x), cur = gi * Math.PI / 4; let d = Math.atan2(Math.sin(a - cur), Math.cos(a - cur));
      if (Math.abs(d) > Math.PI / 8 + .14) { const ni = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; if (ni !== gi) { gi = ni; for (let k = 0; k < W * H; k++) vel[k] = 0; } } };
    ctx.listen(window, 'deviceorientation', onOri);
    // a short demo pours itself in until the first touch
    const demo = () => {
      if (frame === 1 && !cell.some(Boolean)) { for (let x = W * .08 | 0; x < W * .5; x++) { const y = H * .42 + (x - W * .08) * .3 | 0; dab(x, y, 1.1, WALL, 1); }
        for (let x = W * .55 | 0; x < W * .92; x++) { const y = H * .68 - (x - W * .55) * .25 | 0; dab(x, y, 1.1, WALL, 1); } }
      if (frame < 360) { if (frame < 220) dab(W * .24, 3, 2.2, SAND, .5); if (frame > 90) dab(W * .74, 3, 2, WATER, .55); hue += .01; }
    };
    ctx.loop(() => { if (!cell) return; frame++; if (!touched) demo(); paint(); step(); level();
      const D = new Uint32Array(img.data.buffer), [gx, gy] = RING[gi], bg = 0xff0f0906;
      for (let k = 0, n = W * H; k < n; k++) { const t = cell[k]; if (!t) { D[k] = bg; continue; }
        if (t === WATER) { const x = k % W, y = (k - x) / W, ux = x - gx, uy = y - gy, top = ux < 0 || uy < 0 || ux >= W || uy >= H || cell[ux + uy * W] !== WATER;
          D[k] = top ? (clr[k] | 0x00303030) + 0 : clr[k]; continue; }
        D[k] = clr[k]; }
      og.putImageData(img, 0, 0); const g = cv.g; g.imageSmoothingEnabled = false; g.drawImage(off, 0, 0, cv.w, cv.h); });
    const seg = segmented([[SAND, 'Kum'], [WATER, 'Su'], [WALL, 'Duvar'], [ERASE, 'Silgi']], SAND, v => { tool = +v; });
    const size = segmented([[2, 'İnce'], [3, 'Orta'], [5, 'Kalın']], brush, v => { brush = +v; S.set('brush', brush); });
    const tilt = toggle('Eğime göre aksın', S.get('tilt', false), async v => { if (v) { try { await requestMotion(); } catch { toast('Hareket izni verilmedi'); tilt.checked = false; v = false; } } S.set('tilt', v); if (!v) gi = 2; });
    ctx.dock(h('div.sand-dock', seg.el, row(size.el, btn('Temizle', () => { cell.fill(0); touched = true; ctx.fb.thock(.6); }, 'ghost'))));
    ctx.el.append(card(cv.wrap), card(tilt.el, note('Parmağınla çiz; basılı tutarsan dökmeye devam eder. Kum ivmelenerek düşer, şev oluşturur ve suyun içinde batar; su yayılır ve seviyesini bulur: birbirine bağlı su kütlelerinde (U boru, birleşik kaplar) seviyeler eşitlenir. Duvar sabittir, Silgi her şeyi siler. Eğim açıkken kumlar telefonun yere bakan tarafına akar.')));
  } },

  '10.08': { mount(ctx) { // Fraktal (Mandelbrot)
    const cv = fullCv(ctx, 1); let cx = -.6, cy = 0, sc = 3.2, maxIt = 200, job = 0, pal = 0, off_ = [0, 0]; const info = h('p.note.center');
    const pals = [t => [9 * (1 - t) * t * t * t * 255, 15 * (1 - t) * (1 - t) * t * t * 255, 8.5 * (1 - t) * (1 - t) * (1 - t) * t * 255], t => { const a = 6.28318 * (t * 3 + .0); return [127 + 127 * Math.cos(a), 127 + 127 * Math.cos(a + 2.1), 127 + 127 * Math.cos(a + 4.2)]; }, t => [255 * Math.pow(t, .5), 255 * t * t, 255 * Math.pow(t, 4) + 60 * t]];
    function render() { const id = ++job, W = Math.max(1, Math.floor(cv.w * cv.dpr)), H = Math.max(1, Math.floor(cv.h * cv.dpr)), im = new ImageData(W, H), D = im.data, px = sc / W, P = pals[pal], it = Math.round(maxIt + Math.max(0, -Math.log10(sc)) * 90);
      info.textContent = `Yakınlaştırma ${fmt(3.2 / sc, 0)}× · ${it} yineleme · ${cx.toFixed(10)} ${cy >= 0 ? '+' : '−'} ${Math.abs(cy).toFixed(10)}i`;
      if (off_[0] || off_[1]) { const tmp = document.createElement('canvas'); tmp.width = cv.c.width; tmp.height = cv.c.height; tmp.getContext('2d').drawImage(cv.c, 0, 0); cv.g.save(); cv.g.setTransform(1, 0, 0, 1, 0, 0); cv.g.fillStyle = '#04060d'; cv.g.fillRect(0, 0, W, H); cv.g.drawImage(tmp, off_[0] * cv.dpr, off_[1] * cv.dpr); cv.g.restore(); off_ = [0, 0]; cv.c.style.transform = ''; }
      let y = 0; const chunk = () => { if (id !== job) return; const y0 = y, end = Math.min(H, y + 24); for (; y < end; y++) { const ci = cy + (y - H / 2) * px; for (let x = 0; x < W; x++) { const cr = cx + (x - W / 2) * px; let zr = 0, zi = 0, n = 0, zr2 = 0, zi2 = 0;
          const q = (cr - .25) ** 2 + ci * ci; if (q * (q + cr - .25) < .25 * ci * ci || (cr + 1) ** 2 + ci * ci < .0625) n = it; else while (n < it && zr2 + zi2 < 256) { zi = 2 * zr * zi + ci; zr = zr2 - zi2 + cr; zr2 = zr * zr; zi2 = zi * zi; n++; }
          const o = (x + y * W) * 4; if (n >= it) { D[o] = D[o + 1] = D[o + 2] = 0; } else { const sm = n + 1 - Math.log2(Math.log2(zr2 + zi2) / 2), t = (sm / 64) % 1, c = P(t); D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; } D[o + 3] = 255; } }
        cv.g.save(); cv.g.setTransform(1, 0, 0, 1, 0, 0); cv.g.putImageData(im, 0, 0, 0, y0, W, end - y0); cv.g.restore(); if (y < H) requestAnimationFrame(chunk); };
      requestAnimationFrame(chunk); }
    cv.onResize = render;
    const ptrs = new Map(); let pinch = null;
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, ptr(cv, e)); });
    cv.c.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; const p = ptr(cv, e), o = ptrs.get(e.pointerId); ptrs.set(e.pointerId, p);
      if (ptrs.size === 1) { cx -= (p[0] - o[0]) * sc / cv.w; cy -= (p[1] - o[1]) * sc / cv.w; off_[0] += p[0] - o[0]; off_[1] += p[1] - o[1]; cv.c.style.transform = `translate(${off_[0]}px,${off_[1]}px)`; }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) sc *= pinch / d; pinch = d; } });
    const end = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) render(); }; cv.c.addEventListener('pointerup', end); cv.c.addEventListener('pointercancel', end);
    cv.c.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = ptr(cv, e), mx = cx + (x - cv.w / 2) * sc / cv.w, my = cy + (y - cv.h / 2) * sc / cv.w, f = Math.exp(e.deltaY * .002); sc *= f; cx = mx - (x - cv.w / 2) * sc / cv.w; cy = my - (y - cv.h / 2) * sc / cv.w; clearTimeout(cv._t); cv._t = setTimeout(render, 80); }, { passive: false });
    cv.c.addEventListener('dblclick', e => { const [x, y] = ptr(cv, e); cx += (x - cv.w / 2) * sc / cv.w; cy += (y - cv.h / 2) * sc / cv.w; sc /= 3; render(); ctx.fb.tick(true); });
    const places = [['Tamamı', -.6, 0, 3.2], ['Denizatı vadisi', -.7453, .1127, .012], ['Fil vadisi', .2822, .01, .02], ['Spiral', -.761574, -.0847596, .0006], ['Mini Mandelbrot', -1.7685736, .0006, .00012]];
    ctx.el.append(card(cv.wrap, info, row(...places.map(([n, x, y, s]) => btn(n, () => { cx = x; cy = y; sc = s; render(); }, 'ghost'))), segmented([[0, 'Ateş'], [1, 'Gökkuşağı'], [2, 'Altın']], 0, v => { pal = +v; render(); }).el), card(note('Sürükle: kaydır · iki parmak veya tekerlek: yakınlaştır · çift dokun: 3× yakınlaş. Renkler kaçış hızının yumuşatılmış değeridir. Çok derin yakınlaştırmada (≈10¹³×) çift duyarlıklı sayıların sınırına ulaşılır.')));
  } },

  '10.09': { mount(ctx) { // Game of Life
    const cv = fullCv(ctx, 1); let W = 0, H = 0, A = null, B_ = null, run = true, speed = 12, acc = 0, gen = 0, C = 8, paint = null; const s = stat('Nesil'), p = stat('Canlı hücre');
    const init = (rand = true) => { W = Math.floor(cv.w / C); H = Math.floor(cv.h / C); A = new Uint8Array(W * H); B_ = new Uint8Array(W * H); if (rand) for (let i = 0; i < A.length; i++) A[i] = Math.random() < .22 ? 1 : 0; gen = 0; };
    cv.onResize = () => { if (!A || W !== Math.floor(cv.w / C)) init(); };
    const pats = { glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]], gun: [[0, 4], [0, 5], [1, 4], [1, 5], [10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 2], [12, 8], [13, 2], [13, 8], [14, 5], [15, 3], [15, 7], [16, 4], [16, 5], [16, 6], [17, 5], [20, 2], [20, 3], [20, 4], [21, 2], [21, 3], [21, 4], [22, 1], [22, 5], [24, 0], [24, 1], [24, 5], [24, 6], [34, 2], [34, 3], [35, 2], [35, 3]],
      pulsar: (() => { const o = []; for (const r of [0, 5, 7, 12]) for (const c of [2, 3, 4, 8, 9, 10]) { o.push([c, r]); o.push([r, c]); } return o; })(),
      rpent: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]] };
    const place = k => { init(false); const P = pats[k], mx = Math.max(...P.map(q => q[0])), my = Math.max(...P.map(q => q[1])), ox = Math.floor(W / 2 - mx / 2), oy = Math.floor(H / 2 - my / 2); for (const [x, y] of P) A[(ox + x) + (oy + y) * W] = 1; };
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const [x, y] = ptr(cv, e), k = Math.floor(x / C) + Math.floor(y / C) * W; paint = A[k] ? 0 : 1; A[k] = paint; ctx.fb.tick(); });
    cv.c.addEventListener('pointermove', e => { if (paint == null) return; const [x, y] = ptr(cv, e); const i = Math.floor(x / C), j = Math.floor(y / C); if (i >= 0 && j >= 0 && i < W && j < H) A[i + j * W] = paint; });
    cv.c.addEventListener('pointerup', () => { paint = null; });
    const step = () => { for (let y = 0; y < H; y++) { const ym = ((y - 1 + H) % H) * W, y0 = y * W, yp = ((y + 1) % H) * W; for (let x = 0; x < W; x++) { const xm = (x - 1 + W) % W, xp = (x + 1) % W; const n = A[ym + xm] + A[ym + x] + A[ym + xp] + A[y0 + xm] + A[y0 + xp] + A[yp + xm] + A[yp + x] + A[yp + xp]; B_[y0 + x] = n === 3 || (n === 2 && A[y0 + x]) ? 1 : 0; } } [A, B_] = [B_, A]; gen++; };
    ctx.loop(dt => { if (!A) return; if (run && paint == null) { acc += dt * speed; while (acc >= 1) { step(); acc--; } }
      const g = cv.g; g.fillStyle = 'rgba(4,6,13,.45)'; g.fillRect(0, 0, cv.w, cv.h); g.fillStyle = ctx.color; let alive = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[x + y * W]) { alive++; g.fillRect(x * C + .5, y * C + .5, C - 1, C - 1); }
      s.set(fmt(gen, 0)); p.set(fmt(alive, 0)); });
    const pb = btn('Duraklat', () => { run = !run; pb.textContent = run ? 'Duraklat' : 'Oynat'; });
    ctx.el.append(card(cv.wrap, grid(2, s.el, p.el), row(pb, btn('Adım', () => { step(); }, 'ghost'), btn('Rastgele', () => init(), 'ghost'), btn('Temizle', () => init(false), 'ghost')), segmented([[4, 'Yavaş'], [12, 'Normal'], [40, 'Hızlı']], 12, v => { speed = +v; }).el),
      card(label('DESENLER'), row(btn('Planör', () => place('glider'), 'ghost'), btn('Gosper silahı', () => place('gun'), 'ghost'), btn('Pulsar', () => place('pulsar'), 'ghost'), btn('R-pentomino', () => place('rpent'), 'ghost'))), card(note('Conway’in Hayat Oyunu: 2–3 komşusu olan canlı hücre yaşar, tam 3 komşusu olan ölü hücre doğar. Kenarlar birbirine bağlıdır (torus). Dokunarak hücre çiz.')));
  } },

  '10.10': { mount(ctx) { // Sonsuz sayaç
    const S = ctx.store; let n = BigInt(S.get('n', '0')); const big = h('div.big-count'), words = h('p.note.center'), step = { v: 1n };
    const ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'], SC = ['', 'bin', 'milyon', 'milyar', 'trilyon', 'katrilyon', 'kentilyon', 'seksilyon', 'septilyon', 'oktilyon', 'nonilyon', 'desilyon'];
    const tri = x => { const h_ = Math.floor(x / 100), t = Math.floor(x / 10) % 10, o = x % 10; return [(h_ > 1 ? ONES[h_] : '') + (h_ ? 'yüz' : ''), TENS[t], ONES[o]].filter(Boolean).join(' '); };
    const say = v => { if (v === 0n) return 'sıfır'; const neg = v < 0n; if (neg) v = -v; const parts = []; let i = 0; while (v > 0n) { const g = Number(v % 1000n); if (g) { if (i >= SC.length) return 'adını koyamadığımız kadar büyük'; parts.unshift((i === 1 && g === 1 ? '' : tri(g) + ' ') + SC[i]); } v /= 1000n; i++; } return (neg ? 'eksi ' : '') + parts.join(' ').replace(/\s+/g, ' ').trim(); };
    let shown = n; const bigR = roller(big);
    const show = () => { const s = n.toLocaleString('tr-TR'); bigR.set(s, n < shown ? -1 : 1); shown = n; big.style.fontSize = s.length > 14 ? 'clamp(22px,7vw,44px)' : ''; words.textContent = say(n); S.set('n', n.toString()); big.classList.add('bump'); setTimeout(() => big.classList.remove('bump'), 90); };
    const k = knob({ min: -1e9, max: 1e9, step: 1, value: 0, perRev: 24, size: 220, label: 'ÇEVİR', format: () => '⟳', onChange: (v, prev) => { n += BigInt(Math.round(v - prev)) * step.v; show(); } });
    const sseg = segmented([['1', '×1'], ['10', '×10'], ['1000', '×1 000'], ['1000000', '×1 milyon']], '1', v => { step.v = BigInt(v); });
    show();
    ctx.el.append(card(big, words), card(k.el, sseg.el, row(btn('+', () => { n += step.v; show(); ctx.fb.tick(); }, 'primary big'), btn('−', () => { n -= step.v; show(); ctx.fb.tick(); }, 'big'), btn('Sıfırla', () => { if (n === 0n || confirm('Sayaç sıfırlansın mı?')) { n = 0n; show(); } }, 'ghost'))), card(note('Keyfi büyüklükte tam sayı (BigInt) kullanır; sayı hiçbir zaman taşmaz veya yuvarlanmaz. Kadranı çevirdikçe her tıkta artar. Türkçe okunuşu desilyona kadar yazılır.')));
  } },

  '10.11': { mount(ctx) { // Dalga simülatörü (2D dalga denklemi)
    const cv = fullCv(ctx, 1), N = 160; let u = new Float32Array(N * N), up = new Float32Array(N * N), src = [], damp = .996, wall = new Uint8Array(N * N), mode = 'drop';
    const seg = segmented([['drop', 'Damla'], ['src', 'Kaynak ekle'], ['slit', 'Çift yarık']], mode, v => { mode = v; if (v === 'slit') { wall.fill(0); src = [[N / 2 | 0, 18]]; const y = N * .42 | 0; for (let x = 0; x < N; x++) if (!(Math.abs(x - N / 2 + 12) < 4 || Math.abs(x - N / 2 - 12) < 4)) { wall[x + y * N] = wall[x + (y + 1) * N] = 1; } } else { wall.fill(0); src = []; } });
    const img = new ImageData(N, N), off = document.createElement('canvas'); off.width = off.height = N; const og = off.getContext('2d');
    cv.c.addEventListener('pointerdown', e => { const [x, y] = ptr(cv, e), i = Math.floor(x / cv.w * N), j = Math.floor(y / cv.h * N); if (mode === 'src') { if (src.length < 4) src.push([i, j]); else src = [[i, j]]; ctx.fb.tick(true); } else { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const ii = i + a, jj = j + b; if (ii > 0 && jj > 0 && ii < N - 1 && jj < N - 1) u[ii + jj * N] += 1.6 * Math.exp(-(a * a + b * b) / 4); } ctx.fb.tick(); } });
    const drop = (i, j, A = 1.6) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const ii = i + a, jj = j + b; if (ii > 0 && jj > 0 && ii < N - 1 && jj < N - 1) u[ii + jj * N] += A * Math.exp(-(a * a + b * b) / 4); } };
    drop(N * .35 | 0, N * .4 | 0); drop(N * .65 | 0, N * .6 | 0); let idle = 0, touchedW = false; cv.c.addEventListener('pointerdown', () => { touchedW = true; }, { once: true });
    let t = 0; ctx.loop(dt => { const steps = 2; if (!touchedW && mode === 'drop' && (idle += dt) > 1.4) { idle = 0; drop(8 + Math.random() * (N - 16) | 0, 8 + Math.random() * (N - 16) | 0, 1.2); } for (let s = 0; s < steps; s++) { t += .12; for (const [i, j] of src) u[i + j * N] = Math.sin(t * 1.4) * 1.2;
        for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = i + j * N; if (wall[k]) { up[k] = 0; continue; } up[k] = (2 * u[k] - up[k] + .25 * (u[k - 1] + u[k + 1] + u[k - N] + u[k + N] - 4 * u[k])) * damp; } [u, up] = [up, u]; }
      const D = img.data; for (let k = 0; k < N * N; k++) { const v = u[k], o = k * 4; if (wall[k]) { D[o] = D[o + 1] = D[o + 2] = 120; D[o + 3] = 255; continue; } const a = Math.max(-1, Math.min(1, v * 1.4)); D[o] = a > 0 ? 40 + a * 215 : 10; D[o + 1] = 40 + Math.abs(a) * 160; D[o + 2] = a < 0 ? 60 - a * 195 : 60; D[o + 3] = 255; }
      og.putImageData(img, 0, 0); const g = cv.g; g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, cv.w, cv.h); g.fillStyle = '#fff'; for (const [i, j] of src) { g.beginPath(); g.arc((i + .5) / N * cv.w, (j + .5) / N * cv.h, 3, 0, 7); g.fill(); } void dt; });
    ctx.el.append(card(cv.wrap, h('div.spacer'), seg.el, row(btn('Durgunlaştır', () => { u.fill(0); up.fill(0); }, 'ghost'))), card(note('İki boyutlu dalga denklemi sonlu farklar yöntemiyle çözülür. Kırmızı tepe, mavi çukurdur. “Çift yarık” modunda Young deneyindeki girişim saçakları oluşur; birden çok kaynak ekleyerek yapıcı ve yıkıcı girişimi gör.')));
  } },

  '10.12': { mount(ctx) { // Evren ölçeği
    const O = [[-35, 'Planck uzunluğu', 'Fiziğin bilinen en küçük anlamlı ölçeği', '·'], [-18, 'Kuark (üst sınır)', 'Protonun içindeki temel parçacıklar', '⚛'], [-15, 'Proton', '≈ 1,7 femtometre', '🔴'], [-10, 'Hidrojen atomu', '≈ 0,1 nanometre', '⚛️'], [-8.7, 'DNA sarmalı genişliği', '2 nanometre', '🧬'], [-7, 'Virüs', '≈ 100 nm', '🦠'],
      [-5.2, 'Kırmızı kan hücresi', '≈ 7 mikrometre', '🩸'], [-4, 'İnsan saç teli kalınlığı', '≈ 0,1 mm', '〰'], [-2.7, 'Karınca', '≈ 2 mm', '🐜'], [0.23, 'İnsan', '1,7 m', '🧍'], [1.48, 'Mavi balina', '≈ 30 m', '🐋'], [2.5, 'Futbol sahası', '105 m', '🏟'], [3.95, 'Everest', '8 849 m', '🏔'],
      [6.2, 'Türkiye', '≈ 1 600 km', '🗺'], [7.1, 'Dünya', '12 756 km', '🌍'], [8.58, 'Dünya–Ay uzaklığı', '384 400 km', '🌙'], [9.14, 'Güneş', '1,39 milyon km', '☀️'], [11.17, 'Dünya yörüngesi (1 AB)', '150 milyon km', '🪐'], [13.4, 'Voyager 1 uzaklığı', '≈ 25 milyar km', '🛰'],
      [16, 'Bir ışık yılı', '9,46 trilyon km', '✨'], [16.6, 'En yakın yıldız', '4,2 ışık yılı', '⭐'], [21, 'Samanyolu', '≈ 100 000 ışık yılı', '🌌'], [22.4, 'Andromeda uzaklığı', '2,5 milyon ışık yılı', '🌀'], [24.5, 'Yerel Üstküme', '≈ 110 milyon ışık yılı', '🕸'], [26.94, 'Gözlenebilir evren', '≈ 93 milyar ışık yılı çap', '🔭']];
    const cv = fullCv(ctx, .9); let L = 0.23, target = L, drag = null; const name = h('div.readout.mid', { style: { textAlign: 'center' } }), desc = h('p.note.center');
    const k = knob({ min: -35, max: 27, step: .1, value: .2, perRev: 5, size: 200, label: 'ÖLÇEK', format: v => `10^${fmt(v, 1)}`, onChange: v => { target = v; } });
    cv.c.addEventListener('pointerdown', e => { cv.c.setPointerCapture(e.pointerId); drag = ptr(cv, e)[1]; }); cv.c.addEventListener('pointermove', e => { if (drag == null) return; const y = ptr(cv, e)[1]; target = Math.max(-35, Math.min(27, target + (y - drag) * .02)); drag = y; k.show(target); }); cv.c.addEventListener('pointerup', () => { if (drag != null) k.set(target); drag = null; });
    cv.c.addEventListener('wheel', e => { e.preventDefault(); target = Math.max(-35, Math.min(27, target + e.deltaY * .004)); k.set(target); }, { passive: false });
    let lastNear = null; ctx.loop(dt => { L += (target - L) * Math.min(1, dt * 6); const g = cv.g, W = cv.w, H = cv.h, cx = W / 2, cy = H / 2; g.fillStyle = '#04060d'; g.fillRect(0, 0, W, H);
      // each object drawn as a circle whose screen size = 10^(obj - L) × (H*.35)
      for (const [e, n, , ic] of O) { const s = Math.pow(10, e - L) * H * .35; if (s < 2 || s > W * 6) continue; const a = Math.min(1, Math.log10(s / 2) / 1.2) * Math.min(1, Math.log10(W * 6 / s) / .8);
        g.globalAlpha = a; g.strokeStyle = 'rgba(180,200,255,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, s, 0, 7); g.stroke();
        if (s > 26) { g.font = `${Math.min(64, s * .5)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (s < W * .6) g.fillText(ic, cx, cy - s + Math.min(64, s * .5) * .7); g.font = '12px system-ui'; g.fillStyle = '#dbe4ff'; g.fillText(n, cx, cy + s + 14 > H - 8 ? cy - s - 12 : cy + s + 14); } g.globalAlpha = 1; }
      const near = O.reduce((p, c) => Math.abs(c[0] - L) < Math.abs(p[0] - L) ? c : p); if (near !== lastNear) { lastNear = near; name.textContent = `${near[3]} ${near[1]}`; desc.textContent = `${near[2]} · 10^${fmt(near[0], 1)} m`; ctx.fb.tick(true); } });
    ctx.el.append(card(cv.wrap, name, desc), card(k.el, row(btn('Planck’a in', () => { k.set(-35); target = -35; }, 'ghost'), btn('İnsan', () => { k.set(.23); target = .23; }, 'ghost'), btn('Evrenin sınırı', () => { k.set(26.9); target = 26.9; }, 'ghost'))), card(note('62 büyüklük mertebesi: her çember bir nesnenin gerçek boyutunu gösterir. Kadranı çevir, ekranı dikey sürükle veya fare tekerleğini kullan. Değerler yaklaşık büyüklük mertebeleridir.')));
  } },
};
void readout; void label;
