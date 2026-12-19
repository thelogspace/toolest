// Toolest's own PDF reader and writer: enough of ISO 32000 to take pages out of PDFs, put pages of several PDFs
// together, turn them, and to make a PDF from pictures. Nothing is drawn (no renderer): a page is copied whole, with
// everything it uses. Classic and stream cross-reference tables, object streams, incremental updates; a damaged
// table falls back to scanning the file for its objects. Encrypted files are refused. No third-party code.

const WS = new Set([0, 9, 10, 12, 13, 32]), DELIM = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]);
export class Ref { constructor(n, g) { this.n = n; this.g = g; } }
export class Name { constructor(v) { this.v = v; } }
export class Str { constructor(b) { this.b = b; } }
export class Dict { constructor(m = new Map()) { this.m = m; } get(k) { return this.m.get(k); } set(k, v) { this.m.set(k, v); return this; } has(k) { return this.m.has(k); } }
export class Stream { constructor(dict, data) { this.dict = dict; this.data = data; } }
const KW = Symbol('kw');
const enc = new TextEncoder(), latin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
export class PdfError extends Error {}

// ——— lexer / parser ———
class Lexer {
  constructor(b, p = 0) { this.b = b; this.p = p; }
  skip() { const b = this.b; for (;;) { while (this.p < b.length && WS.has(b[this.p])) this.p++; if (b[this.p] === 37) { while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p++; } else return; } }
  token() { // a raw token: a keyword, a number or a delimiter word
    this.skip(); const b = this.b, s = this.p; if (s >= b.length) return null;
    const c = b[s];
    if (c === 60 && b[s + 1] === 60) { this.p += 2; return '<<'; } if (c === 62 && b[s + 1] === 62) { this.p += 2; return '>>'; }
    if (DELIM.has(c)) { this.p++; return String.fromCharCode(c); }
    while (this.p < b.length && !WS.has(b[this.p]) && !DELIM.has(b[this.p])) this.p++;
    return latin(b.subarray(s, this.p));
  }
  obj() {
    const t = this.token(); if (t == null) throw new PdfError('Dosya beklenmedik yerde bitti');
    if (t === '<<') { const d = new Dict(); for (;;) { this.skip(); if (this.b[this.p] === 62 && this.b[this.p + 1] === 62) { this.p += 2; break; } const k = this.obj(); if (!(k instanceof Name)) { if (k === KW) break; continue; } d.set(k.v, this.obj()); } return d; }
    if (t === '[') { const a = []; for (;;) { this.skip(); if (this.b[this.p] === 93) { this.p++; break; } if (this.p >= this.b.length) break; a.push(this.obj()); } return a; }
    if (t === '/') { const s = this.p; while (this.p < this.b.length && !WS.has(this.b[this.p]) && !DELIM.has(this.b[this.p])) this.p++; return new Name(latin(this.b.subarray(s, this.p))); }
    if (t === '(') return this.lit();
    if (t === '<') return this.hex();
    if (t === 'true') return true; if (t === 'false') return false; if (t === 'null') return null;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) {
      const v = parseFloat(t);
      if (/^\d+$/.test(t)) { const save = this.p, g = this.token(); if (g != null && /^\d+$/.test(g)) { const r = this.token(); if (r === 'R') return new Ref(v, +g); } this.p = save; }
      return v;
    }
    if (t === ']' || t === '>>' || t === '>' || t === ')' || t === '}' || t === '{') return KW;
    return KW;   // a stray keyword (obj, endobj, stream…) — the caller looks at the bytes itself
  }
  lit() {
    const b = this.b, out = []; let depth = 1;
    while (this.p < b.length) {
      let c = b[this.p++];
      if (c === 92) { c = b[this.p++];
        const m = { 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 }[c];
        if (m != null) out.push(m);
        else if (c >= 48 && c <= 55) { let v = c - 48; for (let i = 0; i < 2 && b[this.p] >= 48 && b[this.p] <= 55; i++) v = v * 8 + b[this.p++] - 48; out.push(v & 255); }
        else if (c === 13) { if (b[this.p] === 10) this.p++; } else if (c !== 10) out.push(c);
        continue; }
      if (c === 40) depth++; else if (c === 41 && --depth === 0) break;
      out.push(c);
    }
    return new Str(Uint8Array.from(out));
  }
  hex() {
    const b = this.b, out = []; let hi = -1;
    while (this.p < b.length) { const c = b[this.p++]; if (c === 62) break; const v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1; if (v < 0) continue; if (hi < 0) hi = v; else { out.push(hi * 16 + v); hi = -1; } }
    if (hi >= 0) out.push(hi * 16);
    return new Str(Uint8Array.from(out));
  }
}
const isName = (v, n) => v instanceof Name && v.v === n;
const find = (b, s, from = 0, back = false) => { const k = enc.encode(s); if (back) { for (let i = Math.min(from, b.length - k.length); i >= 0; i--) { let j = 0; while (j < k.length && b[i + j] === k[j]) j++; if (j === k.length) return i; } return -1; }
  outer: for (let i = from; i <= b.length - k.length; i++) { for (let j = 0; j < k.length; j++) if (b[i + j] !== k[j]) continue outer; return i; } return -1; };

