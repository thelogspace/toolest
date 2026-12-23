"""Recover individual tools from a file that exceeds the normal import limit."""
import json
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.wait_for_timeout(650)
data=p.evaluate("""async()=>{
 const {store}=await import('./js/store.js');
 store.tool('08.01').set('example','before');
 store.tool('13.04').set('example','untouched');
 store.renameBoard(0,'Local');
 return store.exportState(true,'1.1.003')
}""")
data['boardNames'][0]='Imported'
data['tools']={'08.01':{'example':'after'},'13.04':{'example':'a'*5300000}}
p.locator('#setBtn').tap()
p.locator('.settings-nav [data-v=data]').tap()
p.get_by_text('Yerel yedek',exact=True).tap()
with p.expect_file_chooser() as c:
 p.get_by_text('İçe aktar',exact=True).tap()
c.value.set_files(dict(name='large.json',mimeType='application/json',buffer=json.dumps(data).encode()))
panel=p.locator('.recovery-parts')
panel.wait_for()
with p.expect_download() as d:
 panel.get_by_text('Panoları ve ayarları kaydet',exact=False).tap()
layout=json.loads(d.value.path().read_text(encoding='utf8'))
assert 'tools' not in layout and layout['boardNames'][0]=='Imported'
panel.locator('.switch').last.tap()
with p.expect_download() as d:
 panel.get_by_text('Seçilenleri kaydet').tap()
small=d.value.path().read_bytes()
assert list(json.loads(small)['tools'])==['08.01']
panel.locator('.settings-back').tap()
p.wait_for_timeout(480)
with p.expect_file_chooser() as c:
 p.get_by_text('İçe aktar',exact=True).tap()
c.value.set_files(dict(name='small.json',mimeType='application/json',buffer=small))
p.locator('.bk-preview .primary').tap()
p.wait_for_timeout(650)
assert p.evaluate("""async()=>{
 const {store}=await import('./js/store.js');
 const check=()=>store.boardName(0)==='Local' && store.tool('13.04').get('example')==='untouched';
 if(!check()||store.tool('08.01').get('example')!=='after')return false;
 store.restore(store.lastSnapshot());
 return check()&&store.tool('08.01').get('example')==='before';
}""")
assert not errors,errors
print('Recovery OK')
b.close()
pw.stop()
