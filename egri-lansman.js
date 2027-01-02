/* Eğrili Lansman: Ethereum, Base ve BNB'de Doppler, Tron'da SunPump.
   Solana'daki ekran panelin kendisindedir, ona dokunmaz. kolay-uret.js'ten sonra yüklenir, özel anahtar istemez. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !net || !ana || document.getElementById('egriLansman')) return;
const { listeDugme, kaldirildi, kontratDugme, tronSatir, logoKural, logoBagla, evmUcret, T_jwt, botDugme, AG, agAnahtar, bek, hata, istek, rpc, bagla, tronBul, tGoster, sayiYaz, kur, byt, say, yazi, pinVar, pinOku, pinYaz, pinle } = T;
let E;
const SIFIR = '0x0000000000000000000000000000000000000000', ARZ = 1e9;
const DOPPLER = { 'eth-main': ['mainnet', 'mainnet', 'ethereum'], 'base-main': ['base', 'base', 'base'], 'bsc-main': ['bsc', 'bnb', 'bsc'], 'base-sepolia': ['baseSepolia', '', ''] };
const SUNPUMP = { 'tron-main': 'TTfvyrAz86hbZk5iDpKD78pqLGgi8C7AAw', 'tron-nile': 'TLtTyEwqacNKc5CHLunKvxmqLB336R4Lrm' };
let D;
const hazirla = async () => {
  E = await T.ethers();
  try { D ||= await import(new URL('egri-doppler.js?v=2', document.baseURI).href); } catch { throw hata('Lansman dosyası yüklenemedi. İnternetini kontrol edip yeniden dene.'); }
};
const istemci = A => D.createPublicClient({ chain: D[DOPPLER[A.anahtar][0]], transport: D.fallback(A.rpc.map(u => D.http(u, { timeout: 15000 }))) });
const agBilgi = k => ({ ...AG[k], anahtar: k });
const evmAdresler = A => D.getAddresses(A.id);
const I = () => new E.Interface(['function getAssetData(address) view returns (address,address,address,address,address,address,address,uint256,uint256,address)',
  'function totalSupply() view returns (uint256)', 'function extsload(bytes32) view returns (bytes32)', 'function migrate(address)',
  'function getIntegratorFees(address,address) view returns (uint256)', 'function collectIntegratorFees(address,address,uint256)']);
const cagir = async (A, to, ad, ...p) => { const i = I(); return i.decodeFunctionResult(ad, await rpc(A, 'eth_call', { to, data: i.encodeFunctionData(ad, p) }, 'latest')); };
const dolar = n => '$' + Math.round(n).toLocaleString('tr-TR');

// Satış botu sekmesi: BNB'de Doppler havuzu Uniswap'ta açılır. Bot Base'i desteklemez.
const BOTAG = { 'eth-main': 'eth', 'bsc-main': 'bnbu', 'tron-main': 'tron' };

/* ---------- Doppler (Ethereum, Base, BNB) ---------- */
const tikle = (usdDeger, usdPara) => Math.round(Math.log(usdDeger / ARZ / usdPara) / Math.log(1.0001) / 200) * 200;
// Eğride satılacak pay: kalan token, eğri dolduğunda toplanan parayla havuz kurmaya yetmeli
const pay = (t1, t2) => Math.floor((1 / (1 + Math.pow(1.0001, (t1 - t2) / 2))) * 1e6 - 10) / 1e6;
async function paraKuru(A) {
  const d = await kur(A.test ? AG['eth-main'] : A);
  if (d > 0) return d;
  if (A.test) return 3000;
  throw hata(`${A.para} fiyatı okunamadı. Biraz sonra yeniden dene. Lansman yapılmadı.`);
}
async function dopplerIslem(A, f) {
  const pc = istemci(A), ch = D[DOPPLER[A.anahtar][0]], usd = await paraKuru(A), t1 = tikle(f.bas, usd), t2 = tikle(f.hedef, usd), s = pay(t1, t2);
  const b = new D.MulticurveBuilder(ch.id)
    .tokenConfig({ name: f.ad, symbol: f.sembol, tokenURI: f.bilgi })
    .saleConfig({ initialSupply: D.parseEther(String(ARZ)), numTokensToSell: D.parseEther(String(ARZ)), numeraire: SIFIR })
    .poolConfig({ fee: 10000, tickSpacing: 200, curves: [{ tickLower: t1, tickUpper: t2, numPositions: 1, shares: D.parseEther(s.toFixed(6)) }] })
    .withGovernance({ type: 'noOp' }).withMigration({ type: 'uniswapV2Split' }).withIntegrator(f.sahip).withUserAddress(f.sahip);
  if (f.ilk) b.withDevBuy({ exactAmountIn: D.parseEther(f.ilk), recipient: f.sahip });
  const F = new D.DopplerSDK({ publicClient: pc, chainId: ch.id }).factory, par = b.build(), cp = F.encodeCreateMulticurveParams(par);
  // Havuza geçiş eşiği eğrinin sonu olmalı; varsayılan (sonsuz) eşikte geçiş hiç olmaz
  const tip = ['tuple(uint24,int24,int24,tuple(int24,int24,uint16,uint256)[],tuple(address,uint96)[],address,bytes,bytes)'], C = E.AbiCoder.defaultAbiCoder();
  const v = [...C.decode(tip, cp.poolInitializerData)[0]];
  v[2] = v[3][0][1];
  if (Number(v[2]) !== t2) throw hata('Eğri beklenen biçimde kurulamadı. Lansman yapılmadı.');
  cp.poolInitializerData = C.encode(tip, [v]);
  par.salt = cp.salt; F.encodeCreateMulticurveParams = () => cp;
  const h = await F.prepareCreateMulticurve(par, { account: f.sahip });
  return { h, uzak: t2, bas: t1, poolId: h.prediction.poolId, airlock: h.airlock };
}
async function dopplerDurum(k) {
  const A = agBilgi(k.ag), ad = evmAdresler(A);
  const yuva = E.keccak256(E.AbiCoder.defaultAbiCoder().encode(['bytes32', 'uint256'], [k.poolId, 6]));
  const slot = BigInt((await cagir(A, ad.poolManager, 'extsload', yuva))[0]);
  let tik = Number((slot >> 160n) & 0xffffffn); if (tik >= 0x800000) tik -= 0x1000000;
  const simdi = -tik, veri = await cagir(A, k.airlock, 'getAssetData', k.adr), havuz = veri[6];
  const gecti = havuz !== SIFIR && (await cagir(A, havuz, 'totalSupply'))[0] > 0n;
  const kok = t => Math.pow(1.0001, t / 2), oran = Math.max(0, Math.min(1, (kok(simdi) - kok(k.bas)) / (kok(k.uzak) - kok(k.bas))));
  const usd = await kur(A.test ? AG['eth-main'] : A), deger = usd ? Math.pow(1.0001, simdi) * ARZ * usd : 0;
  const komisyon = gecti ? (await cagir(A, k.airlock, 'getIntegratorFees', k.f.sahip, SIFIR))[0] : 0n;
  return { gecti, hazir: !gecti && simdi >= k.uzak, oran, deger, komisyon };
}
async function evmGonder(A, c, tx) {
  const istekTx = { from: c.adr, to: tx.to, data: tx.data, value: '0x' + BigInt(tx.value || 0).toString(16) };
  const bakiye = BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest'));
  const yetmiyor = ek => hata(`Cüzdanda yeterli ${A.para} yok. ${ek}Sende ${sayiYaz(bakiye, 18)} ${A.para} var. İşlem yapılmadı.`);
  if (bakiye <= BigInt(tx.value || 0)) throw yetmiyor('İlk alım tutarı ve ağ ücreti gerekli. ');
  let gaz;
  try { gaz = BigInt(await rpc(A, 'eth_estimateGas', istekTx)) * 12n / 10n; }
  catch (e) { if (!e.rpc) throw e; if (/insufficient/i.test(e.message)) throw yetmiyor(''); throw hata('Ağ deneme işlemini kabul etmedi, işlem yapılmadı. Neden: ' + e.message.slice(0, 160)); }
  const uc = await evmUcret(A), ust = gaz * uc.tavan + BigInt(tx.value || 0);
  if (bakiye < ust) throw yetmiyor(`En az ${sayiYaz(ust, 18)} ${A.para} gerekli. `);
  return { gonder: () => c.p.request({ method: 'eth_sendTransaction', params: [{ ...istekTx, gas: '0x' + gaz.toString(16), ...uc.alan }] }), ust };
}

