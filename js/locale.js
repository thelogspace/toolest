// Only translate interface labels. Never translate user-entered content.
let choice='auto';
try {choice=JSON.parse(localStorage.getItem('uselessless.v1')||'{}').settings?.language||'auto';} catch {}
export const english=choice==='en'||(choice==='auto' && globalThis.ToolestDevice?.native && /^en\b/i.test(navigator.language));
export const locale=english?'en-US':'tr-TR';
const labels={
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
  for(const node of document.querySelectorAll('#home [aria-label],#home button,#libBtn span')){
    for(const attr of ['aria-label','title'])if(node.hasAttribute(attr))node.setAttribute(attr,tr(node.getAttribute(attr)));
    if(!node.childElementCount)node.textContent=tr(node.textContent);
  }
}
