// About: the app, LogSpace, every release note, and the legal texts (privacy, KVKK notice, terms).
// The legal texts state facts about the app; when the app changes, keep them true (and bump LEGAL_UPDATED):
// - no account, ads, analytics, cookies, crash reports or third-party code; settings, layout, tool data and
//   usage statistics live in localStorage on the device; the app's files are cached for offline use;
// - camera, microphone, motion sensors, location and Bluetooth are used only when the user starts the
//   tool that needs them, and are processed on the device;
// - the app contacts no third-party service at all: the speed and latency tests use Toolest's own server
//   (the files under net/ on the same host); the latency test can also reach an address the user types;
// - sharing goes through the device's own share sheet; map links are only text the user chooses to share;
// - the site is hosted on GitHub Pages.
// Loaded only when the About sheet opens. The version number lives in js/version.js.
import { h } from './ui.js';
import { APP_NAME, SLOGAN, APP_VERSION, LEGAL_CONTACT } from './version.js';

export const LEGAL_UPDATED = '2026-12-23';

// Every release, newest first. Versions advance by 0.0.1; "was" is the number the release first shipped under.
export const CHANGELOG = [
  { v: '1.1.007', date: '2026-12-24', title: 'Toolest giriş adresi', notes: [
    'Web’de Google ile giriş işlemleri artık auth.logspace.xyz üzerinden yapılıyor.',
  ] },
  { v: '1.1.006', date: '2026-12-23', title: 'Google girişinde otomatik deneme', notes: [
    'Google girişi takılırsa Toolest ön plandayken iki saniye sonra bir kez otomatik olarak yeniden dener.',
  ] },
  { v: '1.1.005', date: '2026-12-23', title: 'Google girişinde yeniden deneme', notes: [
    'Google girişi üç saniyede sonuçlanmazsa oturum tekrar kontrol edilir ve Tekrar dene seçeneği görünür.',
  ] },
  { v: '1.1.004', date: '2026-12-23', title: 'Google ile ilk giriş', notes: [
    'Google oturumu doğrulandığında giriş penceresinin yanıtı gecikse bile yedekleme ekranı açılır.',
  ] },
  { v: '1.1.003', date: '2026-12-23', title: 'Akıcı saat ve ayarlarda geri dönüş', notes: [
    'Analog saatin Akıcı ve Tık tık seçenekleri canlı kartlara da uygulanır. Ana ekran başlığından tarih kaldırıldı.',
    'Ayarların alt menülerinden geri okuna dokunarak veya telefonun geri hareketiyle aynı sekmeye dönebilirsin.',
    'Çark ve saat yardım metinleri ile ayar yolları güncellendi.',
    'Yerel yedekte dosya boyutunu görebilir, panoları ve seçtiğin araçların kayıtlarını ayrı kaydedebilirsin.',
  ] },
  { v: '1.1.002', date: '2026-12-23', title: 'Daha hafif pano renkleri', notes: [
    'Pano rengi ekranın üst %15’inde yumuşakça kaybolur.',
    'Bir yıldan uzun süre giriş yapılmayan hesapların verilerinin silinebileceği kullanım koşullarına ve gizlilik metinlerine eklendi.',
  ] },
  { v: '1.1.001', date: '2026-12-23', title: 'Pano renkleri', notes: [
    'İlk sayfanın arka planı korundu. Diğer sayfalardaki hafif renk geçişleri kaydırırken parmağını takip ediyor.',
  ] },
  { v: '1.0.114', date: '2026-12-23', title: 'Yedekleme ve hesap görünümü', notes: [
    'Veriler sekmesinde hesap adresi, yedekleme durumu ve otomatik yedekleme anahtarı doğrudan görünür.',
    'Yerel dosya pano veya ayarları değiştirirse bulut yedeği korunur. Devam etmek için Şimdi yedekle veya Yedekten geri yükle seçilir.',
  ] },
  { v: '1.0.113', date: '2026-12-23', title: 'Sade ayarlar', notes: [
    'Ayarlar artık Genel, Pano, Veriler ve Yardım sekmelerinde. Yedekleme ve geri yükleme seçenekleri Veriler bölümünde bir arada.',
  ] },
  { v: '1.0.112', date: '2026-12-23', title: 'Ana ekranda yedekleme durumu', notes: [
    'Otomatik yedekleme açıkken Toolest adının yanındaki simgeye dokunarak durumu görebilirsin.',
    'Hesap ve yedek silme seçenekleri Hesap yönetimi bölümüne taşındı.',
  ] },
  { v: '1.0.111', date: '2026-12-23', title: 'Sabit kronometre ve otomatik yedek', notes: [
    'Kronometre ilk turda yer değiştirmez. E-posta ile giriş ve kayıt tek düğmede birleşti.',
    'Girişten sonra panolar ve ayarlar değişirse uygulama ön plandayken 5 dakikada bir yedeklenir. Çevrimiçi yedek bölümünden kapatabilirsin.',
  ] },
  { v: '1.0.110', date: '2026-12-23', title: 'Daha sade giriş ekranı', notes: [
    'Web’de Google veya e-posta ile devam edebilirsin. E-posta ve parola alanları seçimden sonra açılır.',
  ] },
  { v: '1.0.109', date: '2026-12-23', title: 'Kronometre temaları ve yeni yazı tura', notes: [
    'Kronometrede Klasik, Fildişi, Sade ve Spor kadranlarından birini seçebilirsin. Kadran değişirken süre ve turlar korunur.',
    'Yazı turada para birimi seçimi kaldırıldı. Özgün paranın güneş yüzü yazı, ay yüzü tura.',
  ] },
  { v: '1.0.108', date: '2026-12-23', title: 'İlk açılışta yedekleme seçimi', notes: [
    'İlk açılışta çevrimiçi yedeklemeyi kurabilir veya çevrimdışı devam edebilirsin. Yedekleme her zaman Ayarlar’dan erişilebilir.',
  ] },
  { v: '1.0.107', date: '2026-12-23', title: 'Web’de Google ile giriş', notes: [
    'Çevrimiçi yedek ekranındaki Google ile devam et düğmesiyle hesap oluşturabilir veya giriş yapabilirsin. E-posta seçeneği de kullanılabilir.',
  ] },
  { v: '1.0.106', date: '2026-12-23', title: 'İsteğe bağlı çevrimiçi yedek', notes: [
    'Ayarlar › Veri yönetimi › Çevrimiçi yedek bölümünde e-posta hesabı oluşturabilir ve adresini doğrulayabilirsin.',
    'Panolarını ve ayarlarını elle yedekleyip geri yükleyebilirsin. Notlar, listeler ve dosyalar bu yedeğe dahil edilmez.',
  ] },
  { v: '1.0.105', date: '2026-12-23', title: 'İsteğe bağlı çevrimiçi yedek hazırlığı', notes: [
    'Firebase web projesi tanımlandı. Kurulum tamamlanana kadar üyelik kapalıdır. Yerel yedekler kullanılabilir.',
  ] },
  { v: '1.0.104', date: '2026-12-23', title: 'Daha geniş oyun alanları', notes: [
    'Altı oyunda ekran alanı büyüdü. Zar ve yazı turada doğrudan oyun alanına dokunabilirsin.',
    'Çarkın ilk açılışta görünmemesine yol açan çizim hatası giderildi.',
    'Ayarlar › Veri yönetimi bölümünden basılı tutup onaylayarak cihazdaki Toolest verilerini silebilirsin.',
  ] },
  { v: '1.0.103', date: '2026-12-23', title: 'Madeni paralar ve sabit sonuç alanları', notes: [
    'Yazı turada 1 TL, 1 € ve 1 $ seçenekleri ile yeni kabartma çizimler var.',
    'Rastgele sayıda sonuç ve geçmiş alanları sabit kalır. Renk geçmişi ve Taş-kâğıt-makas puan alanı düzenlendi.',
  ] },
  { v: '1.0.102', date: '2026-12-23', title: 'Ortak sekmeler ve saat kadranları', notes: [
    'Hızlı Not, Ses Analizörü, Cihaz Merkezi ve hesap araçlarında ana sekmeler QR Merkezi ile aynı konumda.',
    'Analog saate Klasik, Fildişi, Sade ve Spor kadranları eklendi. Seçilen stil ana ekran kartına da yansır.',
    'Pusula ibresi kuzey ve güney harflerinden ayrıldı.',
  ] },
  { v: '1.0.101', date: '2026-12-23', title: 'Birlikte başlayan zamanlayıcılar ve yeni zar atışı', notes: [
    'Süre ekle ile hazır veya özel süre seç, ad ver ve hemen başlat ya da listeye ekle. Tümünü başlat ve Tümünü duraklat ile birlikte yönet.',
    'Zarlar yerinden hareket eder, üç boyutta döner ve masada yavaşlayarak durur.',
  ] },
  { v: '1.0.100', date: '2026-12-23', title: 'Sabit sekme konumları', notes: [
    'QR merkezi ve diğer sekmeli araçlarda içerik değişince sekmelerin yukarı veya aşağı sıçraması giderildi.',
  ] },
  { v: '1.0.99', date: '2026-12-23', title: 'Daha sade araç ekranları', notes: [
    'Kamera, konum, ses, görüntü ve PDF araçlarında işlemler ilgili veri hazır olduğunda görünür.',
    'QR üretirken içerik türünü seçebilir, hata düzeltme ayarlarına Gelişmiş bölümünden ulaşabilirsiniz.',
    'Sayaç ve Yılancık ayarlarını ayrı açabilirsiniz. Çoklu zamanlayıcıda kendi sürenizi belirleyebilirsiniz.',
    'Kişisel panelde Günüm ile alışkanlıkları ve görmek istediğiniz zaman bilgilerini seçebilirsiniz.',
    'Küçük telefonlarda dokunma alanlarını büyüttük. Uzun başlıklı araçlarda paylaşım ve yardım için üç noktaya dokunun.',
    'Gözlem zamanı, yörünge örnekleri ve deney ayarlarını düzenledik. Sensör paneli yalnızca gelen değerleri gösterir.'
  ] },
  { v: '1.0.98', date: '2026-12-23', title: 'Yılancık · Daha hızlı tepki', notes: [
    'Düz kaydırmalarda daha kısa bir hareket yeterli. Yılanın başı bir sonraki adımı beklemeden dönüş yönüne bakıyor.'
  ] },
  { v: '1.0.97', date: '2026-12-23', title: 'Yılancık · Kaydırarak oyna', notes: [
    'Yön düğmelerini kaldırdık. Yılan yatay giderken yukarı veya aşağı, dikey giderken sağa veya sola kaydırın.'
  ] },
  { v: '1.0.96', date: '2026-12-23', title: 'Ateşböceği · Yeni geçitler', notes: [
    'İlk 10 geçitten sonra bazen en üstteki açıklıktan en alta, bazen de en alttan en üste uçmanız gerekiyor.'
  ] },
  { v: '1.0.95', date: '2026-12-23', title: 'Ana ekran', notes: [
    'Sürüm numarasını ana ekranda Toolest adının altında görebilirsiniz.'
  ] },
  { v: '1.0.94', date: '2026-12-23', title: 'Arama ve pano', notes: [
    'Tüm araçlar için herhangi bir pano sayfasını aşağı çekin. Doğrudan yazmak için Araç ara düğmesine dokunun.',
    'Son sayfadan sonra sola kaydırınca araç listesi açılmaz. Sayfa noktaları yalnızca panoları gösterir.',
    'Klavye açıldığında arama kutusunun daralıp sağa kayması düzeltildi.'
  ] },
  { v: '1.0.93', date: '2026-12-23', title: 'Blok Yağmuru · Sabit sıra', notes: [
    'Saklı alanı kaldırıldı. Sıradaki blok, oynadığınız parça yerleşene kadar değişmez.'
  ] },
  { v: '1.0.92', date: '2026-12-23', title: 'Blok Yağmuru · Daha hassas kontrol', notes: [
    'Aşağı kaydırırken parmağınız hafifçe sağa veya sola kaysa bile blok aynı sütunda kalır.'
  ] },
  { v: '1.0.91', date: '2026-12-22', title: 'Blok Yağmuru · Tek parmakla oyun', notes: [
    'Alt ve yan hareket düğmelerini kaldırdık. Bloğu döndürmek için dokunun, taşımak için sürükleyin. Hızlıca aşağı kaydırarak bırakın, yukarı kaydırarak saklayın.'
  ] },
  { v: '1.0.90', date: '2026-12-22', title: 'Blok Yağmuru · Akıcı düşüş', notes: [
    'Bloklar ekrana girdikleri andan itibaren seviyenin hızında düşüyor.',
    'Bloklar zemine veya başka bir bloğa değince hafifçe sıkışıp yerine oturuyor.'
  ] },
  { v: '1.0.89', date: '2026-12-22', title: 'Blok Yağmuru ve dokunma geri bildirimi', notes: [
    'Blok Yağmuru alanı 18 satırdan 20 satıra çıktı. Yeni bloklar yukarıdan süzülerek giriyor.',
    'Hızlı in düğmesini basılı tuttukça blok hızlanıyor. Düğmeyi bırakınca bloğun yukarı sıçraması düzeltildi.',
    'Android’de dokunma titreşimleri kısaltıldı. Çok kısa aralıklarla gelen titreşimler tek dokunuşta birleştiriliyor.'
  ] },
  { v: '1.0.88', date: '2026-12-22', title: 'Canlı kart geçişleri', notes: [
    'Sayfayı kaydırırken parmağınızı ekranda tutsanız bile görünen oyun kartları hareket etmeye devam eder.',
    'Kartların giriş animasyonları kaydırmayla başlar ve sayfa durduğunda tekrarlanmaz.'
  ] },
  { v: '1.0.87', date: '2026-12-21', title: 'İngilizce arama ve gezinme', notes: [
    'Ayarlar, arama sonuçları, araç merkezi sekmeleri ve kartların bir bölümü İngilizce önizlemeye eklendi.',
    'İngilizce işlem aramaları ilgili sekmeye yönlendirir. Dil değişse de kayıtlı değerler korunur.'
  ] },
  { v: '1.0.86', date: '2026-12-21', title: 'Kısayollar ve kişisel kayıtlar', notes: [
    'Çoklu zamanlayıcılara renk ve ses seçimi, QR koleksiyonu, kayıtlı formüller ve gözlem noktaları eklendi.',
    'Toplu fotoğraf işlemleri, ses ölçümü kayıtları, kişisel panel ve görev araması geliştirildi.',
    'Mobil uygulamada görselden Türkçe metin okuma ve PDF kopyasına metin veya imza görseli ekleme seçenekleri var.',
    'Ortak arayüzde İngilizce önizleme ve küçük ekran düzenlemeleri eklendi.'
  ] },
  { v: '1.0.85', date: '2026-12-21', title: 'Daha hızlı araç geçişleri', notes: [
    'Kartına dokunduğunda araç yüklenmeye başlar. Açılış ve geri dönüş geçişleri kısaldı.',
    'Kaydırmadan sonraki dokunuşlar daha hızlı yanıt verir. Yüklenemeyen bir bölümü aynı ekrandan tekrar deneyebilirsin.',
  ] },
  { v: '1.0.84', date: '2026-12-21', title: 'Mobil kullanım ve izinler', notes: [
    'Fener telefon uygulamasında görüntü akışı açmadan çalışır. Mikrofonu ve kamerayı gerektiğinde sen açarsın.',
    'PDF çalışmasından çıkarken taslağı kaydedebilir, düzenlemeye dönebilir veya kaydetmeden çıkabilirsin.',
    'Kişisel kartlar, arama sonuçları ve hızlı not işlemleri sadeleşti. Küçük ekranlarda dokunma alanları genişledi.',
  ] },
  { v: '1.0.83', date: '2026-12-21', title: 'Sayaç ve yeni bloklar', notes: [
    'Sayaç’ta Otomatik say açıkken ana ekrandayken ve uygulama kapalıyken de sayım sürer; ana ekrandaki küp canlı sayıyı gösterir. Hedefe ulaşınca kendiliğinden durur.',
    'Blok Yağmuru’nda yeni parça takımı: 2, 3, 4, 5 ve 6 kareden oluşan 11 şekil (ikili, çubuk, köşe, kare, tepe, bayrak, kova, artı, büyük köşe, tuğla, merdiven). En büyük silme artık üç satır: “Üçlü!”.',
  ] },
  { v: '1.0.82', date: '2026-12-20', title: 'Yayına hazırlık', notes: [
    'Alttaki arama düğmesi büyüdü. Arama kutusundaki ✕ yazılanı siler ve klavyeyi kapatır.',
    'Fener açılınca flaş hemen yanar; flaşı olmayan cihazda ekran ışığı açılır. QR okuyucu ve mikrofonlu araçlar ek dokunuş beklemeden başlar.',
    'Yılancık’ta seçilebilir labirentler: Çerçeve, Koridor, Sütun ve Köşe. Her labirentin rekoru ayrı tutulur.',
    'Görsellerden PDF ve Tarama’da sayfalar bellekte sıkıştırılmış saklanır; çok sayfalı belgelerde telefon belleği dolmaz. Çok büyük fotoğraflar iPhone sınırına göre küçültülür.',
    'Metinler cihaz diline geçti; gizlilik ve kullanım metinleri mobil uygulamaya göre güncellendi, açık kaynak lisansları eklendi.',
  ] },
  { v: '1.0.81', date: '2026-12-20', title: 'Performans iyileştirmeleri', notes: [
    'Uygulama daha hızlı açılır: sürüm notları, yasal metinler ve “?” yardım metinleri yalnızca açtığında yüklenir.',
    'Kullanılmayan kod, stil ve eski araç simgeleri kaldırıldı; uygulama daha hafif.',
  ] },
  { v: '1.0.80', date: '2026-12-20', title: 'Kişisel kartlar ve belge taslağı', notes: [
    'Panolarına ad ver. İş ve ev listelerini, şehir saatlerini, geri sayımları ve hesaplarını bağımsız kart olarak ekle.',
    'İşlem araması genişledi. Paylaşılan bağlantılar desteklenen araçlarda açık sekmeye gider.',
    'PDF merkezinde Proje ile tek taslağı cihaza kaydet. Görsel PDF’lerini küçültebilir ve sayfa sırasını çevirebilirsin.',
    'Profil ağırlıklarını listede topla, CSV indir. Görselden palet çıkar, CSS veya JSON kaydet.',
    'Desteklenen ölçümlerde örnekleri CSV olarak al. Kayıt ekranında dijital ses düzeylerini incele.',
    'Astronomi olaylarını ve gün doğumu ya da batımını etkinlik geri sayımına aktar.',
  ] },
  { v: '1.0.79', date: '2026-12-19', title: 'Sekme kartları ve araçlar arası aktarım', notes: [
    'Kart ayarlarından KDV, Yakıt veya PDF birleştirme gibi işlemleri ayrı kartlar olarak ekleyebilirsin.',
    'Taramaları ve görsellerden üretilen PDF’leri indirmeden birleştirme listesine gönder.',
    'Hızlı nottan metin analizine ve CSV tablosundan JSON dönüşümüne doğrudan geç.',
    'Tüm araçlara kart önizlemeleri ve araca göre açılış hareketleri eklendi. Uzun sonuç listeleri küçük ekranlara uyarlandı.',
  ] },
  { v: '1.0.78', date: '2026-12-19', title: 'Saatler ve açılış hareketleri', notes: [
    'Analog ve paletli saatler 00.00’dan güncel saate ilerler.',
    'Aynı karta, araca veya sekmeye 30 saniye içinde döndüğünde açılış hareketi tekrarlanmaz.',
  ] },
  { v: '1.0.77', date: '2026-12-19', title: 'Üç kişisel pano', notes: [
    'Kart düzenin seçili panoya otomatik kaydedilir. Her panoyu ayrı ayrı sıfırlayabilirsin.',
    'Mevcut düzenin Özelleştirilmiş 1 olarak korunur. Düzen yedeği üç panoyu da içerir.',
  ] },
  { v: '1.0.76', date: '2026-12-19', title: 'Kartlar ve yeni açılış hareketleri', notes: [
    'Ana ekrandaki araçlara artık kart diyoruz. Düzenin ve kayıtların aynı kaldı.',
    'Analog saatin ibreleri açılışta güncel saate gelir. Paletli saat kartında rakamlar gerçek paletlerle değişir.',
    'Kartlar ve araçlar içeriklerine uygun hareketlerle açılır. Hareketi azalt seçeneğine uyulur.',
  ] },
  { v: '1.0.75', date: '2026-12-19', title: 'Tek ekranda ölçüm', notes: [
    'Su terazisi yenilendi. Kadran ekrana uyum sağlar, ayarlar ayrı panelde açılır.',
    'Dar alanlarda başlık üst çubuğa taşınır. Ek listeleri başlıklarına dokunarak açabilirsin.',
  ] },
  { v: '1.0.74', date: '2026-12-19', title: 'Hızlı hesap ve sonuç aktarımı', notes: [
    'Kozmik Ölçek kadranı büyüdü. Birim dönüştürücü son seçimini hatırlar ve yönü tek dokunuşla değiştirir.',
    'Hesap alanlarında Enter ile ilerle. Paylaşım ekranından sonucu yeni bir hızlı nota ekle.',
  ] },
  { v: '1.0.73', date: '2026-12-19', title: 'Not arama ve kayıt kurtarma', notes: [
    'Hızlı notta başlığa dokunarak notlarını ara.',
    'Kayıt hatasında tekrar dene veya verilerini indir. Pano izni yoksa metni elle kopyala.',
  ] },
  { v: '1.0.72', date: '2026-12-19', title: 'Kişisel ana ekran ve hızlı arama', notes: [
    'İlk açılışta doğrudan araçlara ulaş. Yedi pano şablonundan birini seç veya kendi düzenini koru.',
    'Kartı taşımak için hedefi seç. Vazgeç ile düzenlemelerini geri al.',
    'PDF birleştir veya yol masrafı gibi ifadelerle ilgili bölümü bul. Beş yeni kart önizlemesi eklendi.',
  ] },
  { v: '1.0.71', date: '2026-12-19', title: 'Çizim, alışveriş ve dosya araçları', notes: [
    'Hızlı notta çiz, alışverişte miktar ve birim ekle. Sık aldıklarını tek dokunuşla ekleyebilirsin.',
    'Görüntü düzenleyicide EXIF kayıtlarını inceleyip temiz bir kopya indir. JSON biçimlendiricide CSV ile JSON arasında geçiş yap.',
    'Kartlarda ortak simge düzeni, yeni önizlemeler ve işlem adını gösteren arama sonuçları.',
    'Ölçüm bilgisi daha fazla araçta. PDF birleştirme seçimi sekmeler arasında korunur.',
  ] },
  { v: '1.0.70', date: '2026-12-19', title: 'Ses analizörü ve ölçüm bilgisi', notes: [
    'Yeni Ses analizörü: Desibel tahmini, Frekans analizörü, Osiloskop ve Ses spektrumu tek araçta. Tek mikrofon dört görünümü (Seviye, Spektrum, Dalga, Spektrogram) birden besler; görünüm değiştirmek ölçümü kesmez, seviye geçmişi ve spektrogram arkada sürer.',
    'Seviye artık profesyonel ses ölçer gibi: dB(A) ya da dB(Z) ağırlık, Hızlı (125 ms) ya da Yavaş (1 sn) zaman sabiti, Leq, en düşük ve en yüksek değer, son 60 saniyenin grafiği ve 85 dB çizgisi. Üstte her görünümde düzey ile en güçlü frekans ve notası yazar; Dondur hepsini sabitler.',
    'Eski Desibel, Osiloskop ve Spektrum kartları ve bağlantıları yeni aracın ilgili görünümüne açılır; desibel kalibrasyonun korunur.',
    'Her ölçüm aracında standart ölçüm bilgisi: ekranın altındaki satır veri kaynağını, birimi ve belirsizliği gösterir (yeşil nokta: veri geliyor). Dokununca sensör desteği, kalibrasyon durumu, hassasiyet ve son güncelleme zamanı açılır. Cetvel, açıölçer, su terazisi, AR mesafe, pusula, irtifa, hareket takipçisi, ivmeölçer, jiroskop, manyetik alan, ses analizörü, akort, ağ, konum ve kıblede.',
    'Sensör izni verilmediğinde ya da veri gelmediğinde uzun uyarı yazısı yerine bu satır sarıya döner; ayrıntı bir dokunuş uzakta, ekran kaymaz.',
  ] },
  { v: '1.0.69', date: '2026-12-19', title: 'Her kartta “?” ile nasıl kullanılır', notes: [
    'Her kartın sağ alt köşesinde küçük bir “?” var. Dokununca o aracın nasıl kullanıldığı adım adım anlatılır; “Aracı aç” ile doğrudan araca geçersin. Düzenleme modunda “?” gizlenir.',
    'Aracın içindeki ⓘ sayfası da aynı anlatımla başlar; sekmeli araçlarda her sekme ayrı başlık altında anlatılır. Ölçüm yöntemi ve doğruluk gibi teknik bilgiler “Notlar” başlığında kalır.',
    '105 aracın ve oyunun tamamı anlatıldı; bir araç değiştiğinde anlatımı da güncellenecek.',
  ] },
  { v: '1.0.68', date: '2026-12-19', title: 'Çift sarkaç: gerçek kelebek etkisi', notes: [
    'Kelebek etkisi artık gerçekten görülüyor: aynı konumdan, açıları 0–4 milyarda bir radyan farklı beş sarkaç aynı anda başlar ve renkleriyle ayrışır. Sol üstteki grafik aralarındaki farkı logaritmik ölçekte çizer (dümdüz tırmanış = üstel büyüme) ve Lyapunov üssünü (λ) tahmin eder; Ayrışma kutusu farkın 0,5 radyanı geçtiği anı yazar. (Önceki düğme yalnızca sarkacı yeniden başlatıyordu, karşılaştırılacak ikinci bir sarkaç yoktu.)',
    'Yeni ayarlar: yerçekimi (Dünya, Ay, Mars, Jüpiter), kütle oranı, kol oranı, sürtünme; duraklat ve ¼ hız ağır çekim. Enerji kutusu sürtünmesiz sayısal hatayı (%0,0000), sürtünmeyle kaybı gösterir. Tek ekran.',
  ] },
  { v: '1.0.67', date: '2026-12-19', title: 'Jiroskop ve canlı kartlar', notes: [
    'Jiroskop yeniden: uçaklardaki gibi bir yapay ufuk (gökyüzü ve yer, 5°/10° yunuslama merdiveni, yatış skalası, sabit uçak simgesi). Altında yön, yunuslama ve yatış; Sıfırla o anki duruşu düz kabul eder (bir yüzeyin eğimini ölçmek için), Mutlak gerçek açılara döner. Dönüş hızı grafiği ve anlık °/s. Tek ekran.',
    'Jiroskop kartı: aynı yapay ufuk canlı; geniş ve uzun kartta yatış açısı büyük yazılır.',
    'Alışkanlık sayacı kartı iki önizlemeli: bugünün halkası (yapılan / toplam, hepsi bitince yeşil) ve günlerin ısı haritası (küçükte bu hafta, büyükte son 5 hafta; uzun kartta seriler).',
    'Yörünge laboratuvarı kartı: üç eşit kütlenin sekiz şeklindeki ünlü yörüngesi, tema renkleriyle. Yörünge bir kez hesaplanır, sonra yalnızca üç nokta hareket eder; uzun kartta sekiz dik durur.',
  ] },
  { v: '1.0.66', date: '2026-12-19', title: 'Akort, fraktal, baloncuk ve kozmik ölçek', notes: [
    'Fraktal üretici: görüntü parmağını anında izler (sürükle, iki parmakla sıkıştır, tekerlek), sonra önce kaba, ardından tam çözünürlükte yeniden hesaplanır. Sıkıştırma parmakların ortasına doğru; çift dokunma oraya 3× yakınlaşır. Görüntünün üstünde + / − / ↶ geri / ⌂ tamamı düğmeleri; klavyede oklar ve + / −. Yeni konum: Şimşek.',
    'Akort cihazı yeniden: Kromatik, Gitar, Bas, Ukulele, Yaylı (keman, viyola, çello), Bağlama ve Kalimba. Her birinin hazır düzenleri var: gitarda Standart, Drop D, yarım ton pes, DADGAD, Open G; bağlamada Bozuk, Bağlama, Misket, Müstezat, Abdal düzenleri (alt · orta · üst); 17 tuşlu kalimba tahtası tuşlarıyla çizili.',
    'Bir tele ya da kalimba tuşuna dokun: sesini çalar ve yalnızca onu dinler; yine dokununca en yakın teli kendisi seçer. Yatay cent göstergesi, “biraz ger / gevşet” ipucu, A4 için −/+ (dokun: 440 ↔ 432). Hepsi tek ekranda, kaydırma yok.',
    'Baloncuk patlatma: her patlama yedi efektten birini rastgele seçer (kıvılcım, şok halkası, konfeti, sıçrama, yıldız, duman, PAT! yazısı), renkler temadan. Sayaç ve “Yeni tabaka” aynı kartta, kaydırma yok.',
    'Kozmik ölçek: emojiler yerine her nesnenin kendi vektör çizimi (kuarklar, DNA, virüs, karınca, balina, Türkiye, galaksiler, kozmik arka plan…). Nesneler artık birden kaybolmuyor; çemberleriyle birlikte bir noktaya dek küçülüp sönüyor. Ölçek sekmesi tek ekrana sığıyor.',
  ] },
  { v: '1.0.65', date: '2026-12-19', title: 'Daha net kartlar ve hesap makinesi', notes: [
    'Uygulama kartlarında ikonlar yine koyu çerçeve içinde açık renkli; büyük boyutları kaldı.',
    'Analog saat kartında başlık yok, kadran kartı dolduruyor; tarih yılıyla birlikte yazıyor. Namaz vakitleri kartında de başlık yok.',
    'Pusula iğnesi artık mavi ve beyaz: mavi uç kuzeyi gösterir (kartta ve araçta).',
    'Hesap makinesi: geçmiş, başlıklı ayrı bir panelde; yazdığın ifade çerçeveli ekranda, yanıp sönen imleçle. Hangisinin geçmiş, hangisinin şu an yazdığın olduğu karışmıyor.',
    'Kıble yönü tek ekrana sığıyor, kaydırma yok. Kâbe’ye uzaklık derecenin altında; yön tutunca kadranın tepesinde Kâbe çizimi beliriyor.',
  ] },
  { v: '1.0.64', date: '2026-12-19', title: 'Teknik hesaplar ve yakıt', notes: [
    'Yeni araç, Teknik hesaplar (Hesap). Elektrik: dört değerden (gerilim, akım, direnç, güç) ikisini yaz, ötekiler hesaplansın; kablo kesiti (gerilim düşümüne ve taşıyabileceği akıma göre, bakır ya da alüminyum, tek ya da üç faz); bir cihazın aylık elektrik maliyeti.',
    'Ölçek: çizimden gerçeğe, gerçekten çizime, iki uzunluktan ölçeği bul, bir yapıyı A4–A0 kâğıda sığdıran standart ölçek.',
    'Ağırlık: lama, kare, yuvarlak, altıgen, boru, kutu profil, köşebent, sac; 16 malzeme; IPE, HEA ve UPN çelik profiller. Metre ağırlığı, kesit alanı, toplam kg.',
    'Ticari hesaplayıcıya Yakıt sekmesi: yolculuğun yakıt ya da şarj masrafı (kişi başı, gidiş-dönüş) ve depodan depoya ortalama tüketim.',
  ] },
  { v: '1.0.63', date: '2026-12-19', title: 'PDF merkezi', notes: [
    'Yeni araç, PDF merkezi (Üretkenlik). Tara: belgenin fotoğrafını çek; köşelerini kendisi bulur (büyüteçle elle de ayarlanır), perspektifi düzeltir, gölgeyi silip kâğıdı beyazlatır (Belge, Renkli, Gri, S/B). Sayfaları PDF ya da JPEG olarak kaydet.',
    'Görselden: fotoğrafları sırala, A4 ya da görsel boyutunda, kenarlı ya da kenarsız tek PDF yap.',
    'Birleştir: birden çok PDF’i istediğin sırayla tek dosya yap. Sayfalar: sayfa ayıkla (seçtiğin sırayla), sil, döndür ya da her sayfayı ayrı PDF yap (ZIP).',
    'Hepsi telefonda olur, dosyalar hiçbir yere gönderilmez. PDF okuma ve yazma Toolest’in kendi kodu; şifreli PDF’ler açılmaz.',
  ] },
  { v: '1.0.62', date: '2026-12-19', title: 'Yeni kart tasarımı', notes: [
    'Canlı yüzü olmayan kartlar artık birer uygulama karosu: üstte büyük, ışıklı simge; altta kalın isim ve aracın ne yaptığını söyleyen kısa bir satır.',
    'Canlı kartların başlığında aracın simgesi renkli küçük bir karoda, adının yanında durur.',
    'Her aracın kısa bir açıklaması var (ör. Metronom: Ritim tut, tempoyu ayarla).',
    'Köşedeki oynat ve artı düğmeleri biraz küçüldü; uzun isimler artık sığıyor.',
  ] },
  { v: '1.0.61', date: '2026-12-19', title: 'Uygulama açıklaması', notes: [
    'Uygulama yüklenirken görünen açıklama güncel kataloğu söyler: 95 araç ve 8 oyun.',
  ] },
  { v: '1.0.60', date: '2026-12-19', title: 'Kartlarda tek düzen', notes: [
    'Her kartta isim aynı yerde ve aynı boyutta durur. Sığmayan isim küçülmez, ikinci satıra geçer.',
    'Bir kartta tek simge var: canlı yüzü olmayan kartta çerçeveli simge, canlı kartta ise verinin kendisi. Başlıktaki ikinci küçük simge ve kategori yazısı kalktı.',
    'Görselli kartlarda (saat, pusula, oyunlar) isim diğer kartlarla aynı hizaya geldi.',
    'Düzenleme modunda isim silme düğmesinin yanında tek satırda kalır, kartın içeriği kaymaz.',
  ] },
  { v: '1.0.59', date: '2026-12-18', title: 'Klavye ve kullanım düzeltmeleri', notes: [
    'Klavye açıldığında yazdığın satır artık görünür kalır: başlık üst çubuğa geçer, alt düğmeler klavyenin üstüne binmez, sayfa alanı görünür yere kaydırır. Bu, alan içeren bütün araçlarda geçerli.',
    'Basit grafik çizici tek ekrana sığar; yazarken grafik de görünür. Enter bir sonraki formül satırına geçer.',
    'Manyetik alan ölçümünde taşan değerler kısaltıldı; konum paylaşımındaki biçim seçenekleri karta sığar.',
    'CSV görüntüleyici ve hash aracında tarayıcının ham dosya kutusu yerine düğme var; küçük dokunma alanları (sayfa noktaları, konum düğmesi, işlem silme) büyütüldü.',
  ] },
  { v: '1.0.58', date: '2026-12-18', title: 'Elle çevrilen karar çarkı', notes: [
    'Karar çarkı artık elle de çevrilir: çarkı tutup sürükle, savurup bırak; bırakma hızınla döner, sürtünmeyle yavaşlar.',
    'Yavaşlayan çark her çivide biraz hız kaybeder, gücü yetmezse çividen geri seker. Dönen çarkı tutarak durdurabilirsin.',
    'Elle atışın sonucu tamamen fiziğe bağlı; en az bir tur dönmeyen hafif itişler sayılmaz. Dokunup çevirmek eskisi gibi çalışır.',
  ] },
  { v: '1.0.57', date: '2026-12-18', title: 'Birleşen araçlar: 5. bölüm', notes: [
    'Astronomi takvimi: meteor yağmurlarının tepe geceleri, yeni ay ve dolunaylar (Süper Ay ve Mini Ay işaretli), ekinoks ve gündönümleri tek takvimde. Ay’ın az aydınlık olduğu meteor geceleri vurgulanır; Meteorlar ve Bu gece sekmeleri de burada.',
    'Gökyüzü atlası: canlı yıldız haritası, takımyıldızlar, gezegen görünürlüğü, koordinatlar, zaman makinesi ve Samanyolu tek araçta, konum bir kez seçilir.',
    'Güneş sistemi merkezi: atlas, boyut karşılaştırması, bilgi kartları ve yerçekimi karşılaştırması bir arada.',
    'Yörünge laboratuvarı: üç cisim deneyleri, serbest yerçekimi, yörünge ve kaçış hızı aynı yerde.',
    'Araç sayısı 115’ten 103’e indi. Eski bağlantılar ve kartlar yeni aracın ilgili sekmesini açar.',
  ] },
  { v: '1.0.56', date: '2026-12-18', title: 'Birleşen araçlar: 4. bölüm', notes: [
    'Konum merkezi: anlık konum, koordinat biçimleri, paylaşım (QR ve bağlantı) ve rastgele koordinat bir arada.',
    'Hareket takipçisi: GPS hızölçer ve rota mesafesi birleşti. Anlık, ortalama ve en yüksek hız, süre, mesafe, toplam tırmanış ve rota tek kayıtta; GPX olarak indirilebilir.',
    'Ağ merkezi: bağlantı türü, gecikme, dalgalanma, kayıp ve indirme hızı aynı ekranda. “Gecikmeyi izle” bağlantının kararlılığını saniye saniye gösterir.',
    'Güneş merkezi: doğuş-batış, güneşin şu anki konumu, gün uzunluğu, alacakaranlık ve gölge. Konum ve tarih bir kez seçilir, bütün sekmelerde geçerli.',
    'Ay merkezi: evre, aydınlanma, doğuş-batış, ay takvimi, dolunay tarihleri ve yeni Hicri takvim (bugünün Hicri tarihi, tarih dönüştürme, yaklaşan kandil ve bayramlar).',
    'Yeni simgeler: Hareket takipçisi, Ağ merkezi, Güneş merkezi, Ay merkezi.',
  ] },
  { v: '1.0.55', date: '2026-12-18', title: 'Birleşen araçlar: 3. bölüm', notes: [
    'Karar ve kura merkezi: çark, kura, takım ve rastgele sıra aynı listeyi kullanır. Listeyi bir kez yaz, dört sekmede de hazır.',
    'Renk stüdyosu: seçici, dönüştürücü, palet, kontrast, gradyan ve rastgele renk tek araçta; seçtiğin renk her sekmede ortak. Ana ekran kartı stüdyonun rengini gösterir, düğmesi yeni renk çeker.',
    'Görüntü düzenleyici: boyut, biçim (JPEG, WebP, PNG) ve kalite tek seferde; sonuç boyutu anında görünür. En-boy oranı hesaplayıcı yanında bir sekme.',
    'Kamera yardımcısı: büyüteç ve ayna birleşti. Arka ya da ön kamera, yakınlaştırma, dondurma, arka kamerada fener, ön kamerada halka ışık.',
  ] },
  { v: '1.0.54', date: '2026-12-18', title: 'Birleşen araçlar: 2. bölüm, Zikirmatik', notes: [
    'Yeni: Zikirmatik. Her zikrin kendi hedefi ve sayısı var; tesbih görünümü her sayışta bir boncuk döner. Hedefe ulaşınca sıradaki zikre geçebilir (tesbihat). Bugün ve toplam sayılar tutulur, ana ekran kartından de sayılır.',
    'Sayaç: tık sayacı ve sonsuz sayaç birleşti. Artırma, azaltma, adım (×1 … ×1 milyon), hedef, otomatik sayma ve büyük sayıyı yazıyla gösterme.',
    'Kod dönüştürücü: Unicode, ASCII, ikilik, onaltılık, Mors (sesli çalma) ve Base64 iki yönlü; sayı tabanı ayrı sekmede.',
    'Metin düzenleyici: büyük-küçük harf, tekrar temizleme ve satır sıralama gibi işlemler zincir olarak sırayla uygulanır.',
    'Metin analizörü: kelime, karakter, cümle, paragraf, bayt, SMS parçası, okuma ve konuşma süresi, sık kelimeler tek ekranda.',
  ] },
  { v: '1.0.53', date: '2026-12-18', title: 'Birleşen araçlar: 1. bölüm', notes: [
    'Rastgele seçici: zar, yazı tura ve rastgele sayı tek araçta, animasyonlarıyla ayrı sekmelerde.',
    'Aydınlatma: el feneri, ekran ışığı (beyaz ya da renkli) ve gözlem için kırmızı ekran bir arada.',
    'Kozmik ölçek: evren ölçeği, uzay mesafeleri, ışık yılı dönüştürücü ve ışık seyahat süresi bir arada.',
    'QR merkezi: okut, üret ve geçmiş. Wi-Fi ağı, kişi kartı ve konum için hazır formlar; okutulan Wi-Fi şifresi tek dokunuşla kopyalanır, kişi kartı rehbere eklenir.',
    'Ekran test merkezi: renk ve ton, piksel ve dokunmatik testleri; istersen hepsi sırayla.',
    'Rastgele veri: parola ve isim üretici bir arada.',
    'Taş-kâğıt-makas ve Baloncuk patlatma artık Oyun kategorisinde.',
    'Eski araçlarda kaydettiğin her şey yerinde; ana ekrandaki kartları yeni araca dönüştü.',
  ] },
  { v: '1.0.52', date: '2026-12-18', title: 'Yeni liste ile karar çarkı, Astronomi kategorisi', notes: [
    'Karar çarkının renkleri daha tok ve canlı.',
    'Seçenekler ayrı bir listede: “Liste” düğmesine bir dokunuşla açılıyor. Her seçenek bir satır, yerinde düzenleniyor; alttaki boş satıra yazıp Enter’a basınca yeni dilim çarka ekleniyor.',
    'Liste açıkken çark üst kısımda küçülerek görünür kalıyor; dilimlerin eklendiğini görüyorsun.',
    'Liste ana ekrandan kalktığı için çark çok daha büyük.',
    'Gökyüzü ve Gezegenler kategorileri Astronomi adıyla birleşti; 24 araç tek yerde.',
  ] },
  { v: '1.0.51', date: '2026-12-18', title: 'Efekt sesleri biraz daha kısık', notes: [
    'Dokunma, sayfa, açma-kapama, başarı ve oyun efektleri yarıya daha indi: artık ilk hallerinin dörtte biri.',
    'Metronom, ton üreteci, alarm ve bipler aynı seviyede.',
  ] },
  { v: '1.0.50', date: '2026-12-18', title: 'Efekt sesleri yarıya indi', notes: [
    'Dokunma, sayfa çevirme, açma-kapama, başarı ve oyun efektleri %50 daha kısık.',
    'Metronom, ton üreteci, alarm ve zamanlayıcı bipleri gibi işe yarayan sesler aynı seviyede kaldı.',
  ] },
  { v: '1.0.49', date: '2026-12-18', title: 'Kartlar artık birbirine çarpmıyor', notes: [
    'Ana ekrandaki kartlar hiçbir animasyonda kendi yerinin dışına taşmıyor; aralarındaki boşluk her an aynı kalıyor.',
    'Telefonu sallayınca, başlığa dokununca ve sayfa değiştirince kartlar artık zıplayıp büyümüyor; yerlerinde hafifçe içe doğru nefes alıyorlar.',
    'Açılışta ve yeni kart eklenince kartlar yukarıdan düşmüyor, kendi yerlerinde beliriyor.',
    'Yarıda kalan bir hareket olursa kart bir saniye içinde kendiliğinden yerine dönüyor.',
    'Yalnızca basılı tutup sürüklediğiniz kart diğerlerinin üstüne çıkabiliyor.',
  ] },
  { v: '1.0.48', date: '2026-12-18', title: 'Büyük cetvel, yeni karar çarkı', notes: [
    'Cetvel artık kartın tamamını kaplıyor: solda santimetre, sağda inç (1/16). Tam ekran düğmesiyle bütün ekranı kaplar ve ekranın boyunu da gösterir.',
    'Cetvel cihazını tanımaya çalışır: iPhone ve iPad ekran boyutundan, Android telefon model adından. Tanınan model ve ekran bilgileri Ayar sekmesinde.',
    'Ayar sekmesi: sık kullanılan iPhone, iPad, Samsung, Google, Xiaomi ve OnePlus modelleri listeden seçilebilir; PPI ya da ekran boyu (inç) elle de girilebilir.',
    'Banka kartıyla ayar artık cetvelin üzerinde yapılıyor: kartı 0 çizgisine daya, çizgiyi kartın ucuna sürükle.',
    'Karar çarkı yenilendi: temaya uyan düz tasarım, üstte ibre, ortada Çevir düğmesi; kazanan dilim öne çıkar.',
    'Seçenekler artık etiket olarak eklenip siliniyor; karıştırma ve kazananı bir sonraki turda çıkarma seçeneği var.',
  ] },
  { v: '1.0.47', date: '2026-12-18', title: 'Eşini Bul ve Kat Kat temada', notes: [
    'Eşini Bul: kartların arkası ve yüzü artık temanın renklerinden; mor kartlar gitti, kartlar ana ekrandaki kartıyla aynı.',
    'Kat Kat: boyalı gökyüzü kalktı, oyun alanı temanın kendi zemini. Bulutlar, yıldızlar, zemin ve yazılar tema renklerinden.',
    'Paylaşılan oyun resminin arkası da temanın zemin rengi.',
  ] },
  { v: '1.0.46', date: '2026-12-18', title: 'QR stüdyosu', notes: [
    'QR üretici sekmelere ayrıldı: İçerik, Hazır, Desen, Renk ve Logo. Önizleme üstte, her değişiklikte anında güncellenir.',
    'Desen: kare, yumuşak, nokta, akışkan, elmas ve çizgi modüller; köşe çerçevesi ve köşe merkezi için kare, yumuşak, yuvarlak ve yaprak; kenar boşluğu ayarı.',
    'Renk: düz, geçişli ya da dairesel renk, ayrı köşe rengi, zemin rengi ve şeffaf zemin. Okunmayabilecek renklerde uyarı çıkar.',
    'Logo: ortaya kısa bir metin, emoji ya da cihazdan bir resim; hata düzeltme kendiliğinden H olur. Sekiz hazır stil ve hızlı şablonlar (Wi-Fi, telefon, e-posta, SMS, konum).',
    'PNG, SVG ve paylaşım aynı resmi verir; hepsi cihazda üretilir.',
  ] },
  { v: '1.0.45', date: '2026-12-18', title: 'Işık Topu raketi', notes: [
    'Işık Topu\'nda raket topu tutmuyordu: top rakete değince ses çıkıyor ama sekmeden içinden geçip düşüyordu. Artık raketten sekiyor; vurduğun yere göre açıyla geri dönüyor.',
  ] },
  { v: '1.0.44', date: '2026-12-18', title: 'Uyumlu oyun kartları', notes: [
    'Oyun kartlarının kendi renkli arka planı kalktı: altı oyun da diğer kartlarla aynı kart renginin üstünde oynuyor, adları da diğer kartlar gibi yazılıyor.',
    'Işık Topu\'nun tuğlaları ve Eşini Bul\'un kartları artık kartın adının altında başlıyor; Eşini Bul kartları tema renginden.',
    'Oyun alanlarının arka planı da araç sayfalarıyla aynı tema tonunda (oyunun kendi rengi karışmıyor).',
  ] },
  { v: '1.0.43', date: '2026-12-18', title: 'Obsidyen biraz koyulaştı', notes: [
    'Obsidyen arka planı 5 puan koyulaştı: ilk halinden 10 değil 5 puan açık.',
  ] },
  { v: '1.0.42', date: '2026-12-18', title: 'Düz ana ekran', notes: [
    'Ana ekranda 3B kalmadı: sayfalar artık yana kayarak geçiyor, kartlar basınca ve sürüklenince eğilmiyor, yalnızca hafifçe küçülüyor. iPhone\'da kartların arkasında kalan kaymış kopyalar ve bozulan aralıklar bundan kaynaklanıyordu.',
  ] },
  { v: '1.0.41', date: '2026-12-18', title: 'Daha açık Obsidyen', notes: [
    'Obsidyen temanın arka planı %10 açıldı (parlaklık +10): ana ekran, araçlar ve oyun alanları bu tondan renk alır.',
  ] },
  { v: '1.0.40', date: '2026-12-18', title: 'Eşit kart aralıkları', notes: [
    'Paralaks kaldırıldı. Telefonda ilk dokunuşla hareket sensörü açılınca kartların gölgeleri eğime göre kayıyor, bazı aralıkları doldurup bazılarını açık bırakıyordu; artık hiçbir şey eğimle oynamaz.',
    'Gölge kartın hemen altında, her kartta aynı ve kısa: yan aralıklara taşmaz, satır ve sütun aralıkları eşit görünür.',
    'Ayarlar’daki Paralaks seçeneği kaldırıldı.',
  ] },
  { v: '1.0.39', date: '2026-12-18', title: 'Düz kartlar', notes: [
    'Kartlar artık kenarsız, düz karolar: alttaki taban ve yüzün etrafındaki çizgi kaldırıldı; derinliği yalnızca yumuşak bir gölge verir.',
    'Kartlar yerinden kaymıyor: telefonu eğince ya da imleci gezdirince yalnızca gölgeler hafifçe kayar, kartlar arası boşluk hep eşit kalır. Dokununca kart hafifçe küçülüp eğilir.',
    'Kitaplık karoları ve Ayarlar’daki kart önizlemesi de aynı düz görünümde.',
  ] },
  { v: '1.0.38', date: '2026-12-18', title: 'Pusula ibresi', notes: [
    'Pusula ibresinin zaman zaman çift görünmesi düzeltildi. İki sensör kaynağı aynı anda farklı değer verince ibre iki yön arasında gidip geliyordu; artık ilk okunan kaynak kullanılır.',
    'Tek seferlik uç okumalar (bir anda 90°’den büyük sıçrama) tekrarlanmadıkça yok sayılır; iPhone’un kalibrasyon öncesi verdiği geçersiz okumalar atlanır.',
    'İbre her ekran karesinde bir kez ve yumuşak çizilir. Pusula, ana ekran kartı ve Kıble aynı yöntemi kullanır.',
  ] },
  { v: '1.0.37', date: '2026-12-18', title: 'Temaya uyan oyunlar', notes: [
    'Oyunların arka planı artık seçili temanın renginden geliyor: Obsidyen’de koyu, Minimal’de açık, Saha’da zeytin yeşili. Her oyun kendi rengini hafif bir ton olarak korur.',
    'Ateşböceği’nin gece göğü ve tepeleri, Kat Kat’ın yükseldikçe değişen gökyüzü de temanın renklerinden türetiliyor.',
    'Açık temada ızgara çizgileri, yazılar, top ve raket koyulaşıyor; ana ekrandaki oyun kartlarının önizlemeleri de temaya uyuyor.',
    'Oyun açıkken tema değişirse oyun alanı hemen yeniden çiziliyor.',
  ] },
  { v: '1.0.36', date: '2026-12-18', title: 'Birleşen araçlar, ince kartlar', notes: [
    'Cihaz merkezi: Batarya durumu, Cihaz bilgileri, Depolama bilgileri ve Cihaz durumu tek araçta toplandı. Batarya, Donanım, Depolama, Bellek ve Performans sekmeleri var; ana ekran kartında hangi bilgilerin görüneceğini kartlara dokunarak seçersin (en fazla 3).',
    'İrtifa ve basınç: Rakımölçer ile Basınç-yükseklik birleşti. GPS ile ölçülen rakım ve basınçtan hesaplanan tahmini rakım ayrı sekmelerde, açıkça ayrı gösterilir.',
    'Gürültü üreteci: beyaz, pembe, kahverengi, mavi ve mor gürültü tek araçta.',
    'Hesap makinesi: Standart ve Bilimsel arasında geçiş yapılabilir; işlem geçmişi ikisinde ortak.',
    'Ticari hesaplayıcı: Yüzde, İndirim ve KDV tek araçta; Değişim ve Kâr sekmeleri eklendi. Aramada “kdv”, “indirim”, “kâr” yazınca doğrudan ilgili sekme açılır.',
    'Eğimölçer, Su terazisine katıldı: açı, % eğim ve mm/m zaten oradaydı.',
    'Eski araçların kartları, son kullanılanları ve bağlantıları yeni araca taşındı; hesap geçmişi ve KDV oranı korunur.',
    'Kartların derinliği kaldırıldı, kenarları inceldi. Araç açılış ve kapanışı artık sade bir solma ve küçülme.',
    'Metronom: dokunarak tempo ölçme düzeldi. 30 BPM’e kadar (iki dokunuş arası 2 sn) ölçer; birbirine yakın son 3–5 dokunuşun ortalamasını alır.',
    'Cetvel: ekranın piksel yoğunluğunu cihaz türüne göre tahmin eder (yaklaşık ±%8); kart ile kalibre edersen kesin olur, tahmine dönmek de mümkün.',
  ] },
  { v: '1.0.35', date: '2026-12-18', title: 'Oyun ve zamanlayıcı düzeltmeleri', notes: [
    'Bütün oyunların duraklatma ekranında artık Ana menü düğmesi var.',
    'Yılancık meyveye yaklaşınca ağzını açıyor, yerken kapatıyor.',
    'Blok Yağmuru: aşağı tuşu basılı tutuldukça blok yavaş yavaş hızlanarak iner.',
    'Ana ekranda kartı olmayan bir zamanlayıcı (kronometre, geri sayım, odak, kum saati, çoklu zamanlayıcı) aracı kapatınca duraklar. Süresi korunur, arka planda alarm çalmaz.',
  ] },
  { v: '1.0.34', date: '2026-12-18', title: 'Yeni görünüm', notes: [
    'Tema altyapısı baştan yazıldı. Üç tema var: Minimal (açık), Obsidyen (koyu) ve Saha (zeytin yeşili). Temalar yalnızca renkleri değiştirir; yerleşim, şekiller ve gölgeler hepsinde aynıdır.',
    'Her kartın sol üstünde artık aracın simgesi ve adı var. Kartlar, düğmeler, kartlar ve giriş kutuları yumuşak kabartmalı yeni malzemeyle çiziliyor.',
    'Oyun kartları kendi içinde küçük bir pencere yerine kartın tamamını dolduruyor.',
    'Hızlı not tek ekrana sığıyor: notlar arasında ‹ › ile geçilir, uzun notta yazı küçülerek kutuya sığar.',
    'Geri sayımdaki hazır süreler yana kaymak yerine iki satıra diziliyor.',
    'Ayarlar › Görünüm’de temalar küçük önizlemeleriyle seçilir. Eski renk ve stil ayarları kendiliğinden yeni temalardan birine geçer.',
  ] },
  { v: '1.0.33', date: '2026-12-18', title: 'Üç oyun daha', notes: [
    'Işık Topu: raketi sürükle, topu düşürme, cam karoların hepsini kır. Bazı karolar iki vuruşta kırılır. Düşen kapsüller raketi genişletir, topu üçe böler, yavaşlatır ya da can verir. Bölümler gittikçe zorlaşır.',
    'Kat Kat: tek dokunuşla kayan katı kulenin üstüne bırak. Taşan kısım kesilip düşer. Tam isabet katı korur, üst üste üç tam isabet katı büyütür. Kule yükseldikçe gökyüzü gündüzden geceye döner.',
    'Eşini Bul: kartları ikişer çevir, Toolest simgelerinin eşlerini bul. Üç boyut var. Ne kadar az hamle, o kadar çok yıldız; her boyutun rekoru ayrı tutulur.',
    'Üç oyunun da ana ekranda kendi kendine oynayan canlı kartı var.',
  ] },
  { v: '1.0.32', date: '2026-12-18', title: 'İki tuşlu Yılancık', notes: [
    'Yılancık artık iki tuşla oynanıyor: yılan kendi soluna ya da sağına döner. Alanın sol ya da sağ yarısına dokunmak da olur; klavyede ← →.',
    'Blok Yağmuru: Bırak tuşunda parça ışınlanmıyor, hızla ama görünerek iniyor. Parçalar satırdan satıra atlamadan, akıcı kayarak düşüyor.',
  ] },
  { v: '1.0.31', date: '2026-12-18', title: 'Daha sessiz dokunuşlar', notes: [
    'Dokunma, sayfa çevirme, kart bırakma ve araç açılıp kapanma sesleri yaklaşık yarı yarıya kısıldı. Uyarı, başarı, hata ve alarm sesleri aynı seviyede.',
  ] },
  { v: '1.0.30', date: '2026-12-18', title: 'Üç oyun', notes: [
    'Yeni kategori: Oyun. Toolest’in kendi tasarladığı üç oyun; reklam yok, internet gerekmez, rekorların cihazında kalır.',
    'Blok Yağmuru: düşen blokları yerleştir, dolan satırı sil. Sıradaki üç parça, bir parçayı saklama, iniş yeri göstergesi, zincir ve art arda bonusları; seviye arttıkça yağmur hızlanır. Dokun: döndür, sürükle: kaydır, aşağı fırlat: bırak, yukarı fırlat: sakla. Rahat, orta ya da hızlı başlanır.',
    'Yılancık: meyveleri topla, uzadıkça hızlan; duvara da kendi kuyruğuna da çarpma. Duvarlı ya da geçişli alan, üç hız, birkaç saniyeliğine çıkan 5 puanlık altın meyve.',
    'Ateşböceği: dokundukça kanat çırpan ateşböceğini sazlarla sarmaşıkların arasından geçir, parıltıları topla. Puan arttıkça aralıklar daralır, yol hızlanır.',
    'Oyun kartları ana ekranda kendi kendine oynar ve rekorunu gösterir; tek, yatay ya da dikey olabilir. Uygulamadan çıkınca oyun kendiliğinden duraklar. Telefon yan çevrilince tuşlar başparmakların altına geçer; klavyeyle de oynanır.',
    'Yeni kurulumda düzen yine üç sayfa: oyunlar ikinci ve üçüncü sayfada; QR okuyucu ve birim dönüştürücü de varsayılan kartlara katıldı.',
    'Sürüm notlarından kurum ve marka adları çıkarıldı.',
  ] },
  { v: '1.0.29', date: '2026-12-18', title: 'Profesyonel su terazisi, akışkan kum saati', notes: [
    'Su terazisi baştan yazıldı: telefon yatayken yüzey (iki eksen, boğa gözü), kenarı üstündeyken kenar terazisi; uzun ya da kısa kenar, sağ/sol uç yüksekliği ve öne/arkaya yatıklık ayrı ayrı gösterilir. Birim: derece, % eğim ya da mm/m.',
    'Su terazisinde Tut (değeri dondur), Referans al (bu açıyı sıfır say) ve iki adımlı Kalibre et: telefonu çevirerek iki ölçüm alır, telefonun kendi hatasını yüzeyin eğiminden ayırır. Terazi sayılma payı ayarlanır, terazideyken titreşim isteğe bağlı.',
    'Kum saati daha akışkan: daha ince ve çok kum, daha az sürtünme, boğazdan kesintisiz akan ince bir ip, düşen tanelerde hareket izi.',
    'Daha çok kart yatay ve dikey olabiliyor: kronometre (turlar), geri sayım, odak zamanlayıcı, paletli saat, zaman damgası, çoklu zamanlayıcı, zar (iki zar), batarya, cihaz bilgileri, bağlantı, gün ışığı, tık sayacı, ay evreleri, güneş, Game of Life, pusula, rastgele renk.',
    'Yeni kurulumda ilk sayfada bir yatay ve bir dikey kart var; ipucu da kartların büyüyebildiğini söylüyor.',
    'Daha hızlı açılış ve daha az pil: araçlar ilk kullanımda yüklenir, ana ekranda yalnız görünen sayfanın kartları güncellenir, canlı kartlar ve araçlar boştayken çizim yapmaz, yüksek yenilemeli ekranlarda 60 kareyle sınırlıdır.',
    'Düzeltmeler: meteor yağmuru takviminde kalan gün bir fazla çıkıyordu; Ay’da ağırlık (1,62 m/s²); veri yokken eğimölçer ve akort ibresi sıfırda durur; GPS ekranında saat taşmıyor; gökyüzü zaman makinesi küçük alanda hata vermiyor.',
  ] },
  { v: '1.0.28', date: '2026-12-18', title: 'Büyük kartlar', notes: [
    'Ana ekranda yatay (2×1) ve dikey (1×2) kartlar: düzenle modunda karta dokun › Kart boyutu. Canlı kartlı araçlarda araç içinden de seçilir (üstteki “Kartlarda” düğmesi).',
    'Büyük kart daha çok gösterir: analog saatte dijital saat ve tarih, dünya saatinde altı şehir, namaz vakitlerinde günün bütün vakitleri, takvimde ayın tamamı, cihaz durumunda altı ölçüm, kontrol listesinde maddeler.',
    'Sayfada yer kalmazsa son kart ilk boş yeri olan sayfaya geçer, nereye gittiği söylenir. Yatay ekranda dikey kart sığmazsa yan yatar.',
    'Büyük kartlar sürüklenir, sayfalar arasında taşınır; kaldırınca “Geri al” onu aynı boyutta geri getirir. Yedekler kart boyutunu da saklar.',
    'Kronometre dururken ve analog saat “Tık tık” kipinde boşuna çizim yapmaz: pil dostu.',
  ] },
  { v: '1.0.27', date: '2026-12-18', title: 'Uzun ekranlar, pusula, sensörler', notes: [
    'Ana ekrana eklenen uygulamada altta kalan boş bant kapatıldı: uygulama artık ekranın en altına kadar uzanır.',
    'Uzun ekranlı telefonlarda araçların altında boşluk kalmaz: ana kart ekranı doldurur, içeriği ortalanır. Notlar ve kelime sayacında yazı alanı ekran boyunca uzar.',
    'Pusula: tek ibre. Kuzeyden geçerken kadranın bir tur dönüp çift ibre gibi görünmesi düzeltildi; üstteki yön işareti ince bir çizgi oldu.',
    'Sensörler araca girince kendiliğinden başlar, “Sensörleri etkinleştir” düğmesi yok. İzin isteyen telefonlarda izin, aracı açan dokunuşta istenir. GPS araçları da açılınca konum aramaya başlar.',
    'Renkli kart stilinde mavi kartlar beyaz yazının okunacağı kadar koyulaştı; pil yüzdesi ve boş not yazısı da okunur.',
  ] },
  { v: '1.0.26', date: '2026-12-18', title: 'Küçük düzeltmeler', notes: [
    'Renkli ve Porselen kart stillerinde kartların ikincil yazıları (kategori, alt satır, şehir) daha okunur.',
    'Ekrana henüz dokunulmamışken titreşim denenmez (tarayıcı bunu reddedip hata yazıyordu).',
  ] },
  { v: '1.0.25', date: '2026-12-18', title: 'Küçük ekranlar', notes: [
    'Dar telefonlarda (320–380 px) seçenek düğmeleri artık ekranın dışına taşmaz: yazı küçülür, uzun etiket iki satıra geçer, her düğme en uzun kelimesi kadar yer alır.',
    'Aracın altındaki büyük düğmeler dar ekranda üç ve daha fazlaysa iki satıra dizilir (Mors, metin araçları, çift sarkaç…).',
    'Renk paleti üreticisinde beş renk kutusu dar ekrana sığar.',
  ] },
  { v: '1.0.24', date: '2026-12-18', title: 'Okunur renkler', notes: [
    'Açık tema: kadranlardaki süre yazısı (geri sayım, odak, ton üreteci…) koyu kadranın üstünde görünmüyordu, düzeltildi.',
    'Açık tema: araç renkleri yazı olarak kullanıldığında (kategori adı, hazır süreler, bağlantılar) koyulaştırılır; açık mavi ve açık yeşil yazılar artık okunur.',
    'Geçer/kalır, en hızlı/en yavaş tur, görünür/görünmez gibi durum yazıları her iki temada da okunur renkte.',
    'Vurgu rengindeki düğmelerde beyaz yazı için zemin bir tık koyulaştı (okunurluk 4,5:1).',
    'Hesap makinesi: ÷ ya da × ile başlamak artık hata vermez (0 ÷ …), art arda iki işlem tuşu öncekinin yerini alır, bir sayıda tek virgül olur.',
    'Grafik açıklamalarında renk yalnızca noktada, yazı okunur renkte.',
    'Yüzde: ek sayının okunuşuna göre ("%42\'si", "%40\'ı", "%100\'ü"); önceden hep "\'i" yazıyordu.',
    'Işık yılı dönüştürücü: çok büyük ve çok küçük sayılarda ondalık ayırıcı virgül (3,97 × 10^14).',
    'URL çözümleyici: boşluklu bir metni artık alan adı saymaz.',
  ] },
  { v: '1.0.23', date: '2026-12-18', title: 'Yükle, paylaş, bildir', notes: [
    'Ayarlar › Uygulama: ana ekrana yükleme (adım adım), çevrimdışı kullanımın durumu ve sorun bildirme.',
    'Sorun bildir: gönderilecek metnin tamamı önce gösterilir (sürüm, tarayıcı, ekran, son hatalar). Notların, yerlerin, kartların ve araç verilerin asla eklenmez; e-postayla gönderir ya da kopyalarsın.',
    'Sonucu olmayan bir araçta paylaş düğmesi aracın bağlantısını verir: kopyala ya da paylaş.',
    'İnternet gidince ve gelince kısa bir bildirim çıkar.',
    'Ekranın üstünde ve altında kalan şeritler artık ana ekranın ve aracın rengini taşır, düz siyah bant görünmez.',
    'Analog saatin kadranında eski ad yazıyordu, düzeltildi.',
  ] },
  { v: '1.0.22', date: '2026-12-17', title: 'Saniyenin içi', notes: [
    'Geri sayım: kadranın çevresinde kalan süre azalan bir halka olarak görünür, içeride parlak bir nokta saniyede bir tur atar; ortada salise de yazar. Son 10 saniyede turuncuya döner, duraklatınca yanıp söner.',
    'Kronometre: 60 saniyelik kadran. Turuncu ibre dakikada, parlak nokta saniyede bir tur atar; içteki yay bu turun süresi, üstündeki yeşil çizgi en hızlı tur. Kenardaki noktalar turların bittiği yer.',
    'Kronometre turları: önceki tura göre fark (yeşil daha hızlı, kırmızı daha yavaş), en hızlı / en yavaş / ortalama özeti; paylaşınca turlar da gelir. Klavyede Boşluk başlat/durdur, L tur, R sıfırla.',
    'Kum saati yeniden çizildi: yuvarlak, gölgeli kum taneleri, kalınlığı ve yansımaları olan cam, tornalanmış ceviz çerçeve.',
  ] },
  { v: '1.0.21', date: '2026-12-17', title: 'Ortak konum, izinler, paylaşım', notes: [
    'Tek konum: namaz vakitleri, güneş, ay, Kıble ve gökyüzü araçları ile kartları aynı yeri kullanır; birinde değiştirince hepsi izler. Ayarlar › Konum ile değiştir ya da sil.',
    'Namaz, güneş ve gün uzunluğu kartlarının altında hangi şehre göre hesaplandığı yazar (seçmediysen “İstanbul · varsayılan”). Konum değişince kart hemen güncellenir.',
    'Kitaplıkta kamera, mikrofon, konum ya da hareket sensörü isteyen araçların kartında küçük bir işaret var; cihazın desteklemiyorsa söyler.',
    'Ayarlar › İzinler ve cihaz desteği: her iznin durumu ve onu kullanan araçlar, tek ekranda.',
    'Paylaş artık önce önizleme gösterir: görsel kart, metni kopyala, metin (.txt) ya da tablo (.csv). Paylaştığın çıktıların metni bu cihazda saklanır.',
    'Düzen yedeği: içe aktarırken “Yedekle değiştir” ya da “Birleştir” seçilir, neyin değişeceği önceden yazar; içe aktarma geri alınabilir (uygulamayı kapatıp açsan da).',
  ] },
  { v: '1.0.20', date: '2026-12-16', title: 'Kısa rehber', notes: [
    'Rehber üç adım: Toolest nedir, en çok neye lazım (Günlük, Teknik, Yaratıcı ya da Sade; ilk kart sayfan buna göre dolar), sonra gerçek ekranda dokunacağın kart parlar.',
    'Öteki hareketler (sayfa değiştirme, arama, düzenleme, geri) ilk gerektiğinde tek satırla, bir kez gösterilir; zaten kullandıysan hiç gösterilmez. Bilgisayarda klavye kısayollarını söyler.',
    'Ayarlar › Pano şablonu: kart sayfalarını tek dokunuşla bir şablonla değiştir, beğenmezsen Geri al.',
    'Bilgisayarda ← → tuşları kart sayfalarını çevirir.',
    'Hesap makinesi: yazdıkça ekran ve tuşlar artık büyüyüp küçülmüyor; uzun sayı ekrana sığacak kadar küçülür.',
    'Pusula ve Kıble: telefon eğikken ya da dik tutulurken yön kaymıyor (eğim düzeltmesi).',
    'Arama kutusuna dokununca menülerin yukarı kayıp öyle kalması düzeltildi.',
  ] },
  { v: '1.0.19', date: '2026-12-16', title: 'Bul, dön, geri al', notes: [
    'Yeni adres: thelogspace.github.io/toolest. Eski adres kapandı. Verilerin aynı tarayıcıda yerinde kalır; ana ekrana eklediğin eski kısayolu silip yeni adresten yeniden ekle.',
    'Arama bütün araçlarda arar. Kategori seçiliyse arama kutusu ve sonuç satırı bunu söyler; o kategoride sonuç yoksa tüm araçlardan gösterir. Yanlış yazılışı da bulur (“pusla” → Pusula), İngilizce adı ve ne işe yaradığını da (“compass”, “mutfak”, “yol”). Sonuç yoksa ne yapabileceğin yazar.',
    'Enter bir aracı yalnızca arama açıkça ona işaret ediyorsa açar; birkaç sonuç varsa klavyeyi kapatır.',
    'Kitaplıktan açtığın araçtan geri dönünce kitaplık aynı arama, kategori ve kaydırma yeriyle geri gelir.',
    'Kitaplığın başında son açtığın araçlar (yalnızca bu cihazda tutulur, Temizle ile silinir). Arama sonuçlarındaki ＋ ile aracı doğrudan ana ekrana eklersin.',
    'Kart eklerken ve kaldırırken “Geri al” çıkar. Kaldırmak aracın verilerini silmez; bu da yazıyor.',
    'Düzenlemede kartı sürüklemeden taşıyabilirsin: önceki ya da sonraki yere, başka bir sayfaya veya yeni bir sayfaya.',
    'Her araç kendi çizgi ikonuyla görünür; iki harfli kısaltmalar kalktı.',
    'Araç başlıklarındaki İngilizce alt ad kaldırıldı (aramada hâlâ işe yarar). Desibel ölçümünde Min/Max yerine En düşük/En yüksek.',
  ] },
  { v: '1.0.18', date: '2026-12-16', title: 'Ölçülmeyen gösterilmez', notes: [
    'Göstergeler bir ölçüm gelene kadar “—” gösteriyor; sıfır değeri ölçülmüş gibi durmuyor. Pusula, sensör bir yön bildirene kadar iğne ve kuzey çizmiyor.',
    'Pusula kartı artık canlı: sensör yön bildiriyorsa kartta de dönüyor, bildirmiyorsa “Sensör gerekli” yazıyor.',
    'Kartlardaki yazılar kesilmiyor, iki satıra bölünmüyor; sığmayan değer küçülüyor. Cihaz durumu kartı kısa etiketler kullanıyor; işlemci yükü tahmin olduğu için “~” ile gösteriliyor.',
    'İnternet isteyen araçlar (hız testi, ping, bağlantı gecikmesi) kütüphanede ve araç başlığında işaretli; çevrimdışıyken bu da yazıyor.',
    'Düzen yedeği geri yüklenmeden önce içeriği gösteriliyor (tarih, sayfa, kart, araç verisi) ve onay isteniyor. Bozuk, başka türden ya da daha yeni sürümün yedeği reddediliyor; tanınmayan içerik alınmıyor.',
    'QR kodu: seçilen hata düzeltme seviyesi aynı boyuta sığdığı için yükseltildiyse bu yazıyor.',
    'Kontrol listesi örnek maddelerle değil, boş başlıyor. Sayfa yakınlaştırması artık engellenmiyor.',
  ] },
  { v: '1.0.17', date: '2026-12-16', title: 'Resmî takvimle aynı dakika', notes: [
    'Namaz vakitleri artık resmî takvimin hazırlandığı yolla hesaplanıyor: günde bir kez güneşin konumu, resmî açılar ve temkin süreleri, en yakın dakikaya yuvarlama.',
    'Resmî 2026 takvimiyle karşılaştırıldı (İstanbul, Ankara, İzmir, Silivri; 8.760 vakit): yaklaşık %99’u aynı dakika, kalanlar 1 dakika. Önceki hesapta bu oran %62’ydi ve 2 dakikaya varan farklar vardı.',
    'Hiçbir yerden veri çekilmiyor. Hesap yıla bağlı değil: 10 yıl sonrasının vakitleri de aynı doğrulukla çıkar.',
    'Kutup gecesinde güneş hiç doğmadığında ikindi vakti de gösterilmiyor.',
  ] },
  { v: '1.0.16', date: '2026-12-16', title: 'Akıcı dönüş', notes: [
    'Kum saati artık bir elin çevirdiği gibi döner: yavaşça hızlanır, yavaşça durur. Eskiden çok hızlı döndüğü için kesik kesik görünüyordu.',
    'Camdaki ışık yansıması dönüş boyunca yerinde kalıyor; dönüşün sonundaki sıçrama yok.',
    'Kum boğazda tıkanmıyor, akış süreye hep yetişiyor. Arada bir kumun birden yeniden dizildiği o takılma giderildi.',
    'Duvara yapışıp kalan ya da havada asılı kalan kum taneleri artık kayıp düşüyor; alttaki yığın boğaza kadar yükselmiyor.',
  ] },
  { v: '1.0.15', date: '2026-12-16', title: 'Gerçek kum', notes: [
    'Kum saati baştan yazıldı: artık 1.500 tanecikli bir fizik simülasyonu. Her tanecik yerçekimiyle düşer, birbirine ve cama çarpar, sürtünmeyle durur; alt haznede gerçek bir yığın, üstte boşalırken çöken bir krater oluşur.',
    'Ters çevirince kum hazneler arasında gerçekten yuvarlanır, duraklatınca saat yan yatar ve kum iki haznede yayılır.',
    'Eğime göre akış açıkken telefonu eğdiğinde kum o yöne kayar; ters tuttuğunda saat kendiliğinden ters döner.',
    'Akan kum miktarı süreye bağlı: boğazdan geçen tanecik sayısı zamanlayıcıyla birlikte ilerler, saat hep doğruyu gösterir.',
  ] },
  { v: '1.0.14', date: '2026-12-16', title: 'Hiçbir yere bağlanmıyor', notes: [
    'Toolest artık hiçbir üçüncü taraf hizmete bağlanmıyor. Dışarıya veri gönderen her şey kaldırıldı, yerine kendi yazdığımız alternatifler geldi.',
    'Barometre yerine Basınç-yükseklik: okuduğun basınçtan yüksekliği ya da bir yüksekliğin beklenen basıncını hesaplar; deniz seviyesine indirgenmiş basınç, suyun kaynama noktası, hava yoğunluğu ve oksijen oranıyla. Konum hiçbir yere gönderilmez.',
    'Ağ adresi yerine Bağlantı durumu: bağlantı türü, tarayıcının hız ve gecikme tahmini, çevrimdışı kullanıma hazır olup olmadığı ve kendi sunucumuza gecikme. Genel IP gösterilmez, çünkü onu öğrenmenin tek yolu dışarıdaki bir servise sormak.',
    'İnternet hız testi ve Ping testi artık yalnızca Toolest’in kendi sunucusunu kullanıyor. Hız testi indirme hızını ölçer; yükleme ölçümü kaldırıldı.',
    'DNS sorgulama yerine URL çözümleyici: bir bağlantıyı parçalarına ayırır, uluslararası alan adlarını çözer, utm_*, fbclid gibi izleme parametrelerini temizler. Tamamen cihazda çalışır.',
    'Rastgele koordinat noktayı dış bir harita yerine uygulamanın kendi küresinde gösteriyor.',
  ] },
  { v: '1.0.13', date: '2026-12-16', title: 'Basınçlı su', notes: [
    'Dijital kumda su artık hidrolik kurallarına uyuyor: birbirine bağlı su kütlelerinde (U boru, birleşik kaplar) seviyeler eşitleniyor, yüzey düz kalıyor, eğimden aşağı akıyor.',
    'Tüm araçlar aramasında yazılanı tek dokunuşla silen ✕ düğmesi var. Klavye açıldığında arama çubuğu klavyenin hemen üstüne oturuyor, sayfanın üstü yerinde kalıyor; sonuçları görmek için kaydırmak gerekmiyor.',
    'Paylaşım kartlarında Toolest ve sloganı tek satırda; tarih ve saat altta ayrı satırda, daha silik.',
    'İlk açılıştaki ana ekranın ilk sayfasında batarya, cihaz durumu (işlemci yükü) ve cihaz bilgileri kartları var. Var olan düzenler değişmez; Ayarlar’daki “varsayılan düzene dön” ile yeni düzene geçebilirsin.',
  ] },
  { v: '1.0.12', date: '2026-12-16', title: 'Dünyadan konum seç', notes: [
    'Konum artık enlem-boylam yazarak değil, dünyadan seçiliyor. Yer düğmesine dokununca bir küre açılır: sürükleyerek döndür, iki parmakla ya da +/− ile yakınlaştır, bir şehre veya herhangi bir noktaya dokun. Arama kutusu Türkiye’nin 81 il merkezini ve dünyadaki başkentlerle büyük şehirleri bulur; “Konumumu kullan” GPS ile alır. Konum kullanan bütün araçlarda geçerli.',
    'Namaz vakitleri kaydırmadan tek ekrana sığıyor: yer, bir sonraki vakte kalan süre ve altı vakit. Tarih ve hesap yöntemi katlanan bölümde. Başka saat dilimindeki bir şehir seçilirse vakitler o şehrin yerel saatiyle gösterilir; gün bitince yarının imsakına geri sayılır.',
    'Hesap makinesinde geçmiş yeniden görünüyor: tuş takımı aşağıda kalıyor, geçmiş üstte; küçük ekranlarda da kaydırma yok.',
  ] },
  { v: '1.0.11', date: '2026-12-16', title: 'Titreşen kartlar', notes: [
    'Düzenleme modunda kartlar telefon ana ekranındaki gibi titrer; hem ana ekranda hem Tüm araçlar sayfasında.',
    'Ayarlar daha yukarıdan açılır; açık sayfaların arkası bulanıklaşır.',
    'Güncellemeler artık hiçbir zaman eski ve yeni dosyaları karıştırmaz. Bir önceki sürümde bazı cihazlarda araç sayısı 159 görünebiliyordu. Yeni sürüm, uygulama ana ekrandayken arka plana geçtiğinde sessizce yüklenir.',
    'Ad değişiklikleri: Pomodoro artık Odak zamanlayıcı, Interval timer Aralıklı zamanlayıcı, Flip clock Paletli saat, Tally sayaç Tık sayacı. Flip clock, Interval timer ve Tally adlarıyla arama yine çalışır.',
    'Gizlilik politikasının özeti, internete bağlanan araçları anlatan bölümle uyumlu hale getirildi; kullanım koşullarına marka bildirimleri eklendi.',
  ] },
  { v: '1.0.10', date: '2026-12-16', title: 'Zar ve Üç cisim', notes: [
    'Zar baştan yapıldı, artık 3D değil: masaya yukarıdan bakılıyor. Zarlar fırlatılır, duvarlara ve birbirine çarpıp seker, kenarları üzerinden yuvarlanır; havadayken büyür, gölgesi uzaklaşır. Hızlı hareket gerçek hareket bulanıklığıyla çizilir. Parmakla fiskeleyerek de atılır.',
    'Yeni araç: Üç cisim (10.13). Üç cismin birbirini çekişi canlı hesaplanır; Sekiz, Üçgen, İkili, Kelebek gibi bilinen yörüngeler ve rastgele kaotik başlangıçlar. Bir cismi sürükleyip fırlatabilir, hızı ve iz uzunluğunu değiştirebilirsin.',
    'Daha az kaydırma: araçların kullanım açıklamaları üst çubuktaki ⓘ düğmesine taşındı. Simülasyonlar, ses görselleştiricileri, dijital kum ve dokunmatik test ekrana göre boyutlanır; kaydırmadan sığar. Geri sayımın hazır süreleri tek satırda, Odak zamanlayıcısının ayarları katlanır kartta.',
    'Aralıklı zamanlayıcı, Tık sayacı ve Sonsuz sayaçta rakamlar artık kayarak değişir.',
    'Pil: ana ekrandaki canlı kartlar görünmezken çalışmaz; yavaş olanlar yalnızca kendi hızında uyanır.',
  ] },
  { v: '1.0.9', date: '2026-12-16', title: 'Tüm araçlar sayfası', notes: [
    'Son kart sayfasından da sola kaydırınca “Tüm araçlar” sayfası gelir; sağa kaydırınca ana ekrana dönersin.',
    'Arama ve kategoriler ekranın altında, başparmağın ulaştığı yerde.',
    'Sayfada bir araca dokununca açılır. “+” işaretleri artık her yerde durmaz: bir araca basılı tutunca düzenleme modu açılır, kartlar titrer; dokunarak ana ekrana ekler ya da kaldırırsın. “Bitti” ile çıkılır.',
    'El feneri: kamera görüntüsü açılmaz. Önce flaşı olan arka kamera düşük çözünürlükte istenir, flaşı olan kamera hatırlanır ve ışık söndükten birkaç saniye sonra kamera bırakılır. Flaş bulunamazsa nedenini söyler ve Ekran ışığı’na yönlendirir.',
  ] },
  { v: '1.0.8', date: '2026-12-16', title: 'Toolest', notes: [
    'Uygulamanın yeni adı Toolest, sloganı “The Best Toolset”. Yeni, sade bir ikon: iki tuştan kurulmuş bir T.',
    'Ana ekran simgesine basılı tutunca kısayollar: Kronometre, Kum saati, Çoklu zamanlayıcı, El feneri ve Araç ara.',
    'İlk açılış rehberi; Ayarlar › Rehberi göster ile istediğin zaman yeniden açılır.',
    'Ayarlar yenilendi: tema (koyu varsayılan, açık, sisteme uy), düzen yedeği (dışa / içe aktar), kullanım istatistikleri, Hakkında, sürüm notları ve yasal metinler.',
    'Açık tema.',
    'Sonuç paylaşma: bir aracın sonucunu LogSpace imzalı bir görsel kart olarak paylaş ya da indir.',
    'Yeni araçlar: Çoklu zamanlayıcı, Cihaz durumu (RAM, işlemci, pil, şarj hızı; kartta görünecek bilgileri sen seçersin), AR mesafe ölçümü, Barometre, Manyetik alan ölçümü, Canlı yıldız haritası, Takımyıldız atlası ve Samanyolu keşfi.',
    'Namaz vakitleri resmî temkin süreleriyle hesaplanıyor; Erzurum, İstanbul ve Ankara’da resmî takvimle 1 dakika içinde örtüşüyor.',
    'Yeni yıldız kataloğu (2.851 yıldız, 88 takımyıldız, Samanyolu sınırları; d3-celestial) ve NOAA WMM2025 manyetik alan modeli; ikisi de çevrimdışı çalışır.',
    'Geri kaydırma yeniden tasarlandı: sayfa parmağı birebir izler ve bırakınca aynı yöne kayarak kapanır; artık önce sağa gidip sonra geri dönmez.',
    '3D zar baştan: her zarın kendi perspektifi ve dolu bir gövdesi var, yanlarda kopuk dilimler görünmez; zarlar havaya atılıp düşerek döner.',
    'Hesap makineleri kaydırmasız: geçmiş yukarıda (son 12 işlem, dokununca geri gelir), tuşlar alta sabit; yatay ekranda iki sütun.',
    'Kum saati: kaydırmasız tek ekran düzeni, tek dokunuşla süre seçimi, keskin çizim; çevirince rakamlar dönerek yeni değere geçer.',
    'Çizim alanları araç açılırken küçültülmüş boyutta ölçülüp bulanık kalabiliyordu; artık her zaman tam çözünürlükte.',
    'Ana ekran: yarıda kalmış bir sayfa dönüşü kendiliğinden düzelir, komşu sayfa kartların üstünde asılı kalamaz.',
    'Bilgisayarda, destekleyen tarayıcının widget panosunda ana ekran widget’ı. Telefon widget’ı uygulama mağazası paketiyle gelecek.',
  ] },
  { v: '1.0.7', was: '2.3.1', date: '2026-12-16', title: 'Kolay geri', notes: [
    'Bir araçtan çıkmak için ekranın kenarına uzanmak gerekmez: aracın herhangi bir yerinden sağa kaydırmak yeter.',
    'Kaydırıcılar, çizim alanları, yazı kutuları ve yatay kayan listeler bu hareketten etkilenmez.',
  ] },
  { v: '1.0.6', was: '2.3.0', date: '2026-12-16', title: 'Kum saati ve tek elle kullanım', notes: [
    'Yeni araç: Kum saati. Gerçek cam profili, huni çukuru ve 32° şevle büyüyen kum konisi; çevirince düşmüş kum üste geçer, duraklatınca yan yatar.',
    'Dijital kum baştan yazıldı: kum ivmelenerek düşer, su seviyesini bulur, duvarlar sızdırmaz, çizgiler kesintisiz, fırça kalınlığı ve eğime göre akış.',
    'Araçların ana düğmeleri ekranın altındaki sabit şeritte; başparmakla erişilir.',
  ] },
  { v: '1.0.5', was: '2.2.1', date: '2026-12-16', title: 'Kartlı ikon', notes: [
    'Uygulama ikonu dört tuş karttan yeniden çizildi.',
  ] },
  { v: '1.0.4', was: '2.2.0', date: '2026-12-16', title: 'Tuş kartlar', notes: [
    'Her kart bir klavye tuşu gibi tabanına oturur; köşeler dolu ve eşmerkezli.',
    'Araç, kartın gerçek yüzünden büyüyerek açılır ve kapanırken tam o yüze geri oturur.',
    'Sayfa çevrilince kartlarda dalga, yüzeylerde ara sıra ışık; telefonu sallayınca kartlar zıplar.',
    'Kitaplıkta her araç iki harfli bir sembolle ayırt edilir.',
    'İkincil yazıların kontrastı yükseltildi.',
    'Düzeltme: aracı soldan kaydırarak kapatmak uygulamadan çıkabiliyordu.',
  ] },
  { v: '1.0.3', was: '2.1.1', date: '2026-12-16', title: 'Güvenilir kaydırma', notes: [
    'Ana ekranda sayfalar ilk kaydırmada döner; hızlı ardışık kaydırmalar kaybolmaz.',
  ] },
  { v: '1.0.2', was: '2.1', date: '2026-12-16', title: 'Akıcı kartlar, canlı yüzler', notes: [
    'Izgara her ekran oranında simetrik; yazılar kart boyuna göre ölçeklenir.',
    '60 fps için yeniden yazıldı: kartlar yalnızca GPU dönüşümüyle hareket eder.',
    'Kronometre, geri sayım ve odak zamanlayıcı ana ekranda sayar ve kartın düğmesiyle başlatılır.',
    'Araç kapalıyken de süre dolunca alarm ve bildirim.',
    'Kitaplıkta “Eklenmemiş” süzgeci; tek parmakla sayı ayarı; paralaks.',
  ] },
  { v: '1.0.1', was: '2.0', date: '2026-12-16', title: 'Kart ekranı', notes: [
    'Galaksinin yerini, kendi kurduğun 2×4 kartlı ana ekran aldı.',
    'Kartlar düzenlenir, renklendirilir, sayfalar arasında taşınır; bazı kartların yüzü canlıdır.',
    'Bütün hareketler tek bir yay fiziğiyle çalışır ve yarıda kesilebilir.',
  ] },
  { v: '1.0.0', was: '1.0', date: '2026-12-15', title: 'İlk sürüm', notes: [
    '150 gerçek araç, 13 kategori; tek HTML5 uygulaması.',
    'Çevrimdışı çalışır; hesap gerektirmez, verilerin cihazında kalır.',
  ] },
];

