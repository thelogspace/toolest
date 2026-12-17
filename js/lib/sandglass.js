// A physical hourglass: ~2600 sand grains, each a disc moved by gravity, contacts and friction
// (position-based dynamics with static/kinetic friction, so the sand piles at its angle of repose,
// forms a crater above the neck and slides when the glass turns). The glass is defined in its own
// frame (bulb length 1, neck at y = 0, bulb A above, bulb B below); gravity comes in that frame, so
// turning the glass or tilting the phone simply turns gravity.
// Time stays exact: the neck acts as a valve that lets grains through only while the upper bulb holds
// more grains than the timer says it should; the physics decides how they fall and pile.

const N_DEFAULT = 2600;
const RW = .6, NECK = .042, ROWS = 400;                 // max half-width, neck half-width (bulb length = 1)
const G = 70;                                           // gravity, bulb lengths / s²
const MU_S = .66, MU_K = .46, MU_W = .26;   // grain friction: static (sets the angle of repose, ~33° like dry sand) and kinetic; glass is smoother

function profile(u) {
  const swell = Math.pow(Math.sin(Math.min(1, u / .6) * Math.PI / 2), 1.1);
  const cap = u > .78 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .78) / .22, 2) * .72)) : 1;
  return (NECK + (RW - NECK) * swell) * cap;
}
// half-width table and its slope, by |y|
const HW = new Float32Array(ROWS + 1), DHW = new Float32Array(ROWS + 1);
for (let i = 0; i <= ROWS; i++) HW[i] = profile(i / ROWS);
for (let i = 0; i <= ROWS; i++) DHW[i] = (HW[Math.min(ROWS, i + 1)] - HW[Math.max(0, i - 1)]) / ((Math.min(ROWS, i + 1) - Math.max(0, i - 1)) / ROWS);
const hwAt = a => { const f = Math.min(1, a) * ROWS, i = f | 0, t = f - i; return i >= ROWS ? HW[ROWS] : HW[i] + (HW[i + 1] - HW[i]) * t; };
const dhwAt = a => DHW[Math.min(ROWS, Math.round(Math.min(1, a) * ROWS))];
// area of one bulb
let BULB = 0; for (let i = 1; i <= ROWS; i++) BULB += (HW[i - 1] + HW[i]) / ROWS;

