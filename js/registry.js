// Toolest — Tool registry. 13 categories × 12 tools = 156 fixed IDs from the spec, plus additions (01.13 Kum saati, 01.14 Çoklu zamanlayıcı, 07.13 Cihaz merkezi, 10.13 Üç cisim)
// and a 14th category, Oyun: three games of Toolest's own (14.01 Blok Yağmuru, 14.02 Yılancık, 14.03 Ateşböceği).
// Some tools were merged into others in 1.0.36: their ids are retired and MERGED (below) sends them to the new home.
// Only tools with a real implementation are shown (spec: "Henüz bitmeyen araç yayın ekranında gösterilmez").


import { BLURB } from './blurbs.js';
import { english } from './locale.js';
export const SYSTEMS = [
  { code: '01', key: 'time',    name: 'Zaman',      en: 'Time',         color: '#5AC8FA', desc: 'Ölç, say, hatırla.' },
  { code: '02', key: 'measure', name: 'Ölçüm',      en: 'Measure',      color: '#FFD60A', desc: 'Sensörlerle dünyayı ölç.' },
  { code: '03', key: 'sound',   name: 'Ses',        en: 'Sound',        color: '#FF375F', desc: 'Frekans, ritim, gürültü.' },
  { code: '04', key: 'calc',    name: 'Hesap',      en: 'Calculate',    color: '#0A84FF', desc: 'Sayıların mekaniği.' },
  { code: '05', key: 'image',   name: 'Görüntü',    en: 'Image',        color: '#BF5AF2', desc: 'Işık, renk, kamera.' },
  { code: '06', key: 'chance',  name: 'Şans',       en: 'Chance',       color: '#FF9F0A', desc: 'Rastgeleliğin keyfi.' },
  { code: '07', key: 'device',  name: 'Cihaz',      en: 'Device',       color: '#63E6BE', desc: 'Cihazının iç dünyası.' },
  { code: '08', key: 'text',    name: 'Metin',      en: 'Text',         color: '#E3C08D', desc: 'Kelimelerin atölyesi.' },
  { code: '09', key: 'earth',   name: 'Dünya',      en: 'Earth',        color: '#30D158', desc: 'Konum, güneş, yön.' },
  { code: '10', key: 'lab',     name: 'Deney',      en: 'Lab',          color: '#FF6FD8', desc: 'Gereksiz ama büyüleyici.' },
  { code: '11', key: 'sky',     name: 'Astronomi',  en: 'Astronomy',    color: '#7D7AFF', desc: 'Gökyüzü, gezegenler ve evren.' },
  { code: '13', key: 'make',    name: 'Üretkenlik', en: 'Productivity', color: '#C7C7CC', desc: 'Küçük, keskin aletler.' },
  { code: '14', key: 'game',    name: 'Oyun',       en: 'Games',        color: '#9BE15D', desc: 'Kısa molalar için.' },
];

