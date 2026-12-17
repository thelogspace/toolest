// Screens of common phones and tablets, for the ruler (02.01). A web page is never told how big the screen
// really is, so the ruler needs the pixel density from somewhere: from this list, from the user, or a bank card.
// Each entry: name, ppi (the maker's figure) and nat, the panel's short side in real pixels. The ruler's scale is
// then ppi × (short side in CSS px) ÷ nat, which also holds when the phone draws at a lower resolution than its
// panel (iPhone Plus models, Samsung's FHD+ setting).
// iPhones and iPads are recognised by the screen Safari reports (css: short, long side in points, scale);
// Android phones by the model name Chrome can give (navigator.userAgentData, read on the device, never sent).

const ip = (name, ppi, nat, s, l, x) => ({ g: 'iPhone', name, ppi, nat, css: [s, l, x] });
const pad = (name, ppi, nat, s, l) => ({ g: 'iPad', name, ppi, nat, css: [s, l, 2] });
const an = (g, name, ppi, nat, re) => ({ g, name, ppi, nat, re });

export const SCREENS = [
  ip('iPhone 16 Pro Max, 17 Pro Max', 460, 1320, 440, 956, 3),
  ip('iPhone 16 Pro, 17, 17 Pro', 460, 1206, 402, 874, 3),
  ip('iPhone Air', 460, 1260, 420, 912, 3),
  ip('iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus', 460, 1290, 430, 932, 3),
  ip('iPhone 14 Pro, 15, 15 Pro, 16', 460, 1179, 393, 852, 3),
  ip('iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e', 460, 1170, 390, 844, 3),
  ip('iPhone 12 Pro Max, 13 Pro Max, 14 Plus', 458, 1284, 428, 926, 3),
  ip('iPhone 12 mini, 13 mini', 476, 1080, 375, 812, 3),
  ip('iPhone X, XS, 11 Pro', 458, 1125, 375, 812, 3),
  ip('iPhone XS Max, 11 Pro Max', 458, 1242, 414, 896, 3),
  ip('iPhone XR, 11', 326, 828, 414, 896, 2),
  ip('iPhone 8 Plus, 7 Plus, 6s Plus', 401, 1080, 414, 736, 3),
  ip('iPhone SE (2. ve 3. nesil), 8, 7, 6s', 326, 750, 375, 667, 2),
  ip('iPhone SE (1. nesil), 5s', 326, 640, 320, 568, 2),
  pad('iPad mini (6. ve 7. nesil)', 326, 1488, 744, 1133),
  pad('iPad (10. ve 11. nesil), iPad Air 11"', 264, 1640, 820, 1180),
  pad('iPad Pro 11"', 264, 1668, 834, 1194),
  pad('iPad Pro 12,9", iPad Air 13"', 264, 2048, 1024, 1366),
  pad('iPad Pro 13" (M4)', 264, 2064, 1032, 1376),
  an('Samsung', 'Galaxy S25 Ultra', 498, 1440, /SM-S938/),
  an('Samsung', 'Galaxy S25+', 513, 1440, /SM-S936/),
  an('Samsung', 'Galaxy S25', 416, 1080, /SM-S931/),
  an('Samsung', 'Galaxy S24 Ultra', 505, 1440, /SM-S928/),
  an('Samsung', 'Galaxy S24+', 513, 1440, /SM-S926/),
  an('Samsung', 'Galaxy S24', 416, 1080, /SM-S921/),
  an('Samsung', 'Galaxy S24 FE', 385, 1080, /SM-S721/),
  an('Samsung', 'Galaxy S23 Ultra', 500, 1440, /SM-S918/),
  an('Samsung', 'Galaxy S23+', 393, 1080, /SM-S916/),
  an('Samsung', 'Galaxy S23', 425, 1080, /SM-S911/),
  an('Samsung', 'Galaxy S23 FE', 403, 1080, /SM-S711/),
  an('Samsung', 'Galaxy A56', 385, 1080, /SM-A566/),
  an('Samsung', 'Galaxy A55', 390, 1080, /SM-A556/),
  an('Samsung', 'Galaxy A54', 403, 1080, /SM-A546/),
  an('Samsung', 'Galaxy A36', 385, 1080, /SM-A366/),
  an('Samsung', 'Galaxy A35', 390, 1080, /SM-A356/),
  an('Samsung', 'Galaxy A34', 390, 1080, /SM-A346/),
  an('Samsung', 'Galaxy A25', 396, 1080, /SM-A256/),
  an('Samsung', 'Galaxy A16', 385, 1080, /SM-A16[56]/),
  an('Samsung', 'Galaxy A15', 396, 1080, /SM-A15[56]/),
  an('Google', 'Pixel 9 Pro XL', 486, 1344, /Pixel 9 Pro XL/i),
  an('Google', 'Pixel 9 Pro', 495, 1280, /Pixel 9 Pro(?! XL)/i),
  an('Google', 'Pixel 9, 9a', 422, 1080, /Pixel 9(?! Pro)/i),
  an('Google', 'Pixel 8 Pro', 489, 1344, /Pixel 8 Pro/i),
  an('Google', 'Pixel 8', 428, 1080, /Pixel 8(?! Pro|a)/i),
  an('Google', 'Pixel 8a', 430, 1080, /Pixel 8a/i),
  an('Google', 'Pixel 7', 416, 1080, /Pixel 7(?! Pro|a)/i),
  an('Google', 'Pixel 7a', 429, 1080, /Pixel 7a/i),
  an('Xiaomi', 'Xiaomi 14', 460, 1200, /^Xiaomi 14$/i),
  an('Xiaomi', 'Xiaomi 13T, 13T Pro', 446, 1220, /Xiaomi 13T/i),
  an('Xiaomi', 'Redmi Note 13 Pro', 446, 1220, /Redmi Note 13 Pro/i),
  an('Xiaomi', 'Redmi Note 13', 395, 1080, /Redmi Note 13(?! Pro)/i),
  an('Xiaomi', 'Redmi Note 12', 395, 1080, /Redmi Note 12/i),
  an('Xiaomi', 'POCO X6 Pro', 446, 1220, /POCO X6 Pro/i),
  an('OnePlus', 'OnePlus 12', 510, 1440, /OnePlus 12|CPH2581|CPH2573/i),
];
SCREENS.forEach((s, i) => { s.id = `${s.g}:${s.name}`; s.i = i; });
export const screenById = id => SCREENS.find(s => s.id === id) || null;
export const GROUPS = [...new Set(SCREENS.map(s => s.g))];

