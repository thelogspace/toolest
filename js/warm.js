// Font warm-up. The first time a glyph that the main font lacks (× ÷ √ ° → …) is laid out, the
// browser searches the system fonts for it — a long, one-off stall that used to land on the first
// tap that opened a tool. Laying these glyphs out once while the app is idle pays it in advance.
// (Generated from the characters used in js/ and index.html.)
export const GLYPHS = "\u02b8\u02e3\u0393\u0394\u0398\u039b\u039e\u03a0\u03a3\u03a6\u03a8\u03a9\u03b1\u03b2\u03b3\u03b6\u03c0\u2013\u2014\u2019\u201c\u201d\u2026\u2032\u2033\u2039\u203a\u2074\u2077\u207b\u2080\u2081\u2082\u20ac\u20ba\u2191\u2192\u2193\u21b5\u21e9\u2212\u221a\u221e\u2248\u2265\u232b\u23f1\u2420\u25b2\u25b6\u25bc\u25c0\u25cf\u2600\u263e\u266f\u269b\u270a\u270b\u270c\u2713\u2715\u2728\u275a\u27f3\u2b50\u3030\ufe0e\ufe0f\ufeff\uff0b\ufffd\ud83c\udf00\ud83c\udf05\ud83c\udf07\ud83c\udf0c\ud83c\udf0d\ud83c\udf11\ud83c\udf13\ud83c\udf15\ud83c\udf17\ud83c\udf19\ud83c\udf89\ud83c\udfd4\ud83c\udfdf\ud83d\udc0b\ud83d\udc1c\ud83d\udd25\ud83d\udd2d\ud83d\udd34\ud83d\udd35\ud83d\udd37\ud83d\udd4b\ud83d\udd78\ud83d\uddfa\ud83d\ude00\ud83d\udef0\ud83e\udda0\ud83e\uddcd\ud83e\uddec\ud83e\ude78\ud83e\ude90";

// One small row per idle slot, so the warm-up itself never stalls. (Warming every size was measured
// too: it costs more up front than it saves later, so only the fallback glyphs are warmed.)
export function warmFonts() {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none;white-space:pre;contain:layout paint';
  document.body.append(el);
  // The search for a missing glyph is the slow part, so each row carries only a few glyphs: one long stall of
  // several hundred ms on a slow phone becomes many short ones that fit in idle time.
  const chars = [...(GLYPHS + ' 0123456789 ÇĞİÖŞÜçğıöşü AaBbCc')], rows = [];
  for (const f of ['var(--font)', 'var(--mono)']) for (const w of [400, 600]) for (let i = 0; i < chars.length; i += 8) rows.push([`font:${w} 17px ${f}`, chars.slice(i, i + 8).join('')]);
  const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(() => fn({ timeRemaining: () => 6 }), 50));
  const step = dl => {
    if (rows.length && dl.timeRemaining() > 8) { const [css, text] = rows.shift(), r = document.createElement('div'); r.style.cssText = css; r.textContent = text; el.append(r); void r.offsetHeight; r.remove(); }
    if (rows.length) idle(step); else el.remove();
  };
  idle(step);
}
