"""Check stable card positions and number results on small screens."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
def go(t):
    p.goto(url+'?tool='+t+'#/t/'+t)
    p.wait_for_timeout(720)
def tap(t):
    p.get_by_text(t,exact=True).filter(visible=True).first.tap(timeout=2500)
    p.wait_for_timeout(530)
def rects():
    return p.locator('.tool-body > .card:visible, .tool-dock:visible').evaluate_all('els=>els.map(e=>[e.offsetTop,e.offsetHeight])')
for w,h in [(320,568),(360,640),(390,844)]:
    p.set_viewport_size(dict(width=w,height=h))
    go('06.01')
    tap('Yazı tura')
    initial=rects()
    assert not p.locator('.coin-card .seg').count()
    for t in range(3):
        p.locator('.coin-stage').tap()
        p.wait_for_timeout(300)
        assert rects()==initial,(t,initial,rects())
    tap('Sayı')
    initial=rects()
    for n in [1,100]:
        p.locator('.tool-body input').nth(2).fill(str(n))
        tap('Üret')
        assert rects()==initial,(w,n,initial,rects())
        assert len(p.locator('.num-card .lot').inner_text().split(','))==n
    go('06.11')
    initial=rects()
    tap('✊')
    p.wait_for_timeout(800)
    assert rects()==initial,(w,initial,rects())
    print(w,'OK')
assert not errors,errors
b.close()
pw.stop()