// [id, Türkçe ad, English name, extra keywords]
const RAW = [
  ['01.01','Kronometre','Stopwatch','tur lap süre'], ['01.02','Geri sayım','Countdown','timer zamanlayıcı'],
  ['01.03','Odak zamanlayıcı','Focus timer','odak focus çalışma mola ders 25 dakika'], ['01.04','Dünya saati','World clock','saat dilimi timezone'],
  ['01.05','Analog saat','Analog clock','clock'], ['01.06','Paletli saat','Flip clock','flip clock saat masa saati'],
  ['01.07','Namaz vakitleri','Prayer times','ezan imsak'], ['01.08','Tarih farkı','Date difference','gün hesap'],
  ['01.09','Yaş hesaplama','Age calculator','doğum birthday'], ['01.10','Etkinliğe geri sayım','Event countdown','event'],
  ['01.11','Aralıklı zamanlayıcı','Interval timer','interval hiit antrenman egzersiz set'], ['01.12','Zaman damgası','Timestamp','unix epoch'],
  ['01.13','Kum saati','Hourglass','kum saati sand timer yumurta'], ['01.14','Çoklu zamanlayıcı','Multi timer','birden çok zamanlayıcı mutfak çay yumurta'],
  ['02.01','Cetvel','Ruler','mm cm inç'], ['02.02','Açıölçer','Protractor','açı angle'],
  ['02.03','Su terazisi','Bubble level','level düz eğimölçer eğim inclinometer slope tilt açıölçer'],
  ['02.05','AR mesafe ölçümü','AR measure','ar'], ['02.06','Pusula','Compass','kuzey north'],
  ['02.08','İrtifa ve basınç','Altitude & pressure','rakımölçer rakım irtifa altimeter altitude gps yükseklik basınç-yükseklik barometre barometer basınç pressure hpa rakım irtifa kaynama noktası'],
  ['02.09','Hareket takipçisi','Motion tracker','gps hızölçer hız speed rota mesafesi rota track yürüyüş koşu bisiklet tırmanış gpx süre mesafe'], ['02.10','İvmeölçer','Accelerometer','ivme g'],
  ['02.11','Jiroskop','Gyroscope','dönüş rotation'], ['02.12','Manyetik alan ölçümü','Magnetometer','manyetik tesla'],
  ['03.02','Ses analizörü','Sound analyzer','desibel db dba ses seviyesi gürültü ölçer sound level meter leq frekans analizörü fft hz spektrum spectrum osiloskop oscilloscope dalga wave spektrogram spectrogram'],
  ['03.03','Ton üreteci','Tone generator','sinüs frekans'], ['03.04','Metronom','Metronome','bpm tempo'],
  ['03.05','Enstrüman akort cihazı','Tuner','akort gitar nota'], ['03.06','Ses kaydedici','Voice recorder','kayıt record'],
  ['03.08','Gürültü üreteci','Noise generator','beyaz gürültü white noise pembe pink kahverengi brown mavi blue mor violet'],
  ['03.10','Stereo testi','Stereo test','sol sağ kulaklık'],
  ['03.11','BPM ölçer','BPM tapper','tap tempo'],
  ['04.01','Hesap makinesi','Calculator','hesap bilimsel scientific sin cos tan log karekök üs'],
  ['04.03','Ticari hesaplayıcı','Business calculator','yüzde oran percentage değişim artış azalış indirim discount sale kdv vat vergi tax kâr kar marj profit margin'],
  ['04.06','Birim dönüştürücü','Unit converter','çevir convert'],
  ['04.07','Oran-orantı','Proportion','ratio içler dışlar'], ['04.08','Kesir','Fraction','pay payda'],
  ['04.10','Geometri','Geometry','üçgen triangle'],
  ['04.11','Alan ve hacim','Area & volume','alan hacim'], ['04.12','Denklem çözücü','Equation solver','denklem ikinci derece'],
  ['04.13','Teknik hesaplar','Engineering calcs','elektrik hesaplayıcı ohm kanunu güç akım gerilim direnç kablo kesiti gerilim düşümü elektrik tüketimi fatura kwh teknik ölçek çizim ölçeği 1:50 kâğıda sığdır malzeme ağırlığı profil ağırlığı demir çelik boru kutu profil lama sac köşebent ipe hea npu kg metre ağırlığı'],
  ['05.01','Renk stüdyosu','Color studio','renk seçici damlalık rgb hex hsl cmyk dönüştürücü renk paleti üretici palet uyum kontrast testi wcag erişilebilirlik gradyan gradient css rastgele renk'],
  ['05.04','QR merkezi','QR centre','qr okuyucu qr üretici qr kod tara okut barkod wifi kişi kartı vcard konum desen logo'],
  ['05.05','Kamera yardımcısı','Camera helper','büyüteç zoom yakınlaştır ayna selfie ön kamera arka kamera dondur ışık flaş halka ışık makyaj küçük yazı'], ['05.06','Aydınlatma','Lighting','el feneri fener flaş torch ekran ışığı lamba kırmızı ekran gece görüş ışık'],
  ['05.08','Görüntü düzenleyici','Image editor','görüntü sıkıştırıcı sıkıştır jpeg webp png fotoğraf küçült çözünürlük dönüştürücü boyutlandır resize boyut en-boy oranı aspect ratio format kalite'],
  ['06.01','Rastgele seçici','Random picker','zar atma yazı tura para rastgele sayı dice coin flip number tavla'],
  ['06.03','Karar ve kura merkezi','Decide & draw','karar çarkı çark spin kura çekimi çekiliş takım oluşturucu takım seçenek karıştırıcı karıştır shuffle sırala sıra kazanan'],
  ['06.09','Rastgele veri','Random data','rastgele parola şifre password rastgele isim ad soyad name'],
  ['06.11','Taş-kâğıt-makas','Rock paper scissors','oyun'],
  ['07.04','Ağ merkezi','Network center','bağlantı durumu internet hız testi ping testi gecikme indirme hızı kararlılık dalgalanma jitter wifi çevrimiçi'],

  ['07.07','URL çözümleyici','URL inspector','url bağlantı link adres alan adı punycode utm izleme temizle'], ['07.08','BLE cihaz tarayıcı','BLE scanner','bluetooth'],
  ['07.10','Ekran test merkezi','Screen test centre','dokunmatik test ekran renk testi piksel testi ölü piksel takılı piksel çoklu dokunma'],
  ['07.12','Sensör paneli','Sensor panel','sensör'],
  ['07.13','Cihaz merkezi','Device centre','cihaz durumu batarya pil şarj donanım cihaz bilgileri ekran depolama bellek ram performans işlemci cpu'],
  ['08.01','Hızlı not','Quick note','not'], ['08.02','Metin analizörü','Text analyzer','kelime sayacı karakter sayacı cümle paragraf bayt sms okuma süresi sık kelimeler'],
  ['08.04','Metin düzenleyici','Text editor','büyük küçük harf dönüştürücü tekrar temizleyici satır sıralayıcı sırala camelcase snake case tekrarları sil boş satır'],
  ['08.05','Metin karşılaştırma','Text diff','fark diff'],
  ['08.08','Kod dönüştürücü','Code converter','ascii unicode ikilik binary onaltılık hex mors alfabesi morse base64 sayı tabanı dönüştürücü karakter kodu utf-8'],
  ['08.11','Metin seslendirme','Text to speech','tts konuş'], ['08.12','Lorem Ipsum üretici','Lorem ipsum','dolgu metin'],
  ['09.01','Konum merkezi','Location center','gps koordinatları konum enlem boylam koordinat dönüştürücü dms utm konum paylaşımı paylaş qr rastgele koordinat'],
  ['09.03','İki nokta arası mesafe','Distance','mesafe haversine'], ['09.04','Güneş merkezi','Sun center','güneş doğuş batış güneş açısı yükseklik azimut gölge uzunluğu gün uzunluğu gün ışığı astronomik alacakaranlık altın saat'],
  ['09.05','Ay merkezi','Moon center','ay evreleri dolunay ay takvimi ay doğuş batış ay aydınlanma oranı yeni ay dolunay takvimi hicri takvim kandil bayram ramazan'], ['09.06','Kıble yönü','Qibla direction','kıble'],

  ['09.10','İrtifa farkı','Elevation difference','yükseklik'],
  ['10.01','Çift sarkaç','Double pendulum','kaos sarkaç'], ['10.02','Parçacık simülasyonu','Particle simulation','parçacık'],
  ['10.04','Newton beşiği','Newton\'s cradle','top'],
  ['10.05','Baloncuk patlatma','Bubble wrap','balon pop'], ['10.06','Akışkan simülasyonu','Fluid simulation','sıvı'],
  ['10.07','Dijital kum','Falling sand','kum'], ['10.08','Fraktal üretici','Fractal explorer','mandelbrot'],
  ['10.09','Game of Life','Game of Life','conway hücre'],
  ['10.11','Dalga simülatörü','Wave simulator','girişim interference'],
  ['10.13','Yörünge laboratuvarı','Orbit lab','üç cisim yerçekimi simülatörü n-body kütle yörünge simülatörü kepler kaçış hızı roket kaos çekim sekiz figure eight lagrange'],
  ['11.02','Gökyüzü atlası','Sky atlas','canlı yıldız haritası yıldız takımyıldız atlası gezegen görünürlüğü gök cismi koordinatları ra dec gökyüzü zaman makinesi samanyolu galaksi katman'],
  ['12.01','Güneş sistemi merkezi','Solar system center','güneş sistemi atlası gezegen yörünge gezegen ölçek boyut karşılaştırma gök cismi bilgi kartları yerçekimi karşılaştırma ağırlık atmosfer kütle'],
  ['12.03','Yıldız renk atlası','Star color atlas','sıcaklık kelvin'],
  ['12.08','Kozmik ölçek','Cosmic scale','evren ölçeği uzay mesafe ölçeği ışık yılı dönüştürücü parsek au ışık seyahat süresi ışık hızı'],
  ['12.09','Astronomi takvimi','Astronomy calendar','meteor yağmuru takvimi meteor gözlem planlayıcı gözlem dolunay yeni ay ekinoks gündönümü gökyüzü olayları'],
  ['13.01','Sayaç','Counter','tık sayacı sonsuz sayaç say artır azalt hedef otomatik büyük sayı'], ['13.02','Alışkanlık sayacı','Habit tracker','alışkanlık'],
  ['13.03','Kişisel kontrol paneli','Dashboard','panel'], ['13.04','Kısa kontrol listesi','Checklist','yapılacak todo'],
  ['13.05','Zaman çizelgesi','Timeline','çizelge'], ['13.06','CSV görüntüleyici','CSV viewer','tablo'],
  ['13.07','JSON biçimlendirici','JSON formatter','json csv dönüştür çevir'], ['13.08','UUID üretici','UUID generator','guid'],
  ['13.09','Hash hesaplayıcı','Hash calculator','sha256'],
  ['13.14','PDF merkezi','PDF center','fotoğrafı resmi yap pdf görselden pdf resimden pdf fotoğraftan pdf jpg pdf png pdf belge tarayıcı tarama tara scanner döküman perspektif düzeltme kırp pdf birleştir merge pdf ayır böl split sayfa ayıkla çıkar sil döndür'],
  ['13.13','Zikirmatik','Dhikr counter','zikir tesbih tespih zikirmatik sübhanallah elhamdülillah allahu ekber salavat estağfirullah tesbihat'], ['13.12','Basit grafik çizici','Function plotter','grafik plot'],
  ['14.01','Blok Yağmuru','Block Rain','oyun blok düşen parça satır bulmaca puzzle'], ['14.02','Yılancık','Little Snake','oyun yılan meyve kuyruk snake'],
  ['14.03','Ateşböceği','Firefly','oyun uç kanat dokun sazlık böcek'],
  ['14.04','Işık Topu','Light Ball','oyun top raket tuğla karo kır cam'], ['14.05','Kat Kat','Stack Up','oyun kule kat üst üste dizme tek dokunuş'],
  ['14.06','Eşini Bul','Find the Pair','oyun hafıza kart eşleştir çift memory'],
];

