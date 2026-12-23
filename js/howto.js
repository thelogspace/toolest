// How to use each tool: shown on a cube's “?” and at the top of the tool's ⓘ sheet (main.js howtoBlock).
// { steps: [...], tips: [...] } or, for hubs, { parts: [[tab, steps, tips], ...] }. Update it with the tool:
// a new control, tab or gesture belongs here too. Technical notes (method, accuracy, sources) stay in the
// tool's own help (p.note), which the ⓘ sheet shows under “Notlar”.
// Tools that show the standard measurement line (ui.js measInfo); their how-to ends with a note about it.
export const MEASURED = new Set(['02.01', '02.02', '02.03', '02.05', '02.06', '02.08', '02.09', '02.10', '02.11', '02.12', '03.02', '03.05', '07.04', '07.12', '07.13', '03.11', '09.03', '09.10', '09.01', '09.06']);
export const HOWTO = {
  // ── Zaman ──────────────────────────────────────────────────────────────
  '01.01': { steps: [
    'Kadranı üstten değiştirebilirsin. Süre ve turlar korunur.',
    'Başlat’a dokun; süre saymaya başlar. Aynı düğme Durdur olur.',
    'Koşarken Tur’a dokun: o anki tur kaydedilir ve aşağıdaki listeye eklenir.',
    'Durdurduktan sonra Sıfırla ile süreyi ve turları sil.',
  ], tips: [
    'Kadranda turuncu ibre dakikayı, parlak nokta saniyeyi gösterir; içteki yay o anki turdur.',
    'Listede yeşil önceki turdan hızlı, kırmızı yavaş demektir.',
    'Klavyede Boşluk başlatır/durdurur, L tur alır, R sıfırlar. Uygulamayı kapatsan da süre doğru saymaya devam eder.',
  ] },
  '01.02': { steps: [
    'Kadranı parmağınla çevir: her tık 5 saniye, tam tur 5 dakika ekler.',
    'İstersen hazır sürelerden birine (1–60 dk) dokun.',
    'Başlat’a dokun; süre bitince alarm çalar ve titreşir.',
  ], tips: [
    'Ortadaki sayıya çift dokunup süreyi saniyesiyle yazabilirsin.',
    'Bildirim izni verirsen uygulama arka plandayken de haber verir.',
  ] },
  '01.03': { steps: [
    'Kadranı çevirerek odak süresini seç (varsayılan 25 dk).',
    'Başlat’a dokun. Süre bitince mola başlar; molanın sonunda yeniden odak.',
    'Atla bulunduğun aşamayı geçer, Sıfırla döngüyü baştan alır.',
  ], tips: [
    'Kısa mola, uzun mola ve uzun molanın kaç odakta bir geleceği aşağıdan ayarlanır.',
    'Üstteki noktalar bu döngüde tamamladığın odakları gösterir; molada renk yeşile döner.',
    '“Sonraki aşamayı otomatik başlat” kapalıysa her aşamayı sen başlatırsın.',
  ] },
  '01.04': { steps: [
    '“Saat dilimi ekle”ye dokun ve bir şehir ya da ülke seç.',
    'Her satır o yerin saatini ve senin saatine göre farkını gösterir.',
    'Bir satırı kaldırmak için yanındaki Kaldır’a dokun.',
  ], tips: [
    'Yaz saati geçişleri otomatik hesaplanır; internet gerekmez.',
  ] },
  '01.05': { steps: [
    'Üstten Klasik, Fildişi, Sade veya Spor kadranını seç. Saat son seçimini hatırlar.',
    'Akıcı modda saniye ibresi kesintisiz ilerler. Tık tık modunda saniyede bir atlar. Seçimin canlı saat kartlarına da uygulanır.',
  ], tips: [
    'Ana ekrandaki kartta saat büyük görünür; tarih kadranın içinde ya da yanında yazar.',
  ] },
  '01.06': { steps: [
    'Saat dönen paletlerle gösterilir; her değişimde palet çevrilir.',
    '24 saat ve Saniye anahtarlarıyla görünümü seç.',
  ], tips: [
    'Kartta saat ve dakika görünür. Yatay kartta saniyeleri de gösterebilirsin.',
    'Masaüstü ya da şarjdaki telefon için tam ekran saat olarak kullanabilirsin.',
  ] },
  '01.07': { steps: [
    'Konum seç’e dokunup şehrini seç ya da konumunu kullan.',
    'Üstte sıradaki vakte kalan süre, altında günün tüm vakitleri yazar.',
    'Başka bir günün vakitleri için Tarih’i değiştir.',
  ], tips: [
    'Hesap yöntemi varsayılan olarak Diyanet’tir; yurt dışındaysan oradaki yöntemi seçebilirsin.',
    'Vakitler cihazda hesaplanır, internet gerekmez.',
  ] },
  '01.08': { steps: [
    'Başlangıç ve Bitiş tarihlerini seç.',
    'Aradaki fark takvim farkı (yıl, ay, gün), toplam gün, hafta ve saat olarak hemen hesaplanır.',
  ], tips: [
    'İş günü (Pzt–Cum) sayısı da yazılır; “Bitiş gününü dahil et” ile son günü de say.',
  ] },
  '01.09': { steps: [
    'Doğum tarihini gir.',
    'Yaşın yıl, ay ve gün olarak; ayrıca yaşanan gün ve yaklaşık saat olarak görünür.',
  ], tips: [
    'Sonraki doğum gününe kalan süre ve doğduğun günün adı da yazılır.',
  ] },
  '01.10': { steps: [
    'Yeni etkinlik bölümünde etkinliğin adını ve tarih-saatini gir, ekle.',
    'Her etkinlik için kalan gün, saat ve dakika canlı sayılır.',
    'Geçmiş ya da gereksiz bir etkinliği Sil ile kaldır.',
  ], tips: [
    'Etkinlikler bu cihazda saklanır; uygulamayı kapatıp açsan da kaybolmaz.',
  ] },
  '01.11': { steps: [
    'Hazırlık, Çalışma, Dinlenme sürelerini ve Tur sayısını ayarla.',
    'Başlat’a dokun; aşamalar sırayla akar ve ekran rengi aşamaya göre değişir.',
    'Duraklatıp devam edebilir ya da baştan alabilirsin.',
  ], tips: [
    'Aşama bitmeden son 3 saniyede kısa bip, aşama değişince uzun bip çalar.',
    'Ekranı açık tut; sistem arka planda sesi kısabilir.',
  ] },
  '01.12': { steps: [
    'Üstte şu anın Unix zaman damgası canlı akar; Kopyala ile al.',
    'Bir zaman damgası yapıştırırsan karşılığı olan tarih ve saat görünür.',
    'Tarih → damga bölümünde tarih seçerek damgasını bul.',
  ], tips: [
    'Saniye ve milisaniye cinsinden damgalar otomatik ayırt edilir.',
  ] },
  '01.13': { steps: [
    'Hazır sürelerden birini seç (1 dk – 1 sa) ya da süreyi kaydırarak ayarla.',
    'Başlat’a dokun; kum akmaya başlar. Süre bitince alarm çalar.',
    'Çevir ile kum saatini ters çevirip yeniden başlat.',
  ], tips: [
    '“Kum telefonun eğimine göre aksın” açıkken telefonu yan yatırınca kum durur, ters çevirince öbür tarafa akar.',
    'Her kum tanesi ayrı ayrı canlandırılır; süre yine de saniyesi saniyesine doğrudur.',
  ] },
  '01.14': { steps: [
    'Süre ekle ile hazır bir süre seç veya dakika gir. İstersen zamanlayıcıya ad ver.',
    'Hemen başlat veya Listeye ekle. İki veya daha fazla süre için Tümünü başlat ve Tümünü duraklat seçeneklerini kullan.',
    'Kutunun adına dokunup değiştirebilirsin (ör. “Makarna”).',
    'Kutunun üzerine dokunarak duraklat veya devam et. ••• menüsünden renk ve ses seçebilir, sıfırlayabilir veya silebilirsin.',
  ], tips: [
    'Her zamanlayıcı ayrı çalışır; uygulama kapalıyken de süresi dolunca bildirim gelir.',
  ] },

  // ── Ölçüm ─────────────────────────────────────────────────────────────
  '02.01': { steps: [
    'Cetvel sekmesinde ekran kenarına bir nesne koy ve santim ya da inç olarak oku.',
    'İlk kullanımda Ayar sekmesine geç: telefon modelini seç ya da banka kartını ekrandaki çerçeveye hizala.',
    'Daha uzun ölçüm için Tam ekran’a dokun.',
  ], tips: [
    'Sistem ekranın gerçek boyutunu bildirmez; ayar yapılmadan ölçüm yaklaşıktır.',
    'Ayar bu cihazda saklanır, bir kez yapman yeter.',
  ] },
  '02.02': { steps: [
    'Nesneyi ekranın üstüne koy.',
    'İki kolun uçlarını sürükleyerek nesnenin kenarlarına hizala.',
    'Aradaki açı ortada derece olarak yazar.',
  ], tips: [
    'Küçük ayarlar için kolun ucunu yavaşça sürükle; değer anında güncellenir.',
  ] },
  '02.03': { steps: [
    'Telefonu ölçmek istediğin yüzeye koy.',
    'Sırtüstü yatırırsan Yüzey modu: kabarcık yüksek tarafa kaçar.',
    'Uzun ya da kısa kenarının üstüne dik koyarsan Kenar modu: tüp alttaki kenarın eğimini gösterir.',
    'Kabarcık ortalanıp yeşile dönünce yüzey düzdür.',
  ], tips: [
    'Birimi derece, % eğim ya da mm/m olarak seçebilirsin.',
    '“Kalibre et”: aynı yerde iki ölçüm al, arada telefonu 180° çevir. Kamera çıkıntısının etkisini siler.',
    '“Referans al” iki yüzeyin birbirine paralel olup olmadığını ölçer.',
  ] },
  '02.05': { steps: [
    '“Artırılmış gerçeklikle ölç”e dokun ve kamera izni ver.',
    'Telefonu yavaşça gezdir; yüzey bulununca ekrana dokunarak ilk noktayı koy.',
    'İkinci noktaya dokun; aradaki mesafe yazılır.',
  ], tips: [
    'Bu araç ARCore destekli Android telefonlarda çalışır.',
    'İyi ışık ve desenli yüzeyler doğruluğu artırır; parlak, düz renkli yüzeylerde sapma olur.',
  ] },
  '02.06': { steps: [
    'Telefonu yere paralel tut.',
    'Mavi uç kuzeyi gösterir; üstte yön derece ve harfle yazar.',
    'iPhone’da ilk açılışta sensör izni istenir; izin ver.',
  ], tips: [
    'Pusula sapıyorsa telefonla havada birkaç kez “8” çiz.',
    'Metal masalardan, mıknatıslı kılıflardan ve hoparlörlerden uzak tut.',
  ] },
  '02.08': { steps: [
    'GPS rakımı sekmesinde konum izni ver; yüksekliğin GPS’ten okunur.',
    'Basınçtan sekmesinde bir barometreden okuduğun basıncı yaz; tahmini rakım hesaplanır.',
    'Daha doğru sonuç için deniz seviyesi basıncını (hava raporundaki QNH) ve sıcaklığı da gir.',
  ], tips: [
    'Telefonun basınç sensörü uygulamalara açık değil; bu yüzden basıncı elle girersin.',
    'Birimi hPa, mmHg, inHg ya da kPa olarak seçebilirsin.',
  ] },
  '02.09': { steps: [
    'Başlat’a dokun ve konum izni ver; kayıt başlar.',
    'Hız sekmesinde anlık, ortalama ve en yüksek hızı; süreyi ve mesafeyi görürsün.',
    'Rota sekmesinde yürüdüğün yol çizilir.',
    'Bitince durdur; GPX indir ile rotayı dosya olarak kaydet.',
  ], tips: [
    'Hız birimini km/sa, mph, m/s ya da knot seçebilirsin.',
    'Açık havada GPS daha doğrudur; ekran kapanırsa sistem konumu durdurabilir.',
  ] },
  '02.10': { steps: [
    'Telefonu hareket ettir; üç eksendeki ivme canlı çizilir.',
    'Doğrusal (yerçekimsiz) yalnızca senin hareketini, Yerçekimi dahil toplam ivmeyi gösterir.',
    'En büyük sarsıntı tepe değerde saklanır; Tepeyi sıfırla ile temizle.',
  ], tips: [
    'Sarsıntıyı ölçmek için telefonu yüzeye bırak ve dokunma.',
  ] },
  '02.11': { steps: [
    'Telefonu eğ: yapay ufuk öne-arkaya (yunuslama) ve sağa-sola (yatış) eğimi gösterir.',
    'Altta yön, yunuslama ve yatış derece olarak yazar.',
    'Grafik üç eksendeki dönüş hızını (°/s) çizer.',
  ], tips: [
    'Sıfırla o anki duruşu düz kabul eder; bir yüzeye göre eğimi ölçmek için kullan. Mutlak gerçek açılara döner.',
    'Ana ekrandaki kartta ufuk canlı görünür.',
  ] },
  '02.12': { steps: [
    'Canlı ölçüm için telefonu gezdir; manyetik alan µT olarak yazar.',
    'Bir mıknatısa ya da kabloya yaklaştırınca değer yükselir.',
    'Konum seç ile o yerdeki Dünya manyetik alanını ve pusula sapmasını gör.',
  ], tips: [
    'Duvardaki kabloyu ya da metal profili bulmak için telefonu duvar boyunca yavaşça kaydır.',
  ] },

  // ── Ses ───────────────────────────────────────────────────────────────
  '03.02': { parts: [
    [null, [
      'Mikrofonu aç’a dokun ve izin ver. Tek mikrofon dört görünümü birden besler; görünüm değiştirmek ölçümü kesmez.',
      'Üstte her görünümde ses düzeyi (dB) ve en güçlü frekans ile notası yazar.',
    ], ['Dondur tüm göstergeleri o anda sabitler; Sürdür ile devam et.']],
    ['Seviye', [
      'Çubuk anlık düzeyi, beyaz çizgi en yükseği gösterir; altta son 60 saniye çizilir.',
      'dB(A) kulağın duyduğuna yakın ölçer (gürültü ölçümü için), dB(Z) ağırlıksızdır. Hızlı ya da Yavaş zaman sabitini seç.',
      'Leq ölçüm süresince ortalama, En düşük ve En yüksek değerleri gösterir; Sıfırla ile baştan al.',
    ], ['Telefon mikrofonu kalibre değildir. Elinde bir ses ölçer varsa aynı sesi ölçüp Ofset’i − ve + ile eşitle; ayar saklanır.', 'Kırmızı kesikli çizgi 85 dB: uzun süre bu düzeyin üstünde kalmak işitmeye zarar verebilir.']],
    ['Spektrum', [
      'Sesin frekans dağılımı çizilir; en güçlü tepe beyaz noktayla işaretlenir.',
      'Tepe tut açıkken her frekansta ulaşılan en yüksek düzey ince çizgiyle kalır.',
    ], ['Islık, diyapazon ya da tek nota en net sonucu verir.']],
    ['Dalga', [
      'Islık çal ya da bir nota söyle; dalga biçimi ekranda durur.',
      'Pencere’yi − ve + ile değiştirerek daha kısa ya da uzun bir zaman dilimini gör.',
    ], ['Tetik açıkken dalga sabit durur; kapatırsan serbest akar. Kazanç otomatik ayarlanır.']],
    ['Spektrogram', [
      'Ses sağdan sola akan renkli bir harita olarak çizilir: altta pes, üstte tiz sesler.',
      'Parlak bölgeler o frekansta enerjinin çok olduğunu gösterir; Temizle ile sil.',
    ], ['Diğer görünümlerdeyken de kayıt sürer; geri döndüğünde son saniyeleri görürsün.']],
  ] },
  '03.03': { steps: [
    'Kadranı çevirerek frekansı seç ya da Hassas frekans’a sayıyı yaz.',
    'Dalga biçimini seç: Sinüs, Kare, Üçgen ya da Testere.',
    'Çal’a dokun; ses seviyesini kaydırıcıyla ayarla.',
  ], tips: [
    'Hazır değerler: A4 440 Hz, 1 kHz, 50 Hz… tek dokunuşla.',
    'Yüksek frekans ve yüksek ses hoparlöre ve kulağa zarar verebilir; düşük başla.',
  ] },
  '03.04': { steps: [
    'Kadranı çevirerek tempoyu (BPM) seç.',
    'Ölçüyü seç: 2/4, 3/4, 4/4 ya da 6/8.',
    'Başlat’a dokun; ilk vuruş vurgulu çalar.',
  ], tips: [
    'Tap tempo’ya şarkıyla birlikte birkaç kez dokunarak tempoyu ver.',
    'Klavyede Boşluk başlatır ve durdurur.',
  ] },
  '03.05': { steps: [
    'Mikrofonu aç’a dokun ve izin ver.',
    'Enstrümanını seç: Gitar, Bas, Ukulele, Yaylı, Bağlama ya da Kalimba. Altından akort düzenini seç.',
    'Bir teli tek başına çal; en yakın tel otomatik seçilir.',
    'İbre ortaya gelip yeşile dönene kadar burguyu çevir. Sol pes, sağ tiz demektir.',
  ], tips: [
    'Bir tele dokunursan referans sesi çalar ve yalnızca o teli dinler; yine dokununca otomatiğe döner.',
    'A4 değerine dokun: 440 ↔ 432 Hz. − ve + ile 1’er Hz değiştir.',
    'Listede olmayan enstrümanlar için Kromatik’i kullan.',
  ] },
  '03.06': { steps: [
    'Kaydı başlat’a dokun ve mikrofon izni ver.',
    'Durdur ile bitirince kayıt listeye eklenir.',
    'Listeden dinle, ⇩ ile indir.',
  ], tips: [
    'Kayıtlar yalnızca bu oturumda tutulur; araçtan çıkmadan önce sakla.',
  ] },
  '03.08': { steps: [
    'Gürültü rengini seç: Beyaz, Pembe, Kahverengi, Mavi ya da Mor.',
    'Çal’a dokun ve ses seviyesini ayarla.',
    'Uyku zamanlayıcısı ile 15, 30 ya da 60 dakika sonra kendiliğinden kapanmasını sağla.',
  ], tips: [
    'Uyku için genellikle pembe ya da kahverengi gürültü daha yumuşak gelir.',
    'Ses cihazda üretilir, internet gerekmez.',
  ] },
  '03.10': { steps: [
    'Kulaklığını tak.',
    '◀ Sol ve Sağ ▶ düğmeleriyle her kanalı ayrı dinle.',
    'Faz testinde Fazda sesi ortadan, Ters faz “içi boş” duyulur.',
  ], tips: [
    'Sesler ters taraftan geliyorsa kulaklığın ters takılı ya da kablosu hatalıdır.',
  ] },
  '03.11': { steps: [
    'Şarkının vuruşuna uyarak Dokun alanına art arda dokun.',
    'En az 3 dokunuştan sonra tempo BPM olarak yazar; dokundukça kesinleşir, kararlılık da gösterilir.',
    'Yeni şarkı için Sıfırla ya da 3 saniye bekle; ölçüm kendiliğinden baştan başlar.',
  ], tips: [
    'Klavyede Boşluk tuşu da vuruş sayılır.',
  ] },

  // ── Hesap ─────────────────────────────────────────────────────────────
  '04.01': { steps: [
    'Tuşlarla işlemini yaz; üstteki ekranda yanıp sönen imleçle görünür.',
    '= ile sonucu al. Sonuç “Geçmiş” panelinde saklanır.',
    'Bilimsel sekmesine geçince trigonometri, üs, kök ve logaritma tuşları açılır.',
  ], tips: [
    'Geçmişteki bir satıra dokunarak o sonucu yeniden kullan.',
    'Klavyeden de yazabilirsin; Enter = demek, Backspace siler.',
  ] },
  '04.03': { steps: [
    'Üstten hesap türünü seç: Yüzde, Değişim, İndirim, KDV, Kâr ya da Yakıt.',
    'Bilinen değerleri yaz; sonuç anında hesaplanır.',
  ], tips: [
    'İndirimde ek indirim, ilk indirimden sonra kalan tutara uygulanır.',
    'KDV oranı senin girişindir; güncel yasal oranı kontrol et.',
  ] },
  '04.06': { steps: [
    'Kategori seç: uzunluk, ağırlık, sıcaklık, hız…',
    'Değeri yaz ve birimini seç.',
    'Diğer tüm birimlerdeki karşılığı aşağıda listelenir.',
  ], tips: [
    'Bir sonuca dokunarak kopyala.',
  ] },
  '04.07': { steps: [
    'Doğru orantı ya da Ters orantı’yı seç.',
    'A, B ve C değerlerini gir; x hesaplanır.',
  ], tips: [
    'Doğru orantı: 3 kg 90 ₺ ise 5 kg kaç ₺? Ters orantı: 4 işçi 6 günde bitirirse 8 işçi kaç günde?',
  ] },
  '04.08': { steps: [
    'Birinci kesrin payını ve paydasını yaz.',
    'İşlemi seç: +, −, × ya da ÷.',
    'İkinci kesri yaz; sonuç sadeleştirilmiş, tam sayılı ve ondalık olarak görünür.',
  ] },
  '04.10': { steps: [
    'Şekli seç: Üçgen (3 kenar), Dik üçgen ya da Çember.',
    'Bilinen ölçüleri gir.',
    'Açılar, alan, çevre ve diğer değerler hesaplanır.',
  ] },
  '04.11': { steps: [
    'Şekil’den hesaplamak istediğin şekli seç (oda, silindir, küre…).',
    'Ölçüleri gir; alan ve hacim hesaplanır.',
  ], tips: [
    'Birimler girdinle aynıdır: cm girersen alan cm², hacim cm³ çıkar. Litre karşılığı da yazılır.',
  ] },
  '04.12': { steps: [
    'Denklem türünü seç: ax+b=0, ax²+bx+c=0, 2×2 sistem ya da f(x)=0.',
    'Katsayıları gir; kökler anında hesaplanır.',
    'İkinci derecede diskriminant (Δ) ve tepe noktası da yazılır.',
  ], tips: [
    'f(x)=0 modunda istediğin fonksiyonu yaz ve bir aralık ver; o aralıktaki kökler sayısal olarak bulunur.',
  ] },
  '04.13': { parts: [
    ['Elektrik', [
      'Ohm ve güç, Kablo kesiti ya da Tüketim’i seç.',
      'Ohm ve güçte bildiğin iki değeri yaz; diğerleri renkli olarak hesaplanır.',
      'Kablo kesitinde güç, gerilim ve uzunluğu gir; uygun kesit önerilir.',
    ], ['Tüketimde birim fiyatı faturandan yaz; aylık ve yıllık maliyet çıkar.']],
    ['Ölçek', [
      'Ne bulmak istediğini seç: Gerçeğe, Çizime, Ölçeği bul ya da Kâğıda.',
      'Ölçeği (1:50, 1:100…) ve birimi seç, ölçüyü yaz.',
    ]],
    ['Ağırlık', [
      'Malzemeyi (çelik, alüminyum…) ve profili (boru, levha, IPE…) seç.',
      'Ölçüleri, boyu ve adedi gir; toplam ağırlık hesaplanır.',
    ]],
  ] },

  // ── Görsel ────────────────────────────────────────────────────────────
  '05.01': { parts: [
    ['Seç', [
      'Rengi kare alandan ve ton şeridinden seç.',
      'Damlalık ile ekrandan, Kamera ile çevreden renk al.',
    ], ['Satırlara dokunarak HEX, RGB, HSL kodlarını kopyala. Seçtiğin renk tüm sekmelerde ortaktır.']],
    ['Dönüştür', ['RGB ya da HSL değerlerini yaz; diğer biçimler anında güncellenir.']],
    ['Palet', ['Uyum türünü seç: Analog, Tamamlayıcı, Üçlü, Dörtlü ya da Mono.', 'Bir renge dokunarak kodunu kopyala; CSS kopyala hepsini alır.']],
    ['Kontrast', ['Metin ve arka plan rengini seç.', 'Okunabilirlik oranı ve WCAG notu (AA, AAA) görünür.']],
    ['Gradyan', ['Doğrusal, Dairesel ya da Konik seç.', 'Renk durakları ekle, sil, konumlarını değiştir; CSS kodunu kopyala.']],
    ['Rastgele', ['Uyumlu, Tamamen rastgele ya da Pastel seç ve yeni renk üret.', 'Geçmiş’ten önceki renklere dön.']],
  ] },
  '05.04': { parts: [
    ['Okut', [
      'Kamera izni ver ve kodu çerçeveye getir; okunduğu an içerik açılır.',
      'Galeriden bir QR görüntüsü de seçebilirsin.',
    ], ['Bağlantılar otomatik açılmaz; önce adresi görür, sonra karar verirsin.']],
    ['Üret', [
      'Türü seç: Bağlantı, Wi-Fi, Kişi kartı, Konum, Telefon, E-posta ya da SMS.',
      'Bilgileri yaz; QR anında oluşur.',
      'Desen, renk ve logo ekleyebilirsin; PNG ya da SVG indir veya paylaş.',
    ], ['Logo eklediğinde H düzeyi otomatik seçilir. Diğer düzeyler için Gelişmiş bölümünü aç.']],
    ['Geçmiş', ['Okuttuğun kodlar burada listelenir; Aç ile yeniden gör, Sil ile kaldır.']],
  ] },
  '05.05': { steps: [
    'Kamerayı aç’a dokun ve izin ver.',
    'Arka kamera büyüteç, Ön kamera ayna olur.',
    'Kaydırıcıyla yakınlaştır; Dondur ile görüntüyü sabitle ve rahatça incele.',
  ], tips: [
    'Ön kamerada Halka ışık ile yüzünü ekran ışığıyla aydınlatabilirsin.',
  ] },
  '05.06': { parts: [
    ['Fener', [
      'Büyük düğmeye dokun; telefonun flaşı yanar.',
      'Sabit, Flaş ya da SOS modunu seç.',
    ], ['Telefon uygulamasında Fener kartına dokunarak ışığı açıp kapat. Ayarlar için basılı tut.', 'Android flaş için kamera izni isteyebilir. Görüntü alınmaz. Flaş yoksa Ekran ışığı seçebilirsin.']],
    ['Ekran ışığı', [
      'Işığı aç’a dokun; ekran tam ekran ışık olur.',
      'Parlaklığı ve renk sıcaklığını ayarlayarak sıcak ya da soğuk ışık elde et. Kapat ile çık.',
    ]],
    ['Kırmızı', [
      'Ekran koyu kırmızı olur; karanlığa alışmış gözü bozmaz.',
      'Çıkmak için ekrana dokun.',
    ], ['Gökyüzü gözleminde kullan; sistem parlaklığını da en aza indir.']],
  ] },
  '05.08': { parts: [
    ['EXIF temizle', [
      'JPEG, PNG veya WebP seç. Konum, kamera modeli ve tarih kayıtlarını incele.',
      'EXIF temizle ve indir ile yalnızca görüntüyü içeren yeni kopyayı al. Kaynak fotoğraf korunur.',
    ], ['Düzenle ile aynı fotoğrafı kullanabilirsin. Yeniden kodlama kaliteyi değiştirebilir.']],
    ['Düzenle', [
      'Görüntü seç’e dokun ya da dosyayı buraya sürükle.',
      'Genişlik ya da yükseklik yaz veya %25–%100 seç; Oranı koru açık kalsın.',
      'Biçimi (JPEG, WebP, PNG) ve kaliteyi seç; yeni dosya boyutu görünür.',
      'İndir ya da paylaş.',
    ], ['Görüntü cihazından çıkmaz; tüm işlem telefonda yapılır.']],
    ['En-boy oranı', [
      'Genişlik ve yüksekliği gir ya da hazır bir boyut seç (Full HD, A4, Hikâye…).',
      'Oranı koruyarak yeni boyutu hesaplamak için yeni genişliği ya da yüksekliği yaz.',
    ]],
  ] },

  // ── Rastgele ──────────────────────────────────────────────────────────
  '06.01': { parts: [
    ['Zar', ['Kaç zar atılacağını seç (1–5).', 'Zarlara dokun ya da parmağınla fiskele. Son atışlar altta listelenir.']],
    ['Yazı tura', ['Paraya dokun. Güneş yazı, ay tura anlamına gelir. Alt satır bu oturumdaki atışları gösterir.']],
    ['Sayı', ['En az ve en çok değeri, kaç sayı istediğini yaz.', 'Üret’e dokun.'], ['Tekrarsız açıkken aynı sayı iki kez çıkmaz.']],
  ] },
  '06.03': { parts: [
    ['Çark', [
      'Seçenekleri yaz; her biri çarkta bir dilim olur.',
      'Çarkı parmağınla savur ya da Çevir’e dokun.',
    ], ['Liste dört sekmede ortaktır: bir kez yaz, hepsinde kullan.', '“Kazananı listeden çıkar” açıksa seçilen dilim sonraki turda kaldırılır. Son iki seçenek korunur.']],
    ['Kura', ['Kaç kazanan çıkacağını − ve + ile seç.', 'Kurayı çek’e dokun.']],
    ['Takım', ['Kaç takım kurulacağını − ve + ile seç.', 'Takımları kur’a dokun; liste takımlara eşit bölünür.']],
    ['Sırala', ['Karıştır’a dokun; liste rastgele bir sıraya dizilir.', 'Kopyala ile sırayı al.']],
  ] },
  '06.09': { parts: [
    ['Parola', [
      'Karakter ya da Kelime (akılda kalır) türünü seç.',
      'Uzunluğu ve içereceği karakterleri (büyük, küçük harf, rakam, sembol) seç.',
      'Kopyala ile al; yenisi için Yeni’ye dokun. Gücü altta yazar.',
    ], ['Parolalar cihazda üretilir, hiçbir yere gönderilmez ve saklanmaz.']],
    ['İsim', ['Karışık, Kız ya da Erkek seç.', 'Üret’e dokun; bir isme dokunarak kopyala.']],
  ] },
  '06.11': { steps: [
    'Taş ✊, kâğıt ✋ ya da makas ✌️ seç.',
    'Telefon da aynı anda seçer; kazanan gösterilir.',
    'Sen ve cihaz için skor altta tutulur.',
  ] },

  // ── Cihaz ─────────────────────────────────────────────────────────────
  '07.04': { steps: [
    'Bağlantı türün ve çevrimiçi durumun üstte yazar.',
    'Testi başlat’a dokun: önce gecikme, sonra indirme hızı ölçülür.',
    'Gecikmeyi izle ile bağlantının dalgalanmasını ve kayıplarını sürekli takip et.',
  ], tips: [
    'Test yalnızca Toolest’in kendi sunucusuyla yapılır; başka bir yere veri gönderilmez.',
    'Mobil veride indirme testi birkaç on MB harcar.',
  ] },
  '07.07': { steps: [
    'Bağlantıyı alana yapıştır (Yapıştır düğmesi de var).',
    'Adres; protokol, alan adı, yol ve parametrelerine ayrılır.',
    'Temiz bağlantı, izleme parametreleri çıkarılmış hâlidir; kopyalayıp paylaş.',
  ], tips: [
    'Bağlantı açılmaz ve hiçbir yere gönderilmez.',
  ] },
  '07.08': { steps: [
    'Cihaz ara’ya dokun; yakındaki Bluetooth LE cihazların listesi açılır.',
    'Bir cihaz seç; Seçilen cihazlar altına eklenir. Destekliyorsa pil düzeyi ve üretici bilgisi okunur.',
  ], tips: [
    'Bluetooth taramasını her cihaz desteklemez.',
    'Klasik Bluetooth cihazları (bazı kulaklıklar) listede görünmeyebilir.',
  ] },
  '07.10': { parts: [
    ['Renk ve ton', [
      'Bir test seç; ekran tam ekran o desene geçer.',
      'Sonraki desen için ekrana dokun.',
    ], ['Koyu tonlar testinde 10 şeridin hepsini görebiliyorsan ekranın siyah ayrıntısı iyidir.']],
    ['Piksel', [
      'Tek renk ekranlarda takılı ya da ölü pikselleri ara.',
      'Takılı piksel onarıcı hızlı renk döngüsüyle takılı pikseli düzeltmeyi dener.',
    ]],
    ['Dokunmatik', [
      'Ekranın her yerine parmaklarınla çiz.',
      'Kopuk çizgiler dokunmatiğin algılamadığı bölgeleri gösterir. Temizle ile sil.',
    ]],
  ], },
  '07.12': { steps: [
    'Desteklenen özellikler listesi cihazında hangi sensör ve API’lerin bulunduğunu gösterir.',
    'Canlı değerler ivme, dönüş, yön ve konumu anlık gösterir.',
    'iPhone’da ilk açılışta hareket sensörü izni istenir.',
  ] },
  '07.13': { steps: [
    'Pil, donanım, depolama, bellek ve performans bilgilerini tek ekranda gör.',
    'Şarjdayken şarj hızı ve dolma süresi tahmini hesaplanır.',
  ], tips: [
    'Sistem bazı bilgileri gizler ya da yuvarlar; değerler bu yüzden yaklaşık olabilir.',
  ] },

  // ── Metin ─────────────────────────────────────────────────────────────
  '08.01': { steps: [
    'Çizim sekmesinde renk ve kalınlık seçip parmağınla çiz. Silgiyle düzelt veya Geri al ile son hareketi kaldır.',
    'Çizim notla saklanır. PNG indir ile ayrı bir kopya al.',
    'Alana dokun ve yaz; not kendiliğinden kaydedilir.',
    '+ yeni not açar, ‹ › notlar arasında geçer.',
    'Kopyala, İndir, Paylaş ya da Sil ile notu yönet.',
  ], tips: [
    'Ana ekrandaki karta dokunarak doğrudan yazmaya başlayabilirsin.',
    'Notlar yalnızca bu cihazda saklanır.',
  ] },
  '08.02': { steps: [
    'Metni yaz ya da yapıştır.',
    'Kelime, karakter, cümle, okuma ve konuşma süresi anında hesaplanır.',
    'Sınır seç (SMS, X 280, Instagram); kalan karakter gösterilir.',
  ], tips: [
    'Sık kullanılan kelimeler listesi tekrarları bulmana yardım eder.',
  ] },
  '08.04': { steps: [
    'Metni yapıştır.',
    '+ İşlem ekle ile adım ekle: büyük/küçük harf, tekrarları sil, sırala, boşlukları temizle…',
    'Adımlar sırayla uygulanır; sonuç her değişiklikte güncellenir.',
    'Bir adımı kaldır ile çıkar; sonucu kopyala ya da Sonucu metne al ile yeni işlemlere başla.',
  ], tips: [
    'Türkçe büyük/küçük harf dönüşümü (i/İ, ı/I) doğru yapılır.',
  ] },
  '08.05': { steps: [
    'Eski metni üstteki, yeni metni alttaki alana yapıştır.',
    'Satır satır farklar renkle işaretlenir: silinenler ve eklenenler ayrı görünür.',
  ], tips: [
    'Boşlukları ya da büyük-küçük harfi yok saymak için alttaki seçenekleri aç.',
  ] },
  '08.08': { parts: [
    ['Metin', [
      'Metni yaz; Unicode, ASCII, İkilik, Onaltılık, Mors ve Base64 karşılıkları çıkar.',
      'Bir kodlamanın alanına yazarsan ters yönde çözülür.',
    ], ['Kopyala ile istediğin satırı al.']],
    ['Sayı tabanı', ['Sayıyı yaz ve giriş tabanını seç (2, 8, 10, 16…).', 'Diğer tabanlardaki karşılıklar listelenir; satıra dokunarak kopyala.']],
  ] },
  '08.11': { steps: [
    'Metni yaz ya da yapıştır.',
    'Sesi, hızı (0,5× – 2×) ve tonu seç.',
    'Oku’ya dokun; okunan kelime vurgulanır. Duraklat ve Durdur ile yönet.',
  ], tips: [
    'Türkçe ses yoksa telefonun ayarlarından metin okuma sesini indirebilirsin.',
  ] },
  '08.12': { steps: [
    'Lorem ipsum ya da Türkçe dolgu seç.',
    'Paragraf, cümle ya da kelime ve adet belirle.',
    'Metin anında üretilir; Kopyala ile al.',
  ] },

  // ── Konum ─────────────────────────────────────────────────────────────
  '09.01': { parts: [
    ['Konum', [
      'Konum izni ver; enlem, boylam, rakım ve doğruluk yarıçapı görünür.',
      'Bir değere dokunarak kopyala.',
    ], ['Açık havada birkaç saniye bekle; doğruluk giderek artar.']],
    ['Biçimler', ['Koordinatı herhangi bir biçimde yapıştır ya da Konumumu kullan.', 'Ondalık, derece-dakika-saniye ve UTM karşılıkları çıkar. UTM’den enlem-boylama da çevirebilirsin.']],
    ['Paylaş', ['Konumunu OSM, Google, geo: bağlantısı ya da metin olarak paylaş.', 'QR kodu karşındaki kişi telefonuyla okutup haritada açar.']],
    ['Rastgele', ['Tüm Dünya ya da Bir yerin çevresinde seç.', 'Üret’e dokun; nokta kürede gösterilir.']],
  ] },
  '09.03': { steps: [
    'A noktası için enlem ve boylam yaz ya da Konumum’a dokun.',
    'B noktasının koordinatlarını gir.',
    'Kuş uçuşu mesafe (km ve deniz mili), ilk yön, orta nokta ve tahmini uçuş süresi hesaplanır.',
  ] },
  '09.04': { parts: [
    [null, ['Üstteki konum ve tarih tüm sekmeler için ortaktır; bir kez seç.']],
    ['Doğuş-batış', ['Güneşin doğuş, öğle ve batış saatleri ile altın ve mavi saat görünür.']],
    ['Şu an', ['Güneşin gökteki yönü ve yüksekliği canlı çizilir; kesikli çizgi bugünkü yolu.']],
    ['Gün uzunluğu', ['Yıl boyunca gün ışığının kaç saat sürdüğü grafikte gösterilir.']],
    ['Alacakaranlık', ['Sivil, denizci ve astronomik alacakaranlık saatleri listelenir.']],
    ['Gölge', [
      'Gölgeyi bul: cismin yüksekliğini gir, şimdiki ya da seçtiğin saatteki gölge boyu hesaplanır.',
      'Yüksekliği bul: gölgenin boyunu ölç, ağacın ya da binanın yüksekliği hesaplanır.',
    ]],
  ] },
  '09.05': { parts: [
    [null, ['Üstteki konum tüm sekmeler için ortaktır.']],
    ['Evre', ['Ay’ın şu anki görünümü, aydınlanma oranı ve yaşı görünür.', 'Aşağıda yaklaşan evrelerin tarihleri yazar.']],
    ['Aydınlanma', ['30 günlük grafikte Ay’ın her gün yüzde kaçının aydınlık olduğunu gör.']],
    ['Doğuş-batış', ['Ay’ın şu anki konumu ve 10 günlük doğuş-batış tablosu.']],
    ['Ay takvimi', ['‹ › ile ay değiştir; her gün Ay’ın görünümüyle çizilir.', 'Bugün’e dokunarak bu aya dön.']],
    ['Dolunay', ['Yıl seç; yeni ay ve dolunay tarihleri listelenir. Süper Ay’lar işaretlenir.']],
    ['Hicri', ['Bugünün Hicri tarihi ve yaklaşan mübarek gün ve geceler.']],
  ] },
  '09.06': { steps: [
    'Konum seç ile şehrini seç ya da konumunu kullan.',
    'Telefonu yere paralel tut; ok Kâbe yönünü gösterir.',
    'Ok tam yukarı bakınca telefonun ucu kıbleyi gösterir.',
  ], tips: [
    'Sensörsüz cihazlarda kuzeyden saat yönünde açı yazar; bir pusulayla yönü bulabilirsin.',
    'Metal eşyalardan uzak dur; pusula birkaç derece sapabilir.',
  ] },
  '09.10': { steps: [
    'A ve B noktalarının rakımını yaz (GPS rakımı ile bulunduğun yerinkini alabilirsin).',
    'Yatay mesafeyi gir.',
    'Yükseklik farkı, eğim (%) ve basınç farkı hesaplanır.',
  ] },

  // ── Fizik ─────────────────────────────────────────────────────────────
  '10.01': { steps: [
    'Sarkaç kollarını sürükleyerek başlangıç konumunu ayarla ve bırak.',
    'Kaydırıcılarla kütle oranını, kol oranını ve sürtünmeyi; düğmelerle yerçekimini (Dünya, Ay, Mars, Jüpiter) değiştir.',
    'Kelebek etkisi’ni aç: neredeyse aynı beş sarkaç birlikte başlar ve bir süre sonra ayrışır.',
  ], tips: [
    '❚❚ durdurur, ¼× ağır çekim yapar, Rastgele yeni bir başlangıç seçer.',
    'Grafik sarkaçların ne kadar ayrıştığını gösterir; λ değeri kaosun hızıdır.',
  ] },
  '10.02': { steps: [
    'Ekrana dokunup sürükle; parçacıklar parmağına tepki verir.',
    'Modu seç: Çek, İt, Girdap ya da Dağıt.',
  ], tips: [
    'Renk hızı gösterir: mavi yavaş, kırmızı hızlı.',
  ] },
  '10.04': { steps: [
    'Uçtaki bir topu sürükleyip bırak.',
    'Ya da 1 top, 2 top, 3 top veya İki yandan ile hazır başlat.',
    'Kaç top çekersen öbür uçtan o kadarı fırlar.',
  ] },
  '10.05': { steps: [
    'Baloncuklara dokunarak patlat; her biri rastgele bir efektle patlar.',
    'Tabaka bitince Yeni tabaka’ya dokun.',
  ], tips: [
    'Parmağını sürükleyerek arka arkaya patlatabilirsin.',
  ] },
  '10.06': { steps: [
    'Parmağını ekranda sürükle; renkli boya akıntıyla yayılır.',
    'Hızlı çekersen akım güçlenir.',
    'Temizle ile baştan başla.',
  ] },
  '10.07': { steps: [
    'Malzemeyi seç: Kum, Su, Duvar ya da Silgi. Fırça kalınlığını İnce, Orta ya da Kalın yap.',
    'Ekrana dokunup çiz; basılı tutarsan dökmeye devam eder. Temizle her şeyi siler.',
  ], tips: [
    '“Eğime göre aksın” açıkken telefonu yatırınca kum yere bakan tarafa akar.',
    'Duvarla kap yap, içine su doldur: birleşik kaplarda su seviyesi eşitlenir.',
  ] },
  '10.08': { steps: [
    'Sürükleyerek kaydır; iki parmakla sıkıştır ya da tekerleği çevirerek yakınlaş.',
    'Bir yere çift dokun: oraya 3× yakınlaşır.',
    'Sağ alttaki + ve − ile yakınlaş/uzaklaş, ↶ önceki görünüme dön, ⌂ tamamını göster.',
    'Alttaki yerlerden birine (Denizatı, Fil, Spiral…) dokunarak oraya uç.',
  ], tips: [
    'Renk paletini Ateş, Gökkuşağı ya da Altın olarak değiştir.',
    'Klavyede oklar kaydırır, + ve − yakınlaştırır.',
  ] },
  '10.09': { steps: [
    'Hücrelere dokunarak çiz ya da Rastgele ile doldur.',
    'Oynat ile nesiller akar; Duraklat’ıp Adım ile tek tek ilerle.',
    'Desenler’den Planör, Gosper silahı, Pulsar gibi ünlü desenleri yerleştir.',
  ], tips: [
    'Hızı Yavaş, Normal ya da Hızlı seç.',
  ] },
  '10.11': { steps: [
    'Suya dokun; o noktadan dalga yayılır.',
    'Kaynak ekle ile sürekli dalga üreten noktalar koy; dalgaların birbirini nasıl güçlendirip söndürdüğünü izle.',
    'Çift yarık’ı seç; ünlü girişim saçakları oluşur.',
  ], tips: [
    'Durgunlaştır suyu sakinleştirir.',
  ] },
  '10.13': { parts: [
    ['Üç cisim', [
      'Bir düzen seç: Sekiz, Üçgen, İkili, Kelebek, Kaos…',
      'Cisimler kütleçekimiyle birbirini çeker; izleri yörüngeleri çizer.',
    ], ['Uzun iz açıkken yörüngeler daha uzun kalır; Oto düzenler arasında kendiliğinden gezer.']],
    ['Serbest', ['Ekrana dokunup sürükleyerek yeni bir cisim fırlat; ok yönü ve uzunluğu hızıdır.', 'Hazır sistemlerden birini seç ya da Temizle ile boşalt.']],
    ['Yörünge', ['Fırlatma hızını değiştir; uydunun çember, elips ya da kaçış yörüngesini izle.']],
    ['Kaçış hızı', ['Bir gök cismi seç ya da kütle ve yarıçapı gir; kaçış hızı hesaplanır.', 'Kara delik yap: cismi ışığın bile kaçamayacağı boyuta sıkıştırır.']],
  ] },

  // ── Gökyüzü ───────────────────────────────────────────────────────────
  '11.02': { parts: [
    [null, ['Üstteki konum tüm sekmeler için ortaktır.']],
    ['Canlı', [
      'Tüm gökyüzü haritasında şu an başının üstündeki yıldızları ve gezegenleri gör.',
      'Bir yöne bak’ı seç ve telefonu göğe tut; harita telefonun baktığı yönü izler.',
      '−1 sa / +1 sa ile zamanda ilerle, Şimdi ile geri dön.',
    ]],
    ['Takımyıldızlar', ['‹ › ile takımyıldızlar arasında gez; şekli, yıldızları ve ne zaman görüleceği yazar.']],
    ['Gezegenler', ['Bu gece hangi gezegenlerin görüleceği, ne zaman ve hangi yönde olduğu listelenir.']],
    ['Koordinatlar', ['Zamanı seç; Güneş, Ay ve gezegenlerin gök koordinatları ve yükseklikleri tabloda.']],
    ['Zaman makinesi', ['±12 saat ya da ±12 gün kaydır veya ▶ Oynat ile gökyüzünün dönüşünü izle.']],
    ['Samanyolu', ['Samanyolu’nun merkezinin bu gece ne zaman en iyi görüleceği ve yıl boyunca hangi aylarda gözlenebileceği.']],
  ] },
  '12.01': { parts: [
    ['Atlas', [
      'Gezegenler bugünkü gerçek konumlarında çizilir; bir gezegene dokunarak bilgisini aç.',
      'Hızı seç (1, 10, 100 gün/sn) ve gezegenlerin dönüşünü izle; Bugün ile geri dön.',
      'İki parmakla yakınlaş; Sıkıştırılmış ya da Gerçek ölçek arasında geç.',
    ]],
    ['Ölçek', ['İki gök cismi seç ve boyutlarını yan yana karşılaştır.']],
    ['Bilgi kartları', ['Bir cisim seç ya da ‹ Önceki / Sonraki › ile kartlar arasında gez.']],
    ['Yerçekimi', ['Dünya’daki kütleni gir; her gezegende tartının ne göstereceğini ve ne kadar zıplayacağını gör.']],
  ] },
  '12.03': { steps: [
    'Kaydırıcıyla sıcaklığı seç (2 000 – 40 000 K); yıldızın rengi ve sınıfı görünür.',
    'Bilinen yıldızlar listesinden birine dokunarak onun rengini gör.',
  ], tips: [
    'Soğuk yıldızlar kırmızı, Güneş gibi olanlar beyaz-sarı, sıcak yıldızlar mavidir.',
  ] },
  '12.08': { parts: [
    ['Ölçek', [
      'Kadranı çevir, ekranı yukarı-aşağı sürükle ya da tekerleği kullan: atomdan evrenin sınırına kadar yolculuk et.',
      'Her çember bir nesnenin gerçek boyutudur; uzaklaştıkça nesne küçülüp söner.',
      'Planck’a in, İnsan ve Evrenin sınırı düğmeleriyle hızlıca atla.',
    ]],
    ['Uzaklık', ['Kaydırıcıyı oynat; her adım 10 kat büyüme. Bu uzaklıkta neler olduğunu gör.']],
    ['Işık yılı', ['Birimi seç (ışık yılı, parsek, AB, km) ve değeri yaz; diğer birimler hesaplanır.', 'Örneklerden birine dokun.']],
    ['Işık süresi', ['Işığın Güneş’ten, gezegenlerden ve yıldızlardan bize kaç sürede ulaştığını gör.']],
  ] },
  '12.09': { parts: [
    [null, ['Üstteki konum tüm sekmeler için ortaktır.']],
    ['Takvim', ['Tümü, Meteor, Ay ya da Mevsim ile süz.', 'Yeşil satırlar Ay’ın az aydınlık olduğu, gözlem için iyi gecelerdir.']],
    ['Meteorlar', ['Yıl boyu meteor yağmurları, tepe geceleri, saatlik sayıları ve o gecenin Ay ışığı.']],
    ['Bu gece', ['Bu gecenin Ay’sız karanlık penceresi ve gözlem listesi.']],
  ] },

  // ── Günlük ────────────────────────────────────────────────────────────
  '13.01': { steps: [
    'Sayaca dokun: bir artar. − ile azalt.',
    'Ayarlar’dan adımı seç (×1, ×10, ×100…).',
    'Hedef koyarsan ilerleme görünür ve hedefte haber verir.',
    'Otomatik say ile saniyede 1, 2, 5 ya da 10 artar; ana ekranda ve uygulama kapalıyken de saymaya devam eder.',
  ], tips: [
    'Ana ekrandaki kartın + düğmesi aracı açmadan sayar.',
    'Klavyede ↑ ve Enter artırır, ↓ azaltır. Büyük sayıları yazıyla da gösterebilir.',
  ] },
  '13.02': { steps: [
    'Yeni alışkanlık ile bir alışkanlık ekle (ör. “Su iç”).',
    'Her gün yaptığında Bugün yapıldı’ya dokun.',
    'Isı haritası son günlerini, seri sayısı kaç gündür aralıksız sürdüğünü gösterir.',
  ], tips: [
    'Ana ekrandaki kartta günün halkası ve haftalık ısı haritası görünür.',
    '✕ alışkanlığı siler.',
  ] },
  '13.03': { steps: [
    'Günüm’e dokunarak notları, alışkanlıkları, görevleri, etkinliği ve zaman bilgilerini seç.',
    'Güneş ve Ay bilgileri kayıtlı konumuna göre gösterilir.',
    'Altta ana ekrana eklediğin araçlar listelenir; birine dokunarak aç.',
  ], tips: [
    'Araç ekranında Kart ekle düğmesine dokun.',
  ] },
  '13.04': { steps: [
    'Alışveriş sekmesinde ürün, miktar ve birimi gir. İşaretli ürünler alta taşınır. Sık alınan ürüne dokununca miktarı eklenir.',
    'Yeni madde alanına yaz ve Ekle’ye dokun (ya da Enter).',
    'Biten maddeyi işaretle; hepsi bitince kutlanır.',
    '↑ ile maddeyi yukarı al, Sil ile kaldır.',
  ], tips: [
    'Tamamlananları sil listeyi temizler; Metin olarak kopyala ile listeyi paylaş.',
  ] },
  '13.05': { steps: [
    'Olay adını ve tarihini yaz, ekle.',
    'Olaylar tarih sırasıyla bir çizgi üzerinde dizilir.',
    '✕ ile bir olayı sil; JSON dışa aktar ile hepsini kaydet.',
  ] },
  '13.06': { steps: [
    'CSV dosyası aç’a dokun ya da metni yapıştır.',
    'Tablo görünür; bir başlığa dokunarak o sütuna göre sırala.',
    'Sayısal sütunların toplam, ortalama, en küçük ve en büyük değerleri hesaplanır.',
  ], tips: [
    'Virgül, noktalı virgül ve sekme ayraçları otomatik algılanır; dosya cihazdan çıkmaz.',
  ] },
  '13.07': { steps: [
    'CSV ↔ JSON sekmesinde yönü, ayracı ve başlığı seç. CSV hücreleri metin olarak korunur. JSON için nesne veya satır dizisi kullan.',
    'JSON metnini yapıştır.',
    'Geçerliyse biçimlenir; hata varsa nerede olduğu yazılır.',
    'Girintiyi seç (2, 4 boşluk ya da sekme) veya Sıkıştır; sonucu kopyala ya da indir.',
    'Ağaç görünümünde dalları açıp kapat.',
  ] },
  '13.08': { steps: [
    'Sürümü seç: v4 (rastgele) ya da v7 (zamana göre sıralı).',
    'Adedi yaz ve Üret’e dokun.',
    'Bir kimliğe dokunarak kopyala ya da Hepsini kopyala.',
  ] },
  '13.09': { steps: [
    'Metni yaz ya da Dosya seç ile bir dosya ver.',
    'SHA-256, SHA-384, SHA-512 ile eski SHA-1, MD5 ve CRC32 özetleri hesaplanır.',
    'Beklenen özeti Karşılaştır alanına yapıştır; eşleşiyorsa onaylanır.',
  ], tips: [
    'İndirdiğin bir dosyanın bozulmadığını bu şekilde doğrularsın; dosya cihazdan çıkmaz.',
  ] },
  '13.12': { steps: [
    'f1(x) alanına bir fonksiyon yaz (ör. sin(x), x^2-3).',
    'f2 ve f3 ile karşılaştırmak için başka fonksiyonlar ekle.',
    'Sürükleyerek kaydır, iki parmakla yakınlaş; grafiğe dokununca değeri oku.',
  ], tips: [
    'Ortala görünümü başlangıca döndürür. 2x, 3sin(x) gibi örtük çarpma çalışır; açılar radyandır.',
  ] },
  '13.13': { steps: [
    'Zikirler’den birini seç (Sübhanallah, Elhamdülillah…).',
    'Tesbihe dokun: bir sayar ve bir tane döner.',
    'Hedefe ulaşınca titreşir; “Hedefe ulaşınca sıradakine geç” açıkken tesbihat gibi sıradaki zikre geçer.',
  ], tips: [
    'Yeni zikir ile kendi zikrini ekle, hedefini değiştir.',
    'Bugünkü ve toplam sayı saklanır. Klavyede ↑ ve Enter sayar. Ana ekrandaki karta dokunarak da sayabilirsin.',
  ] },
  '13.14': { parts: [
    ['Tara', [
      'Kâğıdı düz, aydınlık ve kâğıttan koyu bir yüzeye koy; Fotoğraf çek ya da Galeriden seç.',
      'Köşeler otomatik bulunur; gerekirse köşeleri sürükle, Düzelt’e dokun.',
      'Sayfa ekle ile devam et, bitince PDF kaydet ya da paylaş.',
    ]],
    ['Görselden', ['Görsel ekle ile resimleri seç; sırasını değiştir.', 'Sayfa boyutunu ve kenar boşluğunu seç, PDF oluştur.']],
    ['Birleştir', ['PDF ekle ile dosyaları seç ve sırala.', 'Birleştir’e dokun; tek PDF olarak kaydet ya da paylaş.']],
    ['Sayfalar', ['PDF seç; sayfalar küçük resim olarak görünür.', 'Ayıkla, Sil, Döndür ya da Ayır’ı seç, sayfalara dokun (ya da 1-3, 5 gibi yaz) ve Kaydet.'], ['Ayır’da sayfa seçmezsen her sayfa ayrı PDF olur (ZIP).']],
  ] },

  // ── Oyunlar ───────────────────────────────────────────────────────────
  '14.01': { steps: [
    'Hızı seç (Rahat, Orta, Hızlı) ve Başla’ya dokun.',
    'Dokun: bloğu döndür. Sağa-sola sürükle: kaydır.',
    'Aşağı fırlat: bloğu hemen bırak.',
    'Dolan satırlar silinir; bloklar tepeye ulaşırsa oyun biter.',
  ], tips: [
    'Parçalar 2 ile 6 kare arası 11 şekildir: ikiliden merdivene. Üç satırı birden silmek en çok puanı verir.',
    'Klavyede ← → kaydırır, ↑ döndürür, P duraklatır.',
  ] },
  '14.02': { steps: [
    'Duvarlı ya da Geçişli kenar, hız ve labirenti seç (Açık, Çerçeve, Koridor, Sütun, Köşe); Başla’ya dokun.',
    'Oyun ayarları ile kenar, hız ve labirenti değiştir. Yılan yatay giderken yukarı veya aşağı, dikey giderken sağa veya sola kaydır.',
    'Meyveleri topla ve uza; altın meyve 5 puan.',
    'Kendine, labirent duvarına ya da (Duvarlı modda) kenara çarparsan oyun biter.',
  ], tips: [
    'Her kip ve labirentin rekoru ayrı tutulur.',
    'Klavyede ← ve → ile döndür.',
  ] },
  '14.03': { steps: [
    'Uç’a dokun.',
    'Ekrana her dokunuşta ateşböceği kanat çırpıp yükselir.',
    'Sazlarla sarmaşıkların arasındaki boşluktan geç, parıltıları topla.',
  ], tips: [
    'Kısa ve düzenli dokunuşlar daha dengeli uçurur.',
  ] },
  '14.04': { steps: [
    'Başla’ya dokun.',
    'Raketi parmağınla sürükle; dokununca top fırlar.',
    'Topu düşürmeden tüm tuğlaları kır.',
  ], tips: [
    'Klavyede ← → ile raketi kaydır, Boşluk ile topu at.',
  ] },
  '14.05': { steps: [
    'Başla’ya dokun.',
    'Kayan kat tam alttakinin üstüne geldiğinde ekrana dokun.',
    'Taşan kısım kesilir; kat küçüldükçe zorlaşır.',
  ], tips: [
    'Tam isabetler katı korur; üst üste üç tam isabet katı büyütür.',
  ] },
  '14.06': { steps: [
    'Zorluğu seç (Kolay, Orta, Zor) ve Başla’ya dokun.',
    'İki karta dokunarak çevir; eşse açık kalır.',
    'Tüm eşleri en az hamlede bul; az hamle daha çok yıldız getirir.',
  ] },
};
