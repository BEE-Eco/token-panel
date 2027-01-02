/* Kolay Üret: Ethereum, Base, BNB Chain ve Tron'da tek form, tek onay ile sabit arzlı token.
   Token Paneli açıldıktan sonra yüklenir, panelin kendi koduna dokunmaz. Özel anahtar istemez. */
(() => {
const AG = {
  'eth-main':     { id: 1,        ad: 'Ethereum', para: 'ETH', kur: 'ETHUSDT', ex: 'https://etherscan.io', rpc: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'] },
  'base-main':    { id: 8453,     ad: 'Base', para: 'ETH', kur: 'ETHUSDT', ex: 'https://basescan.org', rpc: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'] },
  'bsc-main':     { id: 56,       ad: 'BNB Chain', para: 'BNB', kur: 'BNBUSDT', ex: 'https://bscscan.com', rpc: ['https://bsc-dataseed.bnbchain.org', 'https://bsc-rpc.publicnode.com'] },
  'eth-sepolia':  { id: 11155111, test: 1, ad: 'Ethereum Sepolia', para: 'ETH', ex: 'https://sepolia.etherscan.io', rpc: ['https://ethereum-sepolia-rpc.publicnode.com', 'https://sepolia.drpc.org'] },
  'base-sepolia': { id: 84532,    test: 1, ad: 'Base Sepolia', para: 'ETH', ex: 'https://sepolia.basescan.org', rpc: ['https://sepolia.base.org', 'https://base-sepolia-rpc.publicnode.com'] },
  'bsc-testnet':  { id: 97,       test: 1, ad: 'BNB Testnet', para: 'tBNB', ex: 'https://testnet.bscscan.com', rpc: ['https://bsc-testnet-rpc.publicnode.com', 'https://bsc-testnet.drpc.org'] },
  'tron-main':    { id: 728126428, tron: 1, ad: 'Tron', para: 'TRX', kur: 'TRXUSDT', ex: 'https://tronscan.org/#', rpc: ['https://tron-rpc.publicnode.com', 'https://api.trongrid.io'] },
  'tron-nile':    { id: 3448148188, tron: 1, test: 1, ad: 'Tron Nile', para: 'TRX', ex: 'https://nile.tronscan.org/#', rpc: ['https://nile.trongrid.io', 'https://api.nileex.io'] }
};
const net = document.getElementById('net'), ana = document.querySelector('main');
if (!net || !ana || document.getElementById('kolayUret')) return;
// Panelin ağ seçimi, yazısından tanınır
const agAnahtar = (y = net.selectedOptions[0]?.textContent || '') => {
  const t = /test/i.test(y);
  return /^Tron/.test(y) ? (t ? 'tron-nile' : 'tron-main') : /^Ethereum/.test(y) ? (t ? 'eth-sepolia' : 'eth-main') : /^Base/.test(y) ? (t ? 'base-sepolia' : 'base-main') : /^BNB/.test(y) ? (t ? 'bsc-testnet' : 'bsc-main') : '';
};
const bek = ms => new Promise(r => setTimeout(r, ms));
const hata = (m, ek) => Object.assign(new Error(m), { bizim: true }, ek);
let E, K, KI, KB, KS, KO, KOB;                                 // KI: adı değişebilen token (isim-kontrat.json), yalnızca gerekince yüklenir
// KB: sonradan basılabilen token (basim-kontrat.json)
// KS: adı süre dolunca kendiliğinden değişen token (sureli-kontrat.json)
const isimYukle = async () => { if (KI && KB && KS) return; try { [KI, KB, KS] = await Promise.all(['isim-kontrat.json?v=1', 'basim-kontrat.json?v=1', 'sureli-kontrat.json?v=2'].map(async u => { const y = await fetch(u); if (!y.ok) throw 0; return y.json(); })); } catch { throw hata('Gerekli dosyalar yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };
// KO, KOB: kolaylıklar eklenmiş token (kolayli-kontrat.json) ve onun sonradan basılabileni (kolayli-basim-kontrat.json). Yönetimi kolaylik.js'te
const kolayliYukle = async () => { if (KO && KOB) return; try { [KO, KOB] = await Promise.all(['kolayli-kontrat.json?v=1', 'kolayli-basim-kontrat.json?v=1'].map(async u => { const y = await fetch(u); if (!y.ok) throw 0; return y.json(); })); } catch { throw hata('Gerekli dosyalar yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };
const ozelYukle = async f => { await isimYukle(); if (f.kolay) await kolayliYukle(); };
const ozelMi = f => !!(f.deg || f.mint || f.sureli || f.kolay);   // sabit arzlı tokendan başka kontrat ister
// 90061 -> '1 gün 1 saat 1 dakika 1 saniye'
const sureYaz = n => [[86400, 'gün'], [3600, 'saat'], [60, 'dakika'], [1, 'saniye']].map(([b, a]) => { const x = Math.floor(n / b); n %= b; return x ? `${x} ${a}` : ''; }).filter(Boolean).join(' ');
const sureOku = s => { let v = s.trim(); if (/^\d{1,3}([. ]\d{3})+$/.test(v)) v = v.replace(/[. ]/g, ''); return /^\d{1,8}$/.test(v) && +v >= 60 && +v <= 31536000 ? Number(v) : null; };
const kontratAdi = f => f.kolay ? (f.mint ? 'KolayliBasimToken' : 'KolayliToken') : f.sureli ? 'SureliIsimToken' : f.mint ? 'BasilabilirToken' : f.deg ? 'IsimliToken' : 'SabitArzToken';
const yukle = async () => {
  try {
    E ||= await import(new URL('ethers-6.13.4.min.js', document.baseURI).href);
    if (!K) { const y = await fetch('kolay-uret-kontrat.json?v=2'); if (!y.ok) throw 0; K = await y.json(); }
  } catch { throw hata('Gerekli dosyalar yüklenemedi. İnternetini kontrol edip yeniden dene.'); }
};

/* ---------- ağ okuma: bir sunucu yanıt vermezse diğerine geçer ---------- */
// Sunucu seçimi: ağın ilk sorusu bütün sunuculara birden gider, sonrakiler en hızlısından başlar; geciken sunucunun yanına sıradaki de sorulur.
// Kullanıcının kendi yazdığı sunucu her zaman ilk sıradadır. İmzalı işlem gönderimi sunuculara aynı anda gitmez, sırayla denenir.
const HIZ = {};
const sirala = A => { const ozel = typeof rpcOku()[A.anahtar_] === 'string' && A.rpc.length > 2 ? 1 : 0, h = u => HIZ[u] ?? 1500; return [...A.rpc.slice(0, ozel), ...A.rpc.slice(ozel).sort((x, y) => h(x) - h(y))]; };
async function sor(u, yol, govde) {
  const t = performance.now();
  try {
    const y = await fetch(u + yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde), signal: AbortSignal.timeout(12000) });
    if (!y.ok) throw new Error('HTTP ' + y.status);
    const j = await y.json(), g = performance.now() - t;
    HIZ[u] = HIZ[u] === undefined || HIZ[u] >= 12000 ? g : HIZ[u] * .7 + g * .3; return j;
  } catch (e) { HIZ[u] = 12000; throw e; }
}
async function istek(A, yol, govde) {
  let son; const gonderim = /broadcast/.test(yol) || /^eth_send/.test(govde?.method || '');
  for (let tur = 0; tur < 2; tur++) {
    const L = sirala(A);
    if (gonderim) { for (const u of L) try { return await sor(u, yol, govde); } catch (e) { son = e; if (tur) await bek(500); } continue; }
    const ilk = L.every(u => HIZ[u] === undefined);
    try {
      return await new Promise((tamam, olmadi) => {
        let i = 0, acik = 0, bitti = false, z;
        const sirada = () => {
          clearTimeout(z); if (bitti || i >= L.length) return;
          const u = L[i++]; acik++;
          sor(u, yol, govde).then(j => { bitti = true; clearTimeout(z); tamam(j); }, e => { son = e; acik--; if (bitti) return; if (i < L.length) sirada(); else if (!acik) olmadi(e); });
          if (ilk) sirada(); else z = setTimeout(sirada, 1500);
        };
        sirada();
      });
    } catch (e) { son = e; await bek(500); }
  }
  throw hata(A.ad + ' ağına ulaşılamadı. İnternetini kontrol edip yeniden dene.', { ag: true, son });
}
async function rpc(A, method, ...params) {
  const govde = { jsonrpc: '2.0', id: 1, method, params }; let j = await istek(A, '', govde);
  // Sunucunun kendi hatası (istek sınırı, meşgul) ağın yanıtı sayılmaz, sıradaki sunucuya sorulur
  if (j.error && !/^eth_send/.test(method) && ([-32005, -32016, -32029, -32097, 429].includes(j.error.code) || /rate.?limit|limit exceeded|request limit|too many|quota|capacity|timed? ?out|unavailable|busy|overload/i.test(j.error.message || '')))
    for (const u of sirala(A)) try { const y = await sor(u, '', govde); if (!y.error) { j = y; break; } } catch { }
  if (j.error) throw Object.assign(new Error(j.error.message || 'ağ hatası'), { rpc: true });
  return j.result;
}

/* ---------- kontrat verisi ---------- */
// Tron tokenı Tron'un kendi derleyicisiyle derlenir ki TronScan kaynağı doğrulayabilsin; izinli: havuzu kuracak lansman kontratı
const kaynakSec = f => f.kolay ? (f.mint ? KOB : KO) : f.sureli ? KS : f.mint ? KB : f.deg ? KI : K;
const kurulum = f => {
  const tip = ['string', 'string', 'uint8', 'uint256', 'address', 'string'], v = [f.ad, f.sembol, f.ondalik, f.birim, f.sahip, f.bilgi || ''], J = kaynakSec(f);
  if (f.kolay) { tip.push('bool', 'bool', 'uint256'); v.push(!!f.deg, !!f.bilgiAcik, f.tron ? 1000000n : 10n ** 18n); }
  else if (f.sureli) { tip.push('string', 'string', 'uint256'); v.push(f.sureli.ad, f.sureli.sembol, f.sureli.sn); }
  else if (f.mint) { tip.push('bool'); v.push(!!f.deg); } else if (f.tron && !f.deg) { tip.push('address'); v.push(f.izinli || '0x' + '0'.repeat(40)); }
  return (f.tron ? J.tron : J).kod + E.AbiCoder.defaultAbiCoder().encode(tip, v).slice(2);
};
const arayuz = () => new E.Interface(['function name() view returns (string)', 'function symbol() view returns (string)', 'function totalSupply() view returns (uint256)', 'function balanceOf(address) view returns (uint256)', 'function contractURI() view returns (string)']);
async function kontrol(A, adr, f) {          // ağdaki token, formdakiyle aynı mı
  const I = arayuz(), oku = async (n, ...a) => {
    const d = I.encodeFunctionData(n, a);
    let c;
    if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + f.sahip.slice(2), contract_address: '41' + adr.slice(2), data: d.slice(2) }); c = '0x' + (r.constant_result?.[0] || ''); }
    else c = await rpc(A, 'eth_call', { to: adr, data: d }, 'latest');
    return I.decodeFunctionResult(n, c)[0];
  };
  const [n, s, t, b, i] = await Promise.all([oku('name'), oku('symbol'), oku('totalSupply'), oku('balanceOf', f.sahip), oku('contractURI')]);
  // Süre bu arada dolmuş olabilir: iki addan biri beklenir
  return ((n === f.ad && s === f.sembol) || (!!f.sureli && n === f.sureli.ad && s === f.sureli.sembol)) && t === BigInt(f.birim) && b === BigInt(f.birim) && i === (f.bilgi || '');
}

/* ---------- Tron: adres çevirisi ve işlemin sayfada kurulması ---------- */
const ozet = b => E.sha256(E.sha256(b)).slice(2, 10);
const tGoster = a => { const x = '0x41' + a.slice(2).toLowerCase(); return E.encodeBase58(x + ozet(x)); };
const tCoz = a => {
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a || '')) throw hata('Tron cüzdanının adresi okunamadı.');
  const x = E.toBeHex(E.decodeBase58(a), 25);
  if (x.slice(2, 4) !== '41' || ozet(x.slice(0, 44)) !== x.slice(44)) throw hata('Tron cüzdanının adresi okunamadı.');
  return '0x' + x.slice(4, 44);
};
const goster = (A, a) => A.tron ? tGoster(a) : E.getAddress(a);
const hx = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const vi = n => { n = BigInt(n); let s = ''; do { let b = Number(n & 127n); n >>= 7n; s += (n ? b | 128 : b).toString(16).padStart(2, '0'); } while (n); return s; };
const say = (no, n) => BigInt(n) ? vi(no * 8) + vi(n) : '';
const byt = (no, h) => h.length ? vi(no * 8 + 2) + vi(h.length / 2) + h : '';
const yazi = (no, s) => byt(no, hx(new TextEncoder().encode(s || '')));
const TUR = { constructor: 1, function: 2, event: 3 }, DUR = { pure: 1, view: 2, nonpayable: 3, payable: 4 };
const buyuk = s => s[0].toUpperCase() + s.slice(1);
function tronIslem(f, blok, limit, simdi, son = simdi + 600000) {
  const abi = (f.kolay || f.deg || f.mint || f.tron ? kaynakSec(f).tron : K).abi.filter(x => TUR[x.type]), sahip = '41' + f.sahip.slice(2).toLowerCase(), kod = kurulum(f), p = x => say(1, x.indexed ? 1 : 0) + yazi(2, x.name) + yazi(3, x.type);
  const abiHex = abi.map(x => byt(1, say(1, x.anonymous ? 1 : 0) + yazi(3, x.name) + (x.inputs || []).map(i => byt(4, p(i))).join('') + (x.outputs || []).map(i => byt(5, p(i))).join('') + say(6, TUR[x.type]) + (x.stateMutability ? say(8, DUR[x.stateMutability]) : ''))).join('');
  const ad = kontratAdi(f), ref = blok.blockID.slice(16, 32), rb = BigInt(blok.block_header.raw_data.number).toString(16).padStart(16, '0').slice(12);
  const yeni = byt(1, sahip) + byt(3, abiHex) + byt(4, kod) + say(6, 100) + yazi(7, ad) + say(8, 10000000);
  const url = 'type.googleapis.com/protocol.CreateSmartContract';
  const ham = byt(1, rb) + byt(4, ref) + say(8, son) + byt(11, say(1, 30) + byt(2, yazi(1, url) + byt(2, byt(1, sahip) + byt(2, yeni)))) + say(14, simdi) + say(18, limit);
  const j = x => Object.fromEntries(Object.entries({ indexed: x.indexed || undefined, name: x.name || undefined, type: x.type }).filter(y => y[1] !== undefined));
  const txID = E.sha256('0x' + ham).slice(2);
  return { son, adres: '0x' + E.keccak256('0x' + txID + sahip).slice(26), tx: { visible: false, txID, raw_data_hex: ham, raw_data: {
    contract: [{ parameter: { value: { owner_address: sahip, new_contract: { bytecode: kod, consume_user_resource_percent: 100, name: ad, origin_address: sahip, origin_energy_limit: 10000000,
      abi: { entrys: abi.map(x => ({ ...(x.anonymous ? { anonymous: true } : {}), ...(x.name ? { name: x.name } : {}), ...(x.inputs?.length ? { inputs: x.inputs.map(j) } : {}), ...(x.outputs?.length ? { outputs: x.outputs.map(j) } : {}), type: buyuk(x.type), ...(x.stateMutability ? { stateMutability: buyuk(x.stateMutability) } : {}) })) } } }, type_url: url }, type: 'CreateSmartContract' }],
    ref_block_bytes: rb, ref_block_hash: ref, expiration: son, fee_limit: limit, timestamp: simdi } } };
}

/* ---------- Tron: adresin başını ve sonunu seçme ---------- */
// Tron'da token adresi kurulum işleminden hesaplanır: işlemin zaman bilgisi değiştirilerek istenen harfler çıkana kadar cihazda aranır
const A58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', deger58 = s => [...s].reduce((t, c) => t * 58n + BigInt(A58.indexOf(c)), 0n);
function adresHesap(bas, son) {                // { hata } ya da { alt, ust, deneme }
  const kotu = [...bas + son].find(c => !A58.includes(c));
  if (kotu) return { hata: /[0OIl]/.test(kotu) ? `Tron adreslerinde "${kotu}" harfi hiç yoktur (0, O, I ve l kullanılmaz).` : `"${kotu}" bir adreste bulunamaz. Yalnızca İngilizce harf ve rakam yaz.` };
  if (bas.length + son.length > 33) return { hata: 'Bu kadar harf bir adrese sığmaz.' };
  const EN = 0x41n << 192n, TAM = 1n << 192n; let alt = EN, ust = EN + TAM - 1n;
  if (bas) { const u = 58n ** BigInt(33 - bas.length), v = deger58('T' + bas) * u; alt = v > alt ? v : alt; ust = v + u - 1n < ust ? v + u - 1n : ust; if (alt > ust) { const B = bas[0].toUpperCase() + bas.slice(1); return { hata: `Adres "T${bas}" ile başlayamaz` + (B !== bas && !adresHesap(B, '').hata ? `: T'den sonraki ilk harf büyük olmalı, örnek T${B}.` : /^[1-8]/.test(bas) ? ": T'den sonra büyük harf ya da 9 gelebilir." : '. Başka bir başlangıç yaz.') }; } }
  return { alt, ust, deneme: Number(TAM) / Number(ust - alt + 1n) * 58 ** son.length };
}
const ARAMASINIR = 6600000;                    // işlem 2 saat geçerli; imza ve gönderime 10 dakika kalsın
const isciSay = () => Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
const kabaSure = n => { const s = n / (60000 * isciSay()); return s < 45 ? 'saniyeler' : s < 2700 ? `yaklaşık ${Math.max(1, Math.round(s / 60))} dakika` : s < 129600 ? `yaklaşık ${Math.round(s / 3600)} saat` : 'günlerce'; };
function adresKutu(sonra) {                    // forma iki isteğe bağlı kutu ekler; yalnızca Tron'da görünür
  const kut = (id, ad, orn) => el('div', {}, el('label', { htmlFor: id, textContent: ad }), el('input', { id, autocomplete: 'off', spellcheck: false, autocapitalize: 'off', maxLength: 20, placeholder: orn }));
  const k = el('div', { hidden: true }, el('div', { className: 'iki' }, kut('abas', "Adres başı, T'den sonra (isteğe bağlı)", 'Boş kalabilir'), kut('ason', 'Adres sonu (isteğe bağlı)', 'Boş kalabilir'))), not = el('p', { className: 's', textContent: '' });
  k.firstChild.style.gridTemplateColumns = 'repeat(auto-fit,minmax(200px,1fr))'; k.append(not); sonra.after(k);
  const [b, s] = k.querySelectorAll('input'), oku = () => ({ bas: b.value.trim(), son: s.value.trim() });
  const ciz = () => { const { bas, son } = oku(); if (!bas && !son) { not.textContent = ''; return; } const h = adresHesap(bas, son); not.textContent = h.hata || `Adres: T${bas}…${son}. Arama ${kabaSure(h.deneme)} sürer, ek ücreti yok.${h.deneme / (60000 * isciSay()) > ARAMASINIR / 1000 ? ' Arama en çok 110 dakika sürebilir, bulunamayabilir. Daha az harf yaz.' : ''}`; };
  b.oninput = s.oninput = ciz;
  return { goster: v => { k.hidden = !v; }, sil: () => { b.value = s.value = ''; ciz(); }, oku: () => { if (k.hidden) return null; const o = oku(); if (!o.bas && !o.son) return null; const h = adresHesap(o.bas, o.son); if (h.hata) { (o.bas ? b : s).focus(); throw hata(h.hata); } return { ...o, ...h }; } };
}
async function adresAra(f, blok, limit, simdi, ist, yaz) {
  if (!ist) return tronIslem(f, blok, limit, simdi);
  const son = simdi + 7200000, ilk = tronIslem(f, blok, limit, simdi, son), ek = say(14, simdi) + say(18, limit), ham = ilk.tx.raw_data_hex; if (!ham.endsWith(ek)) throw hata('Adres araması başlatılamadı. Adres kutularını boşaltıp yeniden dene.');
  const hx21 = v => (v >> 32n).toString(16).padStart(42, '0'), N = isciSay(), isciler = [], sayac = Array(N).fill(0), t0 = Date.now(), dur = el('button', { type: 'button', textContent: 'Aramayı bırak' }), m = el('div'), b = el('span', { textContent: `Adres aranıyor: T${ist.bas}…${ist.son}` });
  const ciz = () => { const s = Math.round((Date.now() - t0) / 1000); m.textContent = `${sayac.reduce((x, y) => x + y, 0).toLocaleString('tr-TR')} deneme, ${s} saniye. Bulununca cüzdanın açılır.`; }; ciz(); yaz([b, m, el('div', { className: 'r' }, dur)]); let sure;
  try {
    return await new Promise((tamam, olmaz) => {
      sure = setTimeout(() => olmaz(hata('Adres 110 dakikada bulunamadı. Daha az harf yazıp yeniden dene. Token oluşturulmadı.')), Math.max(0, simdi + ARAMASINIR - Date.now()));
      dur.onclick = () => olmaz(hata('Adres araması durduruldu. Token oluşturulmadı.'));
      for (let i = 0; i < N; i++) {
        const w = new Worker(new URL('adres-ara.js?v=1', document.baseURI)); isciler.push(w); w.onerror = () => olmaz(hata('Adres araması bu tarayıcıda çalışmadı. Adres kutularını boşaltıp yeniden dene.'));
        w.onmessage = ({ data }) => {
          if (data.n) { sayac[i] = data.n; ciz(); return; }
          const t = tronIslem(f, blok, data.limit, data.zaman, son), a = tGoster(t.adres); if (a.startsWith('T' + ist.bas) && a.endsWith(ist.son)) tamam(t);
        };
        w.postMessage({ on: ham.slice(0, -ek.length), zaman: simdi, limit: limit + i, sahip: '41' + f.sahip.slice(2).toLowerCase(), alt: ist.bas ? hx21(ist.alt) : '', ust: ist.bas ? hx21(ist.ust) : '', son: ist.son, adim: N });
      }
    });
  } finally { clearTimeout(sure); for (const w of isciler) w.terminate(); }
}

/* ---------- cüzdan ---------- */
const evmler = new Map();
addEventListener('eip6963:announceProvider', e => { if (e.detail?.info?.rdns) evmler.set(e.detail.info.rdns, e.detail); });
dispatchEvent(new Event('eip6963:requestProvider'));
// Birden çok EVM cüzdanı varsa hangisinin kullanılacağını kullanıcı seçer; seçim bu tarayıcıda saklanır
const CUZYER = 'tp-evm-cuzdan', cuzSecili = () => { try { return localStorage.getItem(CUZYER) || ''; } catch { return ''; } };
const evmSecili = () => evmler.get(cuzSecili()) || (evmler.size === 1 ? [...evmler.values()][0] : null);
const evmBul = () => evmSecili()?.provider || (evmler.size ? null : window.ethereum || window.tpCuzdan?.evm());
const evmAdi = () => evmSecili()?.info.name || (evmler.size ? '' : window.ethereum ? 'Tarayıcı cüzdanı' : window.tpCuzdan?.evm() ? window.tpCuzdan.ad('evm') : '');
function evmSec() {                          // seçilen cüzdanın adı; vazgeçilirse 4001
  return new Promise((tamam, olmaz) => {
    document.getElementById('cuzSec')?.remove();
    const w = el('dialog', { id: 'cuzSec' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }); let secildi = false;
    const d = [...evmler.values()].map(x => { const b = el('button', { type: 'button' }, ...(/^data:image\//.test(x.info.icon || '') ? [el('img', { src: x.info.icon, alt: '' })] : []), String(x.info.name).slice(0, 40)); b.onclick = () => { try { localStorage.setItem(CUZYER, x.info.rdns); } catch { } secildi = true; w.remove(); tamam(x.info.name); }; return b; });
    v.onclick = () => w.close(); w.onclose = () => { w.remove(); if (!secildi) olmaz(Object.assign(new Error('Cüzdan seçilmedi.'), { code: 4001 })); };
    w.append(el('h2', { textContent: 'Hangi cüzdanla bağlanılsın?' }), el('div', {}, ...d, v)); document.body.append(w); w.showModal();
  });
}
// Sayfaya kendini ekleyen Tron cüzdanı. TronLink yoksa Trust Wallet: eklenti trustwallet.tronLink, telefon uygulaması trustwallet.tron olarak gelir
const tronIc = () => window.tronLink || (window.tronWeb ? { tronWeb: window.tronWeb } : null) || window.trustwallet?.tronLink || window.trustwallet?.tron || null;
// MetaMask Tron'u ayrı bir yoldan açar (metamask-tron.js). İşlemi panel kurar ve gönderir, MetaMask yalnızca imzalar
const mmVar = () => [...evmler.keys()].some(x => /^io\.metamask/.test(x));
let mmA = null, mmYuk = null, mmDenensin = false;
const mmAc = () => mmYuk ||= (async () => {
  const ad = '@tronweb3/tronwallet-adapter-metamask-tron';
  if (!window[ad]) await new Promise((t, o) => { const s = el('script', { src: 'metamask-tron.js?v=1' }); s.onload = t; s.onerror = () => o(hata('MetaMask bağlantı dosyası yüklenemedi, internetini kontrol et.')); document.head.append(s); });
  return mmA = new window[ad].MetaMaskAdapter({ openAppWithDeeplink: false, openUrlWhenWalletNotFound: false });
})().catch(e => { mmYuk = null; throw e; });
const MMYOK = 'MetaMask, Tron\'da kontrat kurmayı henüz desteklemiyor. Bu adım için TronLink kullan.';
const mmHata = e => /not supported/i.test(e?.message || '') ? hata(MMYOK + ' Hiçbir işlem gönderilmedi.') : /reject|denied|cancel|declin/i.test(e?.message || '') ? Object.assign(new Error('Reddedildi'), { code: 4001 }) : /already pending|already processing/i.test(e?.message || '') ? Object.assign(new Error(), { code: -32002 }) : e?.bizim ? e : hata('MetaMask: ' + String(e?.message || e || 'yanıt vermedi').slice(0, 160));
const mm = {
  tronWeb: { get defaultAddress() { return { base58: mmA?.connected && mmA.address || false }; }, trx: { sign: async tx => {
    const s = tx.raw_data?.contract?.[0]?.parameter?.value?.owner_address, a = mmA?.address;
    if (!a || !s || tGoster('0x' + s.slice(2)) !== a) throw hata('MetaMask\'ta seçili Tron hesabı değişti. Doğru hesabı seçip yeniden dene. Hiçbir işlem yapılmadı.');
    try { return await mmA.signTransaction(tx); } catch (e) { throw mmHata(e); }
  } } },
  baglan: async A => {
    await mmAc(); try { if (!mmA.connected) await mmA.connect(); if (mmA.connected && mmA.address) await mmA.switchChain('0x' + A.id.toString(16)); } catch (e) { throw mmHata(e); }
    if (!mmA.address) throw hata('MetaMask Tron hesabı vermedi. MetaMask\'ı güncelle, bağlantı penceresinde Tron hesabı olan bir hesap seç. Yalnızca özel anahtarla eklenen hesaplarda Tron olmaz.');
  },
  request: async () => { throw Object.assign(new Error('Desteklenmiyor'), { code: 4200 }); }
};
// Birden çok Tron cüzdanı varsa hangisinin kullanılacağını kullanıcı seçer; seçim bu tarayıcıda saklanır
const TCUZYER = 'tp-tron-cuzdan', tronSecim = () => { try { return localStorage.getItem(TCUZYER) || ''; } catch { return ''; } };
const tronSay = () => (tronIc() ? 1 : 0) + (mmVar() ? 1 : 0);
const tronCuzdan = () => mmVar() && tronSecim() === 'mm' ? mm : tronIc() || window.tpCuzdan?.tron() || (mmVar() ? mm : null);
function tronSec() {                         // vazgeçilirse 4001
  return new Promise((tamam, olmaz) => {
    document.getElementById('cuzSec')?.remove(); let secildi = false;
    const w = el('dialog', { id: 'cuzSec' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), ic = tronIc();
    const d = [[ic && 'ic', ic && tronTrust(ic) ? 'Trust Wallet' : 'TronLink'], [mmVar() && 'mm', 'MetaMask']].filter(x => x[0]).map(([k, ad]) => { const b = el('button', { type: 'button', textContent: ad }); b.onclick = () => { try { localStorage.setItem(TCUZYER, k); } catch { } secildi = true; w.remove(); tamam(ad); }; return b; });
    v.onclick = () => w.close(); w.onclose = () => { w.remove(); if (!secildi) olmaz(Object.assign(new Error('Cüzdan seçilmedi.'), { code: 4001 })); };
    w.append(el('h2', { textContent: 'Tron için hangi cüzdan?' }), el('div', {}, ...d, v)); document.body.append(w); w.showModal();
  });
}
// Kolay Üret ve Eğrili Lansman'da hangi Tron cüzdanının kullanılacağını gösteren satır; tek cüzdan varsa görünmez
function tronSatir() {
  const y = el('span'), b = el('button', { type: 'button', textContent: 'Değiştir' }), s = el('div', { className: 'r', hidden: true }, y, b); y.style.alignSelf = 'center';
  b.onclick = () => tronSec().then(ciz, () => {});
  const ciz = () => { s.hidden = !AG[agAnahtar()]?.tron || tronSay() < 2; const m = 'Tron cüzdanı: ' + tronAdi(); if (y.textContent !== m) y.textContent = m; };
  setInterval(ciz, 700); return s;
}
// Trust Wallet eklentisi window.tronLink'i kendi üstüne alır; adı o yüzden sunucusundan da anlaşılır
const tronTrust = w => { const t = window.trustwallet; return !!t && (w === t.tronLink || w === t.tron || (!!w.tronWeb && w.tronWeb === t.tronLink?.tronWeb) || /twnodes\.com/.test(w.tronWeb?.fullNode?.host || '')); };
const tronAdi = () => { const w = tronCuzdan(); return !w ? '' : w === mm ? 'MetaMask' : w === window.tpCuzdan?.tron() ? window.tpCuzdan.ad('tron') : tronTrust(w) ? 'Trust Wallet' : 'TronLink'; };
const tronBul = () => tronCuzdan()?.tronWeb || window.tronWeb;
const telefon = /Android|iPhone|iPad/i.test(navigator.userAgent);
async function bagla(A) {
  // Tarayıcıda cüzdan yoksa telefondaki cüzdan uygulamasına bağlanılır
  if (A.tron ? !tronCuzdan() || tronCuzdan() === window.tpCuzdan?.tron() : !evmler.size && !window.ethereum) await window.tpCuzdan?.hazirla(A);
  if (A.tron) {
    if (tronSay() > 1 && !tronSecim()) await tronSec();
    const w = tronCuzdan();
    if (!w) throw hata(window.trustwallet ? 'Trust Wallet bulundu ama bu eklenti sitelere Tron bağlantısı açmıyor. Bilgisayarda TronLink kullan ya da bu sayfayı telefonda Trust Wallet uygulamasının içindeki tarayıcıdan aç.' : telefon ? 'Tron cüzdanı bulunamadı. Bu sayfayı TronLink, MetaMask ya da Trust Wallet uygulamasının içindeki tarayıcıdan aç.' : 'Tron cüzdanı bulunamadı. TronLink, MetaMask ya da Trust Wallet eklentisini kur, sonra sayfayı yenile.');
    if (w === mm) await mm.baglan(A); else try { const y = await w.request?.({ method: 'tron_requestAccounts' }); if (y?.code === 4001) throw y; if (y?.code === 4000) throw Object.assign(new Error(), { code: -32002 }); } catch (e) { if (e?.code === 4001 || e?.code === -32002) throw e; }
    for (let n = 0; n < 20 && !tronBul()?.defaultAddress?.base58; n++) await bek(150);
    const a = tronBul()?.defaultAddress?.base58;
    if (!a) throw hata('Tron cüzdanın kilitli ya da bağlanmadı. Kilidini açıp yeniden dene.');
    return { adr: tCoz(a) };
  }
  if (!evmSecili() && evmler.size > 1) await evmSec();
  const p = evmBul();
  if (!p) throw hata(telefon ? 'Cüzdan bulunamadı. Bu sayfayı MetaMask ya da Trust Wallet uygulamasının içindeki tarayıcıdan aç.' : 'Cüzdan bulunamadı. MetaMask ya da Trust Wallet eklentisini kur, sonra sayfayı yenile.');
  const adr = (await p.request({ method: 'eth_requestAccounts' }))?.[0];
  if (!adr) throw hata('Cüzdan hesap vermedi. Kilidini açıp yeniden dene.');
  const cid = '0x' + A.id.toString(16), agaGec = async () => {
  const hangi = async () => Number(await p.request({ method: 'eth_chainId' }));
  if (await hangi() !== A.id) {
    try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: cid }] }); }
    catch (e) {
      if (e?.code === 4001) throw e;
      await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: cid, chainName: A.ad, nativeCurrency: { name: A.para, symbol: A.para, decimals: 18 }, rpcUrls: A.rpc, blockExplorerUrls: [A.ex] }] });
    }
    for (let n = 0; n < 10 && await hangi() !== A.id; n++) await bek(300);
    if (await hangi() !== A.id) throw hata(`Cüzdan ${A.ad} ağına geçmedi. Cüzdanında ağı elle seçip yeniden dene.`);
  }
  };
  await agaGec();
  // Cüzdan bu hesabın iznini unuttuysa (4100) işlem hiç gönderilmemiştir: izin yenilenir ve aynı istek bir kez daha yapılır
  const izinli = { request: async q => {
    try { return await p.request(q); } catch (e) {
      if (e?.code !== 4100 || !/^(eth_sendTransaction|wallet_watchAsset)$/.test(q.method)) throw e;
      await p.request({ method: 'wallet_requestPermissions', params: [{ eth_accounts: {} }] });
      const h = (await p.request({ method: 'eth_accounts' })) || [];
      if (!h.some(x => x.toLowerCase() === adr.toLowerCase())) throw hata(`Cüzdanda ${adr.slice(0, 6)}…${adr.slice(-4)} hesabını seçip yeniden dene.`);
      await agaGec(); return p.request(q);
    }
  } };
  return { adr: adr.toLowerCase(), p: izinli };
}

