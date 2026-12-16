// Hourglass renderer, shared by the tool (01.13) and its cube face.
// The glass is a real profile: sand volume is integrated row by row, so the top level, the funnel
// and the cone that grows in the lower bulb (at the angle of repose) always hold the same amount.

const REPOSE = Math.tan(32 * Math.PI / 180);       // dry sand settles at ~32°

// Half-width of a bulb at u = distance from the neck / bulb length (0…1).
function profile(u, n, R) {
  const swell = Math.pow(Math.sin(Math.min(1, u / .6) * Math.PI / 2), 1.1);
  const cap = u > .78 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .78) / .22, 2) * .72)) : 1;
  return (n + (R - n) * swell) * cap;
}

export class Hourglass {
  constructor() { this.key = ''; this.parts = []; this.splash = []; this.grainT = 0; }

  // Geometry for a glass of bulb length L (px) and max half-width R.
  build(L, R) {
    const key = `${L}|${R}`; if (key === this.key) return; this.key = key;
    const n = Math.max(1.5, R * .07), rows = Math.max(8, Math.round(L));
    this.L = L; this.R = R; this.n = n; this.rows = rows;
    this.hw = Float32Array.from({ length: rows + 1 }, (_, i) => profile(i / rows, n, R));
    // area from the neck up to row i (top bulb), and the sand volume: fills the bulb to 84%
    this.cum = new Float32Array(rows + 1);
    for (let i = 1; i <= rows; i++) this.cum[i] = this.cum[i - 1] + (this.hw[i - 1] + this.hw[i]) * (L / rows);
    this.V = this.cum[Math.round(rows * .84)];
  }
  // top bulb: distance from the neck of the sand surface holding area A
  levelTop(A) {
    const c = this.cum; let i = 0; while (i < this.rows && c[i + 1] < A) i++;
    const a0 = c[i], a1 = c[Math.min(this.rows, i + 1)];
    return (i + (a1 > a0 ? (A - a0) / (a1 - a0) : 0)) * this.L / this.rows;
  }
  // bottom bulb: height P of the cone peak above the bottom that holds area A
  peakBottom(A) {
    const L = this.L, rows = this.rows, dz = L / rows;
    const area = P => { let s = 0; for (let i = 0; i <= rows; i++) { const z = i * dz; if (z >= P) break; s += 2 * Math.min(this.hw[rows - i], (P - z) / REPOSE) * dz; } return s; };
    let lo = 0, hi = L * 1.6;
    for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (area(m) < A) lo = m; else hi = m; }
    return lo;
  }
  // a bulb (sy -1 top, 1 bottom) as a polygon, sampled every few rows
  bulb(sy) { const k = 'b' + sy; if (this[k] && this[k].key === this.key) return this[k].pts;
    const rows = this.rows, dz = this.L / rows, st = Math.max(1, Math.round(rows / 48)), pts = [];
    for (let i = 0; i <= rows; i += st) pts.push([-this.hw[i], sy * i * dz]);
    if (pts.length && pts[pts.length - 1][1] !== sy * this.L) pts.push([-this.hw[rows], sy * this.L]);
    for (let j = pts.length - 1; j >= 0; j--) pts.push([-pts[j][0], pts[j][1]]);
    this[k] = { key: this.key, pts }; return pts; }
  // the part of a polygon on the gravity side of a line, holding area A: the sand lies level
  pool(pts, gx, gy, A) {
    const clip = d => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], da = a[0] * gx + a[1] * gy - d, db = b[0] * gx + b[1] * gy - d;
      if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
    const area = q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
    let lo = Infinity, hi = -Infinity; for (const p of pts) { const d = p[0] * gx + p[1] * gy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    if (A >= area(pts)) return pts;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (area(clip(m)) > A) lo = m; else hi = m; }
    return clip(lo);
  }

  // g: 2D context in CSS px. Draws centred in (w, h).
  // o: { top 0…1, angle (deg, how it is drawn), sandAngle (deg, its tilt against real gravity; default angle), running, colors: { sand, sand2, glass, frame, frame2 }, detail: 0 (face) | 1 (tool), dt }
  draw(g, w, h, o) {
    const detail = o.detail ?? 1, ang = (o.angle || 0) * Math.PI / 180;
    // fit: standing it needs height, lying it needs width
    const capH = Math.max(4, h * .045), Lstand = (h * .9 - capH * 2) / 2;
    const s = Math.abs(Math.sin(ang)), fitLying = Math.min(1, (w * .92) / (Lstand * 2 + capH * 2));
    const scale = 1 + (fitLying - 1) * s;
    const L = Math.round(Lstand * scale), R = Math.round(Math.min(w * .3, L * .62) * (detail ? 1 : 1.05));
    this.build(L, R);
    const n = this.n, cH = capH * scale, cW = R * 1.32;
    const top = Math.max(0, Math.min(1, o.top)), At = top * this.V, Ab = (1 - top) * this.V;
    const c = o.colors;

    g.save(); g.translate(w / 2, h / 2); g.rotate(ang);
    const glassPath = () => {
      const p = new Path2D(), rows = this.rows, dz = L / rows;
      p.moveTo(-this.hw[rows], -L);
      for (let i = rows; i >= 0; i--) p.lineTo(-this.hw[i], -i * dz);
      for (let i = 0; i <= rows; i++) p.lineTo(-this.hw[i], i * dz);
      p.lineTo(this.hw[rows], L);
      for (let i = rows; i >= 0; i--) p.lineTo(this.hw[i], i * dz);
      for (let i = 0; i <= rows; i++) p.lineTo(this.hw[i], -i * dz);
      p.closePath(); return p;
    };
    const gp = glassPath();

    // glass body (a faint tint behind the sand)
    g.fillStyle = c.glassFill; g.fill(gp);

    g.save(); g.clip(gp);
    const sandFill = (path, y0, y1) => { const gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, c.sand2); gr.addColorStop(.35, c.sand); gr.addColorStop(.7, c.sand); gr.addColorStop(1, c.sand2); g.fillStyle = gr; g.fill(path); };
    // tilted (turning, or lying on its side): the sand in each bulb lies level, across the real gravity
    const ga = ((o.sandAngle ?? o.angle ?? 0) * Math.PI / 180), gx = Math.sin(ga), gy = Math.cos(ga), upright = gy > .9994;
    if (!upright) for (const [sy, A] of [[-1, At], [1, Ab]]) { if (A <= .5) continue;
      const q = this.pool(this.bulb(sy), gx, gy, A), p = new Path2D(); q.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); sandFill(p); }
    // top sand: from the neck up to the level, a funnel dips where it drains
    if (upright && At > .5) {
      const lv = this.levelTop(At), rows = this.rows, dz = L / rows, li = Math.min(rows, Math.round(lv / dz));
      const hwL = this.hw[li], dip = o.running ? Math.min(lv * .5, hwL * .35) : 0;
      const p = new Path2D(); p.moveTo(-this.hw[0], 0);
      for (let i = 0; i <= li; i++) p.lineTo(-this.hw[i], -i * dz);
      const steps = 16;
      for (let k = 0; k <= steps; k++) { const x = -hwL + 2 * hwL * k / steps, q = 1 - Math.abs(x) / Math.max(1, hwL); p.lineTo(x, -lv + dip * Math.pow(q, 2.2)); }
      for (let i = li; i >= 0; i--) p.lineTo(this.hw[i], -i * dz);
      p.closePath(); sandFill(p);
    }
    // bottom: a cone at the angle of repose, clipped by the glass
    let peakY = L;
    if (upright && Ab > .5) {
      const P = this.peakBottom(Ab), rows = this.rows, dz = L / rows; peakY = L - P;
      const p = new Path2D(); p.moveTo(-this.hw[rows], L);
      for (let i = 0; i <= rows; i++) { const z = i * dz; if (z > P) break; p.lineTo(-Math.min(this.hw[rows - i], (P - z) / REPOSE), L - z); }
      p.lineTo(0, L - P);
      for (let i = rows; i >= 0; i--) { const z = i * dz; if (z > P) continue; p.lineTo(Math.min(this.hw[rows - i], (P - z) / REPOSE), L - z); }
      p.lineTo(this.hw[rows], L); p.closePath(); sandFill(p);
    }
    // the stream through the neck and the grains bouncing off the peak
    if (o.running && top > 0) {
      g.fillStyle = c.sand;
      const sw = Math.max(1, n * .9);
      g.globalAlpha = .9; g.fillRect(-sw / 2, -2, sw, peakY + 2); g.globalAlpha = 1;
      if (detail) {
        const dt = o.dt || .016;
        for (let k = 0; k < 3; k++) if (Math.random() < .9) this.parts.push({ x: (Math.random() - .5) * sw * 1.4, y: Math.random() * 6, v: 60 + Math.random() * 60 });
        g.fillStyle = c.sand;
        this.parts = this.parts.filter(q => { q.v += 900 * dt; q.y += q.v * dt; if (q.y >= peakY) { if (Math.random() < .35) this.splash.push({ x: q.x, y: peakY, vx: (Math.random() - .5) * 70, vy: -30 - Math.random() * 50, life: .35 }); return false; } g.fillRect(q.x - .8, q.y, 1.6, 2.4); return true; });
        this.splash = this.splash.filter(q => { q.life -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.life <= 0 || q.y > peakY + 3) return false; g.globalAlpha = Math.max(0, q.life / .35); g.fillRect(q.x - .7, q.y - .7, 1.4, 1.4); g.globalAlpha = 1; return true; });
      }
    } else { this.parts.length = 0; this.splash.length = 0; }
    // glass highlights: a long reflection on each bulb
    const hl = g.createLinearGradient(-R, 0, R, 0);
    hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(.16, 'rgba(255,255,255,.18)'); hl.addColorStop(.26, 'rgba(255,255,255,0)');
    hl.addColorStop(.8, 'rgba(255,255,255,0)'); hl.addColorStop(.9, 'rgba(255,255,255,.07)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fill(gp);
    g.restore();

    g.lineWidth = detail ? 1.6 : 1.1; g.strokeStyle = c.glass; g.stroke(gp);

    // frame: two caps joined by three posts (two visible)
    const post = Math.max(2, cW * .07);
    const fr = g.createLinearGradient(-cW, 0, cW, 0); fr.addColorStop(0, c.frame2); fr.addColorStop(.45, c.frame); fr.addColorStop(1, c.frame2);
    g.fillStyle = fr;
    for (const sx of [-1, 1]) { g.beginPath(); g.roundRect(sx * (cW - post * 1.6) - post / 2, -L - cH * .2, post, 2 * L + cH * .4, post / 2); g.fill(); }
    for (const sy of [-1, 1]) {
      g.beginPath(); g.roundRect(-cW - post, sy > 0 ? L : -L - cH, 2 * (cW + post), cH, Math.min(cH / 2, 6)); g.fill();
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-cW - post + 3, sy > 0 ? L + 1 : -L - cH + 1, 2 * (cW + post) - 6, 1); g.fillStyle = fr;
    }
    g.restore();
  }
}
