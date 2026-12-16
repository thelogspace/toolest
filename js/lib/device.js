// What a web page can honestly learn about the device it runs on. Every value says where it comes from;
// anything the browser does not expose is reported as unavailable, never guessed.
// Shared by the Device status tool (07.13) and its cube face.

// ——— battery: level, charging, and a measured charge / drain rate ———
const bat = { b: null, ready: null, samples: [] };   // samples: [t, level] since the last plug change
function sample() { const b = bat.b; if (!b) return; const t = Date.now(), s = bat.samples; if (!s.length || s[s.length - 1][1] !== b.level) s.push([t, b.level]); if (s.length > 60) s.shift(); }
export function battery() {
  if (bat.ready) return bat.ready;
  bat.ready = (navigator.getBattery ? navigator.getBattery() : Promise.reject(new Error('no battery api'))).then(b => {
    bat.b = b; sample();
    b.addEventListener('levelchange', sample);
    b.addEventListener('chargingchange', () => { bat.samples = []; sample(); });
    return b;
  }).catch(() => null);
  return bat.ready;
}
// %/hour from the level steps seen (needs at least two steps, about 2% apart)
export function batteryRate() {
  const s = bat.samples; if (s.length < 2) return null;
  const [t0, l0] = s[0], [t1, l1] = s[s.length - 1]; if (t1 - t0 < 4 * 60000 || Math.abs(l1 - l0) < .015) return null;
  return (l1 - l0) * 100 / ((t1 - t0) / 3600000);
}

// ——— CPU: how much of a core this page can get right now ———
// Every second: count how many iterations of a fixed loop fit in 3 ms. The best count seen is "idle";
// a lower count means other work (other apps, thermal throttling) is competing. An estimate, labelled as one.
const cpu = { best: 0, last: null, hist: [], users: 0, timer: 0 };
function probe() {
  const t0 = performance.now(); let n = 0, x = 0;
  while (performance.now() - t0 < 3) { for (let i = 0; i < 200; i++) x += Math.sqrt(i + n); n++; }
  cpu.best = Math.max(cpu.best * .999, n);
  const free = Math.min(1, n / cpu.best);
  cpu.last = 1 - free; cpu.hist.push(cpu.last); if (cpu.hist.length > 60) cpu.hist.shift();
  return x;
}
export function cpuWatch(on) {
  cpu.users += on ? 1 : -1;
  if (cpu.users > 0 && !cpu.timer) { probe(); cpu.timer = setInterval(() => { if (!document.hidden) probe(); }, 1000); }
  if (cpu.users <= 0 && cpu.timer) { clearInterval(cpu.timer); cpu.timer = 0; cpu.users = 0; }
}
export const cpuLoad = () => { const h = cpu.hist.slice(-5); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : null; };
export const cpuHistory = () => cpu.hist;

// ——— screen refresh: measured from animation frames ———
let hz = null;
export function measureHz() {
  return new Promise(res => { const ts = []; const f = t => { ts.push(t); if (ts.length < 40) requestAnimationFrame(f); else { const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]); d.sort((a, b) => a - b); hz = Math.round(1000 / d[d.length >> 1]); res(hz); } }; requestAnimationFrame(f); });
}

