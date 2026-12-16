// 06 Chaos — randomness. Results come from crypto.getRandomValues (rejection sampling, no modulo bias)
// and are decided BEFORE any animation starts; animation never changes the outcome.
import { h, card, row, grid, btn, readout, stat, field, segmented, note, label, css, fmt, copy, toast, textarea, toggle, knob, canvasBox, num } from '../ui.js';
import { hslRgb, rgbHex, rgbHsl } from './optic.js';

export function rint(n) { // uniform integer in [0, n)
  if (n <= 1) return 0; const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n;
}
const rfloat = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53; };
export function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

const NAMES = {
  k: 'Zeynep Elif Defne Ecrin Asel Azra Nehir Eylül Ela Meryem Ada Duru Lina Mira Hiranur İkra Zümra Asya Nisa Yağmur Selin Derya Ayşe Fatma Emine Hatice Elif Merve Büşra Esra Gizem Ceren İrem Damla Buse Melis Sude Beren Su'.split(' '),
  e: 'Yusuf Eymen Ömer Mustafa Mehmet Ahmet Ali Miraç Göktuğ Kerem Aras Alparslan Hamza Emir Çınar Efe Kuzey Poyraz Yiğit Berat Can Burak Emre Murat Hakan Oğuz Serkan Tolga Onur Deniz Kaan Arda Barış Cem Furkan Tuna Doruk Atlas Rüzgar'.split(' '),
  s: 'Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Erdem Korkmaz Güneş Aksoy Tekin Uçar Bulut Ateş Sarı Duman Turan Akın Bozkurt Ekinci Güler Karaca Toprak Erdoğan Avcı'.split(' '),
};
const WORDS = 'ada ağaç akşam alev ana anahtar ateş ayna bahar balık bulut çağ çam çiçek dağ dalga deniz dere dost duman dünya ekmek elma fener fırtına gece gemi gök göl gölge gül güneş hava ışık ırmak kale kalem kanat kar kartal kedi kelebek kitap köprü kum kurt kuş liman martı mavi meşe mum nehir orman pamuk pencere rüzgar saat sabah sahil sis su şehir şimşek tarla taş tepe toprak tuz uzay vadi yaprak yağmur yıldız yol yunus zaman zeytin akrep anka atlas bal bilye çakıl çınar defne demir ekin fidan geyik gümüş hasat iz kayık kristal lale maden nar pusula sarmaşık sedef sırma tohum turna yosun zümrüt'.split(' ');

