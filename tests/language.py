"""Check English search destinations and user data across language changes."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.set_default_timeout(5000)
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.locator('#setBtn').wait_for()
p.evaluate("""async()=>{
 const {store,flush}=await import('./js/store.js');
 store.renameBoard(0,'Ayarlar');
 store.tool('08.01').set('notes',[{id:1,text:'Kaydet',t:Date.now()}]);
 flush();
}""")
def choose(lang):
    p.locator('#setBtn').tap()
    with p.expect_navigation():
        p.locator('.settings select').first.select_option(lang)
    p.wait_for_selector('html[lang="'+lang+'"] #setBtn')
choose('en')
assert p.locator('#libBtn').inner_text()=='Search tools'
assert 'Kaydet' in p.locator('#home').inner_text()
p.locator('#setBtn').tap()
settings=p.locator('.settings')
assert settings.get_by_text('Settings',exact=True).count()
assert settings.get_by_text('Ayarlar',exact=True).count()
p.locator('.settings-nav [data-v=board]').tap()
assert 'Live cards' in settings.inner_text()
p.go_back()
p.wait_for_timeout(450)
targets={'days between dates':['01.08',None],'20% discount':['04.03','disc'],
         'remove photo location':['05.08','exif'],'drawing scale':['04.13','scale'],
         'images to PDF':['13.14','img'],'split into teams':['06.03','teams'],
         'create QR':['05.04','make'],'speed test':['07.04',None],
         'speedometer':['02.09',None],'sunrise':['09.04','rise'],
         'merge PDF':['13.14','join'],'calculate VAT':['04.03','kdv']}
actual=p.evaluate("""async qs=>{
 const {TOOLS,search,tabFor}=await import('./js/registry.js'),all=new Set(TOOLS.map(t=>t.id));
 return qs.map(q=>{const id=search(q,all)[0]?.id;return [id,tabFor(id,q)]});
}""",list(targets))
assert actual==list(targets.values()),actual
p.locator('#libBtn').tap()
p.locator('.lib-input').fill('merge PDF')
p.get_by_text('Merge PDFs',exact=True).first.tap()
p.wait_for_selector('#tool [aria-checked=true][data-v=join]')
assert p.locator('#tool [data-v=join]').inner_text()=='Merge'
p.goto(url+'?home=1')
choose('tr')
assert p.locator('#libBtn').inner_text()=='Araç ara'
assert not errors,errors
print('Language round trip, user labels and 12 tasks OK')
b.close()
pw.stop()
