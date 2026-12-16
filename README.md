# Uselessless

**Unnecessarily useful.** Gerçekten çalışan 151 araç, kendi kurduğun bir küp ekranında. Kronometreden kıble yönüne, spektrum analizöründen gerçek gökyüzü hesaplarına kadar her şey tek bir HTML5 uygulamasında. Android, iOS ve masaüstünde tarayıcıda çalışır. Ana ekrana yüklenince çevrimdışı da çalışır.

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
- **Canlı yüzler:** kronometre, geri sayım ve pomodoro ana ekranda sayar ve küpün üstündeki düğmeyle başlatılıp durdurulur. Namaz vakti küpü sıradaki vakte kalan süreyi saniye saniye gösterir. Sayaç küpü dokunuşla artar.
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
| Aşağı çek | Kitaplık açılır: arama, kategoriler, 151 aracın tamamı |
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
| 01 | Zaman | Kronometre, geri sayım, Pomodoro, kum saati, dünya saati, namaz vakitleri, tarih ve yaş hesapları… |
| 02 | Ölçüm | Cetvel (kart kalibrasyonlu), açıölçer, su terazisi, pusula, rakım, GPS hız, ivmeölçer… |
| 03 | Ses | Desibel ölçer, spektrum, spektrogram, akort, metronom, ton üreteci… |
| 04 | Hesap | Hesap makinesi, bilimsel hesap, birim çevirici, denklem çözücü, taban dönüşümü… |
| 05 | Görüntü | QR üretici ve okuyucu, renk araçları, ekran ışığı, görüntü sıkıştırıcı, ayna… |
| 06 | Şans | 3D zar, yazı-tura, karar çarkı, kura, kriptografik parola üreticisi… |
| 07 | Cihaz | Pil, depolama, cihaz bilgisi, genel IP, hız testi, HTTP gecikmesi, DNS (DoH), dokunmatik ve ekran testleri |
| 08 | Metin | Notlar, kelime ve karakter sayacı, Türkçe büyük-küçük harf, metin farkı, Mors, Base64, seslendirme |
| 09 | Dünya | GPS, koordinat/UTM dönüştürücü, Vincenty mesafe, güneş doğuş-batış, ay evreleri, kıble, gölge, rota kaydı (GPX) |
| 10 | Deney | Çift sarkaç (RK4), n-cisim, Newton beşiği, akışkan (Stam), kum, Mandelbrot, Hayat Oyunu, dalga girişimi |
| 11 | Gökyüzü | Ay takvimi, gezegen görünürlüğü, ay doğuş-batış, alacakaranlık, gök koordinatları, gökyüzü zaman makinesi |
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

Astronomi testleri İstanbul, Tromsø ve Sydney için yapıldı. Ek olarak `tests/smoke_tools.py` her aracı gerçek Chrome'da açar. Son çalıştırmada 151 aracın tamamı konsol hatası olmadan açıldı.

```bash
node tests/check_hash.mjs
python tests/check_utm.py            # pip install pyproj
python tests/smoke_tools.py out/     # pip install playwright; sunucu 8765'te açık olmalı
```

## Dürüst sınırlar

- **Henüz olmayan 6 araç gizlidir.** Yayın ekranında yarım araç gösterilmez:
  - AR mesafe ölçümü (02.05)
  - Barometre (02.08)
  - Manyetometre (02.12)
  - Canlı yıldız haritası (11.02)
  - Takımyıldız atlası (11.03)
  - Samanyolu keşfi (11.11)
- Yıldız haritası araçları doğrulanmış bir yıldız kataloğu eklenene kadar bilerek yayınlanmadı. Barometre ve manyetometre için tarayıcılarda henüz yaygın bir API yok.
- Tarayıcılar ICMP ping gönderemez. "Ping testi" HTTP gecikmesini ölçer ve bunu ekranda açıkça yazar. Hız testi Cloudflare'in herkese açık sunucusunu kullanır.
- Web Bluetooth ve pil bilgisi iOS'ta yoktur. Bu araçlar orada desteklenmediklerini belirtir.
- Namaz vakitleri astronomik olarak hesaplanır. Diyanet'in temkin düzeltmeleri nedeniyle birkaç dakika fark olabilir; uygulama bunu belirtir.
- Meteor yağmuru tarihleri IMO takvimindeki tipik tepe geceleridir (±1 gün).

## Mimari

```
index.html            uygulama kabuğu (üst bar, küp sahnesi, araç katmanı)
css/app.css           tasarım sistemi, küp malzemeleri, bileşenler
js/main.js            yönlendirme (#/, #/t/NN.MM), geçmiş katmanları, kitaplık, düzenleyici, ayarlar
js/motion.js          yay fiziği (sönümlü yaylar, hız aktarımı, his ayarları), CSS linear() eğrileri
js/cubes.js           küp tahtası: yerleşim, basma, sayfa dönüşü, düzenleme ve sürükle-bırak (yalnızca GPU dönüşümleri)
js/faces.js           canlı küp yüzleri ve yüz düğmeleri
js/timers.js          kronometre / geri sayım / pomodoro durumu, araç kapalıyken alarm
js/warm.js            yazı tiplerini boşta ısıtır (ilk açılış takılmasın)
js/toolview.js        aracın küpten açılıp küpe dönmesi, her yerden sağa kaydırarak geri, araçtan araca geçiş
js/sheet.js           tek parmakla sürüklenen alt paneller (yarım ve tam konum)
js/icons.js           kategori sembolleri ve arayüz ikonları
js/store.js           yerel kayıt: düzen, ayarlar, araç verileri
js/feedback.js        sentezlenmiş sesler (Web Audio) ve dokunsal geri bildirim
js/ui.js              bileşenler: kaydırmalı ayar, segment, anahtar, renk paleti, basılı tutma düğmesi
js/lib/               astro (Meeus/JPL), geo (UTM), qr, expr (güvenli ifade ayrıştırıcı), chart, sky
js/tools/*.js         13 kategorinin araçları
sw.js                 çevrimdışı önbellek (her sürümde VERSION artırılır)
```

Derleme adımı ve harici bağımlılık yoktur. Küpler gerçek CSS 3D dönüşümleriyle çizilir. Yuvarlatılmış kenarlar, ışığa göre gölgelenmiş dilimlerden oluşur. Android'in geri tuşu her katmanı sırayla kapatır.

Tüm veriler (küp düzeni, notlar, sayaçlar, ayarlar) yalnızca cihazdaki `localStorage` içinde tutulur. Ağ kullanan araçlar (hız testi, DNS, genel IP) yalnızca kullanıcı düğmeye bastığında istek gönderir.

## Lisans

© Logspace. Tüm hakları saklıdır.
