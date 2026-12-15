# Uselessless

**Unnecessarily useful.** 13 sistemden oluşan bir galaksiye dağılmış, gerçekten çalışan 150 araç. Kronometreden kıble yönüne, spektrum analizöründen gerçek gökyüzü hesaplarına kadar her şey tek bir HTML5 uygulamasında. Android, iOS ve masaüstünde tarayıcıda çalışır; ana ekrana yüklenince çevrimdışı da çalışır.

Araçlar bir liste değil, bir evren olarak sunulur. Her sistem galakside bir yıldız sistemi, her araç o yıldızın etrafında dönen bir gezegendir. Bir araca girmek bir **warp** yolculuğudur: kamera hedef gezegene kilitlenir, ışık hızına geçer, gezegenin atmosferine dalar ve araç o gezegenin yüzeyinden açılır. Geri dönüş aynı yolun tersidir. Geçişler kesilebilir; Android'in geri tuşu ve tarayıcı geçmişi her adımda doğru çalışır.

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

## Sistemler

| # | Sistem | İçerik |
|---|---|---|
| 01 | Chronos | Kronometre, geri sayım, Pomodoro, dünya saati, namaz vakitleri, tarih ve yaş hesapları… |
| 02 | Metric | Cetvel (kart kalibrasyonlu), açıölçer, su terazisi, pusula, rakım, GPS hız, ivmeölçer… |
| 03 | Pulse | Desibel ölçer, spektrum, spektrogram, akort, metronom, ton üreteci… |
| 04 | Logic | Hesap makinesi, bilimsel hesap, birim çevirici, denklem çözücü, taban dönüşümü… |
| 05 | Optic | QR üretici ve okuyucu, renk araçları, ekran ışığı, görüntü sıkıştırıcı, ayna… |
| 06 | Chaos | 3D zar, yazı-tura, karar çarkı, kura, kriptografik parola üreticisi… |
| 07 | System | Pil, depolama, cihaz bilgisi, genel IP, hız testi, HTTP gecikmesi, DNS (DoH), dokunmatik ve ekran testleri |
| 08 | Script | Notlar, kelime ve karakter sayacı, Türkçe büyük-küçük harf, metin farkı, Mors, Base64, seslendirme |
| 09 | Terra | GPS, koordinat/UTM dönüştürücü, Vincenty mesafe, güneş doğuş-batış, ay evreleri, kıble, gölge, rota kaydı (GPX) |
| 10 | Useless Lab | Çift sarkaç (RK4), n-cisim, Newton beşiği, akışkan (Stam), kum, Mandelbrot, Hayat Oyunu, dalga girişimi |
| 11 | Cosmos | Ay takvimi, gezegen görünürlüğü, ay doğuş-batış, alacakaranlık, gök koordinatları, gökyüzü zaman makinesi |
| 12 | Voyager | Gerçek konumlu güneş sistemi, ölçek karşılaştırma, yıldız renkleri, yörünge simülatörü, meteor yağmurları |
| 13 | Forge | Sayaç, alışkanlık takibi, kontrol listesi, CSV, JSON, UUID v4/v7, hash, gradyan, fonksiyon çizici |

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
index.html            uygulama kabuğu (HUD, overlay'ler, intro)
css/app.css           tasarım sistemi
js/main.js            yönlendirme (#/s/NN, #/t/NN.MM), araç yaşam döngüsü, overlay'ler
js/galaxy.js          Canvas2D galaksi motoru: 3D izdüşüm, gaz/toz katmanı, kamera uçuşları
js/warp.js            efsanevi geçişler: big bang, warp dalışı, yanal kayma, geri dönüş
js/feedback.js        sentezlenmiş sesler (Web Audio) ve dokunsal geri bildirim (Android vibrate, iOS 18 switch)
js/ui.js              bileşenler: döner kadran, gösterge, alanlar, kapılar (izin akışları)
js/lib/               astro (Meeus/JPL), geo (UTM), qr, expr (güvenli ifade ayrıştırıcı), chart, sky
js/tools/*.js         13 sistemin araçları
sw.js                 çevrimdışı önbellek (her sürümde VERSION artırılır)
```

Tüm veriler (notlar, sayaçlar, ayarlar) yalnızca cihazdaki `localStorage` içinde tutulur. Ağ kullanan araçlar (hız testi, DNS, genel IP) yalnızca kullanıcı düğmeye bastığında istek gönderir.

## Lisans

© Logspace. Tüm hakları saklıdır.