export class SandGlass {
  constructor(n = N_DEFAULT) {
    this.n = n;
    // sand fills ~62% of a bulb at ~85% packing: the cone it builds below stays clear of the neck
    this.r = Math.sqrt(BULB * .62 * .85 / (n * Math.PI));
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.px = new Float32Array(n); this.py = new Float32Array(n);
    this.fx = new Float32Array(n); this.fy = new Float32Array(n);   // where each grain was when the frame began (motion streaks)
    this.side = new Int8Array(n); this.shade = new Uint8Array(n); this.calm = new Uint8Array(n); this.awake = n;
    for (let i = 0; i < n; i++) this.shade[i] = Math.random() * 4 | 0;
    const cs = this.r * 2; this.cell = cs; this.gw = Math.ceil(1.4 / cs) + 2; this.gh = Math.ceil(2.1 / cs) + 2;
    this.head = new Int32Array(this.gw * this.gh); this.next = new Int32Array(n);
    this.upper = -1;          // which bulb is up: -1 = A (y < 0), +1 = B
    this.upperCount = 0;
  }
  // Lay the sand down at rest: `up` grains in the upper bulb (against the neck), the rest at the far end of the lower one.
  seed(upFrac, upper = this.upper) {
    const n = this.n, r = this.r, d = r * 2.02, pts = [];
    for (let row = 0, y = -1 + r; y < 1 - r; row++, y += d * .866) {
      for (let x = -RW + (row & 1 ? d / 2 : 0); x < RW; x += d) if (this.inside(x, y) > r * 1.05) pts.push([x, y]);
    }
    const nUp = Math.max(0, Math.min(n, Math.round(upFrac * n)));
    const upPts = pts.filter(p => Math.sign(p[1]) === upper).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
    const loPts = pts.filter(p => Math.sign(p[1]) === -upper).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    let k = 0;
    for (let i = 0; i < nUp && i < upPts.length; i++, k++) this.place(k, upPts[i][0], upPts[i][1], upper);
    for (let i = 0; k < n && i < loPts.length; i++, k++) this.place(k, loPts[i][0], loPts[i][1], -upper);
    for (; k < n; k++) this.place(k, 0, -upper * .9, -upper);   // (never happens with these sizes)
    this.upper = upper; this.recount(); this.calm.fill(0); this.lastG = null; this.fx.set(this.x); this.fy.set(this.y);
  }
  place(i, x, y, s) { this.x[i] = this.px[i] = x + (Math.random() - .5) * this.r * .1; this.y[i] = this.py[i] = y; this.side[i] = s; }
  recount() { let c = 0; for (let i = 0; i < this.n; i++) if (this.side[i] === this.upper) c++; this.upperCount = c; return c; }
  // the glass turned 180° and is now drawn upright again: same picture, the bulbs swap names
  mirror() {
    for (let i = 0; i < this.n; i++) { this.x[i] = -this.x[i]; this.y[i] = -this.y[i]; this.px[i] = -this.px[i]; this.py[i] = -this.py[i]; this.side[i] = -this.side[i]; }
    this.recount(); this.calm.fill(0); this.lastG = null; this.fx.set(this.x); this.fy.set(this.y);
  }
  setUpper(s) { if (s !== this.upper) { this.upper = s; this.recount(); } }
  // signed distance to the glass wall (inside > 0), and the inward normal
  inside(x, y) { const a = Math.abs(y); return Math.min(hwAt(a) - Math.abs(x), 1 - a); }
  wall(x, y, out) {
    const a = Math.abs(y), sy = y < 0 ? -1 : 1, sx = x < 0 ? -1 : 1;
    const nx = -sx, ny = dhwAt(a) * sy, m = Math.hypot(nx, ny), ds = (hwAt(a) - Math.abs(x)) / m, de = 1 - a;
    if (ds < de) { out[0] = ds; out[1] = nx / m; out[2] = ny / m; } else { out[0] = de; out[1] = 0; out[2] = -sy; }
  }

