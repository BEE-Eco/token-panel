/* Menü grupları: bütün satırlar yerinde durur, yalnızca başlıkların altında toplanır. kolay-uret.js'ten sonra yüklenir.
   Satırların kendisine, adresine ve ekranların dinleyicilerine dokunulmaz: sıra CSS ile verilir, kapalı grubun satırı gizlenir.
   Burada adı geçmeyen yeni bir satır Araçlar'da görünür, hiçbir satır kaybolmaz. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'); if (!T || !net || window.tpMenu) return;
const GRUP = [
  ['uret', 'Token kur', ['#kolay', '#uret']],
  ['token', 'Tokenler', ['#tokenler', '#izleme']],
  ['lansman', 'Lansman', ['#solo', '#dbc', '#flap', '#acik', '#kapali']],
  ['havuz', 'Havuz', ['#havuz']],
  ['gonder', 'Gönder', ['#transfer', '#toplu']],
  ['satis', 'Satış', ['#satis', '#satislar', 'satis.html']],
  ['arac', 'Araçlar', ['#adres', '#karsilik', '#sohbet', '#dosyalar', 'github']]
];
// Başka ağda çalışan satır kaybolmaz, yanında hangi ağda olduğu yazar
const etiket = (h, ag) => ['#flap', '#acik', '#kapali'].includes(h) && !/^bsc/.test(ag) ? 'BNB' : ['#satis', '#satislar'].includes(h) && /^tron/.test(ag) ? 'Tron\'da yok' : h === '#uret' && ag ? 'gelişmiş' : '';
const st = document.createElement('style'); let kural = '';
GRUP.forEach((g, i) => { for (let j = 0; j < 20; j++) kural += `nav [data-sira="${i}-${j}"]{order:${i * 20 + j}}`; });
let genis = ''; GRUP.forEach((g, i) => { for (let j = 1; j < 20; j++) genis += `nav a[data-sira="${i}-${j}"]{order:${500 + i * 20 + j}}`; });
st.textContent = kural + `nav a[data-kapali]{display:none!important}
nav .mg{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:none;color:#fff;font:inherit;font-weight:700;text-align:start;cursor:pointer;white-space:nowrap}nav .mg::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);flex:none}nav .mg[aria-expanded=true]::after{transform:rotate(45deg)}nav .mg[data-burada]{color:#40e0d0}
nav .mg:focus-visible{outline:3px solid #fff;outline-offset:-3px}nav a[data-etiket]::after{content:attr(data-etiket);margin-inline-start:auto;padding-inline-start:8px;font-size:12px;font-weight:600;opacity:.8;white-space:nowrap}
@media(hover:hover){nav .mg:hover{background:rgba(255,255,255,.14)}}
@media(min-width:801px){nav{display:flex!important;flex-direction:column;min-height:330px}nav .mg{min-height:38px}nav a[data-alt]{margin-inline-start:14px!important}}
@media(max-width:800px){nav{flex-wrap:wrap!important;overflow:visible!important;padding:6px!important;border-radius:12px}nav::before{content:"";order:400;flex-basis:100%;height:0}${genis}nav a[data-alt]{border:1px solid rgba(255,255,255,.35)}}`;
document.head.append(st);
const anah = a => { const h = a.getAttribute('href') || ''; return h.startsWith('#') ? h : /github\.com/.test(h) ? 'github' : h.split('/').pop().split(/[?#]/)[0]; };
let acik = null, secili = null, hep = false;
const yaz = (e, n, v) => { if (v === null ? e.hasAttribute(n) : e.getAttribute(n) !== v) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); };
function diz() {
  const n = document.querySelector('nav'); if (!n) return; const ag = T.agAnahtar(), l = [...n.querySelectorAll('a')], yer = new Map(GRUP.map(g => [g[0], []]));
  for (const a of l) { const h = anah(a), g = GRUP.find(x => x[2].includes(h)) || GRUP.at(-1), i = g[2].indexOf(h); yer.get(g[0]).push([i < 0 ? 15 : i, a, h]); }
  const sec = l.find(a => a.hasAttribute('data-turkuaz')) || null; if (sec && sec !== secili) { secili = sec; acik = GRUP.find(g => yer.get(g[0]).some(x => x[1] === sec))[0]; }
  GRUP.forEach(([k, ad], i) => {
    const s = yer.get(k).sort((x, y) => x[0] - y[0]), tek = s.length < 2; let b = n.querySelector(`.mg[data-g="${k}"]`);
    if (!b) { b = Object.assign(document.createElement('button'), { type: 'button', className: 'mg', textContent: ad }); b.dataset.g = k; b.onclick = () => { acik = acik === k ? '' : k; diz(); }; yaz(b, 'data-sira', i + '-0'); n.append(b); }
    if (b.hidden !== tek) b.hidden = tek; b.style.display = tek ? 'none' : ''; yaz(b, 'aria-expanded', String(hep || acik === k)); yaz(b, 'data-burada', s.some(x => x[1] === sec) ? '' : null);
    s.forEach(([, a, h], j) => { yaz(a, 'data-sira', i + '-' + (tek ? 0 : j + 1)); yaz(a, 'data-alt', tek ? null : ''); yaz(a, 'data-kapali', tek || hep || acik === k ? null : ''); yaz(a, 'data-etiket', etiket(h, ag) || null); });
  });
}
const nav = document.querySelector('nav'); let sira = 0; const iste = () => { if (!sira) sira = setTimeout(() => { sira = 0; diz(); }, 0); };
if (nav) new MutationObserver(iste).observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-turkuaz'] });
net.addEventListener('change', () => setTimeout(diz, 50)); setInterval(diz, 1000); diz();
window.tpMenu = { GRUP, hepsi: v => { hep = !!v; diz(); } };   // hepsi: panelin testi için bütün grupları açar
})();
