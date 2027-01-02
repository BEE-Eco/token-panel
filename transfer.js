/* Token Transfer: Ethereum, Base, BNB Chain ve Tron. kolay-uret.js'ten sonra yüklenir, özel anahtar istemez.
   Logo zincirde taşınmaz: gönderenin cüzdanına logosuyla eklenir, alıcıya da tokenı logosuyla ekleyen sayfanın bağlantısı verilir. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !net || !ana || window.tpTransfer) return;
const { AG, agAnahtar, bek, hata, istek, rpc, bagla, tronBul, evmUcret, evmSec, evmSayi, tronSatir, cuzdanaEkle, tokenSayfasi, logoAdresi, GECIT, kopDugme, disBag, enerji, sayiYaz, byt, uretilenler, uretilenLogo, goster, tCoz } = T;
let E, acikAg = '', mesgul = false, bagli = '', bilgi = null, bilNo = 0, plan = null;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'tokenTransfer', hidden: true }); kutu.setAttribute('aria-label', 'Token Transfer');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}#tk{display:flex;gap:12px;align-items:center;margin-top:14px}#tk img{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:none}
#oz{margin-top:14px;padding:14px;border-radius:10px;border:2px solid #e0115f}#oz p{margin:6px 0}#mk{flex:1 1 160px;width:auto}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2><p class="s">Tokenı seç, alıcıyı ve miktarı yaz, cüzdanında onayla.</p>
<div class="r"><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div><div id="ts"></div>
<form id="f" novalidate><label for="to">Token</label><select id="to"></select><div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false"></div>
<div id="tk" hidden><img id="lg" alt="" hidden><div><b id="ta"></b><div class="s" id="tb"></div></div></div>
<label for="al">Alıcının cüzdan adresi</label><input id="al" autocomplete="off" autocapitalize="off" spellcheck="false">
<label for="mk">Miktar</label><div class="r" style="margin-top:0"><input id="mk" inputmode="decimal" autocomplete="off"><button type="button" id="tu">Tümü</button></div>
<button class="ana" id="hz">Kontrol et</button></form><div id="oz" hidden></div><div id="d" role="status" hidden></div>
<p class="s">Transfer geri alınamaz. Logo transferin içinde gitmez, alıcının cüzdanı gösterir. Gönderdikten sonra çıkan bağlantıyı alıcıya ilet: açıp "Cüzdanıma ekle"ye basınca tokenı logosuyla görür.</p></div>
<div class="k" id="gk" hidden><h3>Son transferlerin</h3><div id="g"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu); $('ts').append(tronSatir());
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Transfer yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('#hz,#cuB,#cuD,#to,#ea,#al,#mk,#tu,#oz button')) b.disabled = v; };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), hex41 = a => '41' + a.slice(2).toLowerCase(), SIFIR = '0x' + '0'.repeat(40);

/* ---------- ağ okuma ---------- */
const ara = () => new E.Interface(['function name() view returns (string)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function contractURI() view returns (string)', 'function transfer(address,uint256) returns (bool)']);
async function oku(A, to, ad, ...p) {
  const i = ara(), data = i.encodeFunctionData(ad, p);
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Bu adreste bir token bulunamadı.'); return i.decodeFunctionResult(ad, c)[0];
}
function adresCoz(A, s, ne) {
  s = String(s).trim(); if (!s) throw hata(`${ne} yaz.`);
  try { return A.tron ? tCoz(s) : E.getAddress(s).toLowerCase(); } catch { throw hata(`${ne} geçerli bir ${A.ad} adresi değil. Eksik ya da yanlış harf olabilir, yeniden kopyala.`); }
}
async function logoBul(A, adr) {             // önce panelin kaydı, yoksa tokenın kendi bilgisi (ERC-7572)
  const k = uretilenLogo(acikAg, goster(A, adr)); if (k) return logoAdresi(k);
  try {
    const h = /^ipfs:\/\/(\w{46,})$/.exec(await oku(A, adr, 'contractURI'))?.[1]; if (!h) return '';
    const j = await (await fetch(GECIT + h, { signal: AbortSignal.timeout(15000) })).json(), r = /^ipfs:\/\/(\w{46,})$/.exec(j.image || '')?.[1]; return r ? GECIT + r : '';
  } catch { return ''; }
}
// Miktar: "1.000.000", "1500", "2,5". "1.000" gibi iki anlama gelen yazı kabul edilmez
function miktarOku(s, hane) {
  s = String(s).replace(/\s/g, ''); if (!s) throw hata('Miktarı yaz.');
  if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(s)) { const x = s.replace(/[.,]/, ''); throw hata(`"${s}" iki anlama gelebilir. ${Number(x).toLocaleString('tr-TR')} adet için ${x} yaz, ondalıklı miktar için sonuna 0 ekle: ${s.replace('.', ',')}0.`); }
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.'); if (!/^\d{1,60}(\.\d+)?$/.test(s)) throw hata('Miktarı sayı olarak yaz, örnek 1500 ya da 2,5.');
  const [t, k = ''] = s.split('.'), o = k.replace(/0+$/, ''); if (o.length > hane) throw hata(`Bu token virgülden sonra en çok ${hane} hane alır.`);
  const v = BigInt(t + o.padEnd(hane, '0')); if (v <= 0n) throw hata('Miktar sıfırdan büyük olmalı.'); return v;
}
const duz = (v, h) => { const s = v.toString().padStart(h + 1, '0'), t = s.slice(0, s.length - h), o = h ? s.slice(-h).replace(/0+$/, '') : ''; return t + (o ? ',' + o : ''); };
const guzel = (v, h) => { const [t, o] = duz(v, h).split(','); return BigInt(t).toLocaleString('tr-TR') + (o ? ',' + o : ''); };