  // Advance by dt seconds. gx, gy: gravity direction in the glass frame (unit or shorter).
  // target: how many grains the upper bulb should hold now (null: the neck is closed both ways).
  step(dt, gx, gy, target) {
    // a turn of the gravity (the glass turning, the phone tilting) wakes every grain
    const ga = Math.atan2(gx, gy);
    if (this.lastG == null || Math.abs(Math.atan2(Math.sin(ga - this.lastG), Math.cos(ga - this.lastG))) > .02) { this.calm.fill(0); this.lastG = ga; }
    this.fx.set(this.x); this.fy.set(this.y);
    const sub = Math.min(6, Math.max(3, Math.ceil(dt * 300))), h = Math.min(dt, 1 / 30) / sub;
    for (let s = 0; s < sub; s++) this.substep(h, gx * G, gy * G, target, gx, gy);
  }
  substep(h, ax, ay, target, ux, uy) {
    const n = this.n, r = this.r, D = 2 * r, D2 = D * D, X = this.x, Y = this.y, PX = this.px, PY = this.py, calm = this.calm;
    const h2 = h * h, vmax = r * 1.1, SLEEP = 24;
    // integrate the awake grains (speed capped: a falling grain never skips a neighbour)
    // now and then a patch of sleeping sand is woken all at once: sand that rests settles again at once, a lump
    // left clinging after the sand around it slid away (sleepers hold each other up) gets its chance to slide
    if (this.idx && Math.random() < .05) {
      const k = Math.random() * n | 0, R2 = (r * 10) ** 2;
      if (calm[k] >= SLEEP) for (let i = 0; i < n; i++) { const dx = X[i] - X[k], dy = Y[i] - Y[k]; if (dx * dx + dy * dy < R2) calm[i] = 0; }
    }
    let awake = 0;
    for (let i = 0; i < n; i++) {
      if (calm[i] >= SLEEP) { PX[i] = X[i]; PY[i] = Y[i]; continue; }
      awake++;
      let vx = (X[i] - PX[i]) * .997, vy = (Y[i] - PY[i]) * .997; PX[i] = X[i]; PY[i] = Y[i];
      vx += ax * h2; vy += ay * h2; const v = Math.hypot(vx, vy); if (v > vmax) { vx *= vmax / v; vy *= vmax / v; }
      // a grain in free fall (fast, along gravity) loses its sideways kick: the stream stays a thin thread
      if (v > vmax * .7) { const al = (vx * ux + vy * uy) / (v || 1); if (al > .8) { const sx = vx - al * v * ux, sy = vy - al * v * uy; vx -= sx * .18; vy -= sy * .18; } }
      X[i] += vx; Y[i] += vy;
    }
    this.awake = awake;
    if (!awake && target == null) return;
    // the neck valve: grains waiting above an open neck are woken
    let allow = target == null ? 0 : Math.max(0, this.upperCount - target);
    if (allow > 0) for (let i = 0; i < n; i++) { const u = Y[i] * this.upper; if (u >= 0 && u < .08 && Math.abs(X[i]) < NECK * 3) calm[i] = 0; }
    // spatial hash (counting sort by cell)
    const cs = this.cell, gw = this.gw, gh = this.gh, nc = gw * gh, start = this.cstart || (this.cstart = new Int32Array(nc + 1)), idx = this.idx || (this.idx = new Int32Array(n)), cellOf = this.cellOf || (this.cellOf = new Int32Array(n));
    start.fill(0);
    for (let i = 0; i < n; i++) { let cx = ((X[i] + .7) / cs) | 0, cy = ((Y[i] + 1.05) / cs) | 0; cx = cx < 0 ? 0 : cx >= gw ? gw - 1 : cx; cy = cy < 0 ? 0 : cy >= gh ? gh - 1 : cy; const c = cx + cy * gw; cellOf[i] = c; start[c + 1]++; }
    for (let c = 0; c < nc; c++) start[c + 1] += start[c];
    const fill = this.cfill || (this.cfill = new Int32Array(nc)); fill.set(start.subarray(0, nc));
    for (let i = 0; i < n; i++) idx[fill[cellOf[i]]++] = i;
    // contacts. Lower grains (along gravity) count as heavier, so a pile carries its weight in one pass
    // (mass scaling / shock propagation); sleeping grains do not move.
    const KH = 6;   // ≈ the slope of 1/(1+e^(−24·z)) at 0
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < n; i++) {
        const ai = calm[i] < SLEEP, c = cellOf[i], ci = c % gw, cj = (c - ci) / gw;
        for (let yy = cj - 1; yy <= cj + 1; yy++) { if (yy < 0 || yy >= gh) continue;
          for (let xx = ci - 1; xx <= ci + 1; xx++) { if (xx < 0 || xx >= gw) continue;
            const cc = xx + yy * gw;
            for (let q = start[cc], qe = start[cc + 1]; q < qe; q++) {
              const j = idx[q]; if (j <= i) continue;
              const aj = calm[j] < SLEEP; if (!ai && !aj) continue;
              const dx = X[j] - X[i], dy = Y[j] - Y[i], d2 = dx * dx + dy * dy; if (d2 >= D2 || d2 < 1e-14) continue;
              const d = Math.sqrt(d2), pen = D - d, nx = dx / d, ny = dy / d;
              // share of the push each one takes
              let wi, wj;
              if (!ai) { wi = 0; wj = 1; } else if (!aj) { wi = 1; wj = 0; }
              else { let t = .5 + KH * ((Y[j] - Y[i]) * uy + (X[j] - X[i]) * ux); t = t < .1 ? .1 : t > .9 ? .9 : t; wi = t; wj = 1 - t; }
              X[i] -= nx * pen * wi; Y[i] -= ny * pen * wi; X[j] += nx * pen * wj; Y[j] += ny * pen * wj;
              // friction: undo (part of) the sideways slip between the two during this step
              const rx = (X[j] - PX[j]) - (X[i] - PX[i]), ry = (Y[j] - PY[j]) - (Y[i] - PY[i]), rn = rx * nx + ry * ny;
              const tx = rx - rn * nx, ty = ry - rn * ny, tl = Math.sqrt(tx * tx + ty * ty);
              if (tl > 1e-12) { const k = tl < MU_S * pen ? 1 : Math.min(1, MU_K * pen / tl); X[i] += tx * k * wi; Y[i] += ty * k * wi; X[j] -= tx * k * wj; Y[j] -= ty * k * wj; }
            }
          }
        }
      }
    }
    // the glass, the neck, and who may sleep
    const up = this.upper, hot = this.hot || (this.hot = new Uint8Array(nc)); hot.fill(0);
    // thresholds are speeds (tuned at 300 substeps a second), so the sand behaves the same at any frame rate.
    // Anything that moves at all wakes its sleeping neighbours: a sleeper is an immovable support, and one left
    // hanging over a gap would hold the sand up like a ceiling.
    const hs = h * 300, still = (r * .1 * hs) ** 2, fast = (r * .15 * hs) ** 2;
    for (let i = 0; i < n; i++) {
      if (calm[i] >= SLEEP) continue;
      let x = X[i], y = Y[i];
      const a = y < 0 ? -y : y, sy = y < 0 ? -1 : 1, sx = x < 0 ? -1 : 1;
      const f = Math.min(1, a) * ROWS, k0 = f | 0, hw = k0 >= ROWS ? HW[ROWS] : HW[k0] + (HW[k0 + 1] - HW[k0]) * (f - k0), dh = DHW[k0 > ROWS ? ROWS : k0];
      const m = Math.sqrt(1 + dh * dh), ds = (hw - (x < 0 ? -x : x)) / m, de = 1 - a;
      let pen = 0, wx = 0, wy = 0;
      if (ds < de) { if (ds < r) { pen = r - ds; wx = -sx / m; wy = dh * sy / m; } } else if (de < r) { pen = r - de; wy = -sy; }
      if (pen > 0) { x += wx * pen; y += wy * pen;
        const mx = x - PX[i], my = y - PY[i], mn = mx * wx + my * wy, tx = mx - mn * wx, ty = my - mn * wy, tl = Math.sqrt(tx * tx + ty * ty);
        if (tl > 1e-12) { const k = tl < MU_W * pen ? 1 : Math.min(1, MU_W * .7 * pen / tl); x -= tx * k; y -= ty * k; } }
      const s = this.side[i], ns = y < 0 ? -1 : y > 0 ? 1 : s;
      if (ns !== s) {
        if (s === up && allow > 0) { allow--; this.upperCount--; this.side[i] = ns; x *= .25; PX[i] = x; }   // through the neck: into the thread, straight down
        else { y = s * 1e-4; if ((PY[i] - y) * s < 0) PY[i] = y; }   // held at the neck
      }
      X[i] = x; Y[i] = y;
      const mv = (x - PX[i]) ** 2 + (y - PY[i]) ** 2;
      if (mv < still) calm[i]++; else { calm[i] = 0; if (mv > fast) hot[cellOf[i]] = 1; }
    }
    // a moving grain wakes the sleepers around it (whatever it leaves or hits may give way)
    for (let i = 0; i < n; i++) {
      if (calm[i] < SLEEP) continue;
      const c = cellOf[i], ci = c % gw, cj = (c - ci) / gw;
      outer: for (let yy = Math.max(0, cj - 1); yy <= Math.min(gh - 1, cj + 1); yy++) for (let xx = Math.max(0, ci - 1); xx <= Math.min(gw - 1, ci + 1); xx++) if (hot[xx + yy * gw]) { calm[i] = 0; break outer; }
    }
  }

  // Draw into g (CSS px), centred in w×h, turned by angle (deg, clockwise).
  // colors: sand, sand2, glass, glassFill, glassEdge, glow, wood, wood2, woodHi
  draw(g, w, h, angle, c, stream) {
    const a = angle * Math.PI / 180, cA = Math.abs(Math.cos(a)), sA = Math.abs(Math.sin(a));
    const W0 = 2 * (RW * 1.32 + .07), H0 = 2.2;
    const L = Math.min(w * .94 / (cA * W0 + sA * H0), h * .94 / (sA * W0 + cA * H0));
    // a warm pool of light behind the glass (screen space)
    const R = Math.max(w, h) * .5, glow = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, R);
    glow.addColorStop(0, c.glow); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.rotate(a); g.scale(L, L);
    const lw = 1 / L, TAU = Math.PI * 2;
    const gp = this.path || (this.path = (() => {
      const p = new Path2D(), st = 4;
      p.moveTo(-HW[ROWS], -1);
      for (let i = ROWS; i >= 0; i -= st) p.lineTo(-HW[i], -i / ROWS);
      for (let i = 0; i <= ROWS; i += st) p.lineTo(-HW[i], i / ROWS);
      p.lineTo(HW[ROWS], 1);
      for (let i = ROWS; i >= 0; i -= st) p.lineTo(HW[i], i / ROWS);
      for (let i = 0; i <= ROWS; i += st) p.lineTo(HW[i], -i / ROWS);
      p.closePath(); return p; })());
    // the light stays on the screen's upper left while the glass turns: its direction in the glass frame
    const lx = -.6 * Math.cos(a) - .8 * Math.sin(a), ly = .6 * Math.sin(a) - .8 * Math.cos(a);
    // inside the glass: a faint tint that thickens toward the walls
    g.save(); g.clip(gp);
    const tint = g.createLinearGradient(-RW, 0, RW, 0);
    tint.addColorStop(0, c.glassEdge); tint.addColorStop(.3, c.glassFill); tint.addColorStop(.7, c.glassFill); tint.addColorStop(1, c.glassEdge);
    g.fillStyle = tint; g.fill(gp);
    // sand: a dark body that closes the gaps, round grains in four shades, and a glint on some of them
    if (!this.cols || this.colKey !== c.sand + c.sand2) {
      this.colKey = c.sand + c.sand2;
      this.cols = [0, 1, 2, 3].map(k => mix(c.sand2, c.sand, .3 + k * .233));
      this.body = mix(c.sand2, '#000000', .28); this.glint = mix(c.sand, '#ffffff', .55);
    }
    const r = this.r, n = this.n, X = this.x, Y = this.y, SH = this.shade;
    const disc = (rad, test) => { g.beginPath(); for (let i = 0; i < n; i++) if (test(i)) { g.moveTo(X[i] + rad, Y[i]); g.arc(X[i], Y[i], rad, 0, TAU); } };
    disc(r * 1.7, () => true); g.fillStyle = this.body; g.fill();
    for (let k = 0; k < 4; k++) { disc(r * 1.22, i => SH[i] === k); g.fillStyle = this.cols[k]; g.fill(); }
    // grains in flight are drawn along the path they took this frame: falling sand reads as a flow, not as dots
    const FX = this.fx, FY = this.fy, fly = (r * 2.4) ** 2;
    g.lineCap = 'round'; g.lineWidth = r * 2.2;
    for (let k = 0; k < 4; k++) {
      g.beginPath(); let any = false;
      for (let i = 0; i < n; i++) if (SH[i] === k) { const dx = X[i] - FX[i], dy = Y[i] - FY[i]; if (dx * dx + dy * dy > fly) { g.moveTo(FX[i], FY[i]); g.lineTo(X[i], Y[i]); any = true; } }
      if (any) { g.globalAlpha = .8; g.strokeStyle = this.cols[k]; g.stroke(); }
    }
    g.globalAlpha = 1;
    const ox = lx * r * .45, oy = ly * r * .45, gr = r * .32;
    g.beginPath(); for (let i = 0; i < n; i += 5) if (SH[i] === 3) { g.moveTo(X[i] + ox + gr, Y[i] + oy); g.arc(X[i] + ox, Y[i] + oy, gr, 0, TAU); }
    g.globalAlpha = .5; g.fillStyle = this.glint; g.fill(); g.globalAlpha = 1;
    // a stream of the finest sand while it runs, from the neck down to the top of the pile: a faint core and
    // grains that shimmer in it from frame to frame (the simulated grains fall through it)
    if (stream) {
      const s = this.upper, gy = stream.gy;
      if (gy * -s > .5) {
        // down to the top of the pile: the grains that lie there, not the ones falling past
        let end = .98; const rest = (r * .6) ** 2; for (let i = 0; i < n; i++) if (this.side[i] === -s && Math.abs(X[i]) < r * 2.5 && (X[i] - FX[i]) ** 2 + (Y[i] - FY[i]) ** 2 < rest) end = Math.min(end, Math.abs(Y[i]));
        const dir = -s, th = g.createLinearGradient(0, 0, 0, dir * end);
        th.addColorStop(0, c.sand); th.addColorStop(1, this.cols[1]);
        g.globalAlpha = .45; g.fillStyle = th; g.fillRect(-r * .55, dir > 0 ? 0 : -end, r * 1.1, end);
        const step = r * .7, t = this.flowT = ((this.flowT || 0) + step * .55) % step;
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          for (let y = t + k * step / 4; y < end; y += step) { const w = r * (.25 + .2 * Math.min(1, y / .25)), x = (Math.random() - .5) * w * 2, rr = r * (.42 + Math.random() * .2); g.moveTo(x + rr, dir * y); g.arc(x, dir * y, rr, 0, TAU); }
          g.globalAlpha = .9; g.fillStyle = this.cols[k]; g.fill();
        }
        g.globalAlpha = 1;
      }
    }
    // the wall's thickness catches a little light all round, inside
    g.lineWidth = .05; g.strokeStyle = 'rgba(210,230,255,.07)'; g.stroke(gp);
    g.restore();
    // reflections: a long curved streak down each bulb on the lit side, a weaker one opposite
    const side = lx < 0 ? -1 : 1, k = Math.min(1, Math.abs(lx) / .6 + .25);
    const streak = (sx, inset, u0, u1, sgn) => { const p = new Path2D(); for (let u = u0; u <= u1 + 1e-6; u += .02) { const x = sx * hwAt(u) * inset, y = sgn * u; u === u0 ? p.moveTo(x, y) : p.lineTo(x, y); } return p; };
    g.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      const near = streak(side, .8, .2, .86, sgn), far = streak(-side, .86, .3, .8, sgn);
      g.lineWidth = .06; g.strokeStyle = `rgba(255,255,255,${(.07 * k).toFixed(3)})`; g.stroke(near);
      g.lineWidth = .016; g.strokeStyle = `rgba(255,255,255,${(.32 * k).toFixed(3)})`; g.stroke(near);
      g.lineWidth = .022; g.strokeStyle = `rgba(255,255,255,${(.08 * k).toFixed(3)})`; g.stroke(far);
    }
    // the glass outline: a soft halo, then a crisp edge
    g.lineWidth = 5 * lw; g.strokeStyle = 'rgba(200,220,255,.06)'; g.stroke(gp);
    g.lineWidth = 1.5 * lw; g.strokeStyle = c.glass; g.stroke(gp);
    // frame: turned walnut posts and two caps, lit from the same side as the glass
    const cW = RW * 1.32, post = .07, cH = .1;
    for (const sx of [-1, 1]) {
      const x0 = sx * (cW - post * 1.6), pg = g.createLinearGradient(x0 - post * .8, 0, x0 + post * .8, 0);
      const lit = lx < 0 ? [c.woodHi, c.wood, c.wood2] : [c.wood2, c.wood, c.woodHi];
      pg.addColorStop(0, lit[0]); pg.addColorStop(.5, lit[1]); pg.addColorStop(1, lit[2]);
      g.fillStyle = pg;
      g.beginPath(); g.roundRect(x0 - post / 2, -1, post, 2, post / 2); g.fill();
      // beads where a lathe would leave them
      for (const yb of [-.62, 0, .62]) { g.beginPath(); g.ellipse(x0, yb, post * .78, .032, 0, 0, TAU); g.fill(); }
      for (const yb of [-.97, .97]) { g.beginPath(); g.ellipse(x0, yb, post * .7, .04, 0, 0, TAU); g.fill(); }
    }
    for (const sy of [-1, 1]) {
      const y0 = sy > 0 ? 1 : -1 - cH, X0 = -cW - post, Wc = 2 * (cW + post);
      const cg = g.createLinearGradient(0, y0, 0, y0 + cH), up = ly < 0;
      cg.addColorStop(0, up ? c.woodHi : c.wood2); cg.addColorStop(.45, c.wood); cg.addColorStop(1, up ? c.wood2 : c.woodHi);
      g.fillStyle = cg; g.beginPath(); g.roundRect(X0, y0, Wc, cH, cH / 2); g.fill();
      // the lip that holds the glass, a step narrower, on the side that faces it
      const lipH = cH * .38, ly0 = sy > 0 ? y0 - lipH * .6 : y0 + cH - lipH * .4;
      g.beginPath(); g.roundRect(X0 + Wc * .12, ly0, Wc * .76, lipH, lipH / 2); g.fill();
      // grain lines in the wood
      g.fillStyle = 'rgba(0,0,0,.16)';
      for (let j = 0; j < 3; j++) g.fillRect(X0 + .06 + j * .05, y0 + cH * (.3 + j * .2), Wc - .12 - j * .1, lw);
      // a lit rim on the edge that faces the light
      const e = up ? y0 + .012 : y0 + cH - .012 - lw;
      g.fillStyle = `rgba(255,236,210,${(.22 * Math.abs(ly)).toFixed(3)})`; g.fillRect(X0 + .04, e, Wc - .08, lw * 1.2);
    }
    g.restore();
  }
}
function mix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