/* ---------- SunPump (Tron) ---------- */
const hex41 = a => '41' + a.slice(2).toLowerCase();
const tAdres = t => { const x = E.toBeHex(E.decodeBase58(t), 25); return '0x' + x.slice(4, 44); };
const secici = imza => E.id(imza).slice(2, 10);
async function tronOku(A, imza, tipler = [], degerler = [], sahip, deger = 0) {
  const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(sahip || SIFIR), contract_address: hex41(tAdres(SUNPUMP[A.anahtar])), data: secici(imza) + E.AbiCoder.defaultAbiCoder().encode(tipler, degerler).slice(2), call_value: deger });
  if (!r.result?.result || r.transaction?.ret?.[0]?.ret === 'FAILED') throw hata('Tron ağı deneme işlemini kabul etmedi, lansman yapılmadı.');
  return r;
}
function tronCagri(sahip, hedef, veri, deger, blok, limit, simdi) {
  const ref = blok.blockID.slice(16, 32), rb = BigInt(blok.block_header.raw_data.number).toString(16).padStart(16, '0').slice(12), son = simdi + 600000;
  const url = 'type.googleapis.com/protocol.TriggerSmartContract';
  const ic = byt(1, sahip) + byt(2, hedef) + say(3, deger) + byt(4, veri);
  const ham = byt(1, rb) + byt(4, ref) + say(8, son) + byt(11, say(1, 31) + byt(2, yazi(1, url) + byt(2, ic))) + say(14, simdi) + say(18, limit);
  return { son, tx: { visible: false, txID: E.sha256('0x' + ham).slice(2), raw_data_hex: ham, raw_data: {
    contract: [{ parameter: { value: { owner_address: sahip, contract_address: hedef, data: veri, ...(deger ? { call_value: deger } : {}) }, type_url: url }, type: 'TriggerSmartContract' }],
    ref_block_bytes: rb, ref_block_hash: ref, expiration: son, fee_limit: limit, timestamp: simdi } } };
}
async function sunpumpUcret(A) { return Number(BigInt('0x' + (await tronOku(A, 'mintFee()')).constant_result[0])); }
// SunPump enerjinin büyük kısmını kendisi öder: kullanıcıya düşen payı kontratın ayarından ve kontrat sahibinin elindeki enerjiden okur
async function sunpumpPay(A, enerji) {
  try {
    const c = await istek(A, '/wallet/getcontract', { value: hex41(tAdres(SUNPUMP[A.anahtar])) }), r = await istek(A, '/wallet/getaccountresource', { address: c.origin_address });
    return c.origin_address && (r.EnergyLimit || 0) - (r.EnergyUsed || 0) > enerji && (c.origin_energy_limit || 0) >= enerji ? Math.ceil(enerji * (c.consume_user_resource_percent || 0) / 100) : enerji;
  } catch { return enerji; }
}
async function sunpumpDurum(k) {
  const A = agBilgi(k.ag);
  const s = Number(BigInt('0x' + (await tronOku(A, 'getTokenState(address)', ['address'], [k.adr])).constant_result[0]));
  return { gecti: s === 3, bekliyor: s === 2 };
}