// Tools that need the internet (everything else works offline once the app is installed). The value is what
// the label says; these tools talk only to Toolest's own server, or to an address the user types.
// What a tool needs from the device, said before it is opened (library badge, Settings › İzinler ve cihaz
// desteği). need: the tool's main job needs it; opt: it adds something (GPS button, tilt to flip…).
export const NEEDS = {
  cam: { need: ['05.05'], opt: ['05.01', '05.04'] },
  mic: { need: ['03.02', '03.05', '03.06'], opt: [] },
  gps: { need: ['02.09', '09.01'], opt: ['02.08', '09.03', '09.10', '11.02'] },
  motion: { need: ['02.03', '02.06', '02.10', '02.11', '07.12'], opt: ['01.13', '10.07', '09.06', '11.02'] },
  battery: { need: [], opt: ['07.13'] },
};
const needsOf = id => Object.entries(NEEDS).flatMap(([k, v]) => v.need.includes(id) ? [{ cap: k, need: true }] : v.opt.includes(id) ? [{ cap: k, need: false }] : []);
export const NEEDS_NET = { '07.04': 'Gecikme ölçümü için internet' };

// What a tool is for, in the words people search with ("yol", "mutfak", "mikrofon"…): search words only.
const USE = {
  '01.01': 'koşu yarış antrenman', '01.02': 'mutfak alarm hatırlatıcı', '01.03': 'pomodoro verimlilik', '01.11': 'spor koşu',
  '01.13': 'mutfak çay', '01.14': 'mutfak yemek alarm', '01.07': 'namaz ezan vakit', '01.08': 'kaç gün takvim',
  '02.01': 'uzunluk boy ölçü', '02.03': 'raf tablo düzlük rampa yokuş açı', '02.05': 'kamera uzunluk metre',
  '02.06': 'yön harita', '02.09': 'yol araba bisiklet koşu km yol yürüyüş koşu bisiklet', '02.08': 'dağ yükseklik hava',
  '03.02': 'mikrofon gürültü ölçüm ses ölçer', '03.05': 'mikrofon müzik keman ukulele', '03.06': 'mikrofon ses kaydı',
  '03.04': 'müzik ritim', '03.11': 'müzik ritim', '03.03': 'müzik test',
  '03.08': 'uyku bebek odak',
  '04.06': 'uzunluk ağırlık kilo sıcaklık metrekare hız', '04.11': 'metrekare arsa oda', '04.03': 'para fiyat fatura',
  '05.05': 'kamera küçük yazı kamera makyaj', '05.06': 'ışık karanlık ışık karanlık gece gözlem',
  '05.08': 'fotoğraf küçült fotoğraf boyutlandır exif temizle metadata konum sil',
  '06.11': 'oyun', '06.01': 'oyun oyun karar', '06.03': 'karar seçim çekiliş', '06.09': 'güvenlik oluştur üret',
  '08.01': 'not al yaz çizim çiz kroki eskiz kalem', '08.11': 'oku sesli', '09.03': 'yol uzaklık km', '09.06': 'namaz yön',
  '09.01': 'konum nerede konum gönder', '11.02': 'gökyüzü harita gece',
  '13.01': 'say', '13.13': 'tespih namaz', '13.04': 'alışveriş listesi yapılacaklar market adet birim',
  '14.01': 'eğlence mola zeka', '14.02': 'eğlence mola refleks', '14.03': 'eğlence mola refleks',
  '14.04': 'eğlence mola refleks', '14.05': 'eğlence mola zamanlama', '14.06': 'eğlence mola hafıza zeka çocuk',
  '05.04': 'kamera tara okut karekod',
};

