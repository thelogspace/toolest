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

## Doğrulama

Proje kökünde Chrome ve Playwright ile `python tests/mobile.py` çalıştır. Tarayıcıdaki denetimler yerel köprüyü taklit eder. [Fiziksel cihaz kabul turu](../Toolest-Mobil-UX-1.0.82.md) için sistem izinlerini, ekran kilidini, arka planı, dosya seçiciyi ve bildirimleri telefonda ayrıca dene. Özellikle reddedilen fener izni, arka planda süresi dolan ve durdurulan sayaçlar, dosya paylaşımından vazgeçme, büyük PDF kaydetme ve uygulama güncellemesinden sonra taslağı açma denenmeli.
