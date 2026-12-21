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
def go(id):
    p.goto(url+'?tool='+id+'#/t/'+id)
    p.wait_for_timeout(650)
    assert not errors,errors
def tap(label):
    p.locator('#tool').get_by_text(label,exact=True).first.tap()
    p.wait_for_timeout(200)
def body():return p.locator('#tool').inner_text()
import pymupdf as fitz
go('13.14/join')
def makepdf(kind):
    d=fitz.open()
    page=d.new_page()
    page.insert_text((36,36),'Toolest compatibility')
    if kind=='form':
        w=fitz.Widget()
        w.field_type=fitz.PDF_WIDGET_TYPE_TEXT
        w.field_name='Text'
        w.rect=fitz.Rect(30,40,200,80)
        page.add_widget(w)
    elif kind=='annotations':page.add_text_annot((70,90),'Editorial comment')
    elif kind=='many':
        for i in range(149):d.new_page()
    elif kind=='large':
        import os
        page.insert_image(fitz.Rect(0,0,512,512),pixmap=fitz.Pixmap(fitz.csRGB,1500,1500,os.urandom(1500*1500*3),False))
    data=d.tobytes(encryption=fitz.PDF_ENCRYPT_AES_256,user_pw='preview',owner_pw='toolest') if kind=='encrypted' else d.tobytes()
    d.close()
    return dict(name=kind+'.pdf',mimeType='application/pdf',buffer=data)
p.set_default_timeout(6500)
for kind,expect in [('encrypted','Şifreli'),('form','Form'),('annotations','eklenmedi'),('many',None),('large',None)]:
    p.locator('#tool input[type=file]').first.set_input_files(makepdf(kind))
    if kind=='annotations':p.locator('dialog').get_by_text('Vazgeç').click()
    p.wait_for_timeout(450)
    msg=p.locator('#toast').inner_text()
    if expect:assert expect in msg,(kind,msg,body()[:90])
    else:assert kind+'.pdf' in body(),(kind,msg)
    print(kind,'OK')
with p.expect_download() as d:p.locator('#tool button.btn').filter(has_text='Birleştir').last.click()
with fitz.open(d.value.path()) as merged:
    assert len(merged)==151 and 'Toolest' in merged[150].get_text()
    print('151 pages OK')
assert not errors,errors
b.close()
pw.stop()
