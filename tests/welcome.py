from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
requests=[]
p.on('request',lambda req: requests.append(req.url) if not req.url.startswith(url) else None)
p.set_viewport_size(dict(width=320,height=568))
p.goto(url)
dialog=p.locator('.backup-welcome')
dialog.wait_for()
assert dialog.evaluate('e=>e.scrollHeight===e.clientHeight')
p.context.set_offline(True)
dialog.locator('.primary').tap()
assert 'İnternet bağlantısı yok' in dialog.inner_text()
dialog.locator('.ghost').tap()
dialog.wait_for(state='detached')
p.context.set_offline(False)
p.reload()
p.wait_for_timeout(650)
assert not dialog.count() and not requests
for dest in ['#/t/01.05','#/lib','']:
    p.evaluate('localStorage.clear()')
    p.goto(url+'?fresh='+str(len(dest))+dest)
    p.wait_for_timeout(760)
    if dest:
        assert not dialog.count()
    else:
        dialog.wait_for()
        p.go_back()
        dialog.wait_for(state='detached')
assert not errors,errors
print('First visit, offline, reload, shortcuts and Back OK')
b.close()
pw.stop()
