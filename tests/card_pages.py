"""Check game previews during direct jumps and touch swipes with motion enabled."""
from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
p.emulate_media(reduced_motion='no-preference')
p.goto(url)
p.locator('.backup-welcome .ghost').tap()
p.locator('.backup-welcome').wait_for(state='detached')
p.wait_for_selector('#dots i')
p.evaluate("""() => {
  window.samples = [];
  const checked = new WeakSet();
  function frame() {
    for (const page of document.querySelectorAll('.page')) {
      if (page.style.visibility === 'hidden' ||
          page.querySelector('.cf-name')?.textContent !== 'Blok Yağmuru') continue;
      const canvases = [...page.querySelectorAll('canvas')];
      const blank = canvases.some(c => {
        if (checked.has(c)) return false;
        checked.add(c);
        return !c.width || !c.height ||
          !c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x => x);
      });
      const replay = page.getAnimations({subtree:true}).some(a => a.effect.getTiming().fill === 'backwards');
      const entering = page.getAnimations({subtree:true}).some(a => a.id === "card-swipe");
      samples.push([entering,page.classList.contains('turning'), canvases.length, blank, replay]);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}""")
def tints():
    return p.eval_on_selector_all('.page-tint', """els => els.filter(el=>+el.style.opacity>0)
        .map(el=>[el.style.getPropertyValue('--hue'),+el.style.opacity])""")
assert not tints()
p.locator('#dots i').nth(2).tap()
session = p.context.new_cdp_session(p)

def swipe(xs, hold=False):
    for i,x in enumerate(xs):
        session.send('Input.dispatchTouchEvent', dict(type='touchMove' if i else 'touchStart',
                                                     touchPoints=[dict(x=x,y=310)]))
        p.wait_for_timeout(32)
    if hold:
        colors=tints()
        assert len(colors)==2 and abs(sum(c[1] for c in colors)-0.1)<0.001,colors
        # Sample the actual canvas pixels while the contact is still down.
        snapshot = """() => [...document.querySelectorAll('.page.turning')]
          .find(el => el.querySelector('.cf-name')?.textContent === 'Blok Yağmuru')
          ?.querySelector('canvas')?.toDataURL()"""
        frames = []
        for _ in range(8):
            frames.append(p.evaluate(snapshot))
            p.wait_for_timeout(100)
        print(len(set(frames)), 'distinct frames before touchEnd')
        assert all(frames) and len(set(frames)) >= 4
    session.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))

def check_games(expected):
    p.wait_for_function('() => samples.some(s => !s[1])', timeout=5000)
    p.wait_for_timeout(200)
    rows = p.evaluate('samples.splice(0)')
    assert rows[0][:2] == [expected, True], rows
    assert not any(row[0] for row in rows if not row[1]), rows
    assert all(n and not blank and not replay for entering,_,n,blank,replay in rows), rows
    print(len(rows), 'frames checked')

check_games(True)
assert tints()==[['269',0.1]]
assert p.evaluate("""() => {
  const tint = document.querySelector('.page-tint').getBoundingClientRect();
  return tint.top === 0 && Math.abs(tint.height - innerHeight * 0.15) < 1;
}""")
swipe([45,90,180,290])
p.wait_for_function("""() => [...document.querySelectorAll('.page')].every(el =>
    el.style.visibility === 'hidden' || (!el.classList.contains('turning') &&
    el.querySelector('.cf-name')?.textContent !== 'Blok Yağmuru'))""")
p.evaluate('samples.length = 0')
swipe([290,230,140,85], hold=True)
check_games(False)
assert not errors, errors
b.close()
pw.stop()
