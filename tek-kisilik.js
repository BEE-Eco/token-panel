/* Tek Kişilik Lansman: Tron (SunSwap V3), Ethereum ve Base (Uniswap V3), BNB (PancakeSwap V3).
   Solana'daki ekran panelin kendisindedir, ona dokunmaz. kolay-uret.js'ten sonra yüklenir, özel anahtar istemez.
   Kaynak: tek-kisilik-kontrat.json içindeki "girdi". */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !net || !ana || document.getElementById('tekKisilik')) return;
const { sureYaz, sureOku, sureliOku, SURENOT, isimKaydet, isimYukle, yetkiDugme, MINTNOT, listeDugme, kaldirildi, kontratDugme, tronSec, tronSay, adresKutu, adresAra, kopDugme, tokenSayfasi, basvuruKutu, disBag, uzakCuzdan, enerji, tronscanIzle, tronscanKutu, logoSakla, GECIT, logoAdresi, logoResim, logoKural, logoBagla, evmUcret, dogrula, evmAdi, evmSec, evmSayi, TRONNOT, cuzdanaEkle, T_jwt, kurulum, tronIslem, AG, agAnahtar, bek, hata, istek, rpc, bagla, tronBul, tronAdi, tGoster, sayiYaz, byt, say, yazi, pinVar, pinOku, pinYaz, pinle } = T;
let E, K;
const SIFIR = '0x' + '0'.repeat(40);
// npm: havuz kontratı (NonfungiblePositionManager). Kaynak: Uniswap, PancakeSwap ve SunSwap'ın kendi belgeleri
const YER = {
  'eth-main':     { npm: '0xC36442b4a4522E871399CD717aBDD847Ab11FE88', dex: 'Uniswap V3', para: { USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7' }, poz: n => 'https://app.uniswap.org/positions/v3/ethereum/' + n },
  'base-main':    { npm: '0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1', dex: 'Uniswap V3', para: { USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }, poz: n => 'https://app.uniswap.org/positions/v3/base/' + n },
  'bsc-main':     { npm: '0x46A15B0b27311cedF172AB29E4f4766fbE7F4364', dex: 'PancakeSwap V3', para: { USDT: '0x55d398326f99059fF775485246999027B3197955', USDC: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d' }, poz: n => `https://pancakeswap.finance/liquidity/${n}?chain=bsc` },
  'eth-sepolia':  { npm: '0x1238536071E1c677A632429e3655c799b22cDA52', dex: 'Uniswap V3', para: {} },
  'base-sepolia': { npm: '0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2', dex: 'Uniswap V3', para: {} },
  'bsc-testnet':  { npm: '0x427bF5b37357632377eCbEC9de3626C71A5396c1', dex: 'PancakeSwap V3', para: {} },
  'tron-main':    { npm: 'TLSWrv7eC1AZCXkRjpqMZUmvgd99cj7pPF', dex: 'SunSwap V3', para: { USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' }, poz: () => 'https://sun.io/' },
  'tron-nile':    { npm: 'TPQzqHbCzQfoVdAV6bLwGDos8Lk2UjXz2R', dex: 'SunSwap V3', para: {} }
};
const UCRET = { 'PancakeSwap V3': [[2500, 50], [10000, 200], [500, 10]], _: [[3000, 60], [10000, 200], [500, 10]] };
// Lansman işleminin yaklaşık gazı; kontrat kurulmadan önceki bakiye denetimi için. Tron: ağda ölçülen 8,14 milyon enerji ve %30 pay, artı token kurulumu ve izin
// Ethereum'un yeni kuralında (Glamsterdam, EIP-8037) kontrat kurmak çok daha fazla gaz ister: kontratın ağdaki tahmininden anlaşılır, gerçek ağa geldiğinde kendiliğinden geçer
const yeniKural = {};
const pahali = async A => (A.id !== 1 && A.id !== 11155111) ? false : yeniKural[A.id] ??= await rpc(A, 'eth_estimateGas', { from: '0x000000000000000000000000000000000000dEaD', data: '0x' + K.hazirKod + E.AbiCoder.defaultAbiCoder().encode(['address'], [adresCoz(A, A.npm, '')]).slice(2) }).then(g => BigInt(g) > 5000000n, () => undefined);
const DEGGAZ = 800000;                       // adı değişebilen tokenın kontratı daha büyüktür
const GAZ = async A => A.tron ? 11200000 : await pahali(A) ? 49000000 : 7500000;
const agBilgi = k => ({ ...AG[k], anahtar: k, ...YER[k] });
const hazirla = async () => {
  E = await T.ethers();
  try { if (!K) { const y = await fetch('tek-kisilik-kontrat.json?v=2'); if (!y.ok) throw 0; K = await y.json(); } } catch { throw hata('Lansman dosyası yüklenemedi. İnternetini kontrol edip yeniden dene.'); }
};

/* ---------- eğri hesabı ---------- */
const TIK = Math.log(1.0001);
const karekok = n => { if (n < 2n) return n; let x = 1n << BigInt((n.toString(2).length + 1) >> 1); for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } };
// arz, butce: en küçük birimde. hedef: "1 token kaç karşılık" (1e18 ile çarpılmış tam sayı)
function egri({ arz, butce, hedef, dt, dk, ucret, aralik }) {
  const p = Number(hedef) / 1e18 * 10 ** (dk - dt), S = Number(arz), net_ = Number(butce) * (1 - ucret / 1e6) * 0.99999;
  const t1 = Math.log(p) / TIK, ust = (Math.floor(t1 / aralik) + 1) * aralik, k = t => Math.exp(t * TIK / 2);
  if (net_ >= S * p * 0.8) throw hata('Bütçe bu arz ve hedef fiyat için çok yüksek. Bütçeyi azalt ya da arzı artır.');
  const L = a => S / (1 / k(a) - 1 / k(ust)), bedel = a => L(a) * (Math.sqrt(p) - k(a));
  let alt = Math.min(Math.floor(2 * Math.log(net_ / S / Math.sqrt(p)) / TIK / aralik) * aralik + 4 * aralik, Math.floor(t1 / aralik) * aralik - aralik);
  while (alt > -887000 && bedel(alt) > net_) alt -= aralik;
  if (alt <= -887000 || ust >= 887000) throw hata('Bu değerlerle eğri kurulamıyor. Bütçeyi artır ya da arzı azalt.');
  if (L(alt) < 1e6) throw hata('Bütçe bu token için çok küçük, eğri hassas kurulamıyor. Bütçeyi artır.');
  const kok = karekok(hedef * 10n ** BigInt(dk) * (1n << 192n) / (10n ** 18n * 10n ** BigInt(dt)));
  return { alt, ust, kok, odenecek: bedel(alt) / (1 - ucret / 1e6), alinacak: L(alt) * (1 / k(alt) - 1 / Math.sqrt(p)), bas: Math.exp(alt * TIK) * 10 ** (dt - dk) };
}

/* ---------- ağ okuma ve işlem ---------- */
const hex41 = a => '41' + a.slice(2).toLowerCase();
const goster = (A, a) => A.tron ? tGoster(a) : E.getAddress(a);
function adresCoz(A, metin, ne) {
  const a = String(metin).trim();
  try {
    if (!A.tron) return E.getAddress(a).toLowerCase();
    const x = '0x' + E.toBeHex(E.decodeBase58(a), 25).slice(4, 44); if (tGoster(x) !== a) throw 0; return x;
  } catch { throw hata(`${ne} geçerli bir ${A.ad} adresi değil.`); }
}
const arayuz = () => new E.Interface([...K.abi, ...K.hazirAbi.filter(x => x.name === 'baslatHazir'), 'function getPool(address,address,uint24) view returns (address)', 'function decimals() view returns (uint8)', 'function symbol() view returns (string)', 'function balanceOf(address) view returns (uint256)', 'function allowance(address,address) view returns (uint256)', 'function approve(address,uint256)',
  'function factory() view returns (address)', 'function WETH9() view returns (address)', 'function feeAmountTickSpacing(uint24) view returns (int24)']);
async function oku(A, to, ad, ...p) {
  const i = arayuz(), data = i.encodeFunctionData(ad, p); let c;
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) }); c = '0x' + (r.constant_result?.[0] || ''); }
  else c = await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Kontrat okunamadı.', { bos: true });
  return i.decodeFunctionResult(ad, c)[0];
}
const paraBakiye = async (A, a) => A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: hex41(a) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', a, 'latest'));
const HANE = A => A.tron ? 6 : 18;

// Tron işlemi sayfada kurulur: sunucunun hazırladığı işlem imzalanmaz
function tronTx(sahip, to, veri, deger, blok, limit, simdi, isim) {
  const s = hex41(sahip), ref = blok.blockID.slice(16, 32), rb = BigInt(blok.block_header.raw_data.number).toString(16).padStart(16, '0').slice(12), son = simdi + 600000;
  let tur, no, ic, value;
  if (to) {
    tur = 'TriggerSmartContract'; no = 31; ic = byt(1, s) + byt(2, hex41(to)) + say(3, deger) + byt(4, veri);
    value = { owner_address: s, contract_address: hex41(to), data: veri, ...(deger ? { call_value: deger } : {}) };
  } else {
    const ad = isim || 'TekKisilikLansman'; tur = 'CreateSmartContract'; no = 30;
    ic = byt(1, s) + byt(2, byt(1, s) + byt(4, veri) + say(6, 100) + yazi(7, ad) + say(8, 10000000));
    value = { owner_address: s, new_contract: { bytecode: veri, consume_user_resource_percent: 100, name: ad, origin_address: s, origin_energy_limit: 10000000 } };
  }
  const url = 'type.googleapis.com/protocol.' + tur;
  const ham = byt(1, rb) + byt(4, ref) + say(8, son) + byt(11, say(1, no) + byt(2, yazi(1, url) + byt(2, ic))) + say(14, simdi) + say(18, limit);
  const txID = E.sha256('0x' + ham).slice(2);
  return { son, adres: '0x' + E.keccak256('0x' + txID + s).slice(26), tx: { visible: false, txID, raw_data_hex: ham, raw_data: { contract: [{ parameter: { value, type_url: url }, type: tur }], ref_block_bytes: rb, ref_block_hash: ref, expiration: son, fee_limit: limit, timestamp: simdi } } };
}
// Ücreti hesaplar ve ağda dener. tx: { to?, data: '0x..', value: BigInt }
// ek: sonraki adımlar için de ayrılması gereken { d: tutar, g: iş miktarı, b: birim ücret }
async function dene(A, sahip, tx, ek = { d: 0n, g: 0n, b: 0n }) {
  const bak = await paraBakiye(A, sahip), h = HANE(A);
  const az = gerek => hata(`Cüzdanda yeterli ${A.para} yok. En az ${sayiYaz(gerek, h)} ${A.para} gerekli, sende ${sayiYaz(bak, h)} ${A.para} var. Bu adım yapılmadı.`);
  if (bak < tx.value + ek.d) throw az(tx.value + ek.d);
  let ust, limit, alan, sonra = ek.d + ek.g * ek.b;
  if (A.tron) {
    const [r, c, var_] = await Promise.all([istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(sahip), ...(tx.to ? { contract_address: hex41(tx.to) } : {}), data: tx.data.slice(2), call_value: Number(tx.value) }), istek(A, '/wallet/getchainparameters', {}), enerji(A, sahip)]);
    if (!r.result?.result || !r.energy_used || r.transaction?.ret?.[0]?.ret === 'FAILED') throw hata('Tron ağı deneme işlemini kabul etmedi, bu adım yapılmadı.' + neden(r.constant_result?.[0]));
    const g = k => BigInt(c.chainParameter.find(x => x.key === k)?.value || 0);
    const is_ = BigInt(r.energy_used) * 13n / 10n, b = g('getEnergyFee') || 100n, kalan = var_ > is_ ? var_ - is_ : 0n; limit = is_ * b;
    sonra = ek.d + (ek.g > kalan ? ek.g - kalan : 0n) * ek.b;
    ust = (is_ > var_ ? is_ - var_ : 0n) * b + BigInt(tx.data.length / 2 + (tx.ekBayt || 500)) * (g('getTransactionFee') || 1000n);
    if (limit > (g('getMaxFeeLimit') || 15000000000n)) throw hata('Bu işlem Tron\'un izin verdiği en yüksek ücreti aşıyor, yapılmadı.');
  } else {
    const t = { from: sahip, data: tx.data, value: '0x' + tx.value.toString(16), ...(tx.to ? { to: tx.to } : {}) };
    // Yeni kurulan kontratı bazı sunucular birkaç saniye geç görür; o anda sorulan ücret sınırı eksik çıkar ve işlem yarıda kesilir
    if (tx.to) for (let n = 0, gorulen = 0; gorulen < 3; n++) { if ((await rpc(A, 'eth_getCode', tx.to, 'latest')).length > 2) gorulen++; else { gorulen = 0; if (n > 20) throw hata('Kontrat ağda henüz görünmüyor. Biraz sonra "Lansmana devam et" ile sürdür.'); await bek(2000); } }
    try { const [g1, g2] = [await rpc(A, 'eth_estimateGas', t), tx.to ? await rpc(A, 'eth_estimateGas', t) : '0x0'].map(BigInt); limit = (g1 > g2 ? g1 : g2) * 12n / 10n; }
    catch (e) { if (!e.rpc) throw e; if (/insufficient funds/i.test(e.message)) throw hata(`Cüzdandaki ${A.para} bu işlem ve ağ ücreti için yetmiyor. Bu adım yapılmadı.`); throw hata('Ağ deneme işlemini kabul etmedi, bu adım yapılmadı. Neden: ' + cevir(e.message.slice(0, 160))); }
    const uc = await evmUcret(A); alan = uc.alan; ust = limit * uc.tavan;
    // Base, ağ ücretine ek olarak Ethereum'a yazılan veri için de ücret keser
    if (A.id === 8453 || A.id === 84532) ust += BigInt(await rpc(A, 'eth_call', { to: '0x420000000000000000000000000000000000000F', data: new E.Interface(['function getL1Fee(bytes) view returns (uint256)']).encodeFunctionData('getL1Fee', [tx.data]) }, 'latest')) * 13n / 10n;
  }
  if (bak < tx.value + ust + sonra) throw az(tx.value + ust + sonra);
  return { ust, limit, alan };
}
const cevir = m => /butce yetmedi/.test(m) ? 'bütçe hedef fiyata ulaşmaya yetmiyor. Araya başka alım girmiş olabilir.' : /havuz var/.test(m) ? 'bu token için havuz zaten açılmış.' : /odeme olmadi/.test(m) ? 'karşılık tokenı çekilemedi, bakiyeni ve onayını kontrol et.' : /Too little received|Price slippage|Insufficient WETH9/.test(m) ? 'fiyat bu sırada değişti. Yeniden dene.' : m;
const neden = c => { try { return c?.startsWith('08c379a0') ? ' Neden: ' + cevir(E.AbiCoder.defaultAbiCoder().decode(['string'], '0x' + c.slice(8))[0]) : ''; } catch { return ''; } };

