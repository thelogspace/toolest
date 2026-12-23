import {h,btn,ask,note,toggle} from './ui.js';
import {store,flush} from './store.js';
import {IN_APP} from './version.js';
import {firebaseConfig,cloudEnabled} from './firebase-config.js';
import {backupDetail,metadata,beginAccount,forgetBackup,documentRequest,restored,upload,setAuto,startBackupTimer} from './backup-sync.js';

let ready;
function firebase(){
  ready ??= Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js')
  ]).then(async([app,sdk])=>{
    const auth=sdk.initializeAuth(app.initializeApp(firebaseConfig,'toolest'),{persistence:sdk.browserLocalPersistence});
    await auth.authStateReady();
    auth.languageCode='tr';
    return {auth,sdk};
  }).catch(()=>{ready=null;throw new Error('Bağlantı kurulamadı. İnternet bağlantını kontrol et.');});
  return ready;
}
export async function currentUser(){return (await firebase()).auth.currentUser;}
async function logout(){
  const {sdk,auth}=await firebase();
  await sdk.signOut(auth);
  forgetBackup();
  if(IN_APP && globalThis.ToolestDevice?.googleReady)await globalThis.ToolestDevice.googleSignOut().catch(()=>{});
}

const googleErrors={
  'auth/popup-blocked':'Tarayıcıda bu site için açılır pencerelere izin verip tekrar dene.',
  'auth/popup-closed-by-user':'Google girişi iptal edildi.',
  'auth/cancelled-popup-request':'Google girişi iptal edildi.',
  'auth/account-exists-with-different-credential':'Bu adresle kayıtlı hesabın için e-posta ile giriş yap.',
  'auth/unauthorized-domain':'Bu adres için Google girişi etkin değil.',
  'auth/operation-not-allowed':'Google girişi henüz etkinleştirilmedi.'
};
const emailErrors={
  'auth/email-already-in-use':'E-posta veya parola hatalı. Parolanı sıfırlayabilirsin.',
  'auth/invalid-credential':'E-posta veya parola hatalı.',
  'auth/wrong-password':'E-posta veya parola hatalı.',
  'auth/invalid-email':'Geçerli bir e-posta adresi gir.',
  'auth/weak-password':'Daha güçlü bir parola seç.',
  'auth/too-many-requests':'Çok fazla deneme yapıldı. Daha sonra tekrar dene.',
  'auth/requires-recent-login':'Çıkış yapıp tekrar giriş yap.'
};
// A popup may close or stop reporting before Firebase publishes the session.
// Subscribe first, keeping the actual popup call in the original tap handler.
function googleSession(auth,sdk,start,signal,onSlow,canRetry){
  const before=auth.currentUser?.uid;
  return new Promise((resolve,reject)=>{
    let done=false,unsubscribe,grace,timeout,attempt=0;
    const cancel=()=>finish(null,{code:'SIGN_IN_CANCELED'});
    function finish(user,error){
      if(done)return;
      done=true;
      clearTimeout(timeout);
      window.removeEventListener('focus',resume);
      document.removeEventListener('visibilitychange',resume);
      clearTimeout(grace);
      unsubscribe?.();
      signal.removeEventListener('abort',cancel);
      if(error)reject(error);else resolve(user);
    }
    function check(user){
      if(user?.emailVerified && user.uid!==before &&
         user.providerData?.some(p=>p.providerId==='google.com'))finish(user);
    }
    signal.addEventListener('abort',cancel,{once:true});
    unsubscribe=sdk.onAuthStateChanged(auth,check);
    function resume(){
      if(done || document.hidden || !document.hasFocus())return;
      check(auth.currentUser);
      if(!done && attempt===1){
        clearTimeout(timeout);
        timeout=setTimeout(retry,2000);
      }
    }
    function retry(){
      if(done || document.hidden || !document.hasFocus())return;
      check(auth.currentUser);
      if(done)return;
      if(!canRetry()){
        timeout=setTimeout(retry,2000);
        return;
      }
      run();
    }
    window.addEventListener('focus',resume);
    document.addEventListener('visibilitychange',resume);
    function run(){
      if(done)return;
      const id=++attempt;
      clearTimeout(grace);
      timeout=setTimeout(id===1 ? retry : ()=>{
        check(auth.currentUser);
        if(!done)onSlow(run);
      },2000);
      start().then(({user})=>{
        if(id===attempt)finish(user);
      },error=>{
        if(done || id!==attempt)return;
        check(auth.currentUser);
        if(done)return;
        if(id===2 && error.code==='auth/popup-blocked'){
          clearTimeout(timeout);
          onSlow(run);
          return;
        }
        if(error.code==='auth/popup-closed-by-user'){
          grace=setTimeout(()=>finish(null,error),350);
        }else finish(null,error);
      });
    }
    run();
  });
}