/* ---------- token ve cüzdan bilgisi ---------- */
const seciliAdres = A => adresCoz(A, $('to').value === 'elle' ? $('ea').value : $('to').value, 'Token adresi');
function bilgiYaz() {
  const A = AG[acikAg], v = bilgi; $('tk').hidden = !v; if (!v) return;
  $('ta').textContent = `${v.ad} (${v.sembol})`; $('tb').textContent = v.bakiye === null ? 'Bakiyeni görmek için cüzdanı bağla.' : `Bakiyen: ${guzel(v.bakiye, v.hane)} ${v.sembol}`;
  $('lg').hidden = !v.logo; if (v.logo && $('lg').src !== v.logo) { $('lg').onerror = () => { $('lg').hidden = true; }; $('lg').src = v.logo; }
}
async function tokenOku() {
  const no = ++bilNo, A = AG[acikAg], b = bagli; bilgi = null; bilgiYaz(); ozetKapat(); if (!A) return null;
  const adr = seciliAdres(A), [ad, sembol, hane, bakiye] = await Promise.all([oku(A, adr, 'name'), oku(A, adr, 'symbol'), oku(A, adr, 'decimals'), b ? oku(A, adr, 'balanceOf', b) : null]);
  if (no !== bilNo) return null;
  const v = bilgi = { adr, ad: String(ad).slice(0, 50), sembol: String(sembol).slice(0, 16), hane: Number(hane), bakiye, logo: '' }; bilgiYaz();
  v.logoSoz = logoBul(A, adr).then(l => { v.logo = l; if (bilgi === v) bilgiYaz(); return l; }); return v;
}
const okuSessiz = () => { yaz(''); if ($('to').value === 'elle' && !$('ea').value.trim()) { bilNo++; bilgi = null; bilgiYaz(); ozetKapat(); return; } tokenOku().catch(e => yaz(e?.bizim ? e.message : 'Bu adreste bir token okunamadı.', 1)); };
const cuzYaz = () => { const A = AG[acikAg]; $('cuY').textContent = bagli && A ? 'Bağlı: ' + kisa(goster(A, bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = !A || !!A.tron || evmSayi() < 2; };
async function baglan() { const A = AG[acikAg]; yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); if (c.adr !== bagli) { bagli = c.adr; cuzYaz(); } yaz(''); return c; }
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('hz').hidden = false; }

