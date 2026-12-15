// Safe math expression compiler (Pratt parser). No eval. compile("2x^2+sin(x)") → (vars) => number
const FN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
  ln: Math.log, log: Math.log10, log2: Math.log2, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  sign: Math.sign, min: Math.min, max: Math.max, mod: (a, b) => ((a % b) + b) % b, nroot: (x, n) => x < 0 && n % 2 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n),
};
const TRIG = new Set(['sin', 'cos', 'tan']), ATRIG = new Set(['asin', 'acos', 'atan']);
const CONST = { pi: Math.PI, 'π': Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2 };

export function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) return NaN; if (n > 170) return Infinity;
  let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
}

function tokenize(s) {
  s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3');
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (num) { out.push({ t: 'n', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const id = s.slice(i).match(/^([a-zA-Zπ_][a-zA-Z0-9_]*)/);
    if (id) { out.push({ t: 'id', v: id[0].toLowerCase() === 'π' ? 'π' : id[0].toLowerCase() }); i += id[0].length; continue; }
    if ('+-*/^(),!%√'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error(`Beklenmeyen karakter: "${c}"`);
  }
  return out;
}

export function compile(src, opts = {}) {
  const deg = !!opts.deg, toks = tokenize(src); let p = 0;
  const peek = () => toks[p], next = () => toks[p++];
  const expect = t => { const k = next(); if (!k || k.t !== t) throw new Error(`"${t}" bekleniyordu`); };
  const bp = t => !t ? 0 : ({ '+': 10, '-': 10, '*': 20, '/': 20, '%': 20, '^': 30, '!': 40 })[t.t] ?? ((t.t === 'n' || t.t === 'id' || t.t === '(' || t.t === '√') ? 20 : 0);
  function nud(k) {
    if (!k) throw new Error('İfade eksik');
    if (k.t === 'n') return () => k.v;
    if (k.t === '(') { const e = parse(0); expect(')'); return e; }
    if (k.t === '-') { const e = parse(25); return v => -e(v); }
    if (k.t === '+') return parse(25);
    if (k.t === '√') { const e = parse(30); return v => Math.sqrt(e(v)); }
    if (k.t === 'id') {
      const name = k.v;
      if (peek() && peek().t === '(' && FN[name]) {
        next(); const args = []; if (peek() && peek().t !== ')') { args.push(parse(0)); while (peek() && peek().t === ',') { next(); args.push(parse(0)); } } expect(')');
        const f = FN[name];
        if (deg && TRIG.has(name)) return v => f(args[0](v) * Math.PI / 180);
        if (deg && ATRIG.has(name)) return v => f(args[0](v)) * 180 / Math.PI;
        return v => f(...args.map(a => a(v)));
      }
      if (name in CONST) return () => CONST[name];
      if (FN[name]) throw new Error(`${name}( ) parantez gerektirir`);
      return v => { if (!v || !(name in v)) throw new Error(`Bilinmeyen değişken: ${name}`); return v[name]; };
    }
    throw new Error('Geçersiz ifade');
  }
  function led(left, k) {
    switch (k.t) {
      case '+': { const r = parse(10); return v => left(v) + r(v); }
      case '-': { const r = parse(10); return v => left(v) - r(v); }
      case '*': { const r = parse(20); return v => left(v) * r(v); }
      case '/': { const r = parse(20); return v => left(v) / r(v); }
      case '%': { const r = parse(20); return v => left(v) % r(v); }
      case '^': { const r = parse(29); return v => Math.pow(left(v), r(v)); }
      case '!': return v => factorial(left(v));
      default: { p--; const r = parse(20); return v => left(v) * r(v); } // implicit multiplication
    }
  }
  function parse(rbp) {
    let left = nud(next());
    while (p < toks.length && bp(peek()) > rbp && peek().t !== ')' && peek().t !== ',') left = led(left, next());
    return left;
  }
  if (!toks.length) throw new Error('Boş ifade');
  const f = parse(0); if (p < toks.length) throw new Error('Fazladan karakter');
  return f;
}
export const evaluate = (src, vars, opts) => compile(src, opts)(vars || {});
export const clean = x => Number.isFinite(x) ? parseFloat(x.toPrecision(12)) : x;
export function fmtNum(x, max = 10) {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'Tanımsız' : (x > 0 ? '∞' : '−∞');
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e15 || a < 1e-9)) return x.toExponential(8).replace(/\.?0+e/, 'e').replace('.', ',');
  return clean(x).toLocaleString('tr-TR', { maximumFractionDigits: max, useGrouping: true });
}