export function openCloud(sheet){
  if(!cloudEnabled)return;
  let session=null,busy=false,closed=false;
  const lifetime=new AbortController();
  const s=sheet({title:'Çevrimiçi yedek',cls:'cloud-sheet',detent:IN_APP?'tall':'half',onClose:()=>{
    closed=true;
    lifetime.abort();
    for(const event of ['toolest:backup','online','offline'])window.removeEventListener(event,showStatus);
  }});
  const last=note('');
  function showStatus(){
    last.textContent=backupDetail();
  }
  for(const event of ['toolest:backup','online','offline'])window.addEventListener(event,showStatus);
  async function connected(user){
    if(closed)return;
    await beginAccount(user);
    startBackupTimer();
    if(!closed){session=user;showBackup();}
  }
  const status=h('p.note',{'aria-live':'polite'}),box=h('div.group');
  s.body.append(box,status);
  const action=(label,fn,style='ghost')=>btn(label,async()=>{
    if(busy||closed)return;
    busy=true;status.textContent='İşleniyor…';
    try{status.textContent=await fn()||'';}
    catch(e){status.textContent=emailErrors[e.code]||(e.name==='Error'?e.message:'İşlem tamamlanamadı. Tekrar dene.');}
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
    const device=globalThis.ToolestDevice;
    if(IN_APP && !device?.googleReady)return emailLogin();
    page('Çevrimiçi yedek','half');
    let signIn;
    const google=action('Google ile devam et',async()=>{
      box.hidden=true;
      title.hidden=true;
      s.body.classList.add('cloud-wait');
      try{
        const user=await signIn(retry=>{
          const again=btn('Tekrar dene',()=>{
            status.textContent='İşleniyor…';
            retry();
          },'primary');
          status.replaceChildren('Google girişi henüz tamamlanmadı.',again);
        });
        if(closed)return;
        if(!user.emailVerified)throw new Error('E-posta doğrulanamadı.');
        await connected(user);
      }catch(e){
        if(e.code==='SIGN_IN_CANCELED'||e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')return;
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
    box.append(note('Giriş yaptığında değişen pano ve ayarların uygulama açıkken 5 dakikada bir yedeklenir. İstediğin zaman kapatabilirsin.'));
    firebase().then(({auth,sdk})=>{
      if(closed||!google.isConnected)return;
      let start,token;
      if(IN_APP){
        start=async()=>{
          token ??= await device.googleToken();
          if(closed || !google.isConnected)throw new Error('Giriş ekranı kapatıldı.');
          return sdk.signInWithCredential(auth,sdk.GoogleAuthProvider.credential(token));
        };
      }else{
        const provider=new sdk.GoogleAuthProvider();
        provider.setCustomParameters({prompt:'select_account'});
        start=()=>sdk.signInWithPopup(auth,provider,sdk.browserPopupRedirectResolver);
      }
      signIn=onSlow=>{
        token=null;
        return googleSession(auth,sdk,start,lifetime.signal,onSlow,()=>!IN_APP || !!token)
          .finally(()=>{token=null;});
      };
      google.disabled=false;
    }).catch(e=>{if(google.isConnected)status.textContent=e.message;});
  }
  function emailLogin(){
    page('E-posta ile giriş','tall');
    const mail=h('input.input',{type:'email',autocomplete:'email',placeholder:'E-posta','aria-label':'E-posta'});
    const password=h('input.input',{type:'password',autocomplete:'current-password',placeholder:'Parola','aria-label':'Parola'});
    const enter=async()=>{
      const email=mail.value.trim(),pass=password.value;
      if(!email||!mail.checkValidity()||!pass)throw new Error('E-posta ve parola gir.');
      const {sdk,auth}=await firebase();
      let result;
      try{result=await sdk.signInWithEmailAndPassword(auth,email,pass);}
      catch(e){
        // Firebase can intentionally return the same error for unknown addresses and bad passwords.
        if(closed||!['auth/user-not-found','auth/invalid-credential'].includes(e.code))throw e;
        if(pass.length<8)throw new Error('Bilgilerini kontrol et. Yeni hesap için en az 8 karakterli bir parola kullan.');
        result=await sdk.createUserWithEmailAndPassword(auth,email,pass);
      }
      password.value='';
      const {user}=result;
      if(!user.emailVerified){
        try{await sdk.sendEmailVerification(user);}finally{await sdk.signOut(auth);}
        return 'E-postana gelen bağlantıyla hesabını doğrula ve tekrar giriş yap.';
      }
      await connected(user);
    };
    const submit=action('Giriş yap / Hesap oluştur',enter,'primary');
    password.onkeydown=e=>{if(e.key==='Enter')submit.click();};
    box.replaceChildren(mail,password,submit,
      note('Yeni adresle hesap açılır. Girişten sonra uygulama ön plandayken değişen panolar ve ayarlar 5 dakikada bir yedeklenir.'),
      action('Parolamı unuttum',async()=>{
        if(!mail.value.trim()||!mail.checkValidity())throw new Error('E-posta adresini gir.');
        const {auth,sdk}=await firebase();
        await sdk.sendPasswordResetEmail(auth,mail.value.trim());
        return 'Hesabın varsa parola sıfırlama bağlantısı e-postana gönderilir.';
      }));
    if(!IN_APP || globalThis.ToolestDevice?.googleReady)box.append(action('Giriş seçeneklerine dön',login));
  }
  function showBackup(){
    page('Çevrimiçi yedek','tall');
    const doc=method=>documentRequest(session,method);
    showStatus();
    const auto=toggle('Otomatik yedekleme',metadata()?.auto===true,setAuto);
    box.replaceChildren(h('b.cloud-account',{title:session.email},session.email),auto.el,last,
      note('Uygulama ön plandayken değişen pano ve ayarlar 5 dakikada bir yedeklenir. Notlar ve dosyalar hariç.'),
      action('Şimdi yedekle',async()=>{
        if(!await ask('Mevcut çevrimiçi yedeğin yerine bu cihazın panoları ve ayarları kaydedilsin mi?','Yedekle')||closed)return;
        await upload(session);
        return 'Pano ve ayarların yedeklendi.';
      },'primary'),
      action('Yedekten geri yükle',async()=>{
        const remote=await doc('GET');
        const backup=JSON.parse(remote.fields.layout.stringValue);
        if(closed)return;
        if(backup.kind!=='layout-backup'||backup.v!==3||'tools' in backup)throw new Error('Geçersiz pano yedeği.');
        const {summary}=store.checkBackup(backup);
        const date=new Date(backup.date).toLocaleString('tr-TR');
        if(!await ask(date+' tarihli yedek ('+summary.pages+' sayfa) panoları ve ayarları değiştirecek. Araç kayıtların korunacak.','Geri yükle')||closed)return;
        if(metadata()?.uid!==session.uid)throw new Error('Oturum değişti.');
        store.snapshot(false);store.importState(backup,'replace');
        if(!flush())throw new Error('Cihaza kaydedilemedi. Depolama alanını kontrol et.');
        await restored(session,remote);
        location.reload();
      }),
      h('div.cloud-actions',action('Hesap yönetimi',manage),action('Çıkış yap',async()=>{await logout();login();})));
    function manage(){
      page('Hesap yönetimi','tall');
      box.replaceChildren(h('b.cloud-account',{title:session.email},session.email),
        note('Bu işlemler cihazındaki panoları, notları ve dosyaları silmez.'),
        action('Yedeklemeye dön',showBackup,'primary'),
        action('Çevrimiçi yedeği sil',async()=>{
        if(!await ask('Çevrimiçi yedek kalıcı olarak silinsin mi?','Yedeği sil')||closed)return;
        await doc('DELETE');forgetBackup();await beginAccount(session);setAuto(false);auto.checked=false;startBackupTimer();
        return 'Yedek silindi. Otomatik yedekleme kapatıldı.';
      }),
      action('Hesabı sil',async()=>{
        if(!await ask('Çevrimiçi yedek ve üyelik kalıcı olarak silinsin mi?','Hesabı sil')||closed)return;
        const {sdk}=await firebase();
        const {authTime}=await session.getIdTokenResult();
        if(Date.now()-Date.parse(authTime)>240000){
          throw new Error('Hesabını silmek için önce çıkış yapıp yeniden giriş yap.');
        }
        await doc('DELETE');setAuto(false);auto.checked=false;
        await sdk.deleteUser(session);forgetBackup();login();return 'Hesap silindi.';
        },'danger'));
    }
  }
  if(!metadata()){login();return;}
  status.textContent='Oturum açılıyor…';
  currentUser().then(user=>{
    if(closed)return;
    status.textContent='';
    if(user?.emailVerified && user.uid===metadata()?.uid)return connected(user);
    else{forgetBackup();login();}
  }).catch(e=>{if(!closed){login();status.textContent=e.message;}});

}
