/* Tron Havuz Planlayıcı: cüzdandaki hazır TRC20 tokena SunSwap V2 havuzu kurar. Havuzun parası TRX ya da USDT'dir.
   Menüdeki "Havuz Planlayıcı" satırı Tron ağlarında bu ekranı açar; diğer ağlarda panelin kendi ekranı çalışır.
   kolay-uret.js, tek-kisilik.js ve transfer.js'ten sonra yüklenir, özel anahtar istemez.
   Gerçek ağ kapalıdır: önce deneme ağında denenecek. Açmak için YER içindeki acik değeri 1 yapılır. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T?.bagla || !TK?.gonder || !TR || !net || !ana || window.tpTronHavuz) return;
const { AG, agAnahtar, hata, istek, bagla, tronSatir, uretilenler, enerji, sayiYaz, disBag, kopDugme, goster, tCoz } = T, { dene, gonder, bekle, izinVer } = TK, { miktarOku, duz, guzel } = TR;
// Kaynak: docs.sun.io/protocols/sunswap-v2/reference/contract. Her işlemden önce router'ın bu fabrikaya bağlı olduğu ağdan da okunur
const YER = {
  'tron-nile': { acik: 1, router: 'TYMjxCXfqLpMWW1QToP6hbcjpion7EE25p', fabrika: 'THomLGMLhAjMecQf9FQjbZ8a1RtwsZLrGE', usdt: 'TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf' },
  'tron-main': { acik: 0, router: 'TNJVzGqKBWkJxJB5XYSqGAwUTV15U24pPq', fabrika: 'TKWJdrQkqHisa1X8HUdHEfREvTzw4pMAaY', usdt: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' }
};
const KAYIT = 'tron-havuz', SIFIR = '0x' + '0'.repeat(40), PARAHANE = 6, UST = 1n << 112n;
const ABI = ['function name() view returns (string)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function allowance(address,address) view returns (uint256)', 'function approve(address,uint256)',
  'function factory() view returns (address)', 'function WETH() view returns (address)', 'function getPair(address,address) view returns (address)', 'function createPair(address,address) returns (address)',
  'function totalSupply() view returns (uint256)', 'function token0() view returns (address)', 'function getReserves() view returns (uint112,uint112,uint32)',
  'function addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256)', 'function addLiquidityETH(address,uint256,uint256,uint256,address,uint256) payable'];
let E, I, acikAg = '', mesgul = false, bagli = '', bilgi = null, bilNo = 0, plan = null;

const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'tronHavuz', hidden: true }); kutu.setAttribute('aria-label', 'Havuz Planlayıcı');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}
.esit{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}@media(max-width:520px){.esit{grid-template-columns:1fr}}
.oz{margin-top:16px;padding:16px;border-radius:12px;border:2px solid #e0115f;font-size:18px}.oz p{margin:8px 0;overflow-wrap:anywhere}
#tk,#ilk{font-size:18px;overflow-wrap:anywhere}li{margin:6px 0}.t{padding:12px 0;border-top:1px solid light-dark(#d0d8e8,#33457a);overflow-wrap:anywhere}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b">Havuz Planlayıcı</h2>
<p class="s">Elindeki hazır tokena SunSwap V2 havuzu kurar. Havuz kurulunca herkes tokenı alıp satabilir.</p>
<div id="kapali" hidden><p><b>Gerçek ağda henüz kapalı.</b></p><p>Bu ekran önce Tron'un deneme ağında denenecek. Üstteki listeden Tron'un deneme ağını seçip kullanabilirsin.</p><p>Yeni bir token çıkaracaksan Tek Kişilik Lansman tokenı ve SunSwap havuzunu birlikte kurar.</p><div class="r"><button type="button" id="tekB">Tek Kişilik Lansman'ı aç</button></div></div>
<div id="ic"><div class="r"><span id="cuY" style="align-self:center">Cüzdan bağlı değil.</span><button type="button" id="cuB">Cüzdanı bağla</button></div><div id="ts"></div>
<form id="f" novalidate><label for="to">Token</label><select id="to"></select>
<div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false" placeholder="T ile başlayan adres"></div><p id="tk" hidden></p>
<label for="pr">Havuzun parası</label><select id="pr"><option value="trx">TRX</option><option value="usdt">USDT</option></select>
<div class="esit"><div><label for="mk">Havuza konacak token</label><input id="mk" inputmode="decimal" autocomplete="off" placeholder="örnek: 500000"></div><div><label for="pm" id="pmE">Havuza konacak TRX</label><input id="pm" inputmode="decimal" autocomplete="off" placeholder="örnek: 100"></div></div>
<p id="ilk" role="status"></p><button class="ana" id="ko">Kontrol et</button></form>
<div id="oz" class="oz" hidden></div></div><div id="d" role="status" hidden></div></div>
<div class="k" id="nk"><h3>Bilmen gerekenler</h3><ul><li>İlk fiyat, koyduğun iki miktarın oranıdır. Alım satımla değişir, sabit kalmaz.</li><li>Havuza ne kadar az para koyarsan küçük alım satımlar fiyatı o kadar çok oynatır.</li><li>Havuzdaki payın cüzdanına LP tokenı olarak gelir. Onu kaybedersen ya da başkasına verirsen havuzdaki parana ulaşamazsın.</li><li>Bu ekran yalnızca havuz kurar. Parayı geri çekmek buradan yapılmaz, SunSwap'ın sitesinden yapılır.</li></ul></div>
<div class="k" id="gk" hidden><h3>Kurduğun havuzlar</h3><div id="g"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu); $('ts').append(tronSatir());

const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('#ic button,#ic select,#ic input')) b.disabled = v; };
const hazirla = async () => { E ||= await T.ethers(); I ||= new E.Interface(ABI); };
const calis = async f => { if (mesgul) return; kilitle(true); try { await hazirla(); await TK.hazirla(); await f(); } catch (e) { hataYaz(e); } kilitle(false); };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), hex41 = a => '41' + a.slice(2).toLowerCase(), kucuk = a => a.toLowerCase();
const paraAdi = () => $('pr').value === 'usdt' ? 'USDT' : 'TRX';

/* ---------- ağ okuma ---------- */
// Ağda yalnızca sorar, hiçbir şey göndermez
async function sor(A, kimden, to, veri, deger = 0n) {
  const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kimden), contract_address: hex41(to), data: veri.slice(2), ...(deger ? { call_value: Number(deger) } : {}) });
  return { tamam: !!r.result?.result && r.transaction?.ret?.[0]?.ret !== 'FAILED', c: '0x' + (r.constant_result?.[0] || ''), enerji: BigInt(r.energy_used || 0) };
}
async function oku(A, to, ad, ...p) {
  const r = await sor(A, SIFIR, to, I.encodeFunctionData(ad, p)); if (!r.tamam || r.c === '0x') throw hata('Bu adresteki kontrat okunamadı.');
  const v = I.decodeFunctionResult(ad, r.c); return v.length === 1 ? v[0] : v;
}
// SunSwap adresleri: router beklenen fabrikaya bağlı değilse hiçbir işlem yapılmaz
async function borsa(ag) {
  const A = AG[ag], Y = YER[ag], router = tCoz(Y.router), fabrika = tCoz(Y.fabrika);
  const [f, w] = await Promise.all([oku(A, router, 'factory'), oku(A, router, 'WETH')]);
  if (kucuk(f) !== kucuk(fabrika)) throw hata('SunSwap\'ın kontratı beklenenden farklı görünüyor. Güvenlik için işlem yapılmadı.');
  return { router: kucuk(router), fabrika: kucuk(fabrika), wtrx: kucuk(w), usdt: kucuk(tCoz(Y.usdt)) };
}
// Dönen: { adr, dolu, token, para }. adr boşsa havuz hiç açılmamış, dolu değilse açılmış ama içi boş
async function havuzBak(A, B, token, para) {
  const adr = kucuk(await oku(A, B.fabrika, 'getPair', token, para)); if (adr === SIFIR) return { adr: '', dolu: false };
  const [arz, ilk, r] = await Promise.all([oku(A, adr, 'totalSupply'), oku(A, adr, 'token0'), oku(A, adr, 'getReserves')]), duzgun = kucuk(ilk) === token;
  return { adr, dolu: arz > 0n || r[0] > 0n || r[1] > 0n, token: duzgun ? r[0] : r[1], para: duzgun ? r[1] : r[0] };
}
const trxBakiye = async (A, a) => BigInt((await istek(A, '/wallet/getaccount', { address: hex41(a) })).balance || 0);

