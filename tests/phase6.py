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

# Wall time is deterministic. Timers and animation frames still run normally.
p.add_init_script("""{
  const RealDate = Date;
  window.fakeNow = new RealDate(2026,11,19,23,59,59).getTime();
  window.Date = class extends RealDate {
    constructor(...args){super(...(args.length ? args : [window.fakeNow]))}
    static now(){return window.fakeNow}
  };
  window.moves = [];
  window.starts = [];
  window.angles = [];
  const rotate = CanvasRenderingContext2D.prototype.rotate;
  CanvasRenderingContext2D.prototype.rotate = function(a) {
    if(this.canvas.closest('#tool')) angles.push(a);
    return rotate.call(this,a);
  };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function(...args) {
    window.moves.push(this.getAttribute('class') || this.parentElement?.className);
    if (this.matches('.hh,.mm,.ss')) starts.push(args[0][0].transform);
    if (this.closest('.flap')) starts.push(this.parentElement.children[2].textContent);
    return animate.apply(this,args);
  };
  localStorage.setItem('uselessless.v1',JSON.stringify({layout:[[
    {id:'01.05'},{id:'01.06'},{id:'01.06',size:'w'},
    {id:'04.01'},{id:'05.04'},{id:'01.02'},{id:'08.01'}]]}));
}""")

def digits(selector):
    return p.locator(selector+' .flap').evaluate_all("""cells => cells.map(cell=>{
      const [up,down] = cell.children;
      return up.textContent === down.textContent ? up.textContent : '?';
    }).join('')""")

p.goto(url)
p.wait_for_timeout(900)
assert digits('.size-s .cf-flaps')=='2359'
assert digits('.size-w .cf-flaps')=='235959'
assert not p.evaluate("moves.includes('hh') || moves.includes('flap')")
print('Reduced motion OK')
p.emulate_media(reduced_motion='no-preference')
p.reload()
p.wait_for_timeout(1450)
assert p.evaluate("['hh','mm','ss','flap','cb-bob'].every(x=>moves.includes(x))")
assert digits('.size-w .cf-flaps')=='235959'
assert p.evaluate("starts.filter(x=>x==='rotate(0deg)').length===3 && starts.filter(x=>x.length===1)[0]==='0'")
assert p.evaluate("""async()=> {
  const {claimEntrance}=await import('/js/entrance.js');
  return [0,10000,29999,30000].map(t=>claimEntrance('test',t));
}""")==[True,False,False,True]
for first in (True,False):
    p.evaluate('angles.length=0')
    p.locator('.cf-clock').first.tap()
    p.wait_for_timeout(1250)
    angles=p.evaluate('angles')
    assert angles and (angles[:6]==[0]*6)==first and all(angles[-6:])
    p.go_back()
    p.wait_for_timeout(800)
    p.evaluate('moves.length=0')
    p.locator('.size-s .cf-flaps').first.tap()
    p.wait_for_timeout(1100)
    assert p.evaluate("moves.includes('flap')")==first
    assert digits('.flipclock')=='235959'
    p.go_back()
    p.wait_for_timeout(800)
p.reload()
p.wait_for_timeout(1400)
assert p.evaluate("moves.includes('hh') && moves.includes('flap')")
print('Zero start, cooldown and reload OK')
p.evaluate('fakeNow += 1000')
p.wait_for_timeout(1550)
assert digits('.size-w .cf-flaps')=='000000'
assert digits('.size-s .cf-flaps')=='0000'
assert p.locator('.cf-clock .mm').evaluate('hand=>hand.style.transform')=='rotate(0deg)'
print('Clock previews and midnight OK')
p.locator('.cf-clock').first.tap()
p.wait_for_timeout(1200)
assert '00:00:00' in p.locator('#tool').inner_text()
p.go_back()
p.wait_for_timeout(900)
p.locator('.size-s .cf-flaps').first.tap()
p.wait_for_timeout(1350)
assert digits('.flipclock')=='000000'
assert p.locator('#tool .pill-btn').first.inner_text()=='Kart ayarları'
tap('Saniye')
p.wait_for_timeout(500)
assert len(digits('.flipclock'))==4
tap('24 saat')
p.wait_for_timeout(500)
assert digits('.flipclock')=='1200'
for w,h in [(320,568),(390,844),(1366,768)]:
    p.set_viewport_size(dict(width=w,height=h))
    p.wait_for_timeout(450)
    assert p.locator('.tv-scroll').evaluate('s=>s.scrollWidth<=s.clientWidth+1')
assert not errors,errors
print('Tool clocks and settings OK')
b.close()
pw.stop()
