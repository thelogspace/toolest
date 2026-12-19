// Read only the TIFF directories needed by the privacy preview. Limit reads to the EXIF chunk.
function tiff(data) {
  const v = new DataView(data.buffer, data.byteOffset, data.length);
  const le = v.getUint16(0) === 0x4949;
  const u16 = p => v.getUint16(p,le), u32 = p => v.getUint32(p,le);
  if ((!le && u16(0) !== 0x4d4d) || u16(2) !== 42) throw Error('TIFF');
  function directory(p) {
    const fields = new Map();
    if (!p) return fields;
    const n = u16(p);
    if (p+2+n*12 > data.length) throw Error('IFD');
    for (let i=0; i<n; i++) {
      const a = p+2+i*12, id = u16(a), type = u16(a+2), count = u32(a+4);
      if (type === 4 && count === 1) fields.set(id,u32(a+8));
      if (type === 2 && count && count <= 512) {
        const start = count > 4 ? u32(a+8) : a+8;
        if (start + count <= data.length) fields.set(id,new TextDecoder().decode(data.subarray(start,start+count)).split('\0')[0].trim());
      }
      if (type === 5 && count === 3) {
        const start = u32(a+8);
        const parts = [0,8,16].map(i => u32(start+i)/u32(start+i+4));
        fields.set(id,parts[0]+parts[1]/60+parts[2]/3600);
      }
    }
    return fields;
  }
  const main = directory(u32(4));
  const child = tag => directory(Number.isInteger(main.get(tag)) ? main.get(tag) : 0);
  const ex = child(0x8769), gps = child(0x8825);
  const lat = gps.get(2), lon = gps.get(4);
  const coords = Number.isFinite(lat) && lat<=90 && Number.isFinite(lon) && lon<=180 && ['N','S'].includes(gps.get(1)) && ['E','W'].includes(gps.get(3));
  const model = main.get(0x110), make = main.get(0x10f);
  return {
    camera: [make && !String(model).startsWith(make) && make,model].filter(Boolean).join(' '),
    date: ex.get(0x9003) || ex.get(0x9004) || main.get(0x132),
    gps: coords ? (gps.get(1)==='S' ? -lat : lat).toFixed(5)+', '+(gps.get(3)==='W' ? -lon : lon).toFixed(5) : gps.size ? 'GPS kaydı var · koordinat okunamadı' : ''
  };
}

export function metadata(buffer) {
  const v = new DataView(buffer), b = new Uint8Array(buffer);
  const code = p => String.fromCharCode(...b.subarray(p,p+4));
  const u32 = (p,le=false) => v.getUint32(p,le);
  function read(p,n) {
    if (p+n > b.length) throw Error('EXIF');
    return tiff(b.subarray(p+(code(p)==='Exif' ? 6 : 0),p+n));
  }
  if (v.getUint16(0) === 0xffd8) {
    for (let p=2;p<b.length;) {
      while (b[p]===255) p++;
      const tag = b[p++];
      if (tag===218 || tag===217) break;
      const n = v.getUint16(p);
      if (n<2) throw Error('JPEG');
      if (tag===225 && code(p+2)==='Exif') return read(p+2,n-2);
      p += n;
    }
  } else if (u32(0)===0x89504e47) {
    for (let p=8;p+12<=b.length;p+=u32(p)+12)
      if (code(p+4)==='eXIf') return read(p+8,u32(p));
  } else if (code(0)==='RIFF' && code(8)==='WEBP') {
    for (let p=12;p+8<=b.length;) {
      const n=u32(p+4,true);
      if (code(p)==='EXIF') return read(p+8,n);
      p+=8+n+n%2;
    }
  } else throw Error('Biçim');
  return null;
}
