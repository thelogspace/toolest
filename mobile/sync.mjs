import {readdirSync,unlinkSync,existsSync,cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {assets} from './android-res.mjs';
import {build} from 'esbuild';

const read = f=>readFileSync(f,'utf8');
const patch = (file,from,to)=>{
  const data=read(file);
  if(data.includes(to)) return;
  if(!data.includes(from)) throw Error('Güncel şablonu kontrol et '+file);
  writeFileSync(file,data.replace(from,to));
};
mkdirSync('www',{recursive:true});
// Only discard previous generated chunks in this build directory.
for(const file of readdirSync('www')) if(/^[\w.-]+-[A-Z0-9]{8}\.js$/.test(file))unlinkSync('www/'+file);
for(const path of ['assets','js','css','manifest.webmanifest','index.html']) cpSync('../'+path,'www/'+path,{recursive:true});
patch('www/index.html','src="js/main.js"','src="device.js"');
await build({entryPoints:['device.js'],outdir:'www',splitting:true,bundle:true,format:'esm',external:['./js/main.js']});
mkdirSync('www/ocr',{recursive:true});
for(const [src,name] of [
  ['tesseract.js/dist/worker.min.js','worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js','core.wasm.js'],

]) cpSync('node_modules/'+src,'www/ocr/'+name);
// Android's asset packager strips .gz. Ship the same decompressed path on both platforms.
const model='www/ocr/tur.traineddata';
if(existsSync(model+'.gz'))unlinkSync(model+'.gz');
writeFileSync(model,gunzipSync(readFileSync('node_modules/@tesseract.js-data/tur/4.0.0_best_int/tur.traineddata.gz')));
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
for(const platform of ['android','ios']) if(!existsSync(platform)) cap('add',platform);
const version=read('../js/version.js').match(/APP_VERSION = '([0-9.]+)'/)[1];
const gradle='android/app/build.gradle';
writeFileSync(gradle,read(gradle).replace(/versionName "[^"]+"/,'versionName "'+version+'"'));
const project='ios/App/App.xcodeproj/project.pbxproj';
writeFileSync(project,read(project).replace(/MARKETING_VERSION = [^;]+;/g,'MARKETING_VERSION = '+version+';'));
const main='android/app/src/main/';
for(const f of ['MainActivity.java','ToolestPlugin.java','QuickWidget.java']) cpSync(f,main+'java/xyz/logspace/toolest/'+f);
const marker='<!-- Permissions -->';
patch(main+'AndroidManifest.xml',marker,marker+'\n'+[
  ...['CAMERA','RECORD_AUDIO','VIBRATE','ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','POST_NOTIFICATIONS'].map(p=>'    <uses-permission android:name="android.permission.'+p+'" />'),
  ...['camera','camera.autofocus','camera.flash','microphone','location','location.gps'].map(f=>'    <uses-feature android:name="android.hardware.'+f+'" android:required="false" />')
].join('\n'));
const ios='ios/App/App/';
await assets(main,ios);
patch(main+'AndroidManifest.xml','</activity>',`    <meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts"/>
        </activity>
        <receiver android:name=".QuickWidget" android:exported="false">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/quick_widget"/>
        </receiver>`);
patch(ios+'Base.lproj/Main.storyboard','customClass="CAPBridgeViewController" customModule="Capacitor"','customClass="ToolestController" customModule="App" customModuleProvider="target"');
const scene=ios+'SceneDelegate.swift';
patch(scene,'window?.rootViewController = CAPBridgeViewController()','window?.rootViewController = ToolestController()');
patch(scene,'window?.makeKeyAndVisible()',`window?.makeKeyAndVisible()
        if let shortcut = connectionOptions.shortcutItem { _ = openShortcut(shortcut) }`);
const delegate=ios+'AppDelegate.swift';
patch(delegate,'// Override point for customization after application launch.',`application.shortcutItems = [
            UIApplicationShortcutItem(type:"01.02",localizedTitle:"Zamanlayıcı"),
            UIApplicationShortcutItem(type:"04.01",localizedTitle:"Hesap"),
            UIApplicationShortcutItem(type:"08.01",localizedTitle:"Not"),
            UIApplicationShortcutItem(type:"05.04",localizedTitle:"QR")
        ]`);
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
if(!read(ios+'Info.plist').includes('CFBundleURLTypes'))patch(ios+'Info.plist','</dict>\n</plist>',
  '<key>CFBundleURLTypes</key><array><dict><key>CFBundleURLSchemes</key><array><string>toolest</string></array></dict></array>\n</dict>\n</plist>');
cap('sync');
