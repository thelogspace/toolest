// Sky renderer for the star tools (11.02, 11.03, 11.11). Real positions only: the bundled catalogue
// (stardata.js, J2000, precessed to the date) and the Sun, Moon and planets from astro.js.
// Two views: 'dome' (the whole sky overhead: centre = zenith, rim = horizon; held above your head, so
// east is on the left) and 'look' (a window towards one direction, panned by drag or by the phone).
import { jd, gmst, sun, moon, moonIllumination, planet, PLANETS } from './astro.js';
import { refraction, drawMoon } from './sky.js';

const R = Math.PI / 180;
let DATA = null, VEC = null;
export async function loadSky() {
  if (DATA) return DATA;
  DATA = await import('./stardata.js');
  const S = DATA.STARS, n = S.length / 4; VEC = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const ra = S[i * 4] * R, de = S[i * 4 + 1] * R, c = Math.cos(de); VEC[i * 3] = c * Math.cos(ra); VEC[i * 3 + 1] = c * Math.sin(ra); VEC[i * 3 + 2] = Math.sin(de); }
  return DATA;
}
export const skyData = () => DATA;

// precession J2000 → date (IAU 1976), as a 3×3 matrix
function precession(j) {
  const T = (j - 2451545) / 36525, as = 1 / 3600 * R;
  const z = (2306.2181 * T + 1.09468 * T * T + .018203 * T ** 3) * as, Z = (2306.2181 * T + .30188 * T * T + .017998 * T ** 3) * as, th = (2004.3109 * T - .42665 * T * T - .041833 * T ** 3) * as;
  const cz = Math.cos(z), sz = Math.sin(z), cZ = Math.cos(Z), sZ = Math.sin(Z), ct = Math.cos(th), st = Math.sin(th);
  return [cZ * ct * cz - sZ * sz, -cZ * ct * sz - sZ * cz, -cZ * st, sZ * ct * cz + cZ * sz, -sZ * ct * sz + cZ * cz, -sZ * st, st * cz, -st * sz, ct];
}
const mul = (a, b) => [0, 1, 2].flatMap(i => [0, 1, 2].map(k => a[i * 3] * b[k] + a[i * 3 + 1] * b[3 + k] + a[i * 3 + 2] * b[6 + k]));

// Frame: equatorial (of J2000) → local East-North-Up, for a moment and a place.
export function frame(date, lat, lon) {
  const j = jd(date), L = (gmst(j) + lon) * R, f = lat * R, sL = Math.sin(L), cL = Math.cos(L), sf = Math.sin(f), cf = Math.cos(f);
  const E = [-sL, cL, 0, -sf * cL, -sf * sL, cf, cf * cL, cf * sL, sf];        // equator of date → ENU
  const M = mul(E, precession(j));                                          // J2000 → ENU
  const ofDate = (ra, dec) => { const c = Math.cos(dec * R), x = c * Math.cos(ra * R), y = c * Math.sin(ra * R), z = Math.sin(dec * R); return [E[0] * x + E[1] * y + E[2] * z, E[3] * x + E[4] * y + E[5] * z, E[6] * x + E[7] * y + E[8] * z]; };
  const j2000 = (ra, dec) => { const c = Math.cos(dec * R), x = c * Math.cos(ra * R), y = c * Math.sin(ra * R), z = Math.sin(dec * R); return [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]; };
  return { M, E, j, lat, lon, date, ofDate, j2000 };
}
export const altAz = v => ({ alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) / R, az: (Math.atan2(v[0], v[1]) / R + 360) % 360 });
export const fromAltAz = (alt, az) => { const c = Math.cos(alt * R); return [c * Math.sin(az * R), c * Math.cos(az * R), Math.sin(alt * R)]; };

