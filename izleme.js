/* Paneldeki İzleme ekranı, yalnızca yukarıda seçili ağ: panelden kurulan havuzlar (Tron), bu tarayıcıda üretilen ve elle eklenen tokenların canlı fiyatı, işlemleri, cüzdan bakiyesi; müşteri için izleme bağlantısı.
   kolay-uret.js ve izle.js'ten sonra yüklenir. Yalnızca okur, işlem yapmaz. */
(() => {
const T = window.tpKolay, Z = window.tpIzle, ana = document.querySelector('main'); if (!T || !Z || !ana || window.tpIzleme) return;
const { agAnahtar, uretilenler, uretilenLogo, tokenSayfasi, kopDugme, disBag } = T, { AGLAR, kur, fiyatlar, adrUygun, dolar, yuzde, oku, yaz, el } = Z, EK = 'tp-izle-ek', GIZLI = 'tp-izle-gizli';
const kutu = el('section', { id: 'izlemeEkrani', hidden: true }); kutu.setAttribute('aria-label', 'İzleme'); const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}.t{border-top:1px solid light-dark(#d0d8e8,#2a3a68);padding:12px 0}.bas{display:grid;grid-template-columns:1fr auto;gap:2px 12px;width:100%;text-align:left;border:0;padding:6px 0;min-height:48px;background:none}.bas span{overflow-wrap:anywhere}.bas .sg{text-align:right;font-variant-numeric:tabular-nums}.y{color:light-dark(#0a7a45,#5fd39b)}.x{color:light-dark(#b3123f,#ff8fae)}.ic{padding:8px 0 4px}</style>
<div class="k"><h2 id="b">İzleme</h2><p class="s">Yalnızca yukarıda seçtiğin ağ gösterilir. Bu ekran yalnızca okur, cüzdan bağlamaz.</p></div>
<div class="k" id="hk" hidden><h3 style="margin-top:0">Havuzların</h3><div id="h"></div></div>
<div class="k" id="tk"><h3 style="margin-top:0">Tokenların</h3><p class="s" id="d" role="status"></p><div id="l"></div></div>
<div class="k" id="ekk"><label for="ad" id="adl" style="margin-top:0">Başka token izle</label><input id="ad" autocomplete="off" spellcheck="false"><div class="r"><button type="button" id="ek">Token ekle</button></div><p class="s" id="em" role="status"></p></div>`;
ana.after(kutu); const $ = i => kok.getElementById(i), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
document.head.append(el('style', { textContent: 'nav[data-izleme] a:not(#izlemeNav){background:transparent!important;color:inherit!important}' }));
const net = document.getElementById('net'), secili = () => agAnahtar() || net.value, agAdi = ag => T.AG[ag]?.ad || AGLAR[ag]?.ad || net.selectedOptions[0]?.textContent || '';
const dizi = k => { const l = oku(k, []); return Array.isArray(l) ? l : []; };
const hepsi = () => {
  const m = new Map(), gz = new Set(dizi(GIZLI)); for (const ag in AGLAR) { try { for (const [a, s] of uretilenler(ag)) if (adrUygun(ag, a)) m.set(ag + ' ' + a, { ag, adr: a, ad: s }); } catch { } }
  for (const x of dizi(EK)) if (x && adrUygun(x.ag, x.adr)) { const k = x.ag + ' ' + x.adr; m.set(k, { ...(m.get(k) || { ag: x.ag, adr: x.adr, ad: '' }), ek: 1 }); }
  return [...m].filter(([k]) => !gz.has(k)).map(([k, v]) => ({ k, ...v }));
};
const listele = () => hepsi().filter(x => x.ag === secili());
// Panelden kurulan SunSwap havuzları: kayıt ve fiyat tron-havuz.js'ten, fiyat doğrudan havuzun içinden
let hIz = '', hSon = 0, hl = [];
function havuzCiz() {
  const ag = secili(), l = (window.tpTronHavuz?.havuzlarim?.(ag) || []), y = JSON.stringify(l.map(k => [k.no, k.durum, k.cekildi])); if (y === hIz) return; hIz = y; hSon = 0; $('hk').hidden = !l.length;
  hl = l.map(k => { const fi = el('span', { className: 'sg', textContent: k.cekildi ? 'boş' : '...' }); return { k, fi, el: el('div', { className: 't bas' }, el('span', {}, el('b', { textContent: `${k.sembol} / ${k.para}` })), fi, el('span', { className: 's', textContent: `SunSwap ${k.surum || 'V2'}${k.ucret ? ` · %${(k.ucret / 10000).toLocaleString('tr-TR')}` : ''}${k.kanca ? ' · Hediye kuralı' : ''}${k.cekildi ? ' · Para geri çekildi' : ''}` }), el('span')) }; });
  $('h').replaceChildren(...hl.map(x => x.el));
}
async function havuzFiyat() {
  if (Date.now() - hSon < 15000) return; hSon = Date.now();
  for (const x of hl.filter(x => !x.k.cekildi)) { try { const f = await window.tpTronHavuz.fiyat(x.k); x.fi.textContent = f ? `1 ${x.k.sembol} = ${f} ${x.k.para}` : 'boş'; } catch { if (x.fi.textContent === '...') x.fi.textContent = 'okunamadı'; } }
}
let satirlar = [], iz = '', acikK = '', durdur = null, zam = 0;
const kapat1 = () => { durdur?.(); durdur = null; acikK = ''; for (const s of satirlar) { s.ic.replaceChildren(); s.b.setAttribute('aria-expanded', false); } };
let sonAg = '';
function ciz() {
  const ag = secili(), A = AGLAR[ag], l = listele(), y = ag + JSON.stringify(l.map(x => [x.k, x.ad, x.ek])); havuzCiz(); if (y === iz) return; iz = y; const eskiAcik = acikK; kapat1();
  $('b').textContent = `İzleme · ${agAdi(ag)}`; $('ekk').hidden = !A; $('adl').textContent = `Başka ${A?.ad || ''} tokenı izle`; $('ad').placeholder = A ? A.sol ? 'Token adresi' : A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres' : ''; if (ag !== sonAg) { sonAg = ag; $('ad').value = ''; $('em').textContent = ''; }
  $('d').textContent = l.length ? '' : A ? `${A.ad} ağında izlenecek token yok. Bu ağda ürettiğin tokenlar kendiliğinden görünür, başka tokenı aşağıdan ekleyebilirsin.` : 'Deneme ağındaki tokenların piyasa fiyatı olmaz. Canlı token fiyatı için yukarıdan gerçek ağı seç.';
  satirlar = l.map(x => {
    const ad = el('span', {}, el('b', { textContent: x.ad || 'Token' })), alt = el('span', { className: 's', textContent: kisa(x.adr) }), fi = el('span', { className: 'sg', textContent: '...' }), de = el('span', { className: 'sg' }), b = el('button', { type: 'button', className: 'bas' }, ad, fi, alt, de), ic = el('div', { className: 'ic' }), s = { ...x, b, ic, fi, de };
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
    ciz(); havuzFiyat(); if (Date.now() - son > 15000) { son = Date.now(); let hataVar = 0;
      await Promise.all(Object.keys(AGLAR).map(async ag => {
        const l = satirlar.filter(s => s.ag === ag); if (!l.length) return;
        try { const m = await fiyatlar(ag, l.map(s => s.adr)); for (const s of l) { const p = m.get(s.adr), d = p?.priceChange?.h24; s.fi.textContent = p ? dolar(Number(p.priceUsd)) : 'fiyatı yok'; s.de.textContent = d === undefined ? '' : yuzde(d); s.de.className = 'sg ' + (d < 0 ? 'x' : 'y'); if (p && !s.ad) { s.ad = String(p.baseToken.symbol || '').slice(0, 24); s.el.querySelector('b').textContent = s.ad || 'Token'; } } } catch { hataVar = 1; }
      })); if (satirlar.length) $('d').textContent = hataVar ? 'Bazı fiyatlar okunamadı, yeniden deneniyor.' : `Son güncelleme ${new Date().toLocaleTimeString('tr-TR')}`; }
  }
  if (!kutu.hidden) zam = setTimeout(tur, 1500);
};
$('ek').onclick = () => { const ag = secili(), a = $('ad').value.trim(); if (!adrUygun(ag, a)) { $('em').textContent = `Bu geçerli bir ${AGLAR[ag].ad} token adresi değil. Ağı ve adresi kontrol et.`; return; } const k = ag + ' ' + a; if (listele().some(x => x.k.toLowerCase() === k.toLowerCase())) { $('em').textContent = 'Bu token zaten listede.'; return; } yaz(GIZLI, dizi(GIZLI).filter(x => x !== k)); yaz(EK, [...dizi(EK), { ag, adr: a }]); $('ad').value = ''; $('em').textContent = 'Eklendi.'; ciz(); };
$('ad').onkeydown = e => { if (e.key === 'Enter') $('ek').click(); };
const goz = a => { if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-izleme', a); const b = document.getElementById('izlemeNav'); if (b) b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : ''; clearTimeout(zam); if (a) { iz = hIz = '-'; tur(); } else kapat1(); };
const nav = () => { if (document.getElementById('izlemeNav')) return; const t = document.querySelector('nav a[href="#tokenler"]'); if (!t) return; const b = el('a', { id: 'izlemeNav', href: '#izleme', textContent: 'İzleme' }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (kutu.hidden) goz(true); }; t.after(b); if (!kutu.hidden) goz(true); };
net.addEventListener('change', () => setTimeout(() => { if (!kutu.hidden) ciz(); }, 0)); setInterval(nav, 500); nav(); window.tpIzleme = { kapat: () => goz(false) };
})();