export const ABOUT = {
  lead: 'Toolest, her gün işine yarayacak küçük araçları tek bir yerde toplayan bir araç kutusu. Kronometreden kıble yönüne, desibel ölçerden gerçek gökyüzü hesaplarına kadar {n} araç; hepsi gerçekten çalışır, sahte veri göstermez.',
  how: 'Ana ekranı kendin kurarsın: her kart bir araçtır, istediğini ekler, renklendirir, taşırsın. Toolest cihazında çalışır ve internet olmadan da kullanılır.',
  logspace: 'Toolest bir LogSpace uygulamasıdır. Araçları hesap açmadan kullanabilirsin.',
  privacy: 'Kayıtların varsayılan olarak cihazındadır. İsteğe bağlı çevrimiçi yedekleme etkin olduğunda elle veya otomatik olarak pano ve uygulama ayarları Firebase’e gönderilir.',
  disclaimer: 'Toolest’teki ölçümler cihazının sensörlerine ve işletim sisteminin izin verdiği verilere dayanır; profesyonel ölçüm aletlerinin yerini tutmaz. Namaz vakitleri, astronomi ve hava değerleri hesaplanmış ya da modellenmiş değerlerdir; ibadet, seyir ve güvenlik kararlarında resmî kaynakları esas al.',
};