/* ---------- token ve cüzdan bilgisi ---------- */
const sayi = (v, h) => Number(v) / 10 ** h, oran = n => n.toLocaleString('tr-TR', { maximumSignificantDigits: 4, maximumFractionDigits: 20 });
const fiyat = (t, p, hane) => oran(sayi(p, PARAHANE) / sayi(t, hane));
function tokenAdresi() {
  const s = ($('to').value === 'elle' ? $('ea').value : $('to').value).trim(); if (!s) throw hata('Token adresini yaz.');
  try { return kucuk(tCoz(s)); } catch { throw hata('Token adresi geçerli değil. Eksik ya da yanlış harf olabilir, yeniden kopyala.'); }
}
function bilgiYaz() { const v = bilgi; $('tk').hidden = !v; if (v) $('tk').textContent = `${v.ad} (${v.sembol}). ` + (v.bakiye === null ? 'Bakiyeni görmek için cüzdanı bağla.' : `Cüzdanında ${guzel(v.bakiye, v.hane)} ${v.sembol} var.`); ilkYaz(); }
async function tokenOku() {
  const no = ++bilNo, A = AG[acikAg], b = bagli; bilgi = null; bilgiYaz(); const adr = tokenAdresi();
  let l; try { l = await Promise.all([oku(A, adr, 'name'), oku(A, adr, 'symbol'), oku(A, adr, 'decimals'), b ? oku(A, adr, 'balanceOf', b) : null]); } catch (e) { if (e.ag) throw e; throw hata('Bu adreste bir TRC20 token bulunamadı. Ağı ve adresi kontrol et.'); }
  if (no !== bilNo) return null;
  bilgi = { adr, ad: String(l[0]).slice(0, 50), sembol: String(l[1]).slice(0, 16), hane: Number(l[2]), bakiye: l[3] }; bilgiYaz(); return bilgi;
}
const okuSessiz = async () => {
  ozetKapat(); yaz(''); if ($('to').value === 'elle' && !$('ea').value.trim()) { bilNo++; bilgi = null; bilgiYaz(); return; }
  try { await hazirla(); await tokenOku(); } catch (e) { hataYaz(e); }
};
// İlk fiyat, yazarken görünür
function ilkYaz() {
  let m = ''; if (bilgi) try { const t = miktarOku($('mk').value, bilgi.hane), p = miktarOku($('pm').value, PARAHANE); m = `İlk fiyat: 1 ${bilgi.sembol} = ${fiyat(t, p, bilgi.hane)} ${paraAdi()}`; } catch { }
  $('ilk').textContent = m;
}
const cuzYaz = () => { $('cuY').textContent = bagli && E ? 'Bağlı: ' + kisa(goster(AG[acikAg], bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; };
async function baglan() { yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(AG[acikAg]); if (c.adr !== bagli) { bagli = c.adr; cuzYaz(); } yaz(''); return c; }
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('ko').hidden = false; }

/* ---------- kayıt: süren kurulum işlem numarasıyla durur, sayfa kapansa da sonucu bulunur ---------- */
const liste = () => { try { const l = JSON.parse(localStorage.getItem(KAYIT) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const sakla = l => { try { localStorage.setItem(KAYIT, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } };
const kaydet = k => { const l = liste(), n = l.findIndex(x => x?.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; return sakla(l); };
const sil = no => sakla(liste().filter(x => x?.no !== no));
const bekleyen = (ag, adr) => liste().find(x => x?.durum === 'bekliyor' && x.ag === ag && x.adr === adr);
async function sonucla(k) {
  const r = await bekle(AG[k.ag], k); if (r.durum === 'belirsiz') return 'belirsiz';
  if (r.durum !== 'tamam') { sil(k.no); return 'olmadi'; }
  delete k.imzali; delete k.son; k.durum = 'tamam'; kaydet(k); return 'tamam';
}
const islemBag = (ag, hash) => disBag('İşlemi TronScan\'de aç', AG[ag].ex + '/transaction/' + hash), havuzBag = (ag, adr) => disBag('Havuzu TronScan\'de aç', AG[ag].ex + '/contract/' + adr);
function ciz() {
  const l = liste().filter(x => x?.ag === acikAg && x.hash); $('gk').hidden = !l.length;
  $('g').replaceChildren(...l.slice(0, 20).map(k => el('div', { className: 't' }, el('b', { textContent: `${k.sembol} / ${k.para}` }), el('p', { className: 's', textContent: k.durum === 'tamam' ? `Konan: ${k.token_} ${k.sembol} ve ${k.para_} ${k.para}` : 'Sonucu bekleniyor. Aynı token için yeniden havuz kurma.' }),
    el('div', { className: 'r' }, ...(k.havuz ? [havuzBag(k.ag, k.havuz), kopDugme('Havuz adresini kopyala', k.havuz)] : []), islemBag(k.ag, k.hash)))));
}

/* ---------- kontrol: cüzdan açılmadan önce her şey ağdan okunur ---------- */
const acikMi = ag => { if (!YER[ag]?.acik) throw hata('Havuz kurma bu ağda henüz kapalı.'); };
const havuzVar = (h, t, pa) => hata(`Bu tokenın ${pa} havuzu zaten var` + (h.token && h.para ? `, şu anki fiyatı 1 ${t.sembol} = ${fiyat(h.token, h.para, t.hane)} ${pa}` : '') + '. Bu ekran yalnızca yeni havuz kurar. İşlem yapılmadı.');
async function kontrol() {
  const ag = acikAg, A = AG[ag]; acikMi(ag); ozetKapat(); const c = await baglan(); yaz('Token, bakiye ve SunSwap kontrol ediliyor...');
  const t = await tokenOku(); if (!t) throw hata('Token okunamadı, yeniden dene.');
  const s = bekleyen(ag, t.adr); if (s) { yaz('Bu token için önceki kurulumun sonucu bekleniyor...'); const r = await sonucla(s); ciz(); if (r === 'belirsiz') throw hata('Önceki kurulumun sonucu henüz belli değil. Birkaç dakika sonra yeniden dene.'); }
  const mt = miktarOku($('mk').value, t.hane), mp = miktarOku($('pm').value, PARAHANE), usdt = $('pr').value === 'usdt', pa = paraAdi();
  const B = await borsa(ag), para = usdt ? B.usdt : B.wtrx;
  if (t.adr === para || t.adr === B.wtrx || t.adr === B.usdt) throw hata('Token olarak TRX ya da USDT seçilemez. Kendi tokenını seç.');
  if (mt >= UST || mp >= UST) throw hata('Miktar SunSwap havuzu için çok büyük. Daha az token koy.');
  if (mp > BigInt(Number.MAX_SAFE_INTEGER)) throw hata(`${pa} miktarı çok büyük.`);
  if (mt * mp <= 10n ** 8n) throw hata('Miktarlar havuz kurmak için çok küçük. İkisini de artır.');
  if (usdt && Number(await oku(A, para, 'decimals')) !== PARAHANE) throw hata('USDT kontratı beklenenden farklı. İşlem yapılmadı.');
  const h = await havuzBak(A, B, t.adr, para); if (h.dolu) throw havuzVar(h, t, pa);
  if (t.bakiye < mt) throw hata(`Cüzdanında ${guzel(t.bakiye, t.hane)} ${t.sembol} var, ${guzel(mt, t.hane)} yazdın.`);
  if (usdt) { const v = await oku(A, para, 'balanceOf', c.adr); if (v < mp) throw hata(`Cüzdanında ${guzel(v, PARAHANE)} USDT var, ${guzel(mp, PARAHANE)} yazdın.`); }
  // Ağ ücreti: izinler ve havuz kontratının kurulması ağda denenir. Para koyma adımı izinden önce denenemez, payı üstüne eklenir
  const izin = async (adr, m) => await oku(A, adr, 'allowance', c.adr, B.router) >= m ? 0n : (await sor(A, c.adr, adr, I.encodeFunctionData('approve', [B.router, m]))).enerji;
  const [i1, i2, kur, var_, p, trx] = await Promise.all([izin(t.adr, mt), usdt ? izin(para, mp) : 0n, h.adr ? null : sor(A, c.adr, B.fabrika, I.encodeFunctionData('createPair', [t.adr, para])), enerji(A, c.adr), istek(A, '/wallet/getchainparameters', {}), trxBakiye(A, c.adr)]);
  if (kur && !kur.tamam) throw hata('SunSwap bu token için havuz açmayı kabul etmedi. İşlem yapılmadı.');
  const birim = BigInt(p.chainParameter.find(x => x.key === 'getEnergyFee')?.value || 100), is_ = (i1 + i2 + (kur ? kur.enerji : 0n) + 400000n) * 13n / 10n, ucret = (is_ > var_ ? is_ - var_ : 0n) * birim + 3000000n, gerek = ucret + (usdt ? 0n : mp);
  if (trx < gerek) throw hata(`Cüzdanında yeterli TRX yok. ${usdt ? 'Ağ ücreti' : 'Havuz ve ağ ücreti'} için yaklaşık ${sayiYaz(gerek, 6)} TRX gerekli, sende ${sayiYaz(trx, 6)} TRX var. İşlem yapılmadı.`);
  plan = { ag, t, mt, mp, usdt, pa, kimden: c.adr }; yaz(''); const onay = 1 + (i1 ? 1 : 0) + (i2 ? 1 : 0);
  const sat = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), g = el('button', { type: 'button', className: 'ana', textContent: 'Havuzu kur' }), v = el('button', { type: 'button', textContent: 'Vazgeç' });
  g.onclick = () => calis(kurulum); v.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(sat(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), sat('Token adresi:', goster(A, t.adr)), sat('Havuza konacak:', `${guzel(mt, t.hane)} ${t.sembol} ve ${guzel(mp, PARAHANE)} ${pa}`), sat('İlk fiyat:', `1 ${t.sembol} = ${fiyat(mt, mp, t.hane)} ${pa}`),
    sat('Ağ ücreti:', `yaklaşık en çok ${sayiYaz(ucret, 6)} TRX`), sat('Cüzdan onayı:', onay === 1 ? 'bir kez sorulur.' : `${onay} kez sorulur: önce kullanma izni, en son havuz.`), g, el('div', { className: 'r' }, v));
  $('oz').hidden = false; $('ko').hidden = true;
}

/* ---------- kurulum ---------- */
async function kurulum() {
  const p = plan; if (!p || p.ag !== acikAg || agAnahtar() !== p.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); } acikMi(p.ag);
  const A = AG[p.ag], { t, mt, mp, usdt, pa } = p, c = await baglan(); if (c.adr !== p.kimden) { ozetKapat(); throw hata('Cüzdandaki hesap değişti. Yeniden kontrol et. İşlem yapılmadı.'); }
  const B = await borsa(p.ag), para = usdt ? B.usdt : B.wtrx, olmadi = 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.'; ozetKapat();
  yaz('Ağda deneniyor...');
  await izinVer(A, c, t.adr, B.router, mt, t.sembol, yaz, olmadi); if (usdt) await izinVer(A, c, para, B.router, mp, pa, yaz, olmadi);
  const h = await havuzBak(A, B, t.adr, para); if (h.dolu) throw havuzVar(h, t, pa);
  // En az miktarlar yazılanla aynıdır: arada başkası başka fiyatla havuz açarsa işlem gerçekleşmez, para gitmez
  const son = Math.floor(Date.now() / 1000) + 1800, tx = { to: B.router, value: usdt ? 0n : mp, data: usdt ? I.encodeFunctionData('addLiquidity', [t.adr, para, mt, mp, mt, mp, c.adr, son]) : I.encodeFunctionData('addLiquidityETH', [t.adr, mt, mt, mp, c.adr, son]) };
  yaz('Havuz kurulumu ağda deneniyor...'); const u = await dene(A, c.adr, tx);
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${guzel(mt, t.hane)} ${t.sembol} ve ${guzel(mp, PARAHANE)} ${pa} ile havuz kurulumu. Ağ ücreti en çok ${sayiYaz(u.ust, 6)} TRX.`);
  const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: p.ag, adr: t.adr, sembol: t.sembol, para: pa, token_: duz(mt, t.hane), para_: duz(mp, PARAHANE), durum: 'bekliyor' };
  await gonder(A, c, tx, u, g => { if (!g) return sil(k.no); Object.assign(k, { hash: g.hash, son: g.son, imzali: g.imzali }); return kaydet(k); });
  yaz('Gönderildi, ağın onayı bekleniyor. Sayfayı kapatma...'); ciz(); const r = await sonucla(k); ciz();
  if (r === 'belirsiz') throw hata('Sonuç henüz belli değil. Yeniden kurma. Birkaç dakika sonra sayfayı yenileyip listeye bak.');
  if (r !== 'tamam') throw hata('Havuz kurulamadı. Token ve para cüzdanında duruyor, yalnızca ağ ücreti gitti.');
  $('mk').value = $('pm').value = ''; await bitti(k, t, pa, para, B).catch(() => yaz('Havuz kuruldu. Adresi şu an okunamadı, aşağıdaki listeden işlemi açabilirsin.')); tokenOku().catch(() => {});
}
// Fiyat yazılandan değil havuzun içinden okunur: transferde kesinti yapan tokenlarda ikisi farklı çıkar
async function bitti(k, t, pa, para, B) {
  const A = AG[k.ag], h = await havuzBak(A, B, t.adr, para); if (!h.dolu) throw 0; k.havuz = goster(A, h.adr); kaydet(k); ciz();
  yaz([el('b', { textContent: 'Havuz kuruldu, herkese açık.' }), el('p', { textContent: `Şu anki fiyat: 1 ${t.sembol} = ${fiyat(h.token, h.para, t.hane)} ${pa}` }), el('div', { className: 'r' }, havuzBag(k.ag, k.havuz), islemBag(k.ag, k.hash))]);
}

$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); };
$('cuB').onclick = () => calis(async () => { await baglan(); if (bilgi) await tokenOku(); });
$('to').onchange = () => { $('el').hidden = $('to').value !== 'elle'; okuSessiz(); }; $('ea').onchange = okuSessiz;
$('pr').onchange = () => { $('pmE').textContent = 'Havuza konacak ' + paraAdi(); ozetKapat(); ilkYaz(); };
for (const i of ['mk', 'pm', 'ea']) $(i).oninput = () => { if (plan) { ozetKapat(); yaz(''); } ilkYaz(); };
$('tekB').onclick = () => document.querySelector('nav a[href="#solo"]')?.click();

/* ---------- ekran ve menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-havuz] a:not([href="#havuz"]){background:transparent!important;color:inherit!important}nav a[data-havuz-satir]{opacity:1!important;pointer-events:auto!important;cursor:pointer!important}nav a[data-havuz-satir] .havuz-yakinda{display:none!important}' }));
const satir = () => document.querySelector('nav a[href="#havuz"]'), bizim = () => !!YER[agAnahtar()];
const goz = a => {
  if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-havuz', a);
  const b = satir(); if (b) { b.style.background = a ? '#0b1f4b' : ''; b.style.color = a ? '#fff' : ''; }
};
function agYaz() {
  const A = AG[acikAg], acik = !!YER[acikAg].acik; bagli = ''; bilNo++; bilgi = null; bilgiYaz(); ozetKapat(); yaz(''); cuzYaz(); $('mk').value = $('pm').value = $('ea').value = '';
  $('b').textContent = `Havuz Planlayıcı · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; $('kapali').hidden = acik; $('ic').hidden = $('nk').hidden = !acik;
  const l = uretilenler(acikAg); $('to').replaceChildren(...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); $('el').hidden = !!l.length; if (acik && l.length) okuSessiz(); ciz();
}
async function ac() {
  goz(true); try { await hazirla(); } catch (e) { hataYaz(e); return; } if (kutu.hidden || mesgul || !bizim()) return; acikAg = agAnahtar(); agYaz();
  for (const k of liste().filter(x => x?.durum === 'bekliyor' && x.hash && AG[x.ag])) TK.hazirla().then(() => sonucla(k)).then(ciz).catch(() => {});
}
// Diğer ekranların belge dinleyicilerinden sonra çalışır, onlar kendini kapatmış olur. Başka satıra basılınca kolay-uret.js kapat() çağırır
document.addEventListener('click', e => { const a = e.target.closest?.('nav a'); if (a?.getAttribute('href') !== '#havuz' || !bizim()) return; e.preventDefault(); e.stopImmediatePropagation(); ac(); }, true);
const ESKI = /^Bu bölüm bu ağda henüz yok\. Tron'da şimdilik/, YENI = 'Bu bölüm bu ağda henüz yok. Tron\'da Token Üret, Kolay Üret, Tokenlerim, Token Transfer, Toplu Gönderim, Tek Kişilik Lansman, Eğrili Lansman, Karşılık ve Adres Üret çalışıyor. Havuz Planlayıcı Tron\'un deneme ağında açık.';
function esitle() {
  const b = satir(), v = bizim(), ag = agAnahtar(); if (b) { for (const c of b.querySelectorAll('*')) if (/^yakında$/i.test(c.textContent.trim())) c.classList.add('havuz-yakinda'); b.toggleAttribute('data-havuz-satir', v); }
  if (v) for (const p of ana.querySelectorAll('p')) if (ESKI.test(p.textContent.trim().replace(/’/g, '\''))) p.textContent = YENI;
  if (mesgul) return;
  if (!v) { acikAg = ''; if (!kutu.hidden) { goz(false); b?.click(); } return; }
  if (ag === acikAg) return; const ilk = !acikAg; acikAg = ag;
  // Panelin kendi havuz sayfası açıkken Tron'a geçildiyse ekran kendiliğinden açılır
  if (!kutu.hidden) ac(); else if (ilk && location.hash === '#havuz' && ana.style.display !== 'none') ac();
}
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
window.tpTronHavuz = { kapat: () => goz(false), YER };
})();