async function inflate(data) {
  if (typeof DecompressionStream === 'undefined') throw new PdfError('Bu tarayıcı sıkıştırılmış PDF açamıyor');
  for (const kind of ['deflate', 'deflate-raw']) {
    try {
      const src = kind === 'deflate' ? data : data.subarray(2);
      const ds = new DecompressionStream(kind), w = ds.writable.getWriter(); w.write(src).catch(() => {}); w.close().catch(() => {});
      const parts = [], r = ds.readable.getReader(); let n = 0;
      for (;;) { let x; try { x = await r.read(); } catch { if (n) break; throw 0; } if (x.done) break; parts.push(x.value); n += x.value.length; }
      const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
    } catch {}
  }
  throw new PdfError('Sıkıştırılmış bölüm açılamadı');
}
function unpredict(data, parms) { // PNG predictors (xref and object streams use them)
  const pr = parms && parms.get('Predictor') || 1; if (pr < 10) return data;
  const cols = parms.get('Columns') || 1, colors = parms.get('Colors') || 1, bpc = parms.get('BitsPerComponent') || 8, bpp = Math.max(1, Math.ceil(colors * bpc / 8)), rl = Math.ceil(cols * colors * bpc / 8);
  const rows = Math.floor(data.length / (rl + 1)), out = new Uint8Array(rows * rl); let prev = new Uint8Array(rl);
  for (let r = 0; r < rows; r++) { const f = data[r * (rl + 1)], row = data.subarray(r * (rl + 1) + 1, (r + 1) * (rl + 1)), cur = out.subarray(r * rl, (r + 1) * rl);
    for (let i = 0; i < rl; i++) { const a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0; let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255; } prev = cur; }
  return out;
}