// Sun, Moon and planets as ENU vectors (with refraction near the horizon).
export function bodiesENU(fr) {
  const d = fr.date, out = [];
  const add = (key, name, ra, dec, color, r, extra = {}) => { let v = fr.ofDate(ra, dec); const a = altAz(v); const app = a.alt + refraction(a.alt); if (app !== a.alt) v = fromAltAz(app, a.az); out.push({ key, name, v, color, r, alt: app, az: a.az, ...extra }); };
  const s = sun(d); add('sun', 'Güneş', s.ra, s.dec, '#ffd36b', 9);
  const m = moon(d), mi = moonIllumination(d); add('moon', 'Ay', m.ra, m.dec, '#efe8cf', 8, { frac: mi.fraction, waxing: mi.waxing });
  for (const p of PLANETS) { const q = planet(p.key, d); add(p.key, p.name, q.ra, q.dec, p.color || '#ffe7b0', p.key === 'jupiter' || p.key === 'venus' ? 4.5 : 3.5); }
  return out;
}

const bvColor = bv => bv < -.1 ? '#a9c3ff' : bv < .15 ? '#d4e0ff' : bv < .45 ? '#f4f6ff' : bv < .8 ? '#fff4dc' : bv < 1.2 ? '#ffe0b0' : '#ffc28c';

// view: { mode: 'dome'|'look', rot (deg, dome), az, alt, fov (deg, look), basis: {f, r, u} (look, optional) }
export function makeProjector(view, W, H) {
  const cx = W / 2, cy = H / 2;
  if (view.mode === 'dome') {
    const Rr = Math.min(W, H) / 2 - (view.chart ? 6 : 22), rot = (view.rot || 0) * R, cr = Math.cos(rot), sr = Math.sin(rot), zoom = view.zoom || 1;
    return { cx, cy, Rr, k: Rr * zoom / 260, p(v) {
      const u = v[2]; if (u < (view.chart ? -.6 : -.35)) return null;
      const r = Rr * zoom * Math.sqrt((1 - u) / (1 + u)), h = Math.hypot(v[0], v[1]) || 1e-9;
      if (view.chart && r > Math.hypot(W, H)) return null;
      const s = v[0] / h, c = v[1] / h, s2 = s * cr - c * sr, c2 = c * cr + s * sr;   // azimuth minus rot
      return [cx - r * s2, cy - r * c2, u];
    } };
  }
  let f, rgt, up;
  if (view.basis) ({ f, r: rgt, u: up } = view.basis);
  else { const a = view.az * R, e = view.alt * R; f = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)]; rgt = [Math.cos(a), -Math.sin(a), 0]; up = [-Math.sin(e) * Math.sin(a), -Math.sin(e) * Math.cos(a), Math.cos(e)]; }
  const sc = (Math.min(W, H) / 2) / (2 * Math.tan(view.fov * R / 4));
  return { cx, cy, k: sc / 140, f, p(v) {
    const cf = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]; if (cf < -.2) return null;
    const k = 2 / (1 + cf), x = k * (v[0] * rgt[0] + v[1] * rgt[1] + v[2] * rgt[2]), y = k * (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]);
    const X = cx + x * sc, Y = cy - y * sc; if (X < -60 || X > W + 60 || Y < -60 || Y > H + 60) return null;
    return [X, Y, v[2]];
  } };
}

