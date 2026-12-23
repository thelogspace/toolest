# Toolest 1.0.98 · Araçların kullanım ve arayüz incelemesi

23 Aralık 2026 · [İncelenen sürüm](https://github.com/thelogspace/toolest/tree/8c2d542) · 102 araç · 204 ekran ölçümü

**Önerim, ilk olarak kamera, konum ve görüntü düzenleme ekranlarını düzeltmek.** Bu üçünde kullanıcı henüz gerekli girdiyi sağlamadan sonuç düğmelerine yöneliyor. Sonrasında QR merkezi, ses analizörü, sayaç ve Yılancık üzerinde çalışmak en somut kazanımı sağlar. Tüm araçları yeniden tasarlamaya gerek görmüyorum.

## 1. Düğme sayıları ve yerleşim

| Ölçüm | 360 × 640 | 390 × 844 |
|---|---:|---:|
| İncelenen başlangıç ekranı | 102 | 102 |
| Ekran başına ortanca düğme sayısı | 4 | 4 |
| Merkezine dokunulabilen düğme ve sekme | 588 | 589 |
| Kısa kenarı 44 CSS pikselin altında | 392 (%66,7) | 0 |
| Bu durumun görüldüğü araç | 74 | 0 |
| Ana araç gövdesinde dikey veya yatay taşma | 0 | 0 |
| İçinde kaydırılabilen liste, metin veya menü bulunan araç | 6 | 5 |

**Dar ekranda önce gereksiz seçimleri kaldır.** 360 × 640’ta 232 hedefin kısa kenarı 36 piksel, 78’inin 40 piksel, 68’inin 42 piksel. Hepsini aynı anda büyütmek mevcut ekranlara kaydırma ekleyebilir. Başlatma, kayıt, silme ve sık kullanılan işlemler için önce 44 × 44 alan ayır. Daha seyrek kullanılan seçimleri mevcut menülere taşı. 44 piksel bu incelemenin tasarım hedefidir. Ölçüm tek başına erişilebilirlik ihlali veya hatalı dokunma kanıtı sayılmaz.

**Sayıya bakarak tuş silme.** Hesap makinesindeki 22 düğme rakam ve operatör girişi için gerekli. Baloncuk patlatmadaki 49 düğmenin çoğu oyun alanı. QR merkezindeki 18 düğme ise içerik, çıktı ve teknik ayar gibi farklı kararları aynı anda sunuyor. Orada sadeleştirme daha faydalı.

**Kaydırmayı amacına göre değerlendir.** Metin düzenleyici, Lorem Ipsum, CSV ve JSON içindeki metin alanlarıyla astronomi takvimindeki liste doğal olarak kayıyor. Yılancık’ta 360 × 640 ekranda başlangıç seçenekleri 29 piksel taşıyor. Burada son ayarlarla Başla ve açılır Oyun ayarları daha uygun. 390 × 844’te fazladan sayılan tek düğme astronomi takviminde bir sonraki satıra ait.

## 2. Önce düzeltilecek akışlar

| Sıra | Ekran ve kanıt | Önerilen davranış | Doğrulama |
|---|---|---|---|
| 1 | Kamera yardımcısında görüntü yokken alttaki mavi Dondur düğmesine basınca hiçbir şey olmadı. Merkezde ayrıca Kamerayı aç var. | Sabit alt düğme önce Kamerayı aç, görüntü başlayınca Dondur, durunca Devam olsun. Yakınlık ayarını görüntüyle getir. | İzin reddedilince gerekçe ve yeniden deneme görünsün. Görüntü yokken Dondur bulunmasın. |
| 2 | Konum merkezinde koordinat yokken Kopyala ve Haritada aç dokunmayı kabul etti. Testte sonuç veya açıklama gelmedi. | Beklerken konum durumunu göster. İzin kapalıysa uygulanabilir bir adım, konum gelince iki çıktı işlemi sun. | Reddedildi, bekleniyor ve hazır durumlarını ayrı ayrı dene. Eski koordinat varsa zamanını belirt. |
| 3 | Görüntü düzenleyicide dosya yokken 15 düğme var. Aktar uyarı veriyor. İndir dosya seçiciyi açıyor. Başka görüntü ve Görüntü seç de aynı girdiye yönlendiriyor. | İlk görünümde üç çalışma sekmesi ve tek Görüntü seç yeterli. Seçimden sonra boyut, biçim, ilgili kalite ayarı ve altta İndir ile Aktar göster. | İlk görünümde en fazla 4 görev düğmesi. Seçici iptalinde boş ekran geri gelsin. İndir yalnızca çıktı hazır olunca etkinleşsin. |
| 4 | Ses analizöründe mikrofon kapalıyken Dondur, Sürdür olarak değişti. 14 düğmenin 11’i küçük. | Önce dört mod ve Mikrofonu aç. Dondur ancak örnek geldiğinde, ofset ve tepki hızı Ayarlar içinde görünsün. | İzin verilmeden kaydın ya da analizin başladığı izlenimi oluşmasın. |
| 5 | QR üretiminde 18 düğmenin tamamı küçük. Dışa aktarma işlemleri ve hata düzeltme kodları ilk ekranda birlikte. | Üstte Okut, Üret, Geçmiş. Ardından içerik türü, giriş ve önizleme. Altta Paylaş ve İndir. SVG ve PNG seçimi indirme içinde, L/M/Q/H Gelişmiş içinde. | Bağlantı üretip paylaşmak için teknik ayar açmak gerekmesin. Daha az kullanılan biçimler en fazla bir ek dokunuşla erişilsin. |
| 6 | Sayaçta 13 düğme, beş çarpan ve otomatik sayma seçenekleri aynı anda görünüyor. | Sayı, eksi, artı ve etkin adım görünür kalsın. Çarpan ve otomatik sayma ayrıntıları ilgili satıra dokununca açılsın. | Adım 1’den farklıysa görünür kalsın. Sıfırla, artı düğmesinden uzakta olsun. |
| 7 | Yılancık menüsünde toplam 13 düğme var. Başlangıç paneli küçük telefonda kayıyor. | Başla, son seçimin kısa özeti ve Oyun ayarları. Oyun sırasında yalnızca kaydırma, ses ve duraklatma kalsın. | İlk oyun tek dokunuşla başlasın. 360 × 640’ta başlangıç panelinde taşma kalmasın. |

Kodda kontrol edilen noktalar [kamera ve görüntü](js/tools/optic.js), [konum](js/tools/terra.js), [ses](js/tools/pulse.js), [oyunlar](js/tools/arcade.js) ve [ortak stiller](css/app.css).

## 3. Görsel tutarlılık ve modernlik

- **Korunacak örnekler.** Kronometre ve metronomda tek güçlü görsel, bir ana işlem ve ulaşılabilir alt düğmeler var. Su terazisinde gösterge baskın. Güneş ve Ay merkezlerinde görsel doğrudan sonuç taşıyor. Zikirmatikte Geri al ile Say birbirinden ayrılmış.
- **En fazla görsel yenileme isteyenler.** URL çözümleyicide boş panel, sensör panelinde art arda bekleyen değerler, kişisel kontrol panelinde benzer ağırlıkta çok sayıda bilgi ve ekran test merkezinde iki farklı başlatma yolu var. İlk sonucu veya ilk görevi belirginleştirmek bu ekranları toparlar.
- **Yüksek yoğunluklu bilimsel ekranlar.** Yörünge laboratuvarında 16, Güneş sistemi merkezinde 13, Gökyüzü atlasında 12 düğme var. Deneyi değiştiren ana kontrolleri görünür bırak. Görüntüleme tercihlerini tek açılır alana al. Aynı anda iki ayar paneli açma.
- **Üst çubuk.** Dar başlıkta kart ayarları, paylaşım ve bilgi simgeleri araç başlığıyla yarışıyor. Enstrüman akort cihazı ve manyetik alan ölçümü başlıkları kısalıyor. Dar görünümde geri ve bağlama özgü tek eylemi tutup diğerlerini bir taşma menüsünde dene. İlk görünümde paylaşılacak sonuç yoksa paylaşımı ikincil yap.
- **Eylem sırası.** İki alt düğmede birincil işlemi sağda tut. Kronometrede Başlat sağda, UUID üreticide Üret solda. UUID için önce hangi işlemin kullanımda daha sık olduğunu ölç. Sağ tarafa otomatik olarak her zaman üretme veya silme işlemi atama.
- **Ekran başlığı.** Bazı araçlarda geniş başlık ve kategori, bazılarında simgeler arasında kısa ad var. Tam ekran gösterge ve form için iki bilinçli düzen kullan. Aynı aile içinde başlık konumunun gereksiz değişmesini engelle.

## 4. Doğrulama planı

1. Kamera, konum ve mikrofon için ilk açılış, izin reddi, sensör bulunmaması ve başarı durumlarını gerçek Android ve iPhone üzerinde dene. Sonuç üretmeyen etkin düğme hedefi sıfır.
2. Dar ekran testlerinde klavye açıkken QR bağlantısı yaz, not oluştur, kontrol listesine satır ekle ve PDF projesini adlandır. İmleç, son yazılan satır ve sonraki işlem görünür kalsın.
3. İlk kullanımdaki beş görev için mevcut sürüm ile öneriyi sırayla karşılaştır. Görevler fotoğraf küçültme, QR paylaşma, kamera görüntüsünü dondurma, konum kopyalama ve Yılancık başlatma olsun. İlk doğru dokunuşa kadar süreyi, yanlış dokunuşları ve yardımsız tamamlamayı kaydet. Bu rapor gerçek kullanıcı başarısı ölçmüyor.
4. Yazı boyutu büyütülmüş cihazda, açık temada, İngilizce arayüzde ve ekran okuyucuyla ayrıca doğrula. Esas işlem sırası korunmalı. Yalnızca sığdırmak için metni veya hedefleri küçültme.

## 5. Ölçüm yöntemi ve sınırlar

Yerel Chrome mobil benzetiminde her araç Türkçe başlangıç görünümünde doğrudan bağlantıyla açıldı. İlk ölçüm 360 × 640’ta, ikinci ölçüm aynı sayfa 390 × 844’e yeniden boyutlandırılınca yapıldı. Küçük ekran görüntüleri görsel olarak incelendi. Hizmet çalışanı kapalı, hareket azaltma açık, medya aygıtları benzetimli ve harici ağ istekleri engelliydi. Donanım bulunabilirliği ve ağ sonuçları gerçek cihazı temsil etmez.

Tablodaki **D** araç gövdesinde veya alt işlem alanında merkezi dokunma testini geçen button, role=button ve role=tab sayısıdır. **K** bunlardan kısa kenarı yuvarlanmış ölçümde 44 CSS pikselin altında kalanlardır. Üst gezinme, giriş alanları, seçim kutuları, özel çizim yüzeyleri ve merkezine dokunulamayan öğeler bu sayılara dahil değildir. Sıfır düğme etkileşim olmadığı anlamına gelmez. Envanter, geçiş sonrasındaki başlangıç durumunu gösterir. Tüm alt sekmeler, izinler, veri dolu durumlar ve gerçek kullanıcılar test edilmedi. Aşağıdaki öneriler ölçümlerle birlikte tasarım değerlendirmesidir.

## 6. Araç bazında kararlar


### 01 · Zaman

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 01.01 Kronometre | 1 | 0 | 1 | 0 | Koru | Başlat sağ altta ve belirgin. İlk turdan önce pasif Sıfırla anlaşılır. |
| 01.02 Geri sayım | 10 | 7 | 10 | 0 | İyileştir | Yedi hazır süreyi koru. Seçili süreyi daha belirgin göster, başlat düğmesini sabit tut. |
| 01.03 Odak zamanlayıcı | 4 | 0 | 4 | 0 | İyileştir | Sıfırla, Atla ve Başlat üç farklı yerde. Sıfırla’yı süreye yaklaştır ve yanlış dokunuşta geri alma sun. |
| 01.04 Dünya saati | 5 | 5 | 5 | 0 | İyileştir | Şehir satırındaki silme çarpıları sürekli önde. Silmeyi düzenleme moduna taşı veya geri alma sun. |
| 01.05 Analog saat | 2 | 2 | 2 | 0 | Koru | Saat baskın, iki ses seçimi ikincil. Tasarım seçimi eklenecekse saat yüzüne dokununca aç. |
| 01.06 Paletli saat | 0 | 0 | 0 | 0 | Koru | İki anahtar yeterli. Açıklayıcı etiketleriyle birlikte dokunulabilir kalsın. |
| 01.07 Namaz vakitleri | 1 | 0 | 1 | 0 | İyileştir | Varsayılan şehir ile gerçek konumu ayır. Şehri değiştirme yolunu satırda görünür tut. |
| 01.08 Tarih farkı | 0 | 0 | 0 | 0 | Koru | İki tarih ve anında sonuç iyi çalışıyor. Hesapla düğmesi ekleme. |
| 01.09 Yaş hesaplama | 0 | 0 | 0 | 0 | Koru | Tek girdi yeterli. Ana yaş değerini alt istatistiklerden daha belirgin tut. |
| 01.10 Etkinliğe geri sayım | 2 | 1 | 2 | 0 | İyileştir | Liste boşken ilk etkinlik formunu öne çıkar. Silmeyi geri alınabilir yap. |
| 01.11 Aralıklı zamanlayıcı | 2 | 0 | 2 | 0 | İyileştir | Dört süre alanını çalışma ve mola sırasına göre grupla. Başlat öncesi toplam süreyi göster. |
| 01.12 Zaman damgası | 3 | 3 | 3 | 0 | İyileştir | Kopyalanabilen değerleri aynı görsel işaretle belirt. Uzun sayıların biçimlerini açıkça ayır. |
| 01.13 Kum saati | 10 | 8 | 10 | 0 | İyileştir | Başlat ve Çevir yarışıyor. İlk kullanımda Başlat birincil, Çevir ikincil olsun. |
| 01.14 Çoklu zamanlayıcı | 7 | 7 | 7 | 0 | Öncelik | Boş sahada süreler yalnızca alt sırada. Ortada tek bir özel süre ekleme alanı sun. |

### 02 · Ölçüm

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 02.01 Cetvel | 5 | 3 | 5 | 0 | İyileştir | Ölçek tahminiyse kalibrasyon bağlantısını ölçüm satırına al. Tam ekran seçeneğini koru. |
| 02.02 Açıölçer | 1 | 1 | 1 | 0 | Koru | Açı ve sürüklenebilir kollar yeterli. İlk kullanımda tutamaçları kısa bir görsel ipucuyla tanıt. |
| 02.03 Su terazisi | 5 | 2 | 5 | 0 | Koru | Ölçüm merkezde, üç işlem altta. Referans alındığında referansı temizleme işlemi aynı yerde olsun. |
| 02.05 AR mesafe ölçümü | 1 | 1 | 1 | 0 | Öncelik | Destek yoksa teknik açıklamanın altına desteklenen bir ölçüm yöntemine geçiş ekle. Cetvelin kısa mesafe ölçtüğünü belirt. |
| 02.06 Pusula | 1 | 1 | 1 | 0 | İyileştir | Sensör bekleniyor durumu uzarsa nedenini ve yeniden deneme yolunu göster. |
| 02.08 İrtifa ve basınç | 4 | 4 | 4 | 0 | İyileştir | Elle girilen basınç ile sensör verisini sonucun hemen yanında ayır. |
| 02.09 Hareket takipçisi | 10 | 9 | 10 | 0 | İyileştir | Kayıt başlamadan GPX indir ve Sıfırla geri planda kalsın. Birim tercihini hatırla. |
| 02.10 İvmeölçer | 4 | 3 | 4 | 0 | İyileştir | Sensör gelmeden Tepeyi sıfırla yerine bekleme açıklaması göster. |
| 02.11 Jiroskop | 2 | 2 | 2 | 0 | İyileştir | Yarım küre grafiği yararlı. Veri yokken boş ikinci grafik yerine destek durumunu göster. |
| 02.12 Manyetik alan ölçümü | 2 | 2 | 2 | 0 | Öncelik | Model tahmini ile cihaz ölçümünü ana sayıda açıkça ayır. Örneğin 48,2 μT yanında Model tahmini yazsın. |

### 03 · Ses

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 03.02 Ses analizörü | 14 | 11 | 14 | 0 | Öncelik | Mikrofon açılmadan Dondur ve ofset ayarlarını gösterme. Başlangıçta mod, izin ve kısa açıklama yeterli. |
| 03.03 Ton üreteci | 6 | 4 | 6 | 0 | Koru | Çal altta doğru yerde. Hassas frekans ile kadranın aynı değeri düzenlediğini vurgula. |
| 03.04 Metronom | 7 | 4 | 7 | 0 | Koru | Tap tempo ve Başlat dengeli. Vuruş ölçülerini birlikte tut. |
| 03.05 Enstrüman akort cihazı | 11 | 10 | 11 | 0 | İyileştir | Mikrofon kapalıyken Bir tel çal erken geliyor. Önce mikrofon adımını göster, ardından akort yönergesini değiştir. |
| 03.06 Ses kaydedici | 1 | 0 | 1 | 0 | İyileştir | Geçici saklama uyarısını koru. İlk kayıttan önce boş kayıt panelini daralt. |
| 03.08 Gürültü üreteci | 6 | 5 | 6 | 0 | İyileştir | Renk adlarının ses türü olduğunu açıklayan kısa örnek ekle. Zamanlayıcı açılır kalsın. |
| 03.10 Stereo testi | 5 | 0 | 5 | 0 | İyileştir | Sol, Orta ve Sağ aynı sırada olsun. Faz seçenekleri ikinci sırada yer alsın. |
| 03.11 BPM ölçer | 3 | 1 | 3 | 0 | İyileştir | Büyük dokunma yüzeyini koru. Türkçe ekrandaki TAP yerine Vur veya Dokun kullan. |

### 04 · Hesap

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 04.01 Hesap makinesi | 22 | 2 | 22 | 0 | Koru | Sayı ve işlem tuşlarını azaltma. Bilimsel mod ayrı kalsın. |
| 04.03 Ticari hesaplayıcı | 6 | 6 | 6 | 0 | İyileştir | Altı görevden sonra yalnızca seçili işlemin alanlarını göster. İndirimde son fiyatı öne çıkar. |
| 04.06 Birim dönüştürücü | 2 | 0 | 2 | 0 | Koru | Yer değiştirme düğmesi iki birimin arasında anlamlı. Sonucu dokunarak kopyalama ipucu iyi. |
| 04.07 Oran-orantı | 2 | 2 | 2 | 0 | Koru | Doğru ve ters orantı ayrımı yeterli. Bilinmeyenin yerini formülle aynı renkte belirt. |
| 04.08 Kesir | 4 | 4 | 4 | 0 | İyileştir | Küçük işlem sembollerinin dokunma alanını büyüt. Kesir gösterimini koru. |
| 04.10 Geometri | 3 | 3 | 3 | 0 | İyileştir | Açı ve kenar adlarını küçük bir çizimle eşleştir. Sonuç kartlarının sayısını artırma. |
| 04.11 Alan ve hacim | 0 | 0 | 0 | 0 | İyileştir | Şekil seçiminden sonra yarıçap ve yükseklik için tek bir referans çizimi ekle. |
| 04.12 Denklem çözücü | 4 | 4 | 4 | 0 | İyileştir | Dar formül sekmelerini kısa adlarla destekle. Katsayıları denklem üzerinde vurgula. |
| 04.13 Teknik hesaplar | 6 | 6 | 6 | 0 | İyileştir | İki sekme satırı yerine üstte alanı, altında seçili hesabı göster. Ölçek ve Ağırlık doğrudan bulunabilir kalsın. |

### 05 · Görüntü

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 05.01 Renk stüdyosu | 8 | 6 | 8 | 0 | Koru | Renk örneği ana yüzey olarak güçlü. Kopyalama sonrası hangi biçimin alındığını göster. |
| 05.04 QR merkezi | 18 | 18 | 18 | 0 | Öncelik | Üret ekranında içerik ve önizleme üstte, paylaşma ve indirme altta olsun. Logo ve hata düzeltmeyi Gelişmiş içinde tut. |
| 05.05 Kamera yardımcısı | 4 | 2 | 4 | 0 | Öncelik | Kamera kapalıyken altta Kamerayı aç göster. Görüntü geldikten sonra aynı konumda Dondur sun. |
| 05.06 Aydınlatma | 4 | 3 | 4 | 0 | İyileştir | Flaş desteklenmiyorsa ekran ışığına geçişi koru. Ekran ışığının fiziksel flaş olmadığını etikette belirt. |
| 05.08 Görüntü düzenleyici | 15 | 11 | 15 | 0 | Öncelik | Dosya yokken yalnızca Görüntü seç. Boyut, kalite ve çıktı işlemlerini yüklemeden sonra aç. |

### 06 · Şans ve karar

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 06.01 Rastgele seçici | 9 | 8 | 9 | 0 | İyileştir | Zar adedi seçeneklerini koru. Sonucu yeniden üretmek için büyük zar alanını da kullanılabilir kıl. |
| 06.03 Karar ve kura merkezi | 6 | 4 | 6 | 0 | İyileştir | Çark ve Çevir güçlü. Liste · 6 yerine 6 kişi · Düzenle gibi eylemi açıklayan bir etiket dene. |
| 06.09 Rastgele veri | 7 | 4 | 7 | 0 | İyileştir | Uzunluk kadranının yanında sayı girişi sun. Parola üretimi ile kopyalamayı ayrı tut. |
| 06.11 Taş-kâğıt-makas | 3 | 0 | 3 | 0 | Koru | Üç el seçeneği yeterli. Simgelerin erişilebilir adlarını ve tur sonucunu koru. |

### 07 · Cihaz ve ağ

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 07.04 Ağ merkezi | 3 | 1 | 3 | 0 | İyileştir | İlk ekranda testin neyi ölçtüğünü netleştir. Sunucu gecikmesini internet hızıyla karıştırma. |
| 07.07 URL çözümleyici | 2 | 0 | 2 | 0 | Öncelik | Boş bağlantı alanında Temizle yerine Yapıştır öne çıksın. Veri girildiğinde alan adı ve parametreleri grupla. |
| 07.08 BLE cihaz tarayıcı | 1 | 0 | 1 | 0 | İyileştir | BLE kısaltmasını açıklayıp cihaz seçicinin açılacağını söyle. Tek tarama düğmesi doğru. |
| 07.10 Ekran test merkezi | 5 | 4 | 5 | 0 | İyileştir | Tüm testleri sırayla ile Testi başlat ilişkisini netleştir. Tek testi ve tam taramayı açıkça ayır. |
| 07.12 Sensör paneli | 1 | 1 | 1 | 0 | İyileştir | İlk bakışta kullanılabilir sensörleri önce göster. Bekleyen değerleri tek durum altında topla. |
| 07.13 Cihaz merkezi | 8 | 6 | 8 | 0 | İyileştir | Ölçüm kartlarına dokunmanın panoyu değiştirdiğini küçük bir sabitleme simgesiyle anlat. |

### 08 · Metin

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 08.01 Hızlı not | 7 | 2 | 7 | 0 | İyileştir | Kopyala ve Paylaş erişilebilir kalsın. Boş notta içerik üretimini ve çizimi öne çıkar. |
| 08.02 Metin analizörü | 4 | 4 | 4 | 0 | Koru | İstatistikler doğrudan güncelleniyor. İlk sırada kelime ve karakteri tut. |
| 08.04 Metin düzenleyici | 7 | 5 | 7 | 0 | İyileştir | İşlem zincirinin sırasını görünür yap. Hepsini kaldır ile tek işlem silmeyi ayır. |
| 08.05 Metin karşılaştırma | 0 | 0 | 0 | 0 | İyileştir | Dar ekranda iki sütun uzun metinleri zorluyor. Tam genişlikte ayrı düzenleme görünümü dene. |
| 08.08 Kod dönüştürücü | 10 | 10 | 10 | 0 | İyileştir | İki Kopyala düğmesini Girdiyi kopyala ve Kodu kopyala olarak erişilebilir biçimde adlandır. |
| 08.11 Metin seslendirme | 3 | 0 | 3 | 0 | İyileştir | Başlangıçta Oku baskın olsun. Duraklat ve Durdur konuşma başladığında etkin görünsün. |
| 08.12 Lorem Ipsum üretici | 7 | 5 | 7 | 0 | Koru | Adet, tür ve sonuç sırası mantıklı. Kopyala ana eylem olarak kalsın. |

### 09 · Konum ve gökyüzü

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 09.01 Konum merkezi | 7 | 5 | 7 | 0 | Öncelik | Koordinat yokken Kopyala ve Haritada aç yerine Konumu al veya erişim açıklaması sun. |
| 09.03 İki nokta arası mesafe | 3 | 1 | 3 | 0 | İyileştir | Konumum düğmelerini A ve B alanlarına bağlı tut. Noktaları haritada seçme seçeneğini ikinci adımda sun. |
| 09.04 Güneş merkezi | 6 | 5 | 6 | 0 | Koru | Zaman eğrisi ve olay saatleri güçlü. Yer adının dar ekranda okunmasını iyileştir. |
| 09.05 Ay merkezi | 6 | 6 | 6 | 0 | Koru | Ay görseli ve evre adı güçlü. Takvim ve ayrıntılar ikinci seviyede kalabilir. |
| 09.06 Kıble yönü | 2 | 1 | 2 | 0 | İyileştir | Varsayılan şehri pusula açısının yanında göster. Canlı yön ile hesaplanan açıyı ayır. |
| 09.10 İrtifa farkı | 3 | 1 | 3 | 0 | İyileştir | Pozitif ve negatif farkı Yükseliş veya İniş olarak da yaz. A ve B alanlarını koru. |

### 10 · Deney

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 10.01 Çift sarkaç | 8 | 8 | 8 | 0 | İyileştir | Deney sahnesine alan açmak için kütle ve ip ayarlarını açılır bir grupta dene. |
| 10.02 Parçacık simülasyonu | 4 | 3 | 4 | 0 | Koru | Çek, İt ve Dağıt doğrudan etki ediyor. Sahneye dokunmayı kısa bir örnekle anlat. |
| 10.04 Newton beşiği | 4 | 0 | 4 | 0 | Koru | Top adedi ve İki yandan seçenekleri anlaşılır. Deney yüzeyini küçültme. |
| 10.05 Baloncuk patlatma | 49 | 48 | 49 | 0 | Koru | Baloncukların her biri bir oyun hedefi. Bunları araç düğmesi yoğunluğu gibi değerlendirme. |
| 10.06 Akışkan simülasyonu | 1 | 0 | 1 | 0 | İyileştir | İlk dokunuş için sahnede kısa bir akış izi göster. Temizle ikincil kalsın. |
| 10.07 Dijital kum | 8 | 0 | 8 | 0 | Koru | Malzeme ve kalınlık ayrımı net. Temizle eylemini seçimlerden görsel olarak ayır. |
| 10.08 Fraktal üretici | 12 | 12 | 12 | 0 | İyileştir | Yakınlaştırma simgeleri ile hazır konumları ayrı tut. Uzun koordinatı bilgi alanına taşı. |
| 10.09 Game of Life | 11 | 3 | 11 | 0 | İyileştir | Dört örnek deseni tek açılır menüde topla. Duraklat ve Adım görünür kalsın. |
| 10.11 Dalga simülatörü | 4 | 3 | 4 | 0 | Koru | Üç deney modu ve Durgunlaştır yeterli. Seçili kaynağı sahnede vurgula. |
| 10.13 Yörünge laboratuvarı | 16 | 6 | 16 | 0 | İyileştir | Örnek yörüngeleri yatay şeritte büyüt. Denetimleri sahne, örnek ve oynatma olarak grupla. |

### 11 · Gözlem

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 11.02 Gökyüzü atlası | 12 | 12 | 12 | 0 | İyileştir | Altı mod ve zaman denetimleri yarışıyor. Zaman ayarını seçili tarih çevresinde topla. |

### 12 · Uzay

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 12.01 Güneş sistemi merkezi | 13 | 10 | 13 | 0 | İyileştir | Hız ile uzaklık ölçeği farklı kavramlar. Hızı oynatma grubuna, ölçeği görünüm ayarına al. |
| 12.03 Yıldız renk atlası | 0 | 0 | 0 | 0 | Koru | Sıcaklık sürgüsü ve renk değişimi doğrudan ilişkili. Sayısal değeri görünür tut. |
| 12.08 Kozmik ölçek | 8 | 4 | 8 | 0 | Koru | Tekerlek ve ölçek görseli ayırt edici. İnce adım için komşu ölçek adlarını kullan. |
| 12.09 Astronomi takvimi | 7 | 3 | 8 | 0 | İyileştir | Her satırdaki Geri sayım düğmesini daha sakin göster. Tarihi ve olay adını önce okut. |

### 13 · Üretkenlik

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 13.01 Sayaç | 13 | 9 | 13 | 0 | Öncelik | Çarpan, hedef ve otomatik sayma aynı anda alan kaplıyor. Ana sayı ve artı/eksi kalsın, ayarları tek gruba taşı. |
| 13.02 Alışkanlık sayacı | 5 | 0 | 5 | 0 | İyileştir | Günlük işaretleme ile silme çarpısını ayır. Yanlış silmeyi geri alma ile güvenceye al. |
| 13.03 Kişisel kontrol paneli | 1 | 0 | 1 | 0 | İyileştir | Bilgi yoğun. Günüm kartından bağlı göreve geçişi belirginleştir, isteğe bağlı metrikleri azalt. |
| 13.04 Kısa kontrol listesi | 3 | 2 | 3 | 0 | Koru | Kontrol ve Alışveriş ayrımı açık. Ekle düğmesiyle klavye onayının aynı işi yaptığını koru. |
| 13.05 Zaman çizelgesi | 3 | 0 | 3 | 0 | İyileştir | Henüz olay yokken JSON dışa aktar geri planda kalsın. Ekle işlemi tarihle birlikte öne çıksın. |
| 13.06 CSV görüntüleyici | 2 | 0 | 2 | 0 | İyileştir | Örnek veriyi açıkça etiketle. Dosya aç ilk adım, dönüştürme ikinci adım olsun. |
| 13.07 JSON biçimlendirici | 8 | 6 | 8 | 0 | İyileştir | Giriş ve sonucu etiketle. Ağaç görünümünü ikincil tut, Kopyala düğmesinin çıktıya ait olduğunu belirt. |
| 13.08 UUID üretici | 4 | 2 | 4 | 0 | Koru | Üret ve Hepsini kopyala ayrımı yeterli. Tek satır kopyalama varsa satırda göster. |
| 13.09 Hash hesaplayıcı | 1 | 0 | 1 | 0 | İyileştir | Uzun özet değerini kolay kopyalanabilir yap. Eşleşme durumunu yalnız renkle anlatma. |
| 13.14 PDF merkezi | 7 | 5 | 7 | 0 | İyileştir | Birleştir sekmesindeki tek PDF ekle yaklaşımını Sayfalar bölümüne de uygula. Çıktı işlemleri belgeyle gelsin. |
| 13.13 Zikirmatik | 4 | 1 | 4 | 0 | Koru | Büyük sayma alanı ve Geri al doğru ikili. Dekoratif halkayı koru. |
| 13.12 Basit grafik çizici | 3 | 3 | 3 | 0 | İyileştir | Grafik güçlü. Fonksiyon renklerini eğriyle eşleştir, üçüncü alanı gerektikçe aç. |

### 14 · Oyun

| Araç | 360 D | 360 K | 390 D | 390 K | Karar | Değerlendirme |
|---|---:|---:|---:|---:|---|---|
| 14.01 Blok Yağmuru | 6 | 3 | 6 | 0 | Koru | Tek parmakla oyun doğru tercih. Başlangıçta hız seçimi ve Başla yeterli. |
| 14.02 Yılancık | 13 | 10 | 13 | 0 | İyileştir | Kenar tipi, hız ve beş labirent ilk ekranda yarışıyor. Son ayarlarla Başla ve isteğe bağlı Oyun ayarları dene. |
| 14.03 Ateşböceği | 3 | 0 | 3 | 0 | Koru | Tek Uç düğmesi ve sahne anlatımı güçlü. İlk geçit öğretici kalsın. |
| 14.04 Işık Topu | 3 | 0 | 3 | 0 | Koru | Başla ve kısa sürükleme ipucu yeterli. Oyun sırasında açıklama göstermemeyi sürdür. |
| 14.05 Kat Kat | 3 | 0 | 3 | 0 | Koru | Tek başlangıç eylemi ve dokunma talimatı yeterli. |
| 14.06 Eşini Bul | 6 | 3 | 6 | 0 | İyileştir | Kart yüzeyleri oyun hedefi. Başlangıç perdesinin arkasındaki kartların odak sırasına girmediğini doğrula. |
