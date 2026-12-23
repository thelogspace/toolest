from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
for width,height in [(360,640),(390,844)]:
 p.set_viewport_size(dict(width=width,height=height))
 for id in ['14.0'+str(i) for i in range(1,7)]+['06.03','06.01']:
    p.goto(url+'?tool='+id+'#/t/'+id)
    p.wait_for_selector('.tool-body .cv-wrap')
    p.wait_for_timeout(450)
    size=p.evaluate("""()=>{const el=document.querySelector('.tool-body .cv-wrap'),q=document.querySelector('.tv-scroll');return [el.clientWidth,el.clientHeight,q.scrollHeight-q.clientHeight]}""")
    if id.startswith('14'):
        assert size[0]>=width-20 and size[1]>=height-152 and size[2]<=1,(id,size)
    elif id=='06.03':
        assert p.locator('.wh-cv canvas').evaluate('c=>c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data[3]>0')
    else:
        assert p.locator('.dice-card .btn').count()==0
        assert p.locator('.tap-tip').count()==(1 if width==360 else 0)
        p.locator('.dice-card canvas').tap()
        p.wait_for_timeout(340)
        assert 'Son atışlar' in p.locator('.roll-history').inner_text()
 print(width,'OK')
assert not errors,errors
b.close()
pw.stop()
