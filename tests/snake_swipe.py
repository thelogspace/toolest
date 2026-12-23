"""Check single-finger direction changes on the actual snake canvas."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
src=(root/'js/tools/arcade.js').read_text(encoding='utf8')
src=src.replace('let swipe = null;', 'window.heading=()=>[dir,q,state]; let swipe = null;')
p.route('**/js/tools/arcade.js*',lambda r:r.fulfill(body=src,content_type='application/javascript'))
session=p.context.new_cdp_session(p)
def swipe(dx,dy):
    for i in range(3):
        session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',
            touchPoints=[dict(x=x+i*dx/2,y=y+i*dy/2)]))
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
for w,h in [(360,740),(740,360)]:
    p.set_viewport_size(dict(width=w,height=h))
    p.goto(url+'?tool=14.02#/t/14.02')
    p.get_by_text('Başla',exact=True).last.tap()
    assert not p.locator('.ga-dock,.ga-side').count()
    r=p.locator('.ga-card canvas').first.bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    swipe(0,0)
    swipe(1,-5)
    swipe(8,-8)
    swipe(-45,2)
    assert p.evaluate('heading()')==[[1,0],[],'play']
    for dx,dy in [(0,-1),(-1,0),(0,1),(1,0)]:
        swipe(dx*8,dy*8)
        p.wait_for_function('d=>heading()[0].join()==d.join()',arg=[dx,dy])
        swipe(-dx*45,-dy*45)
        assert p.evaluate('heading()')==[[dx,dy],[],'play']
    print(w,h,'swipes OK')
assert not errors,errors
b.close()
pw.stop()