// What the device tells about itself. Everything here is read locally.
export function screenInfo() {
  const sw = Math.min(screen.width, screen.height), sl = Math.max(screen.width, screen.height), dpr = devicePixelRatio || 1;
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const ios = /iPhone|iPod/.test(ua), ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch), android = /Android/.test(ua);
  return { sw, sl, dpr, ios, ipad, android, mac: !ipad && /Macintosh/.test(ua), model: '', matches: [] };
}
export async function detectScreen() {
  const d = screenInfo();
  if (d.ios || d.ipad) {
    const x = d.dpr >= 2.5 ? 3 : 2;
    d.matches = SCREENS.filter(s => s.css && s.g === (d.ios ? 'iPhone' : 'iPad') && s.css[0] === d.sw && s.css[1] === d.sl && s.css[2] === x);
  } else if (d.android) {
    try { d.model = (await navigator.userAgentData?.getHighEntropyValues?.(['model']))?.model || ''; } catch {}
    if (!d.model) { const m = navigator.userAgent.match(/Android [\d.]+;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/); if (m && m[1].trim() !== 'K') d.model = m[1].trim(); }
    if (d.model) d.matches = SCREENS.filter(s => s.re && s.re.test(d.model));
  }
  return d;
}
// CSS px per inch for a listed screen on this device
export const pxinOf = (s, d) => s.ppi * d.sw / s.nat;
// Without a match, the platform's own density rule: iPhones draw 163 CSS px per inch at 2× and ~153 at 3×,
// iPads 132 (mini 163), Android 160 dp per inch (real panels land within about ±8 %), desktops 96 (Mac 113).
export function estimate(d) {
  if (d.ios) return { pxin: d.dpr >= 2.5 ? 153 : 163, why: 'iPhone' };
  if (d.ipad) return { pxin: d.sw <= 744 ? 163 : 132, why: 'iPad' };
  if (d.android) return { pxin: 160, why: d.sw >= 600 ? 'Android tablet' : 'Android' };
  if (d.mac) return { pxin: d.dpr >= 2 ? 113 : 96, why: 'Mac' };
  return { pxin: 96, why: 'masaüstü' };
}
