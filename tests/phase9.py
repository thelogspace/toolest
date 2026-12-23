"""Toolest feature tests. Run from repository root with Playwright and installed Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path.cwd()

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
    assert not errors,errors
def tap(label):
    p.locator('#tool').get_by_text(label,exact=True).first.tap()
    p.wait_for_timeout(200)
def body():return p.locator('#tool').inner_text()

p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_timeout(600)
p.locator('#templatesBtn').tap()
p.locator('.board-rename').first.tap()
p.get_by_label('Pano adı').fill('Ev')
p.get_by_text('Kaydet',exact=True).first.tap()
assert 'Ev' in p.locator('.board-select').first.inner_text()
p.go_back()
p.wait_for_timeout(350)
p.evaluate("""let v=JSON.parse(localStorage['uselessless.v1']);v.layout=[[{id:'01.02'},{id:'13.04'}]];localStorage['uselessless.v1']=JSON.stringify(v)""")
p.reload()
p.wait_for_timeout(600)
def home(name):
    p.locator('.cf-name').filter(has_text=name).first.tap()
    p.wait_for_timeout(450)
def personal(name,minutes=None):
    p.locator('#tool .pill-btn').first.tap()
    p.get_by_text('Mevcut değerlerle kaydet' if not minutes else 'Kişisel kart oluştur',exact=True).tap()
    p.get_by_label('Kart adı',exact=True).fill(name)
    if minutes:p.get_by_label('Dakika',exact=True).last.fill(minutes)
    p.get_by_text('Kartı kaydet',exact=True).tap()
    p.wait_for_timeout(550)
home('Geri sayım')
personal('Odak','25')
personal('Mola','5')
p.go_back()
p.wait_for_timeout(550)
home('Odak')
tap('Başlat')
p.go_back()
p.wait_for_timeout(600)
home('Mola')
tap('Başlat')
p.go_back()
p.wait_for_timeout(600)
timers=p.evaluate("""Object.entries(JSON.parse(localStorage['uselessless.v1']).tools).filter(([k])=>k.includes('@'))""")
assert sorted(t['timer']['total'] for k,t in timers if t['timer']['running'])==[300000,1500000]
home('Kısa kontrol')
personal('Ev işleri')
personal('İş listem')
p.go_back()
p.wait_for_timeout(600)
home('Ev işleri')
p.get_by_placeholder('Ekle ve Enter’a bas').fill('Mutfak')
tap('Ekle')
p.go_back()
p.wait_for_timeout(600)
home('İş listem')
assert 'Mutfak' not in body()
p.go_back()
p.wait_for_timeout(500)
p.reload()
p.wait_for_timeout(600)
home('Ev işleri')
assert 'Mutfak' in body()
assert p.evaluate("""async()=>{
 const {store}=await import('/js/store.js');
 const state=store.exportState(true);
 const plan=store.checkBackup(state);
 return plan.boards.boardNames[0]==='Ev' && plan.layout.flat().filter(x=>x?.instance).length===4 && Object.keys(plan.tools).filter(x=>x.includes('@')).length===4;
}""")
print('Personal cards OK')
p.goto(url)
assert p.evaluate("""async()=>{
const {TOOLS,search,tabFor}=await import('/js/registry.js');
const tools=new Set(TOOLS.map(t=>t.id));
return ['İki tarih arasında kaç gün var?','%20 indirim ne kadar?','Fotoğrafın konumunu sil','1/100 çizim ölçeği','Resimleri PDF yap','10 kişiyi iki takıma ayır'].map(q=>{
const id=search(q,tools)[0].id;return [id,tabFor(id,q)]});
}""")==[['01.08',None],['04.03','disc'],['05.08','exif'],['04.13','scale'],['13.14','img'],['06.03','teams']]
go('04.03/kdv')
assert 'KDV TUTARI' in body()
tap('Yakıt')
assert p.url.endswith('/fuel'),p.url
go('03.11')
for _ in range(4):
 p.locator('.tapbig').first.tap()
 p.wait_for_timeout(250)
p.locator('.mi').tap()
p.get_by_text('Özeti kaydet',exact=True).tap()
with p.expect_download() as d:p.get_by_text('CSV indir',exact=True).first.tap()
assert 'BPM' in d.value.path().read_text(encoding='utf8')
go('12.09/cal')
p.locator('.ac-row .ghost-btn').first.tap()
p.wait_for_timeout(800)
assert p.url.endswith('/01.10') and p.get_by_placeholder('Örn. Doğum günü').input_value()
print('Search, links, measurement and calendar OK')
go('04.13/mass')
tap('Malzeme listesi')
for _ in range(10):p.get_by_text('Bu profili ekle',exact=True).first.click()
assert '10 kalem' in p.locator('body').inner_text()
with p.expect_download() as d:p.get_by_text('CSV indir',exact=True).first.click()
assert len(d.value.path().read_text(encoding='utf-8-sig').splitlines())==12
print('10 profiles exported')
for label,selector in [('Renk paleti çıkar','.pal .swatch'),('PDF oluştur','.pp-th')]:
 p.goto(url+'?test='+selector+'#/t/05.08/edit'); p.wait_for_timeout(650)
 img=dict(name='sample.png',mimeType='image/png',buffer=p.screenshot())
 p.locator('#tool input[type=file]').first.set_input_files(img)
 p.wait_for_timeout(750)
 tap('Aktar')
 p.get_by_text(label,exact=True).last.tap()
 p.wait_for_timeout(1000)
 assert p.locator(selector).count()
 if label=='Renk paleti çıkar':
    tap('Paletler')
    p.get_by_text('Paleti kaydet',exact=True).tap()
    assert 'Palet 1' in p.locator('body').inner_text()
go('13.14/join')
assert 'PDF ekle' in body()
doc=b.new_page()
doc.set_content('<p>Example page</p>')
file=dict(name='A.pdf',mimeType='application/pdf',buffer=doc.pdf())
doc.close()
p.locator('#tool input[type=file]').first.set_input_files([file,file])
p.wait_for_timeout(550)
assert len(p.locator('.pp-row b').all_text_contents())==2
p.evaluate("""()=>{
 const edge=document.querySelector('.tv-edge');
 for(const [type,x] of [['pointerdown',5],['pointermove',205],['pointerup',225]])
   edge.dispatchEvent(new PointerEvent(type,{pointerId:41,pointerType:'touch',clientX:x,clientY:210,bubbles:true}));
}""")
p.get_by_text('Düzenlemeye dön',exact=True).tap()
p.wait_for_timeout(350)
assert 'A.pdf' in body() and p.locator('#tool.settled').is_visible()
tap('Proje')
p.get_by_text('Taslağı kaydet',exact=True).tap()
p.wait_for_timeout(700)
p.reload()
p.wait_for_timeout(600)
tap('Proje')
p.get_by_text('Taslağı aç',exact=True).tap()
p.wait_for_timeout(800)
assert len(p.locator('.pp-row b').all_text_contents())==2

p.context.grant_permissions(['microphone'])
go('03.06')
tap('Kaydı başlat')
p.wait_for_timeout(1200)
tap('Durdur')
p.get_by_label('Kaydı analiz et').first.click()
p.wait_for_timeout(800)
assert 'dBFS' in p.locator('body').inner_text()
go('03.03')
p.locator('details summary').first.tap()
tap('Analizörde referans al')
p.wait_for_timeout(700)
assert p.url.endswith('/03.02/spec')
tap('Mikrofonu aç')
p.wait_for_timeout(900)
assert 'HEDEF' in body().upper()
assert not errors,errors
print('Image transfers, PDF recovery and audio OK')
b.close()
pw.stop()