// ——— a document ———
export class PdfDoc {
  constructor(b) { this.b = b; this.xref = new Map(); this.cache = new Map(); this.stm = new Map(); this.trailer = null; }
  static async open(buf) {
    const d = new PdfDoc(buf instanceof Uint8Array ? buf : new Uint8Array(buf));
    if (find(d.b, '%PDF-', 0) < 0 || find(d.b, '%PDF-', 0) > 1024) throw new PdfError('Bu bir PDF dosyası değil');
    let ok = false; try { ok = await d.readXref(); if (ok) await d.loadObjStreams(); } catch { ok = false; }
    if (!ok || !d.rootOk()) { d.xref.clear(); d.cache.clear(); d.stm.clear(); d.trailer = null; await d.scan(); }
    if (d.trailer.get('Encrypt')) throw new PdfError('Şifreli PDF: önce şifresini kaldırman gerekir');
    d.pages = d.collectPages();
    if (!d.pages.length) throw new PdfError('PDF’te sayfa bulunamadı');
    return d;
  }
  rootOk() { try { const r = this.get(this.trailer.get('Root')); return r instanceof Dict && this.get(r.get('Pages')) instanceof Dict; } catch { return false; } }
  async readXref() {
    const b = this.b, sx = find(b, 'startxref', b.length - 1, true); if (sx < 0) return false;
    const lx = new Lexer(b, sx + 9); let off = lx.obj(); const seen = new Set();
    while (typeof off === 'number' && !seen.has(off) && off > 0 && off < b.length) {
      seen.add(off); let tr;
      const lex = new Lexer(b, off); lex.skip();
      if (find(b, 'xref', lex.p) === lex.p) { lex.p += 4; tr = this.xrefTable(lex); const xs = tr.get('XRefStm'); if (typeof xs === 'number') await this.xrefStream(xs); }
      else tr = await this.xrefStream(off);
      if (!tr) return false;
      if (!this.trailer) this.trailer = tr;
      off = tr.get('Prev');
    }
    return !!this.trailer;
  }
  xrefTable(lex) {
    for (;;) { const save = lex.p, t = lex.token(); if (t === 'trailer') return lex.obj();
      if (!/^\d+$/.test(t || '')) { lex.p = save; return null; }
      const start = +t, n = +lex.token();
      for (let i = 0; i < n; i++) { const o = +lex.token(), g = +lex.token(), k = lex.token(); const num = start + i; if (k === 'n' && o > 0 && !this.xref.has(num)) this.xref.set(num, { o, g }); else if (!this.xref.has(num)) this.xref.set(num, null); } }
  }
  async xrefStream(off) {
    const s = this.readAt(off); if (!(s instanceof Stream) || !isName(s.dict.get('Type'), 'XRef')) return null;
    const data = await this.decode(s), W = s.dict.get('W'), size = s.dict.get('Size'), idx = s.dict.get('Index') || [0, size], rw = W[0] + W[1] + W[2];
    const f = (p, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + data[p + i]; return v; };
    let p = 0;
    for (let k = 0; k < idx.length; k += 2) for (let i = 0; i < idx[k + 1] && p + rw <= data.length; i++, p += rw) {
      const num = idx[k] + i, t = W[0] ? f(p, W[0]) : 1, a = f(p + W[0], W[1]), c = f(p + W[0] + W[1], W[2]);
      if (this.xref.has(num)) continue;
      this.xref.set(num, t === 1 ? { o: a, g: c } : t === 2 ? { s: a, i: c } : null);
    }
    return s.dict;
  }
  async scan() { // the table is missing or wrong: find every "n g obj" in the file (a later one wins)
    const b = this.b, s = latin(b), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) { const num = +m[1]; if (m.index && !WS.has(b[m.index - 1]) && !DELIM.has(b[m.index - 1])) continue; this.xref.set(num, { o: m.index, g: +m[2] }); }
    let tr = null; for (let i = s.lastIndexOf('trailer'); i >= 0 && !tr; i = s.lastIndexOf('trailer', i - 1)) { try { const d = new Lexer(b, i + 7).obj(); if (d instanceof Dict && d.get('Root')) tr = d; } catch {} }
    if (!tr) for (const [num, e] of this.xref) { try { const o = this.readAt(e.o); const dct = o instanceof Stream ? o.dict : o; if (dct instanceof Dict && isName(dct.get('Type'), 'XRef') && dct.get('Root')) { tr = dct; break; } } catch {} }
    await this.loadObjStreams(true);
    if (!tr) for (const [num] of this.xref) { try { const o = this.get(new Ref(num, 0)); if (o instanceof Dict && isName(o.get('Type'), 'Catalog')) { tr = new Dict().set('Root', new Ref(num, 0)); break; } } catch {} }
    if (!tr) throw new PdfError('PDF bozuk: içindekiler okunamadı');
    this.trailer = tr;
  }
  readAt(o) { // an indirect object at a byte offset
    const lx = new Lexer(this.b, o); const n = lx.token(), g = lx.token(), k = lx.token(); if (k !== 'obj') throw new PdfError('Nesne beklenmedik yerde');
    const v = lx.obj(); if (!(v instanceof Dict)) return v;
    lx.skip(); if (find(this.b, 'stream', lx.p) !== lx.p) return v;
    let p = lx.p + 6; if (this.b[p] === 13) p++; if (this.b[p] === 10) p++;
    let len = v.get('Length'); if (len instanceof Ref) { try { len = this.get(len); } catch { len = null; } }
    let end = typeof len === 'number' ? p + len : -1;
    if (end < 0 || end > this.b.length || find(this.b, 'endstream', end) - end > 4 || find(this.b, 'endstream', end) < 0) {
      end = find(this.b, 'endstream', p); if (end < 0) end = this.b.length;
      while (end > p && (this.b[end - 1] === 10 || this.b[end - 1] === 13)) end--;
    }
    return new Stream(v, this.b.subarray(p, end));
  }
  async decode(s) {
    let f = s.dict.get('Filter'), parms = s.dict.get('DecodeParms'); f = Array.isArray(f) ? f : f ? [f] : []; parms = Array.isArray(parms) ? parms : [parms];
    let d = s.data;
    for (let i = 0; i < f.length; i++) { if (!isName(f[i], 'FlateDecode')) throw new PdfError('Desteklenmeyen sıkıştırma: ' + (f[i] && f[i].v)); d = unpredict(await inflate(d), parms[i] instanceof Dict ? parms[i] : this.get(parms[i])); }
    return d;
  }
  async loadObjStreams(all = false) {
    const need = new Set(); for (const e of this.xref.values()) if (e && e.s != null) need.add(e.s);
    if (all) for (const [num, e] of this.xref) { if (!e || e.o == null) continue; try { const o = this.readAt(e.o); if (o instanceof Stream && isName(o.dict.get('Type'), 'ObjStm')) need.add(num); } catch {} }
    for (const sn of need) {
      if (this.stm.has(sn)) continue;
      try { const s = this.get(new Ref(sn, 0)); if (!(s instanceof Stream)) continue; const data = await this.decode(s), n = s.dict.get('N'), first = s.dict.get('First'), lx = new Lexer(data); const heads = [];
        for (let i = 0; i < n; i++) heads.push([+lx.token(), +lx.token()]);
        const objs = new Map(); heads.forEach(([num, off]) => { try { objs.set(num, new Lexer(data, first + off).obj()); } catch {} });
        this.stm.set(sn, objs);
        if (all) for (const num of objs.keys()) if (!this.xref.get(num)) this.xref.set(num, { s: sn, i: 0 });   // an object written out later (an update) wins
      } catch {}
    }
  }
  get(v) { // resolve a reference (once)
    if (!(v instanceof Ref)) return v;
    if (this.cache.has(v.n)) return this.cache.get(v.n);
    const e = this.xref.get(v.n); let o = null;
    if (e && e.o != null) { this.cache.set(v.n, null); o = this.readAt(e.o); }
    else if (e && e.s != null) { const m = this.stm.get(e.s); o = m ? m.get(v.n) ?? null : null; }
    this.cache.set(v.n, o); return o;
  }
  collectPages() {
    const out = [], seen = new Set(), INH = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
    const walk = (ref, inh, depth) => {
      if (depth > 64) return; const node = this.get(ref); if (!(node instanceof Dict)) return;
      if (ref instanceof Ref) { if (seen.has(ref.n)) return; seen.add(ref.n); }
      const own = { ...inh }; for (const k of INH) if (node.has(k)) own[k] = node.get(k);
      const kids = this.get(node.get('Kids'));
      if (isName(node.get('Type'), 'Pages') || (Array.isArray(kids) && !isName(node.get('Type'), 'Page'))) { if (Array.isArray(kids)) for (const k of kids) walk(k, own, depth + 1); }
      else out.push({ ref, dict: node, inh: own });
    };
    const root = this.get(this.trailer.get('Root')); walk(root.get('Pages'), {}, 0);
    return out;
  }
  pageSize(i) { const p = this.pages[i], box = this.get(p.inh.CropBox || p.inh.MediaBox) || [0, 0, 595, 842], b = box.map(x => this.get(x)); const rot = ((this.get(p.inh.Rotate) || 0) % 360 + 360) % 360; const w = Math.abs(b[2] - b[0]), h = Math.abs(b[3] - b[1]); return rot % 180 ? { w: h, h: w } : { w, h }; }
}