// TronLink izin penceresinde miktar elle yazılabilir ve işlem yeniden kurulur. Yalnızca miktarı değişmişse kabul edilir:
// aynı cüzdan, aynı token, aynı izin verilen adres, TRX göndermeyen ve gereken miktardan az olmayan approve. İmzalanan metnin kendisi denetlenir
function izinDegisti(asil, im, enaz) {
  const ham = String(im.raw_data_hex || '').toLowerCase(); if (!/^([0-9a-f]{2})+$/.test(ham) || E.sha256('0x' + ham).slice(2) !== im.txID) return false;
  const a = asil.raw_data.contract[0].parameter.value, d = String(im.raw_data?.contract?.[0]?.parameter?.value?.data || '').toLowerCase(), url = 'type.googleapis.com/protocol.TriggerSmartContract';
  if (d.length !== 136 || d.slice(0, 72) !== a.data.slice(0, 72).toLowerCase()) return false;
  const govde = byt(11, say(1, 31) + byt(2, yazi(1, url) + byt(2, byt(1, a.owner_address) + byt(2, a.contract_address) + byt(4, d)))); if (ham.split(govde).length !== 2 || (ham.match(/54726967676572536d617274436f6e7472616374/g) || []).length !== 1) return false;
  if (BigInt('0x' + d.slice(72)) < enaz) throw hata('Cüzdanda yazdığın izin miktarı az. Panelin istediği miktarı ya da fazlasını yaz. Hiçbir işlem gönderilmedi.'); return true;
}
// Cüzdana gönderir. Gönderilen işlem ağda beklenmeden önce "kayit" ile saklanır.
async function gonder(A, c, tx, u, kayit) {
  if (A.tron) {
    const blok = await istek(A, '/wallet/getnowblock', {}), an = Math.max(Date.now(), blok.block_header.raw_data.timestamp), t = tx.kur ? await tx.kur(blok, Number(u.limit), an) : tronTx(c.adr, tx.to, tx.data.slice(2), Number(tx.value), blok, Number(u.limit), an, tx.ad);
    const im = await tronBul().trx.sign(structuredClone(t.tx)), s = im?.signature?.[0]?.replace(/^0x/, '');
    if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== t.tx.txID && !(tx.esnek && izinDegisti(t.tx, im, tx.esnek))) throw hata('Cüzdan işlemi imzalamadı. Bu adım yapılmadı.');
    const ayni = im.txID === t.tx.txID, k = { hash: im.txID, son: ayni ? t.son : Math.max(t.son, Number(im.raw_data.expiration) || 0), imzali: byt(1, ayni ? t.tx.raw_data_hex : im.raw_data_hex.toLowerCase()) + byt(2, s.toLowerCase()), ...(tx.to ? {} : { adr: t.adres }) };
    if (kayit(k) === false) { kayit(null); throw hata(DEPODOLU); }
    const y = await istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => null);
    if (y && !y.result && y.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(y.code)) { kayit(null); throw hata('Tron ağı işlemi kabul etmedi, bu adım yapılmadı. Neden: ' + (/BAND/.test(y.code) ? 'TRX yetersiz.' : y.code)); }
    return k;
  }
  const [blok, once] = (await Promise.all([rpc(A, 'eth_blockNumber'), rpc(A, 'eth_getTransactionCount', c.adr, 'latest')])).map(Number);
  const hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: c.adr, ...(tx.to ? { to: tx.to } : {}), data: tx.data, value: '0x' + tx.value.toString(16), gas: '0x' + u.limit.toString(16), ...u.alan }] });
  if (!/^0x[0-9a-f]{64}$/i.test(hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden denemeden önce cüzdanındaki son işlemlere bak.');
  const k = { hash, blok, once, sahip: c.adr, nonce: undefined }; kayit(k); return k;
}
// Adreste kod var mı: geride kalmış tek sunucuya güvenilmez, hepsine birkaç kez sorulur. null: yanıt alınamadı
async function kodVar(A, adr) {
  let yanit = false;
  for (let m = 0; m < 5; m++) {
    if (m) await bek(3000); yanit = false;
    for (const u of A.rpc) try {
      const B = { ...A, rpc: [u] }, c = A.tron ? await istek(B, '/wallet/getcontract', { value: hex41(adr) }) : await rpc(B, 'eth_getCode', adr, 'latest');
      if (A.tron ? c.bytecode : c?.length > 2) return true; if (A.tron ? !Object.keys(c).length : c) yanit = true;
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
  }
  return yanit ? false : null;
}
// Havuz kurulmadıysa arzın tamamı hâlâ cüzdandadır
const havuzYok = async (A, k) => !!k.adr && await oku(A, k.adr, 'balanceOf', k.f.sahip) === BigInt(k.f.arz) * 10n ** BigInt(k.f.dt);
// Cüzdanda hızlandırılan, iptal edilen ya da ağdan düşen işlemin sonucu (EVM). bak: havuz kaydını okur, kur: kurulan kontratı tanır. null: henüz belli değil
async function degisti(A, k, n, bak, kur) {
  const sahip = k.sahip || k.f?.sahip; if (!sahip || !(bak || kur)) return null;
  const t = await rpc(A, 'eth_getTransactionByHash', k.hash); if (t) k.nonce = Number(t.nonce);
  const simdi = Number(await rpc(A, 'eth_getTransactionCount', sahip, 'latest')), belli = k.nonce !== undefined;
  if (belli ? simdi <= k.nonce : t || n < 200 || k.once === undefined || simdi <= k.once) {
    if (t || k.blok === undefined) return null; const b = await rpc(A, 'eth_getBlockByNumber', '0x' + k.blok.toString(16), false);
    if (!b || Date.now() / 1000 - Number(b.timestamp) < 86400) return null;      // bir gündür ağda görünmeyen işlem düşmüştür
  }
  await bek(4000); if (await rpc(A, 'eth_getTransactionReceipt', k.hash)) return null;
  if (bak) {
    let okundu = false;
    for (let m = 0; m < 3; m++) { if (m) await bek(3000); try { const l = await bak(); if (l) return l; okundu = true; } catch (e) { if (!e.ag && !e.rpc) throw e; okundu = false; } }
    return okundu || await havuzYok(A, k) ? { durum: 'olmadi' } : null;
  }
  const adres = s => E.getCreateAddress({ from: sahip, nonce: s }).toLowerCase();
  if (belli) { if (simdi <= k.nonce) return { durum: 'olmadi' }; const v = await kodVar(A, adres(k.nonce)); return v === null ? null : v ? { durum: 'tamam', adr: adres(k.nonce), loglar: [] } : { durum: 'olmadi' }; }
  if (k.once !== undefined) for (let s = k.once; s < Math.min(simdi, k.once + 20); s++) {
    const a = adres(s); if ((await rpc(A, 'eth_getCode', a, 'latest')).length <= 2) continue;
    try { if (await kur(a)) return { durum: 'tamam', adr: a, loglar: [] }; } catch (e) { if (!e.bos && !/revert/i.test(e.message)) throw e; }
  }
  return { durum: 'olmadi' };
}
// { durum: 'tamam' | 'olmadi' | 'belirsiz', loglar, adr }
async function bekle(A, k, bak, kur) {
  for (let n = 0; n < 260; n++) {
    try {
      if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash });
        if (i.id) return i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS') ? { durum: 'olmadi' } : { durum: 'tamam', adr: k.adr, loglar: (i.log || []).map(l => ({ address: '0x' + l.address.slice(-40), topics: l.topics.map(x => '0x' + x), data: '0x' + (l.data || '') })) };
        if ((await istek(A, '/walletsolidity/getnowblock', {})).block_header?.raw_data?.timestamp > k.son + 60000 && !(await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash })).id) return { durum: 'olmadi' };
        if (n % 5 === 4 && k.imzali) istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => {});
      } else {
        const r = await rpc(A, 'eth_getTransactionReceipt', k.hash);
        if (r) return BigInt(r.status) === 1n ? { durum: 'tamam', loglar: r.logs, adr: r.contractAddress?.toLowerCase() } : { durum: 'olmadi' };
        if (bak && n > 3 && n % 4 === 0) { const l = await bak().catch(e => { if (!e.ag && !e.rpc) throw e; }); if (l) return l; }     // cüzdanda hızlandırılan işlemin numarası değişir
        if (n % 4 === 3) { const s = await degisti(A, k, n, bak, kur); if (s) return s; }
      }
    } catch (e) { if (!e.ag && !e.rpc && !e.bos) throw e; }
    await bek(3000);
  }
  return { durum: 'belirsiz' };
}
const kayitsiz = () => hata('Sonuç henüz belli değil. Cüzdanındaki son işlemlere bak, işlem bittiyse yeniden dene.');   // kaydı tutulmayan adımlar
const belirsiz = () => hata('Sonuç henüz belli değil. Yeniden başlatmadan önce sayfayı biraz sonra yenile, kaldığı yerden bakar.');

/* ---------- kayıt ---------- */
const YERI = 'tek-kisilik', FAB = 'tek-kisilik-fab';
const json = (k, b) => { try { return JSON.parse(localStorage.getItem(k)) ?? b; } catch { return b; } };
const liste = () => { const l = json(YERI, []); return Array.isArray(l) ? l : []; };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0 && kaldirildi(k.ag, k.adr)) return true; if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YERI, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } };
const fabYaz = (ag, adr, v) => { try { const f = json(FAB, {}); if (v) f[ag + adr] = v; else delete f[ag + adr]; localStorage.setItem(FAB, JSON.stringify(f)); return true; } catch { return false; } };
// Cüzdan açılmadan önce bakılır: depo doluysa lansman kaydı tutulamaz
const DEPODOLU = 'Tarayıcının kayıt alanı dolu ya da kapalı, lansman kaydı tutulamıyor. Kayıtlı logoyu kaldırıp yeniden dene. Bu adım yapılmadı.';
const depoBak = () => { let v = true; try { localStorage.setItem('tp-depo', 'x'.repeat(60000)); } catch { v = false; } try { localStorage.removeItem('tp-depo'); } catch { } if (!v) throw hata(DEPODOLU); };

