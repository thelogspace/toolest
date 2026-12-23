"""Check the position of each navigation button after switching panes."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
for width,height in [(360,640),(390,844)]:
    p.set_viewport_size(dict(width=width,height=height))
    import re
    ids=re.findall(r"^  '(\d+\.\d+)'",Path('js/tools/hubs.js').read_text(encoding='utf8'),re.M)+['13.04','13.07']
    for tid in ids+['01.01','04.03','01.12','01.05','08.01','03.02','07.13','04.07','04.10','04.12','02.10','02.01']:
     p.goto(url+'?tool='+tid+'#/t/'+tid)
     p.wait_for_timeout(650)
     tabs=p.locator('.tool-body > .hub-bar, .tool-body > .card:has(.biz-tabs)').first.locator(':scope > .seg button,:scope > .hub-chips button')
     n=tabs.count()
     assert n,tid
     def bounds(): return tabs.evaluate_all("bs=>bs.map(b=>{let r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)})")
     base=bounds()
     for i in range(n):
        tabs.nth(i).evaluate('b=>b.click()')
        p.wait_for_timeout(220)
        assert bounds()==base,(tid,i,base,bounds())
    assert not errors,errors
    print("Tabs OK")
b.close()
pw.stop()