// A tool's category comes from its id's first two digits. Ids never change (layouts and saved data use them):
// when categories are merged, the old code points at the one it joined (12 Gezegenler → 11 Astronomi).
const SYS_ALIAS = { '12': '11' };
const TOOL_SYS = { '06.11': '14', '10.05': '14',};   // a tool moved to another category keeps its id
const sysIndexOf = id => { const c = TOOL_SYS[id] || id.slice(0, 2); return SYSTEMS.findIndex(s => s.code === (SYS_ALIAS[c] || c)); };
if(english)for(const system of SYSTEMS)system.name=system.en;
export const TOOLS = RAW.map(([id, tr, en, kw]) => {
  const sysIndex = sysIndexOf(id), sys = SYSTEMS[sysIndex];
  if (sys.key === 'sky') kw += ' gökyüzü gezegenler gezegen uzay sky planets';
  return { id, name: english?en:tr, en, blurb: BLURB[id] || sys.desc, sys, sysIndex, net: NEEDS_NET[id] || null, needs: needsOf(id), keywords: `${tr} ${en} ${kw} ${USE[id] || ''} ${sys.name} ${sys.en}${NEEDS_NET[id] ? ' internet çevrimiçi online' : ''}` };
});

// Retired ids (merged in 1.0.36) → [the tool that took them over, the tab it opens on]. Old layouts, recents and links follow it.
export const MERGED = {
  '07.01': ['07.13', 'bat'], '07.02': ['07.13', 'store'], '07.03': ['07.13', 'hw'], '02.04': ['02.03', null], '02.07': ['02.08', 'gps'],
  '03.09': ['03.08', 'pink'], '04.02': ['04.01', 'sci'], '04.04': ['04.03', 'disc'], '04.05': ['04.03', 'kdv'],
  '06.02': ['06.01', 'coin'],
  '06.04': ['06.01', 'num'],
  '05.07': ['05.06', 'screen'],
  '12.11': ['05.06', 'red'],
  '10.12': ['12.08', 'scale'],
  '11.12': ['12.08', 'ly'],
  '12.07': ['12.08', 'light'],
  '05.03': ['05.04', 'read'],
  '07.09': ['07.10', 'touch'],
  '07.11': ['07.10', 'pixel'],
  '06.06': ['06.09', 'name'],
  '08.09': ['08.08', 'text'],
  '08.10': ['08.08', 'text'],
  '04.09': ['08.08', 'base'],
  '08.03': ['08.02', null],
  '08.06': ['08.04', null],
  '08.07': ['08.04', null],
  '10.10': ['13.01', null],
  '06.07': ['06.03', 'lots'],
  '06.08': ['06.03', 'teams'],
  '06.12': ['06.03', 'order'],
  '05.02': ['05.01', 'conv'],
  '05.10': ['05.01', 'pal'],
  '05.11': ['05.01', 'con'],
  '13.10': ['05.01', 'grad'],
  '06.05': ['05.01', 'rand'],
  '05.09': ['05.08', 'edit'],
  '13.11': ['05.08', 'ratio'],
  '05.12': ['05.05', 'user'],
  '09.02': ['09.01', 'conv'],
  '09.12': ['09.01', 'share'],
  '06.10': ['09.01', 'rand'],
  '09.11': ['02.09', 'route'],
  '07.05': ['07.04', null],
  '07.06': ['07.04', null],
  '09.07': ['09.04', 'now'],
  '09.08': ['09.04', 'shadow'],
  '09.09': ['09.04', 'day'],
  '11.08': ['09.04', 'twi'],
  '11.01': ['09.05', 'cal'],
  '11.05': ['09.05', 'rise'],
  '11.06': ['09.05', 'light'],
  '11.07': ['09.05', 'dates'],
  '12.02': ['12.01', 'scale'],
  '12.12': ['12.01', 'cards'],
  '12.06': ['12.01', 'grav'],
  '11.03': ['11.02', 'const'],
  '11.04': ['11.02', 'planets'],
  '11.09': ['11.02', 'coords'],
  '11.10': ['11.02', 'time'],
  '11.11': ['11.02', 'mw'],
  '12.10': ['12.09', 'plan'],
  '10.03': ['10.13', 'grav'],
  '12.04': ['10.13', 'orbit'],
  '12.05': ['10.13', 'escape'],
  '03.01': ['03.02', 'level'],
  '03.07': ['03.02', 'wave'],
  '03.12': ['03.02', 'gram'],
};
// A merged tool opened from a search opens on the tab the words asked for ("kdv" → Ticari hesaplayıcı › KDV).
const TAB_WORDS = {
  '03.02': [['desibel db dba seviye gurultu leq sound level', 'level'], ['spektrum spectrum frekans fft hz', 'spec'], ['osiloskop oscilloscope dalga wave', 'wave'], ['spektrogram spectrogram', 'gram'], ['ses', 'level']],
  '04.13': [['elektrik ohm akim gerilim volt amper watt guc direnc kablo kesit fatura kwh tuketim', 'elec'], ['olcek cizim mimari harita kagit', 'scale'], ['agirlik malzeme profil demir celik boru kutu lama sac ipe hea npu upn kg', 'mass']],
  '13.14': [['tara tarayici scanner belge kamera perspektif dokuman', 'scan'], ['gorsel resim foto fotograf jpg png goruntu', 'img'], ['birlestir merge', 'join'], ['ayir bol sayfa ayikla cikar sil dondur split', 'pages']],
  '04.03': [['yakit benzin mazot dizel lpg seyahat yolculuk yol masrafi tuketim sarj elektrikli', 'fuel'], ['kdv vat vergi tax', 'kdv'], ['indirim discount sale', 'disc'], ['kar marj profit margin', 'profit'], ['degisim artis azalis', 'chg'], ['yuzde percent oran', 'pct']],
  '03.08': [['pembe pink', 'pink'], ['kahverengi brown', 'brown'], ['mavi blue', 'blue'], ['mor violet', 'violet'], ['beyaz white', 'white']],
  '07.13': [['batarya pil sarj battery', 'bat'], ['depolama storage', 'store'], ['bellek ram memory', 'mem'], ['islemci cpu performans', 'perf'], ['donanim bilgi ekran gpu', 'hw']],
  '02.08': [['gps rakimolcer', 'gps']],
  '04.01': [['bilimsel scientific sin cos log', 'sci']],
  '06.01': [['yazi tura para coin', 'coin'], ['sayi number', 'num'], ['zar dice tavla', 'dice']],
  '05.06': [['ekran isigi lamba screen', 'screen'], ['kirmizi gece gorus red night', 'red'], ['fener flas torch', 'torch']],
  '12.08': [['evren olcegi scale atom', 'scale'], ['isik yili parsek light year', 'ly'], ['isik seyahat suresi isik hizi travel', 'light'], ['mesafe uzaklik distance', 'dist']],
  '05.04': [['okuyucu okut tara scan reader barkod', 'read'], ['gecmis history', 'hist'], ['uretici olustur generator', 'make']],
  '07.10': [['dokunmatik touch', 'touch'], ['piksel pixel olu takili', 'pixel'], ['renk color ton', 'color']],
  '06.09': [['isim ad soyad name', 'name'], ['parola sifre password', 'pw']],
  '08.08': [['sayi tabani taban radix base', 'base'], ['mors morse base64 ascii unicode', 'text']],
  '06.03': [['kura cekilis cekilisi kazanan', 'lots'], ['takim takimlar', 'teams'], ['karistir karistirici sirala sira shuffle', 'order']],
  '05.01': [['rgb hex hsl cmyk donusturucu', 'conv'], ['palet paleti uyum', 'pal'], ['kontrast wcag erisilebilirlik', 'con'], ['gradyan gradient', 'grad'], ['rastgele', 'rand']],
  '13.07': [['csv cevir donustur', 'convert']],
  '13.04': [['alisveris market adet birim', 'shop'], ['kontrol yapilacak', 'check']],
  '08.01': [['cizim ciz kroki eskiz kalem', 'draw']],
  '05.08': [['exif metadata konum temizle sil', 'exif'], ['oran en-boy aspect ratio', 'ratio']],
  '05.05': [['ayna selfie on kamera makyaj', 'user']],
  '09.01': [['donusturucu dms utm bicim', 'conv'], ['paylas paylasimi qr', 'share'], ['rastgele', 'rand']],
  '02.09': [['rota track gpx', 'route']],
  '09.04': [['aci yukseklik azimut', 'now'], ['golge', 'shadow'], ['gun uzunlugu isigi', 'day'], ['alacakaranlik', 'twi']],
  '09.05': [['takvim', 'cal'], ['dogus batis', 'rise'], ['aydinlanma', 'light'], ['dolunay yeniay yeni', 'dates'], ['hicri kandil bayram ramazan', 'hijri']],
  '12.01': [['olcek boyut', 'scale'], ['bilgi kart', 'cards'], ['yercekimi agirlik', 'grav']],
  '11.02': [['takimyildiz', 'const'], ['gezegen', 'planets'], ['koordinat ra dec', 'coords'], ['zaman makinesi', 'time'], ['samanyolu galaksi', 'mw']],
  '12.09': [['meteor', 'meteor'], ['gozlem planlayici gece', 'plan']],
  '10.13': [['serbest yercekimi n-body', 'grav'], ['yorunge simulatoru kepler', 'orbit'], ['kacis roket', 'escape']],
};
export function tabFor(id, q) {
  const rows = TAB_WORDS[id]; if (!rows || !q) return null;
  const hit = taskMatch(fold(q));
  if (hit?.id === id && hit.tab) return hit.tab;
  const ws = fold(q).split(/[^a-z0-9]+/).filter(w => w.length >= 2);
  for (const [keys, tab] of rows) if (ws.some(w => keys.split(' ').some(k => (k.startsWith(w) && w.length >= Math.min(3, k.length)) || (w.startsWith(k) && k.length >= 3)))) return tab;
  return null;
}