/* ---------- kayıt ---------- */
const YER = 'egri-lansman';
const liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0 && kaldirildi(k.ag, k.adr)) return true; if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YER, JSON.stringify(l.slice(0, 100))); } catch { } };

/* ---------- ekran ---------- */
const kutu = document.createElement('section'); kutu.id = 'egriLansman'; kutu.hidden = true; kutu.setAttribute('aria-label', 'Eğrili Lansman');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}#bas2{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}progress{width:100%;height:10px;accent-color:#e0115f}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2><p class="s" id="ne"></p>
<div id="lgy" hidden style="margin-top:14px;padding:18px;border:2px dashed #e0115f;border-radius:14px;font-size:18px"><b>Bu ekranda logo eklenmez.</b><p>Logolu token için aşağıdan seç:</p><div class="r"><button type="button" id="lgK" style="min-height:58px;font-size:19px;background:#e0115f;border-color:#e0115f;color:#fff">Kolay Üret'te logolu üret</button><button type="button" id="lgS" style="min-height:58px;font-size:19px">SunPump'ta logolu çıkar</button></div></div>
<form id="f" novalidate><div class="iki"><div><label for="ad">Token adı</label><input id="ad" maxlength="50" autocomplete="off" placeholder="örnek: Mavi Token"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="MAVI"></div></div>
<div id="evm"><label for="lo">Logo</label><input id="lo" type="file" accept="image/*"><label for="ac">Açıklama</label><input id="ac" maxlength="500" autocomplete="off" placeholder="Boş kalabilir">
<div id="pk" hidden><label for="pi">Pinata anahtarı (JWT, yalnızca ilk sefer)</label><input id="pi" type="text" name="pinata-jwt" autocomplete="off" spellcheck="false" data-1p-ignore data-lpignore="true" style="-webkit-text-security:disc"><p class="s">Logo ve bilgiler için gerekir. Bu tarayıcıda şifreli saklanır.</p></div></div>
<label for="il" id="ilb"></label><input id="il" inputmode="decimal" autocomplete="off" placeholder="Boş kalabilir">
<div id="evm2"><details><summary>Site, sosyal hesaplar ve eğri değerleri</summary><label for="si">Web sitesi</label><input id="si" inputmode="url" autocomplete="off" placeholder="https://"><label for="xx">X (Twitter)</label><input id="xx" inputmode="url" autocomplete="off" placeholder="https://x.com/"><label for="tg">Telegram</label><input id="tg" inputmode="url" autocomplete="off" placeholder="https://t.me/">
<div class="iki"><div><label for="bas">Başlangıç değeri ($)</label><input id="bas" inputmode="numeric" value="5000"></div><div><label for="he">Havuza geçiş değeri ($)</label><input id="he" inputmode="numeric" value="60000"></div></div></details></div>
<button id="bas2">Lansmanı başlat</button><p class="s" id="uc"></p></form><div id="d" role="status" hidden></div><p class="s" id="not"></p></div>
<div class="k" id="lk" hidden><h3>Buradan yaptığın lansmanlar</h3><div class="r"><button type="button" id="yen">Durumu yenile</button></div><div id="l"></div></div>`;
const $ = i => kok.getElementById(i);
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
ana.after(kutu);
let mesgul = false, acikAg = '', onayli = '', cizNo = 0;
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const sayi = v => { const s = v.trim().replace(/\$/g, ''); return /^\d{1,3}(\.\d{3})+$/.test(s) ? Number(s.replace(/\./g, '')) : Number(s); };
const desteklenen = a => !!(DOPPLER[a] || SUNPUMP[a]);

function aciklamaYaz() {
  const A = AG[acikAg], tron = !!SUNPUMP[acikAg], var_ = desteklenen(acikAg);
  $('b').textContent = `${A.ad} ağında eğrili lansman`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : '';
  $('f').hidden = !var_; $('evm').hidden = $('evm2').hidden = tron; $('lgy').hidden = !tron; $('lgS').hidden = !!A.test;
  $('ilb').textContent = `İlk alımın (${A.para}, isteğe bağlı)`;
  if (!var_) { $('ne').textContent = 'Bu deneme ağında eğrili lansman yok. Denemek için Base Sepolia ya da Tron Nile ağını seç.'; $('not').textContent = ''; return; }
  if (tron) {
    $('ne').textContent = 'SunPump eğrisinde kurulur. Fiyat alımlarla yükselir, eğri dolunca SunSwap havuzuna geçer.';
    $('not').textContent = 'Bu yolla kurulan token SunPump sitesinde listelenmez ve logo eklenmez. Arz ve eğri değerlerini SunPump belirler.' + (A.test ? '' : ' Logolu çıkarmak için Tek Kişilik Lansman ekranındaki "SunPump\'ta çıkar" düğmesini kullan.');
  } else {
    $('ne').textContent = 'Arz 1 milyar. Fiyat alımlarla yükselir. Eğri dolunca "Havuza geçir" düğmesiyle Uniswap V2 havuzu kurulur.';
    $('not').textContent = 'Eğride toplanan para ve kalan tokenlar havuza kalıcı kilitlenir, sana dönmez. Alım satımdan %1 ücret alınır; payın komisyon olarak birikir ve havuza geçince çekilir. Altyapı: Doppler. Four.meme gibi bir lansman sitesinde listelenmez.';
  }
}
function hedefYaz() {
  const b = sayi($('bas').value), h = sayi($('he').value);
  if (!DOPPLER[acikAg] || !(b > 0 && h > b)) return;
  const s = 1 / (1 + Math.sqrt(b / h));
  $('uc').textContent = `Eğrinin dolması için toplam yaklaşık ${dolar(s * Math.sqrt(b * h))} alım gerekir; arzın yaklaşık %${Math.round(s * 100)}'i eğride satılır.`;
}
async function ucretYaz() {
  const ag = acikAg; $('uc').textContent = '';
  if (DOPPLER[ag]) return hedefYaz();
  if (!SUNPUMP[ag]) return;
  try {
    await hazirla(); const A = agBilgi(ag), m = await sunpumpUcret(A);
    if (ag === acikAg) $('uc').textContent = `SunPump kurma ücreti ${m / 1e6} TRX, ayrıca ağ ücreti (${A.test ? 'enerjin yoksa yaklaşık 100 TRX tutabilir' : 'SunPump çoğunu kendi ödediği için genelde 1-2 TRX'}).`;
  } catch { if (ag === acikAg) $('uc').textContent = 'Ücret şu an okunamadı.'; }
}
function oku() {
  const ad = $('ad').value.trim(), sembol = $('se').value.trim(), tron = !!SUNPUMP[acikAg];
  const hatali = (i, m) => { const d = $(i).closest('details'); if (d) d.open = true; $(i).focus(); throw hata(m); };
  if (!ad) hatali('ad', 'Token adını yaz.');
  if (!sembol || /\s/.test(sembol)) hatali('se', 'Sembolü boşluksuz yaz, örnek MAVI.');
  let ilk = $('il').value.trim().replace(',', '.');
  if (ilk && !/^\d{1,9}(\.\d{1,6})?$/.test(ilk)) hatali('il', 'İlk alımı sayı olarak yaz, örnek 0,05.');
  if (ilk && !Number(ilk)) ilk = '';
  if (tron) return { f: { ad, sembol, ilk }, meta: null };
  const bas = sayi($('bas').value), hedef = sayi($('he').value);
  if (!(bas >= 1000 && bas <= 1e7)) hatali('bas', 'Başlangıç değeri en az 1000 dolar olmalı.');
  if (!(hedef >= bas * 4 && hedef <= 1e9)) hatali('he', 'Havuza geçiş değeri başlangıcın en az 4 katı olmalı.');
  const logo = $('lo').files[0] || null, bag = {};
  if (logo && (!/^image\/(png|jpeg)$/.test(logo.type) || logo.size > 1048576)) hatali('lo', 'Logo PNG ya da JPG ve en fazla 1 MB olmalı.');
  for (const [i, a, m] of [['si', 'site', 'Web sitesi'], ['xx', 'x', 'X'], ['tg', 'tg', 'Telegram']]) { const v = $(i).value.trim(); if (!v) continue; if (!/^https:\/\/[^\s"<>]+\.[^\s"<>]+$/.test(v)) hatali(i, m + ' adresi https:// ile başlamalı.'); bag[a] = v; }
  const aciklama = $('ac').value.trim(), anahtar = T_jwt($('pi')), var_ = !!(logo || aciklama || Object.keys(bag).length);
  if (var_ && !anahtar && !pinVar()) { $('pk').hidden = false; hatali('pi', 'Logo ve bilgiler için Pinata anahtarını yapıştır ya da bu alanları boşalt.'); }
  return { f: { ad, sembol, ilk, bas, hedef }, meta: var_ ? { logo, aciklama, bag, anahtar } : null };
}
let sonYuk = null;
async function bilgiYukle(f, m) {
  const im = JSON.stringify([f.ad, f.sembol, m.aciklama, m.bag, m.logo && [m.logo.name, m.logo.size, m.logo.lastModified]]);
  if (sonYuk?.im === im) return sonYuk;
  const j = m.anahtar || await pinOku();
  const logo = m.logo && await pinle(j, m.logo, 'logo.' + (m.logo.type === 'image/png' ? 'png' : 'jpg'));
  if (m.anahtar) { await pinYaz(m.anahtar); $('pi').value = ''; $('pk').hidden = true; }
  const b = { name: f.ad, symbol: f.sembol, ...(m.aciklama ? { description: m.aciklama } : {}), ...(logo ? { image: 'ipfs://' + logo } : {}), ...(m.bag.site ? { external_link: m.bag.site } : {}), ...(m.bag.x || m.bag.tg ? { links: { ...(m.bag.x ? { x: m.bag.x } : {}), ...(m.bag.tg ? { telegram: m.bag.tg } : {}) } } : {}) };
  const h = await pinle(j, new Blob([JSON.stringify(b)], { type: 'application/json' }), f.sembol.replace(/[^\w-]/g, '_') + '.json');
  return sonYuk = { im, bilgi: 'ipfs://' + h };
}