/* ---------- lansman adımları ---------- */
// Tek boş yanıtla kontrat yok sayılmaz, yoksa boşuna yeniden kurulur: bütün sunucular yok demedikçe hata verir
const fabUygun = async (A, adr, sahip) => {
  for (let m = 0; ; m++) {
    try { return (await oku(A, adr, 'sahip')).toLowerCase() === sahip && (await oku(A, adr, 'npm')).toLowerCase() === adresCoz(A, A.npm, 'Havuz kontratı'); } catch (e) { if (!e.bos) throw e; }
    if (m === 2) { if (await kodVar(A, adr) === false) return false; throw hata('Lansman kontratı şu an okunamadı. Biraz sonra yeniden dene.', { ag: true }); }
    await bek(1500);
  }
};
// Tokenı her ağda cüzdan kurar (gezgin sitelerinde çıkaran cüzdan görünsün); kontrat hazır tokenla çalışır
async function fabrika(A0, c, ek, yaz) {
  const A = { ...A0, anahtar: A0.anahtar + '#2' };
  let f = json(FAB, {})[A.anahtar + c.adr];
  if (f && !f.tamam) {
    yaz('Önceki kurulum adımının sonucu bekleniyor...'); const r = await bekle(A, { ...f, sahip: c.adr }, null, a => fabUygun(A, a, c.adr));
    if (r.durum === 'belirsiz') throw belirsiz();
    if (r.durum === 'tamam') { f = { adr: r.adr, tamam: 1 }; fabYaz(A.anahtar, c.adr, f); } else { f = null; fabYaz(A.anahtar, c.adr); }
  }
  if (f) { if (await fabUygun(A, f.adr, c.adr)) return f.adr; fabYaz(A.anahtar, c.adr); }
  const tx = { data: '0x' + K.hazirKod + E.AbiCoder.defaultAbiCoder().encode(['address'], [adresCoz(A, A.npm, 'Havuz kontratı')]).slice(2), value: 0n };
  yaz('Lansman kontratı ağda deneniyor...'); const u = await dene(A, c.adr, tx, ek);
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: lansman kontratının kurulumu. Bu ağda yalnızca bir kez gerekir. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
  const k = await gonder(A, c, tx, u, v => fabYaz(A.anahtar, c.adr, v));
  yaz('Lansman kontratı kuruluyor, bekleniyor...'); const r = await bekle(A, k, null, a => fabUygun(A, a, c.adr));
  if (r.durum === 'belirsiz') throw belirsiz();
  if (r.durum === 'olmadi') { fabYaz(A.anahtar, c.adr); throw hata('Lansman kontratı kurulamadı. Token oluşmadı, yeniden deneyebilirsin.'); }
  for (let n = 0; n < 10; n++) { if (await fabUygun(A, r.adr, c.adr)) { fabYaz(A.anahtar, c.adr, { adr: r.adr, tamam: 1 }); return r.adr; } await bek(2000); }
  throw hata('Lansman kontratı kuruldu ama doğrulanamadı. Biraz sonra yeniden dene.');
}
async function izinVer(A, c, para, fab, tutar, ad, yaz, olmadi, esnek) {
  const i = arayuz(), var_ = await oku(A, para, 'allowance', c.adr, fab);
  if (var_ >= tutar) return;
  for (const t of var_ > 0n ? [0n, tutar] : [tutar]) {        // USDT, sıfırlanmadan yeni izin kabul etmez
    const tx = { to: para, data: i.encodeFunctionData('approve', [fab, t]), value: 0n, ...(esnek && A.tron && t ? { esnek: t } : {}) }, u = await dene(A, c.adr, tx);
    yaz(`Cüzdanında onayla: ${t ? ad + ' kullanma izni' : 'eski iznin sıfırlanması'}.` + (esnek && t ? ` ${esnek}` : ''));
    const r = await bekle(A, await gonder(A, c, tx, u, () => {}));
    if (r.durum !== 'tamam') throw r.durum === 'belirsiz' ? kayitsiz() : hata(olmadi || 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Token cüzdanında duruyor, listeden "Lansmana devam et" ile sürdür.');
  }
  for (let n = 0; n < 10 && await oku(A, para, 'allowance', c.adr, fab) < tutar; n++) await bek(2000);
}
const lansmanLogu = (r, fab) => { const i = arayuz(); for (const l of r.loglar || []) if (l.address.toLowerCase() === fab) { const p = i.parseLog(l); if (p?.name === 'Lansman') return p.args; } };
async function bitir(k, yeni, p) {
  const A = agBilgi(k.ag), i = arayuz();
  const soyle = m => { if (yeni || !mesgul) yaz(m); };   // yarım kalan lansman, süren işlemin mesajını ezmez
  const bak = async () => {
    const ara = async son => { const l = await rpc(A, 'eth_getLogs', { address: k.fab, fromBlock: '0x' + k.blok.toString(16), toBlock: son, topics: [i.getEvent('Lansman').topicHash, ...(k.adr ? [E.zeroPadValue(k.adr, 32)] : [])] }); return l.length ? { durum: 'tamam', loglar: [l[l.length - 1]] } : null; };
    try { return await ara('latest'); } catch (e) {      // aralık sunucuya uzun geldiyse yalnızca işlemin yakınına bakılır; orada yoksa "yok" sayılmaz
      if (!e.rpc) throw e; const l = await ara('0x' + Math.min(k.blok + 9000, Number(await rpc(A, 'eth_blockNumber'))).toString(16)); if (l) return l; throw e;
    }
  };
  let r = k.toplu ? await topluBekle(A, k, p, bak) : await bekle(A, k, bak); if (k.toplu && r.durum === 'tamam' && !lansmanLogu(r, k.fab)) try { r = await bak() || r; } catch { throw belirsiz(); }
  if (r.durum === 'belirsiz') throw belirsiz();
  const g = r.durum === 'tamam' && lansmanLogu(r, k.fab);
  if (!g && liste().some(x => x.no === k.no && x.durum === 'tamam')) { listeCiz(); return; }   // bu sırada zincirden bulunmuş
  delete k.imzali; delete k.toplu; k.durum = g ? 'tamam' : k.tokenHazir ? 'token' : 'olmadi';
  if (g) Object.assign(k, { adr: g.token.toLowerCase(), havuz: g.havuz.toLowerCase(), poz: String(g.pozisyon), odenen: String(g.odenen), alinan: String(g.alinan), alindi: g.odenen > 0n });
  kaydet(k); listeCiz();
  if (!g && k.tokenHazir) throw hata('Havuz kurulamadı, yalnızca ağ ücreti gitti. Token cüzdanında duruyor. Listeden "Lansmana devam et" ile yeniden deneyebilirsin.');
  if (!g) throw hata('İşlem ağda gerçekleşmedi, token oluşmadı. Yalnızca ağ ücreti gitti. Yeniden deneyebilirsin.');
  soyle([el('b', { textContent: `${k.f.ad} hazır.` }), el('div', { className: 'm', textContent: goster(A, k.adr) }), k.alindi ? `Ödediğin: ${miktar(k.odenen, k.f.dk)} ${k.f.para}. Cüzdanına gelen: ${miktar(k.alinan, k.f.dt)} ${k.f.sembol}.` : 'Eğri kuruldu ve herkese açık. Aşağıdan "Eğrinin tamamını al" ile al.', el('div', { className: 'r' }, disBag('Token sayfasını aç', tokenSayfasi(k.ag, goster(A, k.adr), goster(A, k.havuz))))]);
  if (yeni || !mesgul) { const p = el('p'); $('d').append(p); kontrol(k).then(m => { p.textContent = m; }); }
  if (A.tron) { if (yeni || !mesgul) $('d').append(el('p', { textContent: TRONNOT })); if (yeni) tronscanIzle(k.ag, goster(A, k.adr), { ad: k.f.ad, sembol: k.f.sembol, ondalik: k.f.dt, logo: k.f.logo }, m => yaz(m), () => !mesgul); }
  else if (yeni) await cuzdanaEkle(agBilgiEk(k.ag), goster(A, k.adr), k.f.sembol, k.f.dt, k.f.logo).catch(() => {});
}

// 1) tokenı cüzdan kurar  2) arz için izin  3) havuz ve alım tek işlemde. Yarıda kalırsa listeden sürdürülür.
async function tokenKur(A, c, k, ek, fab, ist) {
  const f = { ad: k.f.ad, sembol: k.f.sembol, ondalik: k.f.dt, birim: String(BigInt(k.f.arz) * 10n ** BigInt(k.f.dt)), sahip: c.adr, bilgi: k.f.bilgi, ...(k.f.deg ? { deg: 1 } : {}), ...(k.f.mint ? { mint: 1 } : {}), ...(k.f.sureli ? { sureli: k.f.sureli } : {}), ...(A.tron ? { tron: 1, izinli: fab } : {}) }; if (A.tron) k.f.tron = 1;   // Tron'da havuz izni token kurulurken verilir, ayrı onay gerekmez. Adı değişebilen (deg), basılabilen (mint) ya da süreli isimli (sureli) tokenda bu yoktur, izinVer ayrıca ister
  if (f.deg || f.mint || f.sureli) await isimYukle();
  const tx = { data: '0x' + kurulum(f), value: 0n, ekBayt: 1600, ...(A.tron ? { kur: async (blok, limit, an) => { const t = await adresAra(f, blok, limit, an, ist, yaz); if (ist) onayYaz(); return { son: t.son, adres: t.adres, tx: t.tx }; } } : {}) };
  yaz('Token ağda deneniyor...'); const u = await dene(A, c.adr, tx, ek);
  const onayYaz = () => yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}) tokenının kurulumu. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`); if (!ist) onayYaz();
  await gonder(A, c, tx, u, x => { if (x) Object.assign(k, x, { durum: 'tokenbekliyor' }); else k.durum = 'olmadi'; const v = kaydet(k); listeCiz(); return v; });
  yaz('Token kuruluyor, bekleniyor...'); await tokenBekle(k);
}
async function tokenBekle(k) {
  const A = agBilgi(k.ag), r = await bekle(A, k, null, async a => !liste().some(x => x.no !== k.no && x.ag === k.ag && x.adr === a) && [k.f.sembol, k.f.sureli?.ilkSembol, k.f.sureli?.sembol].includes(await oku(A, a, 'symbol')) && await havuzYok(A, { ...k, adr: a })); if (r.durum === 'belirsiz') throw belirsiz();
  delete k.imzali; k.durum = r.durum === 'tamam' ? 'token' : 'olmadi'; k.tokenHazir = r.durum === 'tamam'; if (r.adr) k.adr = r.adr; k.tokenHash = k.hash; kaydet(k); listeCiz();
  if (!k.tokenHazir) throw hata('Token ağda oluşmadı. Yalnızca ağ ücreti gitti. Yeniden deneyebilirsin.');
  dogrula();
}
async function havuzKur(A, c, k, fab) {
  const f = k.f, arz = BigInt(f.arz) * 10n ** BigInt(f.dt), butce = BigInt(f.butce), yerel = f.karsi === SIFIR, npm = adresCoz(A, A.npm, 'Havuz kontratı');
  const hf = (await oku(A, npm, 'factory')).toLowerCase(), karsiA = yerel ? await oku(A, npm, 'WETH9') : f.karsi, hepsi = UCRET[A.dex] || UCRET._;
  // Başkası bu token için aynı ücretli havuzu önceden açtıysa sıradaki ücret seçilir
  let sec; for (const x of [hepsi.find(y => y[0] === f.ucret), ...hepsi.filter(y => y[0] !== f.ucret)]) if (await oku(A, hf, 'getPool', k.adr, karsiA, x[0]) === SIFIR) { sec = x; break; }
  if (!sec) throw hata('Bu token için bütün havuzlar başkası tarafından açılmış. Yeni bir tokenla dene.');
  const e = egri({ arz, butce, hedef: BigInt(f.hedef), dt: f.dt, dk: f.dk, ucret: sec[0], aralik: sec[1] });
  f.ucret = sec[0]; f.kok = String(e.kok); k.fab = fab; kaydet(k);
  if (!A.tron && (yerel || !f.al) && await topluKur(A, c, k, fab, arz, f.al ? butce : 0n, arayuz().encodeFunctionData('baslatHazir', [k.adr, [f.karsi, f.ucret, e.alt, e.ust, e.kok, butce, f.al, arz]]))) return;
  await izinVer(A, c, k.adr, fab, arz, f.sembol, yaz1);
  if (f.al && !yerel) await izinVer(A, c, f.karsi, fab, butce, f.para, yaz1);
  const tx = { to: fab, value: f.al && yerel ? butce : 0n, data: arayuz().encodeFunctionData('baslatHazir', [k.adr, [f.karsi, f.ucret, e.alt, e.ust, e.kok, butce, f.al, arz]]) };
  yaz('Lansman ağda deneniyor...'); const u = await dene(A, c.adr, tx);
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}) havuzu${f.al ? ` ve alımı, ödenecek en fazla ${miktar(butce, f.dk)} ${f.para}` : ''}, ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
  await gonder(A, c, tx, u, x => { if (x) Object.assign(k, x, { durum: 'bekliyor' }); else k.durum = 'token'; const v = kaydet(k); listeCiz(); return v; });
  yaz('Onaylandı, havuz kuruluyor. Genelde bir dakikadan kısa sürer...'); await bitir(k, true);
}
// Cüzdan toplu onayı (EIP-5792) bu ağda destekliyorsa izin ve havuz tek onayda gider. Desteklemiyorsa false döner, adımlar ayrı ayrı sürer
async function topluKur(A, c, k, fab, arz, deger, veri) {
  const cid = '0x' + A.id.toString(16), izin = arayuz().encodeFunctionData('approve', [fab, arz]);
  try {
    const y = await Promise.race([c.p.request({ method: 'wallet_getCapabilities', params: [c.adr, [cid]] }), bek(3000)]), s = y?.[cid] || y?.[String(A.id)];
    if (s?.atomic?.status !== 'supported') return false;
    // Göndermeden dener: izin verilmiş gibi sayılır (token kendi kontratımız, izin tablosu 1. sırada)
    const kod = E.AbiCoder.defaultAbiCoder(), yer = E.keccak256(kod.encode(['address', 'bytes32'], [fab, E.keccak256(kod.encode(['address', 'uint256'], [c.adr, 1]))]));
    await rpc(A, 'eth_call', { from: c.adr, to: fab, data: veri, value: '0x' + deger.toString(16) }, 'latest', { [k.adr]: { stateDiff: { [yer]: E.toBeHex(arz, 32) } } });
  } catch { return false; }
  const blok = Number(await rpc(A, 'eth_blockNumber'));
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${k.f.ad} (${k.f.sembol}) izni ve havuzu tek onayda${deger ? `, ödenecek en fazla ${miktar(deger, k.f.dk)} ${k.f.para}` : ''}.`);
  let id;
  try { const y = await c.p.request({ method: 'wallet_sendCalls', params: [{ version: '2.0.0', chainId: cid, from: c.adr, atomicRequired: true, calls: [{ to: k.adr, data: izin, value: '0x0' }, { to: fab, data: veri, value: '0x' + deger.toString(16) }] }] }); id = y?.id || y; }
  catch (e) { if (e?.code === 4001 || /reject|denied|cancel/i.test(e?.message || '')) throw e; return false; }
  if (typeof id !== 'string') throw hata('Cüzdan işlem numarası vermedi. Yeniden denemeden önce cüzdanındaki son işlemlere bak.');
  Object.assign(k, { toplu: id, blok, durum: 'bekliyor' }); kaydet(k); listeCiz();
  yaz('Onaylandı, havuz kuruluyor. Genelde bir dakikadan kısa sürer...'); await bitir(k, true, c.p); return true;
}
async function topluBekle(A, k, p, bak) {
  for (let n = 0; n < 200; n++) {
    if (p) { const s = await p.request({ method: 'wallet_getCallsStatus', params: [k.toplu] }).catch(() => null), d = Number(s?.status); if (d >= 200 && d < 300) return { durum: 'tamam', loglar: (s.receipts || []).flatMap(r => r.logs || []) }; if (d >= 400) return { durum: 'olmadi' }; }
    if (n % 3 === 2) { let okundu = true; const l = await bak().catch(() => { okundu = false; return null; }); if (l) return l; if (!p && n > 15 && Date.now() - parseInt(k.no) > 900000 && (okundu || await havuzYok(A, k).catch(() => false))) return { durum: 'olmadi' }; }
    await bek(3000);
  }
  return { durum: 'belirsiz' };
}
async function devamEt(k) {
  if (mesgul) return; if (agAnahtar() !== k.ag) { yaz('Önce yukarıdan bu tokenın ağını seç.', 1); return; } kilitle(true);
  try {
    await hazirla(); depoBak(); const A = agBilgiEk(k.ag); yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A);
    if (c.adr !== k.f.sahip) throw hata('Lansmanı yalnızca tokenı kuran cüzdan sürdürebilir. Cüzdanda o hesabı seç.');
    await havuzKur(A, c, k, await fabrika(A, c, undefined, yaz1));
  } catch (e) { hataYaz(e); }
  kilitle(false);
}

