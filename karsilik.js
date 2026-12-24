/* Karşılık Göstergesi: Ethereum, Base, BNB ve Tron. Solana'daki ekran panelin kendisindedir, ona dokunmaz.
   Yalnızca ağdan okur: cüzdan bağlamaz, işlem imzalatmaz. kolay-uret.js'ten sonra yüklenir.
   Tek Kişilik Lansman yalnızca Solana'dadır; diğer ağlarda o satır bunu söyler. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !net || !ana || document.getElementById('karsilikEkran')) return;
const { AG, agAnahtar, istek, rpc, tGoster, hata } = T;
let E;
const VARLIK = { 'eth-main': '0xdAC17F958D2ee523a2206206994597C13D831ec7', 'base-main': '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  'bsc-main': '0x55d398326f99059fF775485246999027B3197955', 'tron-main': 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' };
const VARLIK_AD = { 'eth-main': 'USDT', 'base-main': 'USDC', 'bsc-main': 'USDT', 'tron-main': 'USDT' };
const oku = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const dizi = k => { const v = oku(k); return Array.isArray(v) ? v : []; };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4);

/* ---------- adres ve ağ okuma ---------- */
// Yazılan adresi denetler; ağa gönderilecek 0x biçimini döndürür
function adresCoz(A, metin, ne) {
  const a = metin.trim(), yanlis = () => hata(`${ne} geçerli bir ${A.ad} adresi değil.`);
  try {
    if (!A.tron) return E.getAddress(a).toLowerCase();
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) throw 0;
    const x = '0x' + E.toBeHex(E.decodeBase58(a), 25).slice(4, 44);
    if (tGoster(x) !== a) throw 0;
    return x;
  } catch { throw yanlis(); }
}
const goster = (A, a) => A.tron ? (a.startsWith('T') ? a : tGoster(a)) : E.getAddress(a);
async function cagir(A, hedef, veri) {
  if (!A.tron) return rpc(A, 'eth_call', { to: hedef, data: veri }, 'latest');
  const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: '41' + hedef.slice(2), data: veri.slice(2) });
  return '0x' + (r.constant_result?.[0] || '');
}
const imza = s => E.id(s).slice(0, 10);
async function sayiOku(A, hedef, ad, ...adres) {
  let c;
  try { c = await cagir(A, hedef, imza(ad) + adres.map(a => a.slice(2).padStart(64, '0')).join('')); }
  catch (e) { if (!e.rpc) throw e; c = ''; }
  if (!/^0x[0-9a-fA-F]{64}/.test(c || '')) throw hata(`${goster(A, hedef)} adresinde bu ağda bir token bulunamadı.`);
  return BigInt(c.slice(0, 66));
}
async function sembolOku(A, hedef) {
  try {
    const c = await cagir(A, hedef, imza('symbol()'));
    const s = c.length > 130 ? E.AbiCoder.defaultAbiCoder().decode(['string'], c)[0] : E.toUtf8String(E.getBytes(c.slice(0, 66)).filter(b => b));
    return s.slice(0, 16);
  } catch { return ''; }
}

/* ---------- panelin bu tarayıcıdaki token kayıtları (yalnızca okunur) ---------- */
function kayitlar(ag) {
  const A = AG[ag], m = new Map();
  const ekle = (adr, sahip, ad) => {
    try {
      const a = adresCoz(A, A.tron && /^0x/.test(adr) ? tGoster(adr) : String(adr), 'Token');
      const o = m.get(a) || { a, sahip: '', ad: '' };
      o.sahip ||= sahip || ''; o.ad ||= String(ad || '').slice(0, 30); m.set(a, o);
    } catch { }
  };
  const bas = A.tron ? `tp:tron:${ag}:` : `tp:evm:${ag}:`;
  let anahtarlar = []; try { anahtarlar = Object.keys(localStorage); } catch { }
  for (const k of anahtarlar) if (k.startsWith(bas)) for (const x of dizi(k)) if (x?.a) ekle(x.a, k.slice(bas.length), x.symbol || x.name);
  for (const yer of ['kolay-uret', 'egri-lansman']) for (const x of dizi(yer)) if (x?.ag === ag && x.durum === 'tamam' && x.adr) ekle(x.adr, x.f?.sahip, x.f?.sembol);
  return [...m.values()];
}

