import {writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import sharp from 'sharp';

const tools=[
  ['timer','01.02','Süre','Timer','timers'],
  ['calc','04.01','Hesap','Calc','search'],
  ['note','08.01','Not','Note','search'],
  ['qr','05.04','QR','QR','search']
];
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
export async function assets(main,ios){
  const res=main+'res/';
  function xml(file,body){
    mkdirSync(res+file.split('/')[0],{recursive:true});
    writeFileSync(res+file+'.xml','<?xml version="1.0" encoding="utf-8"?>\n'+body);
  }
  for(const [folder,idx] of [['values',2],['values-en',3]]){
    xml(folder+'/quick','<resources>'+tools.map(t=>'<string name="quick_'+t[0]+'">'+t[idx]+'</string>').join('')+'</resources>');
  }
  xml('xml/shortcuts','<shortcuts '+ns+'>'+tools.map(([key,id])=>
    '<shortcut android:shortcutId="'+key+'" android:shortcutShortLabel="@string/quick_'+key+'" android:icon="@mipmap/ic_launcher">'+
    '<intent android:action="android.intent.action.VIEW" android:targetPackage="xyz.logspace.toolest" android:targetClass="xyz.logspace.toolest.MainActivity" android:data="toolest://open/'+id+'"/></shortcut>').join('')+'</shortcuts>');
  xml('xml/quick_widget','<appwidget-provider '+ns+' android:initialLayout="@layout/toolest_widget" android:minWidth="240dp" android:minHeight="52dp" android:resizeMode="horizontal" android:updatePeriodMillis="0" android:widgetCategory="home_screen"/>');
  xml('drawable/quick_bg','<shape '+ns+'><solid android:color="#172334"/><corners android:radius="18dp"/></shape>');
  xml('layout/toolest_widget','<LinearLayout '+ns+' android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="horizontal" android:background="@drawable/quick_bg">'+tools.map(([key])=>
    '<TextView android:id="@+id/'+key+'" android:layout_width="0dp" android:layout_weight="1" android:layout_height="match_parent" android:gravity="center" android:textSize="15sp" android:textColor="#EAF6FF" android:textStyle="bold" android:text="@string/quick_'+key+'"/>').join('')+'</LinearLayout>');
  const icon=sharp('../assets/icon-maskable-512.png').flatten({background:'#101624'});
  for(const [density,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})){
    for(const file of ['ic_launcher','ic_launcher_round','ic_launcher_foreground']){
      await icon.clone().resize(file.endsWith('foreground')?size*2.25:size).png().toFile(res+'mipmap-'+density+'/'+file+'.png');
    }
  }
  const catalog=ios+'Assets.xcassets/';
  await icon.clone().resize(1024).png().toFile(catalog+'AppIcon.appiconset/AppIcon-512@2x.png');
  const badge=await sharp('../assets/icon-512.png').resize(384).png().toBuffer();
  const splash=await sharp({create:{width:2732,height:2732,channels:3,background:'#101624'}}).composite([{input:badge}]).png().toBuffer();
  for(const file of readdirSync(catalog+'Splash.imageset'))if(file.endsWith('.png'))writeFileSync(catalog+'Splash.imageset/'+file,splash);
  for(const dir of readdirSync(res))if(dir.startsWith('drawable') && readdirSync(res+dir).includes('splash.png'))writeFileSync(res+dir+'/splash.png',splash);
}
