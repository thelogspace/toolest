# Toolest

**The Best Toolset.** Gerçekten çalışan 94 araç ve sekiz oyun, kendi kurduğun bir küp ekranında. Kronometreden kıble yönüne, spektrum analizöründen gerçek gökyüzü hesaplarına kadar her şey tek bir HTML5 uygulamasında. Android, iOS ve masaüstünde tarayıcıda çalışır. Ana ekrana yüklenince çevrimdışı da çalışır. Bir LogSpace uygulamasıdır.

> Eski adı Uselessless. Sürüm numaraları 0.0.1 adımlarla yeniden sıralandı: 1.0 → 1.0.0 … 2.3.1 → 1.0.7. Ayarlar › Sürüm notları her sürümün eski numarasını da gösterir.

## 1.1.007 · Toolest giriş adresi

Firebase Authentication için özel alan adı `auth.logspace.xyz` etkinleştirildi.

## 1.1.006 · Google girişi

Google girişinde iki saniye sonra tek bir otomatik deneme yapılır. Kullanıcı hesap seçerken işlem kesilmez.

## 1.1.005 · Google girişi

Üç saniye sonra oturum yeniden kontrol edilir. Hesap seçimi kesilmeden yeniden deneme seçeneği sunulur.

## 1.1.004 · Google ile ilk giriş

Google girişinde Firebase oturum bildirimi ve giriş sonucu birlikte izlenir. Yanıt gecikirse doğrulanmış oturum yedekleme ekranını açabilir.

## 1.1.003 · Saat ve ayarlar

Canlı saat kartları seçilen ibre hareketini izler. Ana ekran başlığındaki tarih kaldırıldı. Ayar alt menülerinde geri oku aynı sekmeye döner, kapatma düğmesi ayarlardan çıkar.

Yerel yedekte dosya boyutu görünür. 5 MB üstündeki çoklu yedekler 32 MB'a kadar ayrıştırılabilir. Panolar ve seçili araçlar ayrı dosyalar olarak kurtarılabilir. Tek bir araç kaydının geri yüklenebilmesi cihazdaki kullanılabilir alana bağlıdır. Mobil Google girişi için [istemci ayarları](FIREBASE.md) gerekir.

## 1.1.002 · Hafif pano renkleri

Renk geçişi üst %15 ile sınırlandı. Bir yıldan uzun süre giriş yapılmayan hesaplara ilişkin saklama koşulu güncellendi.

## 1.1.001 · Pano renkleri

İlk sayfa mevcut temayı korur. Sonraki sayfalarda en fazla %10 opaklıktaki renk katmanları kaydırma hareketiyle birlikte değişir.

## 1.0.114 · Yedekleme ve hesap görünümü

Veriler sekmesinde hesap ve yedek durumu görünür. Yerel içe aktarma panoları veya ayarları değiştirirse bulut kopyasının otomatik olarak değiştirilmesi önlenir.

## 1.0.113 · Sade ayarlar

Ayarlar dört sabit sekmeye ayrıldı. Genel, Pano, Veriler ve Yardım bölümlerinde ilgili seçenekler bir arada.

## 1.0.112 · Yedekleme durumu

Ana ekranda otomatik yedekleme açıksa durum simgesi gösterilir. Simgeye dokunarak yedeklemeyi yönetebilirsin. Silme işlemleri Hesap yönetimi bölümündedir.

## 1.0.111 · Otomatik yedekleme

Doğrulanmış hesaplarda pano ve ayar değişiklikleri ön planda beş dakikada bir kontrol edilir. Buluttaki farklı sürümün üzerine otomatik yazılmaz. Kronometre tur alanı sabittir.

## 1.0.110 · Giriş seçenekleri

Web’de Google ve e-posta seçenekleri ilk ekranda, e-posta formu ayrı bir adımda gösterilir.

## 1.0.109 · Kronometre ve yazı tura

Kronometre dört kadran sunar ve seçimi hatırlar. Yazı tura tek bir özgün güneş ve ay tasarımı kullanır.

## 1.0.108 · İlk açılış

Yeni kurulumlarda ilk ana ekran açılışında isteğe bağlı çevrimiçi yedekleme sunulur. Çevrimdışı devam etmek hesap gerektirmez. Doğrudan araç bağlantıları bu adımı atlar.

## 1.0.107 · Web’de Google ile giriş

Çevrimiçi yedek ekranı Google ve e-posta girişini destekler. Google bileşenleri yalnızca web’de bu ekran açıldığında yüklenir. Yerel mobil uygulamada e-posta girişi korunur.

## 1.0.106 · İsteğe bağlı üyelik

Ayarlar › Veri yönetimi › Çevrimiçi yedek üzerinden doğrulanmış e-posta hesabıyla pano ve ayar yedeği oluşturulabilir. Yedekleme elle başlatılır. Notlar ve dosyalar cihazda kalır.

## 1.0.105 · Firebase web yapılandırması

Toolest web projesi tanımlandı. Çevrimiçi üyelik ve yedekleme, e-posta sağlayıcısı ve Firestore erişim kuralları hazır olana kadar kapalıdır. [Kurulum adımları](FIREBASE.md)

## 1.0.104 · Oyunlar ve yerel veriler

Altı oyunda daha geniş alan, dokunarak zar ve para atma, ilk açılışta çark çizimi ve iki aşamalı yerel sıfırlama. İsteğe bağlı Firebase bağlantısı için [kurulum](FIREBASE.md).

## 1.0.103 · Yazı tura ve sonuç alanları

Yazı tura ilk kullanımda 1 TL ile açılır. Üç madeni paranın stilize çizimleri çevrimdışı oluşturulur. Sayı üretirken geçmiş ve sonuç alanı kartı büyütmez.

## 1.0.102 · Ortak sekmeler ve saat kadranları

Hızlı Not ve diğer sekmeli araçların ana menüleri QR Merkezi ile aynı düzene taşındı. Analog saatin dört kadranı ve ana ekran kartı aynı stil tercihini kullanır. Pusulada K ve G harfleri için boşluk bırakıldı.

## 1.0.101 · Çoklu zamanlayıcı ve zar

Hazır ve özel süreler tek ekranda seçilir. İsimli zamanlayıcılar topluca başlatılabilir ve duraklatılabilir. Zar animasyonu sabit yüzlerle üç boyutlu dönüş kullanır.

## 1.0.100 · Sekme geçişleri

QR merkezi ve diğer sekmeli araçlarda üst başlık aynı yükseklikte kalır. Yeni sekmenin içeriği baştan açılır.

## 1.0.99 · Araç ekranları ve küçük telefonlar

- Kamera, konum, görsel, mikrofon ve PDF işlemleri girdi durumuna göre gösterilir.
- QR içerik türü, hata düzeltme ve dosya biçimi daha sade seçilir. Sayaç ve Yılancık ayarları ayrı açılır.
- Kişisel panelde alışkanlıklar, notlar ve zaman bilgileri seçilebilir. Çoklu zamanlayıcı özel süre kabul eder.
- Dar başlıklarda ek işlemler menüsü, küçük ekranlarda daha geniş dokunma alanları ve sadeleştirilmiş deney kontrolleri eklendi.

## 1.0.98 · Yılancık

Kısa kaydırmalar daha erken algılanır. Yılanın başı, kabul edilen dönüş yönünü bir sonraki çizimde gösterir.

## 1.0.97 · Yılancık

Yön düğmeleri kaldırıldı. Yılanı hareket yönüne dik kaydırarak döndürebilirsiniz.

## 1.0.96 · Ateşböceği

İlk 10 geçitten sonra ara sıra üst ve alt açıklıklar art arda geliyor.

## 1.0.95 · Ana ekran

Toolest adının altında güncel sürüm numarası görünür.

## 1.0.94 · Arama ve pano

Her pano sayfasından aşağı çekerek tüm araçlara ulaşabilirsiniz. Arama kutusu klavye açıldığında görünür alanın altına yerleşir.

## 1.0.93 · Blok Yağmuru

Saklı alanı kaldırıldı. Bloklar önizlemede gösterilen sırayla geliyor.

## 1.0.92 · Blok Yağmuru

Hızlı aşağı kaydırırken parmağın yana sapması artık bloğu komşu sütuna taşımıyor.

## 1.0.91 · Blok Yağmuru

Dikey ve yatay ekranlarda hareket düğmeleri kaldırıldı. Blokları tek parmakla veya fiziksel klavyeyle kontrol edebilirsiniz.

## 1.0.90 · Blok Yağmuru

Bloklar girişte hız değiştirmeden düşüyor. Zemine veya başka bir bloğa temas ettiklerinde kısa bir oturma animasyonu oynuyor.

## 1.0.89 · Blok Yağmuru ve dokunma geri bildirimi

Oyun alanı 20 satıra çıktı. Bloklar yukarıdan süzülerek giriyor. Tek hızlandırma düğmesini bırakınca blok kaldığı yerden düşmeye devam ediyor. Android’de dokunma titreşimleri kısaltıldı ve sık tekrarlanan titreşimler azaltıldı.

## 1.0.88 · Canlı kart geçişleri

Kaydırma sırasında görünen kartların canlı önizlemeleri çalışır. Hareketli önizlemeler geçiş boyunca saniyede en fazla 24 kare hedefler.

## 1.0.87 · İngilizce önizleme

Ayarlar, ortak sekmeler ve görev araması için İngilizce kapsamı genişledi. Dil değişimini ve arama yönlendirmelerini denemek için `python tests/language.py` çalıştır.

## 1.0.86 · Kısayollar ve kişisel kayıtlar

Mobil PDF projesinde Türkçe OCR ve PDF üzerine görsel işaret ekleme, Android hızlı erişim widget’ı, QR koleksiyonu, toplu JPEG dışa aktarımı ve yeni görev aramaları. İngilizce arayüz önizleme aşamasında. [Mobil dağıtım notları](mobile/README.md).

## 1.0.85 · Araç geçişleri

Kartlara dokunulduğunda modül yüklemesi başlar. Geçişlerdeki fazladan kart kopyalama kaldırıldı. Kesilen yüklemelerde aynı sayfadan tekrar deneme eklendi.

## 1.0.84 · Mobil deneyim

[Android ve iOS proje kurulumu](mobile/README.md). Fener, dosya dışa aktarımı ve zamanlayıcı bildirimleri için yerel bağlantılar eklendi. Web sürümünde fener kamera açmaz. PDF çıkışında taslak kaydetme, doğrudan kart sabitleme ve daha geniş dokunma alanları eklendi.

## 1.0.83 · Sayaç ve yeni bloklar

- Sayaç (13.01) otomatik sayımı saate bağlı: `js/lib/tally.js` mağazada `auto = { at, base, rate, step }` tutar; değer `base + ⌊geçen sn · rate⌋ · step` ile hesaplanır. Araç kapalıyken, ana ekranda ve uygulama kapalıyken de sayar; küp (`faces.js` 13.01) her saniye canlı değeri gösterir. Elle artırma, hız ya da adım değişince sayım o değerden devam eder (`tallyRebase`). Hedefe ulaşınca durur.
- Blok Yağmuru (14.01) parçaları: 2–6 kareli 11 şekil, hepsi en fazla 3×3 kutuda döner (`BASE`, `TURNS`, `TOP` `js/lib/arcade.js`). Torba 15'lik: ikili, çubuk, köşe ve tepe iki kez, diğerleri bir kez (ortalama 4 kare). En uzun parça 3 satır olduğundan büyük silme `BIG = 3` (Üçlü!, art arda bonusu).

## 1.0.82 · Yayına hazırlık

- `js/version.js` içindeki `IN_APP`: dosyalar bir iOS/Android uygulama kabuğunda (http(s) olmayan adres ya da Capacitor) çalışıyorsa doğrudur. Uygulamada kurulum satırı ve service worker yoktur, çevrimdışı durumu hazır sayılır, dosyalar `ui.download` ile sistem paylaşım sayfasına verilir.
- Hız ve gecikme testleri her zaman `SITE_URL + 'net/'` adresine gider (uygulamanın kendi dosyalarını ölçmesin diye).
- `gate()` sensörü araç açılınca kendisi başlatır (`auto: false` yalnızca AR). Fener açılışta yanar, flaş yoksa Aydınlatma › Ekran ışığı sekmesine geçer.
- PDF sayfaları `keep()` ile JPEG Blob olarak saklanır, `canvasOf()` ile yalnızca yazılırken tuvale açılır. Görüntü düzenleyici ve EXIF temizleyici tuvali 16,7 milyon piksele sınırlar (iOS).
- Yılancık labirentleri `mazeOf()` ile ızgara boyutundan üretilir; rekor anahtarı `best_<kip>_<labirent>`.

## 1.0.81 · Performans iyileştirmeleri

- Açılışta yüklenmeyenler: `js/about.js` (sürüm notları, yasal metinler) Hakkında açılınca, `js/howto.js` ilk “?” ya da ⓘ dokunuşunda, `js/guide.js` Rehberi göster ile yüklenir. Sürüm numarası artık `js/version.js` içinde.
- Kullanılmayan kod, CSS kuralları ve emekli araçlara ait 58 simge silindi.

## 1.0.80

