"""Search, small screens, collections, dialogs, native document processing."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('p.goto(url)\n')[0])
p.set_default_timeout(5500)
p.set_viewport_size({'width':360,'height':640})
go('04.01')
queries={'ay evresi':'09.05','gün doğumu':'09.04','saat farkı':'01.04','santim inç':'04.06','ses kaydet':'03.06',
         'oyun':'14.01','tara':'13.14','şarj':'07.13','hız ölç':'02.09'}
actual=p.evaluate("""async qs=>{
 const {TOOLS,search}=await import('./js/registry.js'), all=new Set(TOOLS.map(t=>t.id));
 return qs.map(q=>search(q,all)[0]?.id);
}""",list(queries))
assert actual==list(queries.values()),actual
print('Search OK')
for id in ['03.03','05.04','06.09','08.11','08.12','12.01','13.03','13.06']:
    go(id)
    overflow=p.locator('#tool .tv-scroll').first.evaluate('e=>e.scrollHeight-e.clientHeight')
    assert overflow<=6,(id,overflow)
print('Compact OK')
go('05.04/make')
p.get_by_label('QR içeriği').fill('Toolest Test')
tap('Kayıtlar')
p.get_by_placeholder('QR adı').fill('Deneme')
p.get_by_text('Kodu kaydet',exact=True).tap()
p.get_by_text('Deneme',exact=True).tap()
p.wait_for_timeout(450)
assert p.get_by_label('QR içeriği').input_value()=='Toolest Test'
go('01.14')
p.get_by_text('＋ Süre ekle',exact=True).tap()
p.locator('.mt-add button').first.tap()
p.get_by_text('Hemen başlat',exact=True).tap()
p.get_by_label('Zamanlayıcı ayarları').first.tap()
p.get_by_label('Zamanlayıcı adı').fill('Odak')
p.get_by_text('Sessiz',exact=True).tap()
p.get_by_text('Kaydet',exact=True).tap()
p.wait_for_timeout(500)
assert p.locator('.mt-name').first.inner_text()=='Odak'
p.evaluate("""async()=>{const {ask}=await import('./js/ui.js'); window.result=null;ask('Temizle?').then(x=>window.result=x)}""")
p.keyboard.press('Escape')
p.wait_for_function('window.result===false')
assert 'Odak' in body()
print('Collections, timer and cancel OK')
go('04.01')
p.keyboard.type('12+3')
p.keyboard.press('Enter')
p.locator('.tv-share').tap()
p.get_by_text('Formüllerim',exact=True).tap()
p.get_by_placeholder('Formül adı').fill('Deneme formülü')
p.get_by_text('Formülü kaydet',exact=True).tap()
p.get_by_text('Deneme formülü',exact=True).tap()
p.wait_for_timeout(700)
assert p.locator('.expr').inner_text().strip()=='12+3'
go('05.08/exif')
tap('Toplu temizle ve boyutlandır')
pic=dict(name='test.png',mimeType='image/png',buffer=p.screenshot())
p.get_by_label('Uzun kenar (piksel)').fill('120')
with p.expect_download(timeout=8000) as file:
    p.locator('.sheet input[type=file]').last.set_input_files([pic,pic])
import zipfile
with zipfile.ZipFile(file.value.path()) as z:
    assert len(z.namelist())==2 and all(z.read(name).startswith(bytes([255,216])) for name in z.namelist())
print('Formulas and batch JPEG OK')
assert not errors,errors
# With an APK present, exercise the actual asset names processed by Android.
apk=root/'mobile/android/app/build/outputs/apk/debug/app-debug.apk'
root=root/'mobile'/'www'
if apk.exists():
    from urllib.parse import urlsplit
    def packaged(route):
        name='assets/public/'+(urlsplit(route.request.url).path.lstrip('/') or 'index.html')
        with zipfile.ZipFile(apk) as z:
            if not route.request.url.startswith(url) or name not in z.namelist():
                route.abort()
                return
            route.fulfill(body=z.read(name),content_type={'.js':'application/javascript','.html':'text/html','.css':'text/css'}.get(Path(name).suffix,'application/octet-stream'))
    p.route('**/*',packaged)
p.goto(url)
p.wait_for_timeout(500)
answer=p.evaluate("""async()=>{const c=document.createElement('canvas');c.width=800;c.height=160;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,800,160);g.fillStyle='black';g.font='56px Arial';g.fillText('Merhaba Toolest 123',20,95);return await Promise.race([ToolestDevice.recognize(c,()=>{},new AbortController().signal),new Promise(r=>setTimeout(()=>r('timeout'),16000))])}""")
assert 'Toolest 123' in answer,answer
d=b.new_page();d.set_content('<p>PDF</p>')
assert p.evaluate("""async bytes=>{const c=document.createElement('canvas');const blob=await new Promise(r=>c.toBlob(r));return (await ToolestDevice.annotate(new Uint8Array(bytes),0,await blob.arrayBuffer(),.5,.5)).length}""",list(d.pdf()))>0
assert not errors,errors
print('On-device OCR engine and PDF overlay OK')
b.close()
pw.stop()
