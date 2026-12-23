// One manual board snapshot per verified account. No tracking, background sync or persisted tokens.
import {h,btn,ask,note} from './ui.js';
import {store,flush} from './store.js';
import {APP_VERSION,IN_APP} from './version.js';
import {firebaseConfig,cloudEnabled} from './firebase-config.js';

let googleReady;
function prepareGoogle(){
  googleReady ??= Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js')
  ]).then(([app,sdk])=>{
    const auth=sdk.initializeAuth(app.initializeApp(firebaseConfig),{
      persistence:sdk.inMemoryPersistence
    });
    const provider=new sdk.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    return async()=>{
      const {user}=await sdk.signInWithPopup(auth,provider,sdk.browserPopupRedirectResolver);
      try{
        if(!user.emailVerified)throw new Error('Google e-posta adresi doğrulanamadı.');
        return {email:user.email,localId:user.uid,idToken:await user.getIdToken()};
      }finally{await sdk.signOut(auth);}
    };
  }).catch(()=>{googleReady=null;return null;});
  return googleReady;
}

const googleErrors={
  'auth/popup-blocked':'Tarayıcıda bu site için açılır pencerelere izin verip tekrar dene.',
  'auth/popup-closed-by-user':'Google girişi iptal edildi.',
  'auth/cancelled-popup-request':'Google girişi iptal edildi.',
  'auth/account-exists-with-different-credential':'Bu adresle kayıtlı hesabın için e-posta ile giriş yap.',
  'auth/unauthorized-domain':'Bu adres için Google girişi etkin değil.',
  'auth/operation-not-allowed':'Google girişi henüz etkinleştirilmedi.'
};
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
  const s=sheet({title:'Çevrimiçi yedek',cls:'cloud-sheet',detent:IN_APP?'tall':'half',onClose:()=>{closed=true;session=null;}});
  const status=h('p.note',{'aria-live':'polite'}),box=h('div.group');
  s.body.append(box,status);
  const action=(label,fn,style='ghost')=>btn(label,async()=>{
    if(busy||closed)return;
    busy=true;status.textContent='İşleniyor…';
    try{status.textContent=await fn()||'';}
    catch(e){status.textContent=e.name==='Error'?e.message:'Bağlantı kurulamadı. Tekrar dene.';}
    finally{busy=false;}
  },style);
  const title=s.head.querySelector('h2');
  function page(name,detent){
    title.textContent=name;
    status.textContent='';
    s.body.scrollTop=0;
    if(s.state!==detent)s.setDetent(detent);
  }
  function login(){
    session=null;
    if(IN_APP)return emailLogin();
    page('Çevrimiçi yedek','half');
    let signIn;
    const google=action('Google ile devam et',async()=>{
      box.hidden=true;
      title.hidden=true;
      s.body.classList.add('cloud-wait');
      try{
        const user=await signIn();
        if(!closed){session=user;showBackup();}
      }catch(e){
        if(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')return;
        throw new Error(googleErrors[e.code]||'Google girişi tamamlanamadı. Tekrar dene veya e-posta kullan.');
      }finally{
        box.hidden=false;
        title.hidden=false;
        s.body.classList.remove('cloud-wait');
      }
    },'cloud-provider cloud-google');
    google.prepend(h('img',{src:'assets/google.svg',alt:'',width:21,height:21}));
    google.disabled=true;
    const email=action('E-posta ile devam et',emailLogin,'cloud-provider');
    email.prepend(h('span',{'aria-hidden':'true',html:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg>'}));
    box.replaceChildren(google,email);
    prepareGoogle().then(start=>{
      if(closed||!google.isConnected)return;
      if(!start){status.textContent='Google yüklenemedi. E-posta ile devam edebilirsin.';return;}
      signIn=start;google.disabled=false;
    });
  }
  function emailLogin(){
    page('E-posta ile giriş','tall');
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
    box.replaceChildren(mail,password,action('Giriş yap',()=>enter(false),'primary'),
      action('Hesap oluştur',()=>enter(true)),action('Parolamı unuttum',async()=>{
        if(!mail.value.trim()||!mail.checkValidity())throw new Error('E-posta adresini gir.');
        await auth('sendOobCode',{requestType:'PASSWORD_RESET',email:mail.value.trim()});
        return 'Hesabın varsa parola sıfırlama bağlantısı e-postana gönderilir.';
      }));
    if(!IN_APP)box.append(action('Giriş seçeneklerine dön',login));
  }
  function showBackup(){
    page('Çevrimiçi yedek','tall');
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