/* ---------- ücret ---------- */
// Ücreti panel ağdan okuyup cüzdana verir: cüzdanın kendi önerisi deneme ağlarında gerçeğin çok üstünde olabiliyor
async function evmUcret(A) {
  const GWEI = 10n ** 9n, [bl, on, gc] = await Promise.all([rpc(A, 'eth_getBlockByNumber', 'latest', false), rpc(A, 'eth_maxPriorityFeePerGas').catch(() => '0x0'), rpc(A, 'eth_feeHistory', '0xa', 'latest', [50]).catch(() => null)]);
  if (!bl?.baseFeePerGas) { const g = BigInt(await rpc(A, 'eth_gasPrice')) * 11n / 10n; return { tavan: g, alan: { gasPrice: '0x' + g.toString(16) } }; }
  const taban = BigInt(bl.baseFeePerGas), odul = (gc?.reward || []).map(r => BigInt(r[0])).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), orta = odul.length ? odul[odul.length >> 1] : 0n;
  const enAz = A.id === 1 || A.id === 11155111 ? GWEI / 100n : GWEI / 1000n, uc = [BigInt(on), orta, enAz].reduce((a, b) => (a > b ? a : b)), tavan = taban * 2n + uc;
  return { tavan, alan: { maxFeePerGas: '0x' + tavan.toString(16), maxPriorityFeePerGas: '0x' + uc.toString(16) } };
}
// Cüzdanda duran enerji (kiralanmış ya da stake edilmiş): ağ önce bunu harcar, yetmezse TRX yakar
const enerji = async (A, adr) => { try { const r = await istek(A, '/wallet/getaccountresource', { address: '41' + adr.slice(2).toLowerCase() }); return BigInt(Math.max(0, (r.EnergyLimit || 0) - (r.EnergyUsed || 0))); } catch { return 0n; } };
const KIM = '0x000000000000000000000000000000000000dead';
async function ucret(A, f) {
  const veri = kurulum(f);
  if (A.tron) {
    const [r, c, var_] = await Promise.all([istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + f.sahip.slice(2), data: veri, call_value: 0 }), istek(A, '/wallet/getchainparameters', {}), enerji(A, f.sahip)]);
    if (!r.result?.result || !r.energy_used) throw hata('Tron ağı deneme kurulumunu kabul etmedi, token oluşturulmadı.');
    const g = k => c.chainParameter.find(x => x.key === k)?.value, birim = BigInt(g('getEnergyFee') || 100), e = BigInt(r.energy_used) * birim, eksi = x => (x > var_ * birim ? x - var_ * birim : 0n);
    const bayt = BigInt(veri.length / 2 + 1600) * BigInt(g('getTransactionFee') || 1000);
    return { tutar: eksi(e) + bayt, limit: Number(e * 13n / 10n), ust: eksi(e * 13n / 10n) + bayt, hane: 6 };
  }
  let gaz; const tx = { from: f.sahip, data: '0x' + veri };
  try { gaz = BigInt(await rpc(A, 'eth_estimateGas', tx)); } catch (e) { if (!e.rpc) throw e; if (/insufficient/i.test(e.message)) gaz = BigInt(await rpc(A, 'eth_estimateGas', { ...tx, from: KIM })); else throw hata('Ağ deneme kurulumunu kabul etmedi, token oluşturulmadı. Neden: ' + e.message); }
  const f_ = await evmUcret(A), fiyat = f_.tavan, sinir = gaz * 12n / 10n; let l1 = 0n;
  // Base, ağ ücretine ek olarak Ethereum'a yazılan veri için de ücret keser
  if (A.id === 8453 || A.id === 84532) l1 = BigInt(await rpc(A, 'eth_call', { to: '0x420000000000000000000000000000000000000F', data: new E.Interface(['function getL1Fee(bytes) view returns (uint256)']).encodeFunctionData('getL1Fee', ['0x' + veri]) }, 'latest'));
  return { tutar: gaz * fiyat + l1, ust: sinir * fiyat + l1 * 13n / 10n, gaz: sinir, alan: f_.alan, hane: 18 };
}
const sayiYaz = (v, h) => { const n = Number(v) / 10 ** h; return n.toLocaleString('tr-TR', { maximumSignificantDigits: 3 }); };
const kurlar = {}, KURAD = { ETHUSDT: 'ethereum', BNBUSDT: 'binancecoin', TRXUSDT: 'tron' };
const kur = async A => {       // üç ayrı fiyat sitesi: biri yanıt vermezse lansman fiyat yüzünden durmasın
  if (!A.kur) return 0; if (kurlar[A.kur]) return kurlar[A.kur];
  for (const [u, al] of [['https://data-api.binance.vision/api/v3/ticker/price?symbol=' + A.kur, j => j.price], ['https://api.coinbase.com/v2/prices/' + A.kur.replace('USDT', '-USD') + '/spot', j => j.data.amount], ['https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&ids=' + KURAD[A.kur], j => j[KURAD[A.kur]].usd]])
    try { const n = Number(al(await (await fetch(u, { signal: AbortSignal.timeout(8000) })).json())); if (n > 0) return kurlar[A.kur] = n; } catch { }
  return 0;
};

/* ---------- kayıt: sayfa kapansa da yarım kalan üretim kaybolmaz ---------- */
const YER = 'kolay-uret';
const liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0 && kaldirildi(k.ag, k.adr)) return true; if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YER, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } };
// Cüzdan açılmadan önce bakılır: depo doluysa üretim kaydı tutulamaz
const depoVar = () => { try { localStorage.setItem('tp-depo', 'x'.repeat(60000)); return true; } catch { return false; } finally { try { localStorage.removeItem('tp-depo'); } catch { } } };
const DEPODOLU = 'Tarayıcının kayıt alanı dolu ya da kapalı, üretim kaydı tutulamıyor. Kayıtlı logoyu kaldırıp yeniden dene. Token oluşturulmadı.';

/* ---------- logo ve bilgiler: IPFS (Pinata), panelin IPFS düğmesiyle aynı kayıt ---------- */
const PIN = 'tp:pin', b64 = b => btoa(String.fromCharCode(...b)), coz64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pinVar = () => { try { return !!localStorage.getItem(PIN); } catch { return false; } };
// Kutudaki yazı JWT değilse kullanılmaz: kayıtlı anahtar varsa o geçerlidir, yoksa ne yapıştırılacağı söylenir
const T_jwt = g => {
  const t = g.value.trim(); if (!t || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t)) return t;
  g.value = ''; if (pinVar()) return '';
  throw hata('Bu bir Pinata JWT değil. Pinata\'da "JWT" yazan, içinde iki nokta olan uzun metni yapıştır. Token oluşturulmadı.', { pin: true });
};
async function pinOku() {
  try {
    const f = JSON.parse(localStorage.getItem(PIN)), t = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: coz64(f.iv) }, window.__tpLocalKey, coz64(f.ct)));
    return t.startsWith('"') ? JSON.parse(t) : t.trim();
  } catch { throw hata('Kayıtlı Pinata anahtarı açılamadı. Yeniden yapıştır.', { pin: true }); }
}
async function pinYaz(j) {
  if (!window.__tpLocalKey) return;
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, window.__tpLocalKey, new TextEncoder().encode(JSON.stringify(j))));
  try { localStorage.setItem(PIN, JSON.stringify({ iv: b64(iv), ct: b64(ct) })); } catch { }
}
async function pinle(j, dosya, ad) {
  const g = new FormData(); g.append('file', dosya, ad); let y;
  try { y = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', { method: 'POST', headers: { Authorization: 'Bearer ' + j }, body: g }); } catch { throw hata('Logo yüklenemedi, internetini kontrol et. Token oluşturulmadı.'); }
  if (y.status === 401 || y.status === 403) throw hata('Pinata anahtarı kabul edilmedi. Yeni anahtarı yapıştırıp yeniden dene. Token oluşturulmadı.', { pin: true });
  const h = y.ok && (await y.json()).IpfsHash;
  if (!/^[A-Za-z0-9]{40,80}$/.test(h || '')) throw hata('Logo yüklenemedi. Biraz sonra yeniden dene. Token oluşturulmadı.');
  window.tpLogo?.yeni(h, dosya);
  return h;
}
let sonYuk = null;                           // aynı bilgiler ikinci denemede yeniden yüklenmez
async function bilgiYukle(f, m) {
  const im = JSON.stringify([f.ad, f.sembol, m.aciklama, m.bag, m.logo && [m.logo.name, m.logo.size, m.logo.lastModified]]);
  if (sonYuk?.im === im) return sonYuk;
  const j = m.anahtar || await pinOku();
  const logo = m.logo && await pinle(j, m.logo, 'logo.' + (m.logo.type === 'image/png' ? 'png' : 'jpg'));
  if (m.anahtar) { await pinYaz(m.anahtar); $('pi').value = ''; $('pk').hidden = true; }
  const b = { name: f.ad, symbol: f.sembol, ...(m.aciklama ? { description: m.aciklama } : {}), ...(logo ? { image: 'ipfs://' + logo } : {}), ...(m.bag.site ? { external_link: m.bag.site } : {}), ...(m.bag.x || m.bag.tg ? { links: { ...(m.bag.x ? { x: m.bag.x } : {}), ...(m.bag.tg ? { telegram: m.bag.tg } : {}) } } : {}) };
  const h = await pinle(j, new Blob([JSON.stringify(b)], { type: 'application/json' }), f.sembol.replace(/[^\w-]/g, '_') + '.json');
  return sonYuk = { im, bilgi: 'ipfs://' + h, logo: logo ? GECIT + logo : '' };
}

/* ---------- sonucu bekleme ---------- */
const tronSonuc = i => i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS') ? 'olmadi' : 'tamam';
// Token adresinde kod var mı: geride kalmış tek sunucuya güvenilmez, hepsine birkaç kez sorulur. null: yanıt alınamadı
async function kodVar(A, adr) {
  let yanit = false;
  for (let m = 0; m < 5; m++) {
    if (m) await bek(3000); yanit = false;
    for (const u of A.rpc) try { const j = await sor(u, '', { jsonrpc: '2.0', id: 1, method: 'eth_getCode', params: [adr, 'latest'] }); if (typeof j.result === 'string') { yanit = true; if (j.result.length > 2) return true; } } catch { }
  }
  return yanit ? false : null;
}
// Numarası ağda hiç görünmeyen işlem cüzdanda değiştirilmiş olabilir: token, gönderimden sonraki sıra numaralarının adreslerinde aranır
async function adresBul(A, k, simdi) {
  if (k.once === undefined) return '';
  if (ozelMi(k.f)) try { await ozelYukle(k.f); } catch { throw hata('Gerekli dosyalar yüklenemedi.', { ag: true }); }
  for (let s = k.once; s < Math.min(simdi, k.once + 20); s++) {
    const a = E.getCreateAddress({ from: k.f.sahip, nonce: s }).toLowerCase(); if (liste().some(x => x.no !== k.no && x.ag === k.ag && x.adr === a)) continue;
    const kod = (await rpc(A, 'eth_getCode', a, 'latest')).slice(2).toLowerCase(); if (!kod || !kodTutar(kaynakSec(k.f).kod, kod)) continue;
    const I = arayuz(); if (k.f.deg || k.f.sureli || I.decodeFunctionResult('name', await rpc(A, 'eth_call', { to: a, data: I.encodeFunctionData('name') }, 'latest'))[0] === k.f.ad) return a;
  }
  return '';
}
async function bekle(k, yaz) {               // 'tamam' | 'olmadi' | 'belirsiz'
  const A = AG[k.ag];
  for (let n = 0; n < 260; n++) {
    try {
      if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash });
        if (i.id) return tronSonuc(i);
        const b = await istek(A, '/walletsolidity/getnowblock', {});
        if (b.block_header?.raw_data?.timestamp > k.son + 60000) { const s = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash }); return s.id ? tronSonuc(s) : 'olmadi'; }
        if (n % 5 === 4 && k.imzali) istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => {});
      } else {
        const r = await rpc(A, 'eth_getTransactionReceipt', k.hash);
        if (r) { if (r.contractAddress) k.adr = r.contractAddress.toLowerCase(); return BigInt(r.status) === 1n && k.adr ? 'tamam' : 'olmadi'; }
        const eski = Date.now() - parseInt(k.no) > 86400000;   // bir gündür ağda görünmeyen işlem düşmüştür
        if (k.nonce === undefined) { const t = await rpc(A, 'eth_getTransactionByHash', k.hash); if (t) { k.nonce = Number(t.nonce); k.adr = E.getCreateAddress({ from: k.f.sahip, nonce: k.nonce }).toLowerCase(); kaydet(k); }
          else if (n >= 200 || (eski && n > 2)) {
            const simdi = Number(await rpc(A, 'eth_getTransactionCount', k.f.sahip, 'latest')), a = await adresBul(A, k, simdi);
            if (a) { k.adr = a; return 'tamam'; } if (eski || simdi > k.once) return 'olmadi';
          } }
        // Cüzdanda hızlandırılan işlemin numarası değişir ama token adresi aynı kalır
        else if (n > 2 && Number(await rpc(A, 'eth_getTransactionCount', k.f.sahip, 'latest')) > k.nonce) {
          await bek(4000);
          if (await rpc(A, 'eth_getTransactionReceipt', k.hash)) continue;
          const v = await kodVar(A, k.adr); if (v !== null) return v ? 'tamam' : 'olmadi';
        }
        else if (eski && n > 2 && !await rpc(A, 'eth_getTransactionByHash', k.hash)) return 'olmadi';
      }
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (n === 10) yaz('Ağ biraz yavaş, bekleniyor. Sayfayı kapatırsan da kaybolmaz, buradan devam eder.');
    await bek(3000);
  }
  return 'belirsiz';
}
const dogrula = () => window.tpDogrula?.tara();   // kaynak kodunu yayınlar, dogrula.js

