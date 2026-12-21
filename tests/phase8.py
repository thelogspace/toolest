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
p.wait_for_timeout(500)
p.evaluate("""localStorage.setItem('uselessless.v1',JSON.stringify({layout:[[{id:'04.03'},{id:'13.14'}]]}))""")
p.reload()
p.wait_for_timeout(500)
def home(name):
    p.locator('.cf-name').filter(has_text=name).first.tap()
    p.wait_for_timeout(500)
def pin(name):
    p.locator('#tool .pill-btn').first.tap()
    p.get_by_text(name+' kartını ekle',exact=True).tap()
    p.wait_for_timeout(600)
home('Ticari hesaplayıcı')
tap('KDV')
pin('KDV')
tap('Yakıt')
pin('Yakıt')
p.go_back()
p.wait_for_timeout(500)
p.reload()
p.wait_for_timeout(600)
home('KDV')
assert 'KDV TUTARI' in body(),body()
print('KDV pin OK')
go('13.14')
img=dict(name='sample.png',mimeType='image/png',buffer=p.screenshot())
p.locator('#tool input[type=file]').last.set_input_files(img)
p.wait_for_timeout(600)
tap('Düzelt')
tap('Sayfa ekle')
tap('Birleştirmeye ekle')
p.wait_for_timeout(450)
assert 'tarama-' in body(),body()
tap('Görselden')
p.locator('#tool input[type=file]').first.set_input_files(img)
p.wait_for_timeout(500)
tap('Birleştirmeye ekle')
p.wait_for_timeout(500)
assert 'gorseller-' in body() and 'tarama-' in body(),body()
with p.expect_download() as download:
    p.locator('#tool button.btn').filter(has_text='Birleştir').last.click()
assert download.value.path().read_bytes().startswith(b'%PDF')
tap('Tara')
assert '1 sayfa' in body(),body()
print('PDF handoff OK')
go('08.02')
p.locator('.ta-in').fill('Bende kalsın')
go('08.01')
p.locator('.qn-area').fill('Deneme yazısı')
tap('Diğer')
p.get_by_text('Analiz',exact=True).last.tap()
p.wait_for_selector('.ta-in')
assert p.locator('.ta-in').input_value()=='Deneme yazısı'
go('08.02')
assert p.locator('.ta-in').input_value()=='Bende kalsın'
print('Temporary text handoff OK')
go('13.06')
p.locator('#tool textarea').first.fill('ad,puan\nAda,42')
tap('JSON’a çevir')
p.wait_for_selector('[aria-label="Dönüşüm sonucu"]')
assert 'Ada' in p.get_by_label('Dönüşüm sonucu').input_value()
tap('JSON → CSV')
p.get_by_label('Kaynak veri').fill('[{"ad":"Ece","puan":12}]')
tap('Tablo')
p.wait_for_selector('.csv td')
assert 'Ece' in body(),body()
print('CSV handoffs OK')
for width,height in [(320,568),(360,740)]:
 p.set_viewport_size(dict(width=width,height=height))
 for id,tabs in [('13.09',['']),('09.05',['Ay takvimi','Dolunay']),('12.01',['Yerçekimi']),('11.02',['Gezegenler','Koordinatlar']),('08.01',['']),('13.14',['','Görselden'])]:
  go(id)
  for tab in tabs:
     if tab:tap(tab)
     delta = p.locator('.tv-scroll').evaluate("s=>[s.scrollHeight-s.clientHeight,s.scrollWidth-s.clientWidth]")
     assert max(delta)<=2,(id,tab,width,delta)
     if tab=='Dolunay':
        tap('Sonraki')
        assert p.get_by_text('Önceki',exact=True).first.is_enabled()
print('Compact screens OK')
assert not errors,errors
b.close()
pw.stop()
