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

def layout():
    return p.evaluate("JSON.parse(localStorage.getItem('uselessless.v1')).layout")

def press(selector):
    p.locator(selector).first.tap()
    p.wait_for_timeout(650)

p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_timeout(900)
assert not p.locator('.guide').count()
initial = layout()
assert initial[0][0] == {'id':'01.05','size':'w'}
for width,height in [(320,568),(390,844),(1366,768),(360,740)]:
    p.set_viewport_size(dict(width=width,height=height))
    p.wait_for_timeout(350)
    assert p.evaluate("""() => ['.home-head','.home-foot','#stage'].every(s=>{
        const r=document.querySelector(s).getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
    })""")
print('Home OK')
press('#setBtn')
p.locator('.settings-nav [data-v=help]').tap()
p.get_by_text('Rehberi göster',exact=True).tap()
p.wait_for_timeout(750)
press('.guide .primary')
assert 'Ekranını kendin düzenle' in p.locator('.guide').inner_text()
p.go_back()
p.wait_for_timeout(600)
assert not p.locator('.guide').count()
print('Guide OK')
press('#templatesBtn')
assert p.locator('.templates .set-link').count()==7
press('.templates .set-link:last-child')
assert len(layout())==1
press('.toast-act')
assert layout()==initial
print('Template undo OK')
press('#editBtn')
press('.block:visible')
assert p.locator('.move-map button').first.is_disabled()
press('.move-map button:nth-child(2)')
assert layout()[0][0]['id']=='04.01'
press('.ed-pages button:last-child')
press('.move-map button:first-child')
assert layout()[-1][0]['id']=='01.05'
press('.editor .sheet-head button')
press('#cancelEdit')
assert layout()==initial
print('Swap, move and cancel OK')
press('#editBtn')
press('#addCube')
assert 'null' not in p.locator('.sheet-body').inner_text()
p.locator('.lib-input:visible').fill('metin analizörü')
press('.tile[data-id="08.02"] .tile-cube')
press('#doneBtn')
saved=layout()
assert any(e and e['id']=='08.02' for pg in saved for e in pg)
p.reload()
p.wait_for_timeout(800)
assert layout()==saved
print('Pin and persistence OK')
press('#libBtn')
query=p.locator('.lib-input:visible')
assert query.evaluate('el=>el===document.activeElement')
query.fill('pdf birlesttir')
p.keyboard.press('Enter')
p.wait_for_timeout(350)
assert query.evaluate('el=>el===document.activeElement')
query.fill('iki pdf dosyasını birleştir')
p.keyboard.press('Enter')
p.wait_for_timeout(900)
assert 'PDF’leri birleştir' in p.locator('#tool').inner_text()
print('Search OK')
p.goto(url+'?previews')
p.wait_for_timeout(850)
p.evaluate("""() => {
const v=JSON.parse(localStorage.getItem('uselessless.v1'))
v.layout=[['01.10','13.05','03.11','01.11','08.02','05.04','08.01','03.02'].map(id=>({id}))]
v.tools['08.02']={text:'Merhaba Toolest'}
v.tools['03.11']={lastBpm:'97,2'}
v.tools['01.10']={events:[{name:'<b>Deneme</b>',at:Date.now()+90000000}]}
v.settings.theme='light'
localStorage.setItem('uselessless.v1',JSON.stringify(v))
}""")
p.reload()
p.wait_for_timeout(900)
previews = p.locator('.cf-preview').all_inner_texts()
assert '<b>Deneme</b>' in previews[0] and '97,2' in previews[2]
assert '8 tur' in previews[3] and previews[4].startswith('2')
assert 'Mikrofon kapalı' in previews[-1]
print('Saved previews OK')
assert not errors,errors
b.close()
pw.stop()
