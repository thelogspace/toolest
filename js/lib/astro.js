// AstronomyEngine — low-precision, documented algorithms. Times are UTC Date objects.
// Sources: J. Meeus, "Astronomical Algorithms" 2nd ed. (ch. 25, 47, 48, 49); NOAA Solar Calculator;
// E.M. Standish, "Keplerian Elements for Approximate Positions of the Major Planets" (JPL, 1800–2050 AD).
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const sin = x => Math.sin(x * D2R), cos = x => Math.cos(x * D2R), tan = x => Math.tan(x * D2R);
const asin = x => Math.asin(Math.max(-1, Math.min(1, x))) * R2D, atan2 = (y, x) => Math.atan2(y, x) * R2D;
export const norm360 = x => ((x % 360) + 360) % 360;
const DT_SECONDS = 69.2; // ΔT ≈ TT−UT for the 2020s (seconds)

export const jd = date => date.getTime() / 86400000 + 2440587.5;
export const fromJd = j => new Date((j - 2440587.5) * 86400000);
const cent = j => (j - 2451545) / 36525;

export function obliquity(T) {
  const om = 125.04 - 1934.136 * T;
  return 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cos(om);
}
export function gmst(j) { const T = cent(j); return norm360(280.46061837 + 360.98564736629 * (j - 2451545) + 0.000387933 * T * T - T * T * T / 38710000); }

export function eqToHorizontal(ra, dec, j, lat, lon) {
  const H = norm360(gmst(j) + lon - ra);
  const alt = asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H));
  const az = norm360(atan2(-cos(dec) * sin(H), sin(dec) * cos(lat) - cos(dec) * cos(H) * sin(lat)));
  return { alt, az, ha: H };
}
function eclToEq(lambda, beta, eps) {
  const ra = norm360(atan2(sin(lambda) * cos(eps) - tan(beta) * sin(eps), cos(lambda)));
  const dec = asin(sin(beta) * cos(eps) + cos(beta) * sin(eps) * sin(lambda));
  return { ra, dec };
}

// ——— Sun ———
export function sun(date) {
  const j = jd(date), T = cent(j);
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  const trueLon = L0 + C, v = M + C;
  const R = 1.000001018 * (1 - e * e) / (1 + e * cos(v));
  const om = 125.04 - 1934.136 * T, lambda = trueLon - 0.00569 - 0.00478 * sin(om);
  const eps = obliquity(T);
  const { ra, dec } = eclToEq(lambda, 0, eps);
  const y = tan(eps / 2) ** 2;
  const eqt = 4 * R2D * (y * sin(2 * L0) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L0) - .5 * y * y * sin(4 * L0) - 1.25 * e * e * sin(2 * M));
  return { ra, dec, lon: norm360(lambda), dist: R, eqTime: eqt, j };
}
export function sunHorizontal(date, lat, lon) { const s = sun(date); return { ...eqToHorizontal(s.ra, s.dec, s.j, lat, lon), ...s }; }

// ——— Moon (Meeus ch.47, main periodic terms) ———
const LT = [ // [D, M, Mp, F, sigmaL (1e-6 deg), sigmaR (1e-3 km)]
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
];
const BT = [ // [D, M, Mp, F, sigmaB (1e-6 deg)]
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463],
];
export function moon(date) {
  const j = jd(date) + DT_SECONDS / 86400, T = cent(j);
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T;
  let sl = 0, sr = 0, sb = 0;
  for (const [d, m, mp, f, l, r] of LT) { const arg = d * D + m * M + mp * Mp + f * F, e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1; sl += l * e * sin(arg); sr += r * e * cos(arg); }
  for (const [d, m, mp, f, b] of BT) { const arg = d * D + m * M + mp * Mp + f * F, e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1; sb += b * e * sin(arg); }
  sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
  sb += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
  const om = 125.04452 - 1934.136261 * T, nutLon = -17.2 / 3600 * sin(om) - 1.32 / 3600 * sin(2 * (280.4665 + 36000.7698 * T));
  const lambda = norm360(Lp + sl / 1e6 + nutLon), beta = sb / 1e6, dist = 385000.56 + sr / 1000;
  const eps = obliquity(T);
  const { ra, dec } = eclToEq(lambda, beta, eps);
  return { ra, dec, lon: lambda, lat: beta, dist, j: jd(date), D, M, Mp };
}
export function moonHorizontal(date, lat, lon) { const m = moon(date); return { ...eqToHorizontal(m.ra, m.dec, m.j, lat, lon), ...m }; }

