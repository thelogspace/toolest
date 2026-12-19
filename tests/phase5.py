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

def fits():
    p.wait_for_timeout(450)
    delta=p.locator('#tool .tv-scroll').evaluate("s=>[s.scrollHeight-s.clientHeight,s.scrollWidth-s.clientWidth]")
    assert max(delta)<=1,(p.url,p.viewport_size,delta)
    assert not errors,errors

go('02.03')
p.evaluate("""window.emit=(beta,gamma)=>window.dispatchEvent(
    new DeviceOrientationEvent('deviceorientation',{alpha:0,beta,gamma}));emit(2,4)""")
for w,h in [(360,740),(390,844),(740,360),(1366,768),(320,568)]:
    p.set_viewport_size(dict(width=w,height=h))
    fits()
    assert p.locator('.lv-inst').bounding_box()['width']>=145
    assert p.locator('.lv-actions button').evaluate_all("bs=>bs.every(b=>b.offsetHeight>=44)")
value=p.locator('.lv-big')
assert '4,5' in value.text_content()
tap('Tut')
p.evaluate('emit(1,1)')
fits()
assert '4,5' in value.text_content()
tap('Bırak')
fits()
assert '4,5' not in value.text_content()
tap('Referans al')
fits()
assert '0,0' in value.text_content()
tap('Referansı kaldır')
tap('Ayarlar')
p.locator('.sheet').get_by_text('mm/m',exact=True).tap()
p.go_back()
p.wait_for_timeout(750)
assert 'mm/m' in value.text_content()
fits()
p.evaluate('emit(85,0)')
p.wait_for_timeout(950)
assert p.locator('.lv-edge').is_visible()
fits()
tap('Kalibre et')
fits()
tap('Ölç')
tap('Vazgeç')
p.wait_for_timeout(1200)
assert p.locator('.lv-cal').is_hidden()
fits()
print('Level OK')
p.set_viewport_size(dict(width=360,height=740))
for tool in ['01.12','03.03','04.06','06.09','07.12','09.03','09.05','12.03','13.07']:
    go(tool)
    fits()
    if tool=='04.06':
        p.locator('details summary').tap()
        assert p.locator('.unit-row').first.is_visible()
        p.locator('details summary').tap()
        fits()
    if tool=='01.12':
        tap('Damga → tarih')
        assert p.locator('#tool input[inputmode=numeric]:visible').count()==1
        tap('Tarih → damga')
        assert p.locator('input[type=datetime-local]').is_visible()
go('12.08')
tap('Işık yılı')
fits()
p.locator('#tool select').first.select_option('kpc')
assert p.locator('.unit-row').first.is_visible()
assert not errors,errors
print('Compact views OK')
b.close()
pw.stop()
