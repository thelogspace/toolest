// One manual board snapshot per verified account. No tracking, background sync or persisted tokens.
import {h,btn,ask,note} from './ui.js';
import {store,flush} from './store.js';
import {APP_VERSION} from './version.js';
import {firebaseConfig,cloudEnabled} from './firebase-config.js';

const messages={
  INVALID_LOGIN_CREDENTIALS:'E-posta veya parola hatalı.',
  EMAIL_EXISTS:'Bu e-posta kayıtlı. Giriş yapmayı dene.',
  OPERATION_NOT_ALLOWED:'E-posta ile giriş henüz etkinleştirilmedi.',
  CONFIGURATION_NOT_FOUND:'Üyelik kurulumu henüz tamamlanmadı.',
  INVALID_EMAIL:'Geçerli bir e-posta adresi gir.',
  TOO_MANY_ATTEMPTS_TRY_LATER:'Çok fazla deneme yapıldı. Daha sonra tekrar dene.',
  TOKEN_EXPIRED:'Oturum sona erdi. Yeniden giriş yap.',
  PERMISSION_DENIED:'Yedeğe erişilemiyor. E-posta doğrulamasını ve erişim iznini kontrol et.',
  NOT_FOUND:'Henüz çevrimiçi yedek yok.'
};
async function request(url,method,body,token){
  const headers={'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const res=await fetch(url,{method,headers,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  const data=await res.json();
  if(!res.ok){
    const code=data.error?.message?.split(' ')[0];
    throw new Error(messages[code]||messages[data.error?.status]||'İşlem tamamlanamadı. Bağlantıyı ve oturumunu kontrol et.');
  }
  return data;
}

export function openCloud(sheet){
  if(!cloudEnabled)return;
  const {apiKey,projectId}=firebaseConfig;
  const auth=(action,body)=>request('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(apiKey),'POST',body);
  let session=null,busy=false,closed=false;
  const s=sheet({title:'Çevrimiçi yedek',detent:'tall',onClose:()=>{closed=true;session=null;}});
  const status=h('p.note',{'aria-live':'polite'}),box=h('div.group');
  s.body.append(box,status);
  const action=(label,fn,style='ghost')=>btn(label,async()=>{
    if(busy||closed)return;
    busy=true;status.textContent='İşleniyor…';
    try{status.textContent=await fn()||'';}
    catch(e){status.textContent=e.name==='Error'?e.message:'Bağlantı kurulamadı. Tekrar dene.';}
    finally{busy=false;}
  },style);
  function login(){
    session=null;
    const mail=h('input.input',{type:'email',autocomplete:'email',placeholder:'E-posta','aria-label':'E-posta'});
    const password=h('input.input',{type:'password',autocomplete:'current-password',placeholder:'Parola','aria-label':'Parola'});
    const enter=async create=>{
      if(!mail.value.trim()||!mail.checkValidity()||!password.value)throw new Error('E-posta ve parola gir.');
      if(create&&password.value.length<8)throw new Error('En az 8 karakterli bir parola seç.');
      const user=await auth(create?'signUp':'signInWithPassword',{email:mail.value.trim(),password:password.value,returnSecureToken:true});
      password.value='';
      if(closed)return;
      const account=await auth('lookup',{idToken:user.idToken});
      if(closed)return;
      if(!account.users?.[0]?.emailVerified){
        await auth('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:user.idToken});
        return 'E-postana gelen bağlantıyla hesabını doğrula ve tekrar giriş yap.';
      }
      if(closed)return;
      session=user;showBackup();
    };
    box.replaceChildren(note('Üyelik isteğe bağlı. Kimlik doğrulama için e-posta ve parola Google Firebase’e gönderilir. Yedek yalnızca sen istediğinde oluşturulur. Bu pencere kapanınca oturum biter.'),
      mail,password,action('Giriş yap',()=>enter(false),'primary'),
      action('Hesap oluştur',()=>enter(true)),action('Parolamı unuttum',async()=>{
        if(!mail.value.trim()||!mail.checkValidity())throw new Error('E-posta adresini gir.');
        await auth('sendOobCode',{requestType:'PASSWORD_RESET',email:mail.value.trim()});
        return 'Hesabın varsa parola sıfırlama bağlantısı e-postana gönderilir.';
      }));
  }
  function showBackup(){
    const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(projectId)+'/databases/(default)/documents/users/'+encodeURIComponent(session.localId)+'/backups/layout';
    const doc=(method,body)=>request(url,method,body,session.idToken);
    box.replaceChildren(h('b',session.email),
      note('Pano adları, kart düzenleri, kart parametreleri ve ayarlar Firebase’de tutulur. Notlar, listeler, dosyalar ve araç geçmişleri dahil edilmez.'),
      action('Şimdi yedekle',async()=>{
        if(!await ask('Mevcut çevrimiçi yedeğin yerine bu cihazın panoları ve ayarları kaydedilsin mi?','Yedekle')||closed)return;
        const data=JSON.stringify(store.exportState(false,APP_VERSION));
        if(data.length>200000)throw new Error('Düzen çok büyük. Yerel yedek alabilirsin.');
        await doc('PATCH',{fields:{layout:{stringValue:data}}});
        return 'Pano ve ayarların yedeklendi.';
      },'primary'),
      action('Yedekten geri yükle',async()=>{
        const backup=JSON.parse((await doc('GET')).fields.layout.stringValue);
        if(closed)return;
        if(backup.v!==3||'tools' in backup)throw new Error('Geçersiz pano yedeği.');
        const {summary}=store.checkBackup(backup);
        const date=new Date(backup.date).toLocaleString('tr-TR');
        if(!await ask(date+' tarihli yedek ('+summary.pages+' sayfa) panoları ve ayarları değiştirecek. Araç kayıtların korunacak.','Geri yükle')||closed)return;
        store.snapshot();store.importState(backup,'replace');
        if(!flush())throw new Error('Cihaza kaydedilemedi. Depolama alanını kontrol et.');
        location.reload();
      }),
      action('Çevrimiçi yedeği sil',async()=>{
        if(!await ask('Çevrimiçi yedek kalıcı olarak silinsin mi?','Yedeği sil')||closed)return;
        await doc('DELETE');return 'Yedek silindi.';
      }),
      action('Hesabı sil',async()=>{
        if(!await ask('Çevrimiçi yedek ve üyelik kalıcı olarak silinsin mi?','Hesabı sil')||closed)return;
        const token=session.idToken;
        await doc('DELETE');
        await auth('delete',{idToken:token});login();return 'Hesap silindi.';
      },'danger'),action('Çıkış yap',login));
  }
  login();
}