/* ---------- ekran ---------- */
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'karsilikEkran', hidden: true });
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}#bas{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}
.sat{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-bottom:1px solid #d0d8e8}.sat b{text-align:right;overflow-wrap:anywhere}
select{width:100%;min-height:48px;font:inherit;border:1px solid #d0d8e8;border-radius:10px;padding:8px 12px;background:#fff;color:#0b1f4b}#s{margin-top:18px}#oran{font-size:24px;font-weight:800;margin:0 0 6px}.iyi{color:#0a7a4b}.kotu{color:#c4124f}.onay{display:flex;gap:10px;align-items:center;margin-top:14px}.onay input{width:20px;height:20px;flex:none;margin:0;min-height:0}.onay label{margin:0}</style>
<div id="ks" class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2>
<p class="s">Her token için kasada yeterli karşılık olup olmadığını gösterir. Yalnızca ağdan okur; cüzdan bağlamaz, işlem imzalatmaz.</p>
<form id="f" novalidate><label for="tok">Token</label><select id="tok"></select>
<div id="elleKutu" hidden><label for="adr">Token adresi</label><input id="adr" autocomplete="off" spellcheck="false"></div>
<label for="kasa">Kasa cüzdan adresi</label><input id="kasa" autocomplete="off" spellcheck="false">
<label for="var">Karşılık varlığı (token adresi)</label><input id="var" autocomplete="off" spellcheck="false"><p class="s" id="varNot"></p>
<label for="ref">Referans fiyat (1 token = ? karşılık)</label><input id="ref" inputmode="decimal" autocomplete="off" value="1">
<label for="havuz">Sabit havuzdaki karşılık (elle, isteğe bağlı)</label><input id="havuz" inputmode="decimal" autocomplete="off" placeholder="Boş kalabilir">
<div class="onay"><input type="checkbox" id="dus" checked><label for="dus">Benim ve kasanın elindeki satılmamış tokenlar dolaşımdan düşülsün</label></div>
<div id="benKutu"><label for="ben">Kendi cüzdan adresin</label><input id="ben" autocomplete="off" spellcheck="false" placeholder="Boşsa yalnızca kasadaki düşülür"></div>
<button id="bas">Hesapla</button></form><div id="d" role="status" hidden></div><div id="s" hidden></div></div>
<div id="yok" class="k" hidden><h2>Tek Kişilik Lansman</h2><p>Bu bölüm yalnızca Solana'da var. <span id="yokAg"></span> ağında lansman için Eğrili Lansman'ı kullan: fiyat gerçek alımlarla oluşur.</p><div class="r"><button type="button" id="egriAc">Eğrili Lansman'ı aç</button></div></div>`;
const $ = i => kok.getElementById(i);
ana.after(kutu);

let acik = '', acikAg = '', liste = [], no = 0;
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').textContent = m; $('d').hidden = !m; };
const sonucSil = () => { no++; $('s').hidden = true; $('s').replaceChildren(); yaz(''); $('bas').disabled = false; };

// "1.000.000", "1,5", "0.001" biçimlerini sabit ondalıklı tam sayıya çevirir
function tutar(metin, ondalik, ne, binlik) {
  let s = metin.trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s) || (binlik && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, '');
  if (!/^\d{1,18}(\.\d+)?$/.test(s)) throw hata(`${ne} alanına sayı yaz.`);
  const [tam, kesir = ''] = s.split('.');
  return BigInt(tam + kesir.slice(0, ondalik).padEnd(ondalik, '0'));
}
const say = (v, ondalik) => Number(E.formatUnits(v, ondalik)).toLocaleString('tr-TR', { maximumFractionDigits: 6 });

function varNotYaz() {
  const v = VARLIK[acikAg];
  $('varNot').textContent = v && $('var').value.trim() === v ? `Hazır gelen adres: ${AG[acikAg].ad} ağındaki ${VARLIK_AD[acikAg]}.`
    : AG[acikAg].test ? 'Deneme ağında gerçek dolar tokenı yok; denemek için panelde bir token üretip adresini yaz.' : '';
}
function secildi() {
  const x = liste[$('tok').value], elle = !x;
  $('elleKutu').hidden = !elle;
  $('ben').value = x?.sahip ? goster(AG[acikAg], x.sahip) : '';
  sonucSil();
}
async function hazirla() {
  const ag = acikAg, A = AG[ag], onceki = liste[$('tok').value]?.a;
  liste = kayitlar(ag);
  const secenek = liste.map((x, n) => new Option(`${x.ad || 'Token'} · ${kisa(goster(A, x.a))}`, n));
  $('tok').replaceChildren(...secenek, new Option('Başka token (adres gir)', 'elle'));
  const i = liste.findIndex(x => x.a === onceki); if (i >= 0) $('tok').value = i;
  secildi();
  for (const [n, x] of liste.slice(0, 15).entries()) if (!x.ad) sembolOku(A, x.a).then(s => { if (s && ag === acikAg && liste[n] === x) { x.ad = s; secenek[n].textContent = `${s} · ${kisa(goster(A, x.a))}`; } });
}
function doldur() {
  const A = AG[acikAg], eski = oku('tp-karsilik')?.[acikAg] || {};
  $('b').textContent = `Karşılık Göstergesi · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : '';
  $('yokAg').textContent = A.ad;
  $('kasa').value = eski.kasa || ''; $('var').value = eski.varlik || VARLIK[acikAg] || ''; $('ref').value = eski.ref || '1'; $('havuz').value = eski.havuz || ''; $('adr').value = '';
  $('kasa').placeholder = $('adr').placeholder = A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres';
  liste = []; $('tok').replaceChildren(); varNotYaz();
}

async function hesapla() {
  sonucSil();
  const ben_ = ++no, ag = acikAg, A = { ...AG[ag], anahtar: ag };
  $('bas').disabled = true;
  try {
    E = await T.ethers();
    const x = liste[$('tok').value];
    const token = x ? x.a : adresCoz(A, $('adr').value, 'Token adresi');
    const kasa = adresCoz(A, $('kasa').value, 'Kasa adresi');
    const varlik = adresCoz(A, $('var').value, 'Karşılık varlığı');
    if (varlik === token) throw hata('Karşılık varlığı tokenın kendisi olamaz.');
    const ben = $('dus').checked && $('ben').value.trim() ? adresCoz(A, $('ben').value, 'Kendi cüzdan adresin') : '';
    yaz('Ağdan okunuyor...');
    const [od, arz, od2, kasada, sem, semV] = await Promise.all([sayiOku(A, token, 'decimals()'), sayiOku(A, token, 'totalSupply()'),
      sayiOku(A, varlik, 'decimals()'), sayiOku(A, varlik, 'balanceOf(address)', kasa), sembolOku(A, token), sembolOku(A, varlik)]);
    if (od > 36n || od2 > 36n) throw hata('Token ondalığı beklenenden büyük, hesap yapılmadı.');
    const d = Number(od), dv = Number(od2);
    const dusulecek = $('dus').checked ? [...new Set([kasa, ben].filter(Boolean))] : [];
    const dusulen = (await Promise.all(dusulecek.map(a => sayiOku(A, token, 'balanceOf(address)', a)))).reduce((t, v) => t + v, 0n);
    const ref = tutar($('ref').value, 18, 'Referans fiyat'), elle = $('havuz').value.trim() ? tutar($('havuz').value, dv, 'Sabit havuz', true) : 0n;
    if (ref <= 0n) throw hata('Referans fiyat sıfırdan büyük olmalı.');
    if (ben_ !== no) return;
    const dolasim = arz > dusulen ? arz - dusulen : 0n, payda = 10n ** BigInt(d + 18);
    const gereken = (dolasim * ref * 10n ** BigInt(dv) + payda - 1n) / payda, toplam = kasada + elle;
    const ad = sem || 'token', adV = semV || 'karşılık';
    const sat = (a, b) => el('div', { className: 'sat' }, el('span', { textContent: a }), el('b', { textContent: b }));
    const bas = !gereken ? el('p', { id: 'oran', className: 'iyi', textContent: 'Dolaşımda token yok, karşılık gerekmiyor.' })
      : el('p', { id: 'oran', className: toplam >= gereken ? 'iyi' : 'kotu', textContent: `${toplam >= gereken ? 'Karşılık yeterli' : 'Karşılık eksik'}: %${(Number(toplam * 10000n / gereken) / 100).toLocaleString('tr-TR')}` });
    const satirlar = [bas, sat('Toplam arz', `${say(arz, d)} ${ad}`), sat('Dolaşımdaki', `${say(dolasim, d)} ${ad}`),
      sat(`Gereken (1 ${ad} = ${say(ref, 18)} ${adV})`, `${say(gereken, dv)} ${adV}`), sat('Kasada (ağdan okundu)', `${say(kasada, dv)} ${adV}`)];
    if (elle) satirlar.push(sat('Sabit havuz (elle yazdın, doğrulanmadı)', `${say(elle, dv)} ${adV}`));
    if (toplam < gereken) satirlar.push(sat('Eksik', `${say(gereken - toplam, dv)} ${adV}`));
    $('s').replaceChildren(...satirlar); $('s').hidden = false; yaz('');
    try { localStorage.setItem('tp-karsilik', JSON.stringify({ ...oku('tp-karsilik'), [ag]: { kasa: $('kasa').value.trim(), varlik: $('var').value.trim(), ref: $('ref').value.trim(), havuz: $('havuz').value.trim() } })); } catch { }
  } catch (e) { if (ben_ === no) yaz(e?.bizim ? e.message : 'Ağdan okunamadı: ' + String(e?.message || e).slice(0, 160), 1); }
  if (ben_ === no) $('bas').disabled = false;
}
$('f').onsubmit = e => { e.preventDefault(); if (acikAg) hesapla(); };
$('tok').onchange = secildi;
$('dus').onchange = () => { $('benKutu').hidden = !$('dus').checked; sonucSil(); };
$('var').oninput = () => { varNotYaz(); sonucSil(); };
for (const i of ['adr', 'kasa', 'ref', 'havuz', 'ben']) $(i).oninput = sonucSil;
$('egriAc').onclick = () => document.querySelector('nav a[href="#dbc"]')?.click();

/* ---------- menü ---------- */
const BIZIM = ['#karsilik', '#solo'];
document.head.append(el('style', { textContent: 'nav[data-karsilik] a:not([data-secili]){background:transparent!important;color:inherit!important}nav a[data-bizim]{opacity:1!important;pointer-events:auto!important;cursor:pointer}nav a[data-bizim] .kar-yakinda{display:none!important}nav a[data-bizim][href="#solo"]{white-space:nowrap}nav a[data-bizim][href="#solo"]::after{content:"Solana";margin-left:auto;font-size:11px;opacity:.7}' }));
const satir = h => document.querySelector(`nav a[href="${h}"]`);
function rozet() {
  const bizim = !!agAnahtar();
  for (const h of BIZIM) {
    const a = satir(h); if (!a) continue;
    for (const c of a.querySelectorAll('*')) if (/^yakında$/i.test(c.textContent.trim())) c.classList.add('kar-yakinda');
    a.toggleAttribute('data-bizim', bizim);
  }
}
function isaretle(h) {
  const nav = document.querySelector('nav'); nav?.toggleAttribute('data-karsilik', !!h);
  for (const x of BIZIM) { const a = satir(x); if (!a) continue; const s = x === h; a.toggleAttribute('data-secili', s); a.style.background = s ? '#0b1f4b' : ''; a.style.color = s ? '#fff' : ''; }
}
function kapat() {
  if (kutu.hidden) return;
  kutu.hidden = true; acik = ''; ana.style.display = ''; isaretle(''); sonucSil();
}
// Panelin diğer ek ekranları açıksa kapatılır
function digerleriniKapat() {
  for (const [id, nit, sec] of [['kolayUret', 'data-kolay', '#kolayNav'], ['egriLansman', 'data-egri', 'nav a[href="#dbc"]']]) {
    const k = document.getElementById(id); if (k) k.hidden = true;
    document.querySelector('nav')?.removeAttribute(nit);
    const a = document.querySelector(sec); if (a) { a.style.background = ''; a.style.color = ''; }
  }
}
async function ac(h) {
  const ag = agAnahtar(); if (!ag) return;
  digerleriniKapat();
  const yeni = ag !== acikAg; acik = h; kutu.hidden = false; ana.style.display = 'none'; isaretle(h);
  kutu.setAttribute('aria-label', h === '#solo' ? 'Tek Kişilik Lansman' : 'Karşılık Göstergesi');
  $('ks').hidden = h !== '#karsilik'; $('yok').hidden = h !== '#solo';
  try { E = await T.ethers(); } catch (e) { yaz(e.message, 1); return; }
  if (agAnahtar() !== ag) return;
  if (yeni) { acikAg = ag; doldur(); }
  if (h === '#karsilik') hazirla();
}
// window üzerinde dinlenir: diğer ekranların belge dinleyicilerinden önce çalışır
addEventListener('click', e => {
  const a = e.target.closest?.('nav a'); if (!a || a.id === 'botNav') return;
  const h = a.getAttribute('href');
  if (BIZIM.includes(h) && agAnahtar()) { e.preventDefault(); e.stopImmediatePropagation(); ac(h); } else kapat();
}, true);
function agDegis() {
  rozet();
  const ag = agAnahtar();
  if (!kutu.hidden && !ag) { const h = acik; kapat(); acikAg = ''; satir(h)?.click(); }
  else if (!kutu.hidden && ag !== acikAg) ac(acik);
}
net.addEventListener('change', () => setTimeout(agDegis, 0));
setInterval(agDegis, 400);
rozet();
})();
