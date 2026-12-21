// Sayaç's auto count runs on the clock, not on a timer: it keeps counting on the home screen
// and while the app is closed. The store keeps { at, base, rate, step } while it runs.
export function tallyNow(S) {
  const n = Number(S.get('n', 0)) || 0, a = S.get('auto', null);
  if (!a) return { n, on: false, hit: false };
  const goal = S.get('goal', 0), step = a.step || 1;
  let v = a.base + Math.floor(Math.max(0, Date.now() - a.at) * a.rate / 1000) * step;
  const hit = goal > 0 && a.base < goal && v >= goal;
  if (hit) { v = a.base + Math.ceil((goal - a.base) / step) * step; S.set('auto', null); }
  if (v !== n) S.set('n', v);
  return { n: v, on: !hit, hit };
}
// a manual change while it runs: count on from the new value
export function tallyRebase(S, n) {
  const a = S.get('auto', null);
  S.set('n', n);
  const goal = S.get('goal', 0);
  if (a) S.set('auto', goal > 0 && a.base < goal && n >= goal ? null : { ...a, at: Date.now(), base: n });
}
