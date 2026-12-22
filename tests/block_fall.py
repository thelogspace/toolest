"""Track rendered block position across repeated touch releases."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
src=(root/'js/tools/arcade.js').read_text(encoding='utf8')
src=src.replace('piece(g, cur.k, cur.r,','window.positions.push([cur.y+slide-entry,entry,soft,by,s]); piece(g, cur.k, cur.r,')
p.route('**/js/tools/arcade.js*',lambda r:r.fulfill(body=src,content_type='application/javascript'))
p.add_init_script("window.positions=[]")
p.goto(url+'?tool=14.01#/t/14.01')
p.wait_for_timeout(700)
print(errors)
p.get_by_text('Başla',exact=True).last.tap()
p.wait_for_timeout(450)
key=p.locator('[aria-label="Hızlı in"]:visible')
assert key.count()==1 and not p.locator('[aria-label="Bırak"]').count()
box=key.bounding_box()
cdp=p.context.new_cdp_session(p)
for duration in [155,234,295]:
    cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=box['x']+10,y=box['y']+10)]))
    p.wait_for_timeout(duration)
    cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    p.wait_for_timeout(130)
a=p.evaluate('positions')
print(len(a),a[:1],a[-1:],errors)
assert not errors and a[0][1]>0 and a[-1][1]==0
assert sum(x[2] and not y[2] for x,y in zip(a,a[1:]))==3
assert all(x[0]<=y[0] for x,y in zip(a,a[1:]))
b.close()
pw.stop()
