// Toolest service worker — offline-first app shell. Bump VERSION on every release.
const VERSION = 'toolest-v1.1.006';
const FILES = [
  "./",
  "assets/apple-touch-icon.png",
  "assets/brand/logspace-mark-on-dark.svg",
  "assets/brand/logspace-mark-on-light.svg",
  "assets/brand/logspace-on-dark.svg",
  "assets/brand/logspace-on-light.svg",
  "assets/google.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/icon.svg",
  "assets/sc-hourglass.png",
  "assets/sc-search.png",
  "assets/sc-stopwatch.png",
  "assets/sc-timers.png",
  "assets/sc-torch.png",
  "assets/widget/quick-data.json",
  "assets/widget/quick.json",
  "css/app.css",
  "index.html",
  "js/about.js",
  "js/cloud.js",
  "js/backup-sync.js",
  "js/firebase-config.js",
  "js/version.js",
  "js/cubes.js",
  "js/faces.js",
  "js/clockface.js",
  "js/entrance.js",
  "js/feedback.js",
  "js/guide.js",
  "js/blurbs.js",
  "js/howto.js",
  "js/caps.js",
  "js/icons.js",
  "js/toolicons.js",
  "js/lib/arcade.js", "js/lib/tally.js",
  "js/lib/astro.js",
  "js/lib/heading.js",
  "js/lib/attitude.js",
  "js/lib/world.js",
  "js/lib/chart.js",
  "js/lib/device.js",
  "js/lib/expr.js", "js/lib/exif.js", "js/lib/tables.js", "js/lib/sketch.js",
  "js/lib/geo.js",
  "js/lib/hourglass.js",
  "js/lib/sandglass.js",
  "js/lib/pdf.js",
  "js/lib/qr.js",
  "js/lib/qrstyle.js", "js/lib/screens.js",
  "js/lib/scan.js",
  "js/lib/sky.js",
  "js/lib/skymap.js",
  "js/lib/stardata.js",
  "js/lib/wmm.js",
  "js/main.js",
  "js/locale.js",
  "js/motion.js",
  "js/registry.js",
  "js/share.js",
  "js/sheet.js",
  "js/worldpick.js",
  "js/stats.js",
  "js/store.js",
  "js/timers.js",
  "js/tools/arcade.js",
  "js/tools/arcade2.js",
  "js/tools/chaos.js",
  "js/tools/coins.js",
  "js/tools/chronos.js",
  "js/tools/index.js",
  "js/tools/cosmos.js",
  "js/tools/extra.js",
  "js/tools/orbit.js",
  "js/tools/count.js",
  "js/tools/forge.js",
  "js/tools/hubs.js",
  "js/tools/lab.js",
  "js/tools/logic.js",
  "js/tools/metric.js",
  "js/tools/optic.js",
  "js/tools/paper.js",
  "js/tools/pulse.js",
  "js/tools/script.js",
  "js/tools/sense.js",
  "js/tools/stars.js",
  "js/tools/system.js",
  "js/tools/tech.js",
  "js/tools/terra.js",
  "js/tools/voyager.js",
  "js/toolview.js",
  "js/ui.js",
  "js/warm.js",
  "manifest.webmanifest"
];
// cache: 'reload' skips the browser's HTTP cache (GitHub Pages keeps files 10 min), so a release is never
// installed with a mix of new and old files
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('toolest-v') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/net/')) return; // speed and latency tests always measure the network, never the cache
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match('./'))));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./'))); });

// ——— home-screen widget (Windows 11 / Edge PWA widgets board; Android needs a native wrapper) ———
// The card shows today's date and opens a tool with one tap. Data is only what the widget shows itself.
const widgetData = () => {
  const d = new Date();
  return { date: d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }), line: 'Toolest · araçlarına tek dokunuşla geç' };
};
async function renderWidget(widget) {
  if (!self.widgets || !widget) return;
  const tpl = await (await fetch(widget.definition.msAcTemplate)).text();
  await self.widgets.updateByTag(widget.definition.tag, { template: tpl, data: JSON.stringify(widgetData()) });
}
self.addEventListener('widgetinstall', e => e.waitUntil(renderWidget(e.widget)));
self.addEventListener('widgetresume', e => e.waitUntil(renderWidget(e.widget)));
self.addEventListener('periodicsync', e => { if (e.tag === 'toolest-quick' && self.widgets) e.waitUntil(self.widgets.getByTag('toolest-quick').then(renderWidget)); });
self.addEventListener('widgetclick', e => {
  if (e.action !== 'open') return;
  let id = ''; try { id = JSON.parse(e.data || '{}').id || ''; } catch {}
  const url = './#/t/' + id;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => {
    if (cs.length) { cs[0].postMessage({ open: id }); return cs[0].focus(); }
    return self.clients.openWindow(url);
  }));
});
