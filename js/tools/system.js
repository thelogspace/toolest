// 07 System — device & network diagnostics. Shows only what the browser actually exposes; never invents values.
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, fmtFixed, toast, copy, gate, requestMotion, errorText, gauge, canvasBox, list, li, measInfo } from '../ui.js';
import { motionStart } from './metric.js';
import { SITE_URL } from '../version.js';

css('system', `
.nt-main{display:flex;flex-direction:column;gap:8px;min-height:0}
.nt-g{position:relative;flex:1 1 auto;min-height:120px}.nt-g .gauge{position:absolute;inset:0;width:100%;height:100%}
.nt-ch{flex:none;height:56px;aspect-ratio:auto!important;background:none;box-shadow:none}
.nt-info{margin:0;text-align:center;color:var(--muted);font-size:14px}
.nt-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.nt-st .stat{padding:8px 10px}.nt-st .stat-l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nt-st .stat-v{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fs{position:fixed;inset:0;z-index:90;touch-action:none;user-select:none;-webkit-user-select:none}
.fs .fs-hint{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:10px 16px;border-radius:14px;background:rgba(0,0,0,.55);color:#fff;font:600 13px var(--font);backdrop-filter:blur(10px);transition:opacity .4s;pointer-events:none;text-align:center;max-width:90vw}
.fs.quiet .fs-hint{opacity:0}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:14px}.kv dt{color:var(--dim)}.kv dd{margin:0;text-align:right;font-family:var(--mono);word-break:break-all}`);

