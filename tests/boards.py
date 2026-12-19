"""Toolest feature tests. Run from repository root with Playwright and installed Chrome."""
from pathlib import Path

from playwright.sync_api import sync_playwright
root=Path.cwd()
url='https://toolest.test/'
def local(route):
    from urllib.parse import unquote,urlsplit
    f=(root/(unquote(urlsplit(route.request.url).path).lstrip('/') or 'index.html')).resolve()
    if route.request.url.startswith(url) and f.is_relative_to(root) and f.is_file():
        route.fulfill(path=f,content_type={'.js':'application/javascript','.css':'text/css','.html':'text/html'}.get(f.suffix))
    else: route.abort()
pw=sync_playwright().start()
b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--use-fake-device-for-media-stream'])
p=b.new_page(service_workers='block',is_mobile=True,has_touch=True,viewport={'width':360,'height':740},reduced_motion='reduce')
p.route('**/*',local)
p.set_default_timeout(2500)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)

def state():
    return p.evaluate("JSON.parse(localStorage.getItem('uselessless.v1'))")

def press(css):
    p.locator(css).first.tap()
    p.wait_for_timeout(650)
    assert not errors,errors

def choose(n):
    press('#templatesBtn')
    press(f'.board-slot:nth-child({n}) .board-select')
    assert state()['activeBoard']==n-1

p.add_init_script("""if(!localStorage.getItem('uselessless.v1')){
    localStorage.setItem('uselessless.v1',JSON.stringify({
        layout:[[{id:'01.06',size:'w',color:'#ff6600'},{id:'04.01'}]],
        tools:{'08.01':{notes:[{id:1,text:'Ortak not'}]}}
    }))
}""")
p.goto(url)
p.wait_for_timeout(900)
first=state()['layout']
assert state()['activeBoard']==0 and first[0][0]['color']=='#ff6600'
press('#templatesBtn')
assert p.locator('.board-select').count()==3
assert p.locator('.board-reset:disabled').count()==2
for w,h in [(320,568),(360,740),(390,844)]:
    p.set_viewport_size(dict(width=w,height=h))
    p.wait_for_timeout(450)
    delta=p.locator('.templates .sheet-body').evaluate('s=>[s.scrollHeight-s.clientHeight,s.scrollWidth-s.clientWidth]')
    assert max(delta)<=1,(w,delta)
press('.board-slot:nth-child(2) .board-select')
standard=state()['layout']
assert state()['activeBoard']==1 and standard!=first
press('#editBtn')
press('.block:visible')
press('.editor .swatches .sw:nth-child(2)')
press('.editor .move-map button:nth-child(2)')
press('.editor .sheet-head button')
press('#doneBtn')
second=state()['layout']
assert second[0][1].get('color') and second[0][1]['id']=='01.05'
choose(3)
assert state()['layout']==standard
press('#templatesBtn')
press('.board-presets .set-link:last-child')
third=state()['layout']
assert len(third)==1
p.reload()
p.wait_for_timeout(900)
assert state()['activeBoard']==2 and state()['layout']==third
choose(1)
assert state()['layout']==first
choose(2)
assert state()['layout']==second
print('Migration, editing and three independent layouts OK')

backup=p.evaluate("async()=> (await import('./js/store.js')).store.exportState(false)")
assert backup['v']==3 and 'tools' not in backup
press('#templatesBtn')
press('.board-slot:nth-child(3) .board-reset')
press('.board-cancel')
assert state()['otherBoards'][2]==third
press('.board-slot:nth-child(3) .board-reset')
press('.board-accept')
assert state()['layout']==second and state()['otherBoards'][2]==standard
press('.board-slot:nth-child(2) .board-reset')
press('.board-accept')
assert state()['layout']==standard and state()['otherBoards'][0]==first
assert state()['tools']['08.01']['notes'][0]['text']=='Ortak not'
print('Reset, cancel and shared notes OK')
p.evaluate("""async backup=>{
    const {store,flush}=await import('./js/store.js');
    store.importState(backup); flush();
}""",backup)
p.reload()
p.wait_for_timeout(850)
assert state()['layout']==second and state()['otherBoards']==[first,None,third]
assert p.evaluate("""async() => {
    const {store}=await import('./js/store.js');
    const snap=store.snapshot();
    const legacy={v:2,kind:'layout-backup',layout:[[{id:'01.04'}]]};
    store.importState(legacy);
    const ok=store.activeBoard===1 && store.layout[0][0].id==='01.04' &&
      store.boardAt(0)[0][0].id==='01.06';
    store.restore(snap);
    return ok && JSON.stringify(store.layout)===JSON.stringify(snap.layout);
}""")
assert not errors,errors
print('v3 backup, v2 import and undo OK')
b.close()
pw.stop()
