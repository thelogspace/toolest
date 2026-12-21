// Only translate interface labels. Never translate user-entered content.
let choice='auto';
try {choice=JSON.parse(localStorage.getItem('uselessless.v1')||'{}').settings?.language||'auto';} catch {}
export const english=choice==='en'||(choice==='auto' && globalThis.ToolestDevice?.native && /^en\b/i.test(navigator.language));
export const locale=english?'en-US':'tr-TR';
const labels={
 'Kitaplık':'Library','Uzunluk':'Length','Alan':'Area','Hacim':'Volume','Kütle':'Mass','Hız':'Speed','Sıcaklık':'Temperature','Zaman':'Time',
 'Kategori':'Category','İşlem':'Operation','Giriş tabanı':'Input base','KDV':'VAT','Not yaz veya çiz':'Write or draw',
 'Eklenmemiş':'Not added','Ana ekranda':'On board','Enerji':'Energy','Güç':'Power','Basınç':'Pressure','Veri':'Data',
 'Geri sayım':'Countdown','Süre':'Duration','Tarih ve saat':'Date and time','Etkinlik':'Event','Yeni madde':'New item',
 'Zar':'Dice','Yazı tura':'Coin flip','Sayı':'Number','Ölçek':'Scale','Uzaklık':'Distance','Işık yılı':'Light year','Işık süresi':'Light travel',
 'Okut':'Scan','Üret':'Create','Geçmiş':'History','Renk ve ton':'Color & tone','Piksel':'Pixels','Dokunmatik':'Touch',
 'Çark':'Wheel','Kura':'Draw','Takım':'Teams','Sırala':'Sort','Seç':'Select','Dönüştür':'Convert','Palet':'Palette','Elektrik':'Electrical',
 'Ağırlık':'Weight','EXIF temizle':'Remove EXIF','En-boy oranı':'Aspect ratio','Biçimler':'Formats',
 'Doğuş-batış':'Rise & set','Şu an':'Now','Gün uzunluğu':'Daylight','Alacakaranlık':'Twilight','Gölge':'Shadow','Evre':'Phase',
 'Aydınlanma':'Illumination','Ay takvimi':'Lunar calendar','Dolunay':'Full moon','Hicri':'Hijri','Bilgi kartları':'Facts','Yerçekimi':'Gravity',
 'Canlı':'Live','Takımyıldızlar':'Constellations','Gezegenler':'Planets','Takvim':'Calendar','Meteorlar':'Meteors','Bu gece':'Tonight',
 'Üç cisim':'Three bodies','Serbest':'Free','Yörünge':'Orbit','Kaçış hızı':'Escape speed','Metin':'Text','Sayı tabanı':'Base','Parola':'Password','İsim':'Name',
 'Yumuşak':'Soft','Tok':'Firm','Çevik':'Snappy','Ses':'Sound','Titreşim':'Haptics','Kapalı':'Off','Hafif':'Light','Orta':'Medium','Güçlü':'Strong',
 'Canlı kartlar':'Live cards','Konumu unut':'Forget location','Obsidyen':'Obsidian','Saha':'Field',
 'Sürükle, renklendir, ekle':'Drag, recolor or add cards','Düzen yedeği':'Board backup','Dışa aktar, içe aktar':'Export or import','Pano şablonu':'Board template',
 'Uygulama olarak yükle':'Install app','Tarayıcı menüsünden yükle':'Install from the browser menu','Tek dokunuşla ana ekrana ekle':'Add to Home Screen',
 'Yüklü · uygulama olarak açık':'Installed · running as an app','Safari: Paylaş › Ana Ekrana Ekle':'Safari · Share › Add to Home Screen',
 'Çevrimdışı kullanım':'Offline access','Denetleniyor…':'Checking…','Bu sürüm henüz cihaza kaydedilmedi':'This version is not available offline yet',
 'Sorun bildir':'Report a problem','Kişisel veri eklenmeden, göndermeden önce görürsün':'Review the report before sending',
 'İzinler ve cihaz desteği':'Permissions & device support','Kamera, mikrofon, konum, sensörler':'Camera, microphone, location and sensors',
 'Kullanım istatistikleri':'Usage statistics','Yalnızca bu cihazda':'On this device only','Rehberi göster':'Show guide','Kartlar ve arama':'Cards and search',
 'Hakkında':'About','Sürüm notları':'Release notes','Gizlilik ve yasal metinler':'Privacy & legal','Gizlilik, KVKK, kullanım koşulları':'Privacy, data protection and terms of use',
 'Pil ve şarj':'Battery & charging','Bellek':'Memory','Depolama':'Storage','Performans':'Performance','Ay evresi':'Moon phase',
 'Doğuş ve batış':'Moonrise & moonset','Gün doğumu ve batımı':'Sunrise & sunset','Ses seviyesini ölç':'Measure sound level',
 'Spektrumu gör':'View spectrum','Dalga biçimi':'Waveform','Spektrogram':'Spectrogram','Profil ağırlığı hesapla':'Calculate profile weight',
 'Çizim ölçeği':'Drawing scale','Elektrik hesapları':'Electrical calculations','Takım oluştur':'Create teams','Kura çek':'Draw lots',
 'Kırmızı ışık':'Red light','Belge tara':'Scan document','PDF’leri birleştir':'Merge PDFs','Görselleri PDF yap':'Images to PDF',
 'PDF sayfalarını düzenle':'Edit PDF pages','Yakıt ve yol masrafı':'Fuel & travel costs','KDV hesapla':'Calculate VAT','İndirim hesapla':'Calculate discount',
 'Kâr hesapla':'Calculate profit','Yüzde hesapla':'Calculate percentage','Değişim hesapla':'Percentage change','QR kodu okut':'Scan QR code',
 'QR kodu oluştur':'Create QR code','Alışveriş listesi':'Shopping list','Kroki çiz':'Sketch','Parola oluştur':'Generate password',
 'Son açılanlar':'Recently opened','Son açılanları temizle':'Clear recent tools','Filtreyi temizle':'Clear filter','Aramayı temizle':'Clear search',
 'Hazır':'Ready','Duraklatıldı':'Paused','Çalışıyor':'Running','Durdu':'Stopped','QR oluştur':'Create QR','QR okut':'Scan QR',
 'Geri al':'Undo','Devam et':'Continue','İçerik ve tasarım':'Content & design','Desen':'Pattern','Renk':'Color','Yüzde işlemi':'Percentage calculation',
 'Tüm etkinlikler':'All events','Ay':'Moon','Mevsim':'Season','Sayının %\'si':'Percent of a number','Yüzde kaçı':'What percentage','± Yüzde':'Add or subtract %',
 'Araç ara':'Search tools','Kart ekle':'Add card','Kartları düzenle':'Edit cards','Pano şablonları':'Board templates',
 'Ayarlar':'Settings','Kart ekranı':'Dashboard','Vazgeç':'Cancel','Tamam':'Done','Bitti':'Done','Tüm araçlar':'All tools',
 'Görünüm':'Appearance','His':'Feedback','Canlılık':'Motion','Konum':'Location','Düzen':'Layout','Uygulama':'App',
 'Sen ve Toolest':'You and Toolest','Koyu':'Dark','Açık':'Light','Sistem':'System','Tema':'Theme',
 'Geri':'Back','Kapat':'Close','Kaydet':'Save','Sil':'Delete','Kopyala':'Copy','Paylaş':'Share','İndir':'Download',
 'Düzenle':'Edit','Başlat':'Start','Durdur':'Stop','Sıfırla':'Reset','Duraklat':'Pause','Devam':'Resume','Ekle':'Add',
 'Temizle':'Clear','Diğer':'More','Tekrar dene':'Retry','Ara':'Search','Bilgi':'Info','Nasıl kullanılır':'How to use',
 'Kart ayarları':'Card settings','Tümü':'All','Son kullanılanlar':'Recent','Sonucu paylaş':'Share result',
 'Metni kopyala':'Copy text','Görseli indir':'Save image','Görsel olarak paylaş':'Share image','Kayıtlar':'Saved',
 'Mikrofonu aç':'Enable microphone','Kamerayı aç':'Open camera','Kaydı başlat':'Start recording','Fotoğraf seç':'Choose photo',
 'Görselden':'Images','Birleştir':'Merge','Sayfalar':'Pages','Tara':'Scan','Fener':'Flashlight','Ekran ışığı':'Screen light',
 'Kırmızı':'Red','Sabit':'Steady','Flaş':'Flash','Standart':'Standard','Bilimsel':'Scientific','İndirim':'Discount',
 'Yüzde':'Percent','Kâr':'Profit','Yakıt':'Fuel','Değişim':'Change','Şehir veya ülke ara':'Search cities or countries',
 'Rastgele':'Random','Kartı düzenle':'Edit card','Hızlı Nota ekle':'Add to quick note','Proje':'Project','PDF kaydet':'Save PDF'
};
export const tr=value=>english && typeof value==='string' && Object.hasOwn(labels,value)?labels[value]:value;
export function localizeHome(){
  document.documentElement.lang=english?'en':'tr';
  if(!english)return;
  for(const node of document.querySelectorAll('#home [aria-label],#home button,#libBtn span,#pullHint')){
    for(const attr of ['aria-label','title'])if(node.hasAttribute(attr))node.setAttribute(attr,tr(node.getAttribute(attr)));
    if(!node.childElementCount)node.textContent=tr(node.textContent);
  }
}
