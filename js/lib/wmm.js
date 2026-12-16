// World Magnetic Model WMM2025 (NOAA NCEI / BGS, public domain), valid 2025.0–2030.0.
// Gives the Earth's main field for a place and date: declination, inclination and intensity.
// Algorithm after the WMM technical report (spherical harmonics to degree 12, Schmidt semi-normalised);
// checked against NOAA's published WMM2025 test values.
const EPOCH = 2025.0, MAX = 12;
// n, m, g, h, dg/dt, dh/dt (nT, nT/yr)
const COF = [1,0,-29351.8,0.0,12.0,0.0,1,1,-1410.8,4545.4,9.7,-21.5,2,0,-2556.6,0.0,-11.6,0.0,2,1,2951.1,-3133.6,-5.2,-27.7,2,2,1649.3,-815.1,-8.0,-12.1,3,0,1361.0,0.0,-1.3,0.0,3,1,-2404.1,-56.6,-4.2,4.0,3,2,1243.8,237.5,0.4,-0.3,3,3,453.6,-549.5,-15.6,-4.1,4,0,895.0,0.0,-1.6,0.0,4,1,799.5,278.6,-2.4,-1.1,4,2,55.7,-133.9,-6.0,4.1,4,3,-281.1,212.0,5.6,1.6,4,4,12.1,-375.6,-7.0,-4.4,5,0,-233.2,0.0,0.6,0.0,5,1,368.9,45.4,1.4,-0.5,5,2,187.2,220.2,0.0,2.2,5,3,-138.7,-122.9,0.6,0.4,5,4,-142.0,43.0,2.2,1.7,5,5,20.9,106.1,0.9,1.9,6,0,64.4,0.0,-0.2,0.0,6,1,63.8,-18.4,-0.4,0.3,6,2,76.9,16.8,0.9,-1.6,6,3,-115.7,48.8,1.2,-0.4,6,4,-40.9,-59.8,-0.9,0.9,6,5,14.9,10.9,0.3,0.7,6,6,-60.7,72.7,0.9,0.9,7,0,79.5,0.0,-0.0,0.0,7,1,-77.0,-48.9,-0.1,0.6,7,2,-8.8,-14.4,-0.1,0.5,7,3,59.3,-1.0,0.5,-0.8,7,4,15.8,23.4,-0.1,0.0,7,5,2.5,-7.4,-0.8,-1.0,7,6,-11.1,-25.1,-0.8,0.6,7,7,14.2,-2.3,0.8,-0.2,8,0,23.2,0.0,-0.1,0.0,8,1,10.8,7.1,0.2,-0.2,8,2,-17.5,-12.6,0.0,0.5,8,3,2.0,11.4,0.5,-0.4,8,4,-21.7,-9.7,-0.1,0.4,8,5,16.9,12.7,0.3,-0.5,8,6,15.0,0.7,0.2,-0.6,8,7,-16.8,-5.2,-0.0,0.3,8,8,0.9,3.9,0.2,0.2,9,0,4.6,0.0,-0.0,0.0,9,1,7.8,-24.8,-0.1,-0.3,9,2,3.0,12.2,0.1,0.3,9,3,-0.2,8.3,0.3,-0.3,9,4,-2.5,-3.3,-0.3,0.3,9,5,-13.1,-5.2,0.0,0.2,9,6,2.4,7.2,0.3,-0.1,9,7,8.6,-0.6,-0.1,-0.2,9,8,-8.7,0.8,0.1,0.4,9,9,-12.9,10.0,-0.1,0.1,10,0,-1.3,0.0,0.1,0.0,10,1,-6.4,3.3,0.0,0.0,10,2,0.2,0.0,0.1,-0.0,10,3,2.0,2.4,0.1,-0.2,10,4,-1.0,5.3,-0.0,0.1,10,5,-0.6,-9.1,-0.3,-0.1,10,6,-0.9,0.4,0.0,0.1,10,7,1.5,-4.2,-0.1,0.0,10,8,0.9,-3.8,-0.1,-0.1,10,9,-2.7,0.9,-0.0,0.2,10,10,-3.9,-9.1,-0.0,-0.0,11,0,2.9,0.0,0.0,0.0,11,1,-1.5,0.0,-0.0,-0.0,11,2,-2.5,2.9,0.0,0.1,11,3,2.4,-0.6,0.0,-0.0,11,4,-0.6,0.2,0.0,0.1,11,5,-0.1,0.5,-0.1,-0.0,11,6,-0.6,-0.3,0.0,-0.0,11,7,-0.1,-1.2,-0.0,0.1,11,8,1.1,-1.7,-0.1,-0.0,11,9,-1.0,-2.9,-0.1,0.0,11,10,-0.2,-1.8,-0.1,0.0,11,11,2.6,-2.3,-0.1,0.0,12,0,-2.0,0.0,0.0,0.0,12,1,-0.2,-1.3,0.0,-0.0,12,2,0.3,0.7,-0.0,0.0,12,3,1.2,1.0,-0.0,-0.1,12,4,-1.3,-1.4,-0.0,0.1,12,5,0.6,-0.0,-0.0,-0.0,12,6,0.6,0.6,0.1,-0.0,12,7,0.5,-0.1,-0.0,-0.0,12,8,-0.1,0.8,0.0,0.0,12,9,-0.4,0.1,0.0,-0.0,12,10,-0.2,-1.0,-0.1,-0.0,12,11,-1.3,0.1,-0.0,0.0,12,12,-0.7,0.2,-0.1,-0.1];

