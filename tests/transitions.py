"""Cold load, first tap, swipe suppression, and recovery of failed tool modules."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.set_default_timeout(5000)
p.goto(url+'?tool=04.01#/t/04.01')
p.locator('.calc-mode').wait_for()
assert p.evaluate("""()=>{
  const el=document.querySelector('#tool'), probe=document.createElement('button');
  el.append(probe);
  let clicks=0;
  probe.onclick=()=>clicks++;
  const tap=()=>probe.dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true,cancelable:true}));
  tap();
  probe.remove();
  return clicks===1;
}""")
for motion in ['reduce','no-preference']:
    p.emulate_media(reduced_motion=motion)
    p.evaluate("""()=>{
      const edge=document.querySelector('.tv-edge');
      for(const [type,x] of [['pointerdown',5],['pointermove',205],['pointercancel',205]])
        edge.dispatchEvent(new PointerEvent(type,{pointerId:43,pointerType:'touch',clientX:x,clientY:210,bubbles:true}));
    }""")
    p.locator('#tool.settled .calc-mode').wait_for(timeout=750)
assert not errors,errors
for id,module,selector in [('04.01','logic','.calc-mode'),('05.06','optic','button:has-text("Ekran ışığını aç")')]:
    p.route('**/tools/'+module+'.js',lambda route:route.abort(),times=1)
    p.goto(url+'?tool='+id+'&test=retry#/t/'+id)
    p.get_by_role('button',name='Tekrar dene',exact=True).tap()
    p.locator('#tool '+selector).first.wait_for()
    assert not p.locator('#tool [role=alert]').count()
    assert not [e for e in errors if 'Failed to load resource' not in e],errors
    errors.clear()
    print(id,'retry OK')
b.close()
pw.stop()
