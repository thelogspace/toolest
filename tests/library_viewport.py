"""Dashboard navigation and search with resize, overlay and panned keyboards."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_selector('#dots i')
session=p.context.new_cdp_session(p)
def swipe(dx,dy):
    for i in range(6):
        session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',
            touchPoints=[dict(x=280+dx*i/5,y=230+dy*i/5)]))
        p.wait_for_timeout(24)
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    p.wait_for_timeout(450)

dots=p.locator('#dots i')
assert not p.locator('#dots b').count()
for i in range(dots.count()):
    dots.nth(i).tap()
    p.wait_for_timeout(500)
    if i==dots.count()-1:
        swipe(-240,0)
        assert not p.locator('.alib').count()
    swipe(0,245)
    assert p.locator('.alib').is_visible(),i
    p.evaluate('history.back()')
    p.wait_for_selector('.alib',state='detached')
p.locator('#libBtn').tap()
p.wait_for_timeout(400)
field=p.locator('.alib .lib-input')
assert field.evaluate('el=>el===document.activeElement')
def check(bottom):
    p.wait_for_timeout(150)
    r=p.locator('.alib .lib-search').bounding_box()
    print(bottom,r)
    assert 0<=bottom-r['y']-r['height']<=12 and r['width']>=320
check(740)
p.set_viewport_size(dict(width=360,height=410))
check(410)
def native(height):
    p.evaluate("h=>dispatchEvent(new CustomEvent('toolest-keyboard',{detail:h}))",height)
native(330)
check(410)
p.set_viewport_size(dict(width=360,height=740))
check(410)
native(0)
check(740)
p.evaluate("""()=>{const v=visualViewport;
Object.defineProperties(v,{height:{value:390},offsetTop:{value:40}});
v.dispatchEvent(new Event('resize'))}""")
field.fill('kronometre')
check(430)
assert p.locator('.alib .tile').first.is_visible()
assert not errors,errors
b.close()
pw.stop()
