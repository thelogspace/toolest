// Compass heading (degrees clockwise from magnetic north) from an absolute device-orientation event.
// alpha alone is right only while the phone lies flat: held upright it swings and spins. Here the full
// rotation (alpha, beta, gamma: Z-X'-Y'') is used. The direction the screen's top points and the
// direction the back camera looks are both laid onto the horizontal plane and blended: flat, the top
// edge counts; upright, the back; in between both, so the needle turns smoothly as the phone tilts.
export function headingFrom(e) {
  if (e.webkitCompassHeading != null && e.webkitCompassHeading >= 0) return e.webkitCompassHeading;   // iOS: already tilt-compensated
  if (e.alpha == null || e.beta == null || e.gamma == null) return null;
  const r = Math.PI / 180, th = ((typeof screen !== 'undefined' && screen.orientation && screen.orientation.angle) || 0) * r;
  const cA = Math.cos(e.alpha * r), sA = Math.sin(e.alpha * r), cB = Math.cos(e.beta * r), sB = Math.sin(e.beta * r), cG = Math.cos(e.gamma * r), sG = Math.sin(e.gamma * r);
  const sT = Math.sin(th), cT = Math.cos(th);
  // the screen's "up" (device x·sinθ + y·cosθ) in east/north coordinates
  const m = cB * cT + sB * sG * sT;
  const Eu = cA * cG * sT - sA * m, Nu = sA * cG * sT + cA * m;
  // the back of the device (−z)
  const Eb = -cA * sG - sA * sB * cG, Nb = -sA * sG + cA * sB * cG;
  // each weighted by how level it lies (to the 6th power), so a phone lying flat but rolled a little still follows its top edge
  const hu = (Eu * Eu + Nu * Nu) ** 3, hb = (Eb * Eb + Nb * Nb) ** 3;
  const E = Eu * hu + Eb * hb, N = Nu * hu + Nb * hb;
  if (Math.hypot(E, N) < 1e-3) return null;
  return ((Math.atan2(E, N) / r) % 360 + 360) % 360;
}

// One steady heading for a needle, from the orientation events. A needle that drew a second, ghost needle
// came from three things, all handled here:
// - two event kinds (deviceorientation, deviceorientationabsolute) both reporting, not always alike: the
//   first kind that gives a reading is kept; another is taken only after it has been silent for a second;
// - readings with no value (iOS gives −1 until the compass is calibrated): dropped;
// - a single reading far off the others (a jump of over 90° within one event): it must repeat three times
//   over 120 ms before it counts. A real turn moves a few degrees per event, so it never trips this.
// step(dt) eases the shown angle toward the reading at frame rate; turn is that angle kept unwrapped (it may
// pass 360 or go below 0), so a needle drawn with rotate(−turn) never spins the long way round at north.
const wrap = d => ((d % 360) + 540) % 360 - 180;
export function headingTracker(tau = .08) {
  let src = null, srcT = 0, raw = null, pend = null, shown = null, turn = 0;
  return {
    // kind: which event it came from ('abs' for deviceorientationabsolute, 'dev' for deviceorientation)
    read(e, kind) {
      let v = null, how = 'abs';
      if (e.webkitCompassHeading != null) { if (!(e.webkitCompassHeading >= 0)) return false; v = e.webkitCompassHeading; how = 'ios'; }
      else if (kind === 'abs' || e.absolute) v = headingFrom(e);
      if (v == null || !Number.isFinite(v)) return false;
      const now = performance.now();
      if (src && kind !== src && now - srcT < 1000) return false;
      src = kind; srcT = now; this.how = how; this.accuracy = e.webkitCompassAccuracy;
      if (raw != null && Math.abs(wrap(v - raw)) > 90) {
        if (pend && Math.abs(wrap(v - pend.v)) < 25) { pend.n++; pend.v = v; if (pend.n >= 3 && now - pend.t > 120) { raw = v; pend = null; } }
        else pend = { v, n: 1, t: now };
        return true;
      }
      pend = null; raw = v; return true;
    },
    get ready() { return raw != null; },
    // advances the shown angle by dt seconds; returns { deg (0–360), turn (unwrapped) } or null before any reading
    step(dt) {
      if (raw == null) return null;
      if (shown == null) { shown = raw; turn = raw; }
      const d = wrap(raw - shown), k = 1 - Math.exp(-Math.max(0, Math.min(dt, .25)) / tau);
      shown = ((shown + d * k) % 360 + 360) % 360; turn += d * k;
      return { deg: shown, turn };
    },
    how: null, accuracy: null,
  };
}