const fmt1 = x => x.toFixed(1).replace('.', ',');
const gb = b => b >= 1073741824 ? `${(b / 1073741824).toFixed(1)} GB` : `${Math.round(b / 1048576)} MB`;
const dur = s => { if (!Number.isFinite(s) || s <= 0) return null; const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`; };
let storage = null;
export async function refreshStorage() { try { storage = navigator.storage && await navigator.storage.estimate(); } catch { storage = null; } return storage; }

// All metrics: key → { label, value, sub, pct (0..1 for a bar, optional), ok, tag?, short? }
// tag / short: the label and value a cube face has room for (they fall back to label / value).
export function readAll() {
  const m = {}, b = bat.b, rate = batteryRate(), nav = navigator, c = nav.connection;
  if (b) {
    m.battery = { label: 'Pil', value: `%${Math.round(b.level * 100)}`, pct: b.level, sub: b.charging ? 'Şarj oluyor' : 'Pilden çalışıyor', ok: true };
    const tag = b.charging ? 'Şarj' : 'Tüketim';
    const t = b.charging ? dur(b.chargingTime) : dur(b.dischargingTime);
    m.rate = rate != null
      ? { label: b.charging ? 'Şarj hızı' : 'Tüketim', tag: tag + '/sa', short: `${rate > 0 ? '+' : ''}${fmt1(rate)}%`, value: `${rate > 0 ? '+' : ''}${rate.toFixed(1)} %/sa`, sub: b.charging && rate > 0 ? `Dolmasına ~${dur((1 - b.level) * 100 / rate * 3600)}` : !b.charging && rate < 0 ? `Bitmesine ~${dur(b.level * 100 / -rate * 3600)}` : 'ölçülen', ok: true }
      : { label: b.charging ? 'Şarj hızı' : 'Tüketim', tag, short: t ? null : '…', value: t || 'ölçülüyor…', sub: t ? (b.charging ? 'dolmasına (tarayıcı)' : 'bitmesine (tarayıcı)') : 'pil %1–2 değişince hesaplanır', ok: true };
  } else {
    m.battery = { label: 'Pil', value: '—', sub: 'Bu tarayıcı pil bilgisini vermiyor', ok: false };
    m.rate = { label: 'Şarj hızı', tag: 'Şarj', value: '—', sub: 'Pil bilgisi yok', ok: false };
  }
  const load = cpuLoad();
  // not the system's CPU: how much slower than its best this page's own timer runs (an estimate, marked with ~)
  m.cpu = { label: 'İşlemci yükü (tahmini)', tag: 'İşlemci', value: load == null ? 'ölçülüyor…' : `~%${Math.round(load * 100)}`, short: load == null ? '…' : null, pct: load ?? 0, sub: `tahmin: bu sayfanın zamanlayıcı gecikmesinden · ${nav.hardwareConcurrency || '?'} çekirdek`, ok: true };
  const mem = performance.memory;
  m.ram = { label: 'RAM', value: nav.deviceMemory ? `≈ ${nav.deviceMemory} GB` : '—', sub: nav.deviceMemory ? 'tarayıcının yuvarladığı toplam' : 'Bu tarayıcı bellek boyutunu vermiyor', ok: !!nav.deviceMemory };
  m.heap = mem ? { label: 'Uygulama belleği', tag: 'Bellek', value: gb(mem.usedJSHeapSize), pct: mem.usedJSHeapSize / mem.jsHeapSizeLimit, sub: `sınır ${gb(mem.jsHeapSizeLimit)}`, ok: true } : { label: 'Uygulama belleği', value: '—', sub: 'yalnızca Chromium tarayıcılarda', ok: false };
  m.net = c ? { label: 'Ağ', value: nav.onLine ? (c.effectiveType || 'bağlı').toUpperCase() : 'Çevrimdışı', sub: nav.onLine ? `${c.downlink != null ? `~${c.downlink} Mb/sn` : ''}${c.rtt != null ? ` · ${c.rtt} ms` : ''}${c.saveData ? ' · veri tasarrufu' : ''}` : 'bağlantı yok', ok: true }
    : { label: 'Ağ', value: nav.onLine ? 'Bağlı' : 'Çevrimdışı', sub: 'hız bilgisi yok', ok: true };
  m.storage = storage && storage.quota ? { label: 'Depolama', tag: 'Depo', value: gb(storage.usage || 0), pct: (storage.usage || 0) / storage.quota, sub: `Toolest için ayrılan ${gb(storage.quota)}`, ok: true } : { label: 'Depolama', value: '—', sub: 'bilinmiyor', ok: false };
  m.screen = { label: 'Ekran', value: `${Math.round(screen.width * devicePixelRatio)}×${Math.round(screen.height * devicePixelRatio)}`, sub: `${hz ? hz + ' Hz · ' : ''}${devicePixelRatio}x yoğunluk`, ok: true };
  const ua = nav.userAgentData;
  m.cores = { label: 'Çekirdek', value: String(nav.hardwareConcurrency || '—'), sub: ua ? `${ua.platform || ''}${ua.mobile ? ' · mobil' : ''}` : 'mantıksal işlemci', ok: !!nav.hardwareConcurrency };
  return m;
}
export const METRIC_KEYS = ['battery', 'rate', 'cpu', 'ram', 'heap', 'net', 'storage', 'screen', 'cores'];
