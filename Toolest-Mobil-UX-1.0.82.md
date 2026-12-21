# Toolest mobil deneyim incelemesi

21 Aralık 2026 · 1.0.82 · Git 58a2ec5

## Yayın kararı

İlk öncelik, kullanıcı araçtan ayrılınca donanım erişiminin bitmesi. İkinci öncelik, Fener, Kaydet ve Paylaş düğmelerinin isimleriyle tutarlı çalışması. Pano ve arama düzenini koruyarak bu iki konu çözülebilir.

## Nasıl denedim

Chrome ve Playwright ile 360 × 740 görünümde 102 aracın başlangıç ekranını açtım. Capacitor ortam sinyalini taklit ettim. İlk taramada medya izinlerini reddettim, hareketleri azalttım ve her aracın ilk görünümünü yaklaşık 370 ms sonra ölçtüm. Araçların tüm sekmeleri, sonradan dolan içerikleri ve klavye açıkken oluşan düzenler bu sayıya dahil değil.

- İlk ölçümde dış araç görünümünde 4 pikselden fazla taşma tespit etmedim. İçeride kaydırılan listeler ayrıca incelenmeli.
- 27 araçta en az bir görünür etkin düğmenin bir kenarı 36 CSS pikselinin altında kaldı. Bu bir inceleme eşiği. Gerçek dokunma alanı ve erişilebilirlik uygunluğu ayrıca kontrol edilmeli.
- Ses analizörü, akort ve ses kaydedici açılışta mikrofon, Fener kamera istedi. QR okuyucu bu ortamda yerleşik çözücü olmadığı için kamera istemedi.
- Bu depoda iOS ve Android proje dosyaları veya yerel flaş bağlantısı görünmüyor. Başka bir depodaki mobil kabuk, gerçek izin pencereleri ve fiziksel cihaz davranışı doğrulanmadı.

## 1. Yayından önce çözülmesi gerekenler

| Bulgu | Kullanıcıya etkisi | Değişiklik ve kabul testi |
|---|---|---|
| Fener açılışında kamera akışı isteniyor. | Işık isteyen kullanıcı kamera erişimiyle karşılaşıyor. | Yerel flaş denetimine geç. Kamera görüntü akışı oluşturma. Donanım yoksa Ekran ışığı seçeneğini göster. İzin reddi ile donanım yokluğunu ayrı işle. |
| İzin beklerken geri gidilince geç gelen yanıt işleniyor. | Kullanıcı başka ekrandayken mikrofon veya ışık etkinleşebiliyor. | Araç ve sekme kapanışında bekleyen isteği geçersiz kıl. Sonradan dönen akışın tüm izlerini hemen kapat. Geri, sekme değiştirme ve arka plana geçişi ayrı ayrı test et. |
| Kamera, mikrofon ve sensörler ortak bir izin reddi metni kullanıyor. | Çalışamayan bir işlev için izinsiz çalışmanın sürdüğü söyleniyor. | Hangi işlevin kullanılamadığını ve kullanılabilir alternatifi göster. Kalıcı ret varsa uygulama ayarlarına yönlendir. |
| PDF kaydetme çağrısı sonucu beklenmeden dosya bildirimi çıkıyor. | Paylaşım iptal edildiğinde bile dosyanın oluştuğu sanılabilir. | Kaydet ve Paylaş davranışlarını platformda ayır. İptalde sessizce belgeye dön. Başarıyı yalnızca tamamlanan işlemden sonra göster. |

### Tekrarlanabilir hata senaryoları

1. Fener sekmesini aç. Kamera isteğini beklet. Ana ekrana dön. Yanıtı flaş destekli test nesnesiyle ver. Testte kapanıştan sonra açma komutu geldi ve akış durdurulmadı. Beklenen sonuç, geç yanıtın hiçbir açma komutu üretmemesi.
2. Ses kaydediciyi aç. Mikrofon isteğini beklet. Geri git ve sonra Chrome test mikrofonunu ver. Ana ekranda 1,3 saniye sonra ses izi hâlâ canlıydı. Test bitiminde izi kapattım. Beklenen sonuç, izin sonradan verilse bile ses izinin kapanması.
3. Fener açıkken uygulamayı arka plana al. Kodda görünürlük değişince kaynak yalnızca ışık kapalıysa bırakılıyor. Varsayılan davranış ışığı ve yanıp sönme zamanlayıcılarını kapatmak olmalı. Bu senaryo fiziksel telefonda doğrulanmalı.

