// Shared sky drawing helpers (moon disc with true terminator, sun arc) and refraction.
import { moonIllumination, phaseName, moonPhases } from './astro.js';

// Bennett (1982) refraction for apparent altitude from geometric altitude (deg). Valid above ≈ −1°.
export function refraction(h) { if (h < -1.5) return 0; const R = 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * Math.PI / 180) / 60; return Math.max(0, R); }

// Draw the moon as seen from the northern hemisphere (lit limb on the right while waxing).
// fraction: 0..1 illuminated, waxing: bool, flip: true for southern hemisphere view.
export function drawMoon(g, cx, cy, r, fraction, waxing, flip = false) {
  g.save(); g.translate(cx, cy); if (flip) g.scale(-1, 1);
  // dark disc
  const dk = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); dk.addColorStop(0, '#2a2f3e'); dk.addColorStop(1, '#141824');
  g.fillStyle = dk; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  // lit part: half disc on the lit side + ellipse of semi-axis |cos(phase)|·r
  const k = 1 - 2 * fraction, side = waxing ? 1 : -1; // k: 1 new … -1 full
  const lit = g.createRadialGradient(side * r * .25, -r * .25, r * .1, 0, 0, r * 1.05); lit.addColorStop(0, '#fffbea'); lit.addColorStop(.7, '#e9e2c8'); lit.addColorStop(1, '#bdb59a');
  g.fillStyle = lit; g.beginPath();
  g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, side < 0); // lit limb
  g.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (side > 0));
  g.fill();
  // subtle maria texture
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(90,90,80,.18)';
  [[-.25, -.2, .28], [.2, -.35, .18], [.15, .15, .22], [-.3, .3, .15], [.35, .3, .1]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x * r, y * r, s * r, 0, Math.PI * 2); g.fill(); });
  g.restore();
  g.save(); g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.restore();
}

// Moon age in days since the previous new moon (uses true phase times).
export function moonAge(date) {
  const prev = moonPhases(new Date(date.getTime() - 31 * 86400000), 10).filter(p => p.type === 0 && p.date <= date).pop();
  return prev ? (date - prev.date) / 86400000 : null;
}
export function moonInfo(date) { const m = moonIllumination(date); return { ...m, name: phaseName(m.elongation), age: moonAge(date) }; }
