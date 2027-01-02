/* Menü sırası: bütün satırlar açıkta, token kurmadan araçlara doğru iş sırasıyla durur. kolay-uret.js'ten sonra yüklenir.
   Satırların kendisine, adresine ve ekranların dinleyicilerine dokunulmaz, sıra CSS ile verilir.
   Aynı işin iki ekranı (tek kişiye / listeye gönderme, satış linki / satışlarım) tek satırdan açılır, aralarında sekmeyle geçilir.
   Burada adı geçmeyen yeni bir satır en sonda görünür, hiçbir satır kaybolmaz. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main'); if (!T || !net || !ana || window.tpMenu) return;
const SIRA = [['#kolay', '#uret'], ['#tokenler'], ['#solo', '#dbc', '#flap', '#acik', '#kapali'], ['#havuz'], ['#transfer', '#toplu'], ['#satis', '#satislar', 'satis.html'], ['#adres', '#karsilik', '#sohbet', '#dosyalar', 'github']], DUZ = SIRA.flat();
// Başka ağda çalışan satırın yanında hangi ağda olduğu yazar
const etiket = (h, ag) => ['#flap', '#acik', '#kapali'].includes(h) && !/^bsc/.test(ag) ? 'BNB' : ['#satis', '#satislar'].includes(h) && /^tron/.test(ag) ? 'Tron\'da yok' : h === '#uret' && ag ? 'gelişmiş' : '';
// ana satır, menüde görünen adı, [sekme adı, satır, ekran]. Ekran: kendi gölge kökü olan ek ekran ya da panelin sayfaları
const CIFT = [
  { ad: 'Gönder', s: [['Tek kişiye', '#transfer', 'tokenTransfer'], ['Listeye (toplu)', '#toplu', 'topluGonderim']] },
  { ad: 'Satış', s: [['Link oluştur', '#satis', ''], ['Satışlarım', '#satislar', '']], sayfa: '#v-satis,#v-satislar,#v-esatis,#v-esatislar' }
];
const st = document.createElement('style');
st.textContent = [...DUZ, ''].map((_, i) => `nav a[data-sira="${i}"]{order:${i}}`).join('') + `nav a[data-etiket]::after{content:attr(data-etiket);margin-inline-start:auto;padding-inline-start:8px;font-size:12px;font-weight:600;opacity:.8;white-space:nowrap}nav a[data-gizli]{display:none!important}nav:not([data-olc]) a[data-vekil]:not(#menu-ust#menu-ust){background:#40e0d0!important;color:#0b1f4b!important}
@media(min-width:801px){nav{display:flex!important;flex-direction:column}nav a[data-bas]{position:relative;margin-top:11px!important}nav a[data-bas]::before{content:"";position:absolute;inset:-6px 14px auto;border-top:1px solid rgba(255,255,255,.22)}}
@media(max-width:800px){nav a{flex:none;white-space:nowrap}}`;
document.head.append(st);
const anah = a => { const h = a.getAttribute('href') || ''; return h.startsWith('#') ? h : /github\.com/.test(h) ? 'github' : h.split('/').pop().split(/[?#]/)[0]; };
const yaz = (e, n, v) => { if (v === null ? e.hasAttribute(n) : e.getAttribute(n) !== v) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); };
const SEKME = 'display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px', DUGME = 'min-height:44px;font:inherit;font-weight:700;border:1px solid #0b1f4b;border-radius:10px;padding:8px 18px;cursor:pointer;';
function sekme(yer, c, acik) {                 // yer: sekmelerin gireceği kök
  let k = [...yer.children].find(x => x.hasAttribute('data-sekme'));   // :scope gölge kökünde çalışmaz
  if (!k) { k = document.createElement('div'); k.setAttribute('data-sekme', ''); k.setAttribute('role', 'group'); k.setAttribute('aria-label', c.ad); k.style.cssText = SEKME;
    for (const [m, h] of c.s) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: m }); b.dataset.h = h; b.onclick = () => document.querySelector(`nav a[href="${h}"]`)?.click(); k.append(b); }
    yer === ana ? yer.prepend(k) : yer.querySelector('.k').before(k); }
  for (const b of k.children) { const s = b.dataset.h === acik; if (b.getAttribute('aria-pressed') !== String(s)) { b.setAttribute('aria-pressed', s); b.style.cssText = DUGME + (s ? 'background:#0b1f4b;color:#fff' : 'background:transparent;color:light-dark(#0b1f4b,#fff)'); } }
  return k;
}
function ciftler() {
  for (const c of CIFT) {
    const a = c.s.map(x => document.querySelector(`nav a[href="${x[1]}"]`)), var_ = a.filter(Boolean), iki = var_.length === 2; if (!var_.length) continue;
    if (var_[0].textContent !== c.ad) var_[0].textContent = c.ad; yaz(var_[0], 'data-gizli', null); if (iki) yaz(a[1], 'data-gizli', ''); yaz(var_[0], 'data-vekil', iki && a[1].hasAttribute('data-turkuaz') ? '' : null);
    if (c.sayfa) { const v = [...ana.querySelectorAll(c.sayfa)].find(x => x.offsetParent), k = ana.querySelector(':scope > [data-sekme]'); if (v) sekme(ana, c, /satislar$/.test(v.id) ? '#satislar' : '#satis').hidden = false; else if (k) k.hidden = true; if (k) k.style.display = k.hidden ? 'none' : 'flex'; }
    else for (const [, h, id] of c.s) { const r = document.getElementById(id)?.shadowRoot; if (r) { const k = sekme(r, c, h); k.style.display = iki ? 'flex' : 'none'; } }
  }
}
function diz() {
  ciftler();
  const ag = T.agAnahtar(), l = [...document.querySelectorAll('nav a')].map(a => { const h = anah(a), i = DUZ.indexOf(h); return { a, h, i: i < 0 ? DUZ.length : i, g: SIRA.findIndex(x => x.includes(h)) }; }).sort((x, y) => x.i - y.i);
  l.forEach((x, n) => { yaz(x.a, 'data-sira', String(x.i)); yaz(x.a, 'data-etiket', etiket(x.h, ag) || null); yaz(x.a, 'data-bas', n && l[n - 1].g !== x.g ? '' : null); });   // data-bas: konu değişen yerde ince çizgi
}
const nav = document.querySelector('nav'); let sira = 0; const iste = () => { if (!sira) sira = setTimeout(() => { sira = 0; diz(); }, 0); };
if (nav) new MutationObserver(iste).observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-turkuaz'] }); document.addEventListener('click', () => setTimeout(diz, 30), true);
net.addEventListener('change', () => setTimeout(diz, 50)); setInterval(diz, 1000); diz();
window.tpMenu = { DUZ };
})();