/* ---------- ekran ---------- */
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'tekKisilik', hidden: true }); kutu.setAttribute('aria-label', 'Tek Kişilik Lansman');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}#bas{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}
select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}.onay{display:flex;gap:10px;align-items:center;margin-top:16px}.onay input{width:20px;height:20px;flex:none;min-height:0;margin:0}.onay label{margin:0}
#ozet{margin-top:14px;padding:12px 14px;border-radius:10px;border:1px solid light-dark(#d8deeb,#22305a)}#ozet p{margin:4px 0}.esit{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:520px){.esit{grid-template-columns:1fr}}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2>
<p class="s" id="ne"></p><div class="r" id="cu" hidden><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div>
<form id="f" novalidate><div class="iki"><div><label for="ad">Token adı</label><input id="ad" maxlength="50" autocomplete="off"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters"></div></div><p class="s" id="im" hidden></p>
<div class="esit"><div><label for="ka">Karşı varlık</label><select id="ka"></select></div><div><label for="ar">Toplam arz</label><input id="ar" inputmode="numeric" autocomplete="off" value="1.000.000"></div></div>
<div id="kaE" hidden><label for="kaA">Karşı varlığın token adresi</label><input id="kaA" autocomplete="off" spellcheck="false"></div>
<div class="esit"><div><label for="bu" id="buE"></label><input id="bu" inputmode="decimal" autocomplete="off" value="10"></div><div><label for="he" id="heE"></label><input id="he" inputmode="decimal" autocomplete="off" value="1"></div></div>
<label for="lo">Logo</label><input id="lo" type="file" accept="image/*"><div class="r" style="align-items:center"><span id="pd"></span><button type="button" id="pb"></button></div>
<div id="pk" hidden><label for="pi">Pinata anahtarı (JWT)</label><input id="pi" type="text" name="pinata-jwt" autocomplete="off" spellcheck="false" data-1p-ignore data-lpignore="true" style="-webkit-text-security:disc"><div class="r"><button type="button" id="ps">Anahtarı kaydet</button></div><p class="s">Logo ve açıklama için gerekir. Bu tarayıcıda şifreli saklanır, <a href="https://app.pinata.cloud/developers/api-keys" target="_blank" rel="noopener">Pinata'dan ücretsiz al</a>.</p></div>
<details id="dh"><summary>Daha fazla (isteğe bağlı)</summary>
<label for="ac">Kısa açıklama</label><input id="ac" maxlength="500" autocomplete="off">
<label for="si">Web sitesi</label><input id="si" inputmode="url" autocomplete="off" placeholder="https://">
<div class="esit"><div><label for="xx">X (Twitter)</label><input id="xx" autocomplete="off" placeholder="@hesap"></div><div><label for="tg">Telegram</label><input id="tg" autocomplete="off" placeholder="@grup"></div></div>
<div class="esit"><div><label for="uc">Alım-satım ücreti</label><select id="uc"></select></div><div><label for="on">Ondalık</label><select id="on"><option>6</option><option>9</option><option>18</option></select></div></div>
<div class="onay"><input type="checkbox" id="al" checked><label for="al">Kurarken tamamını da al (araya bot giremez)</label></div></details>
<div class="onay" style="align-items:flex-start"><input type="checkbox" id="dg"><label for="dg">İsim sonradan değiştirilebilsin</label></div><p class="s" id="dgn" hidden>Adı ve sembolü yalnızca bu tokenı kuran cüzdan değiştirebilir, her değişiklik ağ ücreti ister ve zincirde görünür. İstediğin an kalıcı olarak kilitleyebilirsin. Token sayfasında alıcılara adın değişebildiği yazılır. TronScan, borsa siteleri ve cüzdanlar eski adı göstermeye devam edebilir.</p>
<div class="onay" style="align-items:flex-start"><input type="checkbox" id="mn"><label for="mn">Sonradan basılabilsin (mint açık)</label></div><p class="s" id="mnn" hidden>${MINTNOT} Havuz açıkken bastığın tokenı satarsan fiyat düşer.</p>
<div class="onay" style="align-items:flex-start"><input type="checkbox" id="sr"><label for="sr">Süreli isim (ad ve sembol sonra kendiliğinden değişsin)</label></div><div id="srn" hidden><label for="srs">Kaç saniye sonra değişsin?</label><input id="srs" inputmode="numeric" autocomplete="off" value="86400" maxlength="10"><p class="s" id="srt" role="status"></p><div class="esit"><div><label for="sra">Sonraki ad</label><input id="sra" maxlength="50" autocomplete="off" placeholder="örnek: Kırmızı Token"></div><div><label for="srb">Sonraki sembol</label><input id="srb" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="KIRMIZI"></div></div><p class="s">Süre havuzla değil, token ağda kurulunca başlar. Dolunca ad ve sembol birlikte değişir; onay ve ücret istemez. Yeni ad ve süre kurulduktan sonra değiştirilemez, bir kez olur. Havuzdan alanlar başka bir adla karşılaşacağı için değişimi önceden duyur: token sayfasında yazar, borsa siteleri ve cüzdanlar yazmaz ve eski adı göstermeye devam edebilir. Diğer iki seçenekle birlikte seçilemez.</p></div>
<div id="ozet" hidden></div>
<button id="bas"></button></form><div id="d" role="status" hidden></div>
<p class="s" id="not"></p><div id="sp" hidden><div class="r"><button type="button" id="spB">SunPump'ta çıkar</button></div><p class="s">Logon TronScan ve TronLink'te kendiliğinden görünür. Açılışı yaklaşık 20 TRX, havuzu SunPump yönetir. Arz ve fiyat ayarları orada geçmez.</p><div id="spK"></div></div></div>
<div class="k" id="lk"><h3>Tek kişilik lansmanlarım</h3><label for="za">Cüzdan adresi (cüzdan bağlı olmasa da liste gelir)</label><div class="r"><input id="za" autocomplete="off" spellcheck="false" placeholder="T... ya da 0x..." style="flex:1 1 220px"><button type="button" id="zb">Zincirden getir</button><button type="button" id="yen">Fiyatları yenile</button></div><p class="s" id="zd"></p><div id="l"></div></div>`;
const $ = i => kok.getElementById(i);
ana.after(kutu);
const adk = adresKutu($('im'));
let acikAg = '', mesgul = false, onayli = '', cizNo = 0;
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const yaz1 = m => yaz(m);
const bicim = (n, h = 6) => n.toLocaleString('tr-TR', n && Math.abs(n) < 0.001 ? { maximumSignificantDigits: 3, maximumFractionDigits: 20 } : { maximumFractionDigits: h });
const miktar = (v, h) => bicim(Number(v) / 10 ** h, 4);
function sayi(i, ne, hane) {                  // "1.000.000", "1,5", "0.001" → sabit ondalıklı tam sayı
  let s = $(i).value.trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s) || (i === 'ar' && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, '');
  else if (/^[1-9]\d{0,2}\.\d{3}$/.test(s)) throw hata(`${ne}: "${s}" iki türlü okunabilir. ${s.replace('.', '')} ya da ${s.replace('.', ',').replace(/,?0+$/, '')} yaz.`, { alan: i });
  if (!/^\d{1,18}(\.\d+)?$/.test(s)) { throw hata(`${ne} alanına sayı yaz.`, { alan: i }); }
  const [t, k = ''] = s.split('.'), v = BigInt(t + k.slice(0, hane).padEnd(hane, '0'));
  if (v <= 0n) throw hata(`${ne} sıfırdan büyük olmalı.`, { alan: i }); return v;
}
const paraAdi = () => $('ka').value === 'yerel' ? AG[acikAg].para : $('ka').value === 'elle' ? 'karşı varlık' : $('ka').value;
const karsiBilgi = {};
async function karsi(A) {
  const v = $('ka').value; if (v === 'yerel') return { adr: SIFIR, dk: HANE(A), para: A.para };
  const adr = adresCoz(A, v === 'elle' ? $('kaA').value : A.para_[v], 'Karşı varlık adresi'), n = A.anahtar + adr;
  if (!karsiBilgi[n]) { try { karsiBilgi[n] = { adr, dk: Number(await oku(A, adr, 'decimals')), para: v === 'elle' ? String(await oku(A, adr, 'symbol').catch(() => 'token')).slice(0, 12) : v }; } catch (e) { if (e.ag) throw e; throw hata('Karşı varlık adresinde bu ağda bir token bulunamadı.', { alan: 'kaA' }); } }
  if (karsiBilgi[n].dk > 18) throw hata('Bu karşı varlık desteklenmiyor (ondalığı 18\'den büyük).');
  return karsiBilgi[n];
}
const agBilgiEk = k => ({ ...agBilgi(k), para: AG[k].para, para_: YER[k].para });
async function degerler() {
  const A = agBilgiEk(acikAg), dt = Number($('on').value), arzTam = sayi('ar', 'Toplam arz', 0), k = await karsi(A), [ucret, aralik] = $('uc').value.split(',').map(Number);
  const arz = arzTam * 10n ** BigInt(dt), butce = sayi('bu', 'Bütçe', k.dk), hedef = sayi('he', 'Hedef fiyat', 18);
  if (arz >= 1n << 127n) throw hata('Toplam arz çok büyük.', { alan: 'ar' });
  return { A, dt, arzTam, arz, butce, hedef, k, ucret, aralik, e: egri({ arz, butce, hedef, dt, dk: k.dk, ucret, aralik }) };
}
// Tron'da hangi cüzdanın bulunduğu yazılır; eklenti siteye görünmüyorsa neden bağlanmadığı belli olsun
let bagliAdr = '', sahipAdr = ''; const cuDyazi = $('cuD').textContent;
const bagliYaz = (A, c) => { sahipAdr = c.adr; bagliAdr = goster(A, c.adr); cuzdanYaz(); ozetle(); };
// Telefondaki cüzdanla süren bağlantıda adres bellidir: sayfa yenilense de bağlı sayılır, kısa adresi görünür ve listesi gelir
let uzakIs = '';
function uzakEsitle(A) {
  if (!E || mesgul) return; const h = window.tpCuzdan.adres(A.tron ? 'tron' : 'evm', A); if (!h || h.toLowerCase() === bagliAdr.toLowerCase()) return;
  try { sahipAdr = A.tron ? adresCoz(agBilgi(acikAg), h, '') : h.toLowerCase(); bagliAdr = goster(A, sahipAdr); } catch { return; }
  ozetle(); if (uzakIs !== bagliAdr) { uzakIs = bagliAdr; $('za').value = bagliAdr; zincirdenGetir(bagliAdr); }
}
function cuzdanYaz() {
  const A = AG[acikAg]; $('cu').hidden = !A; if (!A) return; if (uzakCuzdan(A.tron)) uzakEsitle(A);
  const ad = A.tron ? tronAdi() : evmAdi(); const uzak = uzakCuzdan(A.tron), yolVar = !ad && !evmSayi() && !!window.tpCuzdan?.yol() && !(A.tron && window.trustwallet); $('cuD').hidden = !uzak && ((A.tron ? tronSay() : evmSayi()) < 2 || !ad); $('cuD').textContent = uzak ? 'Bağlantıyı kes' : cuDyazi;
  const y = yolVar ? 'Cüzdan bağlı değil.' : !A.tron && !ad ? (evmSayi() > 1 ? `${evmSayi()} cüzdan bulundu.` : 'Cüzdan bu tarayıcıda görünmüyor. MetaMask ya da Trust Wallet eklentisini kur, sonra sayfayı yenile.') : bagliAdr ? `${ad} bağlı: ${bagliAdr.slice(0, 6)}…${bagliAdr.slice(-4)}` : ad ? `${ad} bulundu.` : window.trustwallet ? 'Trust Wallet bulundu ama bu eklenti sitelere Tron bağlantısı açmıyor. Bilgisayarda TronLink kullan ya da bu sayfayı telefonda Trust Wallet uygulamasının içindeki tarayıcıdan aç.' : 'Tron cüzdanı bu tarayıcıda görünmüyor. TronLink, MetaMask ya da Trust Wallet eklentisini kur, açık olduğunu kontrol et, sonra sayfayı yenile.';
  if ($('cuY').textContent !== y) $('cuY').textContent = y;
  $('cuB').hidden = !!bagliAdr || !(yolVar || ad || (!A.tron && evmSayi()));
}
let ozNo = 0, ozZ;
function ozetle() { clearTimeout(ozZ); ozZ = setTimeout(ozetYaz, 250); }
async function ozetYaz() {
  const no = ++ozNo;
  try {
    await hazirla(); const v = await degerler(); if (no !== ozNo) return;
    const s = $('se').value.trim() || 'token', p = m => el('p', { textContent: m });
    $('ozet').replaceChildren(p(`Fiyat: ${bicim(v.e.bas)} → ${bicim(Number(v.hedef) / 1e18)} ${v.k.para}`), p(`Eğriyi bitirmek için: yaklaşık ${bicim(v.e.odenecek / 10 ** v.k.dk)} ${v.k.para}`), p(`Cüzdanına gelecek: yaklaşık ${bicim(v.e.alinacak / 10 ** v.dt, 0)} ${s}`),
      el('p', { className: 's', textContent: `Bu fiyatı senin alımın oluşturur. Havuzda yalnızca yaklaşık ${bicim(v.e.odenecek / 10 ** v.k.dk)} ${v.k.para} olur; bütün satışlardan en fazla bu kadar para çıkar.` }));
  } catch (e) { if (no !== ozNo) return; $('ozet').replaceChildren(el('p', { textContent: e.bizim ? e.message : 'Hesap yapılamadı.' })); }
  $('ozet').hidden = false; maliyetYaz(no);
}
// Cüzdanda toplam ne kadar olmalı; cüzdan bağlıysa eksik varsa ne kadar eksik
const birimler = {};
async function maliyetYaz(no) {
  try {
    const v = await degerler(), { A, k } = v, yerel = k.adr === SIFIR, b = birimler[A.anahtar], al = $('al').checked;
    const birim = b && Date.now() - b.t < 60000 ? b.b : await birimOku(A); birimler[A.anahtar] = { b: birim, t: b?.b === birim ? b.t : Date.now() };
    const kurulu = !!json(FAB, {})[A.anahtar + '#2' + sahipAdr]?.tamam, cok = !A.tron && await pahali(A), is_ = BigInt(A.tron ? (kurulu ? 8800000 : 10300000) : cok ? (kurulu ? 42000000 : 53000000) : kurulu ? 6000000 : 7600000) + BigInt($('dg').checked || $('mn').checked || $('sr').checked ? DEGGAZ : 0), var_ = A.tron && sahipAdr ? await enerji(A, sahipAdr) : 0n, ucret = birim * (is_ > var_ ? is_ - var_ : 0n), gerek = ucret + (al && yerel ? v.butce : 0n), h = HANE(A);
    let m = `Cüzdanında gereken: yaklaşık ${sayiYaz(gerek, h)} ${A.para}${al && !yerel ? ` ve ${miktar(v.butce, k.dk)} ${k.para}` : ''} (${al ? 'bütçe ve ' : ''}ağ ücreti dahil).${var_ ? ` Cüzdanındaki ${Number(var_).toLocaleString('tr-TR')} enerji hesaba katıldı.` : ''}`, eksik = [];
    if (sahipAdr) {
      const [p, t] = await Promise.all([paraBakiye(A, sahipAdr), al && !yerel ? oku(A, k.adr, 'balanceOf', sahipAdr) : null]);
      if (p < gerek) eksik.push(`${sayiYaz(gerek - p, h)} ${A.para}`); if (t !== null && t < v.butce) eksik.push(`${miktar(v.butce - t, k.dk)} ${k.para}`);
      m += eksik.length ? ` ${eksik.join(' ve ')} eksik.` : ' Bakiyen yetiyor.';
    }
    if (no === ozNo) $('ozet').append(el('p', {}, el('b', { textContent: m })));
  } catch { }
}
const birimOku = async A => A.tron ? BigInt((await istek(A, '/wallet/getchainparameters', {})).chainParameter.find(x => x.key === 'getEnergyFee')?.value || 100) : (await evmUcret(A)).tavan;
function notYaz() {
  const Y = YER[acikAg], deg = $('dg').checked, mint = $('mn').checked, sur = $('sr').checked, tron = AG[acikAg].tron; $('dgn').hidden = !deg; $('mnn').hidden = !mint; $('srn').hidden = !sur;
  $('not').textContent = `Cüzdan bu ağda ilk sefer ${tron && !deg && !mint && !sur ? '3, sonra 2 onay ister: token, havuz' : '4, sonra 3 onay ister: token, izin, havuz'} ve alım (${Object.keys(Y.para).join(' ya da ') || 'başka token'} seçersen 1 ya da 2 onay daha). Havuzdaki para kilitli değildir: likidite NFT'si cüzdanına gelir, istediğinde aşağıdaki listeden "Likiditeyi çek" ile geri alırsın. ${mint ? 'Token\'da dondurma ve vergi yoktur. Sen kapatana kadar yeni token basabilirsin.' : 'Token\'da sonradan basma, dondurma ve vergi yoktur.'} ${deg ? 'Sen kilitleyene kadar adı ve sembolü değiştirebilirsin, diğer ayarlar sonradan değiştirilemez.' : sur ? 'Ad ve sembol yalnızca süre dolunca bir kez değişir, diğer ayarlar sonradan değiştirilemez.' : 'Ad, sembol ve ayarlar sonradan değiştirilemez.'}`;
}
function agYaz() {
  const A = AG[acikAg], Y = YER[acikAg], esk = $('ka').value;
  adk.goster(!!A.tron); $('sp').hidden = acikAg !== 'tron-main'; $('spK').replaceChildren(); $('b').textContent = `Tek Kişilik Lansman · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : '';
  $('ne').textContent = `Token ve eğri ${Y.dex} üzerinde kurulur. Başlangıç fiyatı sıfıra çok yakındır. Eğrinin tamamını bütçen kadar ödeyerek alırsın, arzın neredeyse tamamı cüzdanına gelir, fiyat hedef fiyata çıkar. Fiyatın arkasında sadece senin koyduğun para durur, birkaç token satılırsa fiyat düşer.`;
  notYaz(); bagliAdr = sahipAdr = ''; cuzdanYaz();
  $('ka').replaceChildren(...Object.keys(Y.para).map(x => new Option(x + ' (dolar)', x)), new Option(A.para, 'yerel'), new Option('Başka token (adres gir)', 'elle'));
  const f = formOku()[acikAg] || {}, secili = f.ka || esk; if ([...$('ka').options].some(o => o.value === secili)) $('ka').value = secili;
  $('uc').replaceChildren(...(UCRET[Y.dex] || UCRET._).map(([u, a]) => new Option('%' + (u / 10000).toLocaleString('tr-TR'), u + ',' + a)));
  $('on').value = A.tron ? '6' : '18'; const az = $('ka').value === 'yerel' && !A.tron ? 1 : 0;
  for (const i in HAZIR) $(i).value = HAZIR[i][az]; $('ar').value = '1.000.000';
  for (const i of FORM) if (f[i] !== undefined && i !== 'ka') { if (i === 'al') $(i).checked = f[i]; else if ($(i).tagName !== 'SELECT' || [...$(i).options].some(o => o.value === f[i])) $(i).value = f[i]; }
  etiket(); isimBak();
}
// Son kullanılan ayarlar ağ ağ, yazılmakta olan token ise ortak saklanır: yenilenince ya da ağ değişince kaybolmaz
const FYER = 'tek-form', FORM = ['ka', 'kaA', 'on', 'ar', 'bu', 'he', 'uc', 'al'], TASLAK = ['ad', 'se', 'ac', 'si', 'xx', 'tg'], formOku = () => json(FYER, {}) || {};
const formYaz = () => { if (!acikAg) return; try { const f = formOku(); f[acikAg] = Object.fromEntries(FORM.map(i => [i, i === 'al' ? $(i).checked : $(i).value])); f.taslak = Object.fromEntries(TASLAK.map(i => [i, $(i).value])); localStorage.setItem(FYER, JSON.stringify(f)); } catch { } };
const ekAc = () => { if (['ac', 'si', 'xx', 'tg'].some(i => $(i).value)) $('dh').open = true; };   // dolu alan gizli kalmasın
const taslakTemizle = () => { for (const i of TASLAK) $(i).value = ''; $('dh').open = false; $('dg').checked = $('mn').checked = $('sr').checked = false; $('sra').value = $('srb').value = ''; notYaz(); formYaz(); isimBak(); };
// Türkçe harfler kurmadan önce söylenir
const TR = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' }, sade = s => s.replace(/[çÇğĞıİöÖşŞüÜ]/g, h => TR[h]);
function isimBak() {
  const ad = $('ad').value, se = $('se').value, l = [];
  if (sade(ad + se) !== ad + se) { const d = el('button', { type: 'button', textContent: `Düzelt: ${sade(ad)} (${sade(se)})` }); d.onclick = () => { $('ad').value = sade(ad); $('se').value = sade(se); formYaz(); isimBak(); ozetle(); }; l.push(AG[acikAg]?.tron ? 'TronScan Türkçe harfli adı gizleyebiliyor. ' : 'Türkçe harfler bazı cüzdan ve sitelerde bozuk görünebilir. ', d); }
  $('im').replaceChildren(...l); $('im').hidden = !l.length;
}
const BAG = { si: ['Web sitesi', ''], xx: ['X', 'https://x.com/'], tg: ['Telegram', 'https://t.me/'] };
function baglarOku() {
  const b = {}, yeri = { si: 'site', xx: 'x', tg: 'tg' };
  for (const i in BAG) {
    let s = $(i).value.trim(); if (!s) continue; const [ad, on] = BAG[i];
    if (on && /^@?\w{3,40}$/.test(s)) s = on + s.replace('@', ''); else if (!/^[a-z]+:/i.test(s)) s = 'https://' + s;
    if (!/^https:\/\/[^\s"<>/]+\.[^\s"<>]+$/.test(s)) throw hata(`${ad} adresi anlaşılmadı. Örnek: ${on ? '@hesap ya da ' + on + 'hesap' : 'https://site.com'}`, { alan: i }); b[yeri[i]] = s;
  }
  return b;
}
// Bitmiş tokenın bilgilerini seçilen ağın formuna taşır
async function baskaAg(k, secenek) {
  if (mesgul) return; const f = formOku();
  f.taslak = { ad: k.f.sureli?.ilkAd || k.f.ad, se: k.f.sureli?.ilkSembol || k.f.sembol, ac: k.f.ac || '', si: k.f.bag?.site || '', xx: k.f.bag?.x || '', tg: k.f.bag?.tg || '' }; const hedef = agAnahtar(secenek.textContent);
  f[hedef] = { ...f[hedef], ar: BigInt(k.f.arz).toLocaleString('tr-TR') }; try { localStorage.setItem(FYER, JSON.stringify(f)); } catch { }
  for (const i of TASLAK) $(i).value = f.taslak[i]; ekAc();
  net.value = secenek.value; net.dispatchEvent(new Event('change', { bubbles: true })); agDegis(); $('b').scrollIntoView({ block: 'start' });
  if (k.f.logo) try { yaz('Logo getiriliyor...'); const y = await fetch(logoAdresi(k.f.logo), { signal: AbortSignal.timeout(20000) }); if (!y.ok) throw 0; const b = await y.blob(); await logoSakla(new File([b], k.f.sembol + (b.type === 'image/jpeg' ? '.jpg' : '.png'), { type: b.type, lastModified: Date.now() })); } catch { yaz('Bilgiler taşındı ama logo alınamadı. Logoyu yeniden seç.', 1); return; }
  yaz(`${k.f.ad} bilgileri ${AG[hedef].ad} formuna taşındı. Bütçe ve hedef fiyatı kontrol edip kur.`);
}
const HAZIR = { bu: ['10', '0,01'], he: ['1', '0,001'] };   // ETH ve BNB'de 10 çok yüksek kalır; elle yazılana dokunulmaz
function etiket() {
  const az = $('ka').value === 'yerel' && !AG[acikAg].tron ? 1 : 0; for (const i in HAZIR) if ($(i).value === HAZIR[i][1 - az]) $(i).value = HAZIR[i][az];
  const p = paraAdi(); $('buE').textContent = `Bütçe: eğriyi bitirmek için ödeyeceğin (${p})`; $('heE').textContent = `Hedef fiyat: 1 token = ? (${p})`;
  $('kaE').hidden = $('ka').value !== 'elle'; $('bas').textContent = $('al').checked ? 'Kur ve tamamını al' : 'Yalnızca kur (eğri herkese açık kalır)'; ozetle();
}
async function bilgiYukle(ad, sembol, logo, aciklama, bag) {
  if (!logo && !aciklama && !Object.keys(bag).length) return { bilgi: '', logo: '' };
  const anahtar = T_jwt($('pi')); if (!anahtar && !pinVar()) { $('pk').hidden = false; throw hata('Logo ve açıklama için Pinata anahtarını yapıştır ya da bu alanları boşalt.', { alan: 'pi' }); }
  const j = anahtar || await pinOku(), h = logo && await pinle(j, logo, 'logo.' + (logo.type === 'image/png' ? 'png' : 'jpg'));
  if (anahtar) { await pinYaz(anahtar); $('pi').value = ''; $('pk').hidden = true; pinataYaz(); }
  const bilgi = 'ipfs://' + await pinle(j, new Blob([JSON.stringify({ name: ad, symbol: sembol, ...(aciklama ? { description: aciklama } : {}), ...(h ? { image: 'ipfs://' + h } : {}), ...(bag.site ? { external_link: bag.site } : {}), ...(bag.x || bag.tg ? { links: { ...(bag.x ? { x: bag.x } : {}), ...(bag.tg ? { telegram: bag.tg } : {}) } } : {}) })], { type: 'application/json' }), sembol.replace(/[^\w-]/g, '_') + '.json');
  return { bilgi, logo: h ? GECIT + h : '' };
}
function pinataYaz() { const v = pinVar(); const y = v ? 'Pinata: anahtar kayıtlı, logo yüklenebilir.' : 'Pinata: anahtar kayıtlı değil. Logo için gerekir.'; if ($('pd').textContent !== y) { $('pd').textContent = y; $('pb').textContent = v ? 'Anahtarı değiştir' : 'Anahtar gir'; } }
const hataYaz = e => {
  const m = e?.message || String(e); if (e?.pin) $('pk').hidden = false; if (e?.alan) { if ($('dh').contains($(e.alan))) $('dh').open = true; $(e.alan).focus(); }
  yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + cevir(m.slice(0, 200)), 1);
};
const kilitle = v => { mesgul = v; $('bas').disabled = net.disabled = v; };
async function baslat() {
  if (mesgul) return; if (agAnahtar() !== acikAg) { agDegis(); return; } kilitle(true);
  try {
    const ad = $('ad').value.trim(), sembol = $('se').value.trim(), logo = $('lo').files[0] || null, al = $('al').checked, ag = acikAg, ac = $('ac').value.trim(), bag = baglarOku();
    if (!ad) throw hata('Token adını yaz.', { alan: 'ad' });
    if (!sembol || /\s/.test(sembol)) throw hata('Sembolü boşluksuz yaz, örnek MAVI.', { alan: 'se' });
    if (logo && (!/^image\/(png|jpeg)$/.test(logo.type) || logo.size > 1048576)) throw hata('Logo PNG ya da JPG ve en fazla 1 MB olmalı.', { alan: 'lo' });
    const deg = $('dg').checked ? 1 : 0, mint = $('mn').checked ? 1 : 0, sureli = $('sr').checked ? sureliOku(ad, sembol, i => $(i).value, (alan, m) => { throw hata(m, { alan }); }) : null;
    if (!logoVar(ad + '|' + sembol)) throw hata('Logo seçmedin, token logosuz kurulur ve sonradan eklenemez. ' + logoKural() + ' Logosuz kurmak istiyorsan düğmeye bir daha bas.');
    const ist = AG[ag].tron ? adk.oku() : null; yaz('Hazırlanıyor...'); await hazirla(); depoBak(); const v = await degerler(), { A, k } = v;
    const im = [ag, ad, sembol].join('|'), ayni = liste().find(x => x.durum !== 'olmadi' && [x.ag, x.f.ad, x.f.sembol].join('|') === im);
    if (ayni && onayli !== im) { onayli = im; throw hata(ayni.durum === 'token' ? 'Bu tokenın lansmanı yarım kaldı. Aşağıdaki listeden "Lansmana devam et" ile sürdür. Yine de yenisini istiyorsan düğmeye bir daha bas.' : 'Bu ad ve sembolle bu ağda zaten bir lansmanın var. İkincisini istiyorsan düğmeye bir daha bas.'); }
    onayli = '';
    yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); bagliYaz(A, c);
    const npm = adresCoz(A, A.npm, 'Havuz kontratı'), hf = await oku(A, npm, 'factory');
    if (Number(await oku(A, hf, 'feeAmountTickSpacing', v.ucret)) !== v.aralik) throw hata(`${A.dex} bu alım-satım ücretini desteklemiyor. Başka ücret seç.`, { alan: 'uc' });
    const yerel = k.adr === SIFIR;
    if (al && !yerel) { const b = await oku(A, k.adr, 'balanceOf', c.adr); if (b < v.butce) throw hata(`Cüzdanda yeterli ${k.para} yok. ${miktar(v.butce, k.dk)} ${k.para} gerekli, sende ${miktar(b, k.dk)} ${k.para} var. Token oluşturulmadı.`); }
    // Kontrat kurulduktan sonra para yetmezse ücret boşa gitmesin: lansmanın yaklaşık ücreti baştan aranır
    const birim = await birimOku(A), gz = await GAZ(A) + (deg || mint || sureli ? DEGGAZ : 0);
    const deger = al && yerel ? v.butce : 0n, fab = await fabrika(A, c, { d: deger, g: BigInt(gz), b: birim }, yaz1);
    if (logo || ac || Object.keys(bag).length) yaz('Logo ve bilgiler yükleniyor...');
    const { bilgi, logo: logoAdr } = await bilgiYukle(ad, sembol, logo, ac, bag);
    const kt = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, durum: 'tokenbekliyor', f: { ...(deg ? { deg } : {}), ...(mint ? { mint } : {}), ...(sureli ? { sureli } : {}), ad, sembol, bilgi, ac, bag, logo: logoAdr, arz: String(v.arzTam), dt: v.dt, sahip: c.adr, karsi: k.adr, dk: k.dk, para: k.para, ucret: v.ucret, kok: String(v.e.kok), butce: String(v.butce), hedef: String(v.hedef), al } };
    await tokenKur(A, c, kt, { d: deger, g: BigInt(gz - (gz > 4e7 ? 3600000 : 600000) - (deg || mint || sureli ? DEGGAZ : 0)), b: birim }, fab, ist); taslakTemizle(); adk.sil(); await havuzKur(A, c, kt, fab);
  } catch (e) { hataYaz(e); }
  kilitle(false);
}
async function sonradanAl(k) {
  if (mesgul) return; if (agAnahtar() !== k.ag) { yaz('Önce yukarıdan bu tokenın ağını seç.', 1); return; } kilitle(true);
  try {
    await hazirla(); const A = agBilgiEk(k.ag), butce = BigInt(k.f.butce), yerel = k.f.karsi === SIFIR;
    yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); if (c.adr !== k.f.sahip) throw hata('Bu eğriyi yalnızca kuran cüzdanla alabilirsin. Cüzdanda o hesabı seç.');
    if (!yerel) await izinVer(A, c, k.f.karsi, k.fab, butce, k.f.para, yaz1);
    const tx = { to: k.fab, value: yerel ? butce : 0n, data: arayuz().encodeFunctionData('al', [k.adr, k.f.karsi, k.f.ucret, BigInt(k.f.kok), butce]) };
    yaz('Alım ağda deneniyor...'); const u = await dene(A, c.adr, tx);
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: eğrinin tamamı, en fazla ${miktar(butce, k.f.dk)} ${k.f.para}, ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
    const r = await bekle(A, await gonder(A, c, tx, u, () => {})); if (r.durum === 'belirsiz') throw kayitsiz(); if (r.durum === 'olmadi') throw hata('Alım ağda gerçekleşmedi. Yalnızca ağ ücreti gitti.');
    k.alindi = true; kaydet(k); listeCiz(); yaz('Eğrinin tamamı alındı.');
  } catch (e) { hataYaz(e); }
  kilitle(false);
}

