# Toolest için Firebase kurulumu

Doğrulanmış hesaplarda panoları elle veya otomatik yedekleyebilirsin. Otomatik yedekleme her beş dakikada bir yalnızca uygulama ön plandayken değişen pano ve ayarları gönderir. Toolest projesinde menü Ayarlar › Veri yönetimi › Çevrimiçi yedek altında açılır. Yeni bir proje için aşağıdaki adımlar yeterlidir.

## 1. Web uygulamasını kaydet

1. [Firebase Console](https://console.firebase.google.com/) sayfasında Google hesabınla oturum aç.
2. **Proje oluştur** seçeneğiyle Toolest projesini oluştur. Spark planında kal. Analytics ve Gemini gerekli değil.
3. Projenin ana sayfasında **Uygulama ekle** düğmesine, ardından **Web** simgesine (`</>`) bas.
4. Takma ad olarak Toolest Web yaz. Hosting kutusunu boş bırak ve **Uygulamayı kaydet** düğmesine bas.
5. Gösterilen `firebaseConfig` nesnesini sakla. Sonradan **Proje ayarları → Genel → Uygulamalarınız** bölümünde de bulabilirsin. Bu bağlantı için yalnızca `projectId` ve web `apiKey` değeri kullanılır. Servis hesabı dosyası veya özel anahtar gerekmez.

## 2. E-posta üyeliğini aç

**Build → Authentication → Get started → Sign-in method → Email/Password** bölümünde ilk anahtarı açıp kaydet. Parolasız bağlantıyı kapalı bırak.

## 3. Firestore oluştur

**Build → Firestore Database → Create database** yolunu izle. Standard sürümü, `(default)` veritabanı ve **Production mode** seç. Verilerin tutulacağı bölgeyi oluştururken dikkatle seç. Bu uygulama için Storage veya Realtime Database gerekmez.

## 4. Kuralları yayımla

Yeni proje için Firestore Database ekranında **Rules** sekmesine gir. [firestore.rules](firestore.rules) dosyasının tamamını yapıştır ve **Publish** düğmesine bas. Mevcut bir projede başka uygulamaların kurallarını ezme.

## 5. Bağlantıyı doğrula

Canlıya geçmeden önce gizlilik ve hesap silme açıklamalarını güncelle. Web kimlikleri js/firebase-config.js içinde tanımlı. Kurallar ve e-posta girişi hazır olunca aynı dosyada `cloudEnabled` değerini `true` yap. Önce yerel ortamda iki ayrı test hesabıyla dene. Oturumsuz erişim, doğrulanmamış adres, başka kullanıcıya erişim ve yedek listeleme reddedilmeli. Kendi hesabında yedekleme, geri yükleme ve silme çalışmalı. Yedeksiz kullanılan araçların ağ bağlantısı gerektirmediğini kontrol et.

Yedek yalnızca pano adlarını, kart düzenlerini, kart parametrelerini ve uygulama ayarlarını içerir. Notlar, listeler, oyun kayıtları, konum geçmişi, PDF ve diğer dosyalar dahil edilmez. Uygulama veriyi uçtan uca şifrelemez. Cihazı sıfırlamak bulut yedeğini silmez.

[Web kurulumu](https://firebase.google.com/docs/web/setup) · [E-posta üyeliği](https://firebase.google.com/docs/auth/web/password-auth) · [Firestore başlangıcı](https://firebase.google.com/docs/firestore/quickstart) · [Erişim kuralları](https://firebase.google.com/docs/firestore/security/rules-conditions)
