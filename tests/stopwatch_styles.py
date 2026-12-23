from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.set_viewport_size(dict(width=320,height=568))
p.goto(url+'#/t/01.01')
p.wait_for_timeout(800)
def tap(t):
    p.get_by_text(t,exact=True).filter(visible=True).first.tap()
    p.wait_for_timeout(250)
dial=p.locator('.sw-dial')
position=dial.bounding_box()
assert p.locator('.sw-history').is_visible() and not p.locator('.sw-history').inner_text().strip()
tap('Başlat')
for i,name in enumerate(['Fildişi','Sade','Spor']):
    tap(name)
    tap('Tur')
    assert p.locator('.sw-li').count()==i+1
    assert dial.bounding_box()==position
    assert p.locator('.tv-scroll').evaluate('e=>e.scrollHeight<=e.clientHeight')
    assert p.locator('.sw-history').evaluate('e=>e.scrollWidth<=e.clientWidth')
tap('Durdur')
p.reload()
p.wait_for_timeout(700)
assert p.locator('.sw-dial').get_attribute('data-style')=='sport'
assert p.locator('.sw-li').count()==3
p.emulate_media(reduced_motion='no-preference')
p.goto(url+'#/t/06.01')
p.wait_for_timeout(800)
tap('Yazı tura')
for i in range(3):
    p.locator('.coin-stage').tap()
    p.wait_for_timeout(1200)
    result=p.locator('.coin-card .ro-v').inner_text()
    assert result in ['YAZI','TURA']
    assert (result=='TURA')==p.locator('.coin').evaluate("e=>e.style.transform==='rotateX(180deg)'")
assert not errors,errors
print('Stopwatch themes and animated coin OK')
b.close()
pw.stop()