- Pano isimleri düzenlenebilir. Geri sayım, dünya saati, etkinlik, ticari hesap, kontrol listesi ve zaman çizelgesi bağımsız kişisel kartlar destekler. Kişisel değerleri taşımak için araç verileri dahil yedek al.
- Sekme adresleri `#/t/13.14/join`, `#/t/04.03/kdv`, `#/t/04.13/mass`, `#/t/05.04/make` biçimindedir. Bağlantıda kişisel veriler yer almaz.
- PDF Proje ile tek taslak IndexedDB’ye açık seçimle kaydedilir. Düzen yedeğinden ayrıdır. Eklenmemiş kırpma ve kaydedilmemiş düzenlemeler tarayıcı kapatıldığında kaybolabilir. Form ve şifreli dosyalar reddedilir. Katmanlar ve açıklamalar için uyarı gösterilir.
- Araçlar arası aktarım bellekte çalışır. Görüntüyü PDF veya palete, frekansı analizöre, astronomi olayını etkinlik alanına gönderebilirsin.
- Ağırlık hesabında malzeme listesi ve CSV, ses kaydında dijital analiz, bazı ölçümlerde son örnekler ve kaydedilebilir özetler bulunur.
- Chrome ve Playwright ile `tests/phase9.py` ve `tests/offline.py` çalıştırılır. `tests/pdf_compat.py` ayrıca PyMuPDF gerektirir.

## 1.0.79

- Kart ekle veya Kart ayarları üzerinden desteklenen araçların açık sekmesi ayrı bir kart olarak kaydedilir. Genel kartı kaldırmak sekme kartlarını korur.
- PDF merkezinde tarama ve görseller birleştirme listesine aktarılır. Dosyalar araçtan çıkılana kadar bellekte kalır.
- Not, sonuç metni ve CSV aktarımı geçici bir kopyayla çalışır. Analiz ve düzenleme araçlarının kayıtlı metinleri korunur.
- Araçlara özgü hareketler ve izinsiz kart çizimleri eklendi. Uzun astronomi listeleri sayfalara ayrıldı. Hash ekranında algoritma seçilebilir.
- Chrome ve Playwright ile `python tests/phase8.py` kart, aktarım ve küçük ekran akışlarını sınar.

## 1.0.78

Analog ve paletli saatlerin açılışı 00.00’dan başlar. Kart, araç ve sekme açılışları ayrı ayrı 30 saniye bekler. Uygulama yeniden yüklendiğinde bekleme sıfırlanır.

## 1.0.77

- Pano şablonunda üç kişisel düzen var. Önceki düzen ilk panoda korunur. Kartlar, sayfalar, renkler ve boyutlar seçili panoya kaydedilir. Tema ve araç verileri ortaktır.
- Hazır şablon yalnızca seçili panoya uygulanır. Her kişisel pano kendi satırından varsayılana döndürülebilir.
- v3 düzen yedeği seçimi ve üç panoyu saklar. Eski yedekler yalnızca seçili düzeni değiştirir. Birleştirme diğer panolara dokunmaz.

## 1.0.76

- Ana ekranda kart terminolojisi, düz sayfa geçişleri, içeriğe göre açılış animasyonları ve sistemin hareket azaltma ayarına destek.
- Paletli saat kartında ve araçta ortak rakam gösterimi. Analog saat açılışında ibreler güncel saate gelir.
- Önceden kaydedilmiş kart yerleşimleri ve yedek biçimi korunur.

## 1.0.75

- Su terazisi dikey ve yatay düzende kullanılabilir alanı doldurur. Ayarlar ayrı panelde açılır.
- Taşan araçlarda başlık üst çubuğa geçer. Yardımcı listeler gerektiğinde katlanır. Uzun içerikler ve klavye kullanımı için kaydırma korunur.

## 1.0.74

- Kozmik Ölçek için ekrana göre büyüyen kadran. Hesap alanlarında Enter ile ilerleme.
- Birim dönüştürücüde kaynak ve hedef seçimi, yön değiştirme ve son değeri hatırlama. Kesir ve oran hesaplarında hata durumları.
- Metin içeren sonuçları paylaşım panelinden yeni bir hızlı nota kaydetme.

## 1.0.73

- Hızlı Not başlığından tüm notlara erişim ve Türkçe metin arama.
- Ortak kayıt hatası uyarısı, tekrar deneme ve araç verileriyle yedek indirme. Okunamayan yerel kaydın üzerine otomatik yazma engellendi.
- Pano erişimi reddedilirse sonuç elle kopyalanabilir.

## 1.0.72

- İlk açılışta doğrudan pano, yedi şablon ve alt çubuktan arama. Önceden kaydedilen düzenler korunur.
- Düzenleme modunda sayfa ve hedef seçerek taşıma, yer değiştirme ve Vazgeç ile oturumdaki değişiklikleri geri alma.
- Türkçe görev araması ve etkinlik, zaman çizelgesi, aralıklı zamanlayıcı, metin analizi ve BPM küpleri için önizlemeler.

## 1.0.71

- 05.08 EXIF önizleme ve temiz kopya, 08.01 not içinde çizim, 13.04 miktarlı alışveriş listesi, 13.07 CSV ↔ JSON.
- Ortak küp başlıkları, yerel tercihlerle güncellenen önizlemeler, işlem bazlı arama ve altı ölçüm ekranında kaynak bilgisi.
- PDF seçimi sekmeler arasında korunur. Geçersiz JSON eski çıktıyı göstermez. Not kaydı başarısız olursa uyarı görünür.
- `python tests/revision.py` için Playwright, Pillow ve Chrome gerekir. Testler geçici bir tarayıcı profilinde çalışır.

## 1.0.70: Ses analizörü ve ölçüm bilgisi