/* ---------- ekran ---------- */
const MINTNOT = 'Yalnızca tokenı kuran cüzdan yeni token basabilir, yetkiyi istediğin an kalıcı kapatabilirsin. Açık kaldıkça token sayfasında alıcılara yazılır, güvenlik tarayıcıları ve borsa siteleri tokenı riskli gösterebilir.';
const kutu = document.createElement('section'); kutu.id = 'kolayUret'; kutu.hidden = true; kutu.setAttribute('aria-label', 'Kolay Üret');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>
:host{display:block;min-width:0}:host([hidden]){display:none!important}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
.k{background:light-dark(#fff,#0f1b3d);color:light-dark(#0b1f4b,#e8ecf7);border:1px solid light-dark(#d8deeb,#22305a);border-radius:16px;padding:24px;font:16px/1.5 "Red Hat Text",system-ui,sans-serif;margin-bottom:16px}
h2{margin:0 0 4px;font:700 26px/1.2 "Red Hat Display",system-ui,sans-serif}h3{margin:0 0 8px;font:700 18px "Red Hat Display",system-ui,sans-serif}p{margin:6px 0}.s{color:light-dark(#5a6788,#9aa6c6);font-size:14px}
label{display:block;font-weight:700;font-size:14px;margin:14px 0 4px}input{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
a{color:light-dark(#a30d45,#ff8ab4)}.b{color:inherit}.lo{display:flex;gap:12px;align-items:center}.lo img,.t img{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:none}.t img{vertical-align:middle;margin-right:10px}.iki{display:grid;grid-template-columns:2fr 1fr;gap:0 12px}button,.b{min-height:46px;font:inherit;font-weight:700;border-radius:10px;border:1px solid light-dark(#d0d8e8,#33457a);background:transparent;color:inherit;padding:9px 16px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#uret{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}button:disabled{opacity:.5;cursor:default}:focus-visible{outline:3px solid #e0115f;outline-offset:2px}
#gercek{display:inline-block;border-radius:6px;padding:2px 8px;font-size:13px;font-weight:700;background:#fde4ec;color:#a30d45}#gercek.t{background:#dff5ea;color:#0a6242}
#d{margin-top:14px;padding:12px 14px;border-radius:10px;background:light-dark(#eef1f9,#16234b);overflow-wrap:anywhere}#d.h{background:light-dark(#fde4ec,#3a1030)}.m{font:14px ui-monospace,Menlo,monospace;overflow-wrap:anywhere}
.r{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.t{border-top:1px solid light-dark(#d8deeb,#22305a);padding:14px 0}.t:first-of-type{border-top:0}details{margin-top:12px}summary{cursor:pointer;font-weight:700;font-size:14px;min-height:32px}
@media(max-width:520px){.iki{grid-template-columns:1fr}.k{padding:18px}}
.lg{margin-top:16px;padding:12px 14px;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:12px}.lgb{display:block;margin-bottom:8px}.lg .s{font-size:15px;color:inherit}.lg .r img{display:none}
.lg #lo{position:absolute;width:1px;height:1px;min-height:0;padding:0;border:0;opacity:0}.lg #loB{display:inline-flex;align-items:center;min-height:46px;margin:0;padding:8px 20px;border-radius:10px;background:#e0115f;color:#fff;font-size:17px;cursor:pointer}.lg #lo:focus-visible+#loB{outline:3px solid light-dark(#0b1f4b,#fff);outline-offset:3px}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2><p class="s">Bilgileri yaz, logonu seç, Kur'a bas, cüzdanında onayla. Arzın tamamı cüzdanına gelir.</p>
<form id="f" novalidate><div class="lg" id="rfk" hidden><label for="rf" style="margin-top:0">Referans token (isteğe bağlı)</label><div class="r" style="margin-top:0"><input id="rf" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="T ile başlayan token adresi" style="flex:1 1 260px;width:auto"><button type="button" id="rfB">Özelliklerini çek</button></div><p class="s" id="rfd" role="status">Arzı, ondalığı ve sonradan basılabilme ayarı aşağıya dolar. Ad, sembol ve logoyu sen girersin.</p></div>
<div class="iki"><div><label for="ad">Token adı</label><input id="ad" maxlength="50" autocomplete="off" placeholder="örnek: Mavi Token"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="MAVI"></div></div>
<label for="ar">Toplam arz</label><input id="ar" inputmode="numeric" autocomplete="off" value="1.000.000.000"><p class="s" id="arb"></p>
<label for="ac">Açıklama</label><input id="ac" maxlength="500" autocomplete="off" placeholder="Boş kalabilir">
<div class="lg"><b class="lgb">Logo</b><div class="lo"><img id="on2" alt="Seçtiğin logo" hidden><input id="lo" type="file" accept="image/*" aria-label="Logo seç"><label for="lo" id="loB">Logo seç</label></div>
<div id="pk" hidden><label for="pi">Pinata anahtarı (JWT, yalnızca ilk sefer)</label><input id="pi" type="text" name="pinata-jwt" autocomplete="off" spellcheck="false" data-1p-ignore data-lpignore="true" style="-webkit-text-security:disc"><p class="s">Logo ve bilgiler internette kalıcı dursun diye gerekir. <a href="https://app.pinata.cloud/developers/api-keys" target="_blank" rel="noopener">Pinata'dan ücretsiz al</a>. Bu tarayıcıda şifreli saklanır.</p></div></div>
<details><summary>Site, sosyal hesaplar ve ondalık</summary><label for="si">Web sitesi</label><input id="si" inputmode="url" autocomplete="off" placeholder="https://"><label for="xx">X (Twitter)</label><input id="xx" inputmode="url" autocomplete="off" placeholder="https://x.com/"><label for="tg">Telegram</label><input id="tg" inputmode="url" autocomplete="off" placeholder="https://t.me/"><label for="on">Ondalık (0 ile 18, genelde 18)</label><input id="on" inputmode="numeric" autocomplete="off" value="18"></details>
<label for="dg" style="display:flex;gap:10px;align-items:flex-start;margin-top:18px"><input id="dg" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>İsim sonradan değiştirilebilsin</span></label><p class="s" id="dgn" hidden>Adı ve sembolü yalnızca bu tokenı kuran cüzdan değiştirebilir, her değişiklik ağ ücreti ister ve zincirde görünür. İstediğin an kalıcı olarak kilitleyebilirsin. Token sayfasında alıcılara adın değişebildiği yazılır. TronScan ve cüzdanlar eski adı göstermeye devam edebilir.</p>
<label for="mn" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px"><input id="mn" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Sonradan basılabilsin (mint açık)</span></label><p class="s" id="mnn" hidden>${MINTNOT}</p>
<label for="sr" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px"><input id="sr" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Süreli isim (ad ve sembol sonra kendiliğinden değişsin)</span></label><div id="srn" hidden><label for="srs">Kaç saniye sonra değişsin?</label><input id="srs" inputmode="numeric" autocomplete="off" value="86400" maxlength="10"><p class="s" id="srt" role="status"></p><div class="iki"><div><label for="sra">Sonraki ad</label><input id="sra" maxlength="50" autocomplete="off" placeholder="örnek: Kırmızı Token"></div><div><label for="srb">Sonraki sembol</label><input id="srb" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="KIRMIZI"></div></div><p class="s">Süre, token ağda kurulunca başlar. Dolunca ad ve sembol birlikte değişir; onay ve ücret istemez. Yeni ad ve süre kurulduktan sonra değiştirilemez, bir kez olur. Token sayfasında alıcılara yazılır. Cüzdanlar ve tarayıcı siteleri eski adı göstermeye devam edebilir. "İsim sonradan değiştirilebilsin" ve "Sonradan basılabilsin" ile birlikte seçilemez.</p></div>
<label for="ko" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px"><input id="ko" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Kolaylıklar eklensin (satış, toplu gönderim, ücretsiz transfer...)</span></label><div id="kon" hidden><p class="s">Tokena şunlar eklenir: kontrattan doğrudan satış, içinde toplu gönderim, onaysız kullanım (permit), ağ ücretini başkasının ödediği transfer, tek işlemde ödeme, kontrata yanlışlıkla gelen parayı kurtarma, yardımcı yetkili. Hepsini kurduktan sonra listedeki "Kolaylıklar" düğmesinden kullanırsın, istemediğini hiç açmazsın. Kontrat büyüdüğü için kurulum ücreti birkaç kat artar, aşağıda yazar. "Süreli isim" ile birlikte seçilemez.</p><label for="bd" style="display:flex;gap:10px;align-items:flex-start;margin-top:10px"><input id="bd" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Logo, site ve açıklama sonradan değiştirilebilsin</span></label></div>
<button id="uret">Kur</button><p class="s" id="uc"></p></form><div id="d" role="status" hidden></div>
<p class="s"><span id="yet"></span> Logo cüzdanına "Cüzdanımda göster" ile gelir. Başkalarının cüzdanında ve borsa sitelerinde görünmesi o sitelere başvuruya bağlıdır.</p></div>
<div class="k" id="lk" hidden><h3>Buradan ürettiklerin</h3><div id="l"></div></div>`;
const $ = i => kok.getElementById(i);
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
ana.after(kutu);
const adk = adresKutu($('ad').closest('.iki'));
/* Logo bir kez seçilir, bu tarayıcıda saklanır; üç ekranda da kendiliğinden gelir */
const LOGOYER = 'tp-logo', logoOku = () => { try { return JSON.parse(localStorage.getItem(LOGOYER)); } catch { return null; } };
// Gezgin sitelerinin istediği ölçü (TronScan ve Etherscan ailesinin kendi rehberleri)
const logoOlcu = () => { const a = agAnahtar(); return !a ? null : AG[a].tron ? { site: 'TronScan', px: 100, ek: 'PNG ya da JPG, en çok 200 KB' } : { site: /^bsc/.test(a) ? 'BscScan' : /^base/.test(a) ? 'BaseScan' : 'Etherscan', px: 64, ek: 'PNG' }; };
const logoKural = () => { const o = logoOlcu(); return `Logo: istediğin resmi seç, panel kare yapar ve küçültür.${o ? ` ${o.site} ${o.px}×${o.px} ister (${o.ek}), onu da hazırlar.` : ''}`; };
// Seçilen resmi kare PNG yapar. Kareye yakınsa ortadan kırpar, uzunsa kesmez: kenarı resmin kendi köşe rengiyle doldurur
async function logoHazirla(d) {
  if (!/^image\//.test(d.type)) return d;
  let i; try { i = await createImageBitmap(d); } catch { return d; }
  const kisa = Math.min(i.width, i.height), uzun = Math.max(i.width, i.height);
  if (kisa === uzun && uzun <= 512 && d.size <= 153600 && /^image\/(png|jpeg)$/.test(d.type)) return d;
  const kirp = uzun <= kisa * 1.25, n = Math.min(256, kirp ? kisa : uzun), k = n / (kirp ? kisa : uzun), c = el('canvas', { width: n, height: n }), x = c.getContext('2d', { willReadFrequently: true });
  if (!kirp) { x.drawImage(i, 0, 0, 1, 1, 0, 0, 1, 1); const [r, g, b, a] = x.getImageData(0, 0, 1, 1).data; x.clearRect(0, 0, n, n); if (a > 250) { x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, n, n); } }
  x.imageSmoothingQuality = 'high'; x.drawImage(i, (n - i.width * k) / 2, (n - i.height * k) / 2, i.width * k, i.height * k);
  const b = await new Promise(r => c.toBlob(r, 'image/png')); return b ? new File([b], d.name.replace(/\.[^.]*$/, '') + '.png', { type: 'image/png', lastModified: d.lastModified }) : d;
}
const veriYap = d => new Promise(r => { const o = new FileReader(); o.onload = () => r(o.result); o.onerror = () => r(''); o.readAsDataURL(d); });
const logoSakla = async d => { const veri = await veriYap(d); try { if (veri) { localStorage.setItem(LOGOYER, JSON.stringify({ ad: d.name, zaman: d.lastModified, veri })); dispatchEvent(new Event('tp-logo')); } } catch { } };
async function logoBoy(d, px) {              // kareye sığdırır, kenarı saydam bırakır
  const i = await createImageBitmap(d), c = el('canvas', { width: px, height: px }), x = c.getContext('2d'), k = px / Math.max(i.width, i.height);
  x.imageSmoothingQuality = 'high'; x.drawImage(i, (px - i.width * k) / 2, (px - i.height * k) / 2, i.width * k, i.height * k);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
const logoIndir = async d => { const o = logoOlcu(); indir(`logo-${o.site.toLowerCase()}-${o.px}.png`, await logoBoy(d, o.px)); };
function logoBagla(g) {                      // g: dosya kutusu. "logosuz" onayı için true dönen denetim verir
  const yazi_ = el('span'), res = el('img', { alt: '' }), sil = el('button', { type: 'button', textContent: 'Kaldır' }), ind = el('button', { type: 'button' }), sat = el('div', { className: 'r', hidden: true }, res, yazi_, ind, sil), not = el('p', { className: 's' });
  res.style.cssText = 'width:44px;height:44px;border-radius:50%;object-fit:cover'; sat.style.alignItems = 'center'; (g.closest('.lo') || g).after(sat, not);
  let olcu = '';
  const notYaz = () => { const o = logoOlcu(), y = logoKural() + (g.files[0] ? olcu : ''); if (not.textContent !== y) not.textContent = y; ind.hidden = !o; if (o) ind.textContent = `${o.site} için ${o.px}×${o.px} indir`; };
  ind.onclick = () => logoIndir(g.files[0]).catch(() => { not.textContent = 'Logo çevrilemedi, dosya bozuk olabilir.'; }); setInterval(notYaz, 1000);
  let kuruluyor = false, sorulan = '';
  const ciz = () => { const l = logoOku(), d = g.files[0]; sat.hidden = !d; if (d) { yazi_.textContent = l && l.ad === d.name ? `${d.name} (kayıtlı, her tokenda kullanılır)` : d.name; res.src = l && l.ad === d.name ? l.veri : URL.createObjectURL(d); createImageBitmap(d).then(i => { if (g.files[0] !== d) return; olcu = ` Şu an: ${i.width}×${i.height}, ${Math.max(1, Math.round(d.size / 1024))} KB${i.width === i.height ? '.' : '. Kare değil.'}`; notYaz(); }).catch(() => { olcu = ' Seçtiğin dosya resim olarak açılamadı.'; notYaz(); }); } notYaz(); sorulan = ''; };
  const getir = () => {
    const l = logoOku(), t = new DataTransfer(); kuruluyor = true;
    try { if (l?.veri) { const [bas, ic] = l.veri.split(','); t.items.add(new File([Uint8Array.from(atob(ic), c => c.charCodeAt(0))], l.ad, { type: bas.slice(5, bas.indexOf(';')), lastModified: l.zaman })); } g.files = t.files; g.dispatchEvent(new Event('change')); } catch { }
    kuruluyor = false; ciz();
  };
  g.addEventListener('change', async () => {
    if (kuruluyor) return; let d = g.files[0]; if (!d) { getir(); return; }
    const y = await logoHazirla(d); if (g.files[0] !== d) return;
    if (y !== d) { const t = new DataTransfer(); t.items.add(y); g.files = t.files; d = y; } ciz();
    if (!/^image\/(png|jpeg)$/.test(d.type) || d.size > 1048576) return;
    await logoSakla(d); ciz();
  });
  sil.onclick = () => { try { localStorage.removeItem(LOGOYER); } catch { } dispatchEvent(new Event('tp-logo')); };
  addEventListener('tp-logo', getir); setTimeout(getir, 0);
  return token => { if (g.files[0] || sorulan === token) return true; sorulan = token; return false; };   // her token için bir kez sorar
}
let meta = null, mesgul = false, onayli = '', acikAg = '', ucNo = 0;
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const arzOku = s => { s = s.trim(); if (/^\d{1,3}([., ]\d{3})+$/.test(s)) s = s.replace(/[., ]/g, ''); return /^\d{1,30}$/.test(s) && BigInt(s) > 0n ? BigInt(s) : null; };
const okunus = n => { for (const [b, a] of [[10n ** 12n, 'trilyon'], [10n ** 9n, 'milyar'], [10n ** 6n, 'milyon'], [1000n, 'bin']]) if (n >= b) return Number(n * 100n / b) / 100 + ' ' + a; return String(n); };
const SURENOT = 'Süreyi saniye olarak yaz: 60 (1 dakika) ile 31536000 (1 yıl) arasında tam sayı.';
// Süreli isim alanlarını denetler; Tek Kişilik Lansman da kullanır. al: alan kimliğinden değeri okur, hatali: (alan, mesaj) hata verir
function sureliOku(ad, sembol, al, hatali) {
  const sAd = al('sra').trim(), sSe = al('srb').trim(), sn = sureOku(al('srs'));
  if (!sn) hatali('srs', SURENOT);
  if (!sAd) hatali('sra', 'Süre dolunca geçerli olacak adı yaz.');
  if (!sSe || /\s/.test(sSe)) hatali('srb', 'Sonraki sembolü boşluksuz yaz, örnek KIRMIZI.');
  if (!/^[\x21-\x7e]+$/.test(sembol)) hatali('se', 'Süreli isimde sembol yalnızca İngilizce harf ve rakam olabilir (ş, ğ, ı, ç, ö, ü olmaz).');
  if (!/^[\x21-\x7e]+$/.test(sSe)) hatali('srb', 'Sembol yalnızca İngilizce harf ve rakam olabilir (ş, ğ, ı, ç, ö, ü olmaz).');
  for (const [i, x] of [['ad', ad], ['sra', sAd]]) if (new TextEncoder().encode(x).length > 100) hatali(i, 'Ad çok uzun, kısalt.');
  if (sAd === ad && sSe === sembol) hatali('sra', 'Sonraki ad ve sembol ilkiyle aynı.');
  return { ad: sAd, sembol: sSe, sn, ilkAd: ad, ilkSembol: sembol };
}
function oku() {
  const ad = $('ad').value.trim(), sembol = $('se').value.trim(), arz = arzOku($('ar').value), on = $('on').value.trim();
  const hatali = (i, m) => { $(i).focus(); throw hata(m); };
  if (!ad) hatali('ad', 'Token adını yaz.');
  if (!sembol || /\s/.test(sembol)) hatali('se', 'Sembolü boşluksuz yaz, örnek MAVI.');
  if (!arz) hatali('ar', 'Toplam arzı sayı olarak yaz, örnek 1.000.000.000.');
  if (!/^\d{1,2}$/.test(on) || Number(on) > 18) { kok.querySelector('details').open = true; hatali('on', 'Ondalık 0 ile 18 arasında olmalı.'); }
  const logo = $('lo').files[0] || null, bag = {};
  if (logo && (!/^image\/(png|jpeg)$/.test(logo.type) || logo.size > 1048576)) hatali('lo', 'Logo PNG ya da JPG ve en fazla 1 MB olmalı.');
  for (const [i, a, m] of [['si', 'site', 'Web sitesi'], ['xx', 'x', 'X'], ['tg', 'tg', 'Telegram']]) { const v = $(i).value.trim(); if (!v) continue; if (!/^https:\/\/[^\s"<>]+\.[^\s"<>]+$/.test(v)) { kok.querySelector('details').open = true; hatali(i, m + ' adresi https:// ile başlamalı.'); } bag[a] = v; }
  const aciklama = $('ac').value.trim(), anahtar = T_jwt($('pi')), var_ = !!(logo || aciklama || Object.keys(bag).length);
  if (var_ && !anahtar && !pinVar()) { $('pk').hidden = false; hatali('pi', 'Logo ve bilgiler için Pinata anahtarını yapıştır. Logosuz kurmak istersen logo ve bilgi alanlarını boşalt.'); }
  meta = var_ ? { logo, aciklama, bag, anahtar } : null;
  const sureli = $('sr').checked ? sureliOku(ad, sembol, i => $(i).value, hatali) : null;
  return { ...(sureli ? { sureli } : {}), ...($('dg').checked ? { deg: 1 } : {}), ...($('mn').checked ? { mint: 1 } : {}), ...($('ko').checked ? { kolay: 1, ...($('bd').checked ? { bilgiAcik: 1 } : {}) } : {}), ad, sembol, arz: String(arz), ondalik: Number(on), birim: String(arz * 10n ** BigInt(on)) };
}
async function ucretYaz() {
  const no = ++ucNo, A = AG[acikAg]; $('uc').textContent = '';
  try {
    await yukle();
    const deg = $('dg').checked ? 1 : 0, mint = $('mn').checked ? 1 : 0, sureli = $('sr').checked ? { ad: 'Kirmizi Token', sembol: 'KIRMIZI', sn: 86400 } : null, kolay = $('ko').checked ? 1 : 0; if (deg || mint || sureli || kolay) await ozelYukle({ kolay });
    const u = await ucret(A, { deg, mint, ...(kolay ? { kolay } : {}), ...(sureli ? { sureli } : {}), tron: A.tron, ad: 'Mavi Token', sembol: 'MAVI', ondalik: 18, birim: String(10n ** 27n), sahip: KIM, bilgi: 'ipfs://' + 'x'.repeat(59) }), d = await kur(A);
    if (no !== ucNo) return;
    const n = Number(u.tutar) / 10 ** u.hane;
    $('uc').textContent = `Tahmini ağ ücreti: ${sayiYaz(u.tutar, u.hane)} ${A.para}${d ? ` (yaklaşık ${(n * d).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} dolar)` : ''}. Başka ücret yok.`;
  } catch { if (no === ucNo) $('uc').textContent = 'Ağ ücreti şu an okunamadı.'; }
}
// Satış botu: gerçek ağdaki token, adresi ve ağı dolu olarak botta açılır; bot 'tp-bot' listesinden de görür
const BOTAG = { 'eth-main': 'eth', 'bsc-main': 'bnb', 'tron-main': 'tron' };
const botKaydet = (bot, adr, ad, no) => { try { const l = JSON.parse(localStorage.getItem('tp-bot') || '[]'); if (l.some(x => x.bot === bot && x.adr === adr)) return; l.unshift({ bot, adr, ad, zaman: parseInt(no) || Date.now() }); localStorage.setItem('tp-bot', JSON.stringify(l.slice(0, 200))); } catch { } };
const botDugme = (bot, adr, ad, no) => { botKaydet(bot, adr, ad, no); return el('a', { className: 'b', href: new URL(`satis.html#bot=${bot}&token=${adr}`, document.baseURI).href, target: '_blank', rel: 'noopener', textContent: 'Satış botuna gönder' }); };
// Logonun açılacağı adres. ipfs.io bazı tarayıcılarda açılmıyor; dosya Pinata'da durduğu için oradan verilir (eski kayıtlar da çevrilir)
const GECIT = 'https://gateway.pinata.cloud/ipfs/', logoAdresi = u => String(u || '').replace('https://ipfs.io/ipfs/', GECIT);
// Listelerdeki logo: logo.js varsa kayıttan ya da en hızlı sunucudan gelir
const logoResim = u => { const i = el('img', { alt: '' }), a = logoAdresi(u); if (window.tpLogo) return window.tpLogo.bagla(i, a); i.loading = 'lazy'; i.src = a; return i; };
const TRONNOT = 'TronScan yeni tokenı yaklaşık 15 dakikada kaydeder. Sayfayı açık bırak: kaydolunca haber verilir ve TronLink\'e ekleme penceresi açılır.';
/* ---------- TronScan: kayıt takibi, logo formu, kod doğrulama ---------- */
const TSAPI = { 'tron-main': 'https://apilist.tronscanapi.com/api', 'tron-nile': 'https://nileapi.tronscan.org/api' };
const tronscanOku = async (ag, adr) => { const y = await fetch(`${TSAPI[ag]}/token_trc20?contract=${adr}&showAll=1`, { signal: AbortSignal.timeout(12000) }); if (!y.ok) throw new Error('HTTP ' + y.status); const l = (await y.json()).trc20_tokens; if (!Array.isArray(l)) throw new Error('beklenmeyen yanıt'); return l[0] || null; };
const logoGirilmis = t => !!t?.icon_url && !/default\.png/.test(t.icon_url);
// Token TronScan'de logosuyla kayıtlı mı: true var, false yok
const tronscanLogo = async (ag, adr) => logoGirilmis(await tronscanOku(ag, adr));
const indir = (ad, b) => { const a = el('a', { href: URL.createObjectURL(b), download: ad }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
// Token TronScan'de kaydolunca haber verir ve TronLink'e logoyla ekleme penceresini açar. Sayfa açık kaldıkça bakar
const izlenen = new Set();
async function tronscanIzle(ag, adr, t, bildir, bos = () => true) {
  if (izlenen.has(adr)) return; izlenen.add(adr);
  for (let n = 0; n < 120; n++) {
    await bek(n < 10 ? 20000 : 30000); let v; try { v = await tronscanOku(ag, adr); } catch { continue; } if (!v) continue;
    while (!bos()) await bek(3000);
    bildir(`${t.ad} TronScan'de kaydoldu.${t.logo ? ' Listeden "TronScan" ile logosunu girebilirsin.' : ''}`); await cuzdanaEkle(AG[ag], adr, t.sembol, t.ondalik, t.logo).catch(() => {}); return;
  }
}
// Token sayfası: şifresiz açılır, token bilgisini zincirden okur, tek dokunuşla cüzdana logosuyla ekletir
// l: logonun IPFS kimliği. Sayfa logoyu baştan indirmeye başlar ama ancak tokenın ağdaki bilgisi aynı logoyu gösterirse ekrana koyar
const tokenSayfasi = (ag, adr, havuz) => { let l = ''; try { l = window.tpLogo?.kimlik(logoAdresi(uretilenLogo(ag, adr))) || ''; } catch { } return new URL(`token.html?ag=${ag}&t=${adr}${havuz ? '&h=' + havuz : ''}${l ? '&l=' + l : ''}`, document.baseURI).href; };
const kopDugme = (m, v) => { const b = el('button', { type: 'button', textContent: m }); b.onclick = async () => { try { await navigator.clipboard.writeText(v); b.textContent = 'Kopyalandı'; } catch { b.textContent = 'Kopyalanamadı'; } setTimeout(() => { b.textContent = m; }, 1500); }; return b; };
const disBag = (m, h) => el('a', { className: 'b', href: h, target: '_blank', rel: 'noopener', textContent: m });
const logoDugme = (t, px) => { const l = el('button', { type: 'button', textContent: `${px}×${px} logoyu indir` }); l.onclick = async () => { l.disabled = true; try { const y = await fetch(logoAdresi(t.logo), { signal: AbortSignal.timeout(20000) }); if (!y.ok) throw 0; indir(`${t.sembol}-${px}.png`, await logoBoy(await y.blob(), px)); l.textContent = 'İndirildi'; } catch { l.textContent = 'İndirilemedi, yeniden dene'; } l.disabled = false; }; return l; };
const GECKO = { 'eth-main': 'eth', 'base-main': 'base', 'bsc-main': 'bsc', 'tron-main': 'tron' };
const geckoForm = (ag, adr, havuz) => GECKO[ag] && havuz ? [el('b', { textContent: 'GeckoTerminal' }), el('p', { className: 's', textContent: 'Birçok cüzdan ve uygulama logoyu buradan alır. Formdaki Website kutusuna kendi siten yoksa token sayfası adresini yaz.' }), el('div', { className: 'r' }, disBag('Formu aç', 'https://partner.coingecko.com/request-form/gecko-terminal-update-token/new'), kopDugme('GeckoTerminal adresi', `https://www.geckoterminal.com/${GECKO[ag]}/pools/${havuz}`), ...(AG[ag].tron ? [kopDugme('Token sayfası adresi', tokenSayfasi(ag, adr, havuz))] : []))] : [];
// Gerçek EVM ağlarında logo başvurusu: metinler ve doğru ölçüde logo hazır gelir
function basvuruKutu(ag, adr, t, havuz) {
  const g = /^bsc/.test(ag) ? 'BscScan' : /^base/.test(ag) ? 'BaseScan' : 'Etherscan';
  return el('div', {}, el('div', { className: 'r' }, ...(t.logo ? [logoDugme(t, 64), logoDugme(t, 256)] : []), kopDugme('Adres', adr), kopDugme('Token sayfası adresi', tokenSayfasi(ag, adr, havuz)), ...(t.ac ? [kopDugme('Açıklama', t.ac)] : []), ...(t.site ? [kopDugme('Site', t.site)] : []), ...(t.x ? [kopDugme('X', t.x)] : []), ...(t.tg ? [kopDugme('Telegram', t.tg)] : [])),
    el('b', { textContent: g }), el('p', { className: 's', textContent: `Açılan sayfada More > Update Token Info. İlk seferinde ${g} hesabınla girip token'ı kuran cüzdanla imzalarsın. 64×64 logoyu yükle.` }), el('div', { className: 'r' }, disBag(g + ' sayfasını aç', AG[ag].ex + '/token/' + adr)), ...geckoForm(ag, adr, havuz));
}
// Logoyu ve bilgileri TronScan'e panelden gönderir: sitesindeki formun yaptığı iki istek, iki mesaj imzası, ücret yok.
// Logo yüklemesinin cevabı tarayıcıda okunamayabilir; o zaman dosya adresi önceden bilindiği için devam edilir ve sonuç kayıttan doğrulanır
const TSLOGO = { 'tron-main': 'https://static.tronscan.org/production/upload/logo/new/', 'tron-nile': 'https://nile.tronscan.org/upload/logo/new/' };
async function tronscanImza(o) {
  const w = tronBul(), content = JSON.stringify(o), sig = await w.trx.sign(w.toHex(content, false));
  if (typeof sig !== 'string' || !sig) throw hata('Cüzdan imza vermedi.'); return { content, sig };
}
async function tronscanGonder(ag, adr, t, havuz, eposta, yaz) {
  const A = AG[ag], v = await tronscanOku(ag, adr).catch(() => null); if (!v) throw hata('TronScan tokenı henüz kaydetmedi. Birkaç dakika sonra yeniden dene.');
  yaz('Cüzdan bağlanıyor...'); await bagla(A);
  const cz = tronBul().defaultAddress.base58; const sahip = v.issuer_addr || v.issue_address; if (sahip && cz !== sahip) throw hata(`Bu tokenı ${sahip.slice(0, 6)}…${sahip.slice(-4)} kurmuş. TronLink'te o cüzdana geçip yeniden bas.`);
  yaz('Logo hazırlanıyor...'); const y = await fetch(logoAdresi(t.logo), { signal: AbortSignal.timeout(20000) }); if (!y.ok) throw hata('Logo getirilemedi, yeniden dene.');
  const kaynak = await y.blob(); let b = null; for (const px of [256, 200, 128, 100]) { b = await logoBoy(kaynak, px); if (b.size <= 200 * 1024) break; }
  const oz = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  yaz('TronLink\'te 1. imza: logo.'); const i1 = await tronscanImza({ issuer_addr: cz, id: adr, type: 'trc20', action: 'update', timestamp: Date.now(), file_sha256: oz });
  yaz('Logo gönderiliyor...'); const f = new FormData(); f.append('body', JSON.stringify(i1)); f.append('file', b, adr + '.png');
  let url = TSLOGO[ag] + adr + '.png', dosya = adr + '.png', okundu = false;
  try { const c = await (await fetch(TSAPI[ag] + '/upload/logo', { method: 'POST', body: f, credentials: 'omit' })).json(); okundu = true; if (String(c.retCode) !== '0') throw hata('TronScan logoyu kabul etmedi: ' + [].concat(c.retMsg || c.msg || '').join(' ')); url = c.data?.logo_url || url; dosya = c.data?.file_name || dosya; } catch (e) { if (okundu) throw e; }
  const su = Date.now(), ond = Number(v.decimals ?? t.ondalik ?? 0), arz = String(v.total_supply_with_decimals || BigInt(String(t.arz || 0).replace(/\D/g, '') || 0) * 10n ** BigInt(ond));
  const kur = Date.parse(String(v.issue_time || v.date_created || '').replace(' ', 'T') + 'Z');
  yaz('TronLink\'te 2. imza: token bilgileri.');
  const i2 = await tronscanImza({ name: t.ad, contract_name: kontratAdi(t), symbol: t.sembol, token_desc: (t.ac || `${t.ad} (${t.sembol}) is a ${t.mint ? 'mintable' : 'fixed-supply'} TRC20 token.`).slice(0, 200), total_supply: arz, decimals: ond, issuer_addr: cz, icon_url: `${url}?t=${su}`, git_hub: '', contract_address: adr, contract_created_ratio: kur || '', home_page: t.site || tokenSayfasi(ag, adr, havuz), email: eposta, white_paper: '', social_media: [['Twitter', t.x], ['Telegram', t.tg]].filter(x => x[1]).map(([method, l]) => ({ method, active: true, link: [l] })), issue_time: su, timestamp: su, file_name: dosya });
  yaz('Bilgiler gönderiliyor...'); const c2 = await (await fetch(TSAPI[ag] + '/trc20tokens/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(i2), credentials: 'omit' })).json();
  if (String(c2.retCode) !== '0') throw hata('TronScan kabul etmedi: ' + [].concat(c2.retMsg || c2.msg || 'sebep yazmadı').join(' '));
  yaz('Gönderildi, kayıt kontrol ediliyor...');
  for (let n = 0; n < 10; n++) { await bek(4000); const k = await tronscanOku(ag, adr).catch(() => null); if (logoGirilmis(k)) { const g = await new Promise(o => { const m = new Image(); m.onload = () => o(m.naturalWidth > 1); m.onerror = () => o(false); m.src = k.icon_url; }); return g ? 'Logo TronScan\'e girdi. TronLink\'te birazdan görünür.' : 'Bilgiler girdi ama logo dosyası yüklenmemiş görünüyor. "Formu aç" ile yükleyebilirsin.'; } }
  return 'TronScan kabul etti, logo henüz kayıtta görünmüyor. İnceleme bekliyor olabilir.';
}
function tronscanYolla(ag, adr, t, havuz) {
  let e0 = ''; try { e0 = localStorage.getItem('tp:eposta') || ''; } catch { }
  const g = el('input', { type: 'email', placeholder: 'E-posta (TronScan istiyor, bir kez yazılır)', value: e0, autocomplete: 'email' }), b = el('button', { type: 'button', textContent: 'Logoyu TronScan\'e gönder' }), d = el('p', { className: 's' });
  b.onclick = async () => { const m = g.value.trim(); if (!/^\S+@\S+\.\S+$/.test(m)) { d.textContent = 'E-postanı yaz.'; g.focus(); return; } try { localStorage.setItem('tp:eposta', m); } catch { }
    b.disabled = true; try { d.textContent = await tronscanGonder(ag, adr, t, havuz, m, x => { d.textContent = x; }); } catch (e) { d.textContent = /declin|reject|cancel/i.test(String(e?.message || e)) ? 'Cüzdanda reddettin, TronScan\'deki kayıt değişmedi.' : e?.message || String(e); } b.disabled = false; };
  return [g, el('div', { className: 'r' }, b), d];
}
function tronscanKutu(ag, adr, t, havuz) {
  const A = AG[ag], du = el('p', { className: 's', textContent: 'TronScan okunuyor...' }), bag = (m, h) => el('a', { className: 'b', href: h, target: '_blank', rel: 'noopener', textContent: m });
  const kop = (m, v) => { const b = el('button', { type: 'button', textContent: m }); b.onclick = async () => { try { await navigator.clipboard.writeText(v); b.textContent = 'Kopyalandı'; } catch { b.textContent = 'Kopyalanamadı'; } setTimeout(() => { b.textContent = m; }, 1500); }; return b; };
  tronscanOku(ag, adr).then(v => { du.textContent = !v ? 'TronScan tokenı henüz kaydetmedi, yaklaşık 15 dakika sürer.' : logoGirilmis(v) ? 'TronScan\'de kayıtlı, logosu girilmiş.' : /^[34]$/.test(v.level) ? 'TronScan bu tokenı güvensiz işaretleyip gizlemiş, formu kabul etmeyebilir.' : 'TronScan\'de kayıtlı, logosu yok.'; }).catch(() => { du.textContent = 'TronScan durumu şu an okunamadı.'; });
  const l = el('button', { type: 'button', textContent: '100×100 logoyu indir' });
  l.onclick = async () => { l.disabled = true; try { const y = await fetch(logoAdresi(t.logo), { signal: AbortSignal.timeout(20000) }); if (!y.ok) throw 0; indir(t.sembol + '-100.png', await logoBoy(await y.blob(), 100)); l.textContent = 'İndirildi'; } catch { l.textContent = 'İndirilemedi, yeniden dene'; } l.disabled = false; };
  const s = [du, el('b', { textContent: 'Logo' }), ...(t.logo && tronBul()?.toHex ? tronscanYolla(ag, adr, t, havuz) : []), el('div', { className: 'r' }, ...(t.logo ? [l] : []), kop('Açıklama', t.ac || `${t.ad} (${t.sembol}) is a ${t.mint ? 'mintable' : 'fixed-supply'} TRC20 token.`), kop('Site', t.site || tokenSayfasi(ag, adr, havuz)), ...(t.x ? [kop('X', t.x)] : []), ...(t.tg ? [kop('Telegram', t.tg)] : []), bag('Formu aç', `${A.ex.replace('/#', '')}/tokens/update/${adr}?type=trc20`)),
    el('p', { className: 's', textContent: 'Elle göndermek istersen: "Formu aç". Açıklama, logo, site ve e-posta zorunlu.' })];
  if (t.tron) {
    const k = el('button', { type: 'button', textContent: 'Kaynak dosyasını indir' }); k.onclick = async () => { await yukle(); if (ozelMi(t)) await ozelYukle(t); indir(kontratAdi(t) + '.sol', new Blob([kaynakSec(t).tron.kaynak], { type: 'text/plain' })); };
    s.push(el('b', { textContent: 'Kod doğrulama' }), el('p', { className: 's', textContent: `Main Contract: ${kontratAdi(t)}. Compiler: tron_v0.8.20. License: MIT. Optimization: Activated. Runs: 200. VM version: shanghai (istanbul seçili gelir, değiştir). Metadata Hash: Compiler default. Dosya adı ${kontratAdi(t)}.sol kalmalı.` }), el('div', { className: 'r' }, k, kop('Adres', adr), bag('Doğrulama sayfası', A.ex + '/contracts/verify')));
  }
  return el('div', {}, ...s, ...geckoForm(ag, adr, havuz));
}

/* ---------- kontratı indirme: bütün ağlar ---------- */
// İndirilen kaynak ağdaki kodla karşılaştırılır; tutmazsa "bu tokenın kaynağı" diye verilmez.
// Sıra: panelin kendi kaynakları, Sourcify (yalnızca EVM), ikisi de yoksa ağdaki derlenmiş kod
const SOLAG = { 'sol-mainnet': { ad: 'Solana', rpc: ['https://solana-rpc.publicnode.com'], adr: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ }, 'sol-devnet': { ad: 'Solana Devnet', rpc: ['https://api.devnet.solana.com'], adr: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ } };
const SOLPROG = { TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: ['SPL Token', 'https://github.com/solana-program/token'], TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: ['Token-2022', 'https://github.com/solana-program/token-2022'] };
let TK;
// Derleyicinin kodun sonuna yazdığı iz kaynağın özetini taşır: aynı iz, aynı kaynak ve ayar demektir
const kodTutar = (kod, ag) => { if (ag.startsWith(kod)) return true; const n = parseInt(ag.slice(-4), 16); return n >= 40 && n <= 120 && ag.length > n * 2 + 4 && kod.includes(ag.slice(-(n * 2 + 4))); };
// Çok dosyalı kaynağı tek dosyada birleştirir: önce kullanılanlar, sonra kullananlar
// Ağdaki kodun panelin hangi kaynağından derlendiği. tam: derleyicinin istediği dosya:kontrat adı. Tutan yoksa null
async function kaynakBul(ag, kod0) {
  await yukle(); await isimYukle(); await kolayliYukle(); const kod = String(kod0).replace(/^0x/, '').toLowerCase(), sec = (J, ad, dosya, eski) => ({ J, ad, tam: `${dosya}.sol:${ad}`, eski });
  for (const [J, n] of [[KO, 'KolayliToken'], [KOB, 'KolayliBasimToken']]) if (kodTutar((AG[ag].tron ? J.tron : J).kod, kod)) return sec(J, n, n);
  if (kodTutar((AG[ag].tron ? KB.tron : KB).kod, kod)) return sec(KB, 'BasilabilirToken', 'BasilabilirToken');
  if (kodTutar((AG[ag].tron ? KS.tron : KS).kod, kod)) return sec(KS, 'SureliIsimToken', 'SureliIsimToken');
  if (AG[ag].tron) return kodTutar(KI.tron.kod, kod) ? sec(KI, 'IsimliToken', 'IsimliToken') : kodTutar(K.tron.kod, kod) ? sec(K, 'SabitArzToken', 'SabitArzToken') : null;
  if (!TK) { const y = await fetch('tek-kisilik-kontrat.json?v=2'); if (!y.ok) throw hata('Gerekli dosyalar yüklenemedi.'); TK = await y.json(); }
  return kodTutar(KI.kod, kod) ? sec(KI, 'IsimliToken', 'IsimliToken') : kodTutar(K.kod, kod) ? sec(K, 'SabitArzToken', 'SabitArzToken') : kodTutar(TK.kod, kod) ? sec(TK, 'SabitArzToken', 'TekKisilik', 1) : null;
}
function tekDosya(kaynaklar) {
  const ad = Object.keys(kaynaklar), bitti = new Set(), parca = [];
  const coz = (bu, y) => { if (!y.startsWith('.')) return ad.includes(y) ? y : ad.find(a => a.endsWith('/' + y)); const p = bu.split('/').slice(0, -1); for (const x of y.split('/')) x === '..' ? p.pop() : x !== '.' && p.push(x); return p.join('/'); };
  const ekle = a => {
    if (!a || bitti.has(a) || !kaynaklar[a]) return; bitti.add(a); const m = kaynaklar[a].content, IM = /^[ \t]*import\b[^;]*?["']([^"']+)["'][^;]*;[ \t]*\r?\n?/gm;
    for (const x of m.matchAll(IM)) ekle(coz(a, x[1]));
    parca.push(`// Dosya: ${a}\n` + m.replace(IM, '').replace(/^\/\/ SPDX-License-Identifier:.*\r?\n/gm, '').replace(/^pragma solidity[^;]*;\s*?\r?\n/gm, '').trim());
  };
  ad.forEach(ekle); return parca.join('\n\n');
}
const solDosya = (bas, s, kaynaklar) => `// SPDX-License-Identifier: ${/SPDX-License-Identifier:\s*(\S+)/.exec(Object.values(kaynaklar)[0].content)?.[1] || 'UNLICENSED'}\n${bas.map(x => '// ' + String(x).replace(/[\r\n]+/g, ' ')).join('\n')}\npragma solidity ${s.replace(/^v/, '').split('+')[0]};\n\n${tekDosya(kaynaklar)}\n`;
const dosyaAdi = (ad, adr, uz) => `${String(ad || 'token').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 24) || 'token'}-${adr}.${uz}`;
async function kontratIndir(ag, adr, ad) {     // indirir, ne indirdiğini söyleyen yazıyı döndürür
  const ver = (uz, m) => indir(dosyaAdi(ad, adr, uz), new Blob([m], { type: uz === 'json' ? 'application/json' : 'text/plain' }));
  if (SOLAG[ag]) {
    let ozel = ''; try { ozel = localStorage.getItem('tp:rpc:' + ag) || ''; } catch { }
    const v = (await istek({ ad: SOLAG[ag].ad, rpc: [...new Set([...(/^https:\/\//.test(ozel) ? [ozel] : []), ...SOLAG[ag].rpc])] }, '', { jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [adr, { encoding: 'jsonParsed', commitment: 'confirmed' }] }));
    if (v.error) throw hata(SOLAG[ag].ad + ' sunucusu yanıt vermedi. Biraz sonra yeniden dene.');
    const h = v.result?.value, p = SOLPROG[h?.owner]; if (!h) throw hata(`Bu adres ${SOLAG[ag].ad} ağında yok.`); if (!p || h.data?.parsed?.type !== 'mint') throw hata('Bu adres bir token değil.');
    ver('json', JSON.stringify({ not: `Solana'da her tokenın ayrı kontratı olmaz. Bütün tokenlar ortak ${p[0]} programını kullanır, bu dosya tokenın ağdaki kaydıdır.`, ag: SOLAG[ag].ad, adres: adr, program: p[0], programAdresi: h.owner, programKaynagi: p[1], kayit: h.data.parsed.info }, null, 2));
    return `Token kaydı indirildi. Solana'da her tokenın ayrı kontratı olmaz, hepsi ortak ${p[0]} programını kullanır.`;
  }
  await yukle(); const A = AG[ag], T0 = A.tron ? '41' + tCoz(adr).slice(2) : adr;
  if (!TK) try { const y = await fetch('tek-kisilik-kontrat.json?v=2'); if (y.ok) TK = await y.json(); } catch { }
  const c = A.tron ? await istek(A, '/wallet/getcontract', { value: T0 }) : null, kod = (A.tron ? c.bytecode || '' : await rpc(A, 'eth_getCode', adr, 'latest')).replace(/^0x/, '').toLowerCase();
  if (!kod) throw hata(`Bu adreste ${A.ad} ağında kontrat yok.`);
  const bas = (n, s, o) => [`${ad || n} | ${A.ad} | ${adr}`, `Kontrat: ${n} | Derleyici: ${s} | Optimizasyon: ${o?.optimizer?.enabled ? 'açık, ' + o.optimizer.runs : 'kapalı'} | EVM: ${o?.evmVersion || 'varsayılan'}`];
  // Tron dosyası olduğu gibi ve kendi adıyla verilir: dosya adı da derlenen koda işlenir, TronScan aynısını ister
  await isimYukle().catch(() => {}); await kolayliYukle().catch(() => {});
  if (KO && kodTutar((A.tron ? KO.tron : KO).kod, kod)) {
    const m = 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokena kolaylıklar eklenmiştir, sonradan basma yetkisi yoktur.';
    if (A.tron) { indir('KolayliToken.sol', new Blob([KO.tron.kaynak], { type: 'text/plain' })); return m + ' TronScan doğrulaması için dosya adını değiştirme (KolayliToken.sol). Main Contract: KolayliToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
    ver('sol', solDosya(bas('KolayliToken', KO.surum, KO.girdi.settings), KO.surum, KO.girdi.sources)); return m;
  }
  if (KOB && kodTutar((A.tron ? KOB.tron : KOB).kod, kod)) {
    const m = 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokena kolaylıklar eklenmiştir. Kapatılmadıysa kuran cüzdan ve yardımcıları yeni token basabilir.';
    if (A.tron) { indir('KolayliBasimToken.sol', new Blob([KOB.tron.kaynak], { type: 'text/plain' })); return m + ' TronScan doğrulaması için dosya adını değiştirme (KolayliBasimToken.sol). Main Contract: KolayliBasimToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
    ver('sol', solDosya(bas('KolayliBasimToken', KOB.surum, KOB.girdi.settings), KOB.surum, KOB.girdi.sources)); return m;
  }
  if (KB && kodTutar((A.tron ? KB.tron : KB).kod, kod)) {
    const m = 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokenda, kapatılmadıysa kuran cüzdan yeni token basabilir.';
    if (A.tron) { indir('BasilabilirToken.sol', new Blob([KB.tron.kaynak], { type: 'text/plain' })); return m + ' TronScan doğrulaması için dosya adını değiştirme (BasilabilirToken.sol). Main Contract: BasilabilirToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
    ver('sol', solDosya(bas('BasilabilirToken', KB.surum, KB.girdi.settings), KB.surum, KB.girdi.sources)); return m;
  }
  if (KS && kodTutar((A.tron ? KS.tron : KS).kod, kod)) {
    const m = 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokenın adı ve sembolü, kurulurken yazılan süre dolunca bir kez kendiliğinden değişir.';
    if (A.tron) { indir('SureliIsimToken.sol', new Blob([KS.tron.kaynak], { type: 'text/plain' })); return m + ' TronScan doğrulaması için dosya adını değiştirme (SureliIsimToken.sol). Main Contract: SureliIsimToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
    ver('sol', solDosya(bas('SureliIsimToken', KS.surum, KS.girdi.settings), KS.surum, KS.girdi.sources)); return m;
  }
  if (KI && A.tron && kodTutar(KI.tron.kod, kod)) { indir('IsimliToken.sol', new Blob([KI.tron.kaynak], { type: 'text/plain' })); return 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokenın adını, kilitlenmediyse sahibi değiştirebilir. TronScan doğrulaması için dosya adını değiştirme (IsimliToken.sol). Main Contract: IsimliToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
  if (KI && !A.tron && kodTutar(KI.kod, kod)) { ver('sol', solDosya(bas('IsimliToken', KI.surum, KI.girdi.settings), KI.surum, KI.girdi.sources)); return 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. Bu tokenın adını, kilitlenmediyse sahibi değiştirebilir.'; }
  if (A.tron && kodTutar(K.tron.kod, kod)) { indir('SabitArzToken.sol', new Blob([K.tron.kaynak], { type: 'text/plain' })); return 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı. TronScan doğrulaması için dosya adını değiştirme (SabitArzToken.sol). Main Contract: SabitArzToken, Compiler: tron_v0.8.20, Optimization: Activated, Runs: 200, VM version: shanghai.'; }
  for (const x of [K, TK]) if (x && [x.kod, x.hazirKod].some(k => k && kodTutar(k, kod))) { ver('sol', solDosya(bas('SabitArzToken', x.surum, x.girdi.settings), x.surum, x.girdi.sources)); return 'Kontratın kaynak kodu indirildi. Ağdaki kodla aynı.' + (A.tron ? ' Bu token eski sürümle, Tron\'un kendi derleyicisi dışında derlendi. TronScan doğrulaması tutmaz.' : ''); }
  if (!A.tron) try {
    const y = await fetch(`https://sourcify.dev/server/v2/contract/${A.id}/${E.getAddress(adr)}?fields=sources,compilation`, { signal: AbortSignal.timeout(15000) }), s = y.ok ? await y.json() : null;
    if (s?.match && s.sources && Object.keys(s.sources).length) { const d = s.compilation || {}; ver('sol', solDosya(bas(d.name || 'Token', d.compilerVersion || '', d.compilerSettings), d.compilerVersion || '^0.8.0', s.sources)); return 'Kontratın kaynak kodu Sourcify\'dan indirildi.'; }
  } catch { }
  ver('json', JSON.stringify({ not: 'Bu kontratın kaynak kodu bulunamadı. Bu dosya ağdaki derlenmiş kodudur.', ag: A.ad, adres: adr, ...(c?.name ? { kontratAdi: c.name } : {}), ...(c?.abi?.entrys ? { abi: c.abi.entrys } : {}), derlenmisKod: '0x' + kod }, null, 2));
  return 'Kaynak kodu bulunamadı, ağdaki derlenmiş kod indirildi.';
}
function kontratDugme(ag, adr, ad) {
  const b = el('button', { type: 'button', textContent: 'Kontratı indir' }), d = el('span', { className: 's', hidden: true }); d.setAttribute('role', 'status'); d.style.cssText = 'flex-basis:100%;overflow-wrap:anywhere';
  b.onclick = async () => {
    b.disabled = true; d.hidden = false; d.textContent = 'Ağdan okunuyor...'; if (!d.isConnected) b.parentElement?.append(d);
    try { d.textContent = await kontratIndir(ag, adr, ad); } catch (e) { d.textContent = e?.bizim ? e.message : 'İndirilemedi, yeniden dene.'; } b.disabled = false;
  };
  return b;
}
/* ---------- listeden kaldırma ve yakma düğmeleri ---------- */
// Kaldırılan kayıt silinmez, KALDIR listesine taşınır ve "Kaldırılanlar"dan geri getirilir. Zincirdeki tokena dokunmaz
const KALDIR = 'tp-kaldirilan', EKYER = 'tp-eklenen', KENDI = [YER, 'tek-kisilik', 'egri-lansman', 'flap-lansman', EKYER], BOTADI = { sol: 'sol-mainnet', eth: 'eth-main', bnb: 'bsc-main', bnbu: 'bsc-main', tron: 'tron-main' };
const listeOku = k => { try { const l = JSON.parse(localStorage.getItem(k)); return Array.isArray(l) ? l : []; } catch { return []; } };
const duzAdres = (ag, a) => { if (!AG[ag]) return String(a); try { return AG[ag].tron && /^T/.test(a) ? tCoz(a) : String(a).toLowerCase(); } catch { return String(a); } };
const panelKayit = ag => { let l = []; try { l = Object.keys(localStorage); } catch { } return l.filter(k => ['tp:' + ag + ':', 'tp:evm:' + ag + ':', 'tp:tron:' + ag + ':'].some(x => k.startsWith(x)) || k === 'tp:dbc:' + ag); };
const kaldirildi = (ag, adr) => !!adr && listeOku(KALDIR).some(x => x.ag === ag && x.adr && duzAdres(ag, x.adr) === duzAdres(ag, adr));
const listeDegisti = () => { dispatchEvent(new Event('tp-liste')); if (location.hash === '#tokenler') dispatchEvent(new HashChangeEvent('hashchange')); };
function kaldir(ag, adr, ad, no) {
  const h = adr && duzAdres(ag, adr), es = a => !!h && typeof a === 'string' && duzAdres(ag, a) === h, p = [], yeni = [];
  const bak = (y, uyar) => { const l = listeOku(y), kalan = l.filter((x, n) => { if (!uyar(x)) return true; p.push({ y, n, x }); return false; }); if (kalan.length !== l.length) yeni.push([y, kalan]); };
  for (const y of KENDI) bak(y, x => x?.ag === ag && !/bekliyor/.test(x.durum) && (h ? es(x.adr) : !!no && x.no === no));
  for (const y of panelKayit(ag)) bak(y, x => es(typeof x === 'string' ? x : x?.mint || x?.a));
  bak('tp-bot', x => BOTADI[x?.bot] === ag && es(x.adr));
  if (!p.length) return null; const k = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, adr: adr || '', ad: ad || '', p };
  try { localStorage.setItem(KALDIR, JSON.stringify([k, ...listeOku(KALDIR)])); for (const [y, l] of yeni) localStorage.setItem(y, JSON.stringify(l)); } catch { return null; }
  listeDegisti(); return k;
}
function geriGetir(id) {
  const l = listeOku(KALDIR), k = l.find(x => x.id === id); if (!k) return;
  try {
    for (const { y, n, x } of k.p) { const m = listeOku(y), iz = JSON.stringify(x); if (m.some(z => JSON.stringify(z) === iz)) continue; m.splice(Math.min(n, m.length), 0, x); localStorage.setItem(y, JSON.stringify(m)); }
    localStorage.setItem(KALDIR, JSON.stringify(l.filter(x => x.id !== id)));
  } catch { return; }
  listeDegisti();
}
function kaldirVeBildir(ag, adr, ad, no) {
  const k = kaldir(ag, adr, ad, no); if (!k) { bilgiVer('Listeden kaldırılamadı. Sayfayı yenileyip yeniden dene.'); return; }
  bilgiVer(`${ad || 'Token'} listeden kaldırıldı.${adr ? ' Zincirde durmaya devam eder.' : ''}`); const b = el('button', { type: 'button', textContent: 'Geri al' });
  b.style.cssText = 'min-height:44px;font:inherit;font-weight:700;border:0;border-radius:10px;background:#fff;color:#0b1f4b;padding:6px 16px;margin-left:8px;cursor:pointer'; b.onclick = () => { geriGetir(k.id); document.getElementById('pinBilgi')?.remove(); }; document.getElementById('pinBilgi')?.append(b);
}
// Her token satırının altına: Yak ve Listeden kaldır. Adresi olmayan (oluşmamış) kayıtta yalnızca kaldırma çıkar
const satirlar = new Set();                  // doğrulama durumunun yazıldığı satırlar, dogrula.js doldurur
const satirTemizle = () => { for (const x of satirlar) if (x.e.isConnected) x.g = 1; else if (x.g) satirlar.delete(x); };   // ekrandan kalkmış satırları bırakır
function listeDugme(ag, adr, ad, no) {
  const d = el('div', { className: 's' }); d.style.cssText = 'flex-basis:100%;overflow-wrap:anywhere'; if (AG[ag] && adr) satirlar.add({ e: d, ag, adr });
  const s = el('button', { type: 'button', textContent: 'Listeden kaldır' }), y = el('button', { type: 'button', textContent: 'Yak' }); y.style.cssText = 'border-color:#c81e1e;background:#c81e1e;color:#fff';
  s.onclick = () => kaldirVeBildir(ag, adr, ad, no); y.onclick = () => window.tpYak ? window.tpYak.ac(ag, adr, ad) : bilgiVer('Yakma ekranı yüklenemedi. Sayfayı yenileyip yeniden dene.');
  return el('div', { className: 'r' }, ...(adr ? [y] : []), s, d);
}
// Tokenlerim sayfasının altındaki kutu: seçili ağda bu tarayıcıdan üretilen her token, bir de adres yazarak indirme
const kk = document.createElement('section'); kk.id = 'kontratKutu'; kk.hidden = true; kk.setAttribute('aria-label', 'Kontrat indir'); const kr = kk.attachShadow({ mode: 'open' });
const seciliAg = () => agAnahtar() || (SOLAG[net.value] ? net.value : '');
function uretilenler(ag) {
  const m = new Map(), A = AG[ag], ekle = (a, ad) => { if (typeof a !== 'string') return; try { a = A ? A.tron && a.startsWith('T') ? tGoster(tCoz(a)) : goster(A, a) : a; } catch { return; } if (!A && !SOLAG[ag].adr.test(a)) return; if (!m.has(a) || !m.get(a)) m.set(a, String(ad || '')); };
  for (const k of panelKayit(ag)) for (const x of listeOku(k)) typeof x === 'string' ? ekle(x) : ekle(x?.mint || x?.a, x?.symbol || x?.name);
  if (!A) for (const x of listeOku('tp-bot')) if (BOTADI[x?.bot] === ag) ekle(x.adr, x.ad);
  if (A) for (const y of KENDI) for (const x of listeOku(y)) if (x?.ag === ag && x.adr && /^(tamam|token)$/.test(x.durum)) ekle(x.adr, x.f?.sembol);
  if (!A) for (const x of listeOku(EKYER)) if (x?.ag === ag && x.adr) ekle(x.adr, x.f?.sembol);
  return [...m];
}
const uretilenLogo = (ag, adr) => { for (const y of KENDI) try { const x = (JSON.parse(localStorage.getItem(y)) || []).find(x => x?.ag === ag && x.adr && x.f?.logo && goster(AG[ag], x.adr) === adr); if (x) return x.f.logo; } catch { } return ''; };
// Listedeki tokenın panel kaydı. Panelin kendi üretim ekranından gelenlerde kayıt yoktur
const kayitTam = (ag, adr) => { for (const y of KENDI) { const k = listeOku(y).find(x => x?.ag === ag && x.f && x.adr && /^(tamam|token)$/.test(x.durum) && duzAdres(ag, x.adr) === duzAdres(ag, adr)); if (k) return { y, k }; } return null; }, kayitBul = (ag, adr) => kayitTam(ag, adr)?.k.f || null;
// Ağdan okur. Kontratta olmayan soru null döner, sunucuya ulaşılamazsa hata verir
async function agdanOku(A, adr, tanim) {
  const I = new E.Interface(['function ' + tanim]), ad = tanim.split('(')[0], data = I.encodeFunctionData(ad, []); let c = '';
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: '41' + adr.slice(2), data: data.slice(2) }); if (r.transaction?.ret?.[0]?.ret !== 'FAILED') c = '0x' + (r.constant_result?.[0] || ''); }
  else try { c = await rpc(A, 'eth_call', { to: adr, data }, 'latest'); } catch (e) { if (!e.rpc || !/revert|invalid opcode/i.test(e.message)) throw e; }
  if (!c || c === '0x') return null; try { return I.decodeFunctionResult(ad, c)[0]; } catch { return null; }
}
let sonEk = '', ekMesaj = '';
// Adresle token ekler. Listeden kaldırılmışsa eski kaydıyla geri gelir, değilse ağdan okunup yeni kayıt açılır
async function tokenEkle(ag, adr) {
  const A = AG[ag], h = tCozHer(A, adr), var_ = () => uretilenler(ag).some(([a]) => a === adr), ad_ = () => uretilenler(ag).find(([a]) => a === adr)?.[1] || 'Token';
  if (var_()) return `${ad_()} zaten listede.`;
  for (const k of listeOku(KALDIR).filter(x => x.ag === ag && x.adr && duzAdres(ag, x.adr) === duzAdres(ag, adr))) geriGetir(k.id);
  if (var_()) return `${ad_()} listeye geri geldi.`;
  const o = t => agdanOku(A, h, t), [ad, sembol, hane, arz] = await Promise.all([o('name() view returns (string)'), o('symbol() view returns (string)'), o('decimals() view returns (uint8)'), o('totalSupply() view returns (uint256)')]);
  if (sembol === null || hane === null || arz === null) throw hata(`Bu adreste ${A.ad} ağında token bulunamadı. Ağı ve adresi kontrol et.`);
  const [kolay, basim, kilit, bilgi] = await Promise.all([o('kolaySurum() view returns (uint8)'), o('basimKapali() view returns (bool)'), o('isimKilitli() view returns (bool)'), o('contractURI() view returns (string)')]);
  let logo = ''; try { const i = window.tpLogo.kimlik(bilgi); if (i) { const b = await Promise.race([window.tpLogo.bilgi(i), bek(6000)]), l = window.tpLogo.kimlik(b?.image); if (l) logo = GECIT + l; } } catch { }
  const sade = (s, n) => String(s || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n), f = { ad: sade(ad, 50), sembol: sade(sembol, 16) || 'Token', ondalik: Number(hane), ...(logo ? { logo } : {}), ...(Number(kolay) === 1 ? { kolay: 1 } : {}), ...(basim === false ? { mint: 1 } : {}), ...(kilit === false ? { deg: 1 } : {}) };
  const l = listeOku(EKYER); l.unshift({ no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, adr: h, durum: 'tamam', f });
  try { localStorage.setItem(EKYER, JSON.stringify(l)); } catch { throw hata('Tarayıcı kaydı doldu, token eklenemedi.'); } listeDegisti(); return `${f.sembol} listeye eklendi.`;
}
// Eski İzleme ekranında elle eklenen tokenlar Tokenlerim'e taşınır. Ağdan okunamayan bekler, sonraki açılışta yeniden denenir
let tasiyor = false;
async function izleneniTasi() {
  const EK = 'tp-izle-ek', l = listeOku(EK).filter(x => x?.ag && typeof x.adr === 'string'); if (!l.length || tasiyor) return; tasiyor = true;
  try { await yukle(); for (const x of l) try {
    if (!kaldirildi(x.ag, x.adr) && !uretilenler(x.ag).some(([a]) => a === x.adr)) {
      if (AG[x.ag]) await tokenEkle(x.ag, goster(AG[x.ag], tCozHer(AG[x.ag], x.adr)));
      else if (SOLAG[x.ag]?.adr.test(x.adr)) { let s = ''; try { s = (await dsHavuz(x.ag, x.adr)).find(p => p.fiyat > 0)?.sem || ''; } catch { } localStorage.setItem(EKYER, JSON.stringify([{ no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: x.ag, adr: x.adr, durum: 'tamam', f: { ad: s, sembol: String(s).replace(/[<>]/g, '').slice(0, 16) || 'Token' } }, ...listeOku(EKYER)])); listeDegisti(); }
      else continue;
    }
    localStorage.setItem(EK, JSON.stringify(listeOku(EK).filter(y => !(y?.ag === x.ag && y.adr === x.adr))));
  } catch { } } catch { } tasiyor = false;
}
const tCozHer = (A, a) => (A.tron ? tCoz(a) : a).toLowerCase();
/* ---------- tokenın havuzu ve kurulduğu site ---------- */
// Gerçek ağda DexScreener'dan (anahtarsız, yalnızca okur), her ağda panelin kendi kayıtlarından. Bilinen sitede token ya da havuz sayfası, bilinmeyende DexScreener sayfası açılır
const DSAG = { 'eth-main': 'ethereum', 'base-main': 'base', 'bsc-main': 'bsc', 'tron-main': 'tron', 'sol-mainnet': 'solana' }, UNIAG = { 'eth-main': 'ethereum', 'base-main': 'base', 'bsc-main': 'bnb', 'eth-sepolia': 'ethereum_sepolia' };
const PCS = { 'bsc-main': 'bsc', 'bsc-testnet': 'bscTestnet', 'eth-main': 'eth', 'base-main': 'base' };
const SITE = {
  sunswap: ['SunSwap', ag => ag === 'tron-main' ? 'https://sun.io/' : ''], sunpump: ['SunPump', (ag, a) => ag === 'tron-main' ? 'https://sunpump.meme/token/' + a : ''],
  pancakeswap: ['PancakeSwap', (ag, a) => PCS[ag] ? `https://pancakeswap.finance/swap?chain=${PCS[ag]}&outputCurrency=${a}` : ''],
  uniswap: ['Uniswap', (ag, a, h) => UNIAG[ag] && h ? `https://app.uniswap.org/explore/pools/${UNIAG[ag]}/${h}` : UNIAG[ag] && !AG[ag]?.test ? `https://app.uniswap.org/swap?chain=${UNIAG[ag]}&outputCurrency=${a}` : ''],
  flap: ['Flap', (ag, a) => ag === 'bsc-main' ? 'https://flap.sh/bnb/' + a : ''],
  raydium: ['Raydium', (ag, a) => 'https://raydium.io/swap/?inputMint=sol&outputMint=' + a], orca: ['Orca', (ag, a) => 'https://www.orca.so/pools?tokens=' + a], pumpfun: ['Pump.fun', (ag, a) => 'https://pump.fun/coin/' + a], pumpswap: ['PumpSwap', (ag, a) => 'https://pump.fun/coin/' + a],
  meteora: ['Meteora', (ag, a, h, e) => /DLMM/i.test(e) ? 'https://app.meteora.ag/dlmm/' + h : 'https://app.meteora.ag/']
};
function havuzKayit(ag, a) {
  const A = AG[ag], l = [], ben = x => x?.ag === ag && x.adr && x.durum === 'tamam' && !x.cekildi && duzAdres(ag, x.adr) === duzAdres(ag, a), ekle = (dex, surum, h, para, yedek) => l.push({ dex, surum: surum || '', h: h || '', para: para || '', yedek: yedek || '' });
  if (!A) return l; const say = h => h ? A.ex + (A.tron ? '/contract/' : '/address/') + h : '';
  for (const x of listeOku('tron-havuz')) if (ben(x)) ekle('sunswap', x.surum || 'V2', x.havuz, x.para, x.surum === 'V4' ? A.ex + '/transaction/' + x.hash : say(x.havuz));
  for (const x of listeOku('tek-kisilik')) if (ben(x) && x.havuz) { const h = goster(A, x.havuz); ekle(A.tron ? 'sunswap' : /^bsc/.test(ag) ? 'pancakeswap' : 'uniswap', 'V3', h, x.f?.para, say(h)); }
  for (const x of listeOku('egri-lansman')) if (ben(x)) ekle(A.tron ? 'sunpump' : 'uniswap', '', '', '', A.ex + (A.tron ? '/token20/' : '/token/') + a);
  for (const x of listeOku('flap-lansman')) if (ben(x)) ekle('flap', '', '', '', A.ex + '/address/' + a);
  return l;
}
const dsBellek = new Map();
async function dsHavuz(ag, a) {                // 2 dakika saklanır
  if (!DSAG[ag]) return []; const n = ag + a, v = dsBellek.get(n); if (v && Date.now() - v.t < 120000) return v.p;
  const p = (async () => { const y = await fetch(`https://api.dexscreener.com/token-pairs/v1/${DSAG[ag]}/${a}`, { signal: AbortSignal.timeout(12000) }); if (!y.ok) throw 0; const j = await y.json(); return (Array.isArray(j) ? j : []).filter(x => x?.pairAddress).sort((x, z) => (z.liquidity?.usd || 0) - (x.liquidity?.usd || 0))
    .map(x => ({ dex: String(x.dexId || ''), surum: (x.labels || []).join(' '), h: x.pairAddress, para: duzAdres(ag, x.baseToken?.address || '') === duzAdres(ag, a) ? x.quoteToken?.symbol : x.baseToken?.symbol, usd: x.liquidity?.usd, sem: x.baseToken?.symbol, fiyat: duzAdres(ag, x.baseToken?.address || '') === duzAdres(ag, a) ? Number(x.priceUsd) : 0, d24: x.priceChange?.h24, ds: /^https:\/\/dexscreener\.com\//.test(x.url) ? x.url : '' })); })();
  dsBellek.set(n, { t: Date.now(), p }); p.catch(() => dsBellek.delete(n)); return p;
}
// Dönen: düğmelerin sırasına giren yer ve altına yazılan satır
function havuzYeri(ag, a, s) {
  const b = el('span'), n = el('p', { className: 's' }), gr = el('div'), f = el('div'); f.hidden = true; b.style.display = 'contents'; n.hidden = true;
  (async () => {
    let l = [], olmadi = 0; try { l = await dsHavuz(ag, a); } catch { olmadi = 1; }
    for (const k of havuzKayit(ag, a)) if (!l.some(x => x.h && k.h ? x.h.toLowerCase() === k.h.toLowerCase() : x.dex === k.dex)) l = [...l, k];
    const ad = x => `${SITE[x.dex]?.[0] || x.dex.slice(0, 20) || 'Havuz'}${x.surum ? ' ' + String(x.surum).slice(0, 12).toUpperCase() : ''}`, gor = new Set(), dg = [];
    for (const x of l) { const u = SITE[x.dex]?.[1](ag, a, x.h, x.surum), [y, m] = u ? [u, SITE[x.dex][0]] : x.ds ? [x.ds, 'DexScreener'] : x.yedek ? [x.yedek, AG[ag].tron ? 'TronScan' : 'tarayıcı'] : []; if (!y || gor.has(y)) continue; gor.add(y); if (dg.length < 3) dg.push(disBag(`Havuzu göster · ${m}`, y)); }
    { const p = l.find(x => x.fiyat > 0), th = window.tpTronHavuz?.havuzlarim?.(ag)?.find(k => !k.cekildi && duzAdres(ag, k.adr) === duzAdres(ag, a)), Z = window.tpIzle;
      if (p && Z) { f.textContent = `Fiyat: ${Z.dolar(p.fiyat)}${Number.isFinite(p.d24) ? ` (24 saatte ${Z.yuzde(p.d24)})` : ''}`; f.hidden = false; }
      else if (th) window.tpTronHavuz.fiyat(th).then(v => { if (v) { f.textContent = `Fiyat: 1 ${th.sembol} = ${v} ${th.para}`; f.hidden = false; } }).catch(() => {});
      // İzleme ekranındaki canlı bölümün aynısı: fiyat, son alım satımlar, cüzdan bakiyesi
      if (Z?.AGLAR[ag] && p) { const c = el('button', { type: 'button', textContent: 'Canlı izle' }), y = el('div'); let dur = null; c.setAttribute('aria-expanded', false); gr.after(y); y.style.marginTop = '12px';
        c.onclick = () => { if (dur) { dur(); dur = null; y.replaceChildren(); } else { const ic = el('div'); y.append(ic); const d = Z.kur(ic, { ag, adr: a, sembol: s }); dur = () => { clearInterval(z); d(); }; const z = setInterval(() => { if (!y.isConnected && dur) { dur(); dur = null; } }, 3000); } c.textContent = dur ? 'Canlı izlemeyi kapat' : 'Canlı izle'; c.setAttribute('aria-expanded', !!dur); }; dg.push(c); } }
    const gx = l.find(x => x.ds);                // grafik: en çok likiditesi olan havuz, DexScreener'ın gömülü sayfası. Deneme ağlarında grafik yoktur
    if (gx) {
      const g = el('button', { type: 'button', textContent: 'Grafiği göster' }); g.setAttribute('aria-expanded', false); dg.push(g);
      g.onclick = () => {
        const ac = !gr.firstChild, t = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'; g.textContent = ac ? 'Grafiği gizle' : 'Grafiği göster'; g.setAttribute('aria-expanded', ac); if (!ac) { gr.replaceChildren(); return; }
        const f = el('iframe', { src: `${gx.ds.split('?')[0]}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=${t}&theme=${t}&chartStyle=1&chartType=usd&interval=5`, title: `${s || 'Token'} fiyat grafiği`, loading: 'lazy' }); f.style.cssText = 'display:block;width:100%;height:380px;border:0;border-radius:10px;margin-top:10px'; gr.append(f);
      };
    }
    b.replaceChildren(...dg);
    n.textContent = l.length ? 'Havuz: ' + l.slice(0, 3).map(x => `${ad(x)}${x.para ? ` (${s || 'Token'} / ${String(x.para).slice(0, 12)})` : ''}${x.usd ? `, yaklaşık ${Math.round(x.usd).toLocaleString('tr-TR')} dolar` : ''}`).join(' · ') + (l.length > 3 ? ` ve ${l.length - 3} havuz daha` : '') : olmadi ? 'Havuz bilgisi şu an okunamadı.' : DSAG[ag] ? 'Açık havuz bulunamadı. Yeni havuzun görünmesi biraz sürebilir.' : 'Panelde bu token için açık havuz kaydı yok.'; n.hidden = false;
  })();
  return { b, n, gr, f };
}
const alSat = (ag, a, s) => [...(window.tpAlSat?.dugmeler(ag, a, s) || []), ...(window.tpSahip?.dugme(ag, a, s) || [])];
// Listedeki tokenın altındaki bütün düğmeler
function tokenSatir(ag, a, s) {
  const A = AG[ag], hv = havuzYeri(ag, a, s), kt = kayitTam(ag, a), f = kt?.k.f || {}, sm = f.sureli && !(f.ad === f.sureli.ad && f.sembol === f.sureli.sembol) ? f.sureli : null, kk_ = { ag, adr: a }, d = el('p', { className: 's' }), ts = el('div'); d.setAttribute('role', 'status');
  const dg = (m, is) => { const b = el('button', { type: 'button', textContent: m }); b.onclick = async () => { b.disabled = true; d.textContent = ''; try { await is(); } catch (e) { if (e?.code !== 4001) d.textContent = e?.bizim ? e.message : 'Olmadı, yeniden dene.'; } b.disabled = false; }; return b; };
  const cz = dg('Cüzdanımda göster', async () => { let n = f.ondalik ?? f.dt, sm = f.sembol || s; if (n === undefined || !sm) { const h = tCozHer(A, a), r = await Promise.all([agdanOku(A, h, 'decimals() view returns (uint8)'), agdanOku(A, h, 'symbol() view returns (string)')]); if (r[0] === null) throw hata('Token ağdan okunamadı, yeniden dene.'); n = Number(r[0]); sm = r[1] || sm; } await cuzdanaEkle(A, a, sm, n, f.logo); });
  const ac = (m, ad, p) => dg(m, async () => { if (!window[ad]?.ac) throw hata('Ekran yüklenemedi. Sayfayı yenileyip yeniden dene.'); await window[ad].ac(p); });
  const ac_ = (m, is) => { const b = el('button', { type: 'button', textContent: m }); b.onclick = is; return b; };
  const tsb = el('button', { type: 'button', textContent: A.tron ? 'TronScan' : 'Logo başvurusu' }); tsb.onclick = () => ts.childNodes.length ? ts.replaceChildren() : ts.append((A.tron ? tronscanKutu : basvuruKutu)(ag, a, { ad: f.ad || s || 'Token', sembol: s || 'Token', ...f, ...(f.bag || {}) }));
  const e = el('div', { className: 't' }, ...(f.logo ? [logoResim(f.logo)] : []), el('b', { textContent: f.ad && f.ad !== s ? `${f.ad} (${s})` : s || 'Token' }), ...(f.arz ? [el('div', { className: 's', textContent: `Arz ${BigInt(f.arz).toLocaleString('tr-TR')}` })] : []), el('div', { className: 'm', textContent: a }), hv.f,
    el('div', { className: 'r' }, ...alSat(ag, a, s), ...(YONET[kt?.y] ? [ac_('Lansmanı yönet', () => lansmanYonet(kt.y, kt.k.no))] : []), kopDugme('Adresi kopyala', a), cz, disBag('Tarayıcıda aç', A.ex + (A.tron ? '/token20/' : '/token/') + a), disBag('Token sayfası', tokenSayfasi(ag, a)), kopDugme('Müşteri bağlantısını kopyala', tokenSayfasi(ag, a)), hv.b, ac('Gönder', 'tpTransfer', a), ...(A.tron && window.tpTronHavuz?.YER[ag]?.acik ? [ac('Havuz kur', 'tpTronHavuz', a)] : []), kontratDugme(ag, a, s),
      ...(f.kolay ? [kolayDugme(kk_)] : []), ...(f.deg ? [isimDugme(kk_)] : []), ...(f.mint ? [basimDugme(kk_)] : []), ...(A.tron || !A.test ? [tsb] : []), ...(BOTAG[ag] && [YER, 'egri-lansman'].includes(kt?.y) ? [botDugme(BOTAG[ag], a, s, kt.k.no)] : [])), hv.n, hv.gr, ...(sm ? [el('p', { className: 's', textContent: `Süreli isim: kurulduktan ${sureYaz(sm.sn)} sonra ${sm.ad} (${sm.sembol}) olur.` })] : []), d, ts, listeDugme(ag, a, s));
  if (a === sonEk) e.style.cssText = 'outline:2px solid #40e0d0;outline-offset:6px;border-radius:6px'; return e;
}
let kIz = '';
async function kontratCiz() {
  const ag = seciliAg(), ac = !!ag && location.hash === '#tokenler' && ana.style.display !== 'none'; kk.hidden = !ac; if (!ac) { kIz = sonEk = ekMesaj = ''; return; }
  // Panelin kendi boş liste yazısı: tokenlar bu kutuda dururken "henüz yok" demesin
  if (AG[ag]) for (const p of ana.querySelectorAll('#e-list .hint,#t-list .hint')) if (/^Henüz token yok/.test(p.textContent.trim())) (p.closest('.card') || p).hidden = true;
  if (AG[ag] && !E) return; const l = uretilenler(ag), kal = listeOku(KALDIR).filter(x => x.ag === ag), iz = ag + !!window.tpDogrula + JSON.stringify([l, kal.map(x => x.id), sonEk, l.map(([a]) => havuzKayit(ag, a).length), AG[ag] ? l.map(([a]) => kayitBul(ag, a)) : 0]) + !!window.tpTronHavuz + !!window.tpAlSat + !!window.tpSahip; if (iz === kIz) return; kIz = iz; satirTemizle();
  const sol = SOLAG[ag], ad = (AG[ag] || sol).ad, g = el('input', { id: 'ka', autocomplete: 'off', spellcheck: false, placeholder: sol ? 'Token adresi' : AG[ag].tron ? 'T ile başlayan adres' : '0x ile başlayan adres' }), r = el('div', { className: 'r' }), b = el('button', { type: 'button', textContent: 'Kontratı indir' }), d = el('p', { className: 's' }); d.setAttribute('role', 'status');
  const adrOku = () => {
    let a = g.value.trim(); try { a = sol ? (sol.adr.test(a) ? a : '') : AG[ag].tron ? tGoster(tCoz(a)) : E.getAddress(a); } catch { a = ''; }
    if (!a) { d.textContent = `${ad} için geçerli bir token adresi yaz.`; g.focus(); } return a;
  };
  const secim = () => { const a = adrOku(); if (a) d.textContent = ''; return a && { ag, adr: a }; }, ib = isimDugme(secim), bb = basimDugme(secim);
  b.onclick = async () => {
    const a = adrOku(); if (!a) return;
    b.disabled = true; d.textContent = 'Ağdan okunuyor...'; try { d.textContent = await kontratIndir(ag, a, uretilenler(ag).find(x => x[0] === a)?.[1]); } catch (e) { d.textContent = e?.bizim ? e.message : 'İndirilemedi, yeniden dene.'; } b.disabled = false;
  };
  if (AG[ag]) {                                // Ethereum, Base, BNB, Tron: üstte ekleme, altta bütün özellikleriyle tokenlar
    const e = el('button', { type: 'button', textContent: 'Ekle' }); d.textContent = ekMesaj; e.style.cssText = 'background:#e0115f;border-color:#e0115f;color:#fff;font-weight:700'; g.style.cssText = 'flex:1 1 260px;width:auto';
    e.onclick = async () => {
      const a = adrOku(); if (!a) return; e.disabled = true; ekMesaj = ''; d.textContent = 'Ağdan okunuyor...';
      try { const m = await tokenEkle(ag, a); if (seciliAg() !== ag) return; ekMesaj = m; sonEk = a; kIz = ''; await kontratCiz(); } catch (x) { d.textContent = x?.bizim ? x.message : 'Ağ şu an yanıt vermedi, yeniden dene.'; } e.disabled = false;
    };
    g.onkeydown = x => { if (x.key === 'Enter') e.click(); }; r.append(g, e); if (sonEk) l.sort((x, y) => (y[0] === sonEk) - (x[0] === sonEk));
    kr.replaceChildren(el('style', { textContent: kok.querySelector('style').textContent }), el('div', { className: 'k' }, el('h3', { textContent: `Tokenların · ${ad}` }), el('label', { htmlFor: 'ka', textContent: 'Token ekle' }), r, el('p', { className: 's', textContent: 'Listeden kaldırdığın ya da başka yerde kurulmuş tokenın adresini yaz. Yakma, gönderme ve diğer düğmeleri altında çıkar.' }), d,
      ...(l.length ? l.map(([a, s]) => tokenSatir(ag, a, s)) : [el('p', { className: 's', textContent: 'Bu ağda listende token yok. Kolay Üret\'ten kurabilir ya da yukarıdan ekleyebilirsin.' })]), ...kaldirilanlar(kal), ...(window.tpDogrula ? [window.tpDogrula.kutu(ag)] : []))); return;
  }
  r.append(b, ib, bb); g.onkeydown = e => { if (e.key === 'Enter') b.click(); };
  kr.replaceChildren(el('style', { textContent: kok.querySelector('style').textContent }), el('div', { className: 'k' }, el('h3', { textContent: `Tokenların · ${ad}` }),
    ...(l.length ? l.map(([a, s]) => { const hv = havuzYeri(ag, a, s); return el('div', { className: 't' }, el('b', { textContent: s || 'Token' }), el('div', { className: 'm', textContent: a }), hv.f, el('div', { className: 'r' }, ...alSat(ag, a, s), hv.b, kontratDugme(ag, a, s), isimDugme({ ag, adr: a }), basimDugme({ ag, adr: a })), hv.n, hv.gr, listeDugme(ag, a, s)); }) : [el('p', { className: 's', textContent: 'Bu ağda bu tarayıcıda kayıtlı token yok. Adresini yazarak kontratını indirebilir ya da ismini değiştirebilirsin.' })]),
    el('label', { htmlFor: 'ka', textContent: 'Listede olmayan token' }), g, r, d, ...kaldirilanlar(kal)));
}
const kaldirilanlar = kal => kal.length ? [el('details', {}, el('summary', { textContent: `Kaldırılanlar (${kal.length})` }), ...kal.map(x => { const b = el('button', { type: 'button', textContent: 'Geri getir' }); b.onclick = () => geriGetir(x.id); return el('div', { className: 't' }, el('b', { textContent: x.ad || 'Token' }), el('div', { className: 'm', textContent: x.adr || 'Oluşmamış token' }), el('div', { className: 'r' }, b)); }))] : [];

// Tokenı logosuyla cüzdana ekler: true eklendi, false vazgeçildi ya da cüzdan desteklemiyor
async function cuzdanaEkle(A, adr, sembol, ondalik, logo) {
  const c = await bagla(A), params = { type: A.tron ? 'trc20' : 'ERC20', options: { address: adr, symbol: sembol, decimals: ondalik, ...(logo ? { image: logoAdresi(logo) } : {}) } };
  if (A.tron && tronCuzdan() === mm) throw hata('MetaMask, Tron tokenlarını siteden eklemeyi desteklemiyor. Adresi kopyalayıp MetaMask\'ta elle ekle.');
  // Trust, Tron'da bu isteği boş yanıtla geçer: hiçbir şey eklemez ama hata da vermez
  if (A.tron && tronTrust(tronCuzdan())) throw hata('Trust Wallet, Tron\'da siteden token eklemeyi desteklemiyor. Adresi kopyalayıp Trust Wallet\'ta elle ekle. Orada logo çıkmayabilir, TronLink\'te görünür.');
  // TronScan'de kaydı olmayan token TronLink'te "Invalid Asset" çıkar. TronScan yanıt vermezse cüzdana yine sorulur
  if (A.tron && await tronscanOku(A.test ? 'tron-nile' : 'tron-main', adr).catch(() => 1) === null) throw hata('TronScan bu tokenı henüz kaydetmedi, o yüzden TronLink ekleyemez. Yeni tokenlarda yaklaşık 15 dakika sürer, sonra yeniden dene. Token sağlam, beklerken kullanabilirsin.');
  const r = await (A.tron ? tronCuzdan() : c.p).request({ method: 'wallet_watchAsset', params });
  return !(r === false || r?.code === 4001);
}
const basimDugme = k => { const b = el('button', { type: 'button', textContent: 'Token bas' }); b.onclick = () => { const t = typeof k === 'function' ? k() : k; if (t) window.tpBasim ? window.tpBasim.ac(t) : bilgiVer('Token basma ekranı yüklenemedi. Sayfayı yenileyip yeniden dene.'); }; return b; };
const kolayDugme = k => { const b = el('button', { type: 'button', textContent: 'Kolaylıklar' }); b.onclick = () => { const t = typeof k === 'function' ? k() : k; if (t) window.tpKolaylik ? window.tpKolaylik.ac(t) : bilgiVer('Kolaylıklar ekranı yüklenemedi. Sayfayı yenileyip yeniden dene.'); }; return b; };
const yetkiDugme = k => [...(k.f.kolay ? [kolayDugme(k)] : []), ...(k.f.deg ? [isimDugme(k)] : []), ...(k.f.mint ? [basimDugme(k)] : [])];   // token kurulurken açık bırakılan yetkiler
const isimDugme = k => { const b = el('button', { type: 'button', textContent: 'İsmi değiştir' }); b.onclick = () => { const t = typeof k === 'function' ? k() : k; if (t) isimAc(t); }; return b; };
const isimAc = k => window.tpIsim ? window.tpIsim.ac(k) : bilgiVer('İsim ekranı yüklenemedi. Sayfayı yenileyip yeniden dene.');
// Zincirde okunan yeni ad panel kaydına da yazılır
function isimKaydet(ag, adr, ad, sembol) {
  const h = duzAdres(ag, adr), es = a => typeof a === 'string' && duzAdres(ag, a) === h; let oldu = false;
  const yaz_ = (y, f) => { const l = listeOku(y); let d = false; for (const x of l) if (f(x)) d = true; if (d) try { localStorage.setItem(y, JSON.stringify(l)); oldu = true; } catch { } };
  const koy = (o, a, v) => typeof o[a] === 'string' && o[a] !== v ? (o[a] = v, true) : false;
  for (const y of KENDI) yaz_(y, x => x?.ag === ag && x.f && es(x.adr) && [koy(x.f, 'ad', ad), koy(x.f, 'sembol', sembol)].some(Boolean));
  for (const y of panelKayit(ag)) yaz_(y, x => !!x && typeof x === 'object' && es(x.mint || x.a) && [koy(x, 'name', ad), koy(x, 'symbol', sembol)].some(Boolean));
  if (oldu) listeDegisti();
}
/* ---------- tek liste: biten tokenlar yalnızca Tokenlerim'de durur ---------- */
// Üretim ve lansman ekranlarının altında süren, yarım kalan, bu oturumda kurulan ve "Lansmanı yönet" ile açılan kayıt görünür. Gerisi istenirse orada da açılır
const ACILIS = Date.now(), suz = {};
function listeSuz(ekran, l, yer, ciz) {
  const d = suz[ekran] ||= {}, gor = l.filter(k => k.durum !== 'tamam' || d.hep || k.no === d.no || parseInt(k.no) > ACILIS), gizli = l.length - gor.length; let n = yer.previousElementSibling; if (!n?.hasAttribute('data-suz')) { n = el('div'); n.setAttribute('data-suz', ''); yer.before(n); }
  const git = el('button', { type: 'button', textContent: 'Tokenlerim\'i aç' }), ac = el('button', { type: 'button', textContent: d.hep ? 'Buradaki listeyi kapat' : 'Burada da göster' }); git.onclick = () => document.querySelector('nav a[href="#tokenler"]')?.click(); ac.onclick = () => { d.hep = !d.hep; if (!d.hep) d.no = ''; ciz(); };
  n.replaceChildren(...(gizli || d.hep ? [el('p', { className: 's', textContent: d.hep ? 'Bütün kayıtlar aşağıda. Aynı tokenlar Tokenlerim\'de de durur.' : `${gizli} kayıt Tokenlerim'de duruyor. Her ağın tokenı kendi ağında görünür.` }), el('div', { className: 'r' }, git, ac)] : [])); return gor;
}
const YONET = { 'tek-kisilik': ['#solo', 'tekKisilik'], 'egri-lansman': ['#dbc', 'egriLansman'], 'flap-lansman': ['#flap', 'flapLansman'] };
function lansmanYonet(y, no) {
  const [h, id] = YONET[y], d = suz[y] ||= {}; d.no = no; document.querySelector(`nav a[href="${h}"]`)?.click(); dispatchEvent(new Event('tp-liste'));
  setTimeout(() => document.getElementById(id)?.shadowRoot?.getElementById('lk')?.scrollIntoView({ block: 'start' }), 900);
}
const baglanti = k => AG[k.ag].ex + (AG[k.ag].tron ? '/token20/' + tGoster(k.adr) : '/token/' + E.getAddress(k.adr));
function listeCiz() {
  satirTemizle(); const tum = liste(); $('lk').hidden = !tum.length; const l = listeSuz(YER, tum, $('l'), listeCiz);
  $('l').replaceChildren(...l.map(k => {
    const A = AG[k.ag]; if (!A) return '';
    const s = el('div', { className: 't' }, ...(k.f.logo ? [logoResim(k.f.logo)] : []), el('b', { textContent: `${k.f.ad} (${k.f.sembol})` }), el('div', { className: 's', textContent: `${A.ad}, arz ${BigInt(k.f.arz).toLocaleString('tr-TR')}` }));
    if (k.durum !== 'tamam') { s.append(el('div', { textContent: k.durum === 'olmadi' ? 'Oluşmadı.' : 'Sonucu bekleniyor...' })); if (k.durum === 'olmadi') s.append(listeDugme(k.ag, '', k.f.sembol, k.no)); return s; }
    const adr = goster(A, k.adr), kop = el('button', { type: 'button', textContent: 'Adresi kopyala' });
    kop.onclick = async () => { try { await navigator.clipboard.writeText(adr); kop.textContent = 'Kopyalandı'; } catch { kop.textContent = 'Kopyalanamadı, elle seç'; } setTimeout(() => { kop.textContent = 'Adresi kopyala'; }, 2000); };
    const cz = el('button', { type: 'button', textContent: 'Cüzdanımda göster' });
    cz.onclick = async () => { cz.disabled = true; try {
      await cuzdanaEkle(A, adr, k.f.sembol, k.f.ondalik, k.f.logo);
    } catch (e) { if (e?.code !== 4001) yaz(e?.bizim ? e.message : 'Cüzdana eklenemedi. Adresi kopyalayıp cüzdanında "token ekle" bölümüne yapıştır.', 1); } cz.disabled = false; };
    const ts = el('div'), tsb = el('button', { type: 'button', textContent: A.tron ? 'TronScan' : 'Logo başvurusu' }); tsb.onclick = () => ts.childNodes.length ? ts.replaceChildren() : ts.append((A.tron ? tronscanKutu : basvuruKutu)(k.ag, adr, k.f));
    s.append(el('div', { className: 'm', textContent: adr }), el('div', { className: 'r' }, kop, cz, el('a', { className: 'b', href: baglanti(k), target: '_blank', rel: 'noopener', textContent: 'Tarayıcıda aç' }), disBag('Token sayfası', tokenSayfasi(k.ag, adr)), kontratDugme(k.ag, adr, k.f.sembol), ...yetkiDugme(k), ...(A.tron || !A.test ? [tsb] : []), ...(BOTAG[k.ag] ? [botDugme(BOTAG[k.ag], adr, k.f.sembol, k.no)] : [])));
    if (k.f.sureli && !(k.f.ad === k.f.sureli.ad && k.f.sembol === k.f.sureli.sembol)) s.append(el('p', { className: 's', textContent: `Süreli isim: kurulduktan ${sureYaz(k.f.sureli.sn)} sonra ${k.f.sureli.ad} (${k.f.sureli.sembol}) olur.` }));
    s.append(ts);
    s.append(listeDugme(k.ag, adr, k.f.sembol, k.no));
    return s;
  }));
}
async function bitir(k, yeni) {
  const soyle = (m, h) => { if (yeni || !mesgul) yaz(m, h); };   // yarım kalan üretim, süren üretimin mesajını ezmez
  const sonuc = await bekle(k, m => soyle(m)), A = AG[k.ag];
  if (sonuc === 'belirsiz') { soyle('Sonuç henüz belli değil. Yeniden üretme. Sayfayı biraz sonra yenile, kaldığı yerden bakar.', 1); return; }
  k.durum = sonuc; delete k.imzali; kaydet(k);
  if (sonuc === 'olmadi') { listeCiz(); soyle('İşlem ağda gerçekleşmedi, token oluşmadı. Yeniden deneyebilirsin.', 1); return; }
  let tam = false; for (let n = 0; n < 5 && !tam; n++) try { tam = await kontrol(A, k.adr, k.f); if (!tam) await bek(2000); } catch { await bek(2000); }
  listeCiz();
  soyle([el('b', { textContent: `${k.f.ad} hazır.` }), el('div', { className: 'm', textContent: goster(A, k.adr) }), tam ? 'Kontrol edildi: ad, sembol ve arz doğru, tamamı cüzdanında.' + (k.f.logo ? ' Logo kaydı da yapıldı.' : '') : 'Token oluştu ama son kontrol yapılamadı. Tarayıcıda aç bağlantısından bak.', ...(BOTAG[k.ag] ? [el('div', { className: 'r' }, botDugme(BOTAG[k.ag], goster(A, k.adr), k.f.sembol, k.no))] : [])]);
  // TronLink yeni tokenı TronScan'de kaydolmadan eklemez ("Invalid Asset"); Tron'da pencere kendiliğinden açılmaz
  if (A.tron) { if (yeni || !mesgul) $('d').append(el('p', { textContent: TRONNOT })); if (yeni) tronscanIzle(k.ag, goster(A, k.adr), { ...k.f }, m => yaz(m), () => !mesgul); }
  else if (yeni) await cuzdanaEkle(A, goster(A, k.adr), k.f.sembol, k.f.ondalik, k.f.logo).catch(() => {});
  dogrula();
}
async function uret() {
  if (mesgul) return; if (agAnahtar() !== acikAg) { agDegis(); return; } mesgul = true; $('uret').disabled = net.disabled = true;
  try {
    const f = oku(), ag = acikAg, A = AG[ag]; if (!f.bilgiAcik && !logoVar(f.ad + '|' + f.sembol)) throw hata('Logo seçmedin, token logosuz kurulur ve sonradan eklenemez. ' + logoKural() + ' Logosuz kurmak istiyorsan düğmeye bir daha bas.');
    const ist = A.tron ? adk.oku() : null; yaz('Hazırlanıyor...'); await yukle(); if (ozelMi(f)) await ozelYukle(f);
    const imza = [ag, f.ad, f.sembol].join('|'), ayni = liste().find(k => k.durum !== 'olmadi' && [k.ag, k.f.ad, k.f.sembol].join('|') === imza);
    if (ayni && onayli !== imza) { onayli = imza; throw hata(ayni.durum === 'tamam' ? 'Bu ad ve sembolle bu ağda zaten bir token ürettin. İkincisini istiyorsan düğmeye bir daha bas.' : 'Bu token\'ın üretimi sürüyor, sonucu bekle. Yine de ikincisini istiyorsan düğmeye bir daha bas.'); }
    onayli = '';
    yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); f.sahip = c.adr; if (A.tron) f.tron = 1;
    // MetaMask'ın Tron imzacısı şimdilik kontrat kuran işlemi tanımıyor: logo yüklenmeden ve adres aranmadan söylenir
    if (A.tron && tronCuzdan() === mm && !mmDenensin) { mmDenensin = true; throw hata(MMYOK + (tronIc() ? ' Yukarıdaki "Değiştir" ile TronLink\'i seç.' : '') + ' Token oluşturulmadı. MetaMask\'ı yeni güncellediysen düğmeye bir daha basıp deneyebilirsin.'); }
    yaz('Ağ ücreti ve bakiye kontrol ediliyor...'); f.bilgi = meta ? 'ipfs://' + 'x'.repeat(59) : ''; let u = await ucret(A, f);
    const bak = A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: '41' + c.adr.slice(2) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest'));
    if (bak < u.ust) throw hata(`Cüzdanda yeterli ${A.para} yok. En az ${sayiYaz(u.ust, u.hane)} ${A.para} gerekli, sende ${sayiYaz(bak, u.hane)} ${A.para} var. Token oluşturulmadı.`);
    if (!depoVar()) throw hata(DEPODOLU);
    if (meta) { yaz('Logo ve bilgiler yükleniyor...'); const y = await bilgiYukle(f, meta); f.bilgi = y.bilgi; f.logo = y.logo; u = await ucret(A, f); }
    const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, f, durum: 'bekliyor' }; let kayitli = true;
    const onayYaz = () => yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}), arz ${BigInt(f.arz).toLocaleString('tr-TR')}, ağ ücreti en çok ${sayiYaz(u.ust, u.hane)} ${A.para}.`); if (!ist) onayYaz();
    if (A.tron) {
      const blok = await istek(A, '/wallet/getnowblock', {}), t = await adresAra(f, blok, u.limit, Math.max(Date.now(), blok.block_header.raw_data.timestamp), ist, yaz); if (ist) onayYaz();
      const im = await tronBul().trx.sign(structuredClone(t.tx));
      const s = im?.signature?.[0]?.replace(/^0x/, '');
      if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== t.tx.txID) throw hata('Cüzdan işlemi imzalamadı. Token oluşturulmadı.');
      Object.assign(k, { hash: t.tx.txID, adr: t.adres, son: t.son, imzali: byt(1, t.tx.raw_data_hex) + byt(2, s.toLowerCase()) });
      if (!kaydet(k)) throw hata(DEPODOLU); listeCiz(); yaz('Ağa gönderiliyor...');
      const g = await istek(A, '/wallet/broadcasthex', { transaction: k.imzali }).catch(() => null);
      if (g && !g.result && g.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(g.code)) { k.durum = 'olmadi'; kaydet(k); listeCiz(); throw hata('Tron ağı işlemi kabul etmedi, token oluşturulmadı. Neden: ' + (/BAND/.test(g.code) ? 'TRX yetersiz.' : g.code)); }
    } else {
      const once = Number(await rpc(A, 'eth_getTransactionCount', c.adr, 'latest'));
      k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: c.adr, data: '0x' + kurulum(f), gas: '0x' + u.gaz.toString(16), value: '0x0', ...u.alan }] });
      if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden üretmeden önce cüzdanındaki son işlemlere bak.');
      k.once = once; kayitli = kaydet(k); listeCiz();
    }
    yaz('Onaylandı, ağda oluşturuluyor. Genelde bir dakikadan kısa sürer...' + (kayitli ? '' : ' Kayıt tutulamadı, bitene kadar sayfayı kapatma. İşlem numarası: ' + k.hash)); await bitir(k, true);
  } catch (e) {
    const m = e?.message || String(e); if (e?.pin) $('pk').hidden = false;
    yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Token oluşturulmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m, 1);
  }
  mesgul = false; $('uret').disabled = net.disabled = false;
}
// Başka ekranların kendi içinde sabit arzlı token kurması için (EVM). Kayıt burada tutulur: sayfa kapansa da token listede kalır
async function sabitUret(ag, c, f, m, soyle) {
  const A = AG[ag]; await yukle(); f.sahip = c.adr; f.bilgi = m ? 'ipfs://' + 'x'.repeat(59) : ''; if (!depoVar()) throw hata(DEPODOLU);
  let u = await ucret(A, f); const bak = BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest')); if (bak < u.ust) throw hata(`Cüzdanda yeterli ${A.para} yok. En az ${sayiYaz(u.ust, u.hane)} ${A.para} gerekli. Token oluşturulmadı.`);
  if (m) { soyle('Logo yükleniyor...'); const y = await bilgiYukle(f, m); f.bilgi = y.bilgi; f.logo = y.logo; u = await ucret(A, f); }
  const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, f, durum: 'bekliyor', once: Number(await rpc(A, 'eth_getTransactionCount', c.adr, 'latest')) };
  soyle(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${f.ad} (${f.sembol}) tokenının oluşturulması.`);
  k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: c.adr, data: '0x' + kurulum(f), gas: '0x' + u.gaz.toString(16), value: '0x0', ...u.alan }] });
  if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden denemeden önce cüzdanındaki son işlemlere bak.');
  kaydet(k); listeCiz(); soyle('Token oluşturuluyor. Sayfayı kapatma...'); const sonuc = await bekle(k, soyle);
  if (sonuc === 'belirsiz') throw hata('Token işleminin sonucu henüz belli değil. Yeniden oluşturma, sayfayı biraz sonra yenile: oluştuysa token listesinde çıkar.');
  k.durum = sonuc; kaydet(k); listeCiz(); if (sonuc === 'olmadi') throw hata('Token ağda oluşmadı, yalnızca ağ ücreti gitmiş olabilir. Yeniden deneyebilirsin.'); dogrula(); return k;
}
$('uret').before(tronSatir()); $('f').onsubmit = e => { e.preventDefault(); uret(); };
$('ar').oninput = () => { const n = arzOku($('ar').value); $('arb').textContent = n ? okunus(n).replace('.', ',') + ' adet' : ''; };
$('ar').oninput();
const degYaz = () => {
  const z = $('sr').checked, v = $('dg').checked, m = $('mn').checked, o = $('ko').checked, bd = o && $('bd').checked; $('kon').hidden = !o; $('dgn').hidden = !v; $('mnn').hidden = !m; $('srn').hidden = !z;
  if (o) { $('yet').textContent = `Dondurma, vergi ve başkasının tokenına dokunma yoktur. ${m ? '' : 'Sonradan token basılamaz. '}Senin yetkin, sen bırakana kadar: satışı açıp kapatmak, kontrata yanlışlıkla geleni kurtarmak, yardımcı yazmak${m ? ', yeni token basmak' : ''}${v ? ', adı ve sembolü değiştirmek' : ''}${bd ? ', logo ve bilgileri değiştirmek' : ''}.${bd ? '' : ' Logosu sonradan değiştirilemez.'}`; return; }
  $('yet').textContent = z ? 'Sonradan token basma, dondurma, vergi ya da yönetici yetkisi yoktur. Ad ve sembol yalnızca süre dolunca bir kez değişir, arzı ve logosu değiştirilemez.' : !v && !m ? 'Sonradan token basma, dondurma, vergi ya da yönetici yetkisi yoktur. Adı, arzı ve logosu sonradan değiştirilemez.'
    : `${m ? 'Dondurma ve vergi yoktur.' : 'Sonradan token basma, dondurma ya da vergi yoktur.'} Senin yetkin, sen kapatana kadar ${[m && 'yeni token basmak', v && 'adı ve sembolü değiştirmek'].filter(Boolean).join(' ve ')}. ${m ? 'Logosu' : 'Arzı ve logosu'} sonradan değiştirilemez.`;
};
$('srs').oninput = () => { const n = sureOku($('srs').value); $('srt').textContent = n ? `= ${sureYaz(n)}` : SURENOT; }; $('srs').oninput();
// Süreli isim ayrı bir kontrattır, diğer iki seçenekle birlikte kurulmaz
$('sr').onchange = () => { if ($('sr').checked) $('dg').checked = $('mn').checked = $('ko').checked = false; degYaz(); if (acikAg) ucretYaz(); };
$('bd').onchange = degYaz;
$('dg').onchange = $('mn').onchange = $('ko').onchange = () => { if ($('dg').checked || $('mn').checked || $('ko').checked) $('sr').checked = false; degYaz(); if (acikAg) ucretYaz(); }; degYaz();
$('lo').onchange = () => { const d = $('lo').files[0]; $('on2').hidden = !d; $('loB').textContent = d ? 'Logoyu değiştir' : 'Logo seç'; if (d) $('on2').src = URL.createObjectURL(d); if (d && !pinVar()) $('pk').hidden = false; };

/* ---------- referans token (Tron): özellikleri ağdan okur, formu doldurur; hiçbir şey imzalatmaz ---------- */
const REFNOT = $('rfd').textContent; let refNo = 0;
function refSil() { refNo++; $('rf').value = ''; $('rfd').textContent = REFNOT; $('rfB').disabled = false; }
async function refOku(ag, adr) {
  await yukle(); const A = AG[ag], T0 = '41' + adr.slice(2), k = E.AbiCoder.defaultAbiCoder();
  const cagir = async s => { const x = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: T0, data: s }); return x?.result?.result && x.constant_result?.[0] ? '0x' + x.constant_result[0] : ''; };
  const sozcuk = h => { try { return k.decode(['string'], h)[0]; } catch { try { return E.decodeBytes32String(h); } catch { return ''; } } };
  const c = await istek(A, '/wallet/getcontract', { value: T0 }); if (!c?.bytecode && !c?.contract_address) throw hata('Bu adreste token yok. Adresi ve üstte seçili ağı kontrol et.');
  const [ad, se, on, arz] = await Promise.all(['06fdde03', '95d89b41', '313ce567', '18160ddd'].map(cagir));
  if (!/^0x[0-9a-f]{64}$/i.test(on) || !/^0x[0-9a-f]{64}$/i.test(arz)) throw hata('Bu adres bir TRC20 token değil.');
  const kod = String(c.bytecode || '').toLowerCase(), adlar = (c.abi?.entrys || []).map(x => String(x.name || '')), var_ = (re, ...s) => adlar.some(x => re.test(x)) || s.some(x => kod.includes('63' + x));
  return { ad: sozcuk(ad), sembol: sozcuk(se), on: Number(BigInt(on)), ham: BigInt(arz), mint: var_(/^(mint|issue)$/i, '40c10f19', 'a0712d68', 'cc872b66'), dondur: var_(/^(pause|freeze|addBlackList|blacklist)/i, '8456cb59', '0ecb93c0'), vergi: adlar.some(x => /(tax|basisPointsRate|setFee|setParams)/i.test(x)), vekil: adlar.some(x => /^(implementation|upgradeTo)/i.test(x)) };
}
async function refCek() {
  const ag = acikAg, d = $('rfd'), no = ++refNo; let adr; if (mesgul || !AG[ag]?.tron) return;
  d.textContent = 'Token ağdan okunuyor...'; try { await yukle(); } catch { d.textContent = 'Gerekli dosyalar yüklenemedi. İnternetini kontrol edip yeniden dene.'; return; } if (no !== refNo) return;
  try { adr = tCoz($('rf').value.trim()); } catch { adr = ''; } if (!adr) { d.textContent = 'Token adresini kontrol et. T ile başlar, 34 karakterdir.'; $('rf').focus(); return; }
  $('rfB').disabled = true; d.textContent = 'Token ağdan okunuyor...';
  try {
    const t = await refOku(ag, adr); if (no !== refNo || mesgul) return;
    const uygun = t.on <= 18, tam = uygun ? t.ham / 10n ** BigInt(t.on) : 0n, arzOldu = tam > 0n && String(tam).length <= 30;
    if (arzOldu) { $('ar').value = String(tam).replace(/\B(?=(\d{3})+$)/g, '.'); $('ar').oninput(); }
    if (uygun) $('on').value = String(t.on);
    $('mn').checked = t.mint; $('mn').onchange();
    const kendi = liste().find(x => x.ag === ag && x.adr && x.f && x.adr.toLowerCase() === adr.toLowerCase());
    if (kendi) { $('ad').value = kendi.f.ad; $('se').value = kendi.f.sembol; for (const [i, a] of [['ac', 'ac'], ['si', 'site'], ['xx', 'x'], ['tg', 'tg']]) if (kendi.f[a]) $(i).value = kendi.f[a]; }
    const p = m => el('div', { textContent: m }), eksik = [t.dondur && 'dondurma', t.vergi && 'vergi ya da kesinti'].filter(Boolean);
    d.replaceChildren(el('b', { textContent: `Okunan token: ${(t.ad || 'adsız').slice(0, 60)} (${(t.sembol || '?').slice(0, 20)})` }),
      p(arzOldu ? `Toplam arz: ${$('ar').value}` : 'Toplam arz aktarılamadı, elle yaz.'), p(uygun ? `Ondalık: ${t.on}` : `Ondalığı ${t.on}. Panel en çok 18 kurabilir, elle ayarla.`), p(`Sonradan basılabilir: ${t.mint ? 'evet, kutusu işaretlendi' : 'görünmüyor'}`),
      ...(eksik.length ? [p(`Bu tokende ${eksik.join(' ve ')} özelliği de var. Panelin kontratlarında bu yoktur, aktarılmadı.`)] : []), ...(t.vekil ? [p('Bu token başka bir kontrat üzerinden çalışıyor, bazı özellikleri görünmeyebilir.')] : []),
      p(kendi ? 'Kendi tokenın olduğu için ad, sembol ve bilgiler de dolduruldu.' : 'Ad, sembol ve logoyu kendi tokenın için sen gir.'));
  } catch (e) { if (no === refNo) d.textContent = e?.bizim ? e.message : 'Token şu an okunamadı. Biraz sonra yeniden dene.'; }
  if (no === refNo) $('rfB').disabled = false;
}
$('rfB').onclick = refCek; $('rf').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); refCek(); } };

/* ---------- menü ---------- */
// Yazılar kalınca; satır aralığı yalnızca fareyle kullanılan ekranda daralır, telefonda dokunma payı aynı kalır
document.head.append(el('style', { textContent: 'nav a{font-weight:600!important}@media(hover:hover) and (pointer:fine) and (min-width:801px){nav{row-gap:0!important}nav a{min-height:0!important;padding-top:5px!important;padding-bottom:5px!important;margin-top:0!important;margin-bottom:0!important;line-height:1.5!important}}' }));
document.head.append(el('style', { textContent: 'nav[data-kolay] a:not(#kolayNav){background:transparent!important;color:inherit!important}' }));
// Menü tarafı üst çubuk gibi lacivert, yazılar beyaz, seçili satır turkuaz. Seçili satır, panelin ve ekranların verdiği dolu zeminden bulunur
document.head.append(el('style', { textContent: 'nav{background:#0b1f4b!important;color:#fff!important}nav a{color:#fff!important;transition:none!important}nav:not([data-olc]) a:hover:not([data-turkuaz]){background:rgba(255,255,255,.14)!important}nav a[data-turkuaz]{background:#40e0d0!important;color:#0b1f4b!important}nav a:focus-visible{outline:3px solid #fff!important;outline-offset:-3px}html[data-menu-sol] nav{margin-left:var(--menu-kay)!important;width:var(--menu-en)!important;max-width:none!important;box-sizing:border-box!important}html[data-menu-dikey] :is(#kontratKutu,#yedekKutu){grid-column:2}#menuZemin{position:fixed;left:0;top:0;bottom:0;z-index:-1;background:#0b1f4b;pointer-events:none}' }));
const zemin = el('div', { id: 'menuZemin', hidden: true }); zemin.setAttribute('aria-hidden', 'true'); document.body.append(zemin);
const menuBoya = () => {
  const n = document.querySelector('nav'); if (!n) return; const b = [...n.querySelectorAll('a')], once = b.find(x => x.hasAttribute('data-turkuaz'));
  once?.removeAttribute('data-turkuaz'); n.setAttribute('data-olc', '');   // ölçerken üzerine gelme rengi karışmasın
  const dolu = x => { const m = getComputedStyle(x).backgroundColor.match(/[\d.]+/g) || []; return m.length === 3 || Number(m[3]) > .5; };
  const sec = b.find(dolu); n.removeAttribute('data-olc'); sec?.setAttribute('data-turkuaz', '');
  const h = document.documentElement; h.removeAttribute('data-menu-sol');   // önce asıl yerinden ölçülür, sonra genişliği değişmeden sol kenara yaslanır
  const r = n.getBoundingClientRect(), dikey = r.height > 300 && r.width < innerWidth / 2, m = ana.getBoundingClientRect();
  const kay = dikey && r.left > 8; if (kay) { h.style.setProperty('--menu-kay', 8 - r.left + 'px'); h.style.setProperty('--menu-en', r.width + 'px'); h.setAttribute('data-menu-sol', ''); }
  h.toggleAttribute('data-menu-dikey', dikey); zemin.hidden = !dikey; if (dikey) zemin.style.width = kay ? Math.round(r.width + 16) + 'px' : Math.round(m.width ? Math.min(r.right + 12, Math.max(r.right, m.left - 8)) : r.right + 12) + 'px';
};
new MutationObserver(menuBoya).observe(document.querySelector('nav') || document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'aria-current', 'data-kolay', 'data-egri', 'data-tek', 'data-karsilik', 'data-secili', 'data-izleme', 'data-toplu', 'data-transfer', 'data-flap'] });
document.addEventListener('click', () => setTimeout(menuBoya, 0), true); addEventListener('resize', menuBoya); addEventListener('hashchange', () => setTimeout(menuBoya, 0)); setInterval(menuBoya, 1000); menuBoya();
const goz = a => {
  kutu.hidden = !a; ana.style.display = a ? 'none' : '';
  const n = document.querySelector('nav'); n?.toggleAttribute('data-kolay', a);
  const b = document.getElementById('kolayNav'); if (b) { b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : ''; if (a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
};
const menu = () => {
  const n = document.querySelector('nav'), var_ = document.getElementById('kolayNav'), ag = agAnahtar();
  if (!n) return;
  if (!ag) { var_?.remove(); return; }
  if (!var_) { const a = el('a', { id: 'kolayNav', href: '#kolay', textContent: 'Kolay Üret' }); a.onclick = e => { e.preventDefault(); e.stopPropagation(); goz(true); }; const ilk = n.querySelector('a'); if (ilk) ilk.after(a); else n.append(a); if (!kutu.hidden) goz(true); }
};
const agDegis = () => {
  const ag = agAnahtar(); menu(); if (!ag) { acikAg = ''; if (!kutu.hidden) goz(false); return; }
  if (ag !== acikAg) { acikAg = ag; onayli = ''; const A = AG[ag]; $('b').textContent = `${A.ad} ağında token üret`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; adk.goster(!!A.tron); $('rfk').hidden = !A.tron; refSil(); if (!mesgul) yaz(''); ucretYaz(); }
};
net.addEventListener('change', () => setTimeout(agDegis, 0));
document.addEventListener('click', e => { const a = e.target.closest?.('nav a'); if (a && a.id !== 'kolayNav' && a.id !== 'botNav' && !kutu.hidden) goz(false); }, true);
new MutationObserver(menu).observe(document.querySelector('nav') || document.body, { childList: true });
if (agAnahtar()) agDegis();
// Panel ağı kendisi de değiştirir (açılışta kayıtlı ağ, onayda Vazgeç): ekran her zaman seçili ağı göstersin
setInterval(() => { if (!mesgul && agAnahtar() !== acikAg) agDegis(); else menu(); }, 400);
/* ---------- üst düğmeler: RPC, GitHub ve IPFS bütün ağlarda görünür ---------- */
document.head.append(el('style', { textContent: '#rpcb,#ghb,#ipb{display:block!important}#cuzSec{border:0;border-radius:16px;padding:24px;width:min(400px,calc(100vw - 32px));background:#fff;color:#0b1f4b;font:16px/1.5 system-ui,sans-serif}#cuzSec::backdrop{background:rgba(11,31,75,.5)}#cuzSec h2{margin:0 0 14px;font-size:20px}#cuzSec div{display:grid;gap:8px}#cuzSec button{display:flex;gap:12px;align-items:center;min-height:50px;font:inherit;font-weight:700;border-radius:10px;border:1px solid #d0d8e8;background:#fff;color:inherit;padding:8px 16px;cursor:pointer}#cuzSec img{width:28px;height:28px;border-radius:6px}#rpcAyar{border:0;border-radius:16px;padding:24px;width:min(460px,calc(100vw - 32px));background:#fff;color:#0b1f4b;font:16px/1.5 system-ui,sans-serif}#rpcAyar::backdrop{background:rgba(11,31,75,.5)}#rpcAyar h2{margin:0 0 8px;font-size:22px}#rpcAyar p{margin:8px 0}#rpcAyar input{width:100%;box-sizing:border-box;min-height:46px;font:inherit;border:1px solid #d0d8e8;border-radius:10px;padding:8px 12px;background:#fff;color:inherit}#rpcAyar div{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#rpcAyar button{min-height:44px;font:inherit;font-weight:700;border-radius:10px;border:1px solid #d0d8e8;background:#fff;color:inherit;padding:8px 16px;cursor:pointer}#rpcAyar button.a{background:#e0115f;border-color:#e0115f;color:#fff}' }));
// Panelin kendi RPC ayarı yalnızca Solana içindir; diğer ağlarda bu ekranların kullandığı sunucu seçilir
const RPCYER = 'tp-rpc', rpcOku = () => { try { return JSON.parse(localStorage.getItem(RPCYER)) || {}; } catch { return {}; } };
const hazirRpc = Object.fromEntries(Object.entries(AG).map(([k, a]) => [k, a.rpc]));
const rpcUygula = () => { const o = rpcOku(); for (const k in AG) AG[k].anahtar_ = k, AG[k].rpc = typeof o[k] === 'string' && /^https:\/\//.test(o[k]) ? [o[k], ...hazirRpc[k]] : hazirRpc[k]; };
rpcUygula();
// Solana'nın kendi açık sunucusu tarayıcıdan gelen istekleri reddediyor (403): panelin RPC kutusu boşsa çalışan ücretsiz sunucu yazılır, RPC düğmesinden değiştirilebilir
try { if (!/^https:\/\/(?!api\.mainnet-beta\.solana\.com)/.test(localStorage.getItem('tp:rpc:sol-mainnet') || '')) localStorage.setItem('tp:rpc:sol-mainnet', 'https://solana-rpc.web.helium.io'); } catch { }
async function rpcDene(A, u) {               // adres gerçekten seçili ağın sunucusu mu
  const g = async (yol, b) => (await fetch(u + yol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(12000) })).json();
  if (A.tron) return (await g('/wallet/getblockbynum', { num: 0 })).blockID?.endsWith(A.id.toString(16).padStart(8, '0'));
  return Number((await g('', { jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] })).result) === A.id;
}
function rpcAc(ag) {
  document.getElementById('rpcAyar')?.remove();
  const A = AG[ag], var_ = rpcOku()[ag] || '', g = el('input', { type: 'url', value: var_, placeholder: 'https://', autocomplete: 'off', spellcheck: false }), m = el('p', { textContent: '' });
  g.setAttribute('aria-label', 'RPC adresi'); m.setAttribute('role', 'status');
  const k = el('button', { type: 'submit', className: 'a', textContent: 'Kaydet' }), v = el('button', { type: 'button', textContent: 'Vazgeç' });
  const f = el('form', { noValidate: true }, el('h2', { textContent: `RPC sunucusu · ${A.ad}` }), el('p', { textContent: `Kolay Üret, lansman ve Karşılık ekranları ${A.ad} ağına bu sunucudan bağlanır. Boş bırakırsan ücretsiz sunucular kullanılır. Yanıt vermezse onlara geçilir.` }), g, m, el('div', {}, k, v));
  const w = el('dialog', { id: 'rpcAyar' }, f); v.onclick = () => w.remove(); w.onclose = () => w.remove();
  f.onsubmit = async e => {
    e.preventDefault(); const u = g.value.trim().replace(/\/+$/, ''), o = rpcOku();
    if (u) {
      if (!/^https:\/\/[^\s"<>]+$/.test(u)) { m.textContent = 'Adres https:// ile başlamalı.'; return; }
      m.textContent = 'Sunucu deneniyor...'; k.disabled = true; let iyi = null;
      try { iyi = await rpcDene(A, u); } catch { } k.disabled = false;
      if (!iyi) { m.textContent = iyi === null ? 'Sunucuya ulaşılamadı. Adresi kontrol et. Kaydedilmedi.' : `Bu adres ${A.ad} ağının sunucusu değil. Kaydedilmedi.`; return; }
      o[ag] = u;
    } else delete o[ag];
    try { localStorage.setItem(RPCYER, JSON.stringify(o)); } catch { m.textContent = 'Kaydedilemedi.'; return; }
    rpcUygula(); w.remove();
  };
  document.body.append(w); w.showModal();
}
addEventListener('click', e => { if (e.target.closest?.('#rpcb') && agAnahtar()) { e.preventDefault(); e.stopImmediatePropagation(); rpcAc(agAnahtar()); } }, true);
// Eğrili Lansman ekranı aynı cüzdan, ağ ve IPFS yardımcılarını kullanır
// Panelin kendi Solana üretimi: gerçek ağda oluşan token adresinin yanına bot bağlantısı eklenir
const solIsaretle = () => {
  for (const a of ana.querySelectorAll('a[href^="https://explorer.solana.com/address/"]:not([data-bot])')) {
    a.dataset.bot = '1'; const m = a.getAttribute('href').match(/\/address\/([1-9A-HJ-NP-Za-km-z]{32,44})$/);
    if (m && a.textContent === m[1]) a.after(' ', botDugme('sol', m[1], document.querySelector('#f-uret input')?.value.trim() || 'Solana tokeni'));
  }
};
new MutationObserver(solIsaretle).observe(ana, { childList: true, subtree: true }); solIsaretle();
const logoVar = logoBagla($('lo'));
ana.append(kk); setInterval(kontratCiz, 400);
// Transfer ekranı, başka bir menü açılırken diğer ekranların dinleyicilerinden önce kapanmalı
addEventListener('click', e => { const a = e.target.closest?.('nav a'); if (a && a.id !== 'transferNav' && a.id !== 'botNav') window.tpTransfer?.kapat(); if (a && a.id !== 'topluNav' && a.id !== 'botNav') window.tpToplu?.kapat(); if (a && a.id !== 'flapNav' && a.id !== 'botNav') window.tpFlap?.kapat(); if (a && a.getAttribute('href') !== '#havuz' && a.id !== 'botNav') window.tpTronHavuz?.kapat(); }, true);
addEventListener('tp-liste', () => { if (E) listeCiz(); izleneniTasi(); }); setTimeout(izleneniTasi, 5000); setInterval(izleneniTasi, 120000);
window.tpKolay = { sabitUret, sureYaz, sureOku, sureliOku, SURENOT, yetkiDugme, kaynakBul, satirlar, indir, TSAPI, isimKaydet, isimYukle, isimDugme, MINTNOT, listeDugme, listeSuz, kaldirildi, kaldirVeBildir, uretilenler, uretilenLogo, goster, tCoz, kontratDugme, tronSatir, tronSec, tronSay, adresKutu, adresAra, kopDugme, tokenSayfasi, basvuruKutu, disBag, uzakCuzdan: tron => !!(tron ? window.tpCuzdan?.tron() && tronCuzdan() === window.tpCuzdan.tron() : !evmler.size && !window.ethereum && window.tpCuzdan?.evm()), enerji, tronscanIzle, tronscanKutu, tronscanLogo, logoSakla, GECIT, logoAdresi, logoResim, logoKural, logoBagla, evmUcret, dogrula, evmAdi, evmSec, evmSayi: () => evmler.size, TRONNOT, cuzdanaEkle, T_jwt, kurulum, tronIslem, botDugme, AG, agAnahtar, bek, hata, istek, rpc, bagla, tronBul, tronAdi, tGoster, sayiYaz, kur, byt, say, yazi, pinVar, pinOku, pinYaz, pinle,
  stil: kok.querySelector('style').textContent.replace('#uret{', '#yok{'), ethers: async () => { await yukle(); return E; } };
// Cüzdan uygulamasının içinde açılınca aynı ağ ve ekranla başlar
{ const q = new URLSearchParams(location.search), ag = q.get('ag'), e = q.get('ekran'); if (AG[ag]) { history.replaceState(null, '', location.pathname + (/^(solo|dbc)$/.test(e) ? '#' + e : '')); const o = [...net.options].find(x => agAnahtar(x.textContent) === ag); if (o && agAnahtar() !== ag) { net.value = o.value; net.dispatchEvent(new Event('change', { bubbles: true })); } } }
// Solana logoları GitHub'a yüklenir; aynı logo ayrıca Pinata'ya da konur. Ana işlemi bekletmez, hata verirse ana işlemi etkilemez
const PINLOGO = 'tp-pin-logo', pinLogoVar = {};
const bilgiVer = (m, u) => { document.getElementById('pinBilgi')?.remove(); const k = el('div', { id: 'pinBilgi' }, m + ' ', ...(u ? [el('a', { href: u, target: '_blank', rel: 'noopener', textContent: 'Aç' })] : [])); k.setAttribute('role', 'status'); k.style.cssText = 'position:fixed;z-index:99998;left:12px;right:12px;bottom:12px;max-width:440px;margin:auto;background:#0b1f4b;color:#fff;border-radius:12px;padding:12px 16px;font:15px/1.5 system-ui,sans-serif'; const a = k.querySelector('a'); if (a) a.style.cssText = 'color:#fff;font-weight:700'; document.body.append(k); setTimeout(() => k.remove(), 9000); };
async function logoyuPinle(b64_) {
  const s = String(b64_).replace(/\s/g, ''), tip = /^iVBORw0KGgo/.test(s) ? 'png' : /^\/9j\//.test(s) ? 'jpeg' : /^UklGR/.test(s) ? 'webp' : /^R0lGOD/.test(s) ? 'gif' : ''; if (!tip) return;
  const iz = s.length + ':' + s.slice(-60); if (pinLogoVar[iz]) return; pinLogoVar[iz] = 1;
  if (!pinVar()) { delete pinLogoVar[iz]; bilgiVer('Logo GitHub\'a yüklendi. Pinata\'ya da yüklenmesi için üstteki IPFS düğmesinden anahtarını gir.'); return; }
  try {
    const u = GECIT + await pinle(await pinOku(), new Blob([coz64(s)], { type: 'image/' + tip }), 'logo.' + (tip === 'jpeg' ? 'jpg' : tip));
    try { const l = JSON.parse(localStorage.getItem(PINLOGO) || '[]'); l.unshift({ t: Date.now(), u }); localStorage.setItem(PINLOGO, JSON.stringify(l.slice(0, 100))); } catch { }
    bilgiVer('Logo Pinata\'ya da yüklendi.', u);
  } catch { delete pinLogoVar[iz]; bilgiVer('Logo Pinata\'ya yüklenemedi, GitHub\'daki duruyor.'); }
}
const asilFetch = window.fetch;
window.fetch = function (i, o) {
  const y = asilFetch.apply(this, arguments);
  try {
    const u = typeof i === 'string' ? i : i?.url || String(i);
    if (/^https:\/\/api\.github\.com\/repos\/[^?]+\/(contents|git\/blobs)\b/.test(u) && /^(PUT|POST)$/i.test(o?.method || '') && typeof o.body === 'string') y.then(r => { if (r.ok) { const b = JSON.parse(o.body); if (b.encoding !== 'utf-8') return logoyuPinle(b.content); } }).catch(() => {});
  } catch { }
  return y;
};
// async: false: dosyalar yazıldıkları sırayla çalışır
document.head.append(el('script', { src: 'logo.js?v=1', async: false }), el('script', { src: 'cuzdan.js?v=5', async: false }), el('script', { src: 'entegre.js?v=3', async: false }), el('script', { src: 'egri-lansman.js?v=15', async: false }), el('script', { src: 'karsilik.js?v=3', async: false }), el('script', { src: 'tek-kisilik.js?v=45', async: false }), el('script', { src: 'transfer.js?v=2', async: false }), el('script', { src: 'yak.js?v=2', async: false }), el('script', { src: 'isim.js?v=6', async: false }), el('script', { src: 'dogrula.js?v=6', async: false }), el('script', { src: 'basim.js?v=1', async: false }), el('script', { src: 'toplu.js?v=4', async: false }), el('script', { src: 'sahip.js?v=1', async: false }), el('script', { src: 'kolaylik.js?v=1', async: false }), el('script', { src: 'izle.js?v=2', async: false }), el('script', { src: 'test-iste.js?v=1', async: false }), el('script', { src: 'yedek.js?v=6', async: false }), el('script', { src: 'flap.js?v=3', async: false }), el('script', { src: 'kapi.js?v=5', async: false }), el('script', { src: 'acik-havuz.js?v=3', async: false }), el('script', { src: 'tron-havuz.js?v=9', async: false }), el('script', { src: 'al-sat.js?v=1', async: false }), el('script', { src: 'sol-referans.js?v=1', async: false }), el('script', { src: 'menu.js?v=3', async: false }), el('script', { src: 'zemin.js?v=3', async: false }), el('script', { src: 'sohbet-sil.js?v=1', async: false }), el('script', { src: 'sohbet-yayin.js?v=1', async: false }));
// Süresi dolan tokenların yeni adı ağdan okunur, panel kaydına yazılır
async function sureliBak() {
  for (const k of liste().filter(x => x.f?.sureli && x.durum === 'tamam' && x.adr && !(x.f.ad === x.f.sureli.ad && x.f.sembol === x.f.sureli.sembol) && Date.now() >= (parseInt(x.no) || 0) + x.f.sureli.sn * 1000)) try {
    const A = AG[k.ag], I = arayuz(), oku_ = async n => { const d = I.encodeFunctionData(n); return I.decodeFunctionResult(n, A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: '41' + k.adr.slice(2), data: d.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to: k.adr, data: d }, 'latest'))[0]; };
    const [n, s] = [await oku_('name'), await oku_('symbol')]; if (n === k.f.sureli.ad && s === k.f.sureli.sembol) { isimKaydet(k.ag, goster(A, k.adr), n, s); listeCiz(); }
  } catch { }
}
setInterval(() => { if (E) sureliBak(); }, 60000);
yukle().then(async () => { listeCiz(); sureliBak(); for (const k of liste().filter(x => x.durum === 'bekliyor' && x.hash)) bitir(k).catch(() => {}); }).catch(() => {});
})();