const INACTIVE_ACCOUNT = 'Hesabınıza bir yıldan uzun süre giriş yapmazsanız hesap bilgileriniz ve çevrimiçi yedekleriniz silinebilir. Bu süreden sonra söz konusu verilerin saklanacağı veya geri yüklenebileceği garanti edilmez. Bu işlem cihazınızdaki yerel verileri silmez.';
const TR_LEGAL = [
  { id: 'privacy', title: 'Gizlilik Politikası', sub: 'Hangi bilgilerin nerede kaldığı', sections: [
    { h: 'Kısaca', p: ['Toolest araçlarını üyelik olmadan kullanabilirsiniz. Hesabınıza giriş yaptığınızda otomatik yedekleme varsayılan olarak açılır.'] },
    { h: 'İsteğe bağlı çevrimiçi yedek', p: [
      'Çevrimiçi yedek ekranında Google giriş seçeneği sunulduğunda ilgili Google giriş bileşenleri yüklenir. Google ile devam ederseniz seçilen hesabın kimliği ve doğrulanmış e-posta adresi Firebase üzerinden kullanılır. E-posta ile üyelik, doğrulama ve parola işlemleri için e-posta adresiniz ve giriş bilgileriniz Google Firebase Authentication hizmetine gönderilir. Toolest parolanızı cihazda saklamaz. Firebase oturumu cihazınızda saklanır. Çıkış yaparak otomatik yedeklemeyi durdurabilirsiniz.',
      'Elle yedeklediğinizde veya giriş sonrası varsayılan olarak açık olan otomatik yedekleme çalıştığında pano adları, kart yerleşimleri, kart parametreleri ve ayarlarınız Google Cloud Firestore’a gönderilir. Kartlarınıza verdiğiniz adlar kişisel bilgiler içerebilir. Not içerikleri, dosyalar, istatistikler ve araç kayıtları bu yedeğe dahil edilmez. Yedek uçtan uca şifrelenmez.',
      'Cihazı sıfırlamak çevrimiçi yedeği silmez. Çevrimiçi yedek ekranından yedeğinizi ayrı olarak silebilir veya yedekle birlikte hesabınızı kaldırabilirsiniz.', INACTIVE_ACCOUNT] },
    { h: 'Cihazınızda kalan bilgiler', p: [
      'PDF merkezinde Taslağı kaydet seçeneğini kullanırsanız eklediğiniz dosyalar ve sayfalar cihazınızda uygulamanın ayrı yerel veritabanında (IndexedDB) tutulur. Bu taslak düzen yedeğine dahil değildir. Proje bölümünden silebilirsiniz.',
      'Ayarlarınız, kart düzeniniz, araçlara girdiğiniz veriler (notlar, listeler, zamanlayıcılar gibi) ve kullanım istatistikleriniz (hangi aracı kaç kez ve ne kadar süre açtığınız) uygulamanın cihazınızdaki yerel depolamasında (localStorage) tutulur.',
      'Mobil uygulamada uygulamanın dosyaları uygulamayla birlikte gelir; web sürümünde çevrimdışı çalışabilmesi için cihazdaki önbelleğe alınır.',
      'İstatistikleri Ayarlar › Veriler › Kullanım istatistikleri ekranından sıfırlayabilir, düzeninizi dosya olarak dışa aktarabilir ya da uygulamayı silerek (web sürümünde site verilerini temizleyerek) hepsini kaldırabilirsiniz.'] },
    { h: 'Kamera, mikrofon, konum ve sensörler', p: [
      'Kamera, mikrofon, konum, hareket sensörleri ve Bluetooth yalnızca ilgili aracı siz açtığınızda ve cihazınız izin istedikten sonra kullanılır. Görüntü, ses ve sensör verileri cihazınızın belleğinde işlenir; siz kaydetmedikçe saklanmaz ve hiçbir yere gönderilmez.'] },
    { h: 'İnternet kullanan araçlar', p: [
      'İnternet hız testi, Ping testi ve Bağlantı durumundaki gecikme ölçümü yalnızca siz başlattığınızda Toolest’in kendi sunucusundan (Toolest’in GitHub Pages üzerindeki adresi) test dosyaları indirir; bu isteklerde hiçbir kişisel veri gönderilmez. Ping testinde “Özel adres” seçerseniz istekler yalnızca sizin yazdığınız adrese gider.',
      'Konum seçimi, dünya haritası, namaz vakitleri, gök haritaları ve diğer bütün hesaplamalar cihazınızdaki verilerle çevrimdışı yapılır. Konum paylaşımı aracının ürettiği harita bağlantıları yalnızca sizin paylaştığınız metinlerdir; uygulama bu adreslere bağlanmaz.'] },
    { h: 'Paylaşma', p: ['Bir sonucu paylaştığınızda görsel kart cihazınızda oluşturulur ve telefonunuzun kendi paylaşım menüsüne verilir; nereye gideceğini siz seçersiniz. Kartı indirdiğinizde yalnızca sizin seçtiğiniz yere kaydedilir.'] },
    { h: 'Barındırma (GitHub Pages)', p: ['Toolest’in web sürümü ve test dosyaları GitHub Pages üzerinde barınır. Web sürümünü açtığınızda ya da bir hız veya gecikme testi başlattığınızda cihazınızın IP adresi ve teknik bilgileri, sayfayı size iletmek ve güvenliği sağlamak amacıyla GitHub tarafından kendi gizlilik bildirimine göre ve kendi sorumluluğunda işlenir. Bu kayıtlara erişimimiz yoktur.'] },
    { h: 'Çocuklar', p: ['Araçları kullanmak için çocuklardan hesap açmaları istenmez.'] },
    { h: 'Açık rıza', p: ['Toolest’te açık rızanıza dayanan bir veri işleme yoktur; bu yüzden sizden açık rıza istenmez. İleride rızaya dayanan bir özellik eklenirse ayrı bir metinle ve isteğe bağlı olarak sorulur.'] },
    { h: 'Değişiklikler ve iletişim', p: ['Bu politika değişirse güncel hali uygulamada yayımlanır; önemli değişiklikler sürüm notlarında belirtilir.', `Sorularınız için: ${LEGAL_CONTACT}`] },
  ] },
  { id: 'kvkk', title: 'KVKK Aydınlatma Metni', sub: '6698 sayılı Kanun m. 10 uyarınca', sections: [
    { h: 'Veri sorumlusu', p: [`Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) m. 10 uyarınca veri sorumlusu sıfatıyla LogSpace tarafından hazırlanmıştır. İletişim: ${LEGAL_CONTACT}`] },
    { h: 'İşlenen kişisel veriler', p: [
      'İsteğe bağlı üyelik ve çevrimiçi yedek işlemleri dışında ayarlarınız, araç verileriniz, kullanım istatistikleriniz ile kamera, mikrofon, konum ve sensörlerden gelen veriler yalnızca kendi cihazınızda işlenir ve tarafımıza ulaşmaz. Hız ve gecikme testleri yalnızca Toolest’in kendi sunucusundan, kişisel veri içermeyen test dosyaları indirir.',
      'Bize e-posta ile başvurursanız yalnızca e-posta adresiniz ve mesajınızın içeriği işlenir.'] },
    { h: 'İşleme amacı ve hukuki sebep', p: ['E-posta yazışmaları, başvurunuzun yanıtlanması amacıyla KVKK m. 5/2-c (bir sözleşmenin kurulması veya ifası) ve m. 5/2-f (meşru menfaat) hukuki sebeplerine dayanılarak işlenir.', 'Açık rızaya dayanan bir işleme faaliyeti yoktur; bu nedenle açık rıza metni sunulmamaktadır.'] },
    { h: 'Toplama yöntemi', p: ['Destek talepleri e-posta ile alınır. İsteğe bağlı çevrimiçi hizmet etkin olduğunda kullanıcı tarafından girilen hesap bilgileri ve yedekler elektronik ortamda Firebase’e iletilir.'] },
    { h: 'Aktarım', p: ['İsteğe bağlı çevrimiçi hizmeti kullanırsanız kimlik doğrulama ve yedekleme için Google Firebase kullanılır. Bu hizmetler kapsamında bilgiler yurt dışında işlenebilir. Kişisel verileriniz ayrıca kanunen yetkili kamu kurum ve kuruluşlarının talebi halinde ve hukuki yükümlülük kapsamında bu mercilere aktarılabilir. Verileriniz satılmaz ve reklam amacıyla kullanılmaz.', 'Web sürümünün ve test dosyalarının barındığı GitHub Pages hizmetini sunan GitHub, web sürümünü açtığınızda ya da bir test başlattığınızda işlediği IP adresi gibi teknik veriler bakımından kendi gizlilik bildirimine tabi, ayrı bir veri sorumlusudur.'] },
    { h: 'Saklama süresi', p: [INACTIVE_ACCOUNT, 'E-posta yazışmaları, başvurunun sonuçlanmasından sonra olası uyuşmazlıklar için zamanaşımı süresi boyunca saklanır, ardından silinir.'] },
    { h: 'KVKK m. 11 kapsamındaki haklarınız', p: [
      'Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK m. 7 çerçevesinde silinmesini veya yok edilmesini ve bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.',
      `Başvurularınızı, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ’e uygun olarak ${LEGAL_CONTACT} adresine e-posta ile iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`] },
  ] },
  { id: 'terms', title: 'Kullanım Koşulları', sub: 'Uygulamayı kullanırken geçerli kurallar', sections: [
    { h: 'Hizmet', p: ['Toolest, LogSpace tarafından ücretsiz sunulan, cihazınızda çalışan bir araç koleksiyonudur. Uygulamayı kullanarak bu koşulları kabul etmiş olursunuz.'] },
    { h: 'Ölçümler ve hesaplar', p: ['Ölçüm araçları cihazınızın sensörlerine ve işletim sisteminin izin verdiği verilere dayanır; doğrulukları cihaza göre değişir ve profesyonel ölçüm aletlerinin yerini tutmaz. Namaz vakitleri, astronomi, hava ve sağlıkla ilgili hesaplar bilgilendirme amaçlıdır; ibadet, seyir, sağlık ve güvenlik kararlarında resmî ve uzman kaynakları esas alın.'] },
    { h: 'Sağlık ve güvenlik', p: ['El feneri, ekran testleri ve bazı görsel araçlar parlak ya da hızla değişen ışık gösterebilir; ışığa duyarlıysanız dikkatli kullanın. Uzun kullanımda cihaz ısınabilir ve pil daha hızlı tükenebilir.'] },
    { h: 'Fikri haklar', p: ['Uygulamanın yazılımı, görünümü, logosu ve adı LogSpace’e aittir. Araçlarla ürettiğiniz notlar, listeler ve sonuçlar sizindir.', 'Anılan marka ve ürün adları sahiplerine aittir; Toolest bu kuruluşlarla bağlantılı değildir. QR Code, DENSO WAVE INCORPORATED’ın tescilli markasıdır. Bluetooth® kelime markası Bluetooth SIG, Inc.’e aittir. Namaz vakitleri Diyanet İşleri Başkanlığı’nın yöntemiyle hesaplanır; Toolest Diyanet’in resmî uygulaması değildir.', 'Uygulamada kullanılan açık verilerin lisansları “Açık kaynak lisansları” bölümündedir.'] },
    { h: 'Kullanım kuralları', p: ['Uygulamayı kanuna aykırı amaçlarla, başkalarının kişilik haklarını ihlal edecek biçimde (ör. habersiz kayıt) ya da başkalarının ağlarına ve cihazlarına izinsiz erişmek için kullanamaz; uygulamayı kopyalayıp başka bir ad altında yayımlayamaz ve güvenliğini veya çalışmasını bozacak girişimlerde bulunamazsınız.'] },
    { h: 'Uzun süre kullanılmayan hesaplar', p: [INACTIVE_ACCOUNT] },
    { h: 'Garanti ve sorumluluk', p: ['Uygulama “olduğu gibi” ve herhangi bir garanti verilmeksizin sunulur. Kanunen sınırlandırılamayan haller (kast ve ağır kusur dahil) ile tüketici olarak sahip olduğunuz yasal haklar saklı kalmak üzere LogSpace; ölçüm hataları, cihaz ısınması, pil yıpranması, veri kaybı ve benzeri doğrudan veya dolaylı zararlardan sorumlu değildir. Ayarlar › Veriler › Yerel yedek bölümünden ayrıca bir yedek dosyası oluşturmanızı öneririz.'] },
    { h: 'Değişiklikler, uygulanacak hukuk ve iletişim', p: ['Bu koşullar güncellenebilir; güncel hali her zaman uygulamada yer alır. Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır; tüketici olarak yerleşim yerinizdeki tüketici hakem heyetlerine ve mahkemelere başvurma hakkınız saklıdır.', `İletişim: ${LEGAL_CONTACT}`] },
  ] },
  { id: 'oss', title: 'Açık kaynak lisansları', sub: 'Uygulamadaki veriler ve lisansları', sections: [
    { h: 'Yıldız kataloğu: d3-celestial (BSD 3-Clause)', p: ['Gök haritası ve yıldız araçları, d3-celestial projesinin yıldız, takımyıldız ve Samanyolu verilerini kullanır (yıldızlar: XHIP Hipparcos derlemesi, Anderson ve Francis 2012).', 'Copyright (c) 2015, Olaf Frohn. All rights reserved.', 'Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met: (1) Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer. (2) Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution. (3) Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.', 'THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.'] },
    { h: 'Manyetik alan modeli', p: ['World Magnetic Model WMM2025, NOAA NCEI ve BGS tarafından yayımlanır; kamu malıdır.'] },
    { h: 'Harita ve şehir verisi', p: ['Kıyı çizgileri, sınırlar ve şehirler: Natural Earth (kamu malı). Türkiye il merkezleri: Wikidata (CC0).'] },
    { h: 'Hesap yöntemleri', p: ['Güneş, Ay ve gezegen hesapları yayımlanmış astronomik yöntemlere (Meeus, NOAA, IAU) dayanır ve Toolest için yazılmıştır.'] },
  ] },
];
export const LEGAL = TR_LEGAL;

// ——— views ———
export const logoSrc = () => document.documentElement.dataset.theme === 'light' ? 'assets/brand/logspace-on-light.svg' : 'assets/brand/logspace-on-dark.svg';

export function aboutPane(extra = {}) {
  const sec = (t, p) => h('div.ab-sec', h('h4', t), h('p', p));
  return h('div.ab',
    h('div.ab-hero',
      h('img.ab-icon', { src: 'assets/icon.svg', alt: '', width: 72, height: 72 }),
      h('div', h('h2', APP_NAME), h('p.ab-slogan', SLOGAN), h('p.ab-ver', `Sürüm ${APP_VERSION}${extra.count ? ` · ${extra.count} araç` : ''}`))),
    h('p.ab-lead', ABOUT.lead.replace('{n}', extra.count || 'yüzlerce')),
    sec('Nasıl çalışır', ABOUT.how),
    sec('Gizlilik', ABOUT.privacy),
    sec('Sorumluluk reddi', ABOUT.disclaimer),
    h('div.ab-ls', h('img.ab-logo', { src: logoSrc(), alt: 'LogSpace', width: 160, height: 80 }), h('p', ABOUT.logspace)),
    h('p.ab-cred', 'Yıldız kataloğu: d3-celestial © 2015 Olaf Frohn (BSD 3-Clause). Manyetik model: NOAA NCEI / BGS WMM2025. Dünya haritası ve şehirler: Natural Earth (kamu malı); il merkezleri: Wikidata (CC0).'),
    h('p.ab-cred', `© ${new Date().getFullYear()} LogSpace · ${APP_NAME} · İletişim: `, h('a', { href: `mailto:${LEGAL_CONTACT}` }, LEGAL_CONTACT)),
  );
}

export function notesPane() {
  return h('div.ab-notes', CHANGELOG.map((c, i) => h('article.ab-cl',
    h('header', h('b', `v${c.v}`), h('span', c.title), i === 0 ? h('em', 'Şu anki') : null),
    h('small', c.date + (c.was ? ` · ilk yayın numarası ${c.was}` : '')),
    h('ul', c.notes.map(n => h('li', n))))));
}

export function legalPane() {
  return h('div.ab-legal',
    h('p.ab-meta', `Son güncelleme: ${LEGAL_UPDATED}`),
    LEGAL.map(d => h('details.ab-doc', h('summary', h('span', h('b', d.title), h('small', d.sub))),
      h('div.ab-doc-body', d.sections.flatMap(s => [h('h5', s.h), ...s.p.map(p => h('p', p))])))),
    h('p.ab-cred', 'İletişim: ', h('a', { href: `mailto:${LEGAL_CONTACT}` }, LEGAL_CONTACT)));
}
