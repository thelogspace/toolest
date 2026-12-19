// CSV fields stay strings so identifiers, phone numbers and leading zeroes survive.
export function parseCSV(text, delim, strict = false) {
  text = text.replace(/^\uFEFF/, '');
  if (!delim) {
    const line = text.split(/[\r\n]/, 1)[0].replace(/"(?:[^"]|"")*"/g, '');
    delim = [',', ';', '\t', '|'].sort((a,b) => line.split(b).length - line.split(a).length)[0];
  }
  const rows = [];
  let row = [], field = '', quoted = false, closed = false;
  const end = () => { row.push(field); field = ''; closed = false; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i+1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === delim) end();
    else if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i+1] === '\n') i++;
      if (row.length || field || closed) { end(); rows.push(row); row = []; }
    } else if (c === '"' && !field && !closed) quoted = true;
    else {
      if (strict && (closed || c === '"')) throw Error('Tırnakları kontrol et · kayıt ' + (rows.length+1));
      field += c;
    }
  }
  if (strict && quoted) throw Error('Kapanmamış tırnak · kayıt ' + (rows.length+1));
  if (row.length || field || closed) { end(); rows.push(row); }
  return { rows, delim };
}

export function convertTable(text, toJSON, sep, header) {
  if (!text.trim()) return '';
  if (toJSON) {
    const { rows } = parseCSV(text, sep, true);
    if (!rows.length) return '';
    const keys = rows[0];
    if (header && (keys.some(k => !k.trim()) || new Set(keys).size !== keys.length))
      throw Error('Başlıklar boş veya tekrarlı. Başlık seçimini kapatabilir ya da ilk satırı düzeltebilirsin.');
    const bad = rows.findIndex(r => r.length !== keys.length);
    if (bad !== -1) throw Error('Sütun sayısı farklı · kayıt ' + (bad+1));
    return JSON.stringify(header ? rows.slice(1).map(r => Object.fromEntries(keys.map((k,i) => [k,r[i]]))) : rows, null, 2);
  }
  const data = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (!Array.isArray(data) || !data.length) throw Error('Nesnelerden veya satırlardan oluşan bir JSON dizisi gir.');
  const arrays = Array.isArray(data[0]);
  if (data.some(r => !r || typeof r !== 'object' || Array.isArray(r) !== arrays ||
    (arrays && r.length !== data[0].length))) throw Error('Satırların türü ve dizi uzunlukları aynı olmalı.');
  const keys = [...new Set(data.flatMap(r => Object.keys(r)))];
  if (!keys.length) throw Error('Sütun bulunamadı.');
  if (keys.length * data.length > 500000) throw Error('Tablo çok büyük. Daha az kayıt seç.');
  const quote = v => {
    const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return !s || s.includes(sep) || /["\r\n]/.test(s) ? '"' + s.replaceAll('"','""') + '"' : s;
  };
  const lines = data.map(r => keys.map(k => quote(Object.hasOwn(r,k) ? r[k] : null)).join(sep));
  if (header) lines.unshift(keys.map((k,i) => arrays ? 'S'+(i+1) : quote(k)).join(sep));
  return lines.join('\r\n');
}
