/* Menü sırası: bütün satırlar açıkta, token kurmadan araçlara doğru iş sırasıyla durur. kolay-uret.js'ten sonra yüklenir.
   Satırların kendisine, adresine ve ekranların dinleyicilerine dokunulmaz, sıra CSS ile verilir.
   Burada adı geçmeyen yeni bir satır en sonda görünür, hiçbir satır kaybolmaz. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'); if (!T || !net || window.tpMenu) return;
const SIRA = [['#kolay', '#uret'], ['#tokenler', '#izleme'], ['#solo', '#dbc', '#flap', '#acik', '#kapali'], ['#havuz'], ['#transfer', '#toplu'], ['#satis', '#satislar', 'satis.html'], ['#adres', '#karsilik', '#sohbet', '#dosyalar', 'github']], DUZ = SIRA.flat();
// Başka ağda çalışan satırın yanında hangi ağda olduğu yazar
const etiket = (h, ag) => ['#flap', '#acik', '#kapali'].includes(h) && !/^bsc/.test(ag) ? 'BNB' : ['#satis', '#satislar'].includes(h) && /^tron/.test(ag) ? 'Tron\'da yok' : h === '#uret' && ag ? 'gelişmiş' : '';
const st = document.createElement('style');
st.textContent = [...DUZ, ''].map((_, i) => `nav a[data-sira="${i}"]{order:${i}}`).join('') + `nav a[data-etiket]::after{content:attr(data-etiket);margin-inline-start:auto;padding-inline-start:8px;font-size:12px;font-weight:600;opacity:.8;white-space:nowrap}
@media(min-width:801px){nav{display:flex!important;flex-direction:column}nav a[data-bas]{position:relative;margin-top:11px!important}nav a[data-bas]::before{content:"";position:absolute;inset:-6px 14px auto;border-top:1px solid rgba(255,255,255,.22)}}
@media(max-width:800px){nav a{flex:none;white-space:nowrap}}`;
document.head.append(st);
const anah = a => { const h = a.getAttribute('href') || ''; return h.startsWith('#') ? h : /github\.com/.test(h) ? 'github' : h.split('/').pop().split(/[?#]/)[0]; };
const yaz = (e, n, v) => { if (v === null ? e.hasAttribute(n) : e.getAttribute(n) !== v) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); };
function diz() {
  const ag = T.agAnahtar(), l = [...document.querySelectorAll('nav a')].map(a => { const h = anah(a), i = DUZ.indexOf(h); return { a, h, i: i < 0 ? DUZ.length : i, g: SIRA.findIndex(x => x.includes(h)) }; }).sort((x, y) => x.i - y.i);
  l.forEach((x, n) => { yaz(x.a, 'data-sira', String(x.i)); yaz(x.a, 'data-etiket', etiket(x.h, ag) || null); yaz(x.a, 'data-bas', n && l[n - 1].g !== x.g ? '' : null); });   // data-bas: konu değişen yerde ince çizgi
}
const nav = document.querySelector('nav'); if (nav) new MutationObserver(diz).observe(nav, { childList: true });
net.addEventListener('change', () => setTimeout(diz, 50)); setInterval(diz, 1000); diz();
window.tpMenu = { DUZ };
})();
