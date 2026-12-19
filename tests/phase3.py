"""Toolest feature tests. Run from repository root with Playwright and installed Chrome."""
from pathlib import Path
import json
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

p.add_init_script("""const put=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v) {
 if(window.full && k==='uselessless.v1')throw new DOMException('Full','QuotaExceededError');
 return put.call(this,k,v)
};
Object.defineProperty(navigator,'clipboard',{value:undefined})""")
go('08.01')
ta=p.locator('#tool textarea').first
ta.fill('İş görüşmesi')
p.locator('.qn-bar button').last.tap()
ta.fill('Diğer not')
p.locator('.qn-t').tap()
q=p.locator('.notes-list input')
q.fill('gorusme')
p.locator('.notes-list .set-link').tap()
p.wait_for_timeout(800)
assert ta.input_value()=='İş görüşmesi'
tap('Kopyala')
assert p.locator('.manual-copy textarea').input_value()=='İş görüşmesi'
p.keyboard.press('Escape')
p.evaluate('window.full=true')
ta.fill('Kaydedilmeyen not')
p.locator('.save-alert').tap()
with p.expect_download() as event:
    p.locator('.recovery').get_by_text('Verilerle birlikte yedek indir').tap()
data=json.loads(event.value.path().read_text('utf8'))
assert any(n['text']=='Kaydedilmeyen not' for n in data['tools']['08.01']['notes'])
p.evaluate('window.full=false')
p.locator('.recovery .primary').tap()
p.wait_for_timeout(800)
assert p.locator('.save-alert').is_hidden()
p.reload()
p.wait_for_timeout(850)
assert ta.input_value()=='Kaydedilmeyen not'
print('Recovery OK')
assert not errors,errors
p.goto(url+'?startup')
p.wait_for_timeout(700)
p.evaluate("localStorage.setItem('uselessless.v1','{broken')")
p.reload()
p.wait_for_timeout(850)
assert p.locator('.save-alert').is_visible()
assert p.evaluate("localStorage.getItem('uselessless.v1')")=='{broken'
assert not errors, errors
print('Unreadable record preserved')
b.close()
pw.stop()