css('chaos', `
.dice-stage{container-type:size;display:flex;justify-content:center;align-items:center;gap:var(--g,22px);padding:24px 0 20px;min-height:110px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.die-w{--s:clamp(36px,min(calc((100cqw - (var(--n) - 1) * var(--g,22px)) / var(--n) / 1.2),calc(100cqh * .74)),96px);position:relative;width:var(--s);height:var(--s);perspective:calc(var(--s) * 5);flex:none}
.die-w::after{content:"";position:absolute;left:8%;right:8%;bottom:calc(var(--s) * -.2);height:calc(var(--s) * .14);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),transparent);z-index:-1}
.die-w.toss .die-y{animation:dieToss var(--t,1.5s) cubic-bezier(.3,.6,.4,1) both}
.die-w.toss::after{animation:dieShadow var(--t,1.5s) cubic-bezier(.3,.6,.4,1) both;animation-delay:var(--dl,0ms)}
.dice-card{display:flex;flex-direction:column}.dice-card .dice-stage{flex:1 1 auto}
@keyframes dieToss{0%{transform:none}32%{transform:translate3d(0,-46%,0)}62%{transform:none}76%{transform:translate3d(0,-9%,0)}88%,100%{transform:none}}
@keyframes dieShadow{0%{transform:none;opacity:1}32%{transform:scale(.6);opacity:.45}62%{transform:none;opacity:1}76%{transform:scale(.9)}88%,100%{transform:none;opacity:1}}
.die-y{width:100%;height:100%;transform-style:preserve-3d;will-change:transform}
.die{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform var(--t,1.5s) cubic-bezier(.16,.8,.24,1);will-change:transform}
.die>div,.die>b{position:absolute;inset:0;backface-visibility:hidden}
.die>b{background:#aab3c6}
.die>div{border-radius:19%;background:radial-gradient(circle at 30% 25%,#fdfdff,#dde2ec 70%,#c1c9da);box-shadow:inset 0 0 0 1px rgba(0,0,0,.06),inset 0 calc(var(--s) * -.06) calc(var(--s) * .12) rgba(0,0,0,.1);display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:15%}
.die i{width:calc(var(--s) * .17);height:calc(var(--s) * .17);border-radius:50%;background:radial-gradient(circle at 35% 30%,#4a5370,#0c1020);place-self:center}
.die i.red{background:radial-gradient(circle at 35% 30%,#ff8a8a,#c01d2b)}
.coin-stage{perspective:900px;display:grid;place-items:center;height:240px}
.coin{position:relative;width:170px;height:170px;transform-style:preserve-3d;transition:transform 2s cubic-bezier(.2,.75,.25,1)}
.coin>div{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;font:800 22px var(--font);letter-spacing:.1em;backface-visibility:hidden;background:radial-gradient(circle at 35% 30%,#fff4c8,#e6b84a 55%,#9a6b12);color:#5b3c00;box-shadow:inset 0 0 0 8px rgba(255,255,255,.25),inset 0 0 0 10px rgba(120,80,0,.4),0 18px 40px -12px #000}
.coin>.back{transform:rotateY(180deg)}
.rps{font-size:76px;display:flex;justify-content:center;gap:40px;padding:16px}.rps span{display:inline-block;transition:transform .2s}.rps.shake span{animation:rpsShake .35s ease-in-out 3}
@keyframes rpsShake{50%{transform:translateY(-22px) rotate(-10deg)}}
.lot{font:700 clamp(28px,9vw,44px)/1.2 var(--font);text-align:center;padding:18px 6px;min-height:90px}
.strength{height:10px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden}.strength i{display:block;height:100%;transition:width .3s,background .3s}`);

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE_ROT = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const FACE_ROT_TF = { 1: '', 2: 'rotateY(90deg) ', 3: 'rotateX(90deg) ', 4: 'rotateX(-90deg) ', 5: 'rotateY(-90deg) ', 6: 'rotateY(180deg) ' };
const FACE_TF = Object.fromEntries(Object.entries(FACE_ROT_TF).map(([f, r]) => [f, r + 'translateZ(calc(var(--s) / 2))']));
// a solid core a hair inside the faces: fills the gaps the rounded corners leave, so the die never looks hollow
const CORE_TF = Object.values(FACE_ROT_TF).map(r => r + 'translateZ(calc(var(--s) / 2 - 1.5px))');

