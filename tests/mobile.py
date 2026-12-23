"""Mobile lifecycle regression checks using the same isolated origin as phase9."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('p.goto(url)\n')[0])
p.context.grant_permissions(['microphone','camera'])
p.add_init_script("""
window.calls=[];
const media=navigator.mediaDevices;
const get=media.getUserMedia.bind(media);
media.getUserMedia=async constraints=>{
  calls.push('media');
  await new Promise(resolve=>window.grant=resolve);
  return window.stream=await get(constraints);
};
window.ToolestDevice={
  torch:async enabled=>{calls.push(enabled);return enabled},
  save:async()=> 'cancelled',
  minimize:()=>calls.push('minimize')
};
""")
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_timeout(550)
p.evaluate("""async()=>{const {store,flush}=await import('./js/store.js');const [a,b,c]=store.layout;store.layout=[b,a,c];flush()}""")
p.reload()
p.wait_for_timeout(750)
card=p.locator('.flash-card').first
card.tap()
p.wait_for_timeout(280)
assert p.evaluate("calls")==[True]
card.tap()
p.wait_for_timeout(280)
assert p.evaluate("calls")==[True,False]
card.click(delay=700)
p.wait_for_timeout(650)
assert 'Sabit' in body() and p.evaluate('calls')==[True,False]
go('05.06')
assert p.evaluate('calls')==[]
p.locator('.torch-toggle').tap()
p.evaluate("dispatchEvent(new Event('toolest:pause'))")
assert p.evaluate('calls')==[True,False]
assert p.evaluate("async()=> (await import('./js/ui.js')).download('abc','test.txt')")=='cancelled'
print('Torch without camera, pause and save cancellation OK')
for id,label in [('03.06','Kaydı başlat'),('05.05','Kamerayı aç')]:
    go(id)
    assert p.evaluate('calls')==[]
    tap(label)
    p.wait_for_function('!!window.grant')
    p.evaluate("dispatchEvent(new Event('toolest:back'))")
    p.wait_for_function("!document.documentElement.classList.contains('tool-on')")
    p.evaluate('grant()')
    p.wait_for_function("window.stream && stream.getTracks().every(t=>t.readyState==='ended')",timeout=7000)
    print(id,'late grant closed')
assert not errors,errors
b.close()
pw.stop()
