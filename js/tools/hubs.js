// Merged tools (1.0.53+). Each is a set of tabs over tools that used to stand alone: every tab runs that
// tool's own code with that tool's own saved data (main.js hub), so nothing anyone saved is lost.
// [key, tab label, implementation id, store id (defaults to the implementation id)]
import { h, card, row, btn, label, note, copy, toast, css, fmt, placeButton } from '../ui.js';
import { runScreenTests } from './system.js';
import { qrKind } from './optic.js';

// One place and one date for every tab of a sky hub: the bar sits under the tabs, and a tab's own location
// card and date field (locationCard, terra's dateInput) hand over to it. The bar shows only what the tab uses.
function skyShare(ctx, withDate) {
  const subs = new Set(), used = { place: false, day: false };
  const ymd = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const pb = placeButton(ctx, () => subs.forEach(f => f('place')));
  const di = h('input.input.sky-date', { type: 'date', value: ymd(), 'aria-label': 'Tarih' });
  di.addEventListener('change', () => { if (!di.value) di.value = ymd(); subs.forEach(f => f('day')); });
  const el = h('div.sky-bar', pb.el, withDate ? di : null);
  const sky = { used, place: () => pb.get(), day: () => { const [y, m, d] = di.value.split('-').map(Number); return y ? new Date(y, m - 1, d, 12) : new Date(); },
    listen(c, f) { subs.add(f); c.cleanup(() => subs.delete(f)); } };
  const onShow = () => { di.hidden = !used.day; el.hidden = !used.place && !used.day; used.place = used.day = false; };
  el.hidden = true;
  return { extra: el, share: { sky }, onShow };
}

css('hubs', `.qh-list{display:flex;flex-direction:column}
.qh-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.qh-row>div{flex:1;min-width:0}.qh-row b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qh-row small{color:var(--muted);font-size:12.5px}
.qh-row button{all:unset;flex:none;padding:8px 10px;border-radius:10px;color:var(--accent-text,var(--accent));font-weight:600;font-size:14px;cursor:pointer}
.qh-row button:active{background:var(--fill2)}
.hub-run{min-height:40px}`);

const when = t => { const d = new Date(t), now = new Date(), same = d.toDateString() === now.toDateString(); return same ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); };

