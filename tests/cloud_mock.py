from pathlib import Path
exec(Path('tests/phase9.py').read_text(encoding='utf8').split('def go(id):')[0])
import json
verified=False
sent=[]
saved={}
writes=[]
p.add_init_script("""const orig=window.setInterval;window.setInterval=(fn,ms,...args)=>{
 if(ms===300000)window.checkBackup=fn;
 return orig(fn,ms,...args)
}""")
def cloud(r):
 req=r.request
 if 'sendOobCode' in req.url:
    sent.append(req.post_data_json['requestType'])
    data={}
 elif 'signInWithPassword' in req.url or 'signUp' in req.url: data=dict(localId='demo',email='test@example.com',idToken='demo-token')
 elif 'lookup' in req.url: data=dict(users=[dict(emailVerified=verified)])
 else:
    assert req.headers.get('authorization')=='Bearer demo-token'
    assert '/users/demo/backups/layout' in req.url
    if req.method=='PATCH':
        writes.append(req.url)
        saved.update(req.post_data_json)
        saved['updateTime']='2026-12-23T12:34:56.000Z'
    data=saved
 r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
p.route('https://*.googleapis.com/**',cloud)
p.route('**/firebase-app.js',lambda r:r.fulfill(content_type='application/javascript',body='export function initializeApp(config){if(config.authDomain!=="auth.logspace.xyz")throw Error("Unexpected auth domain");return config}'))
p.route('**/firebase-auth.js',lambda r:r.fulfill(content_type='application/javascript',body="""
export const browserLocalPersistence={},browserPopupRedirectResolver={};
export function initializeAuth(){return {authStateReady:async()=>{}}}
const user={email:'test@example.com',uid:'demo',getIdToken:async()=>'demo-token'};
export async function signInWithEmailAndPassword(auth){
 if(!window.verified)throw {code:'auth/invalid-credential'};
 auth.currentUser={...user,emailVerified:true};return {user:auth.currentUser};
}
export async function createUserWithEmailAndPassword(){
 if(window.exists)throw {code:'auth/email-already-in-use'};
 return {user};
}
export async function sendEmailVerification(){window.sent=true}
export class GoogleAuthProvider{setCustomParameters(){} static credential(token){return {token}}}
export async function signInWithCredential(auth,cred){
 if(cred.token!=='native-test-token')throw new Error('Invalid test token');
 auth.currentUser={...user,emailVerified:true};return {user:auth.currentUser}
}
export function onAuthStateChanged(auth,cb){
 window.authListener=cb;
 queueMicrotask(()=>cb(auth.currentUser));
 return ()=>{window.authListener=null};
}
export async function signInWithPopup(auth){
 window.googleCalls=(window.googleCalls||0)+1;
 if(window.noResponse && window.googleCalls===1)return new Promise(()=>{});
 if(window.cancelGoogle)throw {code:"auth/popup-closed-by-user"};await new Promise(r=>setTimeout(r,800));auth.currentUser={email:'google@example.com',uid:'demo',emailVerified:true,providerData:[{providerId:'google.com'}],getIdToken:async()=>'demo-token'};
 if(window.stallPopup){window.authListener?.(auth.currentUser);return new Promise(()=>{})}
 return {user:auth.currentUser}}
export async function signOut(auth){auth.currentUser=null;window.googleSignedOut=true}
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
p.evaluate('window.stallPopup=true')
tap('Google ile devam et')
assert p.locator('.cloud-sheet .sheet-body').inner_text().strip()=='İşleniyor…'
p.wait_for_timeout(550)
assert p.get_by_text('google@example.com',exact=True).is_visible()
assert not p.evaluate('!!window.authListener')
assert p.get_by_text('Şimdi yedekle',exact=True).is_visible()
assert not saved
assert p.locator('#backupBadge').is_visible()
p.locator('.cloud-sheet .sheet-head button').last.tap()
p.wait_for_timeout(520)
p.locator('#backupBadge').tap()
assert 'Çevrimiçi yedekleme açık' in p.locator('#toast').inner_text()
tap('Yönet')
tap('Hesap yönetimi')
assert p.get_by_text('Hesabı sil',exact=True).is_visible()
tap('Yedeklemeye dön')
tap('Çıkış yap')
assert p.locator('#backupBadge').is_hidden()
assert not p.locator('.cloud-sheet input').count()
p.evaluate('window.cancelGoogle=true;window.stallPopup=false')
tap('Google ile devam et')
assert p.locator('.cloud-google').is_visible()
assert not p.locator('.cloud-wait').count()
assert not p.evaluate('!!window.authListener')
p.evaluate('window.cancelGoogle=false;window.noResponse=true;window.googleCalls=0')
tap('Google ile devam et')
p.wait_for_timeout(900)
assert p.evaluate('window.googleCalls')==1
p.wait_for_function('window.googleCalls===2',timeout=1800)
assert p.evaluate('window.googleCalls')==2
p.locator('.cloud-account').wait_for()
assert not p.evaluate('!!window.authListener')
tap('Çıkış yap')
tap('E-posta ile devam et')
assert not p.locator('.cloud-provider').count()
tap('Giriş seçeneklerine dön')
tap('E-posta ile devam et')
p.get_by_placeholder('E-posta').fill('test@example.com')
p.get_by_placeholder('Parola',exact=True).fill('not-a-real-account')
button='Giriş yap / Hesap oluştur'
p.evaluate('window.exists=true')
tap(button)
assert not p.evaluate('!!window.sent')
p.evaluate('window.exists=false')
tap(button)
assert p.evaluate('window.sent') and not saved and not p.get_by_text('Şimdi yedekle',exact=True).count()
p.evaluate('window.verified=true')
p.get_by_placeholder('Parola',exact=True).fill('not-a-real-account')
tap(button)
p.evaluate("window.checkBackup()")
assert not writes
p.evaluate("""async()=>{const {store}=await import('./js/store.js');store.tool('08.01').set('example','test-local-only');store.renameBoard(0,'Ev 2');Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});await window.checkBackup()}""")
assert not writes
p.evaluate("delete document.visibilityState;window.dispatchEvent(new CustomEvent('toolest:foreground',{detail:false}));window.checkBackup()")
assert not writes
p.evaluate("window.dispatchEvent(new CustomEvent('toolest:foreground',{detail:true}))")
tap('Otomatik yedekleme')
assert p.locator('#backupBadge').is_hidden()
p.evaluate("window.checkBackup()")
assert not writes
tap('Otomatik yedekleme')
assert p.locator('#backupBadge').is_visible()
p.evaluate("window.checkBackup()")
assert len(writes)==1 and 'currentDocument.exists=false' in writes[0]
p.evaluate("window.checkBackup()")
assert len(writes)==1
p.evaluate("""async()=>{const {store}=await import('./js/store.js');store.renameBoard(0,'Ev');await window.checkBackup()}""")
assert len(writes)==2 and 'currentDocument.updateTime=' in writes[1]
tap('Şimdi yedekle')
tap('Yedekle')
backup=json.loads(saved['fields']['layout']['stringValue'])
assert 'tools' not in backup and backup['boardNames'][0]=='Ev'
p.evaluate("""async()=>{const {store}=await import('./js/store.js');store.renameBoard(0,'Okul')}""")
tap('Yedekten geri yükle')
tap('Geri yükle')
p.wait_for_timeout(720)
assert p.evaluate("""async()=>{const {store}=await import('./js/store.js');return store.boardName(0)==='Ev'&&store.tool('08.01').get('example')==='test-local-only'}""")
p.locator('#setBtn').tap()
p.locator('.settings-nav [data-v=data]').tap()
card=p.locator('.settings-account')
assert 'test@example.com' in card.inner_text()
assert 'Son yedek' in card.inner_text()
assert card.locator('input').is_checked()
tap('Yerel yedek')
backup['boardNames'][0]='Yerel'
with p.expect_file_chooser() as chooser:
 tap('İçe aktar')
chooser.value.set_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(backup).encode()))
p.locator('.bk-preview .primary').tap()
p.wait_for_timeout(500)
count=len(writes)
assert p.evaluate("""async()=>{
 const {store}=await import('./js/store.js');
 const sync=await import('./js/backup-sync.js');
 await window.checkBackup();
 return sync.metadata().localImport && store.boardName(0)==='Yerel' && !store.lastSnapshot().tools;
}""")
assert len(writes)==count
assert 'test@example.com' not in json.dumps(backup)
p.add_init_script("""window.Capacitor={isNativePlatform:()=>true};
window.ToolestDevice={googleReady:true,googleToken:async()=>'native-test-token',googleSignOut:async()=>{}};""")
p.evaluate("localStorage.removeItem('toolest.cloud.v1')")
p.reload()
p.wait_for_timeout(600)
p.locator('#setBtn').tap()
p.locator('.settings-nav [data-v=data]').tap()
tap('Çevrimiçi yedek')
tap('Google ile devam et')
assert p.locator('.cloud-account').inner_text()=='test@example.com'
print('Cloud mock OK',errors)
assert not errors,errors
b.close()
pw.stop()
