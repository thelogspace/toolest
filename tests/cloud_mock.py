from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
import json
verified=False
sent=[]
saved={}
def cloud(r):
 req=r.request
 if 'sendOobCode' in req.url:
    sent.append(req.post_data_json['requestType'])
    data={}
 elif 'signInWithPassword' in req.url or 'signUp' in req.url: data=dict(localId='demo',email='test@example.com',idToken='demo-token')
 elif 'lookup' in req.url: data=dict(users=[dict(emailVerified=verified)])
 else:
    assert req.headers.get('authorization')=='Bearer demo-token'
    assert req.url.endswith('/users/demo/backups/layout')
    if req.method=='PATCH':saved.update(req.post_data_json)
    data=saved
 r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
p.route('https://*.googleapis.com/**',cloud)
p.route('**/firebase-app.js',lambda r:r.fulfill(content_type='application/javascript',body='export function initializeApp(config){return config}'))
p.route('**/firebase-auth.js',lambda r:r.fulfill(content_type='application/javascript',body="""
export const inMemoryPersistence={},browserPopupRedirectResolver={};
export function initializeAuth(app,options){if(options.persistence!==inMemoryPersistence)throw Error();return {}}
export class GoogleAuthProvider{setCustomParameters(){}}
export async function signInWithPopup(){if(window.cancelGoogle)throw {code:"auth/popup-closed-by-user"};await new Promise(r=>setTimeout(r,800));return {user:{email:'google@example.com',uid:'demo',emailVerified:true,getIdToken:async()=>'demo-token'}}}
export async function signOut(){window.googleSignedOut=true}
"""))
p.goto(url)
p.wait_for_timeout(700)
def tap(t):
 p.get_by_text(t,exact=True).filter(visible=True).first.tap(timeout=4000)
 p.wait_for_timeout(460)
p.evaluate("""async()=>{const {store}=await import('./js/store.js');store.renameBoard(0,'Ev');store.tool('08.01').set('example','test-local-only')}""")
tap('Çevrimiçi yedeklemeyi aç')
assert not p.locator('.cloud-sheet input').count()
assert p.locator('.cloud-google img').evaluate('e=>e.naturalWidth>0')
p.evaluate('window.cancelGoogle=true')
tap('Google ile devam et')
assert p.locator('.cloud-google').is_visible()
assert not p.locator('.cloud-wait').count()
p.evaluate('window.cancelGoogle=false')
tap('Google ile devam et')
assert p.locator('.cloud-sheet .sheet-body').inner_text().strip()=='İşleniyor…'
p.wait_for_timeout(550)
assert p.get_by_text('google@example.com',exact=True).is_visible()
assert p.evaluate('window.googleSignedOut') and not saved
tap('Çıkış yap')
assert not p.locator('.cloud-sheet input').count()
tap('E-posta ile devam et')
assert not p.locator('.cloud-provider').count()
tap('Giriş seçeneklerine dön')
tap('E-posta ile devam et')
p.get_by_placeholder('E-posta').fill('test@example.com')
p.get_by_placeholder('Parola',exact=True).fill('not-a-real-account')
tap('Hesap oluştur')
assert sent==['VERIFY_EMAIL'] and not saved and not p.get_by_text('Şimdi yedekle',exact=True).count()
verified=True
p.get_by_placeholder('Parola',exact=True).fill('not-a-real-account')
tap('Giriş yap')
tap('Şimdi yedekle')
tap('Yedekle')
backup=json.loads(saved['fields']['layout']['stringValue'])
assert 'tools' not in backup and backup['boardNames'][0]=='Ev'
p.evaluate("""async()=>{const {store}=await import('./js/store.js');store.renameBoard(0,'Okul')}""")
tap('Yedekten geri yükle')
tap('Geri yükle')
p.wait_for_timeout(720)
assert p.evaluate("""async()=>{const {store}=await import('./js/store.js');return store.boardName(0)==='Ev'&&store.tool('08.01').get('example')==='test-local-only'}""")
print('Cloud mock OK',errors)
assert not errors,errors
b.close()
pw.stop()