/* ---------- satış ve likiditeyi çekme ---------- */
// DEX'lerin kendi takas kontratları. Kaynak: Uniswap sdk-core, PancakeSwap ve SunSwap depoları. v2: SwapRouter02 (süre çoklu çağrıda verilir)
const TAKAS = {
  'eth-main': ['0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45', 2], 'base-main': ['0x2626664c2603336E57B271c5C0b26F421741e481', 2], 'eth-sepolia': ['0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E', 2], 'base-sepolia': ['0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4', 2],
  'bsc-main': ['0x1b81D678ffb9C0263b24A97847620C99d213eB14', 1], 'bsc-testnet': ['0x1b81D678ffb9C0263b24A97847620C99d213eB14', 1], 'tron-main': ['TQAvWQpT9H916GckwWDJNhYZvQMkuRL7PN', 1], 'tron-nile': ['TFkswj6rUfK3cQtFGzungCkNXxD2UCpEVD', 1]
};
const COK = (1n << 128n) - 1n, PAY = v => v * 97n / 100n;   // fiyat %3'ten fazla kayarsa işlem geri döner
const takasA = () => new E.Interface(['function exactInputSingle((address tokenIn,address tokenOut,uint24 fee,address recipient,uint256 deadline,uint256 amountIn,uint256 amountOutMinimum,uint160 sqrtPriceLimitX96)) payable returns (uint256)', 'function multicall(bytes[]) payable returns (bytes[])', 'function multicall(uint256,bytes[]) payable returns (bytes[])', 'function unwrapWETH9(uint256,address) payable', 'function sweepToken(address,uint256,address) payable',
  'function ownerOf(uint256) view returns (address)', 'function positions(uint256) view returns (uint96,address,address token0,address token1,uint24,int24,int24,uint128 likidite,uint256,uint256,uint128 borc0,uint128 borc1)', 'function decreaseLiquidity((uint256 tokenId,uint128 liquidity,uint256 amount0Min,uint256 amount1Min,uint256 deadline)) payable returns (uint256,uint256)', 'function collect((uint256 tokenId,address recipient,uint128 amount0Max,uint128 amount1Max)) payable returns (uint256,uint256)',
  'function slot0() view returns (uint160)', 'function liquidity() view returns (uint128)']);
