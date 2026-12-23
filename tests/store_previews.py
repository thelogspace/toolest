"""Generate Turkish UI previews, using simulated mobile Chrome, not device screenshots."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.close()
p=b.new_page(service_workers='block',is_mobile=True,has_touch=True,viewport={'width':390,'height':844},device_scale_factor=3,reduced_motion='reduce',locale='tr-TR')
p.route('**/*',local)
p.on('pageerror',lambda e:errors.append(str(e)))
dest=Path('mobile/previews')
dest.mkdir(exist_ok=True)
for name,id in [('pano',''),('saat','01.05'),('kosmos','12.01/atlas'),('renk','05.01')]:
    p.goto(url+'?preview='+name+('#/t/'+id if id else ''))
    if not id: p.locator('.backup-welcome .ghost').tap()
    p.wait_for_timeout(1100)
    assert not errors,errors
    if id: assert p.locator('#tool .tool-body > *').count()
    p.screenshot(path=dest/(name+'.png'))
b.close()
pw.stop()