export default {
  '06.01': { mount(ctx) { // 3D zar
    const S = ctx.store; let n = S.get('n', 2), rolling = false; const stage = h('div.dice-stage'), sum = readout('—', '', 'mid'), hist = h('p.note');
    // each die has its own perspective, so a die at the side of the row is seen face-on too (no slivers of its sides)
    const mkDie = () => { const d = h('div.die', CORE_TF.map(tf => h('b', { style: { transform: tf } })), Object.entries(FACE_TF).map(([f, tf]) => h('div', { style: { transform: tf } }, Array.from({ length: 9 }, (_, i) => PIPS[f].includes(i) ? h('i' + (f === '1' ? '.red' : '')) : h('span'))))); d.w = h('div.die-w', h('div.die-y', d)); return d; };
    let dice = []; const build = () => { dice = Array.from({ length: n }, mkDie); stage.style.setProperty('--n', n); stage.style.setProperty('--g', n > 3 ? '18px' : '32px'); stage.replaceChildren(...dice.map(d => d.w)); dice.forEach(d => { d.rx = 0; d.ry = 0; d.style.transform = 'rotateX(-11deg) rotateY(13deg) rotateX(-12deg) rotateY(20deg)'; }); };
    const seg = segmented([1, 2, 3, 4, 5].map(i => [i, String(i)]), n, v => { n = +v; S.set('n', n); build(); });
    const results = [];
    const roll = () => {
      if (rolling) return; rolling = true; const r = dice.map(() => rint(6) + 1); // decided first
      ctx.fb.play('select', .4); ctx.fb.haptic([10, 40, 10, 40, 10]);
      const T = 1500;
      dice.forEach(d => d.w.classList.remove('toss')); void stage.offsetWidth;    // one restyle for all dice, not one each
      dice.forEach((d, i) => {
        const [x, y] = FACE_ROT[r[i]], dl = i * 70;
        d.rx = (Math.ceil(d.rx / 360) + 2 + rint(2)) * 360 + x; d.ry = (Math.ceil(d.ry / 360) + 2 + rint(2)) * 360 + y;
        d.style.transitionDelay = dl + 'ms'; d.w.style.setProperty('--t', T + 'ms'); d.w.style.setProperty('--dl', dl + 'ms');
        d.w.firstChild.style.animationDelay = dl + 'ms'; d.w.classList.add('toss');
        // lands with the result face to the front, turned a touch so it still reads as a solid die
        d.style.transform = `rotateX(-11deg) rotateY(13deg) rotateX(${d.rx}deg) rotateY(${d.ry}deg)`;
      });
      let k = 0; const tk = setInterval(() => { ctx.fb.tick(k++ % 3 === 0); if (k > 9) clearInterval(tk); }, 130);
      setTimeout(() => { rolling = false; const s = r.reduce((a, b) => a + b, 0); sum.set(n > 1 ? `${r.join(' + ')} = ${s}` : String(s)); sum.el.firstChild.style.fontSize = n > 3 ? 'clamp(24px, 7.5vw, 40px)' : ''; results.unshift(s); hist.textContent = 'Son atışlar: ' + results.slice(0, 12).join(' · '); ctx.fb.tick(true); }, T + (n - 1) * 70 + 60);
    };
    stage.addEventListener('click', roll); build();
    ctx.fit = true;
    const main = card(seg.el, stage, sum.el, h('div.spacer'), row(btn('At', roll, 'primary big')), hist); main.classList.add('dice-card', 'grow');
    const info = card(note('Sonuç kriptografik rastgele sayı üretecinden animasyon başlamadan önce seçilir; zarın dönüşü yalnızca gösterimdir.')); info.classList.add('fit-hide');
    ctx.el.append(main, info);
  } },

  '06.02': { mount(ctx) { // Yazı tura
    const coin = h('div.coin', h('div.front', 'YAZI'), h('div.back', 'TURA')), out = readout('—', '', 'mid'), stats = h('p.note'); let rot = 0, busy = false, c = { y: 0, t: 0 };
    const flip = () => {
      if (busy) return; busy = true; const r = rint(2); // 0 yazı, 1 tura
      rot += 360 * (5 + rint(3)) + (r ? 180 : 0) - (rot % 360); coin.style.transform = `rotateY(${rot}deg) rotateX(12deg)`; ctx.fb.haptic([8, 60, 8]); ctx.fb.play('select', .4);
      setTimeout(() => { busy = false; out.set(r ? 'TURA' : 'YAZI'); r ? c.t++ : c.y++; stats.textContent = `Yazı ${c.y} · Tura ${c.t} · Toplam ${c.y + c.t}`; ctx.fb.tick(true); }, 2050);
    };
    coin.addEventListener('click', flip);
    ctx.el.append(card(h('div.coin-stage', coin), out.el, h('div.spacer'), row(btn('Para at', flip, 'primary big')), stats));
  } },

  '06.03': { mount(ctx) { // Karar çarkı
    const S = ctx.store; const ta = textarea({ value: S.get('opts', 'Pizza\nSuşi\nKebap\nMakarna\nSalata\nBurger'), rows: 5 });
    const cv = canvasBox(ctx, 1), out = readout('—', '', 'mid'); let ang = 0, spinning = false, opts = [];
    const cols = i => `hsl(${(i * 360 / Math.max(1, opts.length) + 10) % 360} 70% 58%)`;
    function draw() {
      opts = lines(ta.value); const g = cv.g, W = cv.w, H = cv.h, R = Math.min(W, H) / 2 - 14, cx = W / 2, cy = H / 2; g.clearRect(0, 0, W, H); if (!opts.length) return;
      const seg = Math.PI * 2 / opts.length;
      opts.forEach((o, i) => { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, ang + i * seg, ang + (i + 1) * seg); g.closePath(); g.fillStyle = cols(i); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke();
        g.save(); g.translate(cx, cy); g.rotate(ang + (i + .5) * seg); g.fillStyle = '#0b1020'; g.font = `700 ${Math.max(11, Math.min(18, 220 / opts.length))}px system-ui`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(o.slice(0, 18), R - 14, 0); g.restore(); });
      g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fillStyle = '#e8eefc'; g.fill();
      g.fillStyle = ctx.color; g.beginPath(); g.moveTo(cx + R + 8, cy); g.lineTo(cx + R - 18, cy - 12); g.lineTo(cx + R - 18, cy + 12); g.closePath(); g.fill();
    }
    cv.onResize = draw; ta.addEventListener('input', () => { S.set('opts', ta.value); draw(); });
    const spin = () => {
      if (spinning || lines(ta.value).length < 2) return toast('En az 2 seçenek gir'); spinning = true; draw();
      const win = rint(opts.length), seg = Math.PI * 2 / opts.length; // decided first
      const targetMod = -(win + .2 + rfloat() * .6) * seg, start = ang, turns = 6 + rint(3);
      const end = start + turns * Math.PI * 2 + (((targetMod - start) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), T = 5200, t0 = performance.now(); let lastSeg = -1;
      const step = now => { const p = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - p, 4); ang = start + (end - start) * e; draw();
        const s = Math.floor(((-ang % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2) / seg); if (s !== lastSeg) { lastSeg = s; ctx.fb.tick(); }
        if (p < 1) requestAnimationFrame(step); else { spinning = false; out.set(opts[win]); ctx.fb.success(); } };
      requestAnimationFrame(step);
    };
    cv.c.addEventListener('click', spin);
    ctx.el.append(card(cv.wrap, h('div.spacer'), out.el, row(btn('Çevir', spin, 'primary big'))), card(label('SEÇENEKLER (HER SATIRA BİR)'), ta));
  } },

  '06.04': { mount(ctx) { // Rastgele sayı
    const S = ctx.store, mn = field('En az', { value: S.get('mn', 1) }), mx = field('En çok', { value: S.get('mx', 100) }), cnt = field('Adet', { value: 1, inputmode: 'numeric' });
    const uniq = toggle('Tekrarsız', true), out = h('div.lot'), hist = h('p.note');
    const go = () => {
      const a = Math.ceil(num(mn.value)), b = Math.floor(num(mx.value)), c = Math.max(1, Math.min(1000, Math.round(num(cnt.value)) || 1)); S.set('mn', a); S.set('mx', b);
      if (!(b >= a)) return toast('Aralık geçersiz'); const span = b - a + 1; if (uniq.checked && c > span) return toast('Aralıkta yeterli sayı yok');
      const res = []; const seen = new Set(); while (res.length < c) { const v = a + rint(span); if (uniq.checked && seen.has(v)) continue; seen.add(v); res.push(v); }
      let k = 0; const anim = setInterval(() => { out.textContent = String(a + rint(span)); if (++k > 8) { clearInterval(anim); out.textContent = res.join(', '); ctx.fb.tick(true); hist.textContent = 'Önceki: ' + (hist.dataset.v = [res.join(','), ...(hist.dataset.v || '').split(' · ').filter(Boolean)].slice(0, 8).join(' · ')); } else ctx.fb.tick(); }, 55);
    };
    ctx.el.append(card(grid(3, mn.el, mx.el, cnt.el), uniq.el), card(out, row(btn('Üret', go, 'primary big'), btn('Kopyala', () => copy(out.textContent), 'ghost')), hist));
  } },

  '06.05': { mount(ctx) { // Rastgele renk
    const sw = h('div', { style: { height: '220px', borderRadius: '22px', display: 'grid', placeItems: 'center', font: '700 30px var(--mono)', transition: 'background .4s', cursor: 'pointer' } }), info = h('p.note.center'), hist = h('div.row');
    let mode = 'pleasant'; const seg = segmented([['pleasant', 'Uyumlu'], ['any', 'Tamamen rastgele'], ['pastel', 'Pastel']], mode, v => { mode = v; });
    const go = () => {
      const rgb = mode === 'any' ? [rint(256), rint(256), rint(256)] : hslRgb([rint(360), mode === 'pastel' ? 55 + rint(25) : 60 + rint(30), mode === 'pastel' ? 78 + rint(10) : 45 + rint(20)]);
      const hex = rgbHex(rgb), hsl = rgbHsl(rgb); sw.style.background = hex; sw.style.color = hsl[2] > 60 ? '#111' : '#fff'; sw.textContent = hex; info.textContent = `rgb(${rgb.map(Math.round).join(', ')}) · hsl(${hsl.map(Math.round).join(', ')})`;
      hist.prepend(h('button.swatch', { style: { background: hex, width: '40px', height: '40px', padding: 0 }, title: hex, onclick: () => copy(hex) })); while (hist.children.length > 12) hist.lastChild.remove(); ctx.fb.tick(true);
    };
    sw.addEventListener('click', () => copy(sw.textContent)); go();
    ctx.el.append(card(seg.el, sw, info, row(btn('Yeni renk', go, 'primary big'))), card(label('GEÇMİŞ'), hist));
  } },

  '06.06': { mount(ctx) { // Rastgele isim
    let g = 'any'; const seg = segmented([['any', 'Karışık'], ['k', 'Kız'], ['e', 'Erkek']], g, v => { g = v; }), out = h('div.list'), sur = toggle('Soyadı ekle', true);
    const go = () => { out.replaceChildren(...Array.from({ length: 6 }, () => { const pool = g === 'any' ? (rint(2) ? NAMES.k : NAMES.e) : NAMES[g]; const nm = pool[rint(pool.length)] + (sur.checked ? ' ' + NAMES.s[rint(NAMES.s.length)] : ''); return h('div.li', { style: { cursor: 'pointer' }, onclick: () => copy(nm) }, h('div.grow', { style: { fontSize: '18px' } }, nm)); })); ctx.fb.tick(true); };
    go(); ctx.el.append(card(seg.el, sur.el, row(btn('Üret', go, 'primary'))), card(out, note('Türkiye’de yaygın isim ve soyadlarından rastgele birleşimler. Gerçek kişileri temsil etmez.')));
  } },

  '06.07': { mount(ctx) { // Kura çekimi
    const S = ctx.store, ta = textarea({ value: S.get('list', 'Ayşe\nMehmet\nZeynep\nAli\nElif\nCan\nDeniz'), rows: 6 }), cnt = field('Kazanan sayısı', { value: 1, inputmode: 'numeric' }), stage = h('div.lot', '?'), res = h('div.list');
    ta.addEventListener('input', () => S.set('list', ta.value));
    const go = () => {
      const L = [...new Set(lines(ta.value))], k = Math.max(1, Math.min(L.length, Math.round(num(cnt.value)) || 1)); if (L.length < 2) return toast('En az 2 katılımcı gir');
      const winners = shuffle(L).slice(0, k); let i = 0, delay = 40; res.replaceChildren();
      const spin = () => { stage.textContent = L[rint(L.length)]; ctx.fb.tick(); delay *= 1.12; if (delay < 380) setTimeout(spin, delay); else { stage.textContent = winners.join(', '); ctx.fb.success(); res.replaceChildren(...winners.map((w, j) => h('div.li', h('b.mono', `${j + 1}.`), h('div.grow', w)))); } };
      spin(); void i;
    };
    ctx.el.append(card(label('KATILIMCILAR (HER SATIRA BİR)'), ta, h('div.spacer'), cnt.el), card(stage, row(btn('Kurayı çek', go, 'primary big')), res, note('Tekrarlanan isimler bir kez sayılır. Sıralama kriptografik karıştırmayla belirlenir.')));
  } },

  '06.08': { mount(ctx) { // Takım oluşturucu
    const S = ctx.store, ta = textarea({ value: S.get('list', 'Ayşe\nMehmet\nZeynep\nAli\nElif\nCan\nDeniz\nBurak\nSelin\nEmre'), rows: 6 }), tn = field('Takım sayısı', { value: 2, inputmode: 'numeric' }), out = h('div.grid', { style: { '--cols': 2 } });
    ta.addEventListener('input', () => S.set('list', ta.value));
    const go = () => { const L = shuffle(lines(ta.value)), n = Math.max(2, Math.min(L.length, Math.round(num(tn.value)) || 2)); const teams = Array.from({ length: n }, () => []); L.forEach((p, i) => teams[i % n].push(p));
      out.replaceChildren(...teams.map((t, i) => h('div.card.flat', h('div.label', `TAKIM ${i + 1} · ${t.length}`), ...t.map(p => h('div', { style: { padding: '4px 0' } }, p))))); ctx.fb.success(); };
    ctx.el.append(card(label('OYUNCULAR'), ta, h('div.spacer'), tn.el, row(btn('Takımları oluştur', go, 'primary'))), out);
  } },

  '06.09': { mount(ctx) { // Rastgele parola
    const S = ctx.store; let mode = 'chars';
    const sets = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789', sym: '!@#$%^&*()-_=+[]{};:,.?/' };
    const opt = S.get('opt', { lower: true, upper: true, digit: true, sym: true, amb: true });
    const tg = Object.entries({ lower: 'Küçük harf', upper: 'Büyük harf', digit: 'Rakam', sym: 'Sembol', amb: 'Benzer karakterleri çıkar (Il1O0)' }).map(([k, t]) => toggle(t, opt[k], v => { opt[k] = v; S.set('opt', opt); gen(); }));
    const k = knob({ min: 4, max: 64, step: 1, value: S.get('len', 20), label: 'UZUNLUK', size: 200, sweep: 300, major: 4, format: v => String(v), onChange: () => gen(), onEnd: v => S.set('len', v) });
    const seg = segmented([['chars', 'Karakter'], ['words', 'Kelime (passphrase)']], mode, v => { mode = v; k.set(mode === 'words' ? 6 : 20); k.setLabel(mode === 'words' ? 'KELİME' : 'UZUNLUK'); gen(); });
    const out = h('div.out', { style: { fontSize: '20px', textAlign: 'center' } }), bar = h('i'), info = note('');
    function gen() {
      let pw = '', bits = 0;
      if (mode === 'words') { const n = Math.min(12, k.value); if (k.value > 12) k.set(12); const w = Array.from({ length: n }, () => WORDS[rint(WORDS.length)]); pw = w.join('-') + '-' + rint(100); bits = n * Math.log2(WORDS.length) + Math.log2(100); }
      else {
        let pool = Object.keys(sets).filter(s => opt[s]).map(s => sets[s]).join(''); if (opt.amb) pool = pool.replace(/[Il1O0]/g, ''); if (!pool) { out.textContent = 'En az bir karakter türü seç'; return; }
        const n = k.value; for (let i = 0; i < n; i++) pw += pool[rint(pool.length)]; bits = n * Math.log2(pool.length);
      }
      out.textContent = pw; const pct = Math.min(100, bits / 128 * 100); bar.style.width = pct + '%'; bar.style.background = bits < 50 ? '#fca5a5' : bits < 80 ? '#fbbf24' : '#86efac';
      info.textContent = `${Math.round(bits)} bit entropi · ${bits < 50 ? 'zayıf' : bits < 80 ? 'orta' : bits < 110 ? 'güçlü' : 'çok güçlü'} · bilinen kalıp içermez`;
    }
    gen();
    ctx.el.append(card(out, h('div.spacer'), h('div.strength', bar), info, h('div.spacer'), row(btn('Yeni', gen, 'primary'), btn('Kopyala', () => copy(out.textContent)))), card(seg.el, k.el), card(...tg.map(t => t.el), note('Parolalar crypto.getRandomValues ile cihazda üretilir, saklanmaz ve hiçbir yere gönderilmez.')));
  } },

  '06.10': { mount(ctx) { // Rastgele koordinat
    let mode = 'earth'; const seg = segmented([['earth', 'Tüm Dünya'], ['near', 'Yakınımda']], mode, v => { mode = v; nb.hidden = v !== 'near'; });
    const lat0 = field('Merkez enlem', { value: '41.0082' }), lon0 = field('Merkez boylam', { value: '28.9784' }), rad = field('Yarıçap', { value: 5 }, 'km'); const nb = h('div', grid(3, lat0.el, lon0.el, rad.el)); nb.hidden = true;
    const out = readout('—', '', 'mid'), links = h('div.row');
    const go = () => {
      let lat, lon;
      if (mode === 'earth') { lat = Math.asin(2 * rfloat() - 1) * 180 / Math.PI; lon = rfloat() * 360 - 180; }
      else { const R = 6371, d = Math.sqrt(rfloat()) * num(rad.value) / R, th = rfloat() * 2 * Math.PI, la = num(lat0.value) * Math.PI / 180, lo = num(lon0.value) * Math.PI / 180;
        const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(th)), lo2 = lo + Math.atan2(Math.sin(th) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2)); lat = la2 * 180 / Math.PI; lon = ((lo2 * 180 / Math.PI + 540) % 360) - 180; }
      const s = `${lat.toFixed(5)}, ${lon.toFixed(5)}`; out.set(s); ctx.fb.tick(true);
      links.replaceChildren(btn('Kopyala', () => copy(s)), h('a.btn', { href: `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=6/${lat.toFixed(3)}/${lon.toFixed(3)}`, target: '_blank', rel: 'noopener', style: { display: 'inline-grid', placeItems: 'center', textDecoration: 'none' } }, 'Haritada aç'));
    };
    ctx.el.append(card(seg.el, nb), card(out.el, h('div.spacer'), row(btn('Üret', go, 'primary big')), links, note('Tüm Dünya modu küre yüzeyinde alan-eşit dağılım kullanır (kutuplara yığılma olmaz). Yaklaşık %71’i okyanusa düşer. Harita bağlantısı internet gerektirir.')));
  } },

  '06.11': { mount(ctx) { // Taş-kâğıt-makas
    const E = ['✊', '✋', '✌️'], N = ['Taş', 'Kâğıt', 'Makas']; let sc = { w: 0, l: 0, d: 0 }, busy = false;
    const st = h('div.rps', h('span', '✊'), h('span', '✊')), out = h('div.lot', 'Seç!'), score = h('p.note.center');
    const play = me => {
      if (busy) return; busy = true; const cpu = rint(3); st.firstChild.textContent = '✊'; st.lastChild.textContent = '✊'; st.classList.add('shake'); ctx.fb.haptic([10, 100, 10, 100, 10]);
      setTimeout(() => { st.classList.remove('shake'); st.firstChild.textContent = E[me]; st.lastChild.textContent = E[cpu]; const r = (me - cpu + 3) % 3; if (r === 0) { sc.d++; out.textContent = 'Berabere'; ctx.fb.tick(); } else if (r === 1) { sc.w++; out.textContent = `Kazandın! ${N[me]} > ${N[cpu]}`; ctx.fb.success(); } else { sc.l++; out.textContent = `Kaybettin: ${N[cpu]} > ${N[me]}`; ctx.fb.error(); } score.textContent = `Sen ${sc.w} · Cihaz ${sc.l} · Berabere ${sc.d}`; busy = false; }, 1100);
    };
    ctx.el.append(card(h('div.row.between', h('small', 'SEN'), h('small', 'CİHAZ')), st, out, score), card(grid(3, ...E.map((e, i) => h('button.btn.big', { type: 'button', style: { fontSize: '34px', minHeight: '84px' }, onclick: () => play(i) }, e)))));
  } },

  '06.12': { mount(ctx) { // Seçenek karıştırıcı
    const S = ctx.store, ta = textarea({ value: S.get('list', 'Birinci\nİkinci\nÜçüncü\nDördüncü\nBeşinci'), rows: 6 }), out = h('div.list');
    ta.addEventListener('input', () => S.set('list', ta.value));
    const go = () => { const r = shuffle(lines(ta.value)); out.replaceChildren(...r.map((x, i) => h('div.li', { style: { animation: `rise .5s ${i * 40}ms var(--ease) both` } }, h('b.mono', String(i + 1).padStart(2, '0')), h('div.grow', x)))); ctx.fb.success(); };
    ctx.el.append(card(ta, row(btn('Karıştır', go, 'primary'), btn('Sonucu kopyala', () => copy([...out.children].map(li => li.textContent.slice(2)).join('\n')), 'ghost'))), card(out, note('Fisher–Yates karıştırma, kriptografik rastgelelikle.')));
  } },
};
void stat; void fmt;