// ——— writer ———
const numStr = v => Number.isInteger(v) ? String(v) : (Math.round(v * 1e6) / 1e6).toString();
class Writer {
  constructor() { this.objs = [null]; }
  alloc() { this.objs.push(undefined); return this.objs.length - 1; }
  put(n, v) { this.objs[n] = v; return new Ref(n, 0); }
  add(v) { return this.put(this.alloc(), v); }
  ser(v, out) {
    if (v == null) out.push('null');
    else if (v === true || v === false) out.push(String(v));
    else if (typeof v === 'number') out.push(numStr(v));
    else if (v instanceof Ref) out.push(`${v.n} ${v.g} R`);
    else if (v instanceof Name) out.push('/' + v.v);
    else if (v instanceof Str) { let s = '<'; for (const x of v.b) s += x.toString(16).padStart(2, '0'); out.push(s + '>'); }
    else if (Array.isArray(v)) { out.push('['); v.forEach((x, i) => { if (i) out.push(' '); this.ser(x, out); }); out.push(']'); }
    else if (v instanceof Dict) { out.push('<<'); for (const [k, x] of v.m) { out.push('/' + k + ' '); this.ser(x, out); out.push(' '); } out.push('>>'); }
    else out.push('null');
  }
  bytes(root, info) {
    const parts = [], offs = []; let len = 0;
    const push = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
    push('%PDF-1.7\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]));   // a binary comment: the file is binary
    for (let n = 1; n < this.objs.length; n++) {
      offs[n] = len; let v = this.objs[n]; const out = [`${n} 0 obj\n`];
      if (v instanceof Stream) { v.dict.set('Length', v.data.length); this.ser(v.dict, out); out.push('\nstream\n'); push(out.join('')); push(v.data); push('\nendstream\nendobj\n'); }
      else { this.ser(v === undefined ? null : v, out); out.push('\nendobj\n'); push(out.join('')); }
    }
    const xo = len; let x = `xref\n0 ${this.objs.length}\n0000000000 65535 f \n`;
    for (let n = 1; n < this.objs.length; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
    const tr = new Dict().set('Size', this.objs.length).set('Root', root); if (info) tr.set('Info', info);
    const t = ['trailer\n']; this.ser(tr, t); push(x + t.join('') + `\nstartxref\n${xo}\n%%EOF\n`);
    const u = new Uint8Array(len); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return u;
  }
}
const pdfDate = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return new Str(enc.encode(`D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`)); };
const infoDict = w => w.add(new Dict().set('Producer', new Str(enc.encode('Toolest'))).set('CreationDate', pdfDate()));

// pages: [{ doc: PdfDoc, i: page index, rot: extra turn (0, 90, 180, 270) }] → a new PDF (Uint8Array)
export function assemble(pages) {
  const w = new Writer(), pagesRef = new Ref(w.alloc(), 0), maps = new Map(), kids = [];
  const pageOf = new Map();   // doc → Map(page obj num → new ref) for the pages that are kept
  const first = new Map(); pages.forEach(p => { if (!pageOf.has(p.doc)) pageOf.set(p.doc, new Map()); const pr = p.doc.pages[p.i].ref; if (pr instanceof Ref && !pageOf.get(p.doc).has(pr.n)) { const r = new Ref(w.alloc(), 0); pageOf.get(p.doc).set(pr.n, r); first.set(p, r); } });
  const copy = (doc, v) => {
    if (v instanceof Ref) {
      const kept = pageOf.get(doc).get(v.n); if (kept) return kept;
      const t = doc.get(v); if (t instanceof Dict && isName(t.get('Type'), 'Page')) return null;   // a link to a page that is left out
      let m = maps.get(doc); if (!m) maps.set(doc, m = new Map());
      if (m.has(v.n)) return m.get(v.n);
      const r = new Ref(w.alloc(), 0); m.set(v.n, r); w.put(r.n, copy(doc, t)); return r;
    }
    if (Array.isArray(v)) return v.map(x => copy(doc, x));
    if (v instanceof Stream) { const d = copy(doc, v.dict); return new Stream(d, v.data); }
    if (v instanceof Dict) { const d = new Dict(); for (const [k, x] of v.m) { if (k === 'Parent' || (k === 'Length' && x instanceof Ref)) continue; d.set(k, copy(doc, x)); } return d; }
    return v;
  };
  for (const p of pages) {
    const src = p.doc.pages[p.i]; let ref = first.get(p);
    if (!ref) ref = new Ref(w.alloc(), 0);   // the same page twice: a second copy of it
    const d = new Dict();
    for (const [k, x] of src.dict.m) { if (k === 'Parent') continue; d.set(k, copy(p.doc, x)); }
    for (const k of ['Resources', 'MediaBox', 'CropBox']) if (!d.has(k) && src.inh[k] != null) d.set(k, copy(p.doc, src.inh[k]));
    if (!d.has('MediaBox')) d.set('MediaBox', [0, 0, 595.28, 841.89]);
    const r0 = p.doc.get(src.inh.Rotate) || 0; const rot = (((r0 + (p.rot || 0)) % 360) + 360) % 360; if (rot) d.set('Rotate', rot); else d.m.delete('Rotate');
    d.set('Type', new Name('Page')).set('Parent', pagesRef);
    w.put(ref.n, d); kids.push(ref);
  }
  w.put(pagesRef.n, new Dict().set('Type', new Name('Pages')).set('Kids', kids).set('Count', kids.length));
  const root = w.add(new Dict().set('Type', new Name('Catalog')).set('Pages', pagesRef));
  return w.bytes(root, infoDict(w));
}

// images: [{ jpeg: Uint8Array, w, h (pixels), pw, ph (page, pt), x, y, dw, dh (where the picture sits, pt) }]
export function imagesPdf(images) {
  const w = new Writer(), pagesRef = new Ref(w.alloc(), 0), kids = [];
  for (const im of images) {
    const img = w.add(new Stream(new Dict().set('Type', new Name('XObject')).set('Subtype', new Name('Image')).set('Width', im.w).set('Height', im.h).set('ColorSpace', new Name(im.gray ? 'DeviceGray' : 'DeviceRGB')).set('BitsPerComponent', 8).set('Filter', new Name('DCTDecode')), im.jpeg));
    const cs = w.add(new Stream(new Dict(), enc.encode(`q ${numStr(im.dw)} 0 0 ${numStr(im.dh)} ${numStr(im.x)} ${numStr(im.y)} cm /Im0 Do Q`)));
    kids.push(w.add(new Dict().set('Type', new Name('Page')).set('Parent', pagesRef).set('MediaBox', [0, 0, numRound(im.pw), numRound(im.ph)]).set('Resources', new Dict().set('XObject', new Dict().set('Im0', img))).set('Contents', cs)));
  }
  w.put(pagesRef.n, new Dict().set('Type', new Name('Pages')).set('Kids', kids).set('Count', kids.length));
  const root = w.add(new Dict().set('Type', new Name('Catalog')).set('Pages', pagesRef));
  return w.bytes(root, infoDict(w));
}
const numRound = v => Math.round(v * 100) / 100;

// "1-3, 5, 8-" → zero-based page indexes, in the order written; null when the text is wrong
export function parseRanges(text, n) {
  const out = [], t = String(text).replace(/\s/g, ''); if (!t) return null;
  for (const part of t.split(/[,;]/)) {
    if (!part) continue; const m = /^(\d*)(?:([-–])(\d*))?$/.exec(part); if (!m) return null;
    let a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : n) : a; if (!m[1] && !m[2]) return null;
    if (a < 1 || b < 1 || a > n || b > n) return null;
    if (a <= b) for (let i = a; i <= b; i++) out.push(i - 1); else for (let i = a; i >= b; i--) out.push(i - 1);
  }
  return out.length ? out : null;
}

// A ZIP with the files stored as they are (PDFs and JPEGs are already compressed)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
export function zip(files) { // [{ name, data: Uint8Array }]
  const parts = [], central = []; let off = 0;
  const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
    h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
    c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + f.data.length;
  }
  const cs = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
