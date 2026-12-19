"""Toolest feature tests. Run from repository root with Playwright and installed Chrome."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path.cwd()
from PIL import Image, TiffImagePlugin
from io import BytesIO
url='https://toolest.test/'
def local(route):
    from urllib.parse import unquote,urlsplit
    f=(root/(unquote(urlsplit(route.request.url).path).lstrip('/') or 'index.html')).resolve()
    if route.request.url.startswith(url) and f.is_relative_to(root) and f.is_file():
        route.fulfill(path=f,content_type={'.js':'application/javascript','.css':'text/css','.html':'text/html'}.get(f.suffix))
    else: route.abort()
pw=sync_playwright().start()
b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--use-fake-device-for-media-stream'])
p=b.new_page(service_workers='block',is_mobile=True,has_touch=True,viewport={'width':360,'height':740},reduced_motion='reduce')
p.route('**/*',local)
p.set_default_timeout(2500)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
def go(id):
    p.goto(url+'?tool='+id+'#/t/'+id)
    p.wait_for_timeout(650)
    assert not errors, errors
def tap(label):
    p.locator('#tool').get_by_text(label,exact=True).first.tap()
    p.wait_for_timeout(200)
def body():return p.locator('#tool').inner_text()

def wait():
    p.wait_for_timeout(480)
def reload():
    wait()
    p.reload()
    p.wait_for_timeout(650)
def field(selector):
    return p.locator('#tool '+selector).first
def store(id):
    return p.evaluate("id=>JSON.parse(localStorage.getItem('uselessless.v1')).tools[id]",id)

go('05.08')
tap('EXIF temizle')
for fmt,mime in [('JPEG','jpeg'),('PNG','png'),('WEBP','webp')]:
    ex=Image.Exif()
    ex[271]='Example'
    ex[272]='TestCam'
    ex[306]='2025:02:03 12:05:00'
    f=TiffImagePlugin.IFDRational
    ex[34853]={1:'N',2:(f(41),f(30),f(0)),3:'W',4:(f(70),f(15),f(0))}
    data=BytesIO()
    Image.new('RGB',(64,48),'#abcdef').save(data,format=fmt,exif=ex)
    field('input[type=file]').set_input_files(dict(name='sample.'+mime,mimeType='image/'+mime,buffer=data.getvalue()))
    wait()
    assert all(v in body() for v in ['41.50000, -70.25000','TestCam','2025:02:03']),body()
    with p.expect_download() as save:
        tap('EXIF temizle ve indir')
    with Image.open(save.value.path()) as img:
        assert not img.getexif() and img.size==(64,48)
    assert body().count('Kopyadan silindi')==3
    print(fmt,'OK')
tap('Düzenle')
wait()
assert '64×48' in body(),body()
go('13.07')
tap('CSV ↔ JSON')
src=field('textarea:not([readonly])')
dest=field('textarea[readonly]')
src.fill('ad;kod\n"İzmir; Ege";007\n"iki\nsatır";"a""b"')
data=json.loads(dest.input_value())
assert data==[{'ad':'İzmir; Ege','kod':'007'},{'ad':'iki\nsatır','kod':'a"b'}],data
tap('JSON → CSV')
src.fill(json.dumps(data))
assert '"İzmir; Ege";007' in dest.input_value()
field('select').select_option(',')
assert 'ad,kod' in dest.input_value()
src.fill('[{"a":1},{"b":2}]')
assert dest.input_value().splitlines()[0]=='a,b'
src.fill('x')
assert dest.input_value()==''
tap('CSV → JSON')
src.fill('a,a\n1,2')
assert not dest.input_value()
tap('İlk satır başlık')
assert json.loads(dest.input_value())==[['a','a'],['1','2']]
print('CSV JSON OK')
go('13.04')
field('input:visible').fill('Kontrol maddesi')
tap('Ekle')
tap('Alışveriş')
for item,n,unit in [('Un','1,5','kg'),('Süt','2','L')]:
    field('input:visible').fill(item)
    p.locator('#tool input:visible').nth(1).fill(n)
    field('select').select_option(unit)
    tap('Ürün ekle')
assert '1,5 kg' in body(),body()
field('.shop-item input').tap()
wait()
assert p.locator('.shop-item span').all_inner_texts()==['Süt','Un']
reload()
assert '1 ürün kaldı' in body(),body()
field('.shop-quick button').tap()
tap('Kontrol')
assert 'Kontrol maddesi' in body()
print('Shopping OK')
go('08.01')
field('textarea').fill('Çizim testi')
tap('Çizim')
pad=field('.sk-pad canvas')
def stroke():
    r=pad.bounding_box()
    p.mouse.move(r['x']+12,r['y']+12)
    p.mouse.down()
    p.mouse.move(r['x']+80,r['y']+80,steps=10)
    p.mouse.up()
    wait()
stroke()
tap('Silgi')
stroke()
assert len(store('08.01')['notes'][0]['ink'])==2
tap('Geri al')
reload()
assert len(store('08.01')['notes'][0]['ink'])==1
assert field('textarea').input_value()=='Çizim testi'
tap('Çizim')
assert pad.evaluate("c=>c.getContext('2d').getImageData(200,200,1,1).data[0]")<200
p.get_by_role('button',name='Yeni not').tap()
wait()
assert pad.evaluate("c=>c.getContext('2d').getImageData(200,200,1,1).data[0]")==248
p.get_by_role('radio',name='Metin',exact=True).tap(); wait()
assert not p.get_by_text('PNG indir',exact=True).is_visible()
print('Sketch OK')
for id in ['02.05','07.12','07.13','09.03','09.10','03.11']:
    go(id)
    field('button.mi').tap()
    wait()
    assert 'Ölçüm bilgisi' in p.locator('body').inner_text(),id
    print(id,'OK')
go('13.14')
tap('Birleştir')
doc=b.new_page()
doc.set_content('<p>Page</p>')
samples=[dict(name=str(n)+'.pdf',mimeType='application/pdf',buffer=doc.pdf(width=str(n)+'in',height='8in')) for n in (4,6)]
doc.close()
field('input[type=file]').set_input_files(samples)
wait()
p.locator('.pp-row').last.get_by_label('Yukarı').tap()
tap('Sayfalar')
tap('Birleştir')
assert p.locator('.pp-row b').all_text_contents()==['6.pdf','4.pdf']
with p.expect_download() as result:
    p.locator('button.primary').filter(has_text='Birleştir').last.tap()
data=result.value.path().read_bytes()
widths=p.evaluate("""async bytes=>{
 const {PdfDoc}=await import('./js/lib/pdf.js')
 const doc=await PdfDoc.open(Uint8Array.from(bytes).buffer)
 return doc.pages.map((_,i)=>Math.round(doc.pageSize(i).w))
}""",list(data))
assert widths==[432,288],widths
print('PDF order OK')
assert not errors,errors
b.close()
pw.stop()
