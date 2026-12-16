// 07 System — device & network diagnostics. Shows only what the browser actually exposes; never invents values.
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, fmtFixed, toast, copy, gate, requestMotion, errorText, gauge, canvasBox, list, li } from '../ui.js';

css('system', `
.fs{position:fixed;inset:0;z-index:90;touch-action:none;user-select:none;-webkit-user-select:none}
.fs .fs-hint{position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:10px 16px;border-radius:14px;background:rgba(0,0,0,.55);color:#fff;font:600 13px var(--font);backdrop-filter:blur(10px);transition:opacity .4s;pointer-events:none;text-align:center;max-width:90vw}
.fs.quiet .fs-hint{opacity:0}
.batt{position:relative;width:min(70vw,260px);height:120px;margin:16px auto;border:4px solid rgba(255,255,255,.75);border-radius:22px;padding:8px}
.batt::after{content:'';position:absolute;right:-16px;top:38px;width:10px;height:36px;border-radius:0 6px 6px 0;background:rgba(255,255,255,.75)}
.batt i{display:block;height:100%;border-radius:12px;transition:width .8s var(--ease),background .8s}
.batt.charging i{background-image:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.45) 50%,transparent 70%)!important;background-size:200% 100%;animation:battFlow 1.6s linear infinite}
@keyframes battFlow{to{background-position:-200% 0}}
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
const kv = pairs => h('dl.kv', pairs.flatMap(([k, v]) => [h('dt', k), h('dd', v ?? '—')]));
const bytes = n => !Number.isFinite(n) ? '—' : n < 1024 ? `${n} B` : n < 1048576 ? `${fmt(n / 1024, 1)} KB` : n < 1073741824 ? `${fmt(n / 1048576, 1)} MB` : `${fmt(n / 1073741824, 2)} GB`;
const mq = q => matchMedia(q).matches;
async function timed(url, opt = {}) { const t0 = performance.now(); const r = await fetch(url, { cache: 'no-store', ...opt }); if (opt.mode !== 'no-cors') await r.arrayBuffer(); return { ms: performance.now() - t0, r }; }
// Toolest's own server (wherever the app is served from): a 1-byte file for latency, 4 MB of random bytes for speed
const OWN = { ping: new URL('../../net/ping.txt', import.meta.url).href, blob: new URL('../../net/blob.bin', import.meta.url).href };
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
  '07.01': { mount(ctx) { // Batarya
    if (!navigator.getBattery) { ctx.el.append(card(h('h3', 'Desteklenmiyor'), note('Bu tarayıcı pil bilgisini web uygulamalarına açmıyor (Safari/iOS ve Firefox bu API’yi gizlilik nedeniyle kaldırdı). Android’de Chrome veya Edge ile çalışır.'))); return; }
    const fill = h('i'), b = h('div.batt', fill), pct = readout('—', '%', 'big'), st = stat('Durum'), t1 = stat('Dolmasına'), t2 = stat('Bitmesine');
    navigator.getBattery().then(bt => {
      const up = () => { const p = bt.level * 100; pct.set(fmt(p, 0)); fill.style.width = p + '%'; fill.style.background = p < 20 ? '#f87171' : p < 50 ? '#fbbf24' : '#4ade80'; b.classList.toggle('charging', bt.charging);
        st.set(bt.charging ? 'Şarjda' : 'Pilde'); const f = s => Number.isFinite(s) && s > 0 ? `${Math.floor(s / 3600)} sa ${Math.round(s / 60) % 60} dk` : '?';
        t1.set(bt.charging ? f(bt.chargingTime) : '—'); t2.set(!bt.charging ? f(bt.dischargingTime) : '—'); };
      ['levelchange', 'chargingchange', 'chargingtimechange', 'dischargingtimechange'].forEach(e => ctx.listen(bt, e, () => { up(); ctx.fb.tick(); })); up();
    }).catch(e => ctx.el.append(card(note(errorText(e)))));
    ctx.el.append(card(b, pct.el, grid(3, st.el, t1.el, t2.el)), card(note('Süre tahminlerini işletim sistemi sağlar; tarayıcı bunları gizlilik için yuvarlayabilir veya hiç vermeyebilir (“?”). Pil sağlığı ve sıcaklığı web’e açık değildir.')));
  } },

  '07.02': { mount(ctx) { // Depolama
    const used = stat('Bu uygulamanın kullandığı'), quota = stat('Tarayıcının ayırdığı kota'), pers = stat('Kalıcı depolama'), ls = stat('Ayarlar ve notlar'), g = gauge({ min: 0, max: 100, label: 'KOTA KULLANIMI', unit: '%', format: v => fmt(v, 2) });
    const refresh = async () => {
      let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } ls.set(bytes(n));
      if (navigator.storage?.estimate) { const e = await navigator.storage.estimate(); used.set(bytes(e.usage)); quota.set(bytes(e.quota)); g.set(e.quota ? e.usage / e.quota * 100 : 0); } else { used.set('desteklenmiyor'); quota.set('desteklenmiyor'); }
      pers.set(navigator.storage?.persisted ? (await navigator.storage.persisted() ? 'Evet' : 'Hayır') : '—');
    };
    refresh();
    const ask = btn('Kalıcı depolama iste', async () => { if (!navigator.storage?.persist) return toast('Desteklenmiyor'); const ok = await navigator.storage.persist(); toast(ok ? 'Veriler kalıcı olarak işaretlendi' : 'Tarayıcı reddetti'); refresh(); });
    ctx.el.append(card(g.el, grid(2, used.el, quota.el, ls.el, pers.el), row(btn('Yenile', refresh), ask)), card(note('Web uygulamaları cihazın toplam disk alanını göremez; burada gösterilen kota, tarayıcının bu siteye ayırdığı üst sınırdır ve genelde boş alanın bir kısmından hesaplanır. Kalıcı depolama, tarayıcının yer açmak için verileri silmesini engeller.')));
  } },

  '07.03': { mount(ctx) { // Cihaz bilgileri
    const n = navigator, s = screen, ua = n.userAgentData;
    const base = [
      ['Platform', ua?.platform || n.platform], ['Mobil', ua ? (ua.mobile ? 'Evet' : 'Hayır') : (/Mobi|Android|iPhone/.test(n.userAgent) ? 'Evet' : 'Hayır')],
      ['Tarayıcı', ua?.brands?.filter(b => !/Not.?A.?Brand/i.test(b.brand)).map(b => `${b.brand} ${b.version}`).join(', ') || n.userAgent.match(/(Firefox|Edg|Chrome|Version)\/[\d.]+/)?.[0]],
      ['İşlemci çekirdeği', n.hardwareConcurrency], ['Bellek (yaklaşık)', n.deviceMemory ? `≥ ${n.deviceMemory} GB` : 'gizli'], ['Dokunma noktası', n.maxTouchPoints],
      ['Dil', n.language], ['Saat dilimi', Intl.DateTimeFormat().resolvedOptions().timeZone], ['Çevrimiçi', n.onLine ? 'Evet' : 'Hayır'],
      ['Uygulama modu', mq('(display-mode: standalone)') || n.standalone ? 'Yüklü (PWA)' : 'Tarayıcı sekmesi'],
    ];
    const disp = () => [
      ['Ekran (CSS px)', `${s.width} × ${s.height}`], ['Piksel oranı', fmt(devicePixelRatio, 3)], ['Fiziksel çözünürlük', `${Math.round(s.width * devicePixelRatio)} × ${Math.round(s.height * devicePixelRatio)}`],
      ['Pencere', `${innerWidth} × ${innerHeight}`], ['Yönelim', s.orientation?.type || (innerWidth > innerHeight ? 'yatay' : 'dikey')], ['Renk derinliği', `${s.colorDepth} bit`],
      ['Renk gamı', mq('(color-gamut: rec2020)') ? 'Rec.2020' : mq('(color-gamut: p3)') ? 'Display P3' : 'sRGB'], ['HDR', mq('(dynamic-range: high)') ? 'Evet' : 'Hayır'],
      ['Tema', mq('(prefers-color-scheme: dark)') ? 'Koyu' : 'Açık'], ['Hareket azaltma', mq('(prefers-reduced-motion: reduce)') ? 'Açık' : 'Kapalı'], ['Yenileme hızı', '—'],
    ];
    const dCard = card(label('EKRAN'), kv(disp())), gpu = (() => { try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl?.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? 'WebGL (model gizli)' : 'WebGL yok'; } catch { return '—'; } })();
    // refresh-rate estimate: median frame interval over 90 frames
    let ts = [], last = 0; const measure = now => { if (last) ts.push(now - last); last = now; if (ts.length < 90) requestAnimationFrame(measure); else { const d = disp(); d[d.length - 1][1] = `≈ ${Math.round(1000 / median(ts))} Hz`; dCard.replaceChildren(label('EKRAN'), kv(d)); } }; requestAnimationFrame(measure);
    ctx.listen(window, 'resize', () => { const d = disp(); dCard.replaceChildren(label('EKRAN'), kv(d)); });
    const all = () => [...base, ...disp(), ['GPU', gpu]].map(([k, v]) => `${k}: ${v}`).join('\n');
    ctx.el.append(card(label('CİHAZ'), kv(base)), dCard, card(label('GRAFİK'), kv([['GPU', gpu]])), card(row(btn('Tümünü kopyala', () => copy(all()))), note('Tarayıcılar parmak izi önlemek için bazı bilgileri (model, tam bellek, GPU) gizleyebilir veya yuvarlayabilir.')));
  } },

  '07.04': { mount(ctx) { // Bağlantı durumu — what the browser knows about the connection; nothing is asked of any outside service
    const c = navigator.connection, on = stat('Bağlantı'), ty = stat('Tür'), dl = stat('Tahmini hız'), rtt = stat('Tahmini gecikme'), sv = stat('Veri tasarrufu'), off = stat('Çevrimdışı kullanım');
    const up = () => { on.set(navigator.onLine ? 'Çevrimiçi' : 'Çevrimdışı'); if (c) { ty.set((c.type ? c.type + ' · ' : '') + (c.effectiveType || '—').toUpperCase()); dl.set(c.downlink ? `${fmt(c.downlink)} Mbps` : '—'); rtt.set(c.rtt != null ? `${c.rtt} ms` : '—'); sv.set(c.saveData ? 'Açık' : 'Kapalı'); } else [ty, dl, rtt, sv].forEach(s => s.set('—')); };
    up(); ctx.listen(window, 'online', up); ctx.listen(window, 'offline', up); if (c) ctx.listen(c, 'change', up);
    (async () => { try { const keys = await caches.keys(), mine = keys.filter(k => k.startsWith('toolest-')); let n = 0; for (const k of mine) n += (await (await caches.open(k)).keys()).length;
      off.set(navigator.serviceWorker && navigator.serviceWorker.controller && n ? `Hazır · ${n} dosya` : 'Hazırlanıyor'); } catch { off.set('—'); } })();
    const lat = readout('—', 'ms', 'mid'), lnote = note('');
    const meas = btn('Sunucuya gecikmeyi ölç', async () => {
      lnote.textContent = 'Ölçülüyor…'; const a = [];
      try { for (let i = 0; i < 6; i++) a.push((await timed(OWN.ping + '?r=' + Math.random())).ms); const m = median(a.slice(1)); lat.set(fmt(m, 0)); lnote.textContent = `Toolest sunucusuna (uygulamanın yüklendiği adres) 5 isteğin ortancası. En düşük ${fmt(Math.min(...a.slice(1)), 0)} ms.`; ctx.fb.success(); }
      catch { lat.set('—'); lnote.textContent = navigator.onLine ? 'Sunucuya ulaşılamadı.' : 'Çevrimdışısın.'; ctx.fb.error(); }
    }, 'primary');
    ctx.el.append(card(grid(2, on.el, ty.el, dl.el, rtt.el, sv.el, off.el)), card(label('GECİKME'), lat.el, row(meas), lnote),
      card(note((c ? 'Hız ve gecikme tahminleri tarayıcının yakın zamandaki trafiğinden yaptığı kaba tahminlerdir (25 kbps / 25 ms adımlarla yuvarlanır). ' : 'Bu tarayıcı bağlantı bilgisini (Network Information API) sunmuyor. ') + 'Genel IP adresi gösterilmez: bunu öğrenmenin tek yolu dışarıdaki bir servise sormaktır, Toolest hiçbir üçüncü taraf servise bağlanmaz. Yerel (LAN) IP adresini de tarayıcılar güvenlik nedeniyle gizler.')));
  } },

  '07.05': { mount(ctx) { // Hız testi — downloads from Toolest's own server only
    const g = gauge({ min: 0, max: 500, label: 'Mbps', unit: 'Mbps', ticks: 5, format: v => fmt(v, 1) }), d = stat('İndirme'), p = stat('Gecikme'), j = stat('Dalgalanma'), vol = stat('Aktarılan veri'), info = note(''); let running = false, abort = null;
    const scale = v => { const m = v < 50 ? 100 : v < 200 ? 500 : 1000; g.el.querySelectorAll('.g-num').forEach((t, i, a) => { t.textContent = fmt(m * i / (a.length - 1), 0); }); return m; };
    let max = 500; const show = v => { if (v > max * .95 || (max > 100 && v < max * .15)) max = scale(v); g.set(v / max * 500); g.el.querySelector('.g-val').textContent = fmt(v, 1); };
    // four parallel streams of a 4 MB incompressible file, for at most 8 s or 40 MB; the first second (TCP ramp-up) is not counted
    async function down(sig) {
      const LIMIT = 36 * 1048576, T = 8000, t0 = performance.now(); let total = 0, base = null; const marks = [];
      const stream = async () => {
        while (!sig.aborted && performance.now() - t0 < T && total < LIMIT) {
          const r = await fetch(`${OWN.blob}?r=${Math.random()}`, { cache: 'no-store', signal: sig }); if (!r.ok) throw new Error('HTTP ' + r.status);
          const rd = r.body.getReader();
          for (;;) { const { done, value } = await rd.read(); if (done) break; total += value.length; const now = performance.now();
            if (!base && now - t0 > 1000) base = { t: now, b: total };
            marks.push([now, total]); while (marks.length && now - marks[0][0] > 700) marks.shift();
            if (marks.length > 1) { const [a, b] = [marks[0], marks[marks.length - 1]]; if (b[0] - a[0] > 150) show((b[1] - a[1]) * 8 / ((b[0] - a[0]) / 1000) / 1e6); }
            if (performance.now() - t0 > T + 1500 || total >= LIMIT) { rd.cancel().catch(() => {}); break; } }
        } };
      await Promise.all([stream(), stream(), stream(), stream()]);
      const end = performance.now(), from = base || { t: t0, b: 0 };
      vol.set(bytes(total));
      return (total - from.b) * 8 / ((end - from.t) / 1000) / 1e6;
    }
    const start = async () => {
      if (running) { abort?.abort(); return; } running = true; abort = new AbortController(); go.textContent = 'Durdur'; [d, p, j, vol].forEach(s => s.set('…'));
      try {
        info.textContent = 'Gecikme ölçülüyor…'; const pings = []; for (let i = 0; i < 10; i++) pings.push((await timed(`${OWN.ping}?r=${Math.random()}`, { signal: abort.signal })).ms);
        const pm = median(pings.slice(1)); p.set(`${fmt(pm, 0)} ms`); j.set(`${fmt(pings.slice(1).reduce((a, x, i, A) => i ? a + Math.abs(x - A[i - 1]) : a, 0) / (pings.length - 2), 1)} ms`);
        info.textContent = 'İndirme ölçülüyor…'; ctx.fb.tick(true); const dv = await down(abort.signal); d.set(`${fmt(dv, 1)} Mbps`);
        info.textContent = 'Tamamlandı.'; show(dv); ctx.fb.success();
      } catch (e) { info.textContent = e.name === 'AbortError' ? 'Durduruldu.' : 'Test başarısız: ' + (navigator.onLine ? 'sunucuya ulaşılamadı.' : 'çevrimdışısın.'); if (e.name !== 'AbortError') ctx.fb.error(); }
      running = false; go.textContent = 'Testi başlat';
    };
    const go = btn('Testi başlat', start, 'primary big'); ctx.cleanup(() => abort?.abort());
    ctx.el.append(card(g.el, row(go), info), card(grid(2, d.el, p.el, j.el, vol.el)), card(note('Test yalnızca Toolest’in kendi sunucusundan (uygulamanın yüklendiği adres) sıkıştırılamayan bir test dosyasını dört paralel akışla indirir; üçüncü taraf bir hız servisine bağlanmaz. En fazla 8 saniye ya da 40 MB sürer, mobil veride kota tüketir. İlk saniye bağlantının hızlanma evresi olduğu için hesaba katılmaz. Yükleme hızı ölçülmez: kendi sunucumuz durağan bir sunucudur ve veri kabul etmez. Sonuç, sunucunun içerik dağıtım ağına olan yoluna bağlıdır; operatörün ölçümüyle birebir aynı olmayabilir.')));
  } },

  '07.06': { mount(ctx) { // Ping — HTTP latency to Toolest's own server, or to an address you type
    const T = [['Toolest sunucusu', OWN.ping], ['Özel adres', null]];
    let tgt = 0; const seg = segmented(T.map((t, i) => [i, t[0]]), 0, v => { tgt = +v; cu.el.hidden = tgt !== 1; }), cu = field('URL', { value: 'https://', inputmode: 'url' }); cu.el.hidden = true;
    const ch = canvasBox(ctx, .42), cur = readout('—', 'ms', 'big'), mn = stat('En düşük'), av = stat('Ortalama'), mx = stat('En yüksek'), ls = stat('Kayıp'); let run = false, data = [], lost = 0, sent = 0;
    const draw = () => { const g = ch.g, W = ch.w, H = ch.h; g.clearRect(0, 0, W, H); if (!data.length) return; const M = Math.max(50, ...data) * 1.15; g.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, H * i / 4); g.lineTo(W, H * i / 4); g.stroke(); }
      const bw = W / 60; data.slice(-60).forEach((v, i) => { const hh = v / M * H; g.fillStyle = v < 60 ? '#4ade80' : v < 150 ? '#fbbf24' : '#f87171'; g.fillRect(i * bw + 1, H - hh, bw - 2, hh); }); };
    ch.onResize = draw;
    const loop = async () => {
      while (run) {
        const own = tgt === 0, url = own ? T[0][1] : cu.value.trim(); sent++;
        try { if (!own && !/^https?:\/\/[^/]+/i.test(url)) throw new Error('url');
          const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 3000); const { ms } = await timed(url + (url.includes('?') ? '&' : '?') + '_=' + Math.random(), { mode: own ? 'same-origin' : 'no-cors', signal: ctl.signal }); clearTimeout(to); data.push(ms); cur.set(fmt(ms, 0)); ctx.fb.tick(); }
        catch { lost++; cur.set('kayıp'); ctx.fb.limit(); }
        if (data.length) { mn.set(`${fmt(Math.min(...data), 0)} ms`); mx.set(`${fmt(Math.max(...data), 0)} ms`); av.set(`${fmt(data.reduce((a, b) => a + b, 0) / data.length, 0)} ms`); } ls.set(`%${fmt(lost / sent * 100, 0)}`); draw();
        await new Promise(r => setTimeout(r, 1000));
      }
    };
    const go = btn('Başlat', () => { run = !run; go.textContent = run ? 'Durdur' : 'Başlat'; if (run) { data = []; lost = 0; sent = 0; loop(); } }, 'primary big'); ctx.cleanup(() => { run = false; });
    ctx.el.append(card(seg.el, cu.el), card(cur.el, ch.wrap, grid(4, mn.el, av.el, mx.el, ls.el), row(go)), card(note('Tarayıcılar ICMP ping gönderemez. Bu araç HTTPS istek-yanıt süresini (HTTP gecikmesi) ölçer; ilk istek bağlantı kurulumunu içerdiği için daha yüksek çıkabilir. Varsayılan hedef Toolest’in kendi sunucusudur; “Özel adres” seçersen istekler yalnızca senin yazdığın adrese gider.')));
  } },

  '07.07': { mount(ctx) { // URL çözümleyici — everything runs on the device (WHATWG URL parser)
    const S = ctx.store, ta = h('textarea.input', { rows: 3, spellcheck: false, autocapitalize: 'off', placeholder: 'https://örnek.com/yol?utm_source=x&id=7#bölüm' });
    ta.value = S.get('u', '');
    const parts = h('div'), params = h('div'), clean = h('div'), warn = h('div');
    const TRACK = /^(utm_[a-z_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|yclid|_hsenc|_hsmi|mkt_tok|si|ref_src|spm|scid|twclid|ttclid|li_fat_id)$/i;
    const dec = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
    function run() {
      const raw = ta.value.trim(); S.set('u', raw); warn.replaceChildren(); parts.replaceChildren(); params.replaceChildren(); clean.replaceChildren();
      if (!raw) { parts.append(note('Bir bağlantı yapıştır: parçalarına ayrılır, izleme parametreleri temizlenir.')); return; }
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
    ctx.el.append(card(h('label.field', h('span.field-l', 'Bağlantı'), ta), row(btn('Yapıştır', async () => { try { ta.value = await navigator.clipboard.readText(); run(); } catch { toast('Pano okunamadı'); } }, 'ghost'), btn('Temizle', () => { ta.value = ''; run(); }, 'ghost'))), card(warn, parts), card(params), card(clean),
      card(note('Bağlantı cihazında, tarayıcının kendi URL ayrıştırıcısıyla parçalarına ayrılır; hiçbir yere gönderilmez ve açılmaz. utm_*, fbclid, gclid gibi bilinen izleme parametreleri temiz bağlantıdan çıkarılır. Uluslararası alan adları punycode biçimiyle birlikte gösterilir.')));
    run();
  } },

  '07.08': { mount(ctx) { // BLE
    if (!navigator.bluetooth) { ctx.el.append(card(h('h3', 'Desteklenmiyor'), note('Web Bluetooth yalnızca Android ve masaüstünde Chrome/Edge tarayıcılarında vardır. iOS’ta hiçbir tarayıcı desteklemez.'))); return; }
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

  '07.10': { mount(ctx) { // Ekran renk testi
    const T = [['Kırmızı', '#f00'], ['Yeşil', '#0f0'], ['Mavi', '#00f'], ['Beyaz', '#fff'], ['Siyah', '#000'], ['Gri %50', '#808080'],
      ['Gri geçiş (bantlanma)', 'linear-gradient(90deg,#000,#fff)'], ['Renk geçişi', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'], ['Koyu tonlar (siyah ayrıntısı)', 'linear-gradient(90deg,#000 0 10%,#030303 0 20%,#060606 0 30%,#090909 0 40%,#0c0c0c 0 50%,#0f0f0f 0 60%,#121212 0 70%,#151515 0 80%,#181818 0 90%,#1b1b1b 0)'],
      ['Açık tonlar', 'linear-gradient(90deg,#fff 0 10%,#fcfcfc 0 20%,#f9f9f9 0 30%,#f6f6f6 0 40%,#f3f3f3 0 50%,#f0f0f0 0 60%,#ededed 0 70%,#eaeaea 0 80%,#e7e7e7 0 90%,#e4e4e4 0)'],
      ['Gama (uzaktan bak)', 'repeating-linear-gradient(0deg,#000 0 1px,#fff 1px 2px)'], ['Netlik ızgarası', 'repeating-linear-gradient(90deg,#fff 0 1px,#000 1px 2px)']];
    const start = (i0 = 0) => { let i = i0; const f = fullscreen(ctx, '', (e, close) => { if (e.clientY < 80 && e.clientX > innerWidth - 100) return close(); i++; if (i >= T.length) return close(); show(); ctx.fb.tick(); });
      const show = () => { f.el.style.background = T[i][1]; f.hint(`${i + 1}/${T.length} · ${T[i][0]} — dokun: sonraki · Esc/geri: çık`); }; show(); };
    ctx.el.append(card(h('p', 'Ekranı tam ekran renk ve ton desenleriyle sınar: renk doğruluğu, bantlanma, siyah/beyaz ayrıntısı ve tek renk tekdüzeliği (gölgelenme, ekran yanığı).'), row(btn('Testi başlat', () => start(), 'primary big'))),
      card(label('TESTLER'), list(T.map(([n], i) => h('div.li', { style: { cursor: 'pointer' }, onclick: () => start(i) }, h('span.swatch', { style: { width: '28px', height: '28px', background: T[i][1], borderRadius: '8px', flex: 'none' } }), h('div.grow', n))))),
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
    ctx.el.append(card(h('p', 'Ekranı düz renklerle doldurur. Ölü piksel her renkte siyah, takılı piksel ise hep aynı renkte kalan noktadır.'), row(btn('Testi başlat', start, 'primary big'))),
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
    const live = card(label('CANLI DEĞERLER'), grid(3, ...Object.values(A).map(s => s.el)));
    const start = async () => {
      await requestMotion(); let last = 0;
      ctx.listen(window, 'deviceorientation', e => { A.a.set(e.alpha == null ? '—' : `${fmt(e.alpha, 1)}°`); A.b.set(e.beta == null ? '—' : `${fmt(e.beta, 1)}°`); A.g.set(e.gamma == null ? '—' : `${fmt(e.gamma, 1)}°`); });
      ctx.listen(window, 'devicemotion', e => { const a = e.accelerationIncludingGravity || {}; A.x.set(fmt(a.x, 2)); A.y.set(fmt(a.y, 2)); A.z.set(fmt(a.z, 2)); const r = e.rotationRate; A.r.set(r ? `${fmt(Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0), 0)}°/s` : '—'); const now = performance.now(); if (last) A.i.set(`${fmt(e.interval || now - last, 0)} ms`); last = now; });
    };
    const needGate = typeof window.DeviceOrientationEvent?.requestPermission === 'function'; if (!needGate) start().catch(() => {});
    ctx.el.append(card(label('DESTEKLENEN ÖZELLİKLER'), kv(avail.map(([k, v]) => [k, v ? '✓ var' : '✕ yok']))), card(label('MEDYA'), devs), needGate ? gate({ title: 'Canlı sensörler', text: 'Tarayıcın sensör verisi için izin istiyor.', button: 'İzin ver', run: start }) : h('div'), live,
      card(note('“Var” tarayıcının API’yi sunduğunu gösterir; donanımın mevcut olduğu ancak izin verilince kesinleşir. İvme değerleri m/s² cinsindendir ve yerçekimini içerir.')));
  } },
};
void readout; void fmtFixed; void toast;