// Draws the sky. opts: { lines, names, mw, highlight (constellation id), maxMag }
// Returns the list of drawn objects for hit testing.
export function drawSky(g, W, H, fr, view, opts = {}) {
  const D = DATA, P = makeProjector(view, W, H), hits = [];
  const sunAlt = altAz(fr.ofDate(sun(fr.date).ra, sun(fr.date).dec)).alt;
  const night = opts.night ? 1 : sunAlt < -12 ? 1 : sunAlt > -2 ? 0 : (-2 - sunAlt) / 10;
  g.save(); g.clearRect(0, 0, W, H);
  // ground of the sky
  const top = opts.night ? ['#060918', '#0b1026'] : sunAlt > 0 ? ['#2d5fae', '#6ea4e6'] : sunAlt > -6 ? ['#1a2753', '#93635a'] : sunAlt > -12 ? ['#0d1536', '#252b5c'] : ['#03050d', '#0a0f22'];
  if (view.chart) { g.fillStyle = top[0]; g.fillRect(0, 0, W, H); g.save(); }
  else if (view.mode === 'dome') {
    const grd = g.createRadialGradient(P.cx, P.cy, 0, P.cx, P.cy, P.Rr); grd.addColorStop(0, top[0]); grd.addColorStop(1, top[1]);
    g.fillStyle = '#05060a'; g.fillRect(0, 0, W, H);
    g.fillStyle = grd; g.beginPath(); g.arc(P.cx, P.cy, P.Rr, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(P.cx, P.cy, P.Rr, 0, 7); g.clip();
  } else {
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, top[0]); grd.addColorStop(1, top[1]); g.fillStyle = grd; g.fillRect(0, 0, W, H); g.save();
  }
  const starAlpha = .25 + .75 * night;
  // Milky Way: nested outlines, each a faint layer
  if (opts.mw !== false && night > .2) {
    const M = fr.M;
    for (const ring of D.MILKY_WAY) {
      let ok = true; g.beginPath();
      for (let i = 0; i < ring.p.length; i++) {
        const [ra, de] = ring.p[i], c = Math.cos(de * R), x = c * Math.cos(ra * R), y = c * Math.sin(ra * R), z = Math.sin(de * R);
        const q = P.p([M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]);
        if (!q) { ok = false; break; } i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
      }
      if (!ok) continue;
      g.closePath(); g.fillStyle = `rgba(170, 185, 255, ${(opts.mwBoost ? .05 : .028) * night})`; g.fill('evenodd');
    }
  }
  // constellation figures
  const M = fr.M, pv = (ra, de) => { const c = Math.cos(de * R), x = c * Math.cos(ra * R), y = c * Math.sin(ra * R), z = Math.sin(de * R); return P.p([M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]); };
  if (opts.lines !== false) {
    g.lineWidth = 1; g.lineCap = 'round';
    for (const c of D.CONSTELLATIONS) {
      const hi = opts.highlight === c.id; if (opts.highlight && !hi && opts.only) continue;
      g.strokeStyle = hi ? 'rgba(125, 122, 255, .95)' : `rgba(140, 170, 255, ${.22 + .18 * night})`; g.lineWidth = hi ? 2 : 1;
      g.beginPath();
      for (const seg of c.l) { let prev = null; for (const [ra, de] of seg) { const q = pv(ra, de); if (q && prev) { g.moveTo(prev[0], prev[1]); g.lineTo(q[0], q[1]); } prev = q; } }
      g.stroke();
    }
  }
  // stars
  const S = D.STARS, n = S.length / 4, maxMag = opts.maxMag ?? (view.mode === 'dome' ? 5.2 : 5.5), kz = Math.max(.7, Math.min(1.8, P.k));
  for (let i = 0; i < n; i++) {
    const mag = S[i * 4 + 2]; if (mag > maxMag) continue;
    const x = VEC[i * 3], y = VEC[i * 3 + 1], z = VEC[i * 3 + 2];
    const q = P.p([M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]); if (!q) continue;
    const rr = Math.max(.55, (6 - mag) * .52) * kz;
    const a = Math.min(1, (6.2 - mag) / 4.5) * starAlpha * (q[2] < 0 && !view.chart ? .35 : 1);
    g.globalAlpha = a; g.fillStyle = bvColor(S[i * 4 + 3]);
    if (rr < 1.1) g.fillRect(q[0] - rr, q[1] - rr, rr * 2, rr * 2); else { g.beginPath(); g.arc(q[0], q[1], rr, 0, 7); g.fill(); }
    if (mag < 4.6) hits.push({ kind: 'star', i, x: q[0], y: q[1], mag, name: D.STAR_NAMES[i] || '', ra: S[i * 4], dec: S[i * 4 + 1] });
  }
  g.globalAlpha = 1;
  // labels
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (opts.names !== false) {
    g.font = '600 11px system-ui, sans-serif';
    for (const c of D.CONSTELLATIONS) {
      if (view.mode === 'dome' && !view.chart && c.r > 1 && c.id !== opts.highlight) continue;
      const q = pv(c.c[0], c.c[1]); if (!q || (!view.chart && q[2] < .02)) continue;
      g.fillStyle = c.id === opts.highlight ? 'rgba(190, 188, 255, 1)' : 'rgba(150, 170, 255, .62)'; g.fillText(c.tr.toLocaleUpperCase('tr'), q[0], q[1]);
      hits.push({ kind: 'con', id: c.id, x: q[0], y: q[1], name: c.tr });
    }
    g.font = '11px system-ui, sans-serif'; g.fillStyle = 'rgba(235, 238, 255, .82)'; g.textAlign = 'left';
    for (const hx of hits) if (hx.kind === 'star' && hx.name && hx.mag < (view.mode === 'dome' && !view.chart ? 1.6 : 2.6)) g.fillText(hx.name, hx.x + 5, hx.y - 6);
    g.textAlign = 'center';
  }
  // Sun, Moon, planets
  for (const b of bodiesENU(fr)) {
    const q = P.p(b.v); if (!q) continue;
    if (b.key === 'moon') drawMoon(g, q[0], q[1], 9, b.frac, b.waxing, fr.lat < 0);
    else { g.shadowColor = b.color; g.shadowBlur = b.key === 'sun' ? 28 : 8; g.fillStyle = b.color; g.beginPath(); g.arc(q[0], q[1], b.r, 0, 7); g.fill(); g.shadowBlur = 0; }
    g.fillStyle = 'rgba(255, 236, 190, .92)'; g.font = '600 11px system-ui, sans-serif'; g.fillText(b.name, q[0], q[1] + b.r + 10);
    hits.push({ kind: 'body', x: q[0], y: q[1], name: b.name, alt: b.alt, az: b.az, key: b.key });
  }
  g.restore();
  // horizon & directions
  g.fillStyle = 'rgba(255, 255, 255, .78)'; g.font = '700 13px system-ui, sans-serif';
  if (view.chart) { /* a star chart: no horizon */ }
  else if (view.mode === 'dome') {
    g.strokeStyle = 'rgba(255, 255, 255, .16)'; g.lineWidth = 1; g.beginPath(); g.arc(P.cx, P.cy, P.Rr, 0, 7); g.stroke();
    for (const [t, az] of [['K', 0], ['D', 90], ['G', 180], ['B', 270]]) { const q = P.p(fromAltAz(0, az)), dx = q[0] - P.cx, dy = q[1] - P.cy, l = Math.hypot(dx, dy) || 1; g.fillText(t, P.cx + dx / l * (P.Rr + 12), P.cy + dy / l * (P.Rr + 12)); }
  } else {
    // ground: everything under the horizon line
    const pts = []; for (let az = 0; az <= 360; az += 3) { const q = P.p(fromAltAz(0, az)); if (q) pts.push(q); }
    if (pts.length > 1) {
      pts.sort((a, b) => a[0] - b[0]);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts) g.lineTo(q[0], q[1]);
      const down = P.p(fromAltAz(-60, view.az || 0)), lowY = down ? Math.max(H + 10, down[1]) : H + 10;
      g.lineTo(pts[pts.length - 1][0], lowY); g.lineTo(pts[0][0], lowY); g.closePath();
      g.fillStyle = 'rgba(8, 10, 14, .92)'; g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, .25)'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    }
    for (const [t, az] of [['K', 0], ['KD', 45], ['D', 90], ['GD', 135], ['G', 180], ['GB', 225], ['B', 270], ['KB', 315]]) { const q = P.p(fromAltAz(0, az)); if (q) g.fillText(t, q[0], q[1] + 16); }
  }
  g.restore();
  return hits;
}

// Device orientation → a camera basis in East-North-Up (back camera looking out of the phone).
// alpha: counter-clockwise from (magnetic) north, as deviceorientationabsolute gives it; decl turns it to true north.
export function cameraBasis(alpha, beta, gamma, screenAngle = 0, decl = 0) {
  const a = (alpha - decl) * R, b = beta * R, c = gamma * R;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // R = Rz(a)·Rx(b)·Ry(c): columns are the device x, y, z axes in East-North-Up
  const X = [ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, -cb * sc];
  const Y = [-sa * cb, ca * cb, sb];
  const Z = [ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, cb * cc];
  const f = Z.map(v => -v), t = screenAngle * R, ct = Math.cos(t), st = Math.sin(t);
  const up = Y.map((v, i) => v * ct + X[i] * st), rgt = X.map((v, i) => v * ct - Y[i] * st);
  return { f, r: rgt, u: up };
}
export const basisAltAz = b => altAz(b.f);
