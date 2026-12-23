from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_timeout(850)
def tap(t):
 p.get_by_text(t,exact=True).filter(visible=True).first.tap(timeout=4000)
 p.wait_for_timeout(520)
p.evaluate("""async()=>{
 const m=await import('./js/store.js');m.store.tool('08.01').set('example','test-local-only');m.flush();
 localStorage.setItem('other-app','keep');m.store.snapshot();
 await new Promise(resolve=>{const r=indexedDB.open('toolest-pdf',1);r.onsuccess=()=>{r.result.close();resolve()}})
}""")
p.locator('#setBtn').tap()
p.wait_for_timeout(550)
p.locator('.settings-nav [data-v=data]').tap()
tap('Cihaz verilerini sil')
hold=p.locator('.hold').last
hold.tap()
p.wait_for_timeout(350)
assert not p.locator('dialog[open]').count()
def press():
 hold.scroll_into_view_if_needed()
 r=hold.bounding_box()
 p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
 p.mouse.down()
 p.wait_for_timeout(2200)
 p.mouse.up()
press()
tap('Vazgeç')
assert 'test-local-only' in p.evaluate("localStorage.getItem('uselessless.v1')")
press()
tap('Evet, cihazdan sil')
p.wait_for_timeout(600)
assert p.evaluate("""async()=>localStorage.getItem('other-app')==='keep'&&!localStorage.getItem('uselessless.v1.undo')&&!(localStorage.getItem('uselessless.v1')||'').includes('test-local-only')&&!(await indexedDB.databases()).some(d=>d.name==='toolest-pdf')""")
print('Reset OK',errors)
assert not errors,errors
b.close()
pw.stop()