/* ---------- kontrol: göndermeden önce ağda denenir ---------- */
async function kontrol() {
  const A = AG[acikAg]; ozetKapat();
  const alici = adresCoz(A, $('al').value, 'Alıcı adresi'); const c = await baglan(); yaz('Token ve bakiye kontrol ediliyor...');
  const t = await tokenOku(); if (!t) throw hata('Token okunamadı, yeniden dene.');
  const v = miktarOku($('mk').value, t.hane);
  if (alici === t.adr) throw hata('Alıcı olarak tokenın kendi adresini yazmışsın. Oraya giden token kaybolur. Alıcının cüzdan adresini yaz.');
  if (alici === SIFIR || /^0x0{36}/.test(alici)) throw hata('Bu adrese giden token kaybolur. Alıcının cüzdan adresini yaz.');
  if (alici === c.adr) throw hata('Alıcı ile gönderen aynı cüzdan. Başka bir adres yaz.');
  if (t.bakiye < v) throw hata(`Bakiyen yetmiyor. Sende ${guzel(t.bakiye, t.hane)} ${t.sembol} var.`);
  const data = ara().encodeFunctionData('transfer', [alici, v]); let u, kontrat = false;
  if (A.tron) {
    const [r, p, var_, h, k] = await Promise.all([istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(c.adr), contract_address: hex41(t.adr), data: data.slice(2) }), istek(A, '/wallet/getchainparameters', {}), enerji(A, c.adr), istek(A, '/wallet/getaccount', { address: hex41(c.adr) }), istek(A, '/wallet/getcontract', { value: hex41(alici) })]);
    if (!r.result?.result || !r.energy_used || r.transaction?.ret?.[0]?.ret === 'FAILED' || /^0{64}$/.test(r.constant_result?.[0] || '')) throw hata('Token kontratı bu transferi kabul etmiyor. Transfer yapılmadı.');
    const g = x => BigInt(p.chainParameter.find(y => y.key === x)?.value || 0), is_ = BigInt(r.energy_used) * 13n / 10n, b = g('getEnergyFee') || 100n;
    u = { limit: is_ * b, ust: (is_ > var_ ? is_ - var_ : 0n) * b + 500n * (g('getTransactionFee') || 1000n), hane: 6 }; kontrat = !!k?.bytecode; u.bak = BigInt(h.balance || 0);
  } else {
    const tx = { from: c.adr, to: t.adr, data }; let g;
    try { const y = await rpc(A, 'eth_call', tx, 'latest'); if (/^0x0{64}$/.test(y || '')) throw Object.assign(new Error('red'), { rpc: true }); g = BigInt(await rpc(A, 'eth_estimateGas', tx)); }
    catch (e) { if (!e.rpc) throw e; throw hata(/insufficient funds/i.test(e.message) ? `Ağ ücreti için cüzdanında yeterli ${A.para} yok. Transfer yapılmadı.` : 'Token kontratı bu transferi kabul etmiyor. Transfer yapılmadı.'); }
    const [f, bak, k] = await Promise.all([evmUcret(A), rpc(A, 'eth_getBalance', c.adr, 'latest'), rpc(A, 'eth_getCode', alici, 'latest')]);
    u = { limit: g * 12n / 10n, ust: g * 12n / 10n * f.tavan, alan: f.alan, bak: BigInt(bak), hane: 18 }; kontrat = (k || '').length > 2 && !/^0xef0100/i.test(k);
  }
  if (u.bak < u.ust) throw hata(`Ağ ücreti için en az ${sayiYaz(u.ust, u.hane)} ${A.para} gerekli, sende ${sayiYaz(u.bak, u.hane)} ${A.para} var. Transfer yapılmadı.`);
  plan = { ag: acikAg, t, alici, v, data, u, kimden: c.adr }; yaz('');
  const p = (a, b, m) => el('p', {}, el('b', { textContent: a + ' ' }), el('span', { className: m ? 'm' : '', textContent: b })), gn = el('button', { type: 'button', className: 'ana', textContent: 'Gönder' }), vz = el('button', { type: 'button', textContent: 'Vazgeç' });
  gn.onclick = () => calis(gonder); vz.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(p(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), p('Gidecek:', `${guzel(v, t.hane)} ${t.sembol}`), p('Token:', goster(A, t.adr), 1), p('Alıcı:', goster(A, alici), 1), p('Gönderen:', goster(A, c.adr), 1), p('Ağ ücreti en çok:', `${sayiYaz(u.ust, u.hane)} ${A.para}`),
    ...(kontrat ? [el('p', {}, el('b', { textContent: 'Dikkat: bu alıcı adresi bir cüzdan değil, kontrat. Token orada kilitlenip kaybolabilir.' }))] : []), el('p', { className: 's', textContent: 'Alıcı adresini baştan sona karşılaştır. Transfer geri alınamaz.' }), gn, el('div', { className: 'r' }, vz));
  $('oz').hidden = false; $('hz').hidden = true;
}