export const toolById = Object.fromEntries(TOOLS.map(t => [t.id, t]));

const fold = s => s.toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u');
const IDX = TOOLS.map(t => { const name = fold(t.name), hay = fold([t.keywords, t.id, ...(TAB_WORDS[t.id] || []).map(([keys]) => keys)].join(' ')); return { t, name, hay, words: [...new Set(hay.split(/[^a-z0-9.]+/).filter(Boolean))] }; });

// edit distance with swapped neighbours (optimal string alignment), stopping early past `max`
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < lo) lo = v;
    }
    if (lo > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
// a word typed with a slip still finds the tool ("pusla" → Pusula, "kronomtre" → Kronometre)
const near = (w, words) => {
  const k = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0; if (!k) return false;
  return words.some(x => dist(w, x, k) <= k || (x.length > w.length && dist(w, x.slice(0, w.length), k) <= k));
};

// Match independent Turkish word stems in any order. Require both concepts
// for a shortcut so a generic query like "PDF" keeps all matching tools.
const TASKS = [
  ['01.08',null,'date dates','between difference days'],
  ['04.03','disc','discount sale','calculate price percent how'],
  ['05.08','exif','remove erase strip clear','exif metadata geotag location gps'],
  ['04.13','scale','drawing map plan','scale ratio'],
  ['13.14','img','pdf','image photo picture jpg png'],
  ['13.14','join','pdf','merge combine join'],
  ['13.14','scan','scan','document pdf'],
  ['13.14','pages','pdf','edit rotate split reorder'],
  ['06.03','teams','team','split divide people groups create'],
  ['05.04','make','qr','create make generate'],
  ['05.04','read','qr','read scan'],
  ['07.04',null,'speed hiz','internet download test wifi'],
  ['04.03','kdv','vat','calculate add remove'],
  ['01.04',null,'time','difference zone'],
  ['03.06',null,'record','audio voice sound'],
  ['09.05','phase','ay moon','evre phase'],
  ['09.04','rise','gun gunes sun','dogum dogus batim batis rise set'],
  ['01.04',null,'saat zaman time','fark dilim difference zone'],
  ['04.06',null,'santim santimetre cm','inc inch'],
  ['03.06',null,'ses audio','kaydet kaydi record'],
  ['04.03','disc','indirim iskonto','kadar hesap fiyat yuzde'],
  ['04.13','scale','cizim plan harita','olcek olceg'],
  ['06.03','teams','kisi grup ekip ayir bol','takim'],
  ['04.13','mass','profil malzeme boru celik','agirlik agirlig kilo hesap'],
  ['13.14','img','pdf','resim resm fotograf gorsel'],
  ['13.14','join','pdf','birlestir topla'],
  ['13.14','pages','pdf','ayir bol sayfa dondur'],
  ['13.14','img','pdf','foto resim resm gorsel jpg png'],
  ['13.14','scan','belge dokuman pdf','tara'],
  ['05.08','exif','foto resim resm gorsel exif','konum metadata temizle sil'],
  ['05.04','read','qr karekod barkod','oku tara'],
  ['05.04','make','qr karekod','olustur yap uret'],
  ['04.03','fuel','yakit benzin mazot yol','masraf maliyet hesap harca tuket'],
  ['04.03','kdv','kdv','hesap dahil haric ekle cikar'],
  ['03.02','level','ses gurultu','olc seviye'],
  ['06.09','pw','sifre parola','yap olustur uret'],
  ['13.04','shop','alisveris market','liste'],
  ['08.01','draw','kroki cizim','ciz yap'],
  ['08.01','text','not','yaz al'],
  ['13.07','convert','csv','json'],
  ['01.08',null,'tarih','ara fark gun'],
  ['01.10',null,'gun','kaldi kalmis'],
].map(([id,tab,...groups]) => ({id,tab,groups:groups.map(g=>g.split(' '))}));
function taskMatch(q) {
  const words = q.match(/[a-z0-9]+/g) || [];
  if(/^(sunrise|sunset|sunrise time|sunset time)$/.test(q))return {id:'09.04',tab:'rise',fuzzy:false};
  if(/^(speedometer|measure speed|gps speed)$/.test(q))return {id:'02.09',fuzzy:false};
  if(/\bdiscount\b/.test(q) && /\d/.test(q))return {id:'04.03',tab:'disc',fuzzy:false};
  if(/^(sarj|pil|batarya|sarj durumu|pil durumu)$/.test(q))return {id:'07.13',tab:'bat',fuzzy:false};
  if(/^(hiz olc|hizimi olc|hiz olcer|hizolcer|hiz olcumu)$/.test(q))return {id:'02.09',fuzzy:false};
  if(q==='tara')return {id:'13.14',tab:'scan',fuzzy:false};
  if (words.length < 2) return;
  for (const fuzzy of [false,true]) {
    for (const {id,tab,groups} of TASKS) {
      const matches = (w,group) => group.some(k => w === k ||
        (k.length >= 3 && w.startsWith(k)) ||
        (fuzzy && k.length >= 5 && dist(w,k,1) <= 1));
      if (words.some((w,i) => matches(w,groups[0]) &&
          words.some((v,j) => j !== i && matches(v,groups[1])))) return {id,tab,fuzzy};
    }
  }
}

// Returns the matching tools, best first. Exact (accent-free) matches win; only when there are none are
// near matches given, and the list is then marked .fuzzy so the screen can say so.
export function search(q, available) {
  q = fold(q.trim());
  if (!q) return [];
  const words = q.split(/\s+/), pool = IDX.filter(x => available.has(x.t.id));
  // the start of the name counts most, then the start of a word in it, a whole keyword, a keyword's start
  const exact = pool.map(x => {
    let score = x.name === q ? 5 : 0;
    if(['oyun','oyunlar','games','game'].includes(q) && x.t.id.startsWith('14.'))return {t:x.t,score:30};
    const nw = x.name.split(/\s+/);
    for (const w of words) {
      if (!x.hay.includes(w)) return null;
      score += x.name.startsWith(w) ? 5 : nw.some(n => n.startsWith(w)) ? 4 : x.words.includes(w) ? 3 : x.words.some(n => n.startsWith(w)) ? 2 : x.name.includes(w) ? 1.5 : 1;
    }
    return { t: x.t, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  const hit = taskMatch(q);
  if (hit && available.has(hit.id) && !exact.some(x => fold(x.t.name) === q) && (!hit.fuzzy || !exact.length)) {
    return [{...toolById[hit.id],score:100,fuzzy:hit.fuzzy}, ...exact.filter(x => x.t.id !== hit.id).map(({t,score}) => ({...t,score}))];
  }
  if (exact.length) return exact.map(({t, score}) => ({ ...t, score }));
  const fuzzy = pool.filter(x => words.every(w => x.hay.includes(w) || near(w, x.words)))
    .map(x => ({ t: x.t, score: words.reduce((s, w) => s + (near(w, fold(x.t.name).split(/\s+/)) ? 2 : 1), 0) }))
    .sort((a, b) => b.score - a.score);
  return fuzzy.map(({t, score}) => ({ ...t, score, fuzzy: true }));
}
// Enter opens the first result only when it is a clear winner, never a guess among many.
export function clearWinner(r) {
  if (!r.length || r[0].fuzzy) return null;
  if (r.length === 1) return r[0];
  return r[0].score >= 5 && r[0].score >= r[1].score + 3 ? r[0] : null;
}