İlgili kod [Fener](js/tools/optic.js#L340), [mikrofon](js/tools/pulse.js#L43), [otomatik başlatma](js/ui.js#L496), [dosya çıkışı](js/ui.js#L64), [PDF](js/tools/paper.js#L68) ve [uygulama ortamı](js/version.js#L10).

## 2. Dokunuş sayısını azaltacak tasarım

| Akış | Önerilen davranış |
|---|---|
| Fener kartı | Doğrudan Fener kartına dokununca ışığı aç. Genel Aydınlatma ekranı, bağlantıdan dönüş veya geri yükleme tek başına flaşı tetiklemesin. Düğme gerçek donanım durumunu göstersin. |
| Ses kaydedici | İlk ekranda tek ana eylem Kaydı başlat olsun. İzin gerekiyorsa bu eylem sırasında iste. Süreyi ancak gerçek kayıt başlayınca çalıştır. |
| QR | Üret sekmesi kamerayı istemesin. Okut desteklenmiyorsa desteklenen cihazlarda görsel seçme alternatifi sun. |
| Kişisel kart | KDV sekmesinde ilk eylem KDV kartı ekle olsun. Ayrı değerlerle kaydet ikincil seçenek olsun. Zaten ekliyse mevcut kartı göster. Boyut ve kaldırma işlemlerini ayrı düzenleme bölümünde tut. |
| Hızlı not | Sil düğmesi 29 × 50 piksel ölçüldü. Sil ve İndir işlemlerini Diğer menüsüne al. Kopyala ve Paylaş için daha geniş alan bırak. |
| Ticari hesap | Kâr sekmesi 35 × 36 piksel ölçüldü. Küçük genişliklerde daha geniş dokunma alanları için iki satırlı kısa sekme düzenini tek satırla karşılaştır. |
| Arama | Mevcut güçlü eşleşmede Enter ile açma davranışını koru. Sonuç satırında araç adıyla birlikte açılacak sekmeyi göster. Örneğin “Ticari hesaplayıcı › İndirim” ile kullanıcı dokunmadan önce nereye gideceğini görür. |
| PDF | Proje menüsünde son kaydetme saatini ve değişiklik durumunu göster. Çıkışta Kaydet ve çık, Düzenlemeye dön ve Değişiklikleri sil seçeneklerini açıkça ayır. |

## 3. Gerçek cihaz kabul turu

- Bir iPhone ve en az iki farklı Android modelinde yeni kurulum, önceden izin verilmiş durum, ret, sistem ayarından izin değişikliği ve geri dönüşü dene.
- Fener ve mikrofon için hızlı aç-kapat, izin sırasında geri, ekran kilidi, arka plan, arama kesintisi ve art arda 20 geçişi dene. Çıkışta etkin akış ya da zamanlayıcı kalmamalı.
- Küçük ekran, büyük sistem yazısı, açık klavye, yatay tutuş ve ekran okuyucuyla not, arama, KDV, PDF ve kişisel kart akışlarını dene. Kullanıcı aktif alanı ve birincil düğmeyi görebilmeli.
- Paylaşım iptali, dosya kaydetme hatası, aynı dosya adı ve düşük depolama koşullarında kaynak belgeyi koru. Uygulama güncellemesinden sonra pano, kişisel kart ve PDF taslağını tekrar aç.
- Başarıyı görev başına dokunuş, ilk kullanılabilir sonuca kadar süre, yanlış izin isteği, iptal sonrası yanlış bildirim ve araçtan çıkışta açık kalan kaynak sayısıyla izle. İlk tur için yerel test kayıtları yeterli.

## Sıralama

Önce donanım yaşam döngüsü ve yerel flaş. Ardından dosya işlemleri ve izin metinleri. Sonra en sık kullanılan beş ekranda dokunma alanları ve kişisel kart ekleme. Bu turda geniş bir menü değişikliği veya yeni analiz servisi gerekmiyor.