// ——— helpers ———
function fullscreen(ctx, hint, onTap) {
  const el = h('div.fs'), hn = h('div.fs-hint', hint); el.append(hn);
  let t = setTimeout(() => el.classList.add('quiet'), 2600);
  const close = () => { el.remove(); clearTimeout(t); document.exitFullscreen?.().catch(() => {}); };
  el.addEventListener('pointerup', e => { el.classList.remove('quiet'); clearTimeout(t); t = setTimeout(() => el.classList.add('quiet'), 2600); onTap && onTap(e, close); });
  ctx.listen(document, 'keydown', e => { if (e.key === 'Escape') close(); });
  document.body.append(el); document.documentElement.requestFullscreen?.().catch(() => {});
  ctx.cleanup(close); return { el, close, hint: t => { hn.textContent = t; } };
}
const SCREEN_T = [['Kırmızı', '#f00'], ['Yeşil', '#0f0'], ['Mavi', '#00f'], ['Beyaz', '#fff'], ['Siyah', '#000'], ['Gri %50', '#808080'],
      ['Gri geçiş (bantlanma)', 'linear-gradient(90deg,#000,#fff)'], ['Renk geçişi', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'], ['Koyu tonlar (siyah ayrıntısı)', 'linear-gradient(90deg,#000 0 10%,#030303 0 20%,#060606 0 30%,#090909 0 40%,#0c0c0c 0 50%,#0f0f0f 0 60%,#121212 0 70%,#151515 0 80%,#181818 0 90%,#1b1b1b 0)'],
      ['Açık tonlar', 'linear-gradient(90deg,#fff 0 10%,#fcfcfc 0 20%,#f9f9f9 0 30%,#f6f6f6 0 40%,#f3f3f3 0 50%,#f0f0f0 0 60%,#ededed 0 70%,#eaeaea 0 80%,#e7e7e7 0 90%,#e4e4e4 0)'],
      ['Gama (uzaktan bak)', 'repeating-linear-gradient(0deg,#000 0 1px,#fff 1px 2px)'], ['Netlik ızgarası', 'repeating-linear-gradient(90deg,#fff 0 1px,#000 1px 2px)']];
// Every colour and tone pattern full screen, one tap each; done() once the last one is passed (not when left early).
export function runScreenTests(ctx, done) {
  let i = 0;
  const f = fullscreen(ctx, '', (e, close) => { i++; if (i >= SCREEN_T.length) { close(); done && done(); return; } show(); ctx.fb.tick(); });
  const show = () => { f.el.style.background = SCREEN_T[i][1]; f.hint(`${i + 1}/${SCREEN_T.length} · ${SCREEN_T[i][0]} — dokun: sonraki · Esc/geri: çık`); };
  show();
}
const kv = pairs => h('dl.kv', pairs.flatMap(([k, v]) => [h('dt', k), h('dd', v ?? '—')]));
const bytes = n => !Number.isFinite(n) ? '—' : n < 1024 ? `${n} B` : n < 1048576 ? `${fmt(n / 1024, 1)} KB` : n < 1073741824 ? `${fmt(n / 1048576, 1)} MB` : `${fmt(n / 1073741824, 2)} GB`;
async function timed(url, opt = {}) { const t0 = performance.now(); const r = await fetch(url, { cache: 'no-store', ...opt }); if (opt.mode !== 'no-cors') await r.arrayBuffer(); return { ms: performance.now() - t0, r }; }
// Toolest's own server: a 1-byte file for latency, 4 MB of random bytes for speed. Always the site, never the app's
// own files: inside the store app those are on the phone, and timing them would measure the phone, not the network.
const OWN = { ping: SITE_URL + 'net/ping.txt', blob: SITE_URL + 'net/blob.bin' };
// RFC 3492 punycode decoding, for showing international domain names as people write them
function punyDecode(input) {
  const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700; let n = 128, i = 0, bias = 72; const out = [];
  let b = input.lastIndexOf('-'); if (b < 0) b = 0; for (let j = 0; j < b; j++) out.push(input.charCodeAt(j));
  const digit = c => c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base;
  const adapt = (delta, num, first) => { let k = 0; delta = first ? Math.floor(delta / damp) : delta >> 1; delta += Math.floor(delta / num); for (; delta > ((base - tMin) * tMax) >> 1; k += base) delta = Math.floor(delta / (base - tMin)); return Math.floor(k + (base - tMin + 1) * delta / (delta + skew)); };
  for (let idx = b > 0 ? b + 1 : 0; idx < input.length;) {
    const oldi = i; for (let w = 1, k = base; ; k += base) { if (idx >= input.length) throw new Error('bad'); const d = digit(input.charCodeAt(idx++)); if (d >= base) throw new Error('bad'); i += d * w; const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias; if (d < t) break; w *= base - t; }
    bias = adapt(i - oldi, out.length + 1, oldi === 0); n += Math.floor(i / (out.length + 1)); i %= out.length + 1; out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export default {
  '07.04': { mount(ctx) { // Ağ merkezi: connection type, latency and its stability, download speed on one screen. Only Toolest's own server is contacted.
    ctx.fit = true;
    const S = ctx.store, c = navigator.connection;
    const g = gauge({ min: 0, max: 500, unit: 'Mbps', ticks: 5, format: v => fmt(v, 1) });
    const s = { on: stat('Bağlantı'), ty: stat('Tür'), lat: stat('Gecikme'), jit: stat('Dalgalanma'), loss: stat('Kayıp'), dl: stat('İndirme Mbps') };
    const ch = canvasBox(ctx, .25); ch.wrap.classList.add('nt-ch');
    const last = S.get('last', null);
    const info = h('p.nt-info', last ? `Son test ${new Date(last.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}: ${fmt(last.dl, 1)} Mbps, ${fmt(last.lat, 0)} ms` : 'Test, Toolest’in kendi sunucusuyla gecikmeyi ve indirme hızını ölçer.');
    let running = false, watching = false, abort = null, data = [], lost = 0, sent = 0, max = 500;
    const TYPES = { wifi: 'Wi-Fi', cellular: 'Hücresel', ethernet: 'Kablolu', none: 'Yok', bluetooth: 'Bluetooth' };
    const up = () => { s.on.set(navigator.onLine ? 'Çevrimiçi' : 'Çevrimdışı'); s.ty.set(c ? [c.type ? TYPES[c.type] || c.type : null, c.effectiveType ? c.effectiveType.toUpperCase() : null].filter(Boolean).join(' · ') || '—' : '—'); };
    up(); ctx.listen(window, 'online', up); ctx.listen(window, 'offline', up); if (c) ctx.listen(c, 'change', up);
    const mi = measInfo(ctx, { src: 'Toolest’in kendi sunucusuna HTTPS istekleri (başka hiçbir yere bağlanılmaz)', unit: 'Gecikme ms, indirme Mbps (megabit/saniye)', short: 'HTTPS ölçümü · ms, Mbps · ±%10',
      sensor: c ? 'Ağ bilgisi (Network Information API) var: bağlantı türü tarayıcıdan' : 'Bağlantı türünü bu tarayıcı bildirmiyor; ölçüm yine çalışır',
      cal: 'Gerekmez. İlk istek bağlantıyı kurduğu için sayılmaz; gecikme 15 ölçümün ortancasıdır.',
      acc: 'Gecikme ≈ ±5 ms (cihazın saati ve sunucu yükü); indirme ≈ ±%10, en çok 8 sn ya da 36 MB. Sonuç sunucuya olan yolu ölçer, internetin tamamını değil.' });
    if (last) mi.stamp(last.t);
    if (last) { s.lat.set(`${fmt(last.lat, 0)} ms`); s.jit.set(`${fmt(last.jit, 1)} ms`); s.loss.set(`%${fmt(last.loss, 0)}`); s.dl.set(fmt(last.dl, 1)); }
    const scale = v => { const m = v < 50 ? 100 : v < 200 ? 500 : 1000; g.el.querySelectorAll('.g-num').forEach((t, i, a) => { t.textContent = fmt(m * i / (a.length - 1), 0); }); return m; };
    const showV = v => { if (v > max * .95 || (max > 100 && v < max * .15)) max = scale(v); g.set(v / max * 500); g.el.querySelector('.g-val').textContent = fmt(v, 1); };
    // the latency bars: green under 60 ms, amber under 150, red above; the evenness of the bars is the stability
    const draw = () => {
      const G = ch.g, W = ch.w, H = ch.h; if (!W || !H) return; G.clearRect(0, 0, W, H);
      const D = data.slice(-40), bw = W / 40; G.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--fill2').trim() || 'rgba(127,127,127,.15)';
      for (let i = 0; i < 40; i++) { G.beginPath(); G.roundRect(i * bw + 1, H - 3, bw - 2, 3, 1.5); G.fill(); }
      if (!D.length) return; const M = Math.max(50, ...D) * 1.15;
      D.forEach((v, i) => { const hh = Math.max(3, v / M * H); G.fillStyle = v < 60 ? '#22c55e' : v < 150 ? '#f59e0b' : '#ef4444'; G.beginPath(); G.roundRect(i * bw + 1, H - hh, bw - 2, hh, 2); G.fill(); });
    };
    ch.onResize = draw;
    const jitter = () => data.length > 1 ? data.reduce((a, x, i, A) => i ? a + Math.abs(x - A[i - 1]) : a, 0) / (data.length - 1) : 0;
    const pstats = () => { if (data.length) { s.lat.set(`${fmt(median(data), 0)} ms`); s.jit.set(data.length > 1 ? `${fmt(jitter(), 1)} ms` : '—'); } s.loss.set(sent ? `%${fmt(lost / sent * 100, 0)}` : '—'); draw(); };
    async function ping1(sig) {
      sent++;
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 3000), stopIt = () => ctl.abort(); sig?.addEventListener('abort', stopIt);
      try { const { ms } = await timed(`${OWN.ping}?r=${Math.random()}`, { signal: ctl.signal }); data.push(ms); if (data.length > 200) data.shift(); ctx.fb.tick(); mi.stamp(); }
      catch (e) { if (sig?.aborted) throw e; lost++; }
      finally { clearTimeout(to); sig?.removeEventListener('abort', stopIt); }
      pstats();
    }
    // four parallel streams of a 4 MB incompressible file, for at most 8 s or 36 MB; the first second (TCP ramp-up) is not counted
    async function down(sig) {
      const LIMIT = 36 * 1048576, T = 8000, t0 = performance.now(); let total = 0, base = null; const marks = [];
      const stream = async () => {
        while (!sig.aborted && performance.now() - t0 < T && total < LIMIT) {
          const r = await fetch(`${OWN.blob}?r=${Math.random()}`, { cache: 'no-store', signal: sig }); if (!r.ok) throw new Error('HTTP ' + r.status);
          const rd = r.body.getReader();
          for (;;) {
            const { done, value } = await rd.read(); if (done) break; total += value.length; const now = performance.now();
            if (!base && now - t0 > 1000) base = { t: now, b: total };
            marks.push([now, total]); while (marks.length && now - marks[0][0] > 700) marks.shift();
            if (marks.length > 1) { const [a, b] = [marks[0], marks[marks.length - 1]]; if (b[0] - a[0] > 150) showV((b[1] - a[1]) * 8 / ((b[0] - a[0]) / 1000) / 1e6); }
            if (performance.now() - t0 > T + 1500 || total >= LIMIT) { rd.cancel().catch(() => {}); break; }
          }
        }
      };
      await Promise.all([stream(), stream(), stream(), stream()]);
      const end = performance.now(), from = base || { t: t0, b: 0 };
      return { mbps: (total - from.b) * 8 / ((end - from.t) / 1000) / 1e6, total };
    }
    async function test() {
      if (running) { abort?.abort(); return; }
      if (watching) watch();
      running = true; abort = new AbortController(); goB.textContent = 'Durdur'; data = []; lost = 0; sent = 0; s.dl.set('…'); pstats();
      try {
        info.textContent = 'Gecikme ölçülüyor…';
        await timed(`${OWN.ping}?r=${Math.random()}`, { signal: abort.signal }).catch(e => { if (abort.signal.aborted) throw e; });   // opens the connection: not counted
        for (let i = 0; i < 15; i++) await ping1(abort.signal);
        if (!data.length) throw new Error('unreachable');
        info.textContent = 'İndirme ölçülüyor…'; ctx.fb.tick(true);
        const r = await down(abort.signal); s.dl.set(fmt(r.mbps, 1)); showV(r.mbps);
        S.set('last', { t: Date.now(), dl: r.mbps, lat: median(data), jit: jitter(), loss: lost / sent * 100 });
        info.textContent = `Tamamlandı · ${bytes(r.total)} indirildi`; ctx.fb.success(); mi.stamp();
      } catch (e) { info.textContent = e.name === 'AbortError' ? 'Durduruldu.' : 'Test başarısız: ' + (navigator.onLine ? 'sunucuya ulaşılamadı.' : 'çevrimdışısın.'); if (e.name !== 'AbortError') ctx.fb.error(); }
      running = false; goB.textContent = 'Testi başlat';
    }
    async function watch() {
      if (running) return;
      watching = !watching; watchB.textContent = watching ? 'İzlemeyi durdur' : 'Gecikmeyi izle';
      if (!watching) { info.textContent = sent ? `${sent} ölçüm: ortanca ${s.lat.el.querySelector('.stat-v').textContent}, kayıp ${s.loss.el.querySelector('.stat-v').textContent}` : ''; return; }
      data = []; lost = 0; sent = 0; pstats(); info.textContent = 'Saniyede bir ölçülüyor. Eşit, yeşil çubuklar kararlı bir bağlantıdır.';
      while (watching && ch.wrap.isConnected) { await ping1(); await new Promise(r => setTimeout(r, 1000)); }
    }
    const goB = btn('Testi başlat', test, 'primary big'), watchB = btn('Gecikmeyi izle', watch, 'ghost');
    ctx.cleanup(() => { watching = false; abort?.abort(); });
    ctx.el.append(h('section.card.grow.nt-main', h('div.nt-g', g.el), ch.wrap, info), card(h('div.nt-st', ...Object.values(s).map(x => x.el)), mi.el), row(watchB, goB),
      card(note('Gecikme, Toolest’in kendi sunucusuna yapılan HTTPS isteklerinin süresidir (ICMP ping değil); ilk istek bağlantıyı kurduğu için sayılmaz. Dalgalanma ardışık ölçümler arasındaki ortalama farktır, kayıp 3 saniyede yanıt gelmeyen isteklerin oranıdır. İndirme testi sıkıştırılamayan bir dosyayı dört paralel akışla en çok 8 saniye ya da 36 MB indirir. Üçüncü taraf bir servise bağlanılmaz, genel IP adresin gösterilmez. Bağlantı türünü her cihaz bildirmez.')));
  } },

  '07.07': { mount(ctx) { // URL çözümleyici — everything runs on the device (WHATWG URL parser)
    const S = ctx.store, ta = h('textarea.input', { rows: 3, spellcheck: false, autocapitalize: 'off', placeholder: 'https://örnek.com/yol?utm_source=x&id=7#bölüm' });
    ta.value = S.get('u', '');
    const parts = h('div'), params = h('div'), clean = h('div'), warn = h('div');
    const clearUrl = btn('Temizle', () => { ta.value = ''; run(); ta.focus(); }, 'ghost');
    const TRACK = /^(utm_[a-z_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|yclid|_hsenc|_hsmi|mkt_tok|si|ref_src|spm|scid|twclid|ttclid|li_fat_id)$/i;
    const dec = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
    function run() {
      const raw = ta.value.trim(); clearUrl.hidden = !raw; S.set('u', raw); warn.replaceChildren(); parts.replaceChildren(); params.replaceChildren(); clean.replaceChildren();
      if (!raw) { parts.append(h('p.note.keep', 'Alan adını ve izleme parametrelerini görmek için bağlantıyı yapıştırın. Bağlantı açılmaz.')); return; }
      let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw); } catch { parts.append(note('Geçerli bir URL değil.')); return; }
      // Chrome's parser percent-encodes spaces in a host instead of refusing it; a real host never has them
      if (/[%\s]/.test(u.hostname) || (u.protocol === 'https:' || u.protocol === 'http:') && !u.hostname) { parts.append(note('Geçerli bir URL değil: alan adında boşluk ya da geçersiz karakter var.')); return; }
      const uni = (() => { try { return u.hostname.split('.').map(l => l.startsWith('xn--') ? punyDecode(l.slice(4)) : l).join('.'); } catch { return u.hostname; } })();
      parts.append(kv([['Protokol', u.protocol.replace(':', '')], ['Alan adı', uni], ...(uni !== u.hostname ? [['Punycode', u.hostname]] : []), ['Port', u.port || '(varsayılan)'], ['Yol', dec(u.pathname)], ['Parça (#)', u.hash ? dec(u.hash.slice(1)) : '—'], ...(u.username ? [['Kullanıcı', u.username]] : [])]));
      if (u.username || u.password) warn.append(note('Bu bağlantı kullanıcı adı/parola içeriyor; paylaşmadan önce dikkat et.'));
      if (u.protocol === 'http:') warn.append(note('Şifrelenmemiş bağlantı (http).'));
      if (uni !== u.hostname && /[^\x00-\x7f]/.test(uni)) warn.append(note('Alan adı ASCII dışı karakter içeriyor; görünüşü benzeyen sahte adreslere karşı punycode biçimini kontrol et.'));
      const ps = [...u.searchParams];
      if (ps.length) params.append(label(`SORGU PARAMETRELERİ (${ps.length})`), list(ps.map(([k, v]) => li(h('span.mono', k), v || '(boş)', TRACK.test(k) ? h('small', 'izleme') : null))));
      const c = new URL(u.href); let removed = 0; for (const k of [...c.searchParams.keys()]) if (TRACK.test(k)) { c.searchParams.delete(k); removed++; }
      const cs = c.href.replace(/\?$/, '');
      clean.append(label(removed ? `TEMİZ BAĞLANTI · ${removed} izleme parametresi çıkarıldı` : 'BAĞLANTI'), h('div.mono', { style: { wordBreak: 'break-all', fontSize: '14px', margin: '6px 0 10px' } }, cs),
        row(btn('Kopyala', () => copy(cs), 'primary'), btn('Kodu çöz', () => copy(dec(cs))), btn('Kodla', () => copy(encodeURI(dec(cs))))));
    }
    ta.addEventListener('input', run);
    ctx.el.append(card(h('label.field', h('span.field-l', 'Bağlantı'), ta), row(btn('Yapıştır', async () => { try { ta.value = await navigator.clipboard.readText(); run(); } catch { toast('Pano okunamadı'); ta.focus(); } }, 'primary'), clearUrl)), card(warn, parts), card(params), card(clean),
      card(note('Bağlantı cihazında, tarayıcının kendi URL ayrıştırıcısıyla parçalarına ayrılır; hiçbir yere gönderilmez ve açılmaz. utm_*, fbclid, gclid gibi bilinen izleme parametreleri temiz bağlantıdan çıkarılır. Uluslararası alan adları punycode biçimiyle birlikte gösterilir.')));
    params.parentElement.classList.add('url-results');
    clean.parentElement.classList.add('url-results');
    run();
  } },

  '07.08': { mount(ctx) { // BLE
    if (!navigator.bluetooth) { ctx.el.append(card(h('h3', 'Desteklenmiyor'), note('Bu cihazda Bluetooth taraması kullanılamıyor.'))); return; }
    const out = h('div.list'), info = note('');
    const pick = async () => {
      try { const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['battery_service', 'device_information'] });
        const row_ = li(dev.name || '(isimsiz cihaz)', `Kimlik: ${dev.id.slice(0, 12)}… · bağlanıyor…`); out.prepend(row_); ctx.fb.success();
        try { const srv = await dev.gatt.connect(); ctx.cleanup(() => { try { srv.disconnect(); } catch {} }); let extra = 'bağlandı';
          try { const b = await (await (await srv.getPrimaryService('battery_service')).getCharacteristic('battery_level')).readValue(); extra += ` · pil %${b.getUint8(0)}`; } catch {}
          row_.querySelector('small').textContent = `Kimlik: ${dev.id.slice(0, 12)}… · ${extra}`;
        } catch (e) { row_.querySelector('small').textContent = `Kimlik: ${dev.id.slice(0, 12)}… · GATT bağlantısı kurulamadı`; }
      } catch (e) { if (e.name !== 'NotFoundError') info.textContent = errorText(e); }
    };
    ctx.el.append(card(h('p', 'Yakındaki Bluetooth Low Energy cihazlarını tarayıcının güvenli cihaz seçicisiyle bul. Seçtiğin cihaza bağlanıp pil düzeyi gibi standart bilgileri okumaya çalışır.'), row(btn('Cihaz ara', pick, 'primary big')), info), card(label('SEÇİLEN CİHAZLAR'), out), card(note('Tarayıcılar gizlilik nedeniyle arka planda sessiz tarama yapılmasına ve sinyal gücü listesine izin vermez; liste tarayıcının kendi penceresinde gösterilir. Klasik Bluetooth (kulaklık vb.) bu yöntemle görünmeyebilir.')));
  } },

  '07.09': { mount(ctx) { // Dokunmatik test
    const cv = canvasBox(ctx, 1.15), cnt = stat('Anlık dokunma'), mx = stat('En fazla eşzamanlı'), hz = stat('Olay hızı'), pts = new Map(), trails = []; let maxN = 0, evs = 0;
    cv.c.style.touchAction = 'none';
    const pos = e => { const r = cv.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    ctx.listen(cv.c, 'pointerdown', e => { cv.c.setPointerCapture(e.pointerId); const [x, y] = pos(e); pts.set(e.pointerId, { x, y, hue: (e.pointerId * 67) % 360, p: e.pressure }); trails.push({ id: e.pointerId, hue: (e.pointerId * 67) % 360, pts: [[x, y]] }); maxN = Math.max(maxN, pts.size); ctx.fb.tick(); });
    ctx.listen(cv.c, 'pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; evs++; const list_ = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ce of list_) { const [x, y] = pos(ce); p.x = x; p.y = y; p.p = ce.pressure; const t = trails.findLast(t => t.id === e.pointerId); t && t.pts.push([x, y]); } });
    const up = e => { pts.delete(e.pointerId); }; ctx.listen(cv.c, 'pointerup', up); ctx.listen(cv.c, 'pointercancel', up);
    ctx.every(() => { hz.set(`${evs} /sn`); evs = 0; }, 1000);
    ctx.loop(() => {
      const g = cv.g, W = cv.w, H = cv.h; g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.lineCap = 'round'; g.lineJoin = 'round'; for (const t of trails.slice(-40)) { g.strokeStyle = `hsla(${t.hue} 90% 65% / .7)`; g.lineWidth = 3; g.beginPath(); t.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      let i = 0; for (const p of pts.values()) { i++; g.fillStyle = `hsla(${p.hue} 90% 60% / .25)`; g.beginPath(); g.arc(p.x, p.y, 44, 0, 7); g.fill(); g.strokeStyle = `hsl(${p.hue} 90% 65%)`; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '700 14px system-ui'; g.textAlign = 'center'; g.fillText(i, p.x, p.y - 52);
        g.strokeStyle = `hsla(${p.hue} 90% 65% / .3)`; g.beginPath(); g.moveTo(p.x, 0); g.lineTo(p.x, H); g.moveTo(0, p.y); g.lineTo(W, p.y); g.stroke(); }
      cnt.set(String(pts.size)); mx.set(String(maxN));
    });
    ctx.el.append(card(cv.wrap, grid(3, cnt.el, mx.el, hz.el), row(btn('Temizle', () => { trails.length = 0; maxN = 0; }))), card(note(`Ekranın her yerine parmaklarınla çiz; kopukluk olan çizgiler ölü bölgeleri gösterir. Cihazın bildirdiği en fazla dokunma noktası: ${navigator.maxTouchPoints || 'bilinmiyor'}.`)));
  } },

  'x07.10': { mount(ctx) { // Ekran renk testi (a tab of 07.10 Ekran test merkezi)
    const T = SCREEN_T;
    const start = (i0 = 0) => { let i = i0; const f = fullscreen(ctx, '', (e, close) => { if (e.clientY < 80 && e.clientX > innerWidth - 100) return close(); i++; if (i >= T.length) return close(); show(); ctx.fb.tick(); });
      const show = () => { f.el.style.background = T[i][1]; f.hint(`${i + 1}/${T.length} · ${T[i][0]} — dokun: sonraki · Esc/geri: çık`); }; show(); };
    ctx.el.append(card(h('p', 'Ekranı tam ekran renk ve ton desenleriyle sınar: renk doğruluğu, bantlanma, siyah/beyaz ayrıntısı ve tek renk tekdüzeliği (gölgelenme, ekran yanığı).'), row(btn('Renk ve tonu test et', () => start(), 'primary big'))),
      ctx.extra('Tek bir test seç', list(T.map(([n], i) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => start(i) }, h('span.swatch', { style: { width: '28px', height: '28px', background: T[i][1], borderRadius: '8px', flex: 'none' } }), h('div.grow', n))))),
      card(note('Koyu tonlar testinde 10 şeridin tamamı ayırt edilebiliyorsa ekranın siyah ayrıntısı iyidir. OLED ekranlarda gri test ekran yanığını gösterir.')));
  } },

  '07.11': { mount(ctx) { // Ölü piksel
    const C = ['#000', '#fff', '#f00', '#0f0', '#00f'];
    const start = () => { let i = 0; const f = fullscreen(ctx, '', (e, close) => { i++; if (i >= C.length) return close(); f.el.style.background = C[i]; ctx.fb.tick(); f.hint(`${i + 1}/${C.length} — dokun: sonraki`); }); f.el.style.background = C[0]; f.hint(`1/${C.length} — her renkte farklı renkli nokta ara. Dokun: sonraki`); };
    let ok = false; const warnT = h('label.switch', h('input', { type: 'checkbox', onchange: e => { ok = e.target.checked; fl.disabled = !ok; } }), h('span.switch-track', h('span.switch-knob')), h('span', 'Hızlı yanıp sönen ışıklara duyarlı değilim'));
    const fl = btn('Takılı piksel onarıcı', () => {
      const f = fullscreen(ctx, 'Takılı pikselin üzerine bu alanı getir. Dokun: çık', (e, close) => close()); const box = h('div', { style: { position: 'absolute', left: '50%', top: '40%', width: '140px', height: '140px', margin: '-70px', borderRadius: '12px', touchAction: 'none', cursor: 'grab' } }); f.el.style.background = '#000'; f.el.append(box);
      let dx = 0, dy = 0; box.addEventListener('pointerdown', e => { e.stopPropagation(); box.setPointerCapture(e.pointerId); dx = e.clientX - box.offsetLeft; dy = e.clientY - box.offsetTop; box.onpointermove = m => { box.style.left = (m.clientX - dx + 70) + 'px'; box.style.top = (m.clientY - dy + 70) + 'px'; }; });
      box.addEventListener('pointerup', e => { e.stopPropagation(); box.onpointermove = null; });
      let k = 0; const id = setInterval(() => { box.style.background = ['#f00', '#0f0', '#00f', '#fff', '#000'][k++ % 5]; }, 33); ctx.cleanup(() => clearInterval(id)); setTimeout(() => clearInterval(id), 10 * 60 * 1000);
    }); fl.disabled = true;
    ctx.el.append(card(h('p', 'Ekranı düz renklerle doldurur. Ölü piksel her renkte siyah, takılı piksel ise hep aynı renkte kalan noktadır.'), row(btn('Pikselleri test et', start, 'primary big'))),
      card(label('TAKILI PİKSEL ONARICI'), h('p.note.warn', 'Uyarı: Saniyede 30 kez renk değiştiren bir alan gösterir. Işığa duyarlı epilepsisi olanlar kullanmamalıdır.'), warnT, h('div.spacer'), row(fl), note('Bazı takılı pikseller 10–20 dakikalık hızlı renk döngüsüyle düzelebilir; ölü pikseller düzelmez. Sonuç garanti değildir.')));
  } },

  '07.12': { mount(ctx) { // Sensör paneli
    const n = navigator, avail = [
      ['Yönelim (jiroskop+pusula)', 'DeviceOrientationEvent' in window], ['Hareket (ivmeölçer)', 'DeviceMotionEvent' in window], ['Konum (GPS)', 'geolocation' in n], ['Titreşim', 'vibrate' in n],
      ['Pil', 'getBattery' in n], ['Bluetooth', 'bluetooth' in n], ['NFC', 'NDEFReader' in window], ['Ortam ışığı', 'AmbientLightSensor' in window], ['Manyetometre', 'Magnetometer' in window],
      ['Ekranı açık tut', 'wakeLock' in n], ['Barkod algılama', 'BarcodeDetector' in window], ['Konuşma sentezi', 'speechSynthesis' in window], ['Bildirimler', 'Notification' in window], ['Paylaşım', 'share' in n],
    ];
    const devs = h('div'); n.mediaDevices?.enumerateDevices?.().then(ds => { const c = k => ds.filter(d => d.kind === k).length; devs.replaceChildren(kv([['Kamera', c('videoinput') || 'yok/gizli'], ['Mikrofon', c('audioinput') || 'yok/gizli'], ['Ses çıkışı', c('audiooutput') || 'gizli']])); }).catch(() => {});
    const A = { a: stat('Alfa (yön)'), b: stat('Beta (ön-arka)'), g: stat('Gama (sağ-sol)'), x: stat('İvme X'), y: stat('İvme Y'), z: stat('İvme Z'), r: stat('Dönüş hızı'), i: stat('Olay aralığı') };
    const mi = measInfo(ctx,{src:'Tarayıcının hareket ve yönelim olayları', short:'Hareket · ° ve m/s²', unit:'Derece, m/s², °/s ve ms', sensor:'Yönelim ve hareket desteği tek başına veri geldiği anlamına gelmez.', cal:'Telefonu sabit bir yüzeyde kontrol et. İvme yerçekimini içerir.', acc:'Örnekleme aralığı ve duyarlılık cihaza göre değişir.'});
    const waiting = h('p.note.keep', {role:'status'}, 'Yön ve hareket verileri bekleniyor…');
    const sensors = grid(3, ...Object.values(A).map(s => s.el));
    sensors.hidden = true;
    const live = card(label('CANLI DEĞERLER'), mi.el, waiting, sensors);
    function reading(key, value, unit, precision) {
      const item = A[key], valid = Number.isFinite(value);
      if (item.el.hidden === valid) item.el.hidden = !valid;
      if (valid) {
        item.set(fmt(value, precision) + unit);
        if (sensors.hidden) { sensors.hidden = false; waiting.hidden = true; }
      }
    }
    for (const item of Object.values(A)) item.el.hidden = true;
    const timeout = setTimeout(() => {
      if (sensors.hidden) waiting.textContent = 'Sensör verisi alınamadı. Hareket iznini ve cihaz desteğini kontrol edin.';
    },4000);
    ctx.cleanup(()=>clearTimeout(timeout));
    const start = async () => {
      await requestMotion(); let last = 0;
      ctx.listen(window, 'deviceorientation', e => {
        if ([e.alpha,e.beta,e.gamma].some(Number.isFinite)) mi.stamp();
        reading('a',e.alpha,'°',1); reading('b',e.beta,'°',1); reading('g',e.gamma,'°',1);
      });
      ctx.listen(window, 'devicemotion', e => {
        const a = e.accelerationIncludingGravity || {}, r = e.rotationRate;
        const rot = r ? [r.alpha,r.beta,r.gamma].filter(Number.isFinite) : [];
        if (!rot.length && ![a.x,a.y,a.z].some(Number.isFinite)) return;
        mi.stamp();
        for (const k of ['x','y','z']) reading(k,a[k],'',2);
        reading('r',rot.length ? Math.hypot(...rot) : null,'°/s',0);
        const now = performance.now();
        if (last) reading('i',e.interval || now-last,' ms',0);
        last = now;
      });
    };
    const liveMsg = note(''); live.append(liveMsg); motionStart(ctx, start, liveMsg);
    ctx.el.append(live, card(label('MEDYA'), devs), ctx.extra('Desteklenen özellikler', kv(avail.map(([k, v]) => [k, v ? '✓ var' : '✕ yok']))),
      card(note('“Var” tarayıcının API’yi sunduğunu gösterir; donanımın mevcut olduğu ancak izin verilince kesinleşir. İvme değerleri m/s² cinsindendir ve yerçekimini içerir.')));
  } },
};
void readout; void fmtFixed; void toast;
