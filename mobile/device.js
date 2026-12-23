import {Capacitor,registerPlugin} from '@capacitor/core';
import {GoogleSignIn} from '@capawesome/capacitor-google-sign-in';
import {App} from '@capacitor/app';
import {Haptics, ImpactStyle} from '@capacitor/haptics';
import {Filesystem as fs,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {LocalNotifications as alerts} from '@capacitor/local-notifications';
import {Geolocation} from '@capacitor/geolocation';
import {Keyboard} from '@capacitor/keyboard';

const plugin=registerPlugin('Toolest');
let lastPulse=-Infinity;
function haptic(p){
  if(Capacitor.getPlatform()!=='android'){
    return Haptics.impact({style:Array.isArray(p)?ImpactStyle.Heavy:p>=14?ImpactStyle.Medium:ImpactStyle.Light}).catch(()=>{});
  }
  // Collapse multi-pulse feedback into one short tap. The app already scales p by preference.
  const now=performance.now();
  if(now-lastPulse<85)return;
  lastPulse=now;
  const strength=Array.isArray(p)?Math.max(...p.filter((_,i)=>i%2===0)):p;
  return plugin.tap({strength}).catch(()=>{});
}
const directory=Directory.Cache;
const clean=path=>fs.rmdir({directory,path,recursive:true}).catch(()=>{});
async function exportFile(blob,filename,share=false){
  const name=filename.replace(/[\\/]/g,'_');
  const folder='exports/'+crypto.randomUUID(),path=folder+'/'+name;
  let keep=false;
  try{
    await fs.mkdir({directory,path:folder,recursive:true});
    const chunk=384*1024;
    for(let i=0;i<blob.size || i===0;i+=chunk){
      const data=await new Promise((resolve,reject)=>{
        const r=new FileReader();
        r.onload=()=>resolve(r.result.split(',')[1]);
        r.onerror=reject;
        r.readAsDataURL(blob.slice(i,i+chunk));
      });
      if(i) await fs.appendFile({directory,path,data});
      else await fs.writeFile({directory,path,data});
    }
    const {uri}=await fs.getUri({directory,path});
    if(!share) return (await plugin.save({uri,name,mime:blob.type||'application/octet-stream'})).status;
    await Share.share({files:[uri]});
    keep=true;
    return 'shared';
  }catch(e){
    if(/cancel|dismiss/i.test(e.message)) return 'cancelled';
    throw e;
  }finally{ if(!keep) await clean(folder); }
}
fs.readdir({directory,path:'exports'}).then(({files})=>{
  for(const f of files) if(Date.now()-f.mtime>86400000) clean('exports/'+f.name);
}).catch(()=>{});

let queue=Promise.resolve();
function timer(key,items,volume){
  items=items.map(t=>({...t}));
  queue=queue.then(async()=>{
    const prev=JSON.parse(localStorage.getItem('alarms:'+key)||'[]');
    if(prev.length) await alerts.cancel({notifications:prev});
    localStorage.removeItem('alarms:'+key);
    if(!items.some(t=>t.running))return;
    let {display}=await alerts.checkPermissions();
    if(display==='prompt') ({display}=await alerts.requestPermissions());
    if(display!=='granted')return;
    const notifications=[];
    for(const t of items){
      if(!t.running || !(t.deadline>Date.now()))continue;
      const id=Array.from(key+'-'+(t.id||'')).reduce((a,c)=>(31*a+c.charCodeAt(0))&2147483647,1)||1;
      notifications.push({id,title:t.name||'Toolest',body:'Süre doldu',sound:volume?'default':undefined,
        schedule:{at:new Date(t.deadline),allowWhileIdle:true}});
    }
    if(!notifications.length)return;
    localStorage.setItem('alarms:'+key,JSON.stringify(notifications.map(({id})=>({id}))));
    await alerts.schedule({notifications});
  }).catch(e=>console.warn('Bildirim planlanamadı',e));
}
async function decodeQR(image){
  const {default:decode}=await import('jsqr');
  const width=image.videoWidth||image.width,height=image.videoHeight||image.height;
  if(!width||!height)return [];
  const ratio=Math.min(1,(image.videoWidth?720:1800)/Math.max(width,height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const result=decode(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
  return result?[{rawValue:result.data}]:[];
}
globalThis.ToolestDevice={
  native:true,decodeQR,
  googleReady: Boolean(GOOGLE_WEB_ID && (Capacitor.getPlatform()!=='ios' || GOOGLE_IOS_ID)),
  async googleToken(){
    await GoogleSignIn.initialize({clientId:GOOGLE_WEB_ID});
    const result=await GoogleSignIn.signIn();
    if(!result.idToken)throw new Error('Google kimliği alınamadı.');
    return result.idToken;
  },
  googleSignOut:()=>GoogleSignIn.signOut(),
  async clearTimers(){
    await queue;
    const {notifications}=await alerts.getPending();
    if(notifications.length)await alerts.cancel({notifications});
    await alerts.removeAllDeliveredNotifications();
    for(const key of Object.keys(localStorage))if(key.startsWith('alarms:'))localStorage.removeItem(key);
  },
  async recognize(canvas,progress,signal) {
    const {createWorker}=(await import('tesseract.js')).default;
    const path=new URL('ocr/',document.baseURI).href;
    const worker=await createWorker('tur',1,{workerPath:path+'worker.min.js',corePath:path+'core.wasm.js',
      langPath:path.slice(0,-1),workerBlobURL:false,gzip:false,cacheMethod:'none',
      logger:m=>{if(m.status==='recognizing text')progress(Math.round(100*m.progress));}});
    const stop=()=>worker.terminate();
    try {
      if(signal.aborted)return '';
      signal.addEventListener('abort',stop,{once:true});
      return (await worker.recognize(canvas)).data.text.trim();
    } finally {signal.removeEventListener('abort',stop);await worker.terminate();}
  },
  async annotate(bytes,index,png,x,y) {
    const {PDFDocument}=await import('pdf-lib');
    const pdf=await PDFDocument.load(bytes);
    const page=pdf.getPage(index);
    if(page.getRotation().angle%360)throw Error('Önce sayfa dönüşünü düzleştir.');
    const box=page.getCropBox(),mark=await pdf.embedPng(png);
    const width=box.width*.38,height=width*mark.height/mark.width;
    if(height>box.height)throw Error('Sayfa çok kısa.');
    page.drawImage(mark,{x:box.x+(box.width-width)*x,y:box.y+(box.height-height)*y,width,height});
    return pdf.save();
  },
  watch(options,success,failure){
    let closed=false;
    const id=Geolocation.watchPosition(options,(p,e)=>{
      if(!closed) p?success(p):failure(e);
    }).catch(e=>{if(!closed)failure(e);});
    return ()=>{closed=true;id.then(id=>id && Geolocation.clearWatch({id})).catch(()=>{});};
  },
  torch:async enabled=>(await plugin.torch({enabled})).enabled,
  settings:()=>plugin.settings(), minimize:()=>App.minimizeApp(),
  save:exportFile,share:(blob,name)=>exportFile(blob,name,true),
  haptic,
  position:options=>Geolocation.getCurrentPosition(options),
  timer
};
const emit=name=>window.dispatchEvent(new Event('toolest:'+name));
App.addListener('backButton',()=>emit('back'));
App.addListener('pause',()=>emit('pause'));
App.addListener('appStateChange',({isActive})=>window.dispatchEvent(new CustomEvent('toolest:foreground',{detail:isActive})));
const keyboardHeight = height => window.dispatchEvent(new CustomEvent('toolest-keyboard',{detail:height}));
Keyboard.addListener('keyboardDidShow',({keyboardHeight:height})=>{
  keyboardHeight(height || 0);
  if (!document.activeElement?.closest('.alib')) document.activeElement?.scrollIntoView({block:'nearest'});
}).catch(()=>{});
Keyboard.addListener('keyboardDidHide',()=>keyboardHeight(0)).catch(()=>{});
const destination=url=>/^toolest:\/\/open\/(01\.02|04\.01|08\.01|05\.04)$/.exec(url||'')?.[1];
App.addListener('appUrlOpen',({url})=>{
  const id=destination(url);
  if(id)window.dispatchEvent(new CustomEvent('toolest:open',{detail:id}));
});
App.getLaunchUrl().catch(()=>null).then(data=>{
  const id=destination(data?.url);
  if(id)history.replaceState(null,'','#/t/'+id);
  return import('./js/main.js');
});