/* ---------- liste ---------- */
const goster = (A, a) => A.tron ? tGoster(a) : E.getAddress(a);
function satirCiz(k, no) {
  const A = agBilgi(k.ag); if (!AG[k.ag]) return '';
  const s = el('div', { className: 't' }, el('b', { textContent: `${k.f.ad} (${k.f.sembol})` }), el('div', { className: 's', textContent: A.ad }));
  if (k.durum !== 'tamam') { s.append(el('div', { textContent: k.durum === 'olmadi' ? 'Oluşmadı.' : 'Sonucu bekleniyor...' })); if (k.durum === 'olmadi') s.append(listeDugme(k.ag, '', k.f.sembol, k.no)); return s; }
  const adr = goster(A, k.adr), kop = el('button', { type: 'button', textContent: 'Adresi kopyala' });
  kop.onclick = async () => { try { await navigator.clipboard.writeText(adr); kop.textContent = 'Kopyalandı'; } catch { kop.textContent = 'Kopyalanamadı, elle seç'; } setTimeout(() => { kop.textContent = 'Adresi kopyala'; }, 2000); };
  const bag = (yazi_, href) => el('a', { className: 'b', href, target: '_blank', rel: 'noopener', textContent: yazi_ });
  const dg = el('div', { className: 'r' }, kop, bag('Tarayıcıda aç', A.ex + (A.tron ? '/token20/' : '/token/') + adr));
  dg.append(kontratDugme(k.ag, adr, k.f.sembol));
  if (BOTAG[k.ag]) dg.append(botDugme(BOTAG[k.ag], adr, k.f.sembol, k.no));
  const d = DOPPLER[k.ag];
  if (d?.[1]) dg.append(bag('Uniswap\'ta al sat', `https://app.uniswap.org/swap?chain=${d[1]}&outputCurrency=${adr}`), bag('Grafik', `https://dexscreener.com/${d[2]}/${adr}`));
  const bilgi = el('div', { textContent: 'Durum okunuyor...' });
  s.append(el('div', { className: 'm', textContent: adr }), dg, bilgi, listeDugme(k.ag, adr, k.f.sembol, k.no));
  (async () => {
    try {
      if (A.tron) {
        const x = await sunpumpDurum(k); if (no !== cizNo) return;
        bilgi.textContent = x.gecti ? 'SunSwap havuzuna geçti. Satış botu burada satabilir.' : x.bekliyor ? 'Eğri doldu, SunSwap havuzuna geçmeyi bekliyor.' : 'Eğride satışta.';
        return;
      }
      const x = await dopplerDurum(k); if (no !== cizNo) return;
      if (x.gecti) {
        bilgi.textContent = 'Havuza geçti (Uniswap V2).';
        if (x.komisyon > 0n) bilgi.after(dugme(`Komisyonu al (${sayiYaz(x.komisyon, 18)} ${A.para})`, () => islem(k, 'komisyon', x.komisyon)));
      } else {
        bilgi.textContent = `Eğride satışta. Doluluk %${Math.floor(x.oran * 100)}${x.deger ? `, şu anki değer yaklaşık ${dolar(x.deger)}` : ''}.`;
        bilgi.after(el('progress', { max: 1, value: x.oran }));
        if (x.hazir) { bilgi.textContent = 'Eğri doldu. Havuzu kurmak için düğmeye bas.'; bilgi.after(dugme('Havuza geçir', () => islem(k, 'gecir'))); }
      }
    } catch { if (no === cizNo) bilgi.textContent = 'Durum şu an okunamadı. "Durumu yenile" ile tekrar dene.'; }
  })();
  return s;
}
const dugme = (y, f) => { const b = el('button', { type: 'button', textContent: y }); b.onclick = f; return el('div', { className: 'r' }, b); };
async function listeCiz() {
  const l = liste(), no = ++cizNo; $('lk').hidden = !l.length;
  if (!l.length) return;
  try { await hazirla(); } catch { return; }
  if (no === cizNo) $('l').replaceChildren(...T.listeSuz('egri-lansman', l, $('l'), listeCiz).map(k => satirCiz(k, no)));
}
const hataYaz = e => {
  const m = e?.shortMessage || e?.message || String(e); if (e?.pin) $('pk').hidden = false;
  yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. İşlem yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata, işlem yapılmadı: ' + m.slice(0, 200), 1);
};
const kilitle = v => { mesgul = v; $('bas2').disabled = net.disabled = v; };
async function islem(k, ne, miktar) {          // havuza geçirme ve komisyon çekme
  if (mesgul) return; kilitle(true);
  try {
    await hazirla(); const A = agBilgi(k.ag); yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A), i = I();
    if (ne === 'komisyon' && c.adr !== k.f.sahip) throw hata('Komisyonu yalnızca lansmanı yapan cüzdan çekebilir. Cüzdanda o hesabı seç.');
    const veri = ne === 'gecir' ? i.encodeFunctionData('migrate', [k.adr]) : i.encodeFunctionData('collectIntegratorFees', [c.adr, SIFIR, miktar]);
    const t = await evmGonder(A, c, { to: k.airlock, data: veri });
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla.`); const h = await t.gonder();
    yaz('Onaylandı, ağda işleniyor...');
    let r; for (let n = 0; n < 100 && !r; n++) { await bek(3000); try { r = await rpc(A, 'eth_getTransactionReceipt', h); } catch (e) { if (!e.ag && !e.rpc) throw e; } }
    if (!r) yaz('Sonuç henüz belli değil. Biraz sonra "Durumu yenile" düğmesine bas.', 1);
    else if (BigInt(r.status) !== 1n) yaz('İşlem ağda başarısız oldu.', 1);
    else yaz(ne === 'gecir' ? 'Havuz kuruldu.' : 'Komisyon cüzdanına geldi.');
  } catch (e) { hataYaz(e); }
  kilitle(false); listeCiz();
}

/* ---------- lansman ---------- */
async function bitir(k) {
  const A = agBilgi(k.ag); let sonuc = 'belirsiz';
  for (let n = 0; n < 260 && sonuc === 'belirsiz'; n++) {
    try {
      if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash });
        if (i.id) {
          const lp = tAdres(SUNPUMP[k.ag]).slice(2).toLowerCase(), log = i.log?.find(x => x.address.toLowerCase() === lp && x.topics[0].startsWith('1ff0a01c'));
          if (i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS')) sonuc = 'olmadi';
          else if (log) { k.adr = '0x' + log.data.slice(24, 64); sonuc = 'tamam'; }
        } else if ((await istek(A, '/walletsolidity/getnowblock', {})).block_header?.raw_data?.timestamp > k.son + 60000 && !(await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash })).id) sonuc = 'olmadi';
        else if (n % 5 === 4 && k.imzali) istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => {});
      } else {
        // Cüzdanda hızlandırılan işlemin numarası değişir; token adresi değişmediği için adrese bakılır
        if ((await rpc(A, 'eth_getCode', k.adr, 'latest')).length > 2) sonuc = 'tamam';
        else { const r = await rpc(A, 'eth_getTransactionReceipt', k.hash); if (r && BigInt(r.status) === 0n) sonuc = 'olmadi'; }
      }
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (sonuc === 'belirsiz') await bek(3000);
  }
  if (sonuc === 'belirsiz') { yaz('Sonuç henüz belli değil. Yeniden başlatma. Sayfayı biraz sonra yenile, kaldığı yerden bakar.', 1); return; }
  k.durum = sonuc; delete k.imzali; kaydet(k); listeCiz();
  if (sonuc === 'olmadi') yaz('İşlem ağda gerçekleşmedi, lansman oluşmadı. Yeniden deneyebilirsin.', 1);
  else yaz([el('b', { textContent: `${k.f.ad} lansmanı başladı.` }), el('div', { className: 'm', textContent: goster(A, k.adr) }), ...(BOTAG[k.ag] ? [el('div', { className: 'r' }, botDugme(BOTAG[k.ag], goster(A, k.adr), k.f.sembol, k.no))] : [])]);
}
async function baslat() {
  if (mesgul) return; if (agAnahtar() !== acikAg) { agDegis(); return; }
  kilitle(true);
  try {
    const { f, meta } = oku(), ag = acikAg, A = agBilgi(ag); if (!A.tron && !logoVar(f.ad + '|' + f.sembol)) throw hata('Logo seçmedin, token logosuz kurulur ve sonradan eklenemez. ' + logoKural() + ' Logosuz kurmak istiyorsan düğmeye bir daha bas.');
    const imza = [ag, f.ad, f.sembol].join('|'), ayni = liste().find(k => k.durum !== 'olmadi' && [k.ag, k.f.ad, k.f.sembol].join('|') === imza);
    if (ayni && onayli !== imza) { onayli = imza; throw hata('Bu ad ve sembolle bu ağda zaten bir lansmanın var. İkincisini istiyorsan düğmeye bir daha bas.'); }
    onayli = '';
    yaz('Hazırlanıyor...'); await hazirla();
    yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); f.sahip = c.adr;
    const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, f, durum: 'bekliyor' };
    if (A.tron) {
      yaz('Ücret ve bakiye kontrol ediliyor...');
      const mint = await sunpumpUcret(A), ilk = f.ilk ? Number(E.parseUnits(f.ilk, 6)) : 0, deger = mint + ilk;
      const bakiye = (await istek(A, '/wallet/getaccount', { address: hex41(c.adr) })).balance || 0;
      const yetmiyor = gerek => hata(`Cüzdanda yeterli TRX yok. En az ${Math.ceil(gerek / 1e6)} TRX gerekli, sende ${bakiye / 1e6} TRX var. Lansman yapılmadı.`);
      if (bakiye < deger) throw yetmiyor(deger);
      const veri = secici('createAndInitPurchase(string,string)') + E.AbiCoder.defaultAbiCoder().encode(['string', 'string'], [f.ad, f.sembol]).slice(2);
      const [r, p] = await Promise.all([tronOku(A, 'createAndInitPurchase(string,string)', ['string', 'string'], [f.ad, f.sembol], c.adr, deger), istek(A, '/wallet/getchainparameters', {})]);
      const g = x => p.chainParameter.find(y => y.key === x)?.value;
      const limit = Math.ceil(r.energy_used * (g('getEnergyFee') || 100) * 1.3), gider = Math.ceil(await sunpumpPay(A, r.energy_used) * (g('getEnergyFee') || 100) * 1.3), ust = deger + gider + 1000 * (g('getTransactionFee') || 1000);
      if (bakiye < ust) throw yetmiyor(ust);
      const blok = await istek(A, '/wallet/getnowblock', {}), t = tronCagri(hex41(c.adr), hex41(tAdres(SUNPUMP[ag])), veri, deger, blok, limit, Math.max(Date.now(), blok.block_header.raw_data.timestamp));
      yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}), gönderilecek ${deger / 1e6} TRX, ağ ücreti yaklaşık ${Math.ceil(gider / 1e6)} TRX.`);
      const im = await tronBul().trx.sign(structuredClone(t.tx)), s = im?.signature?.[0]?.replace(/^0x/, '');
      if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== t.tx.txID) throw hata('Cüzdan işlemi imzalamadı. Lansman yapılmadı.');
      Object.assign(k, { hash: t.tx.txID, son: t.son, imzali: byt(1, t.tx.raw_data_hex) + byt(2, s.toLowerCase()) });
      kaydet(k); listeCiz(); yaz('Ağa gönderiliyor...');
      const y = await istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => null);
      if (y && !y.result && y.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(y.code)) { k.durum = 'olmadi'; kaydet(k); throw hata('Tron ağı işlemi kabul etmedi, lansman yapılmadı. Neden: ' + (/BAND/.test(y.code) ? 'TRX yetersiz.' : y.code)); }
    } else {
      if (f.ilk) {
        const usd = await paraKuru(A), sinir = 0.5 * Math.sqrt(f.bas * f.hedef) / usd;
        if (Number(f.ilk) > sinir) throw hata(`İlk alım en fazla yaklaşık ${sinir.toLocaleString('tr-TR', { maximumSignificantDigits: 2 })} ${A.para} olabilir.`);
      }
      f.bilgi = 'data:application/json,' + encodeURIComponent(JSON.stringify({ name: f.ad, symbol: f.sembol }));
      if (meta) { yaz('Logo ve bilgiler yükleniyor...'); f.bilgi = (await bilgiYukle(f, meta)).bilgi; }
      yaz('Eğri hazırlanıyor ve ağda deneniyor...');
      const x = await dopplerIslem(A, f);
      const t = await evmGonder(A, c, x.h.transaction);
      Object.assign(k, { adr: x.h.prediction.tokenAddress.toLowerCase(), poolId: x.poolId, bas: x.bas, uzak: x.uzak, airlock: x.airlock });
      yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}) lansmanı, en çok ${sayiYaz(t.ust, 18)} ${A.para}${f.ilk ? ' (ilk alım dahil)' : ''}.`);
      k.hash = await t.gonder();
      if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden başlatmadan önce cüzdanındaki son işlemlere bak.');
      kaydet(k); listeCiz();
    }
    yaz('Onaylandı, ağda kuruluyor. Genelde bir dakikadan kısa sürer...'); await bitir(k);
  } catch (e) { hataYaz(e); }
  kilitle(false);
}
$('f').onsubmit = e => { e.preventDefault(); baslat(); };
const logoVar = logoBagla($('lo'));
// Tron'da bu ekran logo eklemez: logolu üretimin yapıldığı ekranı menüden açar
$('lgK').onclick = () => document.getElementById('kolayNav')?.click();
$('lgS').onclick = () => document.querySelector('nav a[href="#solo"]')?.click();
$('bas2').before(tronSatir()); $('yen').onclick = () => listeCiz(); addEventListener('tp-liste', () => { listeCiz(); });
$('bas').oninput = $('he').oninput = hedefYaz;
$('lo').onchange = () => { if ($('lo').files[0] && !pinVar()) $('pk').hidden = false; };

/* ---------- menü: panelin "Eğrili Lansman" satırı EVM ve Tron ağlarında bu ekranı açar ---------- */
document.head.append(el('style', { textContent: 'nav[data-egri] a:not([href="#dbc"]){background:transparent!important;color:inherit!important}nav a[data-egri-satir] .egri-yakinda{display:none!important}nav a[data-egri-satir]{opacity:1!important;pointer-events:auto!important;cursor:pointer!important}' }));
const satir = () => document.querySelector('nav a[href="#dbc"]');
const goz = a => {
  if (!a && kutu.hidden) return;
  kutu.hidden = !a; ana.style.display = a ? 'none' : '';
  document.querySelector('nav')?.toggleAttribute('data-egri', a);
  const b = satir(); if (b) { b.style.background = a ? '#0b1f4b' : ''; b.style.color = a ? '#fff' : ''; }
};
const rozet = () => {
  const b = satir(); if (!b) return;
  const bizim = !!agAnahtar();
  for (const c of b.querySelectorAll('*')) if (/^yakında$/i.test(c.textContent.trim())) c.classList.add('egri-yakinda');
  b.toggleAttribute('data-egri-satir', bizim);
};
const agDegis = () => {
  const ag = agAnahtar(); rozet();
  if (!ag) { acikAg = ''; if (!kutu.hidden) { goz(false); satir()?.click(); } return; }
  if (ag !== acikAg) { acikAg = ag; onayli = ''; yaz(''); aciklamaYaz(); ucretYaz(); if (!kutu.hidden) listeCiz(); }
};
document.addEventListener('click', e => {
  const a = e.target.closest?.('nav a'); if (!a || a.id === 'botNav') return;
  if (a.getAttribute('href') === '#dbc' && agAnahtar()) {
    e.preventDefault(); e.stopImmediatePropagation();
    const k = document.getElementById('kolayUret'); if (k && !k.hidden) { k.hidden = true; document.querySelector('nav')?.removeAttribute('data-kolay'); const n = document.getElementById('kolayNav'); if (n) n.style.cssText = ''; }
    agDegis(); goz(true); listeCiz(); hazirla().catch(() => {});   // düğmeye basınca bekletmesin
  } else goz(false);
}, true);
net.addEventListener('change', () => setTimeout(agDegis, 0));
setInterval(() => { if (mesgul) return; if (agAnahtar() !== acikAg) agDegis(); else rozet(); }, 400);
if (agAnahtar()) agDegis();
// Ağır lansman dosyası yalnızca gerektiğinde yüklenir: bölüm açılınca ya da yarım kalan lansman varsa
const yarim = () => liste().filter(x => x.durum === 'bekliyor' && x.hash);
if (yarim().length) hazirla().then(async () => { for (const k of yarim()) await bitir(k); }).catch(() => {});
})();
