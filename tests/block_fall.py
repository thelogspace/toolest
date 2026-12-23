"""Track rendered block position across speed changes and one-finger gestures."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
src=(root/'js/tools/arcade.js').read_text(encoding='utf8')
src=src.replace('piece(g, cur.k, cur.r,','window.positions.push([cur.y+slide,ms,soft,press,impact,cur.x,cur.r,[cur.k,...queue],L.s]); piece(g, cur.k, cur.r,')
p.route('**/js/tools/arcade.js*',lambda r:r.fulfill(body=src,content_type='application/javascript'))
p.add_init_script("window.positions=[]")
p.emulate_media(reduced_motion='no-preference')
p.goto(url+'?tool=14.01#/t/14.01')
p.wait_for_timeout(700)
print(errors)
p.get_by_text('Başla',exact=True).last.tap()
p.wait_for_timeout(2800)
start=p.evaluate('positions')
assert start[-1][1]-start[0][1]>2500
for x,y in zip(start,start[1:]):
    assert abs((y[0]-x[0])-(y[1]-x[1])/850)<1e-6, (x,y)
assert not p.locator('.ga-side,.ga-dock').count()
for duration in [155,234,295]:
    p.keyboard.down('ArrowDown')
    p.wait_for_timeout(duration)
    p.keyboard.up('ArrowDown')
    p.wait_for_timeout(130)
a=p.evaluate('positions')
print(len(a),a[:1],a[-1:],errors)
assert not errors
assert sum(x[2] and not y[2] for x,y in zip(a,a[1:]))==3
assert all(x[0]<=y[0] for x,y in zip(a,a[1:]))
p.keyboard.down('ArrowDown')
p.wait_for_function('positions.some(r=>r[3]>0)')
p.keyboard.up('ArrowDown')
p.wait_for_timeout(260)
press=p.evaluate('positions.map(r=>r[3])')
assert .06 < max(press) < .1 and press[-1]==0
assert sum(x==0 and y>0 for x,y in zip(press,press[1:]))==1
p.wait_for_timeout(400)
cdp=p.context.new_cdp_session(p)
def gesture(dx,dy):
    box=p.locator('.ga-card canvas').first.bounding_box()
    x,y=box['x']+box['width']*.45,box['y']+box['height']*.5
    def send(kind,x,y):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y)]))
    send('touchStart',x,y)
    if dx or dy: send('touchMove',x+dx,y+dy)
    cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    p.wait_for_timeout(80)

def last(): return p.evaluate('positions.at(-1)')
gesture(0,0)
assert last()[6]==1,last()
before=last()
gesture(before[8]*1.3,0)
assert last()[5]==before[5]+1
gesture(-before[8]*1.3, before[8]*.4)
assert last()[5]==before[5]
order=last()[7]
gesture(0,-before[8]*3)
for key in ('c','Shift'):
    p.keyboard.press(key)
    p.wait_for_timeout(50)
    assert last()[7]==order
column=last()[5]
mark=p.evaluate('positions.length')
gesture(35,90)
assert all(row[5]==column for row in p.evaluate(f'positions.slice({mark})'))
p.wait_for_function('positions.some(r=>r[4]>0)')
assert last()[7][:3]==order[1:4]
assert not errors,errors
print('Constant speed, touch releases, landing and hard drop OK')
b.close()
pw.stop()
