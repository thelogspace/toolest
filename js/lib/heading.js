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