const takas2 = () => new E.Interface(['function exactInputSingle((address tokenIn,address tokenOut,uint24 fee,address recipient,uint256 amountIn,uint256 amountOutMinimum,uint160 sqrtPriceLimitX96)) payable returns (uint256)']);
// İşlem göndermeden çağırır, ham sonucu verir
async function cagir(A, kim, to, data) {
  if (A.tron) {
    const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kim), contract_address: hex41(to), data: data.slice(2) }), c = r.constant_result?.[0] || '';
    if (r.transaction?.ret?.[0]?.ret === 'FAILED' || !c) throw hata('Ağ bu işlemi kabul etmedi, bir şey gönderilmedi.' + neden(c)); return '0x' + c;
  }
  try { return await rpc(A, 'eth_call', { from: kim, to, data }, 'latest'); } catch (e) { if (!e.rpc) throw e; throw hata('Ağ bu işlemi kabul etmedi, bir şey gönderilmedi. Neden: ' + cevir(e.message.slice(0, 160))); }
}
const sure = () => BigInt(Math.floor(Date.now() / 1000) + 1800);
const karsiAdr = async (A, k) => (k.f.karsi === SIFIR ? await oku(A, adresCoz(A, A.npm, ''), 'WETH9') : k.f.karsi).toLowerCase();
// Havuzdaki karşılık ve satış tahmini için gereken değerler
async function havuzOku(k, kim = k.f.sahip) {
  const A = agBilgi(k.ag), i = takasA(), karsiA = await karsiAdr(A, k), o = async ad => i.decodeFunctionResult(ad, await cagir(A, SIFIR, k.havuz, i.encodeFunctionData(ad)))[0];
  const [q, L, para, bak] = await Promise.all([o('slot0'), o('liquidity'), oku(A, karsiA, 'balanceOf', k.havuz), oku(A, k.adr, 'balanceOf', kim)]), s = Number(q) / 2 ** 96;
  return { kok: BigInt(k.adr) < BigInt(karsiA) ? s : 1 / s, L: Number(L), para, bak };
}
const satisTahmin = (k, h, miktar_) => { const net_ = Number(miktar_) * (1 - k.f.ucret / 1e6), s2 = 1 / (1 / h.kok + net_ / h.L); return h.L ? { gelir: h.L * (h.kok - s2), fiyat: s2 * s2 * 10 ** (k.f.dt - k.f.dk) } : null; };
// Havuz kontrolü: küçük bir alım ve aldığının satışı ağda yalnızca denenir; işlem gönderilmez, ücret ve onay yoktur. Kaynak: havuz-kontrol.sol
const KONTROL = '60806040526108eb803803601f19601f8201166080016080811060018060401b038211176100845760c09282916040526080391261007f5761003f6100f1565b61004960a0610107565b61005360c0610107565b61005d60e0610107565b90610100519262ffffff8416840361007f57610120519460ff86168614610204575b600080fd5b634e487b7160e01b600052604160045260246000fd5b601f909101601f19168101906001600160401b038211908210176100bd57604052565b610084565b604051906100d26101008361009a565b565b604051906100d260e08361009a565b906100d2604051928361009a565b608051906001600160a01b038216820361007f57565b51906001600160a01b038216820361007f57565b634e487b7160e01b600052601160045260246000fd5b60001981146101405760010190565b61011b565b9081602091031261007f575190565b6001600160a01b03909116815260200190565b6040513d6000823e3d90fd5b9060048110156101845760051b0190565b634e487b7160e01b600052603260045260246000fd5b600091031261007f57565b6001600160a01b039091168152602081019190915260400190565b156101c757565b60405162461bcd60e51b8152602060048201526008602482015267616c696d20626f7360c01b6044820152606490fd5b9190820391821161014057565b60009586956001600160a01b0380861696929593949081168714903490821590816104af575b508161025d575b60408051602081018c81528183018e90529061025b9080606081015b0390601f198201815261009a565bf35b9193959799509193959750610455575b610282911561044d57805b8385878a8a610841565b901561044857506040516370a0823160e01b81526001600160a01b038316939092602084806102b43060048301610154565b0381885afa9384156103e657600094610427575b5083966102d68515156101c0565b6040516370a0823160e01b815296602088806102f53060048301610154565b03818d5afa9788156103e657600098610406575b50863b1561007f576000604051809863095ea7b360e01b82528183816103338c88600484016101a5565b03925af19687156103e65761034d976103eb575b5061070d565b5061036c57506040915061025b61024d60005b93388080808080610231565b602060405180946370a0823160e01b8252818061038c3060048301610154565b03915afa80156103e6576103b261025b9261024d926040966000916103b7575b506101f7565b610360565b6103d9915060203d6020116103df575b6103d1818361009a565b810190610145565b386103ac565b503d6103c7565b610167565b806103fa60006104009361009a565b8061019a565b38610347565b61042091985060203d6020116103df576103d1818361009a565b9638610309565b61044191945060203d6020116103df576103d1818361009a565b92386102c8565b6108e2565b600090610278565b873b1561007f5760405163095ea7b360e01b8152916000838061047c858b600484016101a5565b0381838d5af19283156103e6576102829361049a575b50915061026d565b806103fa60006104a99361009a565b38610492565b9a9491509892600098929798506104c660806100e3565b6101f4815297610bb860208a015261271060408a0152606460608a015260005b6004811080610591575b1561052d57610528906105218c8f8c8c8f92349461051b610512893497610173565b5162ffffff1690565b93610841565b5050610131565b6104e6565b50929897509298909399506040516370a0823160e01b8152602081806105563060048301610154565b03818c5afa9081156103e657600091610572575b50903861022a565b61058b915060203d6020116103df576103d1818361009a565b3861056a565b506040516370a0823160e01b8152602081806105b03060048301610154565b0381895afa9081156103e6576000916105cb575b50156104f0565b6105e3915060203d81116103df576103d1818361009a565b386105c4565b90610258820180921161014057565b6001600160a01b039091169052565b81516001600160a01b03908116825260208084015182169083015260408084015162ffffff16908301526060808401518216908301526080808401519083015260a0808401519083015260c0808401519083015260e09283015116918101919091526101000190565b81516001600160a01b03908116825260208084015182169083015260408084015162ffffff16908301526060808401518216908301526080808401519083015260a0808401519083015260c092830151169181019190915260e00190565b3d15610708573d906001600160401b0382116100bd57604051916106fc601f8201601f19166020018461009a565b82523d6000602084013e565b606090565b600095869591949092869060ff166002036107ba57509161075a610794949261074e6107a29561074561073e6100d4565b96876105f8565b602086016105f8565b62ffffff166040840152565b61076730606084016105f8565b60808201528460a08201528460c08201526040519283916304e45aaf60e01b602084015260248301610670565b03601f19810183528261009a565b905b82602083519301915af1906107b76106ce565b90565b909261083b936107fc61079496946107f06107d4426105e9565b936107e76107e06100c2565b98896105f8565b602088016105f8565b62ffffff166040860152565b61080930606086016105f8565b608084015260a083015260c0820181905260e082015260405163414bf38960e01b602082015292839160248301610607565b906107a4565b929360009694879692600260ff8992161488146108c2575091610874610794949261074e6108ae9561074561073e6100d4565b61088130606084016105f8565b60808201528560a08201528560c08201526040519283916304e45aaf60e01b602084015260248301610670565b915b602083519301915af1906107b76106ce565b90926108dc936107fc61079496946107f06107d4426105e9565b916108b0565b602081519101fdfe';
const kontroller = {};
async function kontrolEt(k) {
  await hazirla(); const A = agBilgi(k.ag), [ham, tur] = TAKAS[k.ag], R = adresCoz(A, ham, ''), w = (await oku(A, adresCoz(A, A.npm, ''), 'WETH9')).toLowerCase(), yerel = k.f.karsi === SIFIR, q = yerel ? w : k.f.karsi;
  const yuk = yerel ? BigInt(k.f.butce || 0) / 1000n || (A.tron ? 10000n : 10n ** 12n) : A.tron ? 100000n : 10n ** 12n, deger = yuk > 10n ** 15n ? 10n ** 15n : yuk;
  const data = KONTROL + E.AbiCoder.defaultAbiCoder().encode(['address', 'address', 'address', 'address', 'uint24', 'uint8'], [R, w, q, k.adr, k.f.ucret, tur]).slice(2); let c;
  if (A.tron) {
    const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(k.f.sahip), data, call_value: Number(deger) }); c = r.constant_result?.[0] || '';
    if (r.transaction?.ret?.[0]?.ret === 'FAILED') { if (/balance/i.test(atobM(r.result?.message))) return ''; return 'Havuz kontrolü: alım geçmedi.' + neden(c); } c = '0x' + c;
  } else try { c = await rpc(A, 'eth_call', { from: k.f.sahip, data: '0x' + data, value: '0x' + deger.toString(16) }, 'latest'); } catch (e) { if (!e.rpc || !/revert/i.test(e.message)) return ''; return 'Havuz kontrolü: alım geçmedi.' + (/reverted: ./.test(e.message) ? ' Neden: ' + cevir(e.message.slice(0, 160)) : ''); }
  if (c.length !== 130) return ''; const [al, sat_] = [c.slice(0, 66), '0x' + c.slice(66)].map(BigInt);
  return !al ? '' : sat_ ? 'Havuz çalışıyor: alım tamam, satış tamam.' : 'Havuz kontrolü: alım tamam, satış geçmedi.';
}
const atobM = h => { try { return String.fromCharCode(...h.match(/../g).map(x => parseInt(x, 16))); } catch { return ''; } };
// Alım geçmediyse ve havuzda hiç likidite yoksa neden budur
const bosBak = async (k, m) => /alım geçmedi/.test(m) && (await havuzOku(k)).L === 0 ? 'Havuz boş: likiditesi çekilmiş, alım satım yok.' : m;
const kontrol = k => kontroller[k.ag + k.adr] ||= kontrolEt(k).then(m => bosBak(k, m).catch(() => m)).catch(() => '').then(m => { if (!m) delete kontroller[k.ag + k.adr]; return m; });
async function basla(k, herCuzdan) {
  if (agAnahtar() !== k.ag) throw hata('Önce yukarıdan bu tokenın ağını seç.');
  await hazirla(); const A = agBilgiEk(k.ag); yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A);
  bagliYaz(A, c); if (!herCuzdan && c.adr !== k.f.sahip) throw hata('Bunu yalnızca lansmanı yapan cüzdanla yapabilirsin. Cüzdanda o hesabı seç.'); return { A, c };
}
const gelen = (k, r) => { const l = (r.loglar || []).filter(x => x.address.toLowerCase() === k.havuz && x.topics.length === 3 && x.data.length >= 2 + 64 * 5).pop(); if (!l) return null; const [a, b] = E.AbiCoder.defaultAbiCoder().decode(['int256', 'int256'], l.data.slice(0, 130)); return a < 0n ? -a : -b; };
async function sat(k, tutar) {
  if (mesgul) return; kilitle(true);
  try {
    const { A, c } = await basla(k, true), [ham, tur] = TAKAS[k.ag], R = adresCoz(A, ham, 'Takas kontratı'), npm = adresCoz(A, A.npm, 'Havuz kontratı'), yerel = k.f.karsi === SIFIR;
    const bak = await oku(A, k.adr, 'balanceOf', c.adr); if (bak < tutar) throw hata(`Cüzdanda ${miktar(bak, k.f.dt)} ${k.f.sembol} var, ${miktar(tutar, k.f.dt)} satılamaz.`);
    const [f1, f2, w1, w2] = await Promise.all([oku(A, R, 'factory'), oku(A, npm, 'factory'), oku(A, R, 'WETH9'), oku(A, npm, 'WETH9')]);
    if (f1 !== f2 || w1 !== w2) throw hata('Takas kontratı bu ağla uyuşmuyor, satış yapılmadı.');
    const karsiA = await karsiAdr(A, k), i = takasA(), son = sure(), burada = '0x' + (tur === 2 ? '2' : '0').padStart(40, '0');
    const veri = en => {
      const p = [k.adr, karsiA, k.f.ucret, yerel ? burada : c.adr], ic = tur === 2 ? takas2().encodeFunctionData('exactInputSingle', [[...p, tutar, en, 0n]]) : i.encodeFunctionData('exactInputSingle', [[...p, son, tutar, en, 0n]]);
      const l = yerel ? [ic, i.encodeFunctionData('unwrapWETH9', [en, c.adr])] : [ic];
      return tur === 2 ? i.encodeFunctionData('multicall(uint256,bytes[])', [son, l]) : i.encodeFunctionData('multicall(bytes[])', [l]);
    };
    await izinVer(A, c, k.adr, R, tutar, k.f.sembol, yaz1, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Satış yapılmadı, tokenların cüzdanında.');
    yaz('Satış ağda deneniyor...');
    const cik = BigInt(i.decodeFunctionResult('multicall(bytes[])', await cagir(A, c.adr, R, veri(0n)))[0][0]); if (cik <= 0n) throw hata('Havuzda bu satışı karşılayacak para yok. Satış yapılmadı.');
    const tx = { to: R, data: veri(PAY(cik)), value: 0n }, u = await dene(A, c.adr, tx);
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${miktar(tutar, k.f.dt)} ${k.f.sembol} satışı. Gelecek: yaklaşık ${miktar(cik, k.f.dk)} ${k.f.para}, en az ${miktar(PAY(cik), k.f.dk)}. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
    const g = await gonder(A, c, tx, u, () => {}); yaz('Onaylandı, satış bekleniyor...'); const r = await bekle(A, g);
    if (r.durum === 'belirsiz') throw hata('Satışın sonucu henüz belli değil. Yeniden satmadan önce cüzdanındaki bakiyeye bak.');
    if (r.durum === 'olmadi') throw hata('Satış ağda gerçekleşmedi, fiyat o sırada değişmiş olabilir. Yalnızca ağ ücreti gitti, tokenların cüzdanında.');
    yaz(`Satıldı: ${miktar(tutar, k.f.dt)} ${k.f.sembol}. Cüzdanına gelen: ${miktar(gelen(k, r) ?? cik, k.f.dk)} ${k.f.para}.`); listeCiz();
  } catch (e) { hataYaz(e); }
  kilitle(false);
}
// Pozisyonun tamamını ve biriken ücretleri cüzdana getirir; önce göndermeden dener
async function cekHazirla(k) {
  const A = agBilgiEk(k.ag), i = takasA(), npm = adresCoz(A, A.npm, 'Havuz kontratı'), S = k.f.sahip, no = BigInt(k.poz), yerel = k.f.karsi === SIFIR, son = sure();
  const o = async (ad, ...p) => i.decodeFunctionResult(ad, await cagir(A, S, npm, i.encodeFunctionData(ad, p)));
  if ((await o('ownerOf', no))[0].toLowerCase() !== S) throw hata('Likidite NFT\'si artık bu cüzdanda değil. Çekmeyi yalnızca NFT\'nin sahibi yapabilir.');
  const p = await o('positions', no), ilk = p.token0.toLowerCase() === k.adr; if (!ilk && p.token1.toLowerCase() !== k.adr) throw hata('Kayıtlı likidite bu tokena ait değil, işlem yapılmadı.');
  if (!p.likidite && !p.borc0 && !p.borc1) return null;
  const veri = (a0, a1, en) => i.encodeFunctionData('multicall(bytes[])', [[...(p.likidite ? [i.encodeFunctionData('decreaseLiquidity', [[no, p.likidite, a0, a1, son]])] : []), i.encodeFunctionData('collect', [[no, yerel ? SIFIR : S, COK, COK]]),
    ...(yerel ? [i.encodeFunctionData('unwrapWETH9', [en, S]), i.encodeFunctionData('sweepToken', [k.adr, 0n, S])] : [])]]);
  const s = i.decodeFunctionResult('multicall(bytes[])', await cagir(A, S, npm, veri(0n, 0n, 0n)))[0], az = p.likidite ? i.decodeFunctionResult('decreaseLiquidity', s[0]) : [0n, 0n], top = i.decodeFunctionResult('collect', s[p.likidite ? 1 : 0]);
  const [token, para] = ilk ? [top[0], top[1]] : [top[1], top[0]];
  return { token, para, tx: { to: npm, value: 0n, data: veri(PAY(az[0]), PAY(az[1]), PAY(para)) } };
}
async function cek(k) {
  if (mesgul) return; kilitle(true);
  try {
    const { A, c } = await basla(k); yaz('Çekme işlemi ağda deneniyor...'); const h = await cekHazirla(k);
    if (!h) { k.cekildi = true; kaydet(k); listeCiz(); throw hata('Bu havuzdaki likiditen zaten çekilmiş.'); }
    const u = await dene(A, c.adr, h.tx);
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: likiditenin çekilmesi. Gelecek: yaklaşık ${miktar(h.para, k.f.dk)} ${k.f.para} ve ${miktar(h.token, k.f.dt)} ${k.f.sembol}. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
    const g = await gonder(A, c, h.tx, u, () => {}); yaz('Onaylandı, çekme bekleniyor...'); const r = await bekle(A, g);
    if (r.durum === 'belirsiz') throw hata('Çekmenin sonucu henüz belli değil. Biraz sonra yeniden dene, çekildiyse panel söyler.');
    if (r.durum === 'olmadi') throw hata('Çekme ağda gerçekleşmedi, fiyat o sırada değişmiş olabilir. Yalnızca ağ ücreti gitti, likidite havuzda duruyor.');
    k.cekildi = true; kaydet(k); listeCiz(); yaz(`Likidite çekildi. Cüzdanına gelen: yaklaşık ${miktar(h.para, k.f.dk)} ${k.f.para} ve ${miktar(h.token, k.f.dt)} ${k.f.sembol}.`);
  } catch (e) { hataYaz(e); }
  kilitle(false);
}
function satKutusu(k, h) {
  const a = el('input', { inputMode: 'decimal', autocomplete: 'off', id: 'sat-' + k.no }), t = el('p', { className: 's' }), b = el('button', { type: 'button', textContent: 'Sat', className: 'a' }), D = 10n ** BigInt(k.f.dt); let v = 0n;
  const metin = n => { const t_ = String(n / D), o = (n % D).toString().padStart(k.f.dt, '0').replace(/0+$/, ''); return o ? t_ + ',' + o : t_; };
  const hesap = () => {
    let s = a.value.trim().replace(/\s/g, ''); s = s.includes(',') || /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s;
    v = 0n; if (/^\d{1,18}(\.\d+)?$/.test(s)) { const [x, y = ''] = s.split('.'); v = BigInt(x) * D + BigInt(y.slice(0, k.f.dt).padEnd(k.f.dt, '0')); }
    const e = v && v <= h.bak && satisTahmin(k, h, v); b.disabled = !v || v > h.bak;
    t.textContent = !a.value.trim() ? `Bağlı cüzdanda (${h.kim.slice(0, 6)}…${h.kim.slice(-4)}) ${miktar(h.bak, k.f.dt)} ${k.f.sembol} var.` : !v ? 'Satılacak miktarı sayı olarak yaz.' : v > h.bak ? `Cüzdanında yalnızca ${miktar(h.bak, k.f.dt)} ${k.f.sembol} var.` : e ? `Gelecek: yaklaşık ${bicim(e.gelir / 10 ** k.f.dk)} ${k.f.para}. Satıştan sonra fiyat: ${bicim(e.fiyat)} ${k.f.para}.` : 'Gelecek miktar satış öncesi ağdan okunacak.';
  };
  a.oninput = hesap; b.onclick = () => sat(k, v); hesap();
  return el('div', {}, el('label', { htmlFor: a.id, textContent: `Satılacak ${k.f.sembol}` }), a, el('div', { className: 'r' }, ...[25n, 50n, 100n].map(y => { const d = el('button', { type: 'button', textContent: y === 100n ? 'Tümü' : '%' + y }); d.onclick = () => { a.value = metin(h.bak * y / 100n); hesap(); }; return d; }), b), t);
}
function cekKutusu(k, h) {
  const b = el('button', { type: 'button', textContent: 'Evet, çek', className: 'a' }); b.onclick = () => cek(k);
  return el('div', {}, el('p', { textContent: h ? `Cüzdanına gelecek: yaklaşık ${miktar(h.para, k.f.dk)} ${k.f.para} ve ${miktar(h.token, k.f.dt)} ${k.f.sembol}. Likiditenin tamamı çekilir, geri konmazsa bu havuzda alım satım durur.` : 'Bu havuzdaki likiditen zaten çekilmiş.' }), ...(h ? [el('div', { className: 'r' }, b)] : []));
}

/* ---------- lansmanları zincirden bulma ---------- */
// Likidite NFT'leri cüzdanda durur; bu paneldeki token kontratı contractURI() ile tanınır. Böylece liste her cihazda gelir, cüzdan kurulu olmasa da
const ADYER = 'tek-adres', adYaz = (tur, a) => { try { localStorage.setItem(ADYER, JSON.stringify({ ...json(ADYER, {}), [tur]: a })); } catch { } };
const bulA = () => new E.Interface(['function balanceOf(address) view returns (uint256)', 'function tokenOfOwnerByIndex(address,uint256) view returns (uint256)', 'function positions(uint256) view returns (uint96,address,address token0,address token1,uint24 ucret,int24,int24,uint128 likidite,uint256,uint256,uint128 borc0,uint128 borc1)', 'function contractURI() view returns (string)', 'function isimSahibi() view returns (address)', 'function isimDegisimAni() view returns (uint256)', 'function sonrakiAd() view returns (string)', 'function sonrakiSembol() view returns (string)', 'function isimKilitli() view returns (bool)', 'function basimKapali() view returns (bool)', 'function name() view returns (string)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function totalSupply() view returns (uint256)', 'function getPool(address,address,uint24) view returns (address)']);
async function bilgiOku(uri) {
  const h = /^ipfs:\/\/(\w{46,})$/.exec(uri || '')?.[1]; if (!h) return {};
  try {
    const y = await fetch(GECIT + h, { signal: AbortSignal.timeout(20000) }); if (!y.ok) return {}; const b = await y.json(), m = v => typeof v === 'string' ? v : '', w = v => /^https:\/\//.test(m(v)) ? v : '';
    const r = /^ipfs:\/\/(\w{46,})$/.exec(m(b.image))?.[1], bag = Object.fromEntries([['site', w(b.external_link)], ['x', w(b.links?.x)], ['tg', w(b.links?.telegram)]].filter(x => x[1]));
    return { logo: r ? GECIT + r : '', ac: m(b.description).slice(0, 500), bag };
  } catch { return {}; }
}
// Token bu panelin kaynağından mı: derleyicinin koda yazdığı iz karşılaştırılır. Panelin kendi kodunda iz yoksa eleme yapılmaz
let izler;
const izAl = s => [...s.matchAll(/64697066735822(1220[0-9a-f]{64})/g)].map(x => x[1]);
async function panelToken(A, adr) {
  if (!izler) {
    await isimYukle(); const f = { ad: '', sembol: '', ondalik: 0, birim: '0', sahip: SIFIR, bilgi: '' };
    const l = [...[{}, { deg: 1 }, { mint: 1 }, { sureli: { ad: '', sembol: '', sn: 60 } }].flatMap(x => [kurulum({ ...f, ...x }), kurulum({ ...f, ...x, tron: 1 })]), K.kod, K.hazirKod].filter(Boolean).map(x => izAl(x.toLowerCase())); izler = l.every(x => x.length) ? new Set(l.flat()) : new Set();
  }
  if (!izler.size) return true;
  const kod = String(A.tron ? (await istek(A, '/wallet/getcontract', { value: hex41(adr) })).bytecode || '' : await rpc(A, 'eth_getCode', adr, 'latest')).toLowerCase();
  if (kod.length <= 2) throw hata('Kontrat okunamadı.', { ag: true }); return izAl(kod).some(x => izler.has(x));
}
async function agdaBul(ag, S) {
  const A = agBilgi(ag), i = bulA(), npm = adresCoz(A, A.npm, ''), o = async (to, ad, ...p) => i.decodeFunctionResult(ad, await cagir(A, SIFIR, to, i.encodeFunctionData(ad, p))), bir = async (...p) => (await o(...p))[0];
  const n = Number(await bir(npm, 'balanceOf', S)); let yeni = 0, eksik = false; if (!n) return { yeni, eksik };
  const [weth, fab] = (await Promise.all([oku(A, npm, 'WETH9'), oku(A, npm, 'factory')])).map(x => x.toLowerCase());
  // Kontratta bulunmayan soru yanıtsız kalır: deg adı değişebilir, mint basılabilir kurulmuş demektir
  const yetkiOku = async a => { const s = ad => bir(a, ad).then(v => [v], e => { if (e?.ag) throw e; return null; }), k = await s('isimKilitli'); if (!k) return [0, 0]; const m = await s('basimKapali'); return [!m || !k[0] ? 1 : 0, m ? 1 : 0]; };
  // Süreli isimli token: süresi dolmadıysa sıradaki ad da kayda geçer
  const sonraOku = async a => { try { const an = Number(await bir(a, 'isimDegisimAni')) * 1000; return Date.now() < an ? { an, ad: await bir(a, 'sonrakiAd'), sembol: await bir(a, 'sonrakiSembol') } : null; } catch (e) { if (e?.ag) throw e; return null; } };
  for (let s = n - 1; s >= Math.max(0, n - 50); s--) try {      // okunamayan tek kayıt diğerlerini durdurmaz
    const no = await bir(npm, 'tokenOfOwnerByIndex', S, s), poz = String(no), p = await o(npm, 'positions', no), bos = !p.likidite && !p.borc0 && !p.borc1, L = liste(), var_ = L.find(k => k.ag === ag && k.poz === poz);
    if (var_) { if (bos && !var_.cekildi) { var_.cekildi = true; kaydet(var_); yeni++; } continue; }
    let adr = '', bilgi = '', karsi = ''; const c = [p.token0.toLowerCase(), p.token1.toLowerCase()];
    for (const [x, y] of [c, [c[1], c[0]]]) if (!adr && x !== weth) try { bilgi = await bir(x, 'contractURI'); if (bilgi && !/^ipfs:/.test(bilgi)) continue; adr = x; karsi = y; } catch (e) { if (e?.ag) throw e; }
    if (!adr || kaldirildi(ag, adr) || !await panelToken(A, adr)) continue;
    const yerel = karsi === weth, [ad, sembol, dt, arz, havuz, para, dk, b, [deg, mint]] = await Promise.all([bir(adr, 'name'), bir(adr, 'symbol'), bir(adr, 'decimals'), bir(adr, 'totalSupply'), bir(fab, 'getPool', adr, karsi, p.ucret), yerel ? AG[ag].para : bir(karsi, 'symbol'), yerel ? HANE(A) : bir(karsi, 'decimals'), bilgiOku(bilgi), yetkiOku(adr)]), sonra = await sonraOku(adr);
    const para_ = await bir(karsi, 'balanceOf', havuz), eski = L.find(k => k.ag === ag && k.adr === adr);
    const f = { ...(deg ? { deg } : {}), ...(mint ? { mint } : {}), ...(sonra ? { sonra } : {}), ad, sembol, bilgi, ac: b.ac || '', bag: b.bag || {}, logo: b.logo || '', dt: Number(dt), dk: Number(dk), arz: String(arz / 10n ** dt), ucret: Number(p.ucret), karsi: yerel ? SIFIR : karsi, para, al: true, sahip: S };
    kaydet({ ...(eski || { no: `z-${ag}-${poz}`, f }), ag, durum: 'tamam', adr, havuz: havuz.toLowerCase(), poz, alindi: para_ > 0n || bos, ...(bos ? { cekildi: true } : {}) }); yeni++;
  } catch (e) { if (e?.ag || (e?.bizim && !A.tron && !/revert/i.test(e.message))) eksik = true; }
  return { yeni, eksik };
}
let araniyor = false;
async function zincirdenGetir(metin, sessiz) {
  if (araniyor) return; araniyor = true; $('zb').disabled = true; const m = (t, h) => { if (!sessiz) { $('zd').textContent = t; $('zd').className = h ? 'h' : 's'; } };
  try {
    await hazirla(); const a = String(metin).trim(), tron = /^T/.test(a); let S;
    try { S = adresCoz(tron ? agBilgi('tron-main') : { ...agBilgi('eth-main'), tron: 0 }, a, ''); } catch { throw hata('Cüzdan adresini tam yaz: Tron için T ile, diğerleri için 0x ile başlar.'); }
    m('Ağlarda aranıyor...'); const aglar = Object.keys(YER).filter(k => !!AG[k].tron === tron), kotu = []; let yeni = 0;
    await Promise.all(aglar.map(async k => { try { const b = await agdaBul(k, S); yeni += b.yeni; if (b.eksik) kotu.push(AG[k].ad); } catch { kotu.push(AG[k].ad); } }));
    adYaz(tron ? 'tron' : 'evm', a); if (yeni || !sessiz) listeCiz();
    const say_ = liste().filter(k => k.f?.sahip === S && k.durum === 'tamam').length;
    m((say_ ? `Bu cüzdanın ${say_} lansmanı listede.` : 'Bu cüzdanda panelden kurulmuş lansman bulunamadı.') + (kotu.length ? ` Okunamayan ağlar: ${kotu.join(', ')}. Biraz sonra yeniden dene.` : ''), !!kotu.length);
  } catch (e) { m(e?.bizim ? e.message : 'Zincir şu an okunamadı, yeniden dene.', 1); }
  araniyor = false; $('zb').disabled = false;
}
let bakildi = '';
const kendiliginden = () => { if (!acikAg) return; const tur = AG[acikAg].tron ? 'tron' : 'evm', a = json(ADYER, {})?.[tur]; if (!a || bakildi.includes(tur)) return; bakildi += tur; zincirdenGetir(a, true); };

/* ---------- liste ---------- */
async function fiyatOku(k) {
  const A = agBilgi(k.ag), i = new E.Interface(['function slot0() view returns (uint160)']), data = i.encodeFunctionData('slot0');
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(k.havuz), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to: k.havuz, data }, 'latest');
  const karsiA = k.f.karsi === SIFIR ? await oku(A, adresCoz(A, A.npm, ''), 'WETH9') : k.f.karsi, q = Number(BigInt(c.slice(0, 66))) / 2 ** 96, p = q * q;
  return (BigInt(k.adr) < BigInt(karsiA) ? p : 1 / p) * 10 ** (k.f.dt - k.f.dk);
}
// Süreli isim: sıradaki ad ve yaklaşık zamanı; değiştiyse ya da süreli değilse null
const siradaki = k => { const s = k.f.sureli || k.f.sonra; return !s || (k.f.ad === s.ad && k.f.sembol === s.sembol) ? null : { ad: s.ad, sembol: s.sembol, an: s.an || (parseInt(k.no) || 0) + s.sn * 1000 }; };
const siraYaz = k => { const s = siradaki(k); return s ? [el('div', { className: 's', textContent: `Süreli isim: ${k.f.sureli ? `token kurulduktan ${sureYaz(k.f.sureli.sn)} sonra` : new Date(s.an).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })} ${s.ad} (${s.sembol}) olur.` })] : []; };
// Süresi dolanların yeni adı ağdan okunur, panel kaydına yazılır (liste kendiliğinden yenilenir)
async function sureliBak() {
  const l = liste().filter(k => AG[k.ag] && k.adr && /^(tamam|token)$/.test(k.durum) && siradaki(k) && Date.now() >= siradaki(k).an); if (!l.length) return; await hazirla();
  for (const k of l) try {
    const A = agBilgi(k.ag), i = bulA(), o = async ad => i.decodeFunctionResult(ad, await cagir(A, SIFIR, k.adr, i.encodeFunctionData(ad)))[0], s = siradaki(k), [n, m] = [await o('name'), await o('symbol')];
    if (n === s.ad && m === s.sembol) isimKaydet(k.ag, goster(A, k.adr), n, m);
  } catch { }
}
setInterval(() => sureliBak().catch(() => {}), 60000); setTimeout(() => sureliBak().catch(() => {}), 5000);
async function listeCiz() {
  const no = ++cizNo, l = T.listeSuz('tek-kisilik', liste().filter(k => AG[k.ag]), $('l'), listeCiz); $('yen').hidden = !l.length; if (!l.length) { $('l').replaceChildren(); return; }
  try { await hazirla(); } catch { return; }
  if (no !== cizNo) return;
  $('l').replaceChildren(...l.map(k => {
    const A = agBilgi(k.ag), s = el('div', { className: 't' }, ...(k.f.logo ? [logoResim(k.f.logo)] : []), el('b', { textContent: `${k.f.ad} (${k.f.sembol})` }), el('div', { className: 's', textContent: `${AG[k.ag].ad}, arz ${BigInt(k.f.arz).toLocaleString('tr-TR')}` }), ...siraYaz(k));
    if (k.durum !== 'tamam') { s.append(el('div', { textContent: k.durum === 'olmadi' ? 'Oluşmadı.' : k.durum === 'token' ? 'Token cüzdanında, havuz henüz kurulmadı.' : 'Sonucu bekleniyor...' }));
      if (k.durum === 'token') { const b = el('button', { type: 'button', textContent: 'Lansmana devam et' }); b.onclick = () => devamEt(k); s.append(el('div', { className: 'm', textContent: goster(A, k.adr) }), el('div', { className: 'r' }, b, kontratDugme(k.ag, goster(A, k.adr), k.f.sembol), ...yetkiDugme(k)), listeDugme(k.ag, goster(A, k.adr), k.f.sembol, k.no)); }
      if (k.durum === 'olmadi') s.append(listeDugme(k.ag, '', k.f.sembol, k.no));
      return s; }
    const adr = goster(A, k.adr), kop = el('button', { type: 'button', textContent: 'Adresi kopyala' }), fi = el('div', { textContent: 'Fiyat okunuyor...' });
    kop.onclick = async () => { try { await navigator.clipboard.writeText(adr); kop.textContent = 'Kopyalandı'; } catch { kop.textContent = 'Kopyalanamadı, elle seç'; } setTimeout(() => { kop.textContent = 'Adresi kopyala'; }, 2000); };
    const bag = (t, href) => el('a', { className: 'b', href, target: '_blank', rel: 'noopener', textContent: t }), r = el('div', { className: 'r' }, kop, bag('Tarayıcıda aç', A.ex + (A.tron ? '/token20/' : '/token/') + adr));
    const cz = el('button', { type: 'button', textContent: 'Cüzdanımda göster' });
    cz.onclick = async () => { cz.disabled = true; try { await cuzdanaEkle(agBilgiEk(k.ag), adr, k.f.sembol, k.f.dt, k.f.logo); } catch (e) { if (e?.code !== 4001) yaz(e?.bizim ? e.message : 'Cüzdana eklenemedi. Adresi kopyalayıp cüzdanında "token ekle" bölümüne yapıştır.', 1); } cz.disabled = false; };
    r.append(cz);
    if (A.poz) r.append(bag('Likiditeyi yönet', A.poz(k.poz)));
    if (!k.alindi && !k.cekildi && k.fab) { const b = el('button', { type: 'button', textContent: 'Eğrinin tamamını al' }); b.onclick = () => sonradanAl(k); r.append(b); }
    const hv = el('div'), ko = el('div', { className: 's' }), alt = el('div'); let acikK = '';
    const ac = (ad, dugme, icerik) => { dugme.onclick = async () => { if (mesgul) return; if (acikK === ad) { acikK = ''; alt.replaceChildren(); return; } acikK = ad; alt.replaceChildren(el('p', { className: 's', textContent: 'Ağdan okunuyor...' })); try { const x = await icerik(); if (acikK === ad) alt.replaceChildren(x); } catch (e) { if (acikK === ad) alt.replaceChildren(el('p', { className: 's', textContent: e?.bizim ? e.message : 'Şu an okunamadı, yeniden dene.' })); } }; r.append(dugme); };
    if (!k.cekildi) {
      if (k.alindi) ac('sat', el('button', { type: 'button', textContent: 'Sat' }), async () => { const { c } = await basla(k, true); yaz(''); return satKutusu(k, { ...await havuzOku(k, c.adr), kim: bagliAdr }); });
      ac('cek', el('button', { type: 'button', textContent: 'Likiditeyi çek' }), async () => cekKutusu(k, await cekHazirla(k)));
      havuzOku(k).then(h => { if (no === cizNo) hv.textContent = `Havuzdaki para: ${miktar(h.para, k.f.dk)} ${k.f.para}`; }).catch(() => {});
      kontrol(k).then(m => { if (no === cizNo) ko.textContent = m; });
    } else hv.textContent = 'Likiditeyi çektin.';
    const hvz = goster(A, k.havuz); r.append(bag('Token sayfası', tokenSayfasi(k.ag, adr, hvz)), kontratDugme(k.ag, adr, k.f.sembol), ...yetkiDugme(k));
    if (A.tron || !AG[k.ag].test) ac('ts', el('button', { type: 'button', textContent: A.tron ? 'TronScan' : 'Logo başvurusu' }), async () => (A.tron ? tronscanKutu : basvuruKutu)(k.ag, adr, { ...k.f, ...(k.f.bag || {}) }, hvz));
    ac('ag', el('button', { type: 'button', textContent: 'Başka ağda kur' }), async () => el('div', { className: 'r' }, ...[...net.options].filter(o => { const a = agAnahtar(o.textContent); return a && a !== k.ag && !o.disabled; }).map(o => { const b = el('button', { type: 'button', textContent: AG[agAnahtar(o.textContent)].ad }); b.onclick = () => baskaAg(k, o); return b; })));
    s.append(el('div', { className: 'm', textContent: adr }), fi, hv, ko, el('div', { className: 's', textContent: `Likidite NFT no: ${k.poz}` }), r, alt, listeDugme(k.ag, adr, k.f.sembol, k.no));
    fiyatOku(k).then(p => { if (no === cizNo) fi.textContent = `Havuzdaki fiyat: ${bicim(p)} ${k.f.para}`; }).catch(() => { fi.textContent = 'Fiyat şu an okunamadı.'; });
    return s;
  }));
}
$('f').onsubmit = e => { e.preventDefault(); baslat(); };
const logoVar = logoBagla($('lo'));
addEventListener('tp-liste', () => { listeCiz(); }); $('yen').onclick = listeCiz; $('zb').onclick = () => zincirdenGetir($('za').value); $('za').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('zb').click(); } };
$('pb').onclick = () => { $('pk').hidden = !$('pk').hidden; if (!$('pk').hidden) $('pi').focus(); };
$('ps').onclick = async () => {
  const j = $('pi').value.trim();
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(j)) { $('pd').textContent = 'Bu bir JWT değil. Pinata\'da "JWT" yazan, içinde iki nokta olan uzun metni kopyala.'; $('pi').focus(); return; }
  await pinYaz(j); if (!pinVar()) { $('pd').textContent = 'Anahtar kaydedilemedi. Sayfayı yenileyip yeniden dene.'; return; }
  $('pi').value = ''; $('pk').hidden = true; pinataYaz();
};
pinataYaz();
$('cuD').onclick = async () => { try { const t = !!AG[acikAg]?.tron; if (uzakCuzdan(t)) await window.tpCuzdan.kes(t ? 'tron' : 'evm'); else if (t) await tronSec(); else await evmSec(); bagliAdr = sahipAdr = ''; cuzdanYaz(); } catch (e) { if (e?.code !== 4001) hataYaz(e); } };
$('cuB').onclick = async () => { try { await hazirla(); yaz('Cüzdanında bağlantıyı onayla...'); const A = agBilgiEk(acikAg); bagliYaz(A, await bagla(A)); yaz(''); $('za').value = bagliAdr; zincirdenGetir(bagliAdr); } catch (e) { hataYaz(e); } };
for (const i of ['ar', 'bu', 'he', 'kaA', 'se']) $(i).oninput = ozetle;
{ const t = formOku().taslak || {}; for (const i of TASLAK) if (t[i]) $(i).value = t[i]; ekAc(); }
$('f').addEventListener('input', () => { formYaz(); isimBak(); }); $('f').addEventListener('change', formYaz);
for (const i of ['on', 'uc']) $(i).onchange = ozetle;
for (const i of ['ka', 'al']) $(i).onchange = etiket;
$('srs').oninput = () => { const n = sureOku($('srs').value); $('srt').textContent = n ? `= ${sureYaz(n)}` : SURENOT; }; $('srs').oninput();
// Süreli isim ayrı bir kontrattır, diğer iki seçenekle birlikte kurulmaz
$('sr').onchange = () => { if ($('sr').checked) $('dg').checked = $('mn').checked = false; notYaz(); ozetle(); };
$('dg').onchange = $('mn').onchange = () => { if ($('dg').checked || $('mn').checked) $('sr').checked = false; notYaz(); ozetle(); };
$('lo').onchange = () => { if ($('lo').files[0] && !pinVar()) $('pk').hidden = false; };