- 03.02 Ses analizörü: 03.01, 03.07, 03.12 `MERGED` ile `level`, `wave`, `gram` görünümlerine gider; görünüm `store('03.02').view`, kalibrasyon `cal` (03.01'den taşınır, store.js). Tek `openMic` (FFT 8192), kare başına tek analiz. Seviye: son 2048 örneğin RMS'i, A ağırlığı spektrumun ağırlıklı payıyla (IEC 61672 Ra(f), +2,0 dB), üstel zaman sabiti 125 ms / 1 sn, Leq enerji ortalaması. Spektrogram ekran dışı bir tuvalde her karede bir sütun.
- `ui.js measInfo(ctx, {src, unit, sensor, cal, acc, short})` → `{ el, set, stamp(at?), warn(on) }`. Tek satır özet + altı alanlı sayfa (`ctx.sheet`, geri tuşuyla kapanır). `metric.js sensors(ctx, handlers, mi, name)` ve `geoWatch(ctx, onPos, onErr, mi)` her veride `stamp()` çağırır, sensör satırını (ölçüm/sn, doğruluk) ve hata durumunu (`warn`) kendisi doldurur. `howto.js MEASURED` bu araçların yardımına ortak notu ekler.

## 1.0.69: Her küpte “?” ile nasıl kullanılır

- Yeni `js/howto.js`: her araç için `{ steps, tips }` ya da sekmeli araçlar için `{ parts: [[sekme, steps, tips]] }`. Bir aracın kontrolü, sekmesi ya da hareketi değişirse buradaki anlatım da güncellenmeli.
- `cubes.js`: her yüze `.cf-q` düğmesi; dokunuş `onHelp(id)` ile `main.js showHowto` sayfasını açar (sürükleme ve düzenleme bundan etkilenmez). ⓘ sayfası (`showHelp`) `howtoBlock` ile başlar, aracın kendi notları “Notlar” başlığına geçer.

## 1.0.68: Çift sarkaç: gerçek kelebek etkisi

- 10.01: `NF = 5` kopya, θ₁ farkı k·10⁻⁹ rad. Ayrışma = kopyaların (θ₁, θ₂) farkının en büyüğü (açılar sarılarak). λ, ln(fark)'ın 10⁻⁸…10⁻² aralığındaki eğimi. Node ile doğrulandı: büyük açıda (2,2; 2,6) 13,8 sn'de ayrışma, λ ≈ 1,4/sn; küçük açıda 40 sn'de ayrışma yok; enerji sapması %1e-7.

## 1.0.67: Jiroskop ve canlı küpler

- Yeni `js/lib/attitude.js`: yapay ufuk SVG'si (`attitude({ lite })` → `{ el, set(pitch, roll) }`), 02.11 aracı ve küpü ortak kullanır. Sıfır noktası `store('02.11').zero`.
- Yeni yüzler: 02.11 (yapay ufuk), 13.02 (halka + ısı haritası, `update` imzası değişmedikçe yeniden çizmez), 10.13 (sekiz yörünge: RK4 ile bir periyot, 240 örnek, sayfa başına bir kez).

## 1.0.66: Akort, fraktal, baloncuk ve kozmik ölçek

- 10.08: önizleme canvas'ın CSS dönüşümü (k, tx, ty); girdi dönüşmeyen `.cv-wrap` üzerinden (canvas kutusundan okumak geri besleme yapıyordu). `commit()` eski görüntüyü yeni konumuna çizer, ardından 6 px ve 1 px geçişlerle zaman dilimli (12 ms) hesap.

- 03.05: `TUNERS` ön ayar tablosu (pulse.js; notalar bilimsel adla, `midiOf`). Bağlama oktavları Wikipedia “Bağlama” Tunings bölümünden (alt · orta · üst, La = A3). Kilit: dokunulan tel hedef olur ve referans tonu (üçgen + 2. harmonik, 1,8 sn) çalar.
- 10.05: kendi parçacık katmanı (`.bub-fx` canvas, yalnızca parçacık varken rAF); vurgu rengi `--accent`'ten hue olarak okunur.
- 10.12: nesne başına `draw(g, r)`; gövde ve çember `smoothstep` ile söner (kesik yok); `CV_FIT`'e eklendi.

## 1.0.65: Daha net küpler ve hesap makinesi

- `.cf.still .cf-ic` yine `--well` zemin, `--gc` glif, `--well-line` çerçeve (38cqmin kaldı).
- Yüz seçeneği `bare: true`: küpün başlığı gizlenir (01.05 analog saat, 01.07 namaz). Küçük saatte tarih kadranın içinde, büyükte yılıyla yanda.
- Pusula iğnesi iki renk (mavi kuzey, beyaz güney), K işareti mavi; küp ve 02.06 aracı.
- 04.01: geçmiş `.calc-histw` panelinde, ekran `--well` kutusunda, ifadede imleç.
- 09.06: `ctx.fit`, kadran container query ile kalan alana göre boyutlanır; uzaklık kartı ana karta taşındı; Kâbe emojisi yerine SVG.

## 1.0.64: Teknik hesaplar ve yakıt

- Yeni 04.13 Teknik hesaplar (hub: `elec`, `tscale`, `tmass` in `js/tools/tech.js`). Ohm: son yazılan iki değer bilinen sayılır. Kablo: ΔU = k·L·I·ρ/S (k = 2 tek faz, √3 üç faz), standart kesitlerden düşüme ve akım taşıma değerine uyan en küçüğü. Ağırlık: kesit alanı × yoğunluk; IPE/HEA/UPN EN 10365 kg/m tablosu.
- 04.03'e `fuel` sekmesi (yol masrafı / ortalama tüketim, yakıt ya da elektrik). TAB_WORDS: yakıt, elektrik, ölçek, ağırlık.

## 1.0.63: PDF merkezi

- Yeni 13.14 PDF merkezi (hub: `pdfscan`, `pdfimg`, `pdfjoin`, `pdfpages` in `js/tools/paper.js`).
- `js/lib/pdf.js`: kendi PDF okuyucu/yazıcı. Klasik ve akış xref, nesne akışları (DecompressionStream + PNG öngörücü), artımlı güncellemeler, bozuk tabloda dosya taraması, şifreli dosya reddi. `assemble()` sayfaları (kaynaklarıyla, dışarıda kalan sayfa bağlantıları null) yeni PDF'e kopyalar, `/Rotate` ekler; `imagesPdf()` JPEG'lerden (DCTDecode) PDF; `parseRanges()`; `zip()` (sıkıştırmasız, UTF-8 adlar).
- `js/lib/scan.js`: Otsu + en büyük parlak bölge ile kâğıt köşeleri, homografi ile bilineer düzeltme, ışık dengeleme (küçült, max filtre, bulanıklaştır, böl) ile Belge/Gri/S-B görünümleri.
- Test: pikepdf/pypdf ile üretilen nesne akışlı, klasik, artımlı, doğrusallaştırılmış, bozuk xref'li, şifreli ve Chrome PDF'leri; çıktılar pypdf strict ile doğrulandı.

## 1.0.62: Yeni küp tasarımı

- Yeni `js/blurbs.js`: her araca kısa açıklama (`BLURB`); registry `t.blurb` (yoksa kategori açıklaması). sw.js önbelleğine eklendi.
- Başlık: `.cf-ic` (13cqmin, vurgu renginde yarı saydam karo) + isim. Canlı yüzü olmayan küp `.cf.still`: başlık ve gövde `display: contents`, simge karosu 38cqmin, vurgu renginden ışıklı geçiş ve gölge; isim ve `.cf-blurb` altta. Kategori satırı yok.
- `.cf-act` 19cqmin, başlık sağ boşluğu 19cqmin. Küp önizlemesi (main.js `miniCube`) aynı düzende.
- Tasarım üç varyant arasından seçildi (bilgi kartı / uygulama karosu / filigran): uygulama karosu, simge büyütülerek.

## 1.0.61: Uygulama açıklaması

- manifest.webmanifest, index.html `description` ve README girişi güncel sayıyı söyler: 95 araç + 8 oyun (103 küp; 06.11 ve 10.05 Oyun kategorisinde).

## 1.0.60: Küplerde tek düzen

- cubes.js: küp başlığı yalnızca isimdir (simge kalktı). İsim `fitFaces` ile küçültülmez; en çok iki satır (`line-clamp`). Canlı yüzü olmayan küpte tek simge, çerçeveli `cf-glyph`; kategori satırı kalktı. Küp ayar penceresindeki önizleme (main.js `miniCube`) de aynı düzende.
- `.cf.full .cf-head` diğer küplerin iç boşluğuyla aynı yerde (11/10 cqmin). Düzenleme modunda isim silme düğmesine yer bırakır ve tek satırda harfle kısalır.

## 1.0.59: Klavye ve kullanım düzeltmeleri

- main.js: bir araçtaki metin alanı klavyeyi aldığında `.tv-scroll`'a `kb` sınıfı eklenir. Başlık gizlenir, dock yapışkan olmaktan çıkar, iOS'ta klavye yüksekliği kadar alt boşluk (`--kb`) verilir ve alan görünür bölgeye kaydırılır.
- Yeni denetim betiği her araçta ve sekmede hataları, kaydırmayı, yatay taşmayı, küçük ve üst üste binen kontrolleri ölçer. Her alanda klavye taklit edilir: görünüm 520 px'e indirilir. 18 yerdeki klavye sorunu giderildi.
- 13.12 `fit` oldu (grafik `cv-flex`). 02.12 etiketleri kısaldı. 09.12 biçim seçenekleri kısaldı. 13.06 ve 13.09 dosya düğmesi kullanır. 12.12 noktaları, `.sky-loc`, `.te-step` düğmesi ve 13.01 hız düğmeleri büyüdü.

## 1.0.58: Elle çevrilen karar çarkı

- Çark (`x06.03`, chaos.js) elle tutulup savrulabilir. Bırakma hızı son 120 ms'deki açısal hızdan ölçülür.
- Sürtünme sabit artı hızla orantılı bir kısımdan oluşur (`FR_C`, `FR_V`). Her çivi biraz hız alır; `CATCH` altındaki hızda çark çividen geri seker.
- Bir turdan az dönen atış sonuç vermez. Dönen çarkı tutmak onu durdurur (`run` sayacı). Dokunma ve Çevir düğmesi eski, önceden belirlenen dönüşü kullanır.

## 1.0.57: Birleşen araçlar, 5. bölüm

- Araç sayısı 115'ten 103'e indi.
- Astronomi takvimi (12.09): yeni `acal` sekmesi (voyager.js) meteor tepe gecelerini (`METEORS`, artık modül düzeyinde), `moonPhases` ile yeni ay ve dolunayları, Güneş boylamının çeyreklerini ikiye bölerek bulunan ekinoks ve gündönümlerini tek listede gösterir. Diğer sekmeler `x12.09` (Meteorlar) ve 12.10 (Bu gece).
- Gökyüzü atlası (11.02): `x11.02`, 11.03, 11.04, 11.09, 11.10, 11.11; konum `skyShare` ile bir kez seçilir.
- Güneş sistemi merkezi (12.01): `x12.01`, 12.02, 12.12, 12.06.
- Yörünge laboratuvarı (10.13): `x10.13`, 10.03, 12.04, 12.05.
- 12.09 için yeni simge (takvim ve yıldız).

## 1.0.56: Birleşen araçlar, 4. bölüm

- Araç sayısı 129'dan 115'e indi.
- Konum merkezi (09.01): `x09.01`, 09.02, 09.12 ve 06.10 sekmeleri.
- Hareket takipçisi (02.09, artık `terra.js`'te): hız ve rota tek kayıtta. Rota `track` dizisinde tutulur; `null` duraklamayı işaretler. Eski 09.11 rotası ilk açılışta içeri alınır.
- Ağ merkezi (07.04): bağlantı, gecikme, dalgalanma, kayıp ve indirme tek ekranda. 07.05 ve 07.06 silindi. Yalnızca kendi sunucumuzla konuşur.
- Güneş merkezi (09.04) ve Ay merkezi (09.05) hub'ları: `skyShare` (hubs.js) tek konum ve tarih çubuğu verir. Hub seçeneği `share`, sekme ctx'ine `sky` olarak geçer; `locationCard` ve terra'nın `dateInput`'u bunu kullanır. Çubuk yalnızca sekmenin kullandığı alanı gösterir.
- Yeni `hijri` sekmesi (cosmos.js): Ümmü'l-Kurâ (`Intl`, yoksa tablo hesabı) ile Hicri tarih, dönüştürme ve yaklaşan mübarek gün ve geceler.

## 1.0.55: Birleşen araçlar, 3. bölüm

- Araç sayısı 140'tan 129'a indi.
- Karar ve kura merkezi (06.03): `chaos.js`'teki `optionPanel` liste paneli artık ortak. Çark (`x06.03`), Kura (06.07), Takım (06.08) ve Sırala (06.12) sekmeleri 06.03'ün deposundaki `opts` listesini kullanır.
- Renk stüdyosu (05.01): altı sekme (`x05.01`, 05.02, 05.10, 05.11, 13.10, 06.05) 05.01'in deposundaki `c` rengini paylaşır. 06.05'in küp yüzü 05.01'e taşındı.
- Görüntü düzenleyici (05.08): `x05.08` boyut, biçim ve kaliteyi tek seferde uygular. 05.09 silindi; 13.11 En-boy oranı bir sekme oldu.
- Kamera yardımcısı (05.05): Büyüteç ve Ayna (05.12) birleşti. Eski 05.12 bağlantısı ön kamerayla açılır.
- Yeni simgeler: Renk stüdyosu (palet), Kamera yardımcısı (kamera).

## 1.0.54: Birleşen araçlar, 2. bölüm, Zikirmatik

- Araç sayısı 146'dan 140'a indi (yedi araç birleşti, bir yeni araç eklendi).
- Yeni `js/tools/count.js`: Sayaç (13.01; Tık sayacı + Sonsuz sayaç) ve Zikirmatik (13.13; zikir listesi, hedefler, tesbih SVG'si, tesbihat sırası, küp yüzü).
- Kod dönüştürücü (08.08) bir hub: `x08.08` metin kodlamaları (ASCII, Mors, Base64'ün yerini aldı), `04.09` sayı tabanı sekmesi.
- Metin düzenleyici (08.04): büyük-küçük harf, tekrar temizleyici ve satır sıralayıcının yerine işlem zinciri. Metin analizörü (08.02): kelime ve karakter sayacının yerine.
- Eski kimlikler (08.03, 08.06, 08.07, 08.09, 08.10, 04.09, 10.10) `MERGED` ile yeni araçlara yönlenir.

## 1.0.53: Birleşen araçlar, 1. bölüm

- Araç sayısı 157'den 146'ya indi. Yeni birleşik araçlar `js/tools/hubs.js`'te: Rastgele seçici (06.01), Aydınlatma (05.06), Kozmik ölçek (12.08), QR merkezi (05.04), Ekran test merkezi (07.10), Rastgele veri (06.09).
- Altyapı: `ctx.hub(tabs)` (main.js) her sekmede eski aracın kendi kodunu, kendi kayıtlı verisiyle çalıştırır. Hayatta kalan aracın eski kodu `x` önekli iç kimlikle sekme olur. Eski kimlikler `MERGED`'de; verileri artık silinmiyor.
- QR: Wi-Fi, kişi kartı (vCard) ve konum formları; okuyucu geçmiş tutar, Wi-Fi/vCard/konum kodlarını tanır.
- `TOOL_SYS`: Taş-kâğıt-makas (06.11) ve Baloncuk patlatma (10.05) kimlik değiştirmeden Oyun kategorisinde.

## 1.0.52: Yeni liste ile karar çarkı, Astronomi kategorisi

- Karar çarkı: daha tok renkler; seçenekler tek dokunuşla açılan ayrı bir listede, satır satır düzenleniyor; her yeni satır yeni bir dilim. Liste açıkken çark üstte küçülüp görünür kalıyor. Ana ekranda yalnızca çark kaldığı için çark büyüdü.
- Gökyüzü (11) ve Gezegenler (12) kategorileri Astronomi adıyla birleşti. Araç kimlikleri değişmedi (`SYS_ALIAS` 12 → 11), böylece küp yerleşimleri ve kayıtlı veriler aynen kaldı.

## 1.0.51: Efekt sesleri biraz daha kısık

- Efekt kanalı bir kez daha yarıya indi (`EFFECTS = .25`): ilk seviyenin dörtte biri. Araç sesleri değişmedi.

## 1.0.50: Efekt sesleri yarıya indi

- Arayüz ve oyun efektlerinin geçtiği ses kanalı %50 kısıldı (`js/feedback.js`, `EFFECTS`).
- Metronom, ton üreteci, alarm ve zamanlayıcı bipleri bu kanaldan geçmediği için seviyeleri değişmedi.

## 1.0.49: Küpler artık birbirine çarpmıyor

- Ana ekran küpleri hiçbir animasyonda kendi hücresinin dışına taşmıyor. Eskiden sallama, başlığa dokunma ve sayfa geçişi küpleri zıplatıp büyütüyordu; büyük küpler komşularının üstüne 13 px'e kadar biniyordu.
- Bu dalga artık yerinde, içe doğru bir nefes. Açılışta ve yeni küp eklenince küpler yukarıdan düşmüyor, yerinde beliriyor.
- Kural kodda da var: basılı tutulup sürüklenen küp dışında hiçbir küp ölçeği 1'i geçemiyor.
- Yarıda kalan bir hareket bir saniye içinde kendiliğinden düzeliyor. Bir animasyondaki hata artık diğer animasyonları dondurmuyor.

## 1.0.48: Büyük cetvel, yeni karar çarkı

- Cetvel kartın tamamını kaplıyor (solda cm, sağda inç); tam ekran modunda bütün ekranı kaplar.
- Cihaz tanıma: iPhone/iPad ekran boyutundan, Android model adından (yalnızca cihazda okunur). Liste `js/lib/screens.js`.
- Ayar sekmesi: hazır modeller, PPI ya da ekran boyu girişi, cetvel üzerinde banka kartıyla ayar.
- Karar çarkı: temaya uyan yeni çizim, üstte ibre, ortada Çevir; seçenekler etiket olarak; karıştır ve kazananı çıkar.

## 1.0.47: Eşini Bul ve Kat Kat temada

- Eşini Bul'un kartları (arka ve yüz) temanın renklerinden; ana ekrandaki küple aynı görünüm.
- Kat Kat'ta boyalı gökyüzü yerine temanın zemini; bulut, yıldız, zemin ve yazılar tema renklerinden.
- Paylaşım kartındaki oyun resminin arkası temanın zemin rengi.

## 1.0.46: QR stüdyosu

- Yeni `js/lib/qrstyle.js`: modül şekilleri (`DOTS`), köşe çerçevesi/merkezi (`EYES`), `PRESETS`; tek geometri (SVG yol verisi, modül biriminde) → `qrSvg()` ve `qrCanvas()` (Path2D). Logo için ortada boşluk bırakılır, logo varken hata düzeltme H.
- 05.04 QR üretici (`optic.js`) sekmeli: İçerik · Hazır · Desen · Renk · Logo. Resim logosu cihazda 256 px'e küçültülüp araç verisinde saklanır. Kontrast ve ters renk uyarısı.
- Yuvarlak çerçevede kare merkez hafif yuvarlatılır (keskin köşe halkaya çok yaklaşıyor, okuyucular kaçırıyordu). 198 stil/logo birleşimi zxing ile tam ve yarım boyda okundu.

## 1.0.45: Işık Topu raketi

- `arcade2.js` `stepBall`: raket sekmesini yapan `b.dx = …; b.dy = …; b.y = py - BR;` satırı aynı satırdaki `//` yorumunun içinde kalmıştı (1.0.33'ten beri). Top rakete değince yön değiştirmiyor, içinden geçip düşüyordu. Kod yorumdan çıkarıldı.

## 1.0.44: Uyumlu oyun küpleri

- Oyun küpü önizlemeleri (`faces.js` 14.01–14.06) arka plan boyamıyor: tuval temizlenir, küpün kart rengi görünür. Ateşböceği ve Kat Kat zemini `mix(T.card, yeşil)`; `theme()` artık `card` da veriyor.
- `.cf.game .cf-head` özel stilleri kalktı; oyunların adı da `.cf.full .cf-head` gibi kart rengi gölgeyle yazılır.
- Işık Topu duvarı küp adının altından başlar (`hdr`), Eşini Bul ızgarası `inset: 27cqmin 9cqmin 9cqmin`; kart arkaları `--accent` + `--card` karışımı.
- `fieldBg()` oyunun rengini karıştırmıyor: oyun alanı araç sayfalarıyla aynı parıltı → zemin geçişi.

## 1.0.43: Obsidyen biraz koyulaştı

- Obsidyen `--bg` #21242c → #16181e, `--bg-glow` #2b3342 → #212732 (1.0.41'deki +10 parlaklık +5'e indi). `SKINS.obsidian.bg` ve `lib/arcade.js` yedek değerleri aynı.

## 1.0.42: Düz ana ekran

- Ana ekran tamamen 2B: sayfa dönüşü `rotateY` yerine `translateX` kayması (`Board.slide()`), dünya katmanında `perspective` yok, küpler `translate() scale()` ile çizilir (yaydaki rx/ry eğimi artık çizilmez), düzenleme çevirmesi `scaleY`, önizleme küpü yalnızca ölçeklenir. `.cb-face` artık `will-change` taşımıyor. iOS'ta 3B katmanların küplerin arkasında eski konumda kalması giderildi.

## 1.0.41: Daha açık Obsidyen

- Obsidyen `--bg` #0b0c0f → #21242c, `--bg-glow` #171b23 → #2b3342 (HSL parlaklığı +10). `SKINS.obsidian.bg` (tarayıcı çubuğu rengi) ve `lib/arcade.js` yedek değerleri aynı.

## 1.0.40: Eşit küp aralıkları

- Paralaks tümüyle kaldırıldı (`setupParallax`, `Board.setParallax`, `tilt` yayı, `settings.parallax`; eski kayıtlardan silinir). iOS hareket iznini ilk dokunuşta verdiği için gölgeler o andan sonra tutuluş açısına göre kayıyor, aralıklar düzensiz görünüyordu.
- `.cb-shadow` küple aynı boyutta (`inset: 0`), `0 1px 3px` + `0 5px 12px -7px`: aralığa taşmaz. Gölge yalnızca basma ve kaldırmada (düzenleme, sürükleme) değişir; durağanken dönüşümü boştur.

## 1.0.39: Düz küpler

- `cubes.js`: küp iki katman (gölge, yüz). `walls()` artık yalnızca gölge birimi `e`'yi verir (`sw = tw = 0`); yüz hücreyi doldurur (`fw = cw`, `fh = ch`, `r = ro`). Taban (`.cb-skirt`) kaldırıldı.
- `applyBlock()`: yüz hücresinde sabit, yalnızca çevirme dönüşümü alır. Basma, kaldırma ve paralaks gölgenin konumu, ölçeği ve opaklığıyla anlatılır; basmada blok `scale` ve hafif `rotateX/Y` alır.
- `.cb-face`: kontur yok; koyu temalarda yalnızca üst kenarda %4,5'lik ışık çizgisi, gölge `0 1px 2px`. Kitaplık `.tile-cube` aynı biçimde; basınca `scale(.95)`.

## 1.0.38: Pusula ibresi

- `lib/heading.js` `headingTracker()`: ilk okuma veren olay türüne (`deviceorientationabsolute` ya da `deviceorientation`) bağlı kalır, diğeri ancak 1 sn sessizlikten sonra devralır; `webkitCompassHeading < 0` okumaları atılır; son okumadan 90°'den fazla sapan bir değer, birbirine 25° yakın üç okumayla ve 120 ms boyunca tekrarlanmadıkça kabul edilmez. `step(dt)` gösterilen açıyı kare başına `1 − e^(−dt/τ)` ile yaklaştırır ve sarılmamış `turn` açısını verir.
- Pusula (02.06), Kıble (09.06) ve pusula küpü bu izleyiciyi kullanır; ibre `ctx.loop` / `animLoop` içinde çizilir, kadranlardaki CSS `transition` kaldırıldı.

## 1.0.37: Temaya uyan oyunlar

- `lib/arcade.js` `theme()`: `--bg`, `--bg-glow` ve açık/koyu bilgisini bir kez okur, `data-skin` değişene kadar saklar; `ink(a)` koyu temada beyaz, açıkta koyu yarı saydam çizgi rengi verir. `onTheme(fn)` tema değişince çağrılır (oyun kabuğunda `sh.onTheme`, araç kapanınca bırakılır).
- `fieldBg(tint)`: oyun alanının CSS arka planı, temanın parıltısından tabanına radyal geçiş, oyunun kendi renginden %16 ton.
- Blok Yağmuru, Yılancık, Işık Topu, Eşini Bul alanları `fieldBg`; önceden bir kez çizilen kuyu, ızgara ve kenarlar `ink` ile. Ateşböceği göğü ve tepeleri, Kat Kat'ın `skyAt()` aşamaları tema renkleriyle karıştırılır.
- `faces.js` oyun önizlemeleri aynı renkleri kullanır; açık temada oyun küpü başlığı koyu yazılır.

## 1.0.36: Birleşen araçlar, ince küpler

- Dokuz araç birleşti, sayı 166'dan 157'ye indi (151 araç + 6 oyun). `registry.js` `MERGED`: eski id → [yeni id, sekme]. `07.01/07.02/07.03 → 07.13` Cihaz merkezi, `02.04 → 02.03` Su terazisi, `02.07 → 02.08` İrtifa ve basınç, `03.09 → 03.08` Gürültü üreteci, `04.02 → 04.01` Hesap makinesi, `04.04/04.05 → 04.03` Ticari hesaplayıcı.
- `store.js` yüklenirken eski küpleri yeni araca çevirir (yeni araç zaten panodaysa eski küp kalkar), son kullanılanları eşler, 04.02 geçmişini 04.01'e, 04.05 oranını 04.03'e taşır. Yedekten geri yüklemede de aynısı yapılır. `#/t/<eski id>` bağlantıları yeni araca ve ilgili sekmeye gider.
- `ui.js` `startTab(S, key, def, allowed)`: birleşik araç sekmesini kendi anahtarında saklar; uygulamanın bıraktığı tek seferlik `tab` ipucu (eski bağlantı, arama sözcüğü) bir kez kazanır. `registry.js` `tabFor(id, q)`: "kdv", "indirim", "pembe", "batarya", "bilimsel" gibi sözcükleri sekmeye çevirir; kitaplıktan açarken uygulanır.
- Cihaz merkezi (`extra.js` 07.13): beş sekme, `lib/device.js` ölçümlerinin kartları ve sekmeye özgü ayrıntılar (pil durumu, donanım listesi, depolama kotası ve kalıcı depolama isteği). Küp yüzü `face` seçimini (en fazla 3) okur.
- Gürültü üreteci: mavi (pembenin farkı) ve mor (beyazın farkı) gürültü; beşi de RMS .16'ya eşitlenir.
- Küpler: `cubes.js` `walls(cw, ch)` sabit ince kenar (`e = 5%`, en az 4 px); Ayarlar'daki Küp derinliği kaldırıldı. `toolview.js` açılış/kapanış: `fade()` ile opaklık ve `scale(.955 → 1)`, 240/200 ms; küp açıkken yüzünü korur.
- Metronom `tapAt()`: 3 sn'den uzun aralık sıfırlar, en fazla 5 dokunuş tutar, son aralığa ±%18 yakın olanların ortalamasını alır, 30–260 BPM.
- Cetvel `estPxmm()`: iPhone 153/163 ppi, iPad 132 (mini 163), Android 160, Mac 113/96, masaüstü 96; kart kalibrasyonu `pxmmCal` olarak ayrı saklanır.

## 1.0.35: Oyun ve zamanlayıcı düzeltmeleri

- Oyunların duraklatma ekranına `ghostBtn('Ana menü', ready)` eklendi (altı oyunun hepsi).
- Yılancık: ağız (`mouth` 0…1) baş meyveye bitişikken tam, iki kare önündeyken yarı açılır ve meyveye doğru bakar; yiyince hızla kapanır.
- Blok Yağmuru: basılı aşağı tuşunda adım süresi `max(.028, .16 / (1 + 6·t))` sn; saniyede ~6 satırdan 0,8 sn'de ~35 satıra çıkar.
- `timers.js` `parkStray()`: her saniye, açık olmayan ve hiçbir ana sayfada küpü bulunmayan zamanlayıcıları (01.01, 01.02, 01.03, 01.13, 01.14) duraklatır; kalan süre saklanır, alarm çalmaz.

## 1.0.34: Yeni görünüm

- **Tema altyapısı:** renkler `html[data-skin="light|obsidian|field"]` üzerindeki değişkenlerden gelir (`--bg`, `--card*`, `--btn-*`, `--well*`, `--accent*`, `--knob-*`, `--track`, `--dial`, `--screen`…). Bileşenler yalnızca bu değişkenleri kullanır; tema değişince şekil ve yerleşim aynı kalır. `data-theme` (light/dark) eski araç CSS'i için hâlâ ayarlanır. Eski `theme`/`style`/`accent` ayarları `store.js` içinde light ya da obsidian'a taşınır.
- **Küp yüzü:** üstte simge + ad satırı (`.cf-head`), altında canlı içerik. Simgesiz küplerde simge bir kuyu (`.cf-glyph`) içinde. Özel küp rengi yalnızca vurguyu (`--gc`) değiştirir. Uzun adlar en çok %20 küçülür, sonra üç noktayla kesilir.
- **Oyun küpleri** (`.cf-gbox`) küpün tamamını doldurur; tahta, oyun renginde bir zeminin ortasına çizilir.
- **Kaydırmasız düzen:** Hızlı not `ctx.fit` ile tek ekranda; notlar ‹ › ile, uzun metinde yazı 18 → 12 px küçülür, ancak bundan da uzun bir not kutunun içinde kayar. Geri sayımın hazır süreleri sarılan bir ızgarada.
- Ayarlar › Görünüm: önizlemeli tema seçici (`.th-pick`). Döner düğme aynı şekilde kaldı; renkleri temadan gelir.

## 1.0.33: Üç oyun daha

- **14.04 Işık Topu** (`js/tools/arcade2.js`): 100 birim genişliğinde alan, yüksekliği ekrana göre 110–185. Top alt adımlarla ilerler (en çok 0,7 birim), daire–kutu çarpışması; raketten dönüş açısı vuruş noktasına göre (±60°, tam dik değil). Bölümler tohumlu rastgeleyle üretilir (duvar, piramit, dama, merdiven, elmas, aynalı rastgele); 3. bölümden üst sıralar iki vuruşluk. Kapsüller: Geniş (14 sn), Üç top (en çok 9), Yavaş (10 sn), +1 can (en çok 5). Kombo puanı, bölüm bonusu, 3 can.
- **14.05 Kat Kat:** kat 6 birim; ±%4 (en az 1,5 birim) içinde bırakmak tam isabet sayılır ve oturur, üçüncüden sonra her tam isabet katı 4 birim büyütür (en çok 70). Hız 36 → 90 birim/sn. Gökyüzü `skyAt()` ile yüksekliğe göre gündüz → gün batımı → gece → uzay; oyun bitince kamera bütün kuleyi gösterecek kadar uzaklaşır.
- **14.06 Eşini Bul:** DOM kartları, CSS 3B çevirme; simgeler `TOOL_ICONS`, renkler kategori renkleri (her çift mümkünse başka kategoriden). 3×4 / 4×4 / 4×5, yatayda satır–sütun yer değiştirir. Yıldız: hamle ≤ 1,5×çift → 3, ≤ 2,2×çift → 2. Rekor boyut başına en az hamle (`best_<boyut>`) ve en kısa süre.
- Ortak çerçeve `arcade.js` içinden adlı dışa aktarımlarla paylaşılır (`shell`, `keyboard`…); `shell` artık canvas yerine hazır bir alan da alabiliyor. Yeni çizim yardımcıları `js/lib/arcade.js`: `brick`, `skyAt`, `slab`.
- Küpler: Işık Topu (raket topu kendisi izler), Kat Kat (kule kendini kurar), Eşini Bul (gördüğünü hatırlayan kartlar).

## 1.0.32: İki tuşlu Yılancık, görünür bırakma

- **14.02:** göreli dönüş: `turn(-1|1)`, sol = `[dy, -dx]`, sağ = `[-dy, dx]`; 2 dönüşlük kuyruk. Kaydırma ve dört yön tuşu kalktı; dokunma alanın yarısına göre döner, alt şeritte iki tuş, yatay telefonda iki köşe tuşu, klavyede ← → / A D.
- **14.01:** sert bırakma `slam` durumu: saniyede ~42 satır, kare kare çizilir, yere değince kilitlenir (iz + sarsıntı); bu sırada girdi alınmaz. Düşüş satırlar arasında ara konumla (`slide`) çizilir; hızlı iniş en çok saniyede 20 satır.

## 1.0.31: Daha sessiz dokunuşlar

- `js/feedback.js`: gündelik arayüz sesleri (`tick`, `select`, `press`, `release`, `thock`, `arrive`, `flip`, `page`, `open`, `close`) `SOFT = .55` kazançla çalar (≈ −5 dB). `limit`, `success`, `error`, `lock`, `drop`, `lift`, alarm ve araç sesleri (`beep`) değişmedi. Ses düzeyi ayarı bunların hepsinin üstünde yine geçerli.

## 1.0.30: Üç oyun

- **Oyun kategorisi (14):** `js/tools/arcade.js` (araçlar) ve `js/lib/arcade.js` (araçla küpün paylaştığı parçalar: parça şekilleri, 7'lik torba, blok sprite önbelleği, ateşböceği ve saz çizimi, küp otopilotları). Adlar, renkler, çizimler ve sesler Toolest'in kendi tasarımı; hiçbir oyunun adı, görünümü, sesi ya da bölümü kullanılmadı.
- **14.01 Blok Yağmuru:** 9×18 kuyu, 2–6 kareli on bir şekil, duvar itmeli döndürme, saklama, sıradaki üç parça, iniş göstergesi (köşe işaretleri + ışık), 0,5 sn kilit gecikmesi (15 harekete kadar yenilenir), satır puanı 100/250/450/800 × seviye, zincir ve art arda (×1,5) bonusu, temiz tahta bonusu, her 10 satırda seviye. Oyun bitince yığın dağılır. Dokunma hareketleri + 5 tuş (basılı tutunca tekrar) + klavye (← → ↓ ↑ Z X boşluk C P).
- **14.02 Yılancık:** ızgara ekrana göre seçilir; adımlar arası ara konumla akıcı çizim; 3 dönüşlük girdi kuyruğu; duvarlı/geçişli kip (rekor kip başına), üç hız, her meyvede hızlanma, 7 sn'lik altın meyve. Başlangıç ekranında otopilot oynar.
- **14.03 Ateşböceği:** dünya 100 birim yüksekliğinde (her ekranda aynı zorluk); yerçekimi, kanat çırpma, daralan aralık ve artan hız; parıltılar +1; paralaks tepeler, ay, yıldızlar, çimen. Dokunma, boşluk/↑/W.
- **Ortak:** puan satırı, ses aç/kapa (`fb.beep`, araç ses kanalı), duraklat; sayfa gizlenince ya da pencere odağı gidince duraklar; rekor `store.tool(id)` içinde `best`. Yatay telefonda (`orientation: landscape` ve `max-height: 560px`) alt tuş şeridi gizlenir, tuşlar alanın alt köşelerine geçer.
- **Küpler:** üç oyunun canlı yüzü (`js/faces.js`): blok otopilotu (en düz sonucu seçen arama), yılan otopilotu (BFS + yer kontrolü), ateşböceği otopilotu. Oyun ekranı `.cf-gbox` kutusunda, adın üstünde. Tek, yatay, dikey.
- **Varsayılan düzen:** 3 sayfa. Sayfa 2: kronometre, geri sayım, pusula, hızlı not, Blok Yağmuru (dikey), el feneri, tık sayacı. Sayfa 3: Yılancık, QR okuyucu, zar, karar çarkı, Ateşböceği, su terazisi, birim dönüştürücü, güneş. Çıkanlar (kitaplıkta duruyor): ay evreleri, metronom, Game of Life, çift sarkaç, akışkan, güneş sistemi.
- **Sürüm notları:** kurum ve marka adları notlardan çıkarıldı (uygulama içi ve README sürüm bölümleri). Yasal metinlerdeki marka bildirimi yerinde.

## 1.0.29: Profesyonel su terazisi, akışkan kum saati

- Su terazisi (02.03): yerçekimi vektörü ekran eksenlerine çevrilir (`screen.orientation.angle`). Yüzey kipinde `x = atan2(-sx, |sz|)`, `y = atan2(sy, |sz|)`; kenar kipinde `phi = atan2(sx, sy)`, en yakın 90°'ye göre kenar açısı ve `asin(sz)` yatıklık. Kip geçişi histerezisli (|sz| < .55 kenar, > .75 yüzey). Üstel yumuşatma (τ = .12 sn), sakinken döngü uyur. İki adımlı kalibrasyon: iki okumanın ortalaması telefon hatası, yarı farkı yüzey eğimi.
- Kum saati (`lib/sandglass.js`): 2600 tane, daha düşük sürtünme, serbest düşüşte yanal sönüm, boğazdan geçen tane ortalanır; akış ipi yalnız duran tanelerden hesaplanan yığın tepesine kadar çizilir; hızlı tanelerde hareket izi. Kum saati döngüsü sınırsız kare hızında (`{ fps: 0 }`).
- Büyük yüzler: 01.01, 01.02, 01.03, 01.06, 01.12, 01.14, 02.06, 06.01, 06.05, 07.01, 07.03, 07.04, 09.04, 09.05, 09.09, 10.09, 11.06, 13.01. Dikey küp yatay ekranda kısa kaldığında (`@container (min-aspect-ratio: 1/1.85)`) listeler sıkışır.
- Varsayılan düzende `01.05:w` ve `01.07:t`; sayfalar hücreye göre bölünür (`paginate`). Yeni `big` ipucu.
- Performans: araç modülleri `js/tools/index.js` manifestiyle tembel yüklenir, boşta sırayla önceden yüklenir; `ctx.loop` 60 kare sınırı ve `false` dönünce uyku; küp yazı sığdırma ölçümleri toplu (`fitFaces`), değişmeyen yüz ölçülmez; yazı tipi ısıtma parçalara bölündü; araç görünümü pencere boyunu önbellekte tutar. Ölçümler (4× CPU): açılış TBT 850 → 413 ms; ana ekran boşta %8,9 → %5,2, 8 sn'de yerleşim 209 → 111.
- Denetim düzeltmeleri: 12.09 kalan gün takvim günüyle (`Math.ceil` 23:00 zirvesinde bir fazla sayıyordu); Ay yerçekimi 1,62; `gauge` veri yokken sıfırdan geçen ölçekte ibreyi sıfırda tutar; 09.01 istatistikler iki sütun; 11.10, 06.03 ve analog saatte tuval çok küçükken negatif yarıçap koruması; `Board.pack` ölçülmeden önce 2×4 varsayar; JSON örneğinde araç sayısı 160.

## 1.0.28: Büyük küpler

- Pano modeli: bir sayfa her zaman 8 hücre tutan sıralı bir giriş listesi; girişin `size`'ı `'w'` (2×1) ya da `'t'` (1×2) olabilir. Konumlar her yönelim için yeniden hesaplanır (`Board.pack`: satır satır ilk boş yer). Sığmayan büyük küp önce döndürülür, sonra tek küp olur. Bloklar girişlere kimlikle bağlanır (`resync`).
- Boyut değişimi (`setSize`): büyürken hemen sonraki boş hücreyi alır, küçülürken arkasında boş hücre bırakır; taşan küpler ilk yer olan sayfaya (gerekirse yeni sayfaya) gider (`settlePage`), `onMoved` bildirir.
- Sürükleme hücre bazlı: parmağın altındaki hücrenin sahibiyle yer değiştirilir; başka sayfaya bırakınca iki sayfa da 8 hücreye oturtulur.
- Ayarlar: düzenle sayfasında “Küp boyutu”; canlı küplü araçların sabitleme düğmesi `cubeSheet` açar (boyut + ana ekrandan kaldır).
- Büyük yüzler: 01.04, 01.05, 01.07, 01.08, 07.13, 13.04 boyuta göre yeniden kurulur (`api.size()`); diğerleri büyür.
- `sanitize`: 8 hücreyi aşan sayfanın son küpleri hemen arkasına açılan sayfaya geçer (boyut korunur). Yedek kontrolü `size`'ı korur; birleştirerek içe aktarma sayfaları hücreye göre doldurur. Kaldırılan büyük küp geri alınınca boyutuyla döner.
- Performans (Ç08 ölçümü, 4× CPU yavaşlatma): kronometre dururken aynı kareyi yeniden yazmaz (boşta ana iş parçacığı %51,9 → %11,7); analog saat “Tık tık” kipinde yalnız saniye değişince çizer (%25 → %14). 40 araç × 5 aç-kapa turunda heap büyümesi −0,01 MB.

## 1.0.27: Uzun ekranlar, pusula, sensörler

- iOS ana ekran uygulaması (black-translucent + viewport-fit=cover) açılışta ekrandan bir durum çubuğu kısa yerleşim kutusuyla başlıyor (15 Pro Max'te 932 yerine 873 pt) ve sabit katmanlar orada bitiyordu. `@media (display-mode: standalone)` altında `html, body { height: 100vh }` ve `html { min-height: min(100lvh, calc(100% + env(safe-area-inset-top))) }` (WebKit 301108 / 301994).
- Uzun ekran: 430×932'de 77 araç içeriğin altında 120 px'ten fazla boşluk bırakıyordu. Tek ekran (`fit`) olmayan araçlarda `.tool-body` sütun; ana kart (`ctx.hero` ya da ilk görünür kart) `flex-grow: 1` + `align-content: center` (blok kutuda hizalama, kartın kendi düzeni değişmez). Kaydırmalı 47 aracın öğe geometrisi değişiklik öncesiyle birebir karşılaştırıldı: aynı. Notlar ve kelime sayacında yazı alanı büyür, kontrol listesinde liste kartı.
- Pusula: kadran açısı sarılmadan tutulur (CSS geçişi 359°→0° tam tur dönmez); kadranda tek, kuyruksuz kuzey oku; sabit yön işareti ince çizgi. Küp yüzünde de aynı ok.
- Sensörler: `sensors()` / `motionStart()` kapı düğmesi olmadan başlar. iOS'ta `primeMotion()` hareket iznini aracı açan dokunuşta ister (`openTool` / `swapTool`); bağlantıdan açılınca ilk dokunuşta. `geoWatch()` açılışta konum izler. Cihaz durumu ve manyetik alan da kendiliğinden başlar.
- Renkli stil: beyaz yazılı küpte `--c` = `inkPair(c).fill` (iOS mavisi #0975E3). Ana ekran kontrastı 4 stil × 2 tema: 0 eşik altı.
- Ses: ekrana dokunulmadan ses denenmez (Chrome "AudioContext was not allowed to start" uyarısı).

## 1.0.26: Stil kontrastı, titreşim

- Ana ekran kontrastı dört küp stili × iki tema tarandı. Aura ve Grafit temiz; Renkli ve Porselen'de `.cf-cat`, `.cf-sub`, `.cf-dv-l` ve canlı küp adı daha opak. Kalan tek eşik altı: beyaz yazı + iOS mavisi küp (#0A84FF, 4,3:1) — renk değişikliği tasarım kararı.
- `fb.haptic` / `fb.alarm`: `navigator.userActivation.hasBeenActive` değilse titreşim çağrılmaz (Chrome hatası: "Blocked call to navigator.vibrate").
- Kaynak testi: mikrofon (6 araç), kamera (3) ve GPS takibi (3) araçtan çıkınca kapanıyor.

## 1.0.25: Dar ekran düzeni

- 320 px genişlikte her araç tarandı (`scrollWidth` ve ekran dışına taşan yaprak öğeler): 13 araçta içerik sağdan kesiliyordu.
- `.seg` (≤380 px): `flex: 1 1 auto`, 12,5 px, kelime sınırında iki satır; düğme en az en uzun kelimesi kadar geniş, kaydırma göstergesi (`seg-thumb`) gerçek genişliği izler.
- `.tool-dock` (≤380 px): 16 px yazı; üç ve daha çok düğmede satır sarılır (iki sütun). Her genişlikte `min-width: 0` + üç nokta güvencesi.
- 05.10 palet ızgarası `minmax(0, 1fr)`.
- Cetvelin kalibrasyon kutusu bilerek gerçek kart boyutunda (85,6 mm), dar ekranda kenardan taşabilir.

## 1.0.24: Erişilebilir renkler (ürün incelemesi R01, D12)

- **Kontrast taraması:** iki temada ana ekran, kitaplık, ayarlar ve 160 aracın her biri; metnin arkasındaki gerçek piksellere göre WCAG oranı (normal metin 4,5:1, büyük metin 3:1). İlk taramada açık temada ~480 metin eşiğin altındaydı; şimdi yalnızca bilerek soluk bırakılanlar (hesap makinesinde canlı önizleme, odak dışı satırlar, yanıp sönen ayraç) kaldı.
- **Renk belirteçleri:** `inkPair(hex)` (`js/cubes.js`) dolgu üstündeki yazı için siyah ya da beyaz seçer; beyazda dolguyu 4,5:1'e kadar koyulaştırır (`--accent-fill`). `accentText(hex, light)` vurgu rengini yazı olarak kullanırken temaya göre koyulaştırır ya da açar (`--accent-text`). Araç görünümü kendi renginde de aynısını yapar, tema değişince yeniden hesaplar (`ToolView.retheme`). Durum yazıları için `--good-text`, `--bad-text`, `--warn-text`.
- **Kadran:** `.knob-value` yazısı her temada açık renk (kapak iki temada da koyu).
- **Hesap makinesi:** başta işlem tuşu → `0 ÷ …`, art arda işlem tuşu → sonuncusu geçerli (× ya da ÷ ardından eksi kalır), bir sayıda tek ondalık ayırıcı.
- `lineChart` açıklaması: seri rengi yalnızca noktada, ad ve değer metin renginde.
- **Kullanım testi:** 160 aracın her birinde alanlar dolduruldu, kaydırıcı ve seçimler değiştirildi, düğmelere basıldı, tuvallere dokunuldu: hiçbir araçta hata yok. Hesaplama sonuçları elle doğrulandı (yüzde, indirim, KDV, birim, kesir, geometri, denklem, yaş, renk, ışık yılı, hash, Base64, Mors). Ayrıca sıra gerektiren 15 kullanım senaryosu (BPM, Ay takvimi, sayaç, liste, not kalıcılığı, URL temizleme, zar, yazı tura…).
- Yüzde aracında Türkçe ek sayının okunuşuna göre (`possessive`), bilimsel gösterimde virgül, URL çözümleyicide boşluklu alan adı reddi.
- LogSpace yazımı tarandı: metinlerde her yerde "LogSpace", küçük harf yalnızca adreslerde.

## 1.0.23: Yükleme, çevrimdışı, sorun bildirme (ürün incelemesi R01, dördüncü aşama)

- **Uygulama grubu (E09):** Ayarlar › Uygulama: "Uygulama olarak yükle" (`beforeinstallprompt` varsa doğrudan, iOS'ta Paylaş › Ana Ekrana Ekle adımları, kuruluysa bunu söyler), "Çevrimdışı kullanım" (`caches.has('toolest-v'+VERSION)` ile önbelleğin hazır olup olmadığı), çevrimdışı/çevrimiçi bildirimleri. Sonucu olmayan araçta paylaş düğmesi araç bağlantısını açar (`#/t/ID`).
- **Sorun bildir (E11):** sayfadaki son 10 hata (`error`, `unhandledrejection`) bellekte tutulur. Rapor metni sürüm, tarayıcı, ekran, tema ve açık araçtan oluşur; gönderilmeden önce tamamı gösterilir, `mailto:` ya da kopyala. Kullanıcı verisi (not, yer, pano, araç verisi) hiç eklenmez. ⓘ yardımında "Bu araçla ilgili sorun bildir".
- **iPhone şeritleri:** iOS sabit (`position: fixed`) katmanları durum çubuğunun ya da alt çubuğun altına her zaman uzatmıyor; kalan şerit sayfanın kendi zeminini gösteriyordu (düz siyah). Kök öğe artık ana ekranın ışığını (`--amb`) ve açık aracın üst ışığını (`html.tool-on`) aynı konumda boyuyor; `body` saydam.
- Analog saat kadranındaki eski ad (USELESSLESS) TOOLEST oldu.

## 1.0.22: Geri sayım, kronometre, kum saati

- **Geri sayım (01.02):** kadranın üstünde SVG halka (`.cd-ring`, kalan oran `stroke-dasharray`), saniyede bir tur atan kuyruklu nokta (`.cd-sal`, `conic-gradient` + maske; saniye değişirken tepeden geçer), ortada salise. `knob.setDisplay(text, tail)` küçük bir kuyruk (salise) alır; `setDisplay(null)` göstergeyi kadranın kendi değerine bırakır. Son 10 sn turuncu, duraklatınca yanıp söner.
- **Kronometre (01.01):** 60 sn kadran (dış ibre dakikada, nokta saniyede bir tur), içte bu turun yayı ve en hızlı turun işareti, kenarda tur bitiş noktaları. Tur satırında önceki tura göre ±fark; en hızlı / en yavaş / ortalama; `ctx.share` turları verir; klavye Boşluk / L / R (odaklı düğmede Boşluk ve Enter düğmeye kalır).
- **Kum saati (01.13):** `SandGlass.draw` yeniden: koyu kum gövdesi + dört tonda yuvarlak taneler + ışık yönünde parıltı, camda kenara doğru koyulaşan renk, eğri yansıma çizgileri, çift çizgili kenar, ceviz çerçeve (tornalı direkler, dudaklı kapaklar, damar çizgileri). Işık ekranın sol üstünde sabit kalır, cam dönse de.

## 1.0.21: Katalog ve veri (ürün incelemesi R01, üçüncü aşama)

- **Ortak konum (E07):** `placeButton` (`js/ui.js`) önce ortak konumu (`_global.loc`) okur; bir araçta seçilen yer bütün konum araçlarına ve küplere geçer. Ayarlar › Konum (seçici, "Konumu unut" → `store.forget('loc')`).
- **Küplerde yer etiketi (D11):** `FACES` girişinde `place: true` ve `src` (hesap kaynağı); küp altında şehir ya da "İstanbul · varsayılan", ekran okuyucu etiketinde kaynakla birlikte. Namaz ve güneş küpleri konum ya da yöntem değişince yeniden hesaplar (önceden ertesi güne kadar eski yerde kalıyordu).
- **İzin ve destek (E03):** `NEEDS` (`js/registry.js`) araçların kamera/mikrofon/konum/hareket/pil gereksinimini zorunlu ve isteğe bağlı olarak tutar; `js/caps.js` cihaz desteği ve Permissions API durumu. Kitaplık karosunda rozet (desteklenmiyorsa soluk), ⓘ yardımında "Gerekenler", Ayarlar › İzinler ve cihaz desteği paneli. Hiçbir izin buradan istenmez.
- **Paylaşım sözleşmesi (E04):** paylaş düğmesi önizleme sayfası açar: görsel kart, metni kopyala, `.txt`, `.csv` (noktalı virgül + BOM), görseli indir. `resultText` / `resultCsv` (`js/share.js`) her araç için aynı biçim. Paylaşılan çıktıların metni `_outputs` altında en çok 30 kayıt, araç başına temizlenebilir.
- **Yedek (E06):** dosya biçimi v2 (`appVersion` eklendi; v1 dosyaları okunur). İçe aktarmada "Yedekle değiştir" ya da "Birleştir" (`planImport`: eklenecek küpler, üzerine yazılacak / korunacak araç verisi önceden yazılır). İçe aktarmadan önceki durum `uselessless.v1.undo` anahtarına alınır: bildirimdeki "Geri al" ya da yedek sayfasındaki "Son içe aktarmayı geri al".
- Kitaplık rozetleri küpün sağ alt köşesine taşındı (aramada ＋ düğmesinin altında kalıyordu); "İnternet" küçük harfe Türkçe kurala göre çevrilir.

## 1.0.20: Kısa rehber ve düzeltmeler

- **Rehber B (Ç02):** `js/guide.js` üç adım: tanıtım → kullanım şekli (şablon) → gerçek ekranda bir küp. Şablon seçimi ilk küp sayfasını hemen doldurur (`TEMPLATES`, `templateLayout` in `js/main.js`); üç cihaz küpü her şablonda kalır, varsayılan düzenin geri kalanı sonraki sayfalara gelir (Sade tek sayfa). "Ekrana geç" sonrası ilk küp bir araç açılana dek nabız halkasıyla vurgulanır (`coach`).
- **Bağlamsal ipuçları:** sayfa, arama, düzenleme ipuçları (`HINTS`) bir araç kapanıp ana ekrana dönülünce sırayla, birer kez; kullanıcı hareketi zaten yaptıysa atlanır (`hintSeen`). Dokunmatik ve masaüstü için ayrı metin; geri ipucu masaüstünde "Esc". Eski kullanıcılar (`guided` var, `hintsV` yok) ipucu görmez.
- **Ayarlar › Pano şablonu:** tüm düzeni şablonla değiştirir, "Geri al" eski düzeni getirir. "Rehberi göster" yeniden açıldığında şablon seçimi isteğe bağlıdır.
- **Klavye:** ana ekranda ← → sayfa çevirir.
- **Hesap makinesi:** sonuç satırı sabit yükseklikte (`--res-fs`), sığmayan değer ölçülerek küçültülür; yazarken tuş ızgarası artık yeniden boyutlanmaz.
- **Pusula / Kıble:** `js/lib/heading.js` yönü alpha/beta/gamma'dan eğim düzeltmeli hesaplar (ekranın üst ekseni ile arka ekseni yatay büyüklüklerine göre harmanlanır); iOS'ta `webkitCompassHeading`.
- **Arama alanı:** kategori çipi ortalaması artık yalnızca çip şeridini kaydırır (`centerChip`); klavye kapanınca sayfa/katman kaydırması sıfırlanır; odak `preventScroll`.

## 1.0.19: Keşif ve ilk değer (ürün incelemesi R01, ikinci aşama)

- **Yeni adres:** https://thelogspace.github.io/toolest/ (depo `thelogspace/toolest`). Eski `/uselessless/` adresi kapandı. Uygulama açılınca eski adresin service worker kaydını siler; eski önbellekler yeni sürüm etkinleşince gider. `localStorage` köken başına tutulduğu için kullanıcı verisi (`uselessless.v1` anahtarı) yerinde kalır.
- **Arama (D06):** varsayılan kapsam tüm katalog; seçili kategori arama kutusunda ("Ölçüm içinde ara") ve sonuç satırında yazılır, kategoride sonuç yoksa tüm araçlara düşer ve bunu söyler. Türkçe karakter katlama, İngilizce ad, kullanım amacı sözcükleri (`USE` in `js/registry.js`), yazım hatası toleransı (komşu harf yer değiştirmeli düzenleme uzaklığı: 4–6 harfte 1, 7+ harfte 2). Sonuçsuz durumda öneri ve "Filtreyi temizle / Aramayı temizle". Enter yalnızca açık bir kazanan varsa aracı açar (`clearWinner`).
- **Geri (D07):** kitaplıktan açılan araç kapanınca kitaplık aynı sorgu, kategori, kaydırma ve "son açılanlar" sırasıyla, animasyonsuz geri gelir; araç kendi karosuna iner. `popstate` artık yalnızca Geri'ye basıldığında açık olan katmanları kapatır.
- **Küp düzenleme (D09, E05):** düzenleme sayfasında önceki/sonraki yer, sayfa seçimi ve "Yeni sayfa" (`Board.moveTo`); ekleme/kaldırmada "Geri al" düğmeli bildirim (`toast(msg, ms, action)`); kaldırmanın veriyi silmediği yazılı. Kitaplıkta arama sonuçlarında ＋/✓ doğrudan.
- **Son açılanlar (E01):** kitaplığın başında, en çok 8, yalnızca bu cihazda; "Temizle" ve geri al.
- **İkonlar (D10):** `js/toolicons.js` içinde her araç için Toolest'e ait 24×24 çizgi glif; kitaplık karoları, canlı olmayan küp yüzleri, açılma animasyonu ve paylaşım kartı bunu kullanır.
- **Dil (Ç03):** araç başlığındaki İngilizce alt ad kaldırıldı, İngilizce ad yalnızca arama sözcüğü. Desibel ölçümünde Min/Max → En düşük/En yüksek.
- Rehber ve Ç01 (ilk sayfadaki cihaz küpleri) bu sürümde değişmedi: cihaz küpleri kullanıcı kararıyla yerinde.

## 1.0.18: Ürün incelemesi R01, birinci aşama (P0)

- **Ölçülmeyen değer gösterilmez.** `gauge` varsayılanı `NaN`: ölçüm yokken "—" ve soluk, dinlenen iğne (eğim ölçer, akort, desibel). Pusula (02.06) sensör bir yön bildirene kadar gül üzerinde iğne/kuzey çizmez; küpü canlı yön gösterir (`deviceorientationabsolute` / `webkitCompassHeading`), veri yoksa "Sensör gerekli".
- **Küp yazıları:** `fitFace` (`js/cubes.js`) taşan değerleri küçültür; değerler satır kırmaz. Cihaz ölçümlerinde küp için kısa `tag`/`short` alanları; işlemci yükü "tahmini" ve `~` ile (sayfanın zamanlayıcı gecikmesinden). 6 genişlikte (320–1440 px) 28 canlı küp kontrol edildi.
- **İnternet gerektiren araçlar** (`NEEDS_NET` in `js/registry.js`: 07.04, 07.05, 07.06) kütüphane karosunda rozet, araç başlığında etiket; çevrimdışı durumda belirtilir.
- **Yedek geri yükleme:** dosya önce `store.checkBackup` ile denetlenir (tür, sürüm, en çok 24 sayfa × 8 yuva, araç kimliği ve renk biçimi, bilinen ayar adları ve türleri, araç verisi yalnızca araç kimlikleri altında, 5 MB sınırı); özet gösterilir, değişiklik yalnızca onayla yapılır.
- **QR:** kodlayıcı 28 örnekte OpenCV ile çözüldü; hata düzeltme seviyesi yükseltildiğinde bilgi satırı söyler.
- Kontrol listesi (13.04) boş başlar. Görünüm ölçeğinde `user-scalable=no` kaldırıldı (yakınlaştırma serbest); çift dokunma gecikmesi `touch-action: manipulation` ile.

## 1.0.17: Resmî takvimle uyumlu namaz vakti hesabı

- **Namaz vakitleri (01.07)**, resmî yöntemde artık resmî takvimin hesap şeklini izliyor (`js/lib/astro.js`): güneşin deklinasyonu ve zaman denklemi günde bir kez, tarihin 0h UT anında, USNO "approximate solar coordinates" formülüyle; saat açısından vakitler; imsak 18°, yatsı 17°, güneş/akşam −0,833°, ikindi gölge boyu 1; temkin (güneş −7, öğle +5, ikindi +4, akşam +7 dk); en yakın dakikaya yuvarlama.
- Bu model yayımlanmış resmî 2026 yıllık takvimlerine uydurularak bulundu ve doğrulandı: İstanbul, Ankara, İzmir, Silivri, 4 × 365 × 6 = 8.760 vakit. Resmî ilçe koordinatlarıyla %98,5–98,9 aynı dakika, kalanların hepsi ±1 dk (yarım dakika sınırında). Uygulamanın kendi şehir koordinatlarıyla %96,6–97,3 aynı dakika, %100'ü 1 dk içinde. Önceki hassas-efemeris hesabı %62 aynı dakika veriyordu.
- Uygulama hiçbir kurumdan veri çekmez, resmî koordinat listesi de kullanılmaz: yalnızca hesap yöntemi. Hesap yıldan bağımsızdır (USNO formülü 1950–2050 için ~1′ doğru), 10 yıl ve ötesi için aynı şekilde çalışır.
- İmsak/yatsının oluşmadığı yüksek enlem yazlarında bu vakitler boş gösterilir (uydurulmaz); kutup gecesinde ikindi de boş.

## 1.0.16: Akıcı kum saati dönüşü

- Dönüş ve yan yatma, fizik simülasyonuyla aynı saatle ilerleyen yumuşak bir harekete (beşinci derece eğri: başta ve sonda hız ve ivme sıfır) geçti; 180° dönüş 0,9 sn. Eskiden yay hareketi 0,4 sn'de dönüyordu, karede 15–30° atlıyordu.
- Işık ekrana sabit: camdaki yansıma ve çerçeve parlaklığı dönüşle birlikte doğru tarafa kayar, dönüş sonunda zıplamaz.
- Boğazdaki vanayı uyandıran koşuldaki işaret hatası düzeltildi; uyuyan taneler için hız eşikleri kare hızından bağımsız. Kum artık tıkanmadan akıyor (dakikada 1.500 tanenin çok üzerinde kapasite), simülasyon süreden geri kalıp yeniden dizilmiyor.
- Saat dönüşün başında çevriliyor; kum hiçbir zaman saatin önüne geçmez, yalnızca arkasında kalır ve açık boğaz farkı kapatır.
- Kum hazneyi %62 doldurur, cam sürtünmesi daha düşük, uyuyan kum zaman zaman bölge bölge uyandırılır: duvarda asılı kalan topaklar kayar.

## 1.0.15: Fizikle çalışan kum saati

- **Kum saati (01.13)** baştan yazıldı (`js/lib/sandglass.js`): 1.500 tanecikli konum tabanlı (PBD) granüler simülasyon. Yerçekimi, tanecik-tanecik ve tanecik-cam çarpışması, statik/kinetik sürtünme; uyuyan tanecikler ve uzaysal ızgara sayesinde yavaş telefonda da akıcı (4× yavaşlatılmış CPU'da kare başına ~8 ms).
- Boğaz bir vana gibi çalışır: alt hazneye geçen tanecik sayısı zamanlayıcının kalan süresine bağlıdır, görüntü süreden sapmaz.
- Ters çevirme, duraklatınca yan yatma ve cihaz eğimine göre kum akışı gerçek fizikle canlandırılır. Küp yüzündeki küçük kum saati eski hafif çizimi kullanmaya devam eder.

## 1.0.14: Üçüncü taraf bağlantısı yok

Uygulama artık hiçbir üçüncü taraf hizmete bağlanmıyor; dışarıya veri gönderen her şey kaldırıldı ve yerine kendi yazdıklarımız geldi.

- **Barometre → Basınç-yükseklik (02.08):** Open-Meteo kaldırıldı. Ölçülen basınçtan yükseklik ya da yükseklikten beklenen basınç; ISA modeli, QNH ve sıcaklık düzeltmesi, deniz seviyesine indirgeme, Antoine denklemiyle kaynama noktası, hava yoğunluğu, oksijen oranı. GPS yüksekliği tek dokunuşla alınabilir.
- **Ağ adresi → Bağlantı durumu (07.04):** Cloudflare üzerinden genel IP sorgusu kaldırıldı. Bağlantı türü ve tahminleri, çevrimdışı kullanım hazırlığı, kendi sunucumuza gecikme.
- **İnternet hız testi (07.05):** speed.cloudflare.com yerine Toolest'in kendi sunucusundan, 4 MB sıkıştırılamaz dosyanın dört paralel akışla indirilmesi (en fazla 8 sn / ~40 MB, ilk saniye sayılmaz). Yükleme ölçümü kaldırıldı (durağan sunucu veri kabul etmez).
- **Ping testi (07.06):** Cloudflare/Google hedefleri kaldırıldı; hedef kendi sunucumuz ya da kullanıcının yazdığı adres.
- **DNS sorgulama → URL çözümleyici (07.07):** DNS-over-HTTPS (Cloudflare/Google) kaldırıldı. Yerine tamamen cihazda çalışan URL çözümleyici: parçalar, punycode (RFC 3492, kendi çözücümüz), sorgu parametreleri, izleme parametrelerini (utm_*, fbclid, gclid…) temizleme, kodlama/çözme.
- **Rastgele koordinat (06.10):** dış harita bağlantısı yerine nokta uygulamanın kendi küresinde gösterilir; "çevresinde" modu yer seçiciyi kullanır.
- Service worker `net/` altındaki test dosyalarını önbelleğe almaz. Gizlilik politikası ve KVKK metni buna göre güncellendi.

## 1.0.13: Basınçlı su

- **Dijital kum (10.07):** su için basınç adımı. Bağlı her su kütlesinin en yüksek serbest yüzeyindeki hücre, aynı kütleye komşu en alçak desteklenmiş boş hücreye taşınır (en az 2 hücre fark varsa). U boruda seviyeler eşitlenir.
- **Tüm araçlar araması:** ✕ temizleme düğmesi (Android'de yerleşik yok). `interactive-widget=resizes-content` ve iOS için visualViewport takibi ile klavye açıkken çubuk klavyenin üstünde, başlık sabit.
- **Paylaşım kartı:** ad ve slogan tek satır; tarih/saat altta, silik.
- **Varsayılan ana ekran:** ilk sayfada Batarya durumu, Cihaz durumu ve Cihaz bilgileri.

## 1.0.12: Dünyadan konum seç

- **Dünya konum seçici:** konum kullanan bütün araçlarda enlem/boylam alanlarının yerine yer düğmesi. Düğme ortografik bir küre açar: döndürme, yakınlaştırma, dokunarak seçme. Ayrıca şehir/ülke arama ve GPS var. Veri: Natural Earth 1:110m ve 1:50m kıyılar, sınırlar, ~1.050 dünya şehri (saat dilimiyle), Wikidata'dan 81 il merkezi. Dosya `js/lib/world.js`, yalnızca seçici açılınca yüklenir.
- **Namaz vakitleri tek ekranda:** yer, geri sayım ve altı vakit; tarih ve yöntem katlanır. Başka saat dilimindeki şehirde vakitler o yerin yerel saatiyle hesaplanır ve gösterilir (`inZone` ile gün sınırları o dilime göre).
- **Hesap makinesi:** geçmiş üstte, tuş takımı altta; 360×640'ta da kaydırma yok.

## 1.0.11: Titreşen küpler

- **Düzenleme modu:** küpler iOS ana ekranındaki gibi titrer (ana ekran ve Tüm araçlar).
- **Ayarlar** daha yukarıdan açılır, arkası bulanıklaşır.
- **Güncelleme düzeltmesi:** service worker kurulum dosyalarını HTTP önbelleğini atlayarak alır; yeni sürüm eski dosyalarla karışmaz. Yeni sürüm, uygulama ana ekrandayken arka plana geçince sessizce yüklenir.
- **Adlar:** Odak zamanlayıcı (eski Pomodoro), Aralıklı zamanlayıcı, Paletli saat, Tık sayacı.
- **Hukuki metinler:** gizlilik özeti internete bağlanan araçlarla uyumlu; marka bildirimleri.

## 1.0.10: Zar ve Üç cisim

- **Zar (06.01) baştan:** 3D yerine masaya yukarıdan bakış. Zarlar fırlatılır, duvarlara ve birbirine çarpıp seker, kenarları üzerinden yuvarlanır; hızlı hareket gerçek hareket bulanıklığıyla (kare başına 12'ye kadar ara poz ortalaması) çizilir. Parmakla fiskeleyerek atılır. Sonuç yine atıştan önce kriptografik olarak seçilir.
- **Yeni araç, Üç cisim (10.13):** düzlemde üç cisim problemi, değişken adımlı Velocity Verlet ile. Sekiz (Chenciner–Montgomery), Lagrange üçgeni, hiyerarşik üçlü, kelebek ve rastgele kaotik başlangıçlar; cisimleri sürükleyip fırlatma.
- **Daha az kaydırma:** kullanım açıklamaları üst çubuktaki ⓘ sayfasında (metni sonradan değişen canlı durum satırları sayfada kalır). Canvas'lı simülasyon ve görselleştiriciler ekranın kalan yüksekliğini doldurur. 390×844'te kaydırmasız araç sayısı 66'dan 95'e çıktı.
- **Kayan rakamlar:** Aralıklı zamanlayıcı, Tık sayacı, Sonsuz sayaç.
- **Daha az pil:** canlı küp yüzleri ekran dışındayken kare istemez; düşük hızlı olanlar zamanlayıcıyla uyanır.

## 1.0.9: Tüm araçlar sayfası

- **Tüm araçlar:** son küp sayfasından da sola kaydırınca gelir, sağa kaydırınca kapanır. Arama ve kategoriler altta.
- **Sade düzenleme:** dokununca araç açılır. Basılı tutunca düzenleme modu açılır, küpler titrer ve yalnızca o zaman “+” / ✓ işaretleri görünür.
- **El feneri:** kamera görüntüsü açılmadan, flaşı olan kamera aranıp hatırlanır; ışık sönünce kamera bırakılır. Flaş yoksa Ekran ışığı’na yönlendirir.

## 1.0.8: Toolest

- **Yeni ad ve ikon:** Toolest, “The Best Toolset”. İki tuştan kurulmuş sade bir T.
- **Kısayollar:** ana ekran simgesine basılı tutunca Kronometre, Kum saati, Çoklu zamanlayıcı, El feneri ve Araç ara.
- **İlk açılış rehberi**, Ayarlar › Rehberi göster ile yeniden açılır.
- **Ayarlar:** koyu (varsayılan) / açık / sisteme uyan tema, düzen yedeği (dışa / içe aktar), kullanım istatistikleri, Hakkında, sürüm notları ve yasal metinler (gizlilik, KVKK, kullanım koşulları).
- **Sonuç paylaşma:** aracın sonucu LogSpace imzalı 1080×1350 bir görsel kart olarak paylaşılır ya da indirilir.
- **Yeni araçlar:** Çoklu zamanlayıcı (01.14), Cihaz durumu (07.13; RAM, işlemci yükü tahmini, pil, ölçülen şarj hızı; küpte görünecek bilgileri sen seçersin), AR mesafe ölçümü (02.05, WebXR), Barometre (02.08), Manyetik alan (02.12, WMM2025), Canlı yıldız haritası (11.02), Takımyıldız atlası (11.03), Samanyolu keşfi (11.11). Artık gizli araç yok.
- **Namaz vakitleri** resmî temkin süreleriyle: Erzurum, İstanbul ve Ankara’da resmî takvimle 1 dakika içinde.
- **Geri kaydırma:** sayfa parmağı birebir izler, bırakınca aynı yöne kayarak kapanır.
- **Kaydırmasız düzenler:** kum saati, hesap makineleri, 3D zar, yeni gökyüzü araçları tek ekrana sığar; yatay ekranda iki sütun.
- **3D zar** baştan: dolu gövde, zar başına perspektif, havaya atılıp düşerek dönüş.
- **Widget:** masaüstü tarayıcı widget panosu için hızlı erişim kartı. Telefon widget’ı yerel paketle gelecek.

## 2.3: Kum saati, yeni kum ve tek elle kullanım

- **Kum saati (01.13):** gerçek bir cam profili; kumun hacmi her satırda hesaplanır, üstte huni çukuru, altta 32° şevle büyüyen bir koni oluşur. Çevirince düşmüş kum üste geçer, duraklatınca yan yatar ve kum yerçekimine göre düz durur. Telefonu ters çevirmek de kum saatini çevirir. Kapatsan da süre işler, bitince haber verir. Küp yüzünde canlı çalışır.
- **Dijital kum (10.07) baştan yazıldı:** kum ivmelenerek düşer ve şev oluşturur, su birkaç hücre yayılıp seviyesini bulur, kum suda batar. Duvarlar artık çaprazdan sızdırmaz. Hızlı çizgiler kesintisiz, basılı tutunca dökmeye devam eder. Fırça kalınlığı seçilir, istenirse kum telefonun eğimine göre akar.
- **Kolay geri (2.3.1):** bir araçtan çıkmak için ekranın kenarına uzanmak gerekmez; aracın herhangi bir yerinden sağa kaydırmak yeter. Araç parmağı izleyip küpüne geri döner. Kaydırıcılar, çizim alanları, yazı kutuları ve yatay kayan listeler bu hareketten etkilenmez.
- **Tek elle kullanım:** araçların ana düğmeleri (Başlat, Çevir, Sıfırla…) ekranın altındaki sabit bir şeride taşındı; başparmakla erişilir, sayfa kaysa da yerinde kalır.

## 2.2: Tuş küpler ve daha canlı bir ekran

- **Yeni küp malzemesi:** her küp bir klavye tuşu gibi tabanına oturur; dört yanda da duvar görünür, köşeler dolu ve eşmerkezlidir. Canlı içeriği olmayan küplerde köşeye taşan büyük, soluk bir kategori simgesi durur.
- **Kusursuz açılış ve dönüş:** araç, küpün gerçek yüzünün birebir kopyasından büyür ve kapanırken tam o yüze geri oturur. Geçişte arka plan içeriden görünmez.
- **Daha eğlenceli:** sayfa çevrilince küplerde bir dalga yayılır, yüzeylerden ara sıra bir ışık geçer, telefonu sallayınca ya da başlığa dokununca küpler zıplar.
- **Kitaplık:** kutucuklar ana ekrandaki küplerle aynı malzemede; her araç periyodik tablodaki gibi iki harfli bir sembolle (Kronometre → Kr) kolayca ayırt edilir.
- **Okunabilirlik:** ikincil yazıların kontrastı yükseltildi, renkli zeminlerde yazı rengi zemine göre seçilir.
- **Düzeltme:** aracı soldan kaydırarak kapatmak tarayıcının geri hareketini de tetikleyip uygulamadan çıkabiliyordu.

## 2.1: Akıcı küpler ve canlı yüzler

- **Ekranı tam kaplar:** ızgara her ekran oranında simetrik olarak yeniden hesaplanır, yazılar küp boyuna göre ölçeklenir ve köşelere taşmaz.
- **60 fps için yeniden yazıldı:** her küp üç düz katmandan oluşur ve yalnızca GPU dönüşümüyle hareket eder. Katman sayısı 206'dan 51'e indi. Sesler ve yazı tipleri boşta hazırlanır, ilk dokunuş takılmaz.
- **Canlı yüzler:** kronometre, geri sayım ve odak zamanlayıcı ana ekranda sayar ve küpün üstündeki düğmeyle başlatılıp durdurulur. Namaz vakti küpü sıradaki vakte kalan süreyi saniye saniye gösterir. Sayaç küpü dokunuşla artar.
- **Arka plan zamanlayıcıları:** araç kapalıyken süre dolarsa alarm ve bildirim yine çalar.
- **Kitaplıkta ana ekranda olmayan küpler:** "Eklenmemiş" süzgeci ve her araçta tek dokunuşla ekle/kaldır düğmesi. Son sayfadan sola kaydırmak ya da sayfa noktalarının sonundaki ızgaraya gitmek kitaplığı açar.
- **Tek parmakla sayı ayarı:** sayı alanlarında yana sürüklemek değeri değiştirir, klavye açmaya gerek yok.
- **Paralaks** ve yeni varsayılan **Aura** küp stili.

## 2.0: Küp ekranı

Ana ekran, bir tepsiye oturmuş küplerden oluşur. Her sayfa 8 küptür: dikey ekranda 2×4, yatay ekranda 4×2. Küpler ekran boyutuna göre kendini ölçeklendirir. Bir küp bir aracı açar. Bazı küplerin yüzü canlıdır: analog saat, sonraki vakit, güneş yayı, ay evresi, pil, Hayat Oyunu, çift sarkaç ve iç gezegenler gibi.

Bütün hareketler tek bir yay (spring) fiziğiyle çalışır. Parmağın hızı animasyona aktarılır, hiçbir geçiş yarıda donmaz ve hepsi yarıda kesilebilir.

| Hareket | Ne olur |
|---|---|
| Küpe dokun | Küp tepsiye gömülür, sonra araç küpün içinden büyüyerek açılır |
| Sola / sağa kaydır | Bütün ekran büyük bir küp gibi bir sonraki yüzüne döner |
| Aşağı çek | Kitaplık açılır: arama, kategoriler, 94 aracın ve 8 oyunun tamamı |
| Küpe basılı tut | Düzenleme modu açılır |
| Düzenlemede sürükle | Küpün yerini değiştirir. Ekranın kenarına götürürsen sayfa da değişir |
| Düzenlemede dokun | Renk seçilir, modül değiştirilir ya da küp kaldırılır |
| Araçta herhangi bir yerden sağa kaydır, sol kenardan kaydır veya başlığı aşağı çek | Araç kapanır ve küpüne geri döner |
| Alttaki noktaların üzerinde parmağı gezdir | Sayfalar arasında hızlıca geçilir |

Araç ekranındaki **Küp ekle** düğmesi aracı ilk boş yere küp olarak yerleştirir.

### Ayarlar

Ayarların tamamı tek parmakla değiştirilir:

- **Küp stili:** aura, grafit, porselen veya renkli.
- **Vurgu rengi.**
- **Derinlik:** küp yüksekliği, kaydırmalı ayarla.
- **His:** yumuşak, tok veya çevik yaylar.
- **Ses düzeyi ve titreşim gücü.**
- **Canlı yüzler** ve **paralaks.**
- **Düzeni sıfırla:** yanlışlıkla olmasın diye basılı tutulur.

## Çalıştırma

Derleme adımı yok: saf ES modülleri, harici bağımlılık yok.

```bash
# depo kökünde
python -m http.server 8765
# tarayıcıda: http://localhost:8765
```

Sensör, kamera, mikrofon ve konum gibi API'ler yalnızca **HTTPS** veya `localhost` üzerinde çalışır. Telefonda denemek için uygulamayı HTTPS ile yayınlaman gerekir (ör. GitHub Pages).

### Android'e kurulum
1. Siteyi Chrome'da HTTPS üzerinden aç.
2. Menü → **Ana ekrana ekle / Uygulamayı yükle**.
3. Uygulama tam ekran açılır, ikonuyla başlar ve ilk açılıştan sonra çevrimdışı çalışır.

### iOS'a kurulum
Safari → Paylaş → **Ana Ekrana Ekle**. iOS'ta hareket sensörleri için uygulama ilk kullanımda izin ister. Web Bluetooth ve pil API'si iOS'ta yoktur; bu araçlar bunu açıkça söyler.

## Kategoriler

| # | Kategori | İçerik |
|---|---|---|
| 01 | Zaman | Kronometre, geri sayım, odak zamanlayıcı, kum saati, dünya saati, namaz vakitleri, tarih ve yaş hesapları… |
| 02 | Ölçüm | Cetvel (kart kalibrasyonlu), açıölçer, su terazisi, pusula, rakım, GPS hız, ivmeölçer… |
| 03 | Ses | Desibel ölçer, spektrum, spektrogram, akort, metronom, ton üreteci… |
| 04 | Hesap | Hesap makinesi, bilimsel hesap, birim çevirici, denklem çözücü, taban dönüşümü… |
| 05 | Görüntü | QR üretici ve okuyucu, renk araçları, ekran ışığı, görüntü sıkıştırıcı, ayna… |
| 06 | Şans | zar, yazı-tura, karar çarkı, kura, kriptografik parola üreticisi… |
| 07 | Cihaz | Pil, depolama, cihaz bilgisi, genel IP, hız testi, HTTP gecikmesi, DNS (DoH), dokunmatik ve ekran testleri |
| 08 | Metin | Notlar, kelime ve karakter sayacı, Türkçe büyük-küçük harf, metin farkı, Mors, Base64, seslendirme |
| 09 | Dünya | GPS, koordinat/UTM dönüştürücü, Vincenty mesafe, güneş doğuş-batış, ay evreleri, kıble, gölge, rota kaydı (GPX) |
| 10 | Deney | Çift sarkaç (RK4), n-cisim, Newton beşiği, akışkan (Stam), kum, Mandelbrot, Hayat Oyunu, dalga girişimi |
| 11 | Gökyüzü | Canlı yıldız haritası, takımyıldız atlası, Samanyolu keşfi, ay takvimi, gezegen görünürlüğü, alacakaranlık, gökyüzü zaman makinesi |
| 12 | Gezegenler | Gerçek konumlu güneş sistemi, ölçek karşılaştırma, yıldız renkleri, yörünge simülatörü, meteor yağmurları |
| 13 | Üretkenlik | Sayaç, alışkanlık takibi, kontrol listesi, CSV, JSON, UUID v4/v7, hash, gradyan, fonksiyon çizici |

## Doğrulama

"Sahte veri yok" ilkesi gereği hesap motorları bağımsız referanslarla test edildi (`tests/`):

| Motor | Referans | En kötü sapma |
|---|---|---|
| Güneş konumu | PyEphem | 0,0072° |
| Ay konumu | PyEphem | 0,006° |
| Gezegenler | PyEphem | ≤ 0,081° (Satürn) |
| Ay aydınlanma oranı | PyEphem | 0,0008 |
| Güneş doğuş / batış | PyEphem | 0,03 / 0,06 dk |
| Ay doğuş / batış | PyEphem | 0,40 / 0,55 dk |
| Ay evre anları | PyEphem | ≤ 0,22 dk |
| UTM dönüşümü (308 nokta) | PROJ (pyproj) | ileri 0,06 mm, gidiş-dönüş 0,7 mm |
| QR kodlayıcı (v1–v40, L/M/Q/H) | OpenCV çözücü | tüm geçerli kombinasyonlar çözüldü |
| MD5 / CRC32 | RFC 1321 test vektörleri | birebir |
| Manyetik alan (WMM2025) | NOAA resmî 100 test noktası | sapma/eğim ≤ 0,005°, şiddet birebir |
| Yıldız konumları | Meeus ekvator→ufuk (astro.js) | farklar yalnızca presesyon kadar (~0,3°) |

Astronomi testleri İstanbul, Tromsø ve Sydney için yapıldı. Ek olarak `tests/smoke_tools.py` her aracı gerçek Chrome'da açar. Son çalıştırmada (1.0.36) 157 aracın ve oyunun tamamı konsol hatası olmadan açıldı.

```bash
node tests/check_hash.mjs
python tests/check_utm.py            # pip install pyproj
python tests/smoke_tools.py out/     # pip install playwright; sunucu 8765'te açık olmalı
```

## Dürüst sınırlar

- **Basınç-yükseklik:** tarayıcılar telefonun basınç sensörüne erişemez. Araç basıncı ölçmez; senin okuduğun basınçtan yüksekliği (ya da tersini) standart atmosfer modeliyle hesaplar.
- **Manyetik alan:** model değerleri (WMM2025) her yerde çalışır. Canlı manyetometre yalnızca bu sensörü sitelere açan tarayıcılarda çalışır (Chrome’da bir ayar gerekir).
- **AR mesafe:** WebXR gerektirir: Android’de güncel Chrome ve ARCore. iPhone Safari web AR’yi desteklemez; araç bunu söyler.
- **Cihaz durumu:** RAM tarayıcının yuvarladığı değerdir, işlemci yükü bir tahmindir, şarj hızı pil yüzdesi değiştikçe ölçülür.
- Tarayıcılar ICMP ping gönderemez. "Ping testi" HTTP gecikmesini ölçer ve bunu ekranda açıkça yazar. Hız testi yalnızca indirme hızını, Toolest'in kendi sunucusundaki (`net/blob.bin`) test dosyasıyla ölçer; yükleme hızı ölçülmez.
- Web Bluetooth ve pil bilgisi iOS'ta yoktur. Bu araçlar orada desteklenmediklerini belirtir.
- Namaz vakitleri astronomik hesap ve resmî temkin süreleriyle bulunur; yerel farklarda 1–2 dakika sapma olabilir.
- Meteor yağmuru tarihleri IMO takvimindeki tipik tepe geceleridir (±1 gün).

## Mimari

```
index.html            uygulama kabuğu (üst bar, küp sahnesi, araç katmanı)
css/app.css           tasarım sistemi, küp malzemeleri, bileşenler
js/main.js            yönlendirme (#/, #/t/NN.MM), geçmiş katmanları, kitaplık, düzenleyici, ayarlar
js/motion.js          yay fiziği (sönümlü yaylar, hız aktarımı, his ayarları), CSS linear() eğrileri
js/cubes.js           küp tahtası: yerleşim, basma, sayfa dönüşü, düzenleme ve sürükle-bırak (yalnızca GPU dönüşümleri)
js/faces.js           canlı küp yüzleri ve yüz düğmeleri
js/timers.js          kronometre / geri sayım / odak zamanlayıcı durumu, araç kapalıyken alarm
js/warm.js            yazı tiplerini boşta ısıtır (ilk açılış takılmasın)
js/toolview.js        aracın küpten açılıp küpe dönmesi, her yerden sağa kaydırarak geri, araçtan araca geçiş
js/sheet.js           tek parmakla sürüklenen alt paneller (yarım ve tam konum)
js/icons.js           kategori sembolleri ve arayüz ikonları
js/store.js           yerel kayıt: düzen, ayarlar, araç verileri
js/feedback.js        sentezlenmiş sesler (Web Audio) ve dokunsal geri bildirim
js/ui.js              bileşenler: kaydırmalı ayar, segment, anahtar, renk paleti, basılı tutma düğmesi
js/lib/               astro (Meeus/JPL), geo (UTM), qr, expr, chart, sky, skymap + stardata (yıldız kataloğu), wmm (WMM2025), device
js/tools/*.js         13 kategorinin araçları
sw.js                 çevrimdışı önbellek (her sürümde VERSION artırılır)
```

Yıldız verisi: d3-celestial, © Olaf Frohn, BSD 3-clause. Manyetik model: NOAA NCEI / BGS WMM2025 (kamu malı).

Derleme adımı ve harici bağımlılık yoktur. Küpler gerçek CSS 3D dönüşümleriyle çizilir. Yuvarlatılmış kenarlar, ışığa göre gölgelenmiş dilimlerden oluşur. Android'in geri tuşu her katmanı sırayla kapatır.

Tüm veriler (küp düzeni, notlar, sayaçlar, ayarlar) yalnızca cihazdaki `localStorage` içinde tutulur. Ağ kullanan araçlar (hız testi, DNS, genel IP, barometre) yalnızca o araç açıkken istek gönderir.

## Lisans

© LogSpace. Tüm hakları saklıdır.
