/* Paneldeki İzleme ekranı: bu tarayıcıda üretilen ve elle eklenen tokenların canlı fiyatı, işlemleri, cüzdan bakiyesi; müşteri için izleme bağlantısı.
   kolay-uret.js ve izle.js'ten sonra yüklenir. Yalnızca okur, işlem yapmaz. */
(() => {
const T = window.tpKolay, Z = window.tpIzle, ana = document.querySelector('main'); if (!T || !Z || !ana || window.tpIzleme) return;
const { uretilenler, uretilenLogo, tokenSayfasi, kopDugme, disBag } = T, { AGLAR, kur, fiyatlar, adrUygun, dolar, yuzde, oku, yaz, el } = Z, EK = 'tp-izle-ek', GIZLI = 'tp-izle-gizli';
const kutu = el('section', { id: 'izlemeEkrani', hidden: true }); kutu.setAttribute('aria-label', 'İzleme'); const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit;box-sizing:border-box}
.t{border-top:1px solid light-dark(#d0d8e8,#2a3a68);padding:12px 0}.bas{display:grid;grid-template-columns:1fr auto;gap:2px 12px;width:100%;text-align:left;border:0;padding:6px 0;min-height:48px;background:none}.bas span{overflow-wrap:anywhere}.bas .sg{text-align:right;font-variant-numeric:tabular-nums}.y{color:light-dark(#0a7a45,#5fd39b)}.x{color:light-dark(#b3123f,#ff8fae)}.ic{padding:8px 0 4px}</style>
<div class="k"><h2>İzleme</h2><p class="s">Gerçek ağlardaki tokenların canlı durumu. Bu ekran yalnızca okur, cüzdan bağlamaz. Ayrıntı için tokena bas.</p><p class="s" id="d" role="status"></p><div id="l"></div></div>
<div class="k"><label for="ag" style="margin-top:0">Başka token izle</label><select id="ag"></select><label for="ad">Token adresi</label><input id="ad" autocomplete="off" spellcheck="false"><div class="r"><button type="button" id="ek">Token ekle</button></div><p class="s" id="em" role="status"></p></div>`;
ana.after(kutu); const $ = i => kok.getElementById(i), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
document.head.append(el('style', { textContent: 'nav[data-izleme] a:not(#izlemeNav){background:transparent!important;color:inherit!important}' }));
$('ag').append(...Object.entries(AGLAR).map(([k, A]) => new Option(A.ad, k)));
const dizi = k => { const l = oku(k, []); return Array.isArray(l) ? l : []; };
const listele = () => {
  const m = new Map(), gz = new Set(dizi(GIZLI)); for (const ag in AGLAR) { try { for (const [a, s] of uretilenler(ag)) if (adrUygun(ag, a)) m.set(ag + ' ' + a, { ag, adr: a, ad: s }); } catch { } }
  for (const x of dizi(EK)) if (x && adrUygun(x.ag, x.adr)) { const k = x.ag + ' ' + x.adr; m.set(k, { ...(m.get(k) || { ag: x.ag, adr: x.adr, ad: '' }), ek: 1 }); }
  return [...m].filter(([k]) => !gz.has(k)).map(([k, v]) => ({ k, ...v }));
};
let satirlar = [], iz = '', acikK = '', durdur = null, zam = 0;
const kapat1 = () => { durdur?.(); durdur = null; acikK = ''; for (const s of satirlar) { s.ic.replaceChildren(); s.b.setAttribute('aria-expanded', false); } };
function ciz() {
  const l = listele(), y = JSON.stringify(l.map(x => [x.k, x.ad, x.ek])); if (y === iz) return; iz = y; const eskiAcik = acikK; kapat1();
  $('d').textContent = l.length ? '' : 'Henüz izlenecek token yok. Gerçek ağda ürettiğin tokenlar burada kendiliğinden görünür, başka tokenı aşağıdan ekleyebilirsin. Deneme ağı tokenlarının fiyatı olmadığı için burada yer almaz.';
  satirlar = l.map(x => {
    const ad = el('span', {}, el('b', { textContent: x.ad || 'Token' })), alt = el('span', { className: 's', textContent: `${AGLAR[x.ag].ad} · ${kisa(x.adr)}` }), fi = el('span', { className: 'sg', textContent: '...' }), de = el('span', { className: 'sg' }), b = el('button', { type: 'button', className: 'bas' }, ad, fi, alt, de), ic = el('div', { className: 'ic' }), s = { ...x, b, ic, fi, de };
    b.setAttribute('aria-expanded', false); b.onclick = () => { const ac = acikK !== x.k; kapat1(); if (ac) ayrinti(s); }; s.el = el('div', { className: 't' }, b, ic); return s;
  });
  $('l').replaceChildren(...satirlar.map(s => s.el)); const e = satirlar.find(s => s.k === eskiAcik); if (e) ayrinti(e); son = 0;
}
function ayrinti(s) {
  acikK = s.k; s.b.setAttribute('aria-expanded', true); const yer = el('div'), link = tokenSayfasi(s.ag, s.adr);
  const kal = el('button', { type: 'button', textContent: 'Listeden çıkar' }); kal.onclick = () => { yaz(EK, dizi(EK).filter(x => x.ag + ' ' + x.adr !== s.k)); if (uretilenler(s.ag).some(([a]) => a === s.adr)) yaz(GIZLI, [...dizi(GIZLI), s.k]); ciz(); };
  s.ic.append(el('div', { className: 'r', style: 'margin-bottom:14px' }, kopDugme('Müşteri izleme bağlantısını kopyala', link), disBag('Müşterinin gördüğü sayfa', link), kal), yer);
  durdur = kur(yer, { ag: s.ag, adr: s.adr, sembol: s.ad });
}
let son = 0; const tur = async () => {
  if (!kutu.hidden && !document.hidden) {
    ciz(); if (Date.now() - son > 15000) { son = Date.now(); let hataVar = 0;
      await Promise.all(Object.keys(AGLAR).map(async ag => {
        const l = satirlar.filter(s => s.ag === ag); if (!l.length) return;
        try { const m = await fiyatlar(ag, l.map(s => s.adr)); for (const s of l) { const p = m.get(s.adr), d = p?.priceChange?.h24; s.fi.textContent = p ? dolar(Number(p.priceUsd)) : 'fiyatı yok'; s.de.textContent = d === undefined ? '' : yuzde(d); s.de.className = 'sg ' + (d < 0 ? 'x' : 'y'); if (p && !s.ad) { s.ad = String(p.baseToken.symbol || '').slice(0, 24); s.el.querySelector('b').textContent = s.ad || 'Token'; } } } catch { hataVar = 1; }
      })); if (satirlar.length) $('d').textContent = hataVar ? 'Bazı fiyatlar okunamadı, yeniden deneniyor.' : `Son güncelleme ${new Date().toLocaleTimeString('tr-TR')}`; }
  }
  if (!kutu.hidden) zam = setTimeout(tur, 1500);
};
$('ek').onclick = () => { const ag = $('ag').value, a = $('ad').value.trim(); if (!adrUygun(ag, a)) { $('em').textContent = `Bu geçerli bir ${AGLAR[ag].ad} token adresi değil. Ağı ve adresi kontrol et.`; return; } const k = ag + ' ' + a; if (listele().some(x => x.k.toLowerCase() === k.toLowerCase())) { $('em').textContent = 'Bu token zaten listede.'; return; } yaz(GIZLI, dizi(GIZLI).filter(x => x !== k)); yaz(EK, [...dizi(EK), { ag, adr: a }]); $('ad').value = ''; $('em').textContent = 'Eklendi.'; ciz(); };
$('ad').onkeydown = e => { if (e.key === 'Enter') $('ek').click(); };
const goz = a => { if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-izleme', a); const b = document.getElementById('izlemeNav'); if (b) b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : ''; clearTimeout(zam); if (a) { iz = ''; tur(); } else kapat1(); };
const nav = () => { if (document.getElementById('izlemeNav')) return; const t = document.querySelector('nav a[href="#tokenler"]'); if (!t) return; const b = el('a', { id: 'izlemeNav', href: '#izleme', textContent: 'İzleme' }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (kutu.hidden) goz(true); }; t.after(b); if (!kutu.hidden) goz(true); };
setInterval(nav, 500); nav(); window.tpIzleme = { kapat: () => goz(false) };
})();