/* ---------- SunPump: logo kendi sayfasından yüklendiği için bilgiler hazırlanır, lansman orada onaylanır ---------- */
const SUN = 'https://sunpump.meme/launch', mobil = /Android|iPhone|iPad/i.test(navigator.userAgent);
const tlAc = () => 'tronlinkoutside://pull.activity?param=' + encodeURIComponent(JSON.stringify({ action: 'open', actionId: String(Date.now()), callbackUrl: location.origin, dappIcon: location.origin + location.pathname.replace(/[^/]*$/, '') + 'simge/192.png', dappName: 'SunPump', url: SUN, protocol: 'TronLink', version: '1.0', chainId: '0x2b6653dc' }));
function sunPump() {
  const o = i => $(i).value.trim(), g = $('lo').files[0], ad = o('ad'), se = o('se'), ac = (o('ac') || ad).slice(0, 256);
  const in_ = () => { const u = URL.createObjectURL(g); el('a', { href: u, download: `${se || 'token'}-logo.${g.type === 'image/png' ? 'png' : 'jpg'}` }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); };
  const eksik = [!ad && 'token adı', !se && 'sembol', !g && 'logo'].filter(Boolean), nt = eksik.length ? `Yukarıda eksik: ${eksik.join(', ')}. Doldurup düğmeye yeniden bas ya da SunPump'ta yaz.` : ad.length > 20 ? 'SunPump token adına en fazla 20 karakter alıyor, adı orada kısalt.' : '';
  const cz = mobil && !window.tronLink && !window.tronWeb, lg = el('button', { type: 'button', textContent: 'Logoyu yeniden indir', onclick: in_ });
  $('spK').replaceChildren(el('div', { className: 'r' }, ...[['Ad', ad], ['Sembol', se], ['Açıklama', ac], ['Site', o('si')], ['Telegram', o('tg')], ['X', o('xx')]].filter(x => x[1]).map(x => kopDugme(x[0], x[1])), ...(g ? [lg] : [])),
    el('div', { className: 'r' }, cz ? el('a', { className: 'b', href: tlAc(), textContent: 'SunPump\'ı TronLink\'te aç' }) : disBag('SunPump\'ı aç', SUN)),
    el('p', { className: 's', textContent: nt || (g ? 'Logo indirildi. ' : '') + 'Düğmelere dokununca bilgi kopyalanır, SunPump\'ta aynı isimli kutuya yapıştır.' }));
  if (g) in_(); if (!mobil && !eksik.length) window.open(SUN, '_blank', 'noopener');
}
$('spB').onclick = sunPump;

