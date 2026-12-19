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
go('12.08')
wheel=p.locator('.cs-ctl .knob')
for w in [320,360,390,1366]:
    p.set_viewport_size(dict(width=w,height=740))
    p.wait_for_timeout(900)
    rect=wheel.evaluate('el=>({width:el.offsetWidth,height:el.offsetHeight})')
    print(w,rect['width'])
    assert rect['width']==rect['height'] and rect['width']==(144 if w==320 else 164)
    assert p.locator('.cs-ctl').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
wheel.focus()
p.keyboard.press('ArrowRight')
assert float(wheel.get_attribute('aria-valuenow')) > 0.2
p.set_viewport_size(dict(width=360,height=740))
go('04.06')
v=p.locator('#tool input').first
v.fill('2,5')
pair=p.locator('.unit-pair select')
pair.last.select_option('cm')
assert p.locator('.unit-result .ro-v').inner_text()=='250'
p.locator('.unit-pair button').tap()
assert p.locator('.unit-result .ro-v').inner_text()=='0,025'
p.locator('#tool select').first.select_option('Sıcaklık')
v.fill('100')
assert p.locator('.unit-result .ro-v').inner_text()=='212'
p.locator('.tv-share').tap()
add=p.get_by_text('Hızlı Nota ekle',exact=True)
add.tap()
p.wait_for_timeout(600)
assert '100 °C' in p.locator('.share .sh-text').inner_text()
go('08.01')
assert '212' in p.locator('.qn-area').input_value()
go('04.07')
fields=p.locator('#tool input')
fields.first.fill('0')
assert 'sıfır olamaz' in body()
fields.first.press('Enter')
assert fields.nth(1).evaluate('e=>document.activeElement===e')
go('04.08')
fields.nth(1).fill('0')
assert 'Payda sıfır' in body()
assert p.locator('#tool .stat-v').all_inner_texts()==['—','—']
print('Calculations OK')
go('04.03')
tap('KDV')
amount=p.locator('#tool input:visible').first
amount.fill('100')
assert p.locator('#tool .ro-v:visible').inner_text()!='—'
amount.fill('')
assert p.locator('#tool .ro-v:visible').inner_text()=='—'
assert all(x=='—' for x in p.locator('#tool .stat-v:visible').all_inner_texts())
assert not errors,errors
print('KDV OK')
b.close()
pw.stop()
