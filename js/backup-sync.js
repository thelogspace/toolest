import {store} from './store.js';
import {APP_VERSION} from './version.js';
import {firebaseConfig} from './firebase-config.js';

const KEY='toolest.cloud.v1';
let active=true,writing=false,interval;
window.addEventListener('toolest:foreground',e=>{active=e.detail;});
const foreground=()=>active && document.visibilityState==='visible' && navigator.onLine;

export function metadata(){
  try{return JSON.parse(localStorage.getItem(KEY));}catch{return null;}
}
const announce=()=>window.dispatchEvent(new Event('toolest:backup'));
window.addEventListener('storage',e=>{
  if(e.key===KEY){
    if(e.newValue)startBackupTimer();
    else {clearInterval(interval);interval=null;}
    announce();
  }
});
export function backupState(){
  const m=metadata();
  if(!m?.auto)return 'off';
  if(m.conflict||m.failed)return 'failed';
  if(!navigator.onLine)return 'waiting';
  return writing?'writing':'on';
}
function record(data){
  localStorage.setItem(KEY,JSON.stringify(data));
  announce();
}
export function forgetBackup(){
  localStorage.removeItem(KEY);
  announce();
  clearInterval(interval);interval=null;
}
async function fingerprint(json){
  const {layout,settings,boardNames,otherBoards,activeBoard}=JSON.parse(json);
  const data=JSON.stringify([layout,settings,boardNames,otherBoards,activeBoard]);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
const snapshot=()=>JSON.stringify(store.exportState(false,APP_VERSION));
export function checkLocalChange(){
  if(writing)throw new Error('Yedekleme sürüyor. Tamamlanınca tekrar dene.');
  const before=JSON.parse(snapshot());
  delete before.date;
  return ()=>{
    const m=metadata(),after=JSON.parse(snapshot());
    delete after.date;
    if(m && JSON.stringify(before)!==JSON.stringify(after))record({...m,localImport:true,conflict:true});
  };
}
export function backupDetail(){
  const m=metadata();
  if(!m)return 'Panolarını ve ayarlarını yedeklemek için giriş yap.';
  if(m.localImport)return 'Otomatik yedekleme duraklatıldı. Çevrimiçi yedek bölümünden Şimdi yedekle veya Geri yükle’yi seç.';
  if(m.conflict)return 'Bulut yedeği farklı. Geri yükle veya Şimdi yedekle ile devam et.';
  if(writing)return 'Yedekleniyor…';
  if(!navigator.onLine)return 'Çevrim dışısın. Buluta erişilemiyor.';
  if(m.failed)return 'Son yedekleme başarısız. Değişiklikler cihazında korunuyor.';
  return m.version?'Son yedek: '+new Date(m.version).toLocaleString('tr-TR'):'Bu cihazda henüz yedek alınmadı.';
}
export async function beginAccount(user){
  const m=metadata(),email=user.email||'';
  if(m?.uid!==user.uid)record({uid:user.uid,email,auto:true,hash:await fingerprint(snapshot())});
  else if(m.email!==email)record({...m,email});
}
export function setAuto(enabled){
  const m=metadata();
  if(m)record({...m,auto:enabled});
}
export async function documentRequest(user,method,body,condition=''){
  const token=await user.getIdToken();
  if(metadata()?.uid!==user.uid)throw new Error('Oturum değişti. Yeniden giriş yap.');
  if(condition && (!foreground() || !metadata()?.auto || metadata()?.conflict))return null;
  const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(firebaseConfig.projectId)+'/databases/(default)/documents/users/'+encodeURIComponent(user.uid)+'/backups/layout';
  const res=await fetch(url+condition,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  const data=await res.json();
  if(metadata()?.uid!==user.uid)throw new Error('Oturum değişti. Yeniden giriş yap.');
  if(!res.ok){
    const code=data.error?.status;
    if(condition && ['ALREADY_EXISTS','FAILED_PRECONDITION','NOT_FOUND'].includes(code)){
      const message='Bulutta farklı bir yedek var. Geri yükle veya bu cihazdan Şimdi yedekle seçeneğini kullan.';
      if(metadata()?.uid===user.uid)record({...metadata(),conflict:true});
      throw new Error(message);
    }
    throw new Error(code==='NOT_FOUND'?'Henüz çevrimiçi yedek yok.':'Yedeğe erişilemedi. Bağlantını ve oturumunu kontrol et.');
  }
  return data;
}
export async function restored(user,doc){
  const hash=await fingerprint(snapshot());
  if(metadata()?.uid===user.uid)record({uid:user.uid,email:user.email,auto:metadata().auto,hash,version:doc.updateTime});
}
export async function upload(user,automatic=false){
  if(writing)throw new Error('Yedekleme sürüyor.');
  writing=true;announce();
  try{
    const m=metadata(),json=snapshot();
    if(m?.uid!==user.uid)throw new Error('Oturum değişti. Yeniden giriş yap.');
    const hash=await fingerprint(json);
    if(automatic && (!foreground()||!m.auto||m.conflict||hash===m.hash))return;
    if(json.length>200000)throw new Error('Düzen çok büyük. Yerel yedek alabilirsin.');
    // An unattended write must never replace a different device's newer version.
    const guard=m.version?'?currentDocument.updateTime='+encodeURIComponent(m.version):'?currentDocument.exists=false';
    const doc=await documentRequest(user,'PATCH',{fields:{layout:{stringValue:json}}},automatic?guard:'');
    if(doc && metadata()?.uid===user.uid)record({uid:user.uid,email:user.email,auto:metadata().auto,hash,version:doc.updateTime});
  }catch(e){
    const m=metadata();
    if(m?.uid===user.uid && !m.conflict)record({...m,failed:true});
    throw e;
  }finally{writing=false;announce();}
}
export function startBackupTimer(){
  if(interval||!metadata())return;
  interval=setInterval(async()=>{
    const m=metadata();
    if(!foreground()||!m?.auto||m.conflict||writing)return;
    try{
      if(await fingerprint(snapshot())===m.hash || !foreground())return;
      const {currentUser}=await import('./cloud.js');
      const user=await currentUser();
      if(user?.emailVerified && m.uid===user.uid)await upload(user,true);
      else if(metadata()?.uid===m.uid)forgetBackup();
    }catch{
      if(metadata()?.uid===m.uid && !metadata().conflict)record({...metadata(),failed:true});
    }
  },300000);
}
