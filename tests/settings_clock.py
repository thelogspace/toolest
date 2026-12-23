from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.route('https://www.gstatic.com/firebasejs/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body='throw new Error("Offline test")'))
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.wait_for_timeout(550)
p.evaluate("""async()=>{
 const {store,flush}=await import('./js/store.js')
 store.layout=[[{id:'01.05'}, {id:'01.05',size:'w'}]]
 flush()
}""")
p.reload()
p.wait_for_timeout(1250)
hands=p.locator('.cf-clock .ss')
assert hands.count()==2
def angles():
 return hands.evaluate_all('hands=>hands.map(h=>getComputedStyle(h).transform)')
a=angles()
p.wait_for_timeout(180)
assert all(x!=y for x,y in zip(a,angles()))
p.evaluate("""async()=>{(await import('./js/store.js')).store.tool('01.05').set('mode','tick')}""")
p.wait_for_timeout(1200)
assert hands.evaluate_all("els=>els.every(e=>!e.getAnimations().length)")
p.set_viewport_size(dict(width=320,height=568))
p.locator('#setBtn').evaluate('b=>{b.click();b.click()}')
assert p.locator('.settings').count()==1
p.wait_for_timeout(450)
for k,items in [('data',['Yerel yedek','İzinler ve cihaz desteği','Kullanım istatistikleri','Cihaz verilerini sil','Çevrimiçi yedek']),('board',['Pano şablonu','Konum']),('help',['Hakkında','Sürüm notları','Gizlilik ve yasal metinler','Sorun bildir','Çevrimdışı kullanım'])]:
 p.locator('.settings-nav [data-v='+k+']').tap()
 for j,t in enumerate(items):
  print(t,flush=True)
  p.locator('.settings').get_by_text(t,exact=True).first.tap()
  p.wait_for_timeout(390)
  prev=p.locator('.settings-back:visible')
  assert prev.count()==1,(t,errors)
  if j%2:p.go_back()
  else:prev.evaluate('b=>{b.click();b.click()}')
  p.wait_for_timeout(420)
  assert p.locator('.settings-nav [aria-checked=true]').get_attribute('data-v')==k
  assert p.locator('.sheet-root:visible').count()==1
p.locator('.settings').get_by_text('Hakkında',exact=True).tap()
p.wait_for_timeout(400)
p.locator('.about .sheet-head button').last.tap()
p.wait_for_timeout(500)
assert not p.locator('.sheet-root').count()
assert not errors,errors
b.close()
pw.stop()