/* ---------- menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-tek] a:not([href="#solo"]){background:transparent!important;color:inherit!important}nav a[data-tek-satir]{opacity:1!important;pointer-events:auto!important;cursor:pointer}nav a[data-tek-satir] .tek-yakinda{display:none!important}' }));
const satir = () => document.querySelector('nav a[href="#solo"]');
const goz = a => {
  if (!a && kutu.hidden) return;
  kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-tek', a);
  const b = satir(); if (b) { b.style.background = a ? '#0b1f4b' : ''; b.style.color = a ? '#fff' : ''; }
};
function digerleriniKapat() {
  for (const [id, nit, sec] of [['kolayUret', 'data-kolay', '#kolayNav'], ['egriLansman', 'data-egri', 'nav a[href="#dbc"]']]) {
    const k = document.getElementById(id); if (k) k.hidden = true; document.querySelector('nav')?.removeAttribute(nit);
    const a = document.querySelector(sec); if (a) { a.style.background = ''; a.style.color = ''; }
  }
}
const rozet = () => {
  const b = satir(); if (!b) return;
  for (const c of b.querySelectorAll('*')) if (/^yakında$/i.test(c.textContent.trim())) c.classList.add('tek-yakinda');
  b.toggleAttribute('data-tek-satir', !!agAnahtar());
};
const agDegis = () => {
  const ag = agAnahtar(); rozet();
  if (!ag) { acikAg = ''; if (!kutu.hidden) { goz(false); satir()?.click(); } return; }
  if (ag !== acikAg && !mesgul) {
    const ilk = !acikAg; acikAg = ag; onayli = ''; yaz(''); agYaz(); { const v = json(ADYER, {})?.[AG[ag].tron ? 'tron' : 'evm']; $('za').value = v || ''; } if (!kutu.hidden) kendiliginden();
    // Sayfa bu ekranların adresiyle açıldıysa ya da Solana'dan gelindiyse panelin giriş kutusu yerine ekranın kendisi açılır
    if (ilk && kutu.hidden && ['#solo', '#dbc', '#karsilik'].includes(location.hash)) setTimeout(() => document.querySelector(`nav a[href="${location.hash}"]`)?.click(), 0);
  } else { cuzdanYaz(); if ($('pk').hidden) pinataYaz(); }
};
// window üzerinde dinlenir: diğer ekranların belge dinleyicilerinden önce çalışır
addEventListener('click', e => {
  const a = e.target.closest?.('nav a'); if (!a || a.id === 'botNav') return;
  if (a.getAttribute('href') === '#solo' && agAnahtar()) { e.preventDefault(); e.stopImmediatePropagation(); digerleriniKapat(); agDegis(); goz(true); pinataYaz(); listeCiz(); kendiliginden(); } else goz(false);
}, true);
net.addEventListener('change', () => setTimeout(agDegis, 0));
setInterval(agDegis, 400); agDegis();
window.tpTek = { kontrolEt, egri, tronTx, YER, TAKAS, hazirla, dene, gonder, bekle, izinVer, HANE };
hazirla().then(async () => { for (const k of liste().filter(x => /bekliyor$/.test(x.durum) && (x.hash || x.toplu))) (k.durum === 'bekliyor' ? bitir(k) : tokenBekle(k)).catch(e => { if (!mesgul) hataYaz(e); }); }).catch(() => {});
})();