// Illuminated fraction & phase angle (Meeus 48.1/48.4 using true positions)
export function moonIllumination(date) {
  const m = moon(date), s = sun(date);
  const cosPsi = cos(m.lat) * cos(m.lon - s.lon);
  const psi = Math.acos(Math.max(-1, Math.min(1, cosPsi))) * R2D;
  const sunKm = s.dist * 149597870.7;
  const i = atan2(sunKm * sin(psi), m.dist - sunKm * cos(psi));
  const fraction = (1 + cos(i)) / 2;
  const elong = norm360(m.lon - s.lon); // 0 new, 180 full
  return { fraction, phaseAngle: i, elongation: elong, waxing: elong < 180, distance: m.dist };
}
export function phaseName(elong) {
  const n = ['Yeni Ay', 'Hilal (büyüyen)', 'İlk dördün', 'Şişkin Ay (büyüyen)', 'Dolunay', 'Şişkin Ay (küçülen)', 'Son dördün', 'Hilal (küçülen)'];
  // Named by illuminated fraction: quarters/new/full only within ≈ ±9 h of the exact instant, as almanacs do.
  const f = (1 - Math.cos(elong * D2R)) / 2, wax = elong < 180;
  if (f < 0.02) return n[0]; if (f > 0.98) return n[4];
  if (f >= 0.46 && f <= 0.54) return wax ? n[2] : n[6];
  return f < 0.5 ? (wax ? n[1] : n[7]) : (wax ? n[3] : n[5]);
}

// True phase times (Meeus ch.49). type: 0 new, 1 first quarter, 2 full, 3 last quarter.
function phaseJde(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4;
  const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3;
  const frac = Math.round((k - Math.floor(k)) * 4) % 4;
  let c = 0;
  if (frac === 0 || frac === 2) {
    const n = frac === 0;
    c = (n ? -0.40720 : -0.40614) * sin(Mp) + (n ? 0.17241 : 0.17302) * E * sin(M) + (n ? 0.01608 : 0.01614) * sin(2 * Mp)
      + (n ? 0.01039 : 0.01043) * sin(2 * F) + (n ? 0.00739 : 0.00734) * E * sin(Mp - M) - (n ? 0.00514 : 0.00515) * E * sin(Mp + M)
      + (n ? 0.00208 : 0.00209) * E * E * sin(2 * M) - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F)
      + 0.00056 * E * sin(2 * Mp + M) - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
      - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(Om) - 0.00007 * sin(Mp + 2 * M) + 0.00004 * sin(2 * Mp - 2 * F)
      + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F) + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F)
      + 0.00003 * sin(Mp - M + 2 * F) - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
  } else {
    c = -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp) + 0.00804 * sin(2 * F)
      + 0.00454 * E * sin(Mp - M) + 0.00204 * E * E * sin(2 * M) - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F)
      - 0.0004 * sin(3 * Mp) - 0.00034 * E * sin(2 * Mp - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F)
      - 0.00028 * E * E * sin(Mp + 2 * M) + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(Om) - 0.00005 * sin(Mp - M - 2 * F)
      + 0.00004 * sin(2 * Mp + 2 * F) - 0.00004 * sin(Mp + M + 2 * F) + 0.00004 * sin(Mp - 2 * M) + 0.00003 * sin(Mp + M - 2 * F)
      + 0.00003 * sin(3 * M) + 0.00002 * sin(2 * Mp - 2 * F) + 0.00002 * sin(Mp - M + 2 * F) - 0.00002 * sin(3 * Mp + M);
    const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
    c += frac === 1 ? W : -W;
  }
  const A = [[299.77 + 0.107408 * k - 0.009173 * T2, 325], [251.88 + 0.016321 * k, 165], [251.83 + 26.651886 * k, 164], [349.42 + 36.412478 * k, 126],
    [84.66 + 18.206239 * k, 110], [141.74 + 53.303771 * k, 62], [207.14 + 2.453732 * k, 60], [154.84 + 7.30686 * k, 56], [34.52 + 27.261239 * k, 47],
    [207.19 + 0.121824 * k, 42], [291.34 + 1.844379 * k, 40], [161.72 + 24.198154 * k, 37], [239.56 + 25.513099 * k, 35], [331.55 + 3.592518 * k, 23]];
  let add = 0; for (const [a, c6] of A) add += c6 * 1e-6 * sin(a);
  return jde + c + add;
}
export function moonPhases(from, count = 8) {
  const y = from.getUTCFullYear() + (from.getUTCMonth() + from.getUTCDate() / 31) / 12;
  let k = Math.floor((y - 2000) * 12.3685) - 1;
  const out = [];
  for (let n = 0; out.length < count && n < 200; n++) {
    for (let q = 0; q < 4; q++) {
      const kk = k + q / 4, d = fromJd(phaseJde(kk) - DT_SECONDS / 86400);
      if (d >= from && out.length < count) out.push({ type: q, date: d });
    }
    k++;
  }
  return out;
}
export const PHASE_NAMES = ['Yeni Ay', 'İlk dördün', 'Dolunay', 'Son dördün'];
export const PHASE_ICONS = ['🌑', '🌓', '🌕', '🌗'];

// ——— Planets (JPL approximate Keplerian elements, 1800–2050 AD, J2000 ecliptic) ———
const EL = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus:   [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth:   [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars:    [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn:  [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus:  [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};
export const PLANETS = [
  { key: 'mercury', name: 'Merkür', color: '#b9b2a8' }, { key: 'venus', name: 'Venüs', color: '#f3d9a4' }, { key: 'mars', name: 'Mars', color: '#ff8a5c' },
  { key: 'jupiter', name: 'Jüpiter', color: '#e8c39e' }, { key: 'saturn', name: 'Satürn', color: '#f0dca0' }, { key: 'uranus', name: 'Uranüs', color: '#9be7f0' }, { key: 'neptune', name: 'Neptün', color: '#7aa2ff' },
];
export function helio(key, date) {
  const T = cent(jd(date) + DT_SECONDS / 86400), [e0, r] = EL[key];
  const a = e0[0] + r[0] * T, e = e0[1] + r[1] * T, I = e0[2] + r[2] * T, L = e0[3] + r[3] * T, wb = e0[4] + r[4] * T, Om = e0[5] + r[5] * T;
  const w = wb - Om; let M = norm360(L - wb); if (M > 180) M -= 360;
  let E = M + R2D * e * sin(M);
  for (let i = 0; i < 12; i++) { const dM = M - (E - R2D * e * sin(E)), dE = dM / (1 - e * cos(E)); E += dE; if (Math.abs(dE) < 1e-7) break; }
  const xp = a * (cos(E) - e), yp = a * Math.sqrt(1 - e * e) * sin(E);
  const x = (cos(w) * cos(Om) - sin(w) * sin(Om) * cos(I)) * xp + (-sin(w) * cos(Om) - cos(w) * sin(Om) * cos(I)) * yp;
  const y = (cos(w) * sin(Om) + sin(w) * cos(Om) * cos(I)) * xp + (-sin(w) * sin(Om) + cos(w) * cos(Om) * cos(I)) * yp;
  const z = (sin(w) * sin(I)) * xp + (cos(w) * sin(I)) * yp;
  return { x, y, z, r: Math.hypot(x, y, z) };
}
export function planet(key, date) {
  const p = helio(key, date), e = helio('earth', date), T = cent(jd(date));
  const x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, dist = Math.hypot(x, y, z);
  const lon = norm360(atan2(y, x) + 1.396971 * T), lat = asin(z / dist); // + general precession J2000 → date
  const { ra, dec } = eclToEq(lon, lat, obliquity(T));
  const s = sun(date), elong = Math.acos(Math.max(-1, Math.min(1, cos(lat) * cos(lon - s.lon)))) * R2D;
  return { ra, dec, lon, lat, dist, helioDist: p.r, elongation: elong, j: jd(date) };
}
export function planetHorizontal(key, date, lat, lon) { const p = planet(key, date); return { ...eqToHorizontal(p.ra, p.dec, p.j, lat, lon), ...p }; }

// ——— Event search: altitude crossings over [start, start+hours] ———
export function crossings(altFn, start, hours, h0, stepMin = 10) {
  const out = [], t0 = start.getTime(), step = stepMin * 60000, end = t0 + hours * 3600000;
  let tPrev = t0, aPrev = altFn(new Date(t0)) - h0;
  for (let t = t0 + step; t <= end + 1; t += step) {
    const a = altFn(new Date(t)) - h0;
    if ((aPrev < 0) !== (a < 0)) {
      let lo = tPrev, hi = t, alo = aPrev;
      for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2, am = altFn(new Date(mid)) - h0; if ((alo < 0) === (am < 0)) { lo = mid; alo = am; } else hi = mid; }
      out.push({ date: new Date((lo + hi) / 2), rising: aPrev < 0 });
    }
    tPrev = t; aPrev = a;
  }
  return out;
}
// Day boundaries follow the device clock, or another IANA zone inside inZone(tz, fn) (a place chosen on the globe).
let ZONE = null; const zf = new Map();
function zoneParts(tz, t) {
  let f = zf.get(tz); if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); zf.set(tz, f); }
  const p = {}; for (const x of f.formatToParts(new Date(t))) p[x.type] = +x.value; return p;
}
const zoneOffset = (tz, t) => { const p = zoneParts(tz, t); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; };
export function inZone(tz, fn) { const prev = ZONE; ZONE = tz || null; try { return fn(); } finally { ZONE = prev; } }
export function localMidnight(d) {
  if (!ZONE) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  const p = zoneParts(ZONE, +d), base = Date.UTC(p.year, p.month - 1, p.day);
  let t = base - zoneOffset(ZONE, base); t = base - zoneOffset(ZONE, t);
  return new Date(t);
}

function riseSet(altFn, day, h0) {
  const c = crossings(altFn, localMidnight(day), 24, h0);
  const rise = c.find(x => x.rising), set = c.find(x => !x.rising);
  const mid = new Date(localMidnight(day).getTime() + 12 * 3600000);
  return { rise: rise?.date || null, set: set?.date || null, alwaysUp: !c.length && altFn(mid) > h0, alwaysDown: !c.length && altFn(mid) <= h0 };
}
export function sunTimes(day, lat, lon) {
  const f = d => sunHorizontal(d, lat, lon).alt;
  const base = riseSet(f, day, -0.833);
  // solar noon = max altitude: refine via golden-section on the day
  let a = localMidnight(day).getTime(), b = a + 86400000;
  for (let i = 0; i < 60; i++) { const m1 = a + (b - a) * .382, m2 = a + (b - a) * .618; if (f(new Date(m1)) < f(new Date(m2))) a = m1; else b = m2; }
  const noon = new Date((a + b) / 2);
  const tw = h => riseSet(f, day, h);
  const civil = tw(-6), naut = tw(-12), astro = tw(-18);
  const len = base.rise && base.set ? (base.set - base.rise) : base.alwaysUp ? 86400000 : 0;
  return { ...base, noon, noonAlt: f(noon), civil, nautical: naut, astronomical: astro, dayLength: len };
}
export function moonTimes(day, lat, lon) {
  return riseSet(d => moonHorizontal(d, lat, lon).alt, day, 0.125);
}
export function planetTimes(key, day, lat, lon) {
  return riseSet(d => planetHorizontal(key, d, lat, lon).alt, day, -0.5667);
}

// ——— Prayer times ———
export const PRAYER_METHODS = {
  // Diyanet: 18° / 17° with its fixed "temkin" safety margins (minutes), computed the way Diyanet's tables are
  // (see diyanetTimes). Matches its published 2026 tables for İstanbul, Ankara, İzmir and Silivri to the minute
  // on ~99% of the prayer times (all others: one minute).
  diyanet: { name: 'Diyanet İşleri (TR)', fajr: 18, isha: 17, asr: 1, adj: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 }, daily: true },
  mwl:     { name: 'Muslim World League', fajr: 18, isha: 17, asr: 1 },
  isna:    { name: 'ISNA (K. Amerika)', fajr: 15, isha: 15, asr: 1 },
  egypt:   { name: 'Mısır', fajr: 19.5, isha: 17.5, asr: 1 },
  makkah:  { name: 'Ümmü’l-Kurâ (Mekke)', fajr: 18.5, ishaMin: 90, asr: 1 },
  hanafi:  { name: 'MWL + Hanefî ikindi', fajr: 18, isha: 17, asr: 2 },
};
// The sun as almanac tables take it: the U.S. Naval Observatory's "approximate solar coordinates" (good to about
// 1′ from 1950 to 2050), declination and equation of time (minutes) at the given instant.
export function sunUSNO(t) {
  const d = t / 86400000 + 2440587.5 - 2451545, g = (357.529 + .98560028 * d) * D2R, q = 280.459 + .98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)) * D2R, e = (23.439 - .00000036 * d) * D2R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * R2D / 15;
  const eqt = ((((q / 15 - ra) % 24) + 36) % 24) - 12;
  return { dec: Math.asin(Math.sin(e) * Math.sin(L)) * R2D, eqTime: eqt * 60 };
}
// Diyanet's way: one sun position per day, taken at 0h UT of the date; the times follow from the hour angle,
// the temkin is added and each time is rounded to the nearest minute. Fitted to Diyanet's published yearly
// tables (2026: İstanbul, Ankara, İzmir, Silivri — 98.9% of 8,760 times to the minute, the rest one minute off,
// always at a half-minute boundary). Nothing in it depends on the year, so it holds as long as the solar formula
// does (to 2050). Where the sun never gets low enough for İmsak/Yatsı (high latitudes in summer) they are null.
function diyanetTimes(y, mo, d, lat, lon, m) {
  const t0 = Date.UTC(y, mo - 1, d), { dec, eqTime } = sunUSNO(t0);
  const noon = 720 - lon * 4 - eqTime;   // minutes after 0h UT
  const ha = h => { const c = (sin(h) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec)); return c < -1 || c > 1 ? NaN : Math.acos(c) * R2D * 4; };
  const asrAlt = Math.atan(1 / (m.asr + Math.tan(Math.abs(lat - dec) * D2R))) * R2D, adj = m.adj || {};
  const at = (min, k) => isNaN(min) ? null : new Date(t0 + Math.round(min + (adj[k] || 0)) * 60000);
  return { fajr: at(noon - ha(-m.fajr), 'fajr'), sunrise: at(noon - ha(-0.833), 'sunrise'), dhuhr: at(noon, 'dhuhr'),
    asr: Math.abs(lat - dec) < 90 ? at(noon + ha(asrAlt), 'asr') : null, maghrib: at(noon + ha(-0.833), 'maghrib'), isha: at(noon + ha(-m.isha), 'isha') };
}
export function prayerTimes(day, lat, lon, method = 'diyanet') {
  const m = PRAYER_METHODS[method] || PRAYER_METHODS.diyanet;
  if (m.daily) {   // the calendar date of `day` where it is shown (device clock, or the zone of inZone)
    if (ZONE) { const p = zoneParts(ZONE, +day); return diyanetTimes(p.year, p.month, p.day, lat, lon, m); }
    return diyanetTimes(day.getFullYear(), day.getMonth() + 1, day.getDate(), lat, lon, m);
  }
  const f = d => sunHorizontal(d, lat, lon).alt;
  const st = sunTimes(day, lat, lon), noon = st.noon;
  const fajr = crossings(f, localMidnight(day), (noon - localMidnight(day)) / 3600000, -m.fajr).find(x => x.rising)?.date || null;
  const after = (h) => crossings(f, noon, 14, h).find(x => !x.rising)?.date || null;
  const dec = sun(noon).dec, asrAlt = Math.atan(1 / (m.asr + Math.tan(Math.abs(lat - dec) * D2R))) * R2D;
  const asr = Math.abs(lat - dec) < 90 ? after(asrAlt) : null;   // polar night: no shadow to measure
  const maghrib = st.set;
  const isha = m.ishaMin ? (maghrib ? new Date(maghrib.getTime() + m.ishaMin * 60000) : null) : after(-m.isha);
  const adj = m.adj || { dhuhr: 1 }, sh = (d, k) => d && adj[k] ? new Date(d.getTime() + adj[k] * 60000) : d;
  return { fajr: sh(fajr, 'fajr'), sunrise: sh(st.rise, 'sunrise'), dhuhr: sh(noon, 'dhuhr'), asr: sh(asr, 'asr'), maghrib: sh(maghrib, 'maghrib'), isha: sh(isha, 'isha') };
}

// ——— Geodesy ———
export function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371008.8, dLat = (lat2 - lat1) * D2R, dLon = (lon2 - lon1) * D2R;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function bearing(lat1, lon1, lat2, lon2) {
  const y = sin(lon2 - lon1) * cos(lat2), x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(lon2 - lon1);
  return norm360(atan2(y, x));
}
// Vincenty inverse on WGS-84 (meters). Returns null if not converging (near-antipodal).
export function vincenty(lat1, lon1, lat2, lon2) {
  const a = 6378137, f = 1 / 298.257223563, b = (1 - f) * a, L = (lon2 - lon1) * D2R;
  const U1 = Math.atan((1 - f) * Math.tan(lat1 * D2R)), U2 = Math.atan((1 - f) * Math.tan(lat2 * D2R));
  const sU1 = Math.sin(U1), cU1 = Math.cos(U1), sU2 = Math.sin(U2), cU2 = Math.cos(U2);
  let lam = L, it = 0, sS, cS, sig, sA, c2A, c2Sm;
  do {
    const sL = Math.sin(lam), cL = Math.cos(lam);
    sS = Math.sqrt((cU2 * sL) ** 2 + (cU1 * sU2 - sU1 * cU2 * cL) ** 2); if (sS === 0) return 0;
    cS = sU1 * sU2 + cU1 * cU2 * cL; sig = Math.atan2(sS, cS); sA = cU1 * cU2 * sL / sS; c2A = 1 - sA * sA;
    c2Sm = c2A ? cS - 2 * sU1 * sU2 / c2A : 0;
    const C = f / 16 * c2A * (4 + f * (4 - 3 * c2A)), prev = lam;
    lam = L + (1 - C) * f * sA * (sig + C * sS * (c2Sm + C * cS * (-1 + 2 * c2Sm * c2Sm)));
    if (Math.abs(lam - prev) < 1e-12) break;
  } while (++it < 200);
  if (it >= 200) return null;
  const u2 = c2A * (a * a - b * b) / (b * b), A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))), B = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const dS = B * sS * (c2Sm + B / 4 * (cS * (-1 + 2 * c2Sm * c2Sm) - B / 6 * c2Sm * (-3 + 4 * sS * sS) * (-3 + 4 * c2Sm * c2Sm)));
  return b * A * (sig - dS);
}
export const KAABA = { lat: 21.422487, lon: 39.826206 };

export function fmtTime(d, sec = false) { return d ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined }) : '—'; }
export function fmtDate(d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) { return d ? d.toLocaleDateString('tr-TR', opts) : '—'; }
export function fmtDur(ms) { if (ms == null) return '—'; const m = Math.round(ms / 60000); return `${Math.floor(m / 60)} sa ${m % 60} dk`; }
export function raStr(ra) { const h = ra / 15; return `${Math.floor(h)}h ${String(Math.floor(h % 1 * 60)).padStart(2, '0')}m ${String(Math.floor((h * 60 % 1) * 60)).padStart(2, '0')}s`; }
export function decStr(d) { const s = d < 0 ? '−' : '+'; d = Math.abs(d); return `${s}${Math.floor(d)}° ${String(Math.floor(d % 1 * 60)).padStart(2, '0')}′`; }
export const compass = az => ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'][Math.round(norm360(az) / 22.5) % 16];