// The glass's angle: turns like a hand turns it, speeding up and slowing down smoothly (quintic ease, zero speed and
// acceleration at both ends; a new target mid-turn starts from the current speed). Advanced by the caller's frame time,
// the same clock the sand runs on.
export class Turner {
  constructor(v = 0) { this.value = v; this.v = 0; this.a = null; }
  get moving() { return !!this.a; }
  set(v) { this.value = v; this.v = 0; this.a = null; }
  to(target, sec) {
    const d = Math.abs(target - this.value);
    if (d < 1e-3 && !this.a) { this.value = target; return Promise.resolve(); }
    const T = sec ?? (.35 + .45 * Math.min(1, d / 180));
    return new Promise(res => { this.a = { x0: this.value, x1: target, v0: this.v * T, t: 0, T, res }; });
  }
  step(dt) {
    const A = this.a; if (!A) return;
    A.t = Math.min(A.T, A.t + dt); const s = A.t / A.T, s2 = s * s, s3 = s2 * s, s4 = s3 * s, s5 = s4 * s;
    const h5 = 10 * s3 - 15 * s4 + 6 * s5, h1 = s - 6 * s3 + 8 * s4 - 3 * s5;
    const d5 = 30 * s2 - 60 * s3 + 30 * s4, d1 = 1 - 18 * s2 + 32 * s3 - 15 * s4;
    this.value = A.x0 + (A.x1 - A.x0) * h5 + A.v0 * h1;
    this.v = ((A.x1 - A.x0) * d5 + A.v0 * d1) / A.T;
    if (s >= 1) { this.value = A.x1; this.v = 0; this.a = null; A.res(); }
  }
}
