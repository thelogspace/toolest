// Geodesy helpers: DMS formatting/parsing and WGS-84 UTM (Krüger n-series, accurate to < 1 mm within the zone).
const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996;
const n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
const al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
const be = [n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96, n * n / 48 + n ** 3 / 15, 17 * n ** 3 / 480];
const de = [2 * n - 2 * n * n / 3 - 2 * n ** 3, 7 * n * n / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15];
const D2R = Math.PI / 180, e = Math.sqrt(f * (2 - f));
const BANDS = 'CDEFGHJKLMNPQRSTUVWXX';

export function utmZone(lat, lon) {
  let z = Math.floor((lon + 180) / 6) + 1;
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) z = 32; // Norway
  if (lat >= 72 && lat < 84) { if (lon >= 0 && lon < 9) z = 31; else if (lon >= 9 && lon < 21) z = 33; else if (lon >= 21 && lon < 33) z = 35; else if (lon >= 33 && lon < 42) z = 37; }
  return z;
}
export function toUTM(lat, lon, forceZone) {
  if (lat < -80 || lat > 84) return null;
  const zone = forceZone || utmZone(lat, lon), lon0 = (zone - 1) * 6 - 180 + 3;
  const phi = lat * D2R, lam = (lon - lon0) * D2R;
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xi_ = Math.atan2(t, Math.cos(lam)), eta_ = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let xi = xi_, eta = eta_;
  for (let j = 1; j <= 3; j++) { xi += al[j - 1] * Math.sin(2 * j * xi_) * Math.cosh(2 * j * eta_); eta += al[j - 1] * Math.cos(2 * j * xi_) * Math.sinh(2 * j * eta_); }
  const E = 500000 + k0 * A * eta, N = (lat < 0 ? 10000000 : 0) + k0 * A * xi;
  return { zone, band: BANDS[Math.floor((lat + 80) / 8)], hemi: lat < 0 ? 'S' : 'N', E, N };
}
export function fromUTM(zone, hemi, E, N) {
  const xi = (N - (hemi === 'S' ? 10000000 : 0)) / (k0 * A), eta = (E - 500000) / (k0 * A);
  let xi_ = xi, eta_ = eta;
  for (let j = 1; j <= 3; j++) { xi_ -= be[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); eta_ -= be[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
  const chi = Math.asin(Math.sin(xi_) / Math.cosh(eta_));
  let phi = chi; for (let j = 1; j <= 3; j++) phi += de[j - 1] * Math.sin(2 * j * chi);
  const lon0 = (zone - 1) * 6 - 180 + 3, lam = Math.atan2(Math.sinh(eta_), Math.cos(xi_));
  return { lat: phi / D2R, lon: lon0 + lam / D2R };
}
export function dms(v, pos, neg, sec = 1) {
  const s = v < 0 ? neg : pos; v = Math.abs(v); let d = Math.floor(v), m = Math.floor((v - d) * 60), x = ((v - d) * 60 - m) * 60;
  if (+x.toFixed(sec) >= 60) { x = 0; m++; } if (m >= 60) { m = 0; d++; }
  return `${d}° ${String(m).padStart(2, '0')}′ ${x.toFixed(sec).padStart(sec ? 3 + sec : 2, '0')}″ ${s}`;
}
export function ddm(v, pos, neg) { const s = v < 0 ? neg : pos; v = Math.abs(v); const d = Math.floor(v), m = (v - d) * 60; return `${d}° ${m.toFixed(3).padStart(6, '0')}′ ${s}`; }
export const fmtLat = v => dms(v, 'K', 'G'), fmtLon = v => dms(v, 'D', 'B');
// Parses "41.0082", "41,0082", "41° 0' 29.5\" N", "41 00 29.5 K", "28°58.704' E", "-28.97"
export function parseAngle(str) {
  if (str == null) return NaN; let s = String(str).trim().toUpperCase().replace(/,/g, '.');
  let sign = 1; if (/[SGWB]\s*$/.test(s) || /^[SGWB]/.test(s)) sign = -1; s = s.replace(/[NSEWKGDB]/g, ' ');
  const p = s.match(/-?\d+(?:\.\d+)?/g); if (!p) return NaN; if (p[0].startsWith('-')) { sign = -sign; p[0] = p[0].slice(1); }
  const v = +p[0] + (+p[1] || 0) / 60 + (+p[2] || 0) / 3600; return sign * v;
}
