# Toolest telefon uygulaması

Web kaynaklarıyla aynı sürümü derlemek için bu dizinde Node 22 veya üzeri ile çalıştır.

```sh
npm ci
npm run sync
npx cap open android
```

Android için JDK 21 ve SDK 36 kullanıldı. Windows'ta android dizininden `.\gradlew.bat assembleDebug` ile deneme paketi oluşturulur. iOS için macOS ve Xcode ile `npx cap open ios` çalıştır.

`www`, `android` ve `ios` yerel derleme dizinleridir. Her web değişikliğinden sonra tekrar senkronize et. Java sınıfları, Swift köprüsü ve pazarlama sürümü senkronizasyonda güncellenir. Kalıcı değişiklikleri bu dizindeki kaynaklara ve sync.mjs dosyasına işle. Uygulama kimliği geçici olarak `xyz.logspace.toolest` seçildi. Değişirse Java paketini ve senkronizasyon yolunu da güncelle. Mağaza öncesi imza, simge, açılış görseli, gizlilik bildirimleri ve mağaza derleme numaralarını doğrula.

Fener kamera görüntüsü oluşturmaz. Android flaş donanımı için CAMERA izni isteyebilir. Kamera ve mikrofon ayrı kullanıcı işlemleriyle açılır. Dosyalar özel önbellekten sistem belge seçicisine veya paylaşım penceresine iletilir. Paylaşım için tutulan bir günden eski kopyalar sonraki başlangıçta temizlenir.

Geri sayım, odak, kum saati ve çoklu zamanlayıcı mevcut bitiş zamanına göre yerel bildirim planlar. Bildirimin zamanında teslimi cihaz izinlerine ve güç yönetimine bağlıdır. Kesin alarm izni istenmez. QR okuma yerel jsQR modülünü kullanır.

## 1.0.86 mobil özellikleri

Senkronizasyon Türkçe OCR için Tesseract.js motorunu, dil verisini ve PDF işaretleme için pdf-lib kitaplığını uygulamayla paketler. OCR tek görseli işler. Basılı metin için tasarlandı. PDF işaretleme seçilen sayfaya bir imza görseli veya tek satırlı metin yerleştirir. Kriptografik imza oluşturmaz. Kaynak korunur. Çok büyük belgeler düşük bellekli cihazlarda ayrıca sınanmalıdır.

Android ana ekran widget’ı ve uygulama kısayolları senkronizasyonda eklenir. iOS ana ekran kısayolları SceneDelegate üzerinden açılır. İsteğe bağlı iOS 17 WidgetKit uzantısı için macOS üzerinde xcodeproj Ruby paketi kurulu olmalı. `npm run sync` sonrasında `ruby widget.rb` komutunu çalıştırıp Xcode içinde App ve QuickWidget hedeflerinin imza ayarlarını kontrol et. Widget sistemden yalnızca araç açar. Kayıtlar ve cihaz sensörleri ana ekranla paylaşılmaz.

Android için Gradle görevleri `assembleDebug` ve `bundleRelease`. Yerel AAB imzasızdır. Mağaza sürümüne geçmeden önce uygulama kimliği, sürüm kodu ve imzalama anahtarını kesinleştir. iOS için gizlilik beyanını, SDK gizlilik dosyalarını ve App Store arşivini Xcode üzerinde kontrol et. Test için `npm run sync` sonrası proje kökünde `python tests/ux86.py` çalıştırılabilir.

[Önizlemeler](previews/) 390 × 844 görünümde, Türkçe Chrome simülasyonuyla üretildi. Mağaza teslimi öncesinde gerçek cihaz ekranlarıyla karşılaştır. Yenilemek için proje kökünde `python tests/store_previews.py` çalıştır.

## Doğrulama

Proje kökünde Chrome ve Playwright ile `python tests/mobile.py` çalıştır. Tarayıcıdaki denetimler yerel köprüyü taklit eder. [Fiziksel cihaz kabul turu](../Toolest-Mobil-UX-1.0.82.md) için sistem izinlerini, ekran kilidini, arka planı, dosya seçiciyi ve bildirimleri telefonda ayrıca dene. Özellikle reddedilen fener izni, arka planda süresi dolan ve durdurulan sayaçlar, dosya paylaşımından vazgeçme, büyük PDF kaydetme ve uygulama güncellemesinden sonra taslağı açma denenmeli.
