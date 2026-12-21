import {existsSync,cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';

const read = f=>readFileSync(f,'utf8');
const patch = (file,from,to)=>{
  const data=read(file);
  if(data.includes(to)) return;
  if(!data.includes(from)) throw Error('Güncel şablonu kontrol et '+file);
  writeFileSync(file,data.replace(from,to));
};
mkdirSync('www',{recursive:true});
for(const path of ['assets','js','css','manifest.webmanifest','index.html']) cpSync('../'+path,'www/'+path,{recursive:true});
patch('www/index.html','src="js/main.js"','src="device.js"');
await build({entryPoints:['device.js'],outdir:'www',splitting:true,bundle:true,format:'esm',external:['./js/main.js']});
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
for(const platform of ['android','ios']) if(!existsSync(platform)) cap('add',platform);
const version=read('../js/version.js').match(/APP_VERSION = '([0-9.]+)'/)[1];
const gradle='android/app/build.gradle';
writeFileSync(gradle,read(gradle).replace(/versionName "[^"]+"/,'versionName "'+version+'"'));
const project='ios/App/App.xcodeproj/project.pbxproj';
writeFileSync(project,read(project).replace(/MARKETING_VERSION = [^;]+;/g,'MARKETING_VERSION = '+version+';'));
const main='android/app/src/main/';
for(const f of ['MainActivity.java','ToolestPlugin.java']) cpSync(f,main+'java/xyz/logspace/toolest/'+f);
const marker='<!-- Permissions -->';
patch(main+'AndroidManifest.xml',marker,marker+'\n'+[
  ...['CAMERA','RECORD_AUDIO','VIBRATE','ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','POST_NOTIFICATIONS'].map(p=>'    <uses-permission android:name="android.permission.'+p+'" />'),
  ...['camera','camera.autofocus','camera.flash','microphone','location','location.gps'].map(f=>'    <uses-feature android:name="android.hardware.'+f+'" android:required="false" />')
].join('\n'));
const ios='ios/App/App/';
patch(ios+'Base.lproj/Main.storyboard','customClass="CAPBridgeViewController" customModule="Capacitor"','customClass="ToolestController" customModule="App" customModuleProvider="target"');
const delegate=ios+'AppDelegate.swift';
writeFileSync(delegate,read(delegate).split('// Toolest bridge')[0].trimEnd()+'\n// Toolest bridge\n'+read('Toolest.swift'));
for(const [key,reason] of Object.entries({
  Camera:'QR kodlarını okumak ve belgeleri taramak için kamera kullanılır.',
  Microphone:'Ses kaydı ve ses ölçümleri için mikrofon kullanılır.',
  LocationWhenInUse:'Seçtiğiniz ölçüm ve gökyüzü araçlarında konumunuzu belirler.',
  Motion:'Eğim ve hareket ölçmek için cihaz sensörleri kullanılır.'
})) {
  const plist=ios+'Info.plist', k='NS'+key+'UsageDescription';
  if(!read(plist).includes(k)) patch(plist,'</dict>\n</plist>','<key>'+k+'</key><string>'+reason+'</string>\n</dict>\n</plist>');
}
cap('sync');
