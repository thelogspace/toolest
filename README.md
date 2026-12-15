# Uselessless

**Unnecessarily useful.** Gerçekten çalışan 150 araç, kendi kurduğun bir küp ekranında. Kronometreden kıble yönüne, spektrum analizöründen gerçek gökyüzü hesaplarına kadar her şey tek bir HTML5 uygulamasında. Android, iOS ve masaüstünde tarayıcıda çalışır. Ana ekrana yüklenince çevrimdışı da çalışır.

## 2.0: Küp ekranı

Ana ekran, bir tepsiye oturmuş gerçek 3D küplerden oluşur. Her sayfa 8 küptür: dikey ekranda 2×4, yatay ekranda 4×2. Küpler ekran boyutuna göre kendini ölçeklendirir. Bir küp bir aracı açar. Bazı küplerin yüzü canlıdır: analog saat, sonraki vakit, güneş yayı, ay evresi, pil, Hayat Oyunu, çift sarkaç ve iç gezegenler gibi.

Bütün hareketler tek bir yay (spring) fiziğiyle çalışır. Parmağın hızı animasyona aktarılır, hiçbir geçiş yarıda donmaz ve hepsi yarıda kesilebilir.

| Hareket | Ne olur |
|---|---|
| Küpe dokun | Küp tepsiye gömülür, sonra araç küpün içinden büyüyerek açılır |
| Sola / sağa kaydır | Bütün ekran büyük bir küp gibi bir sonraki yüzüne döner |
| Aşağı çek | Kitaplık açılır: arama, kategoriler, 150 aracın tamamı |
| Küpe basılı tut | Düzenleme modu açılır |
| Düzenlemede sürükle | Küpün yerini değiştirir. Ekranın kenarına götürürsen sayfa da değişir |
| Düzenlemede dokun | Renk seçilir, modül değiştirilir ya da küp kaldırılır |
| Araçta sol kenardan kaydır veya başlığı aşağı çek | Araç kapanır ve küpüne geri döner |
| Alttaki noktaların üzerinde parmağı gezdir | Sayfalar arasında hızlıca geçilir |

Araç ekranındaki **Küp ekle** düğmesi aracı ilk boş yere küp olarak yerleştirir.

### Ayarlar

Ayarların tamamı tek parmakla değiştirilir:

- **Küp stili:** grafit, porselen veya renkli.
- **Vurgu rengi.**
- **Derinlik:** küp yüksekliği ve perspektif, kaydırmalı ayarlarla.
- **His:** yumuşak, tok veya çevik yaylar.
- **Ses düzeyi ve titreşim gücü.**
- **Canlı yüzler** ve **hareket paralaksı.**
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
| 01 | Zaman | Kronometre, geri sayım, Pomodoro, dünya saati, namaz vakitleri, tarih ve yaş hesapları… |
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

Astronomi testleri İstanbul, Tromsø ve Sydney için yapıldı. Ek olarak `tests/smoke_tools.py` her aracı gerçek Chrome'da açar. Son çalıştırmada 150 aracın tamamı konsol hatası olmadan açıldı.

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
js/cubes.js           3D küp tahtası: yerleşim, basma, sayfa dönüşü, düzenleme ve sürükle-bırak
js/faces.js           canlı küp yüzleri
js/toolview.js        aracın küpten açılıp küpe dönmesi, kenardan kaydırma, araçtan araca geçiş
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
