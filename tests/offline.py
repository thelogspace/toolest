"""Serve previous and current cache versions on an isolated origin, then disconnect."""
from pathlib import Path
import http.server
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
worker = (root/'sw.js').read_text(encoding='utf8')
version = worker.split("const VERSION = '")[1].split("'")[0]
previous = True

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(root),**kwargs)
    def do_GET(self):
        if self.path != '/sw.js':
            return super().do_GET()
        code = worker.replace(version,'toolest-v-test') if previous else worker
        data = code.encode()
        self.send_response(200)
        self.send_header('Content-Type','application/javascript')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

http.server.ThreadingHTTPServer.request_queue_size=100
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%d/'%server.server_port
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome')
        p=b.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.evaluate("""async()=>{await caches.open('other-app');await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready}""")
        p.wait_for_function("async()=>!!navigator.serviceWorker.controller && await caches.has('toolest-v-test')")
        previous=False
        p.evaluate("async()=>{const r=await navigator.serviceWorker.ready;await r.update()}")
        p.wait_for_function("async v=>await caches.has(v) && !(await caches.has('toolest-v-test'))",arg=version)
        assert p.evaluate("caches.has('other-app')")
        p.context.set_offline(True)
        for id,label in [('08.01','Çizim'),('13.14/join','PDF ekle'),('04.03/kdv','KDV TUTARI'),('04.13/mass','Malzeme listesi'),('05.01/pal','Paletler')]:
            p.goto(url+'?case='+id+'#/t/'+id)
            p.wait_for_timeout(700)
            assert label in p.locator('#tool').inner_text(),(id,errors)
        assert not errors,errors
        print(version,'installation, upgrade and offline routes OK')
        b.close()
    server.shutdown()