/* ---------- gönderme ---------- */
const YER = 'tp-transfer', EKLI = 'tp-transfer-logo', json = (k, b) => { try { return JSON.parse(localStorage.getItem(k)) ?? b; } catch { return b; } };
const liste = () => { const l = json(YER, []); return Array.isArray(l) ? l : []; };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YER, JSON.stringify(l.slice(0, 50))); } catch { } };
async function gonder() {
  const p = plan, A = AG[p?.ag]; if (!p || p.ag !== acikAg || agAnahtar() !== p.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); }
  const c = await bagla(A); if (c.adr !== p.kimden) { bagli = c.adr; cuzYaz(); ozetKapat(); throw hata('Cüzdandaki hesap değişti. Yeniden kontrol et. Transfer yapılmadı.'); }
  const { t, u } = p, logo = await Promise.race([t.logoSoz, bek(6000)]) || '', iz = [p.ag, t.adr, c.adr].join('|');
  if (!A.tron && logo && !json(EKLI, []).includes(iz)) {       // MetaMask logoyu göstersin diye token bir kez eklenir
    yaz('Cüzdanında 1. onay: tokenı logosuyla ekle. Bu bir transfer değil, istersen reddet.');
    const ok = await cuzdanaEkle(A, goster(A, t.adr), t.sembol, t.hane, logo).catch(() => false); if (ok) try { localStorage.setItem(EKLI, JSON.stringify([iz, ...json(EKLI, [])].slice(0, 200))); } catch { }
  }
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında transferi onayla: ${guzel(p.v, t.hane)} ${t.sembol}. Alıcı: ${kisa(goster(A, p.alici))}`);
  const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: p.ag, token: t.adr, sembol: t.sembol, miktar: guzel(p.v, t.hane), alici: p.alici, kimden: c.adr, logo, durum: 'bekliyor' };
  if (A.tron) {
    await window.tpTek.hazirla(); const blok = await istek(A, '/wallet/getnowblock', {}), x = window.tpTek.tronTx(c.adr, t.adr, p.data.slice(2), 0, blok, Number(u.limit), Math.max(Date.now(), blok.block_header.raw_data.timestamp));
    const im = await tronBul().trx.sign(structuredClone(x.tx)), s = im?.signature?.[0]?.replace(/^0x/, '');
    if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== x.tx.txID) throw hata('Cüzdan işlemi imzalamadı. Transfer yapılmadı.');
    Object.assign(k, { hash: x.tx.txID, son: x.son }); kaydet(k); ozetKapat(); ciz(); yaz('Ağa gönderiliyor...');
    const imzali = byt(1, x.tx.raw_data_hex) + byt(2, s.toLowerCase()), y = await istek(A, '/wallet/broadcasthex', { transaction: imzali }).catch(() => null);
    if (y && !y.result && y.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(y.code)) { k.durum = 'olmadi'; kaydet(k); ciz(); throw hata('Tron ağı işlemi kabul etmedi, transfer yapılmadı. Neden: ' + (/BAND/.test(y.code) ? 'TRX yetersiz.' : y.code)); }
  } else {
    k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: c.adr, to: t.adr, data: p.data, value: '0x0', gas: '0x' + u.limit.toString(16), ...u.alan }] });
    ozetKapat(); if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden göndermeden önce cüzdanındaki son işlemlere bak.');
    kaydet(k); ciz();
  }
  yaz('Gönderildi, ağın onayı bekleniyor...'); await sonucla(k); ciz();
  if (k.durum === 'olmadi') throw hata('Transfer ağda gerçekleşmedi. Token cüzdanında duruyor, yalnızca ağ ücreti gitmiş olabilir.');
  if (k.durum !== 'tamam') { yaz('Sonuç henüz belli değil. Yeniden gönderme. Listeden işlemi açıp bak.', 1); return; }
  $('mk').value = ''; yaz([el('b', { textContent: `${k.miktar} ${k.sembol} gönderildi.` }), el('p', { textContent: logo ? 'Alıcı tokenı logosuyla görsün diye bu bağlantıyı ona ilet.' : 'Bu tokenın kayıtlı logosu yok. Alıcı bu bağlantıdan tokenı cüzdanına ekleyebilir.' }), dugmeler(k)]); tokenOku().catch(() => {});
}
async function sonucla(k, tur = 100) {
  const A = AG[k.ag];
  for (let n = 0; n < tur; n++) {
    try {
      if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash }); if (i.id) { k.durum = i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS') ? 'olmadi' : 'tamam'; break; }
        if ((await istek(A, '/walletsolidity/getnowblock', {})).block_header?.raw_data?.timestamp > k.son + 60000 && !(await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash })).id) { k.durum = 'olmadi'; break; }
      } else { const r = await rpc(A, 'eth_getTransactionReceipt', k.hash); if (r) { k.durum = BigInt(r.status) === 1n ? 'tamam' : 'olmadi'; break; } }
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (n < tur - 1) await bek(3000);
  }
  if (k.durum !== 'bekliyor') kaydet(k);
}
const dugmeler = k => {
  const A = AG[k.ag], s = tokenSayfasi(k.ag, goster(A, k.token));
  return el('div', { className: 'r' }, kopDugme('Alıcı için bağlantıyı kopyala', s), kopDugme('Mesajı kopyala', `Sana ${k.miktar} ${k.sembol} gönderdim (${A.ad}). Cüzdanında logosuyla görmek için: ${s}`), disBag('İşlemi aç', A.ex + (A.tron ? '/transaction/' : '/tx/') + k.hash));
};
function ciz() {
  const l = liste().filter(k => AG[k.ag] && k.hash); $('gk').hidden = !l.length || !E; if (!E) return;
  $('g').replaceChildren(...l.slice(0, 20).map(k => el('div', { className: 't' }, ...(k.logo ? [el('img', { src: k.logo, alt: '', loading: 'lazy' })] : []), el('b', { textContent: `${k.miktar} ${k.sembol}` }), el('div', { className: 's', textContent: `${AG[k.ag].ad}. ${k.durum === 'tamam' ? 'Gönderildi.' : k.durum === 'olmadi' ? 'Olmadı.' : 'Sonucu bekleniyor, yeniden gönderme.'}` }), el('div', { className: 'm', textContent: 'Alıcı: ' + goster(AG[k.ag], k.alici) }), dugmeler(k))));
}
const calis = async f => { if (mesgul) return; kilitle(true); try { E ||= await T.ethers(); await f(); } catch (e) { hataYaz(e); } kilitle(false); };
$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); };
$('cuB').onclick = () => calis(async () => { await baglan(); if (bilgi) await tokenOku(); });
$('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; await baglan(); if (bilgi) await tokenOku(); });
$('tu').onclick = () => { if (!bilgi || bilgi.bakiye === null) { yaz('Önce tokenı seç ve cüzdanı bağla.', 1); return; } ozetKapat(); $('mk').value = duz(bilgi.bakiye, bilgi.hane); };
$('to').onchange = () => { $('el').hidden = $('to').value !== 'elle'; okuSessiz(); }; $('ea').onchange = okuSessiz;
for (const i of ['al', 'mk', 'ea']) $(i).oninput = ozetKapat;

/* ---------- ekran ve menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-transfer] a:not(#transferNav){background:transparent!important;color:inherit!important}' }));
function agYaz() {
  const A = AG[acikAg]; bagli = ''; bilNo++; bilgi = null; bilgiYaz(); ozetKapat(); yaz(''); cuzYaz(); $('al').value = $('mk').value = $('ea').value = '';
  $('b').textContent = `Token Transfer · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; $('al').placeholder = $('ea').placeholder = A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres';
  const l = uretilenler(acikAg); $('to').replaceChildren(...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); $('el').hidden = !!l.length; if (l.length) okuSessiz(); ciz();
}
const goz = a => {
  if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-transfer', a);
  const b = document.getElementById('transferNav'); if (b) b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : '';
};
// adr: Tokenlerim'den gelindiyse o token seçili açılır
const ac = async adr => { goz(true); try { E ||= await T.ethers(); } catch (e) { hataYaz(e); return; } if (acikAg) agYaz();
  if (adr && [...$('to').options].some(o => o.value === adr)) { $('to').value = adr; $('to').dispatchEvent(new Event('change')); }
  for (const k of liste().filter(x => x.durum === 'bekliyor' && x.hash && AG[x.ag])) sonucla(k, 1).then(ciz).catch(() => {}); };
const esitle = () => {
  const n = document.querySelector('nav'), ag = agAnahtar(); let b = document.getElementById('transferNav'); if (!n) return;
  if (!ag) { b?.remove(); if (!mesgul) acikAg = ''; goz(false); return; }
  if (!b) { b = el('a', { id: 'transferNav', href: '#transfer', textContent: 'Token Transfer' }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); ac(); }; const t = n.querySelector('a[href="#tokenler"]'); if (t) t.after(b); else n.append(b); if (!kutu.hidden) goz(true); }
  if (ag !== acikAg && !mesgul) { acikAg = ag; if (!kutu.hidden && E) agYaz(); } else if (!kutu.hidden) cuzYaz();
};
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
window.tpTransfer = { ac, kapat: () => goz(false), miktarOku, duz, guzel };
})();