export default {
  '06.01': { mount(ctx) { // Rastgele seçici: zar, yazı tura, sayı
    ctx.hub([['dice', 'Zar', 'x06.01', '06.01'], ['coin', 'Yazı tura', '06.02'], ['num', 'Sayı', '06.04']]);
  } },
  '05.06': { mount(ctx) { // Aydınlatma: fener (flaş), ekran ışığı (beyaz ya da renkli), kırmızı gece ışığı
    ctx.hub([['torch', 'Fener', 'x05.06', '05.06'], ['screen', 'Ekran ışığı', '05.07'], ['red', 'Kırmızı', '12.11']]);
  } },
  '12.08': { mount(ctx) { // Kozmik ölçek: atomdan evrene, uzaklıklar, ışık yılı, ışığın yolculuğu
    ctx.hub([['scale', 'Ölçek', '10.12'], ['dist', 'Uzaklık', 'x12.08', '12.08'], ['ly', 'Işık yılı', '11.12'], ['light', 'Işık süresi', '12.07']]);
  } },
  '05.04': { mount(ctx) { // QR merkezi: okut, üret, geçmiş
    ctx.hub([['read', 'Okut', '05.03'], ['make', 'Üret', 'x05.04', '05.04'], ['hist', 'Geçmiş', 'qhist', '05.03']], { def: 'make' });
  } },
  'qhist': { mount(ctx) { // QR merkezi › Geçmiş: the codes read, newest first
    const S = ctx.store, box = h('div.qh-list'), out = h('div');
    function render() {
      const H = S.get('hist', []);
      if (!H.length) { box.replaceChildren(h('p.note', 'Okuttuğun kodlar burada listelenir. Geçmiş yalnızca bu cihazda tutulur.')); return; }
      box.replaceChildren(...H.map((x, i) => h('div.qh-row', h('div', h('b', qrKind(x.v)?.title.toLowerCase().replace(/^./, c => c.toUpperCase()) || x.v), h('small', when(x.t))),
        h('button', { type: 'button', onclick: () => { const k = qrKind(x.v); out.replaceChildren(card(label(k ? k.title : 'İÇERİK'), k ? k.view : h('div.out', x.v), h('div.spacer'), row(...(k ? k.acts : [btn('Kopyala', () => copy(x.v), 'primary')])))); ctx.fb.tick(); } }, 'Aç'),
        h('button', { type: 'button', 'aria-label': 'Sil', onclick: () => { const L = S.get('hist', []); L.splice(i, 1); S.set('hist', L); out.replaceChildren(); render(); ctx.fb.tick(); } }, 'Sil'))));
    }
    render();
    const clear = btn('Geçmişi temizle', () => { if (!S.get('hist', []).length) return; S.set('hist', []); out.replaceChildren(); render(); toast('Geçmiş temizlendi'); }, 'ghost');
    ctx.el.append(card(box, h('div.spacer'), clear), out);
  } },
  '07.10': { mount(ctx) { // Ekran test merkezi: one test, or all of them in a row
    let hub = null;
    const all = btn('Tüm testler sırayla', () => {
      toast('1. renk ve ton desenleri: her birinde dokun');
      runScreenTests(ctx, () => { hub.show('touch'); toast('Son test: dokunmatik. Ekranın her yerine parmağınla çiz; kopukluk ölü bölgeyi gösterir.', 5000); });
    }, 'ghost hub-run');
    hub = ctx.hub([['color', 'Renk ve ton', 'x07.10', '07.10'], ['pixel', 'Piksel', '07.11'], ['touch', 'Dokunmatik', '07.09']], { extra: all });
  } },
  '06.03': { mount(ctx) { // Karar ve kura merkezi: one list for the wheel, the draw, the teams and a random order
    ctx.hub([['wheel', 'Çark', 'x06.03', '06.03'], ['lots', 'Kura', '06.07', '06.03'], ['teams', 'Takım', '06.08', '06.03'], ['order', 'Sırala', '06.12', '06.03']]);
  } },
  '05.01': { mount(ctx) { // Renk stüdyosu: one colour ('c' in the store of 05.01) shared by every tab
    ctx.hub([['pick', 'Seç', 'x05.01', '05.01'], ['conv', 'Dönüştür', '05.02', '05.01'], ['pal', 'Palet', '05.10', '05.01'],
      ['con', 'Kontrast', '05.11', '05.01'], ['grad', 'Gradyan', '13.10', '05.01'], ['rand', 'Rastgele', '06.05', '05.01']]);
  } },
  '04.13': { mount(ctx) { // Teknik hesaplar: electricity, drawing scales, the weight of bars, tubes and sections
    ctx.hub([['elec', 'Elektrik', 'elec', '04.13'], ['scale', 'Ölçek', 'tscale', '04.13s'], ['mass', 'Ağırlık', 'tmass', '04.13m']]);
  } },
  '13.14': { mount(ctx) { // PDF merkezi: scan a sheet with the camera, pictures to a PDF, join PDFs, pages out of one
    ctx.hub([['scan', 'Tara', 'pdfscan', '13.14'], ['img', 'Görselden', 'pdfimg', '13.14i'], ['join', 'Birleştir', 'pdfjoin', '13.14j'], ['pages', 'Sayfalar', 'pdfpages', '13.14p']]);
  } },
  '05.08': { mount(ctx) { // Görüntü düzenleyici: size, format and quality in one step; the aspect ratio calculator beside it
    ctx.hub([['edit', 'Düzenle', 'x05.08', '05.08'], ['exif', 'EXIF temizle', 'exif', '05.08'], ['ratio', 'En-boy oranı', '13.11']]);
  } },
  '09.01': { mount(ctx) { // Konum merkezi: the live position, its formats, sharing it (QR, link), a random point
    ctx.hub([['now', 'Konum', 'x09.01', '09.01'], ['conv', 'Biçimler', '09.02'], ['share', 'Paylaş', '09.12'], ['rand', 'Rastgele', '06.10']]);
  } },
  '09.04': { mount(ctx) { // Güneş merkezi: place and date chosen once for every tab; the shadow keeps its own time
    const sk = skyShare(ctx, true);
    ctx.hub([['rise', 'Doğuş-batış', 'x09.04', '09.04'], ['now', 'Şu an', '09.07'], ['day', 'Gün uzunluğu', '09.09'], ['twi', 'Alacakaranlık', '11.08'], ['shadow', 'Gölge', '09.08']], sk);
  } },
  '09.05': { mount(ctx) { // Ay merkezi: the live moon, its light, rise and set, the month, the phase dates and the Hijri calendar
    const sk = skyShare(ctx, false);
    ctx.hub([['phase', 'Evre', 'x09.05', '09.05'], ['light', 'Aydınlanma', '11.06'], ['rise', 'Doğuş-batış', '11.05'], ['cal', 'Ay takvimi', '11.01'], ['dates', 'Dolunay', '11.07'], ['hijri', 'Hicri', 'hijri', '09.05']], sk);
  } },
  '12.01': { mount(ctx) { // Güneş sistemi merkezi: the atlas (tap a planet), sizes side by side, the cards and the gravity on each world
    ctx.hub([['atlas', 'Atlas', 'x12.01', '12.01'], ['scale', 'Ölçek', '12.02'], ['cards', 'Bilgi kartları', '12.12'], ['grav', 'Yerçekimi', '12.06']]);
  } },
  '11.02': { mount(ctx) { // Gökyüzü atlası: the live sky, constellations, planets, coordinates, the sky at another time, the Milky Way
    const sk = skyShare(ctx, false);
    ctx.hub([['live', 'Canlı', 'x11.02', '11.02'], ['const', 'Takımyıldızlar', '11.03'], ['planets', 'Gezegenler', '11.04'],
      ['coords', 'Koordinatlar', '11.09'], ['time', 'Zaman makinesi', '11.10'], ['mw', 'Samanyolu', '11.11']], sk);
  } },
  '12.09': { mount(ctx) { // Astronomi takvimi: meteor showers, moons and seasons in one list; the showers in detail; tonight's plan
    const sk = skyShare(ctx, false);
    ctx.hub([['cal', 'Takvim', 'acal', '12.09'], ['meteor', 'Meteorlar', 'x12.09', '12.09'], ['plan', 'Bu gece', '12.10']], sk);
  } },
  '10.13': { mount(ctx) { // Yörünge laboratuvarı: three bodies with presets, free gravity play, one orbit, the escape speed
    ctx.hub([['three', 'Üç cisim', 'x10.13', '10.13'], ['grav', 'Serbest', '10.03'], ['orbit', 'Yörünge', '12.04'], ['escape', 'Kaçış hızı', '12.05']]);
  } },
  '08.08': { mount(ctx) { // Kod dönüştürücü: metin kodlamaları (Unicode, ASCII, ikilik, onaltılık, Mors, Base64) ve sayı tabanı
    ctx.hub([['text', 'Metin', 'x08.08', '08.08'], ['base', 'Sayı tabanı', '04.09']]);
  } },
  '06.09': { mount(ctx) { // Rastgele veri: parola, isim
    ctx.hub([['pw', 'Parola', 'x06.09', '06.09'], ['name', 'İsim', '06.06']]);
  } },
};