let model = null;
function build() {
  const A = () => Array.from({ length: MAX + 1 }, () => new Float64Array(MAX + 1));
  const c = A(), cd = A(), snorm = A(), k = A();
  for (let i = 0; i < COF.length; i += 6) {
    const n = COF[i], m = COF[i + 1];
    c[m][n] = COF[i + 2]; cd[m][n] = COF[i + 4];
    if (m !== 0) { c[n][m - 1] = COF[i + 3]; cd[n][m - 1] = COF[i + 5]; }
  }
  snorm[0][0] = 1;
  for (let n = 1; n <= MAX; n++) {
    snorm[0][n] = snorm[0][n - 1] * (2 * n - 1) / n;
    let j = 2;
    for (let m = 0; m <= n; m++) {
      k[m][n] = ((n - 1) * (n - 1) - m * m) / ((2 * n - 1) * (2 * n - 3));
      if (m > 0) {
        const f = ((n - m + 1) * j) / (n + m);
        snorm[m][n] = snorm[m - 1][n] * Math.sqrt(f); j = 1;
        c[n][m - 1] *= snorm[m][n]; cd[n][m - 1] *= snorm[m][n];
      }
      c[m][n] *= snorm[m][n]; cd[m][n] *= snorm[m][n];
    }
  }
  k[1][1] = 0;
  return { c, cd, k };
}

export const WMM_RANGE = [2025, 2030];
export const decimalYear = d => { const y = d.getUTCFullYear(), a = Date.UTC(y, 0, 1), b = Date.UTC(y + 1, 0, 1); return y + (d.getTime() - a) / (b - a); };

// lat, lon: geodetic degrees; altKm above the ellipsoid; year: decimal year.
// Returns { decl, incl (deg), F, H, X, Y, Z (nT) }.
export function magField(lat, lon, altKm = 0, year = decimalYear(new Date())) {
  model = model || build();
  const { c, cd, k } = model, dt = year - EPOCH, R = Math.PI / 180;
  const a = 6378.137, b = 6356.7523142, re = 6371.2, a2 = a * a, b2 = b * b, c2 = a2 - b2, a4 = a2 * a2, b4 = b2 * b2, c4 = a4 - b4;
  const rlon = lon * R, rlat = lat * R, srlon = Math.sin(rlon), crlon = Math.cos(rlon), srlat = Math.sin(rlat), crlat = Math.cos(rlat);
  const srlat2 = srlat * srlat, crlat2 = crlat * crlat;
  const sp = new Float64Array(MAX + 1), cp = new Float64Array(MAX + 1); sp[0] = 0; cp[0] = 1; sp[1] = srlon; cp[1] = crlon;
  // geodetic → spherical
  const q = Math.sqrt(a2 - c2 * srlat2), q1 = altKm * q, q2 = ((q1 + a2) / (q1 + b2)) ** 2;
  const ct = srlat / Math.sqrt(q2 * crlat2 + srlat2), st = Math.sqrt(1 - ct * ct);
  const r2 = altKm * altKm + 2 * q1 + (a4 - c4 * srlat2) / (q * q), r = Math.sqrt(r2);
  const d = Math.sqrt(a2 * crlat2 + b2 * srlat2), ca = (altKm + d) / r, sa = c2 * crlat * srlat / (r * d);
  for (let m = 2; m <= MAX; m++) { sp[m] = sp[1] * cp[m - 1] + cp[1] * sp[m - 1]; cp[m] = cp[1] * cp[m - 1] - sp[1] * sp[m - 1]; }
  const P = Array.from({ length: MAX + 1 }, () => new Float64Array(MAX + 1)), DP = Array.from({ length: MAX + 1 }, () => new Float64Array(MAX + 1));
  const pp = new Float64Array(MAX + 1); P[0][0] = 1; pp[0] = 1;
  const aor = re / r; let ar = aor * aor, br = 0, bt = 0, bp = 0, bpp = 0;
  for (let n = 1; n <= MAX; n++) {
    ar *= aor;
    for (let m = 0; m <= n; m++) {
      if (n === m) { P[m][n] = st * P[m - 1][n - 1]; DP[m][n] = st * DP[m - 1][n - 1] + ct * P[m - 1][n - 1]; }
      else if (n === 1 && m === 0) { P[m][n] = ct * P[m][n - 1]; DP[m][n] = ct * DP[m][n - 1] - st * P[m][n - 1]; }
      else if (n > 1 && n !== m) {
        if (m > n - 2) { P[m][n - 2] = 0; DP[m][n - 2] = 0; }
        P[m][n] = ct * P[m][n - 1] - k[m][n] * P[m][n - 2];
        DP[m][n] = ct * DP[m][n - 1] - st * P[m][n - 1] - k[m][n] * DP[m][n - 2];
      }
      const tcmn = c[m][n] + dt * cd[m][n], tcnm = m !== 0 ? c[n][m - 1] + dt * cd[n][m - 1] : 0;
      const par = ar * P[m][n];
      let t1, t2;
      if (m === 0) { t1 = tcmn * cp[m]; t2 = tcmn * sp[m]; }
      else { t1 = tcmn * cp[m] + tcnm * sp[m]; t2 = tcmn * sp[m] - tcnm * cp[m]; }
      bt -= ar * t1 * DP[m][n];
      bp += m * t2 * par;
      br += (n + 1) * t1 * par;
      if (st === 0 && m === 1) {      // at the geographic poles
        pp[n] = n === 1 ? pp[n - 1] : ct * pp[n - 1] - k[m][n] * pp[n - 2];
        bpp += ar * pp[n] * t2;
      }
    }
  }
  bp = st === 0 ? bpp : bp / st;
  const X = -bt * ca - br * sa, Y = bp, Z = bt * sa - br * ca, H = Math.hypot(X, Y), F = Math.hypot(H, Z);
  return { decl: Math.atan2(Y, X) / R, incl: Math.atan2(Z, H) / R, F, H, X, Y, Z };
}
