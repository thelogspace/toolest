// Known-answer tests for the MD5 / CRC32 implementations in js/tools/forge.js (RFC 1321 / IEEE 802.3 vectors).
// Usage: node tests/check_hash.mjs
globalThis.Node = class {}; globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { head: { append() {} }, createElement: () => ({ style: {}, append() {}, setAttribute() {}, addEventListener() {}, classList: { add() {} } }), createTextNode: () => ({}) };
const { md5, crc32 } = await import(new URL('../js/tools/forge.js', import.meta.url));
const e = s => new TextEncoder().encode(s);
const V = [['', 'd41d8cd98f00b204e9800998ecf8427e', '00000000'], ['a', '0cc175b9c0f1b6a831c399e269772661', 'e8b7be43'], ['abc', '900150983cd24fb0d6963f7d28e17f72', '352441c2'],
  ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0', '20159d7f'], ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b', '4c2750bd'],
  ['12345678901234567890123456789012345678901234567890123456789012345678901234567890', '57edf4a22be3c955ac49da2e2107b67a', '7ca94a72'], ['ğüşıöç İ 😀', '0849f8285d15b325f1241cbe1c7a3d55', '77c02143']];
let bad = 0; for (const [s, m, c] of V) { const a = md5(e(s)), b = crc32(e(s)); if (a !== m || b !== c) { bad++; console.log('FAIL', JSON.stringify(s), a, b); } }
console.log(bad ? `${bad} FAILED` : `hash OK (${V.length} vectors)`); process.exit(bad ? 1 : 0);
