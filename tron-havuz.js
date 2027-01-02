/* Tron Havuz Planlayıcı: cüzdandaki hazır TRC20 tokena SunSwap V2, V3 ya da V4 havuzu kurar. Havuzun parası TRX ya da USDT'dir.
   SunSwap V1 yoktur: SunSwap'ın kendi belgesindeki havuz kurma seçenekleri arasında artık geçmiyor.
   Menüdeki "Havuz Planlayıcı" satırı Tron ağlarında bu ekranı açar; diğer ağlarda panelin kendi ekranı çalışır.
   kolay-uret.js, tek-kisilik.js ve transfer.js'ten sonra yüklenir, özel anahtar istemez.
   Gerçek ağda yalnızca kuralsız V4 açıktır: orada V2 ve V3 denenmedi, hediye kuralının kontratı denetlenmedi. Sınırlar YER içindeki yalniz, kuralsiz ve tavan değerleridir. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T?.bagla || !TK?.gonder || !TR || !net || !ana || window.tpTronHavuz) return;
const { AG, agAnahtar, hata, istek, bagla, tronSatir, uretilenler, enerji, sayiYaz, disBag, kopDugme, goster, tCoz } = T, { dene, gonder, bekle, izinVer } = TK, { miktarOku, duz, guzel } = TR;
// Kaynak: docs.sun.io/protocols/sunswap-v2, sunswap-v3 ve sunswap-v4 altındaki reference/contract sayfaları. Birbirine bağlı oldukları her işlemden önce ağdan da okunur
const YER = {
  'tron-nile': { acik: 1, usdt: 'TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf',
    V2: { kapi: 'TYMjxCXfqLpMWW1QToP6hbcjpion7EE25p', fabrika: 'THomLGMLhAjMecQf9FQjbZ8a1RtwsZLrGE' },
    V3: { kapi: 'TPQzqHbCzQfoVdAV6bLwGDos8Lk2UjXz2R', fabrika: 'TLJWAScHZ4Qmk1axyKMzrnoYuu2pSLer1F' },
    V4: { kapi: 'TMTQ1BYo15aGgZXHcsBWXyae8bVaAdgfLP', fabrika: 'TVivLPeq7FMmTG8Z7HaiBgHTsMwCEcipKT', permit2: 'TYQuuhGbEMxF7nZxUHV3uHJxAVVAegNU9h', takas: 'TEgq4237arNE7jX74KCDkc1MXdZeWNkGVj', teklif: 'TWbsXKMjoDPjW4kjqv4qs5gbesnJ8wKref' } },
  'tron-main': { acik: 1, yalniz: 'V4', kuralsiz: 1, tavan: { USDT: 100, TRX: 300 }, usdt: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    V2: { kapi: 'TNJVzGqKBWkJxJB5XYSqGAwUTV15U24pPq', fabrika: 'TKWJdrQkqHisa1X8HUdHEfREvTzw4pMAaY' },
    V3: { kapi: 'TLSWrv7eC1AZCXkRjpqMZUmvgd99cj7pPF', fabrika: 'TThJt8zaJzJMhCEScH7zWKnp5buVZqys9x' },
    V4: { kapi: 'TC8xQzPHfn5KceZV6s6GmZkBCFWWUoPXs1', fabrika: 'TVjuTE3V5bMVdpfNhid8kD2v35T2k1u1Br', permit2: 'TTJxU3P8rHycAyFY4kVtGNfmnMH4ezcuM9', takas: 'TQqgNg13s2DjvXhW1ky4v6TsR8wZGvb7Y4', teklif: 'TSupQTJWWoVpUqA7KGVYb8dB97n3civwiJ' } }
};
const SURUM = { V2: 'En basiti. Alım satım ücreti sabit %0,3\'tür. Paran bütün fiyatlara yayılır, takip istemez.', V3: 'Alım satım ücretini sen seçersin. TRX ya da USDT koymadan, yalnızca tokenla da havuz kurulabilir.', V4: 'En yenisi. V3\'ün seçeneklerine ek olarak dilimli eğri kurar. Yeni olduğu için bazı cüzdan ve siteler bu havuzu henüz göstermeyebilir.' };
const ARALIK = { 500: 10, 3000: 60, 10000: 200 };   // alım satım ücreti (milyonda) -> fiyat adımı
const KANCA = 1 | 4 | 128, KAPIYER = 'tron-kapi';   // hediye kuralının dinlediği anlar, hediye-kapisi-kontrat.json ile aynı olmalı
const KAYIT = 'tron-havuz', SIFIR = '0x' + '0'.repeat(40), PARAHANE = 6, UST = 1n << 112n, Q96 = 1n << 96n;
const ANAHTAR = '(address currency0,address currency1,address hooks,uint24 fee,bytes32 parameters)';
const ABI = ['function name() view returns (string)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function allowance(address,address) view returns (uint256)', 'function approve(address,uint256)',
  'function factory() view returns (address)', 'function WETH() view returns (address)', 'function getPair(address,address) view returns (address)', 'function createPair(address,address) returns (address)',
  'function totalSupply() view returns (uint256)', 'function token0() view returns (address)', 'function getReserves() view returns (uint112,uint112,uint32)',
  'function addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256)', 'function addLiquidityETH(address,uint256,uint256,uint256,address,uint256) payable',
  'function WETH9() view returns (address)', 'function getPool(address,address,uint24) view returns (address)', 'function feeAmountTickSpacing(uint24) view returns (int24)', 'function slot0() view returns (uint160,int24,uint16,uint16,uint16,uint8,bool)', 'function multicall(bytes[]) payable returns (bytes[])', 'function refundETH() payable',
  'function createAndInitializePoolIfNecessary(address,address,uint24,uint160) payable returns (address)', 'function mint((address,address,uint24,int24,int24,uint256,uint256,uint256,uint256,address,uint256)) payable returns (uint256,uint128,uint256,uint256)',
  'function clPoolManager() view returns (address)', 'function permit2() view returns (address)', 'function getSlot0(bytes32) view returns (uint160,int24,uint24,uint24)', `function initializePool(${ANAHTAR},uint160) payable returns (int24)`, 'function modifyLiquidities(bytes,uint256) payable', 'function ownerOf(uint256) view returns (address)', 'function getPositionLiquidity(uint256) view returns (uint128)',
  'function V4_CL_POSITION_MANAGER() view returns (address)', 'function poolManager() view returns (address)', `function quoteExactInputSingle((${ANAHTAR} havuz,bool yon,uint128 miktar,bytes ek)) returns (uint256,uint256)`, 'function execute(bytes,bytes[],uint256) payable'];
const PABI = ['function allowance(address,address,address) view returns (uint160,uint48,uint48)', 'function approve(address,address,uint160,uint48)'];   // Permit2
let E, I, P2, H, HK, acikAg = '', mesgul = false, bagli = '', bilgi = null, bilNo = 0, plan = null;

const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'tronHavuz', hidden: true }); kutu.setAttribute('aria-label', 'Havuz Planlayıcı');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}
.esit{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}@media(max-width:520px){.esit{grid-template-columns:1fr}}
.oz{margin-top:16px;padding:16px;border-radius:12px;border:2px solid #e0115f;font-size:18px}.oz p{margin:8px 0;overflow-wrap:anywhere}
#tk,#ilk{font-size:18px;overflow-wrap:anywhere}li{margin:6px 0}#gr svg{width:100%;height:auto;margin-top:16px;display:block}#gr text{fill:currentColor;font-size:13px}.t{padding:12px 0;border-top:1px solid light-dark(#d0d8e8,#33457a);overflow-wrap:anywhere}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b">Havuz Planlayıcı</h2>
<p class="s">Elindeki hazır tokena SunSwap havuzu kurar. Havuz kurulunca herkes tokenı alıp satabilir.</p>
<div id="kapali" hidden><p><b>Gerçek ağda henüz kapalı.</b></p><p>Bu ekran önce Tron'un deneme ağında denenecek. Üstteki listeden Tron'un deneme ağını seçip kullanabilirsin.</p><p>Yeni bir token çıkaracaksan Tek Kişilik Lansman tokenı ve SunSwap havuzunu birlikte kurar.</p><div class="r"><button type="button" id="tekB">Tek Kişilik Lansman'ı aç</button></div></div>
<div id="ic"><div class="r"><span id="cuY" style="align-self:center">Cüzdan bağlı değil.</span><button type="button" id="cuB">Cüzdanı bağla</button></div><div id="ts"></div>
<form id="f" novalidate><label for="to">Token</label><select id="to"></select>
<div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false" placeholder="T ile başlayan adres"></div><p id="tk" hidden></p>
<label for="su">SunSwap sürümü</label><select id="su"><option value="V2">V2 (en basit)</option><option value="V3">V3</option><option value="V4">V4 (en yeni)</option></select><p class="s" id="suN"></p><p class="s" id="snN" hidden></p>
<label for="pr">Havuzun parası</label><select id="pr"><option value="trx">TRX</option><option value="usdt">USDT</option></select>
<div id="v3k" hidden><label for="uc">Alım satım ücreti</label><select id="uc"><option value="500">%0,05 (fiyatı az oynayan tokenlar)</option><option value="3000" selected>%0,3 (normal)</option><option value="10000">%1 (fiyatı çok oynayan yeni tokenlar)</option></select><p class="s">Her alım satımdan kesilir ve havuza para koyanlara gider. Sonradan değiştirilemez.</p>
<label for="sk">Havuza ne koyacaksın?</label><select id="sk"><option value="tam">Token ve para birlikte (her fiyatta çalışır)</option><option value="tek">Yalnızca token (para koymadan)</option><option value="egri">Dilimli eğri (başlangıç fiyatını sen belirle)</option></select><p class="s" id="skN" hidden>Başlangıç fiyatını sen yazarsın. Alıcı gelmeden havuzda para olmaz, o yüzden ilk alımdan önce kimse token satamaz. Alım geldikçe token satılır, fiyat yükselir.</p>
<div id="egK" hidden><p class="s">Tokenının sayısı ne olursa olsun fiyat yazdığın yerden başlar. Paran, fiyatın altına alım için dizilir. Koyduğun paranın karşılığı kadar token cüzdanında kalır, gerisi fiyatın üstüne dilim dilim dizilir.</p>
<div class="esit"><div><label for="hf" id="hfE">Başlangıç fiyatı</label><input id="hf" inputmode="decimal" autocomplete="off" value="1"></div><div><label for="kt">Son dilimde fiyat</label><select id="kt"><option value="2">2 kat</option><option value="5">5 kat</option><option value="10" selected>10 kat</option><option value="50">50 kat</option><option value="100">100 kat</option></select></div>
<div><label for="se">Eğrinin şekli</label><select id="se"><option value="ustel">Üstel (dengeli)</option><option value="dogru">Doğrusal (baştan hızlı)</option><option value="havuz">Normal havuz gibi (sonda hızlı)</option></select></div><div><label for="ds">Dilim sayısı</label><select id="ds"><option value="5" selected>5 (en ucuz)</option><option value="10">10 (daha düzgün eğri)</option><option value="15">15 (en pahalı)</option></select></div></div></div>
<div id="hkK" hidden><label for="hk">Hediye kuralı</label><select id="hk"><option value="yok">Kapalı (herkes elindekini satabilir)</option><option value="var">Açık (bedava gelen token satılamaz)</option></select>
<div id="hkN" class="s" hidden><p>Havuzdan alan, aldığını her zaman satabilir. Hediye gönderdiğin ya da sonradan basılan token bu havuza satılamaz, istersen bir cüzdana satış payı verirsin.</p><p><b>Sen muafsın:</b> elindeki her tokenı satabilirsin. Bu zincirde herkese görünür, alıcılara ve hediye verdiklerine baştan söyle.</p><p>Kural yalnızca bu havuzda geçerlidir ve sonradan kaldırılamaz. Kontratı bağımsız bir uzman denetlemedi.</p></div></div></div>
<div class="esit" style="align-items:start"><div><label for="mk" id="mkE">Havuza konacak token</label><input id="mk" inputmode="decimal" autocomplete="off" placeholder="örnek: 500000"><div class="r" id="hpK" hidden><button type="button" id="hp">Hepsi</button></div></div><div><label for="pm" id="pmE">Havuza konacak TRX</label><input id="pm" inputmode="decimal" autocomplete="off" placeholder="örnek: 100"></div></div>
<div id="gr"></div><p id="ilk" role="status"></p><button class="ana" id="ko">Kontrol et</button></form>
<div id="oz" class="oz" hidden></div></div><div id="d" role="status" hidden></div></div>
<div class="k" id="nk"><h3>Bilmen gerekenler</h3><ul><li>İlk fiyat, koyduğun iki miktarın oranıdır. Alım satımla değişir, sabit kalmaz.</li><li>Havuza ne kadar az para koyarsan küçük alım satımlar fiyatı o kadar çok oynatır.</li><li>Havuzdaki payın cüzdanına gelir: V2'de LP tokenı, V3 ve V4'te NFT olarak. Onu kaybedersen ya da başkasına verirsen havuzdaki parana ulaşamazsın.</li><li>V4 havuzundaki paranı aşağıdaki listeden geri çekersin. V2 ve V3 için SunSwap'ın sitesini kullan. Liste bu tarayıcıda durur, silinirse V4 için de SunSwap'ın sitesi gerekir.</li><li>Her sürümün havuzu ayrıdır. Aynı tokena birden çok havuz kurarsan paran bölünür ve fiyatları bir süre farklı olabilir.</li></ul></div>
<div class="k" id="gk" hidden><h3>Kurduğun havuzlar</h3><div id="g"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu); $('ts').append(tronSatir());

const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('#ic button,#ic select,#ic input,#g button')) b.disabled = v; };
const hazirla = async () => { E ||= await T.ethers(); I ||= new E.Interface(ABI); P2 ||= new E.Interface(PABI); };
const calis = async f => { if (mesgul) return; kilitle(true); try { await hazirla(); await TK.hazirla(); await f(); } catch (e) { hataYaz(e); } kilitle(false); };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), hex41 = a => '41' + a.slice(2).toLowerCase(), kucuk = a => a.toLowerCase();
const paraAdi = () => $('pr').value === 'usdt' ? 'USDT' : 'TRX', tekMi = () => $('su').value !== 'V2' && $('sk').value === 'tek', egriMi = () => $('su').value === 'V4' && $('sk').value === 'egri';

/* ---------- ağ okuma ---------- */
// Ağda yalnızca sorar, hiçbir şey göndermez
async function sor(A, kimden, to, veri, deger = 0n) {
  const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kimden), contract_address: hex41(to), data: veri.slice(2), ...(deger ? { call_value: Number(deger) } : {}) });
  return { tamam: !!r.result?.result && r.transaction?.ret?.[0]?.ret !== 'FAILED', c: '0x' + (r.constant_result?.[0] || ''), enerji: BigInt(r.energy_used || 0) };
}
const oku = (A, to, ad, ...p) => okuI(I, A, to, ad, ...p);
async function okuI(I, A, to, ad, ...p) {
  const r = await sor(A, SIFIR, to, I.encodeFunctionData(ad, p)); if (!r.tamam || r.c === '0x') throw hata('Bu adresteki kontrat okunamadı.');
  const v = I.decodeFunctionResult(ad, r.c); return v.length === 1 ? v[0] : v;
}
// Kapı, havuzu kuran kontrattır (V2: router, V3 ve V4: pozisyon yöneticisi). Beklenen fabrikaya bağlı değilse hiçbir işlem yapılmaz
async function borsa(ag, surum) {
  const A = AG[ag], Y = YER[ag][surum], c = x => kucuk(tCoz(x)), kapi = c(Y.kapi), B = { surum, kapi, fabrika: c(Y.fabrika), usdt: c(YER[ag].usdt), permit2: Y.permit2 ? c(Y.permit2) : '' };
  const [f, w, p] = await Promise.all([oku(A, kapi, surum === 'V4' ? 'clPoolManager' : 'factory'), oku(A, kapi, surum === 'V2' ? 'WETH' : 'WETH9'), surum === 'V4' ? oku(A, kapi, 'permit2') : '']);
  if (kucuk(f) !== B.fabrika || kucuk(p) !== B.permit2) throw hata(`SunSwap ${surum} kontratı beklenenden farklı görünüyor. Güvenlik için işlem yapılmadı.`);
  return { ...B, wtrx: kucuk(w) };
}
/* ---------- V3 ve V4 hesabı: kontratlardaki tam sayı hesabının aynısı ---------- */
const CARPAN = ['fffcb933bd6fad37aa2d162d1a594001', 'fff97272373d413259a46990580e213a', 'fff2e50f5f656932ef12357cf3c7fdcc', 'ffe5caca7e10e4e61c3624eaa0941cd0', 'ffcb9843d60f6159c9db58835c926644', 'ff973b41fa98c081472e6896dfb254c0', 'ff2ea16466c96a3843ec78b326b52861', 'fe5dee046a99a2a811c461f1969c3053', 'fcbe86c7900a88aedcffc83b479aa3a4', 'f987a7253ac413176f2b074cf7815e54', 'f3392b0822b70005940c7a398e4b70f3', 'e7159475a2c29b7443b29c7fa6e889d9', 'd097f3bdfd2022b8845ad8f792aa5825', 'a9f746462d870fdf8a65dc1f90e061e5', '70d869a156d2a1b890bb3df62baf32f7', '31be135f97d08fd981231505542fcfa6', '9aa508b5b7a84e1c677de54f3e99bc9', '5d6af8dedb81196699c329225ee604', '2216e584f5fa1ea926041bedfe98', '48a170391f7dc42444e8fa2'].map(x => BigInt('0x' + x));
const SON = 887272;
function kokOran(t) {                        // TickMath.getSqrtRatioAtTick
  const m = Math.abs(t); let o = m & 1 ? CARPAN[0] : 1n << 128n; for (let i = 1; i < 20; i++) if (m & (1 << i)) o = o * CARPAN[i] >> 128n;
  if (t > 0) o = ((1n << 256n) - 1n) / o; return (o >> 32n) + (o % (1n << 32n) ? 1n : 0n);
}
const adim = kok => { let a = -SON, b = SON; while (a < b) { const o = Math.ceil((a + b) / 2); if (kokOran(o) <= kok) a = o; else b = o - 1; } return a; };
const karekok = n => { if (n < 2n) return n; let x = 1n << BigInt((n.toString(2).length + 1) >> 1); for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } };
const yukari = (a, b) => (a + b - 1n) / b;
// pay / payda: 1 en küçük token birimi kaç en küçük para birimi. Dönen kok, havuzun açılış fiyatıdır
function hesapla({ token, para, ucret, tek, mt, mp, pay, payda }) {
  const on = BigInt(token) < BigInt(para), ar = ARALIK[ucret], uc = Math.floor(SON / ar) * ar; let kok = karekok((on ? pay : payda) * (1n << 192n) / (on ? payda : pay)), alt = -uc, ust = uc;
  const olmaz = () => hata('Bu fiyat havuz için çok küçük ya da çok büyük. Miktarları ya da fiyatı değiştir.'); if (kok <= kokOran(-uc) || kok >= kokOran(uc)) throw olmaz();
  if (tek) { const s = Math.round(adim(kok) / ar) * ar; if (Math.abs(s) >= uc) throw olmaz(); kok = kokOran(s); if (on) alt = s; else ust = s; }   // fiyat en yakın adıma yuvarlanır
  const a = kokOran(alt), b = kokOran(ust), m0 = on ? mt : mp, m1 = on ? mp : mt, L0 = (x, y, m) => m * (x * y / Q96) / (y - x), L1 = (x, y, m) => m * Q96 / (y - x);
  const L = kok <= a ? L0(a, b, m0) : kok >= b ? L1(a, b, m1) : [L0(kok, b, m0), L1(a, kok, m1)].reduce((x, y) => x < y ? x : y); if (L < 1000n || L >= 1n << 127n) throw hata('Bu miktarlarla havuz kurulamıyor. Miktarı değiştir.');
  const g0 = kok >= b ? 0n : yukari(yukari((L << 96n) * (b - kok), b), kok), g1 = kok <= a ? 0n : yukari(L * (kok - a), Q96);
  return { on, kok, alt, ust, L, m0, m1, g0, g1, gt: on ? g0 : g1, gp: on ? g1 : g0, aralik: ar };
}
// Dilimli eğri: bas, 1 tokenın fiyatı (18 haneli). Bütçenin o fiyattan karşılığı kadar token (kalan) cüzdanda kalır, gerisi fiyatın üstüne eşit miktarlı dilimlere bölünür.
// Bütçe altta durur: kalan tokenların onda birden bu fiyata kadar üstel eğriden alınmış gibi dizilen kısmı ve artanıyla fiyatın hemen altında bir alım duvarı.
const SEKIL = { ustel: (x, k) => k ** x, dogru: (x, k) => 1 + (k - 1) * x, havuz: (x, k) => 1 / (1 - x * (1 - 1 / Math.sqrt(k))) ** 2 }, LT = Math.log(1.0001);
function hesaplaEgri({ token, para, ucret, mt, mp, bas, hane, kat, sekil, dilim }) {
  const on = BigInt(token) < BigInt(para), ar = ARALIK[ucret], son = Math.floor(SON / ar) * ar, pay = bas * 10n ** 6n, payda = 10n ** BigInt(18 + hane), kalan = mp * payda / pay;
  if (kalan < 1n) throw hata('Koyduğun para bu fiyat için çok küçük.'); if (kalan >= mt) throw hata(`Bu para ve fiyat için havuza ayırdığın token az. ${guzel(kalan, hane)} tokendan fazlasını yaz ya da daha az para koy.`);
  const kok = karekok((on ? pay : payda) * (1n << 192n) / (on ? payda : pay)), u = Math.log(Number(bas) / 1e18 * 10 ** (PARAHANE - hane)) / LT, fy = x => Math.exp(x * LT), yuv = x => Math.round(x / ar) * ar;
  const ustte = x => on ? kokOran(x) >= kok : kokOran(-x) <= kok, altta = x => on ? kokOran(x) <= kok : kokOran(-x) >= kok;
  const katU = Math.log(kat) / LT, sinir = Math.log(10) / LT; if (!Number.isFinite(u) || u - sinir - 400 <= -son || u + katU + 400 >= son) throw hata('Bu fiyat havuz için çok küçük ya da çok büyük. Fiyatı değiştir.');
  let a = Math.ceil(u / ar) * ar, b = Math.floor(u / ar) * ar; while (!ustte(a)) a += ar; while (!altta(b)) b -= ar;
  const l = [], ekle = (x, y, m, tur) => {
    const [alt, ust] = on ? [x, y] : [-y, -x], A = kokOran(alt), B = kokOran(ust), sifir = (tur === 'token') === on;   // sifir: bu dilimin parası havuzun ilk tarafı
    const L = sifir ? m * (A * B / Q96) / (B - A) : m * Q96 / (B - A); if (L < 1000n || L >= 1n << 120n) throw hata('Miktarlar bu eğri için çok küçük ya da çok büyük. Miktarları ya da dilim sayısını değiştir.');
    l.push({ tur, alt, ust, L, m0: sifir ? m : 0n, m1: sifir ? 0n : m, m, p1: fy(x - u), p2: fy(y - u) });
  };
  // Her dilim ayrı NFT'dir ve ağ ücretini artırır: 5 dilimde alttaki alım eğrisi tek parça kurulur
  const ALTDILIM = dilim > 5 ? 4 : 1; let kalanPara = mp; const pay4 = Number(kalan) / ALTDILIM;
  for (let i = 0, x = yuv(u - sinir); i < ALTDILIM; i++) { const y = i === ALTDILIM - 1 ? b : yuv(u - sinir * (1 - (i + 1) / ALTDILIM)), m = BigInt(Math.floor(pay4 * fy((x + y) / 2))); ekle(x, y, m, 'para'); kalanPara -= m; x = y; }
  if (kalanPara <= 0n) throw hata('Koyduğun para bu eğri için çok küçük.'); ekle(b - Math.max(60, ar), b, kalanPara, 'para');
  const konan = mt - kalan; let konacak = konan;
  for (let i = 1, x = a; i <= dilim; i++) { const y = yuv(u + Math.log(SEKIL[sekil](i / dilim, kat)) / LT), m = i === dilim ? konacak : konan / BigInt(dilim); if (y <= x) throw hata('Dilimler bu fiyat aralığına sığmıyor. Dilim sayısını azalt, son fiyatı artır ya da daha düşük alım satım ücreti seç.'); ekle(x, y, m, 'token'); konacak -= m; x = y; }
  // Fiyatı %10 artırmak için gereken alım
  let on10 = 0; for (const d of l) if (d.tur === 'token' && d.p1 < 1.1) { const q = Math.min(d.p2, 1.1), kk = Math.sqrt, n = Number(d.m) / 10 ** hane * (1 / kk(d.p1) - 1 / kk(q)) / (1 / kk(d.p1) - 1 / kk(d.p2)); on10 += n * kk(d.p1 * q) * Number(bas) / 1e18; }
  return { on, kok, l, kalan, konan, on10 };
}
const kokFiyat = (kok, on, hane) => { const x = (Number(kok) / 2 ** 96) ** 2; return (on ? x : 1 / x) * 10 ** (hane - PARAHANE); };
const anahtar4 = (token, para, ucret, kanca = '') => { const [a, b] = BigInt(token) < BigInt(para) ? [token, para] : [para, token]; return [a, b, kanca || SIFIR, ucret, E.toBeHex(BigInt(ARALIK[ucret]) << 16n | BigInt(kanca ? KANCA : 0), 32)]; };
const kimlik4 = k => E.keccak256(E.AbiCoder.defaultAbiCoder().encode(['address', 'address', 'address', 'uint24', 'bytes32'], k));
// Dönen: { adr, dolu, fiyat }. adr boşsa havuz hiç açılmamış, dolu değilse açılmış ama fiyatı yok. V4'te havuzun adresi olmaz, numarası olur
async function havuzBak(A, B, t, para, ucret) {
  const token = t.adr, on = BigInt(token) < BigInt(para);
  if (B.surum === 'V4') { const id = kimlik4(anahtar4(token, para, ucret, B.kanca)), [kok] = await oku(A, B.fabrika, 'getSlot0', id); return { adr: kok ? id : '', dolu: kok > 0n, fiyat: kok ? kokFiyat(kok, on, t.hane) : 0 }; }
  if (B.surum === 'V3') { const adr = kucuk(await oku(A, B.fabrika, 'getPool', token, para, ucret)); if (adr === SIFIR) return { adr: '', dolu: false, fiyat: 0 }; const [kok] = await oku(A, adr, 'slot0'); return { adr, dolu: kok > 0n, fiyat: kok ? kokFiyat(kok, on, t.hane) : 0 }; }
  const adr = kucuk(await oku(A, B.fabrika, 'getPair', token, para)); if (adr === SIFIR) return { adr: '', dolu: false, fiyat: 0 };
  const [arz, ilk, r] = await Promise.all([oku(A, adr, 'totalSupply'), oku(A, adr, 'token0'), oku(A, adr, 'getReserves')]), d = kucuk(ilk) === token, x = d ? r[0] : r[1], y = d ? r[1] : r[0];
  return { adr, dolu: arz > 0n || x > 0n || y > 0n, fiyat: x && y ? sayi(y, PARAHANE) / sayi(x, t.hane) : 0 };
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
  let m = ''; $('gr').replaceChildren(); if (bilgi) try {
    if (egriMi()) { const h = egriOku(bilgi); m = [`İlk fiyat: 1 ${bilgi.sembol} = ${oran(sayi(miktarOku($('hf').value, 18), 18))} ${paraAdi()}. `, `Cüzdanında kalacak: ${guzelAz(h.kalan, bilgi.hane)} ${bilgi.sembol}. Havuza girecek: ${guzelAz(h.konan, bilgi.hane)} ${bilgi.sembol}. `, `Fiyatın %10 artması için yaklaşık ${kisaSayi(h.on10)} ${paraAdi()} alım gerekir.`]; $('gr').append(grafik(h)); }
    else if (tekMi()) m = `İlk fiyat: 1 ${bilgi.sembol} = ${oran(sayi(miktarOku($('pm').value, 18), 18))} ${paraAdi()}`; else { const t = miktarOku($('mk').value, bilgi.hane), p = miktarOku($('pm').value, PARAHANE); m = `İlk fiyat: 1 ${bilgi.sembol} = ${fiyat(t, p, bilgi.hane)} ${paraAdi()}`; }
  } catch { }
  $('ilk').replaceChildren(...[].concat(m));
}
const kisaSayi = n => n.toLocaleString('tr-TR', { maximumSignificantDigits: 3 }), guzelAz = (v, h) => sayi(v, h).toLocaleString('tr-TR', { maximumFractionDigits: 4 });
// Eğri ekranındaki kutular. para adresi yalnızca sıralama için gerekir: V4'te TRX'in adresi sıfırdır
function egriOku(t) {
  let bas; try { bas = miktarOku($('hf').value, 18); } catch (e) { throw hata(e.message.replace('Miktarı yaz.', 'Başlangıç fiyatını yaz.').replace(/^Miktar/, 'Fiyat'), { alan: 'hf' }); }
  return hesaplaEgri({ token: t.adr, para: $('pr').value === 'usdt' ? kucuk(tCoz(YER[acikAg].usdt)) : SIFIR, ucret: Number($('uc').value), mt: miktarOku($('mk').value, t.hane), mp: miktarOku($('pm').value, PARAHANE), bas, hane: t.hane, kat: Number($('kt').value), sekil: $('se').value, dilim: Number($('ds').value) });
}
// Solda alım için bekleyen para, sağda satış için bekleyen token. Yükseklik fiyattır
function grafik(h) {
  const NS = 'http://www.w3.org/2000/svg', e = (t, o, y) => { const x = document.createElementNS(NS, t); for (const k in o) x.setAttribute(k, o[k]); if (y) x.textContent = y; return x; }, W = 640, Y = 190, enc = h.l.at(-1).p2, en = Math.log(enc * 12), yuk = p => Math.max(3, Math.log(p * 12) / en * 150);
  const s = e('svg', { viewBox: `0 0 ${W} 235`, role: 'img' }), para = h.l.filter(d => d.tur === 'para'), tok = h.l.filter(d => d.tur === 'token'), g1 = 170 / para.length, g2 = (W - 200) / tok.length;
  s.append(e('title', {}, `Solda alım için bekleyen ${paraAdi()}, sağda satış için bekleyen token dilimleri. Fiyat sağa doğru yükselir.`)); para.forEach((d, i) => s.append(e('rect', { x: i * g1, y: Y - yuk(d.p2), width: g1 - 4, height: yuk(d.p2), fill: '#40a0d0' }))); tok.forEach((d, i) => s.append(e('rect', { x: 200 + i * g2, y: Y - yuk(d.p2), width: g2 - 4, height: yuk(d.p2), fill: '#1d9e75' })));
  s.append(e('line', { x1: 183, x2: 183, y1: 24, y2: Y, stroke: '#e0115f', 'stroke-width': 2, 'stroke-dasharray': '5 4' }), e('text', { x: 183, y: 16, 'text-anchor': 'middle' }, 'Başlangıç fiyatı'), e('text', { x: 0, y: 212 }, `Alım için bekleyen ${paraAdi()}`), e('text', { x: 200, y: 212 }, `Satılacak tokenlar, ${tok.length} dilim`), e('text', { x: W, y: 212, 'text-anchor': 'end' }, `Son fiyat ${kisaSayi(enc)} kat`)); return s;
}
const cuzYaz = () => { $('cuY').textContent = bagli && E ? 'Bağlı: ' + kisa(goster(AG[acikAg], bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; };
async function baglan() { yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(AG[acikAg]); if (c.adr !== bagli) { bagli = c.adr; cuzYaz(); } yaz(''); return c; }
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('ko').hidden = false; }

/* ---------- kayıt: süren kurulum işlem numarasıyla durur, sayfa kapansa da sonucu bulunur ---------- */
const liste = () => { try { const l = JSON.parse(localStorage.getItem(KAYIT) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const sakla = l => { try { localStorage.setItem(KAYIT, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } };
const kaydet = k => { const l = liste(), n = l.findIndex(x => x?.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; return sakla(l); };
const sil = no => sakla(liste().filter(x => x?.no !== no));
const surumAdi = k => 'SunSwap ' + (k.surum || 'V2') + (k.ucret ? ` · %${oran(k.ucret / 10000)}` : '');
const bekleyen = (ag, adr) => liste().find(x => x?.durum === 'bekliyor' && x.ag === ag && x.adr === adr);
async function sonucla(k) {
  const r = await bekle(AG[k.ag], k); if (r.durum === 'belirsiz') return 'belirsiz';
  if (r.durum !== 'tamam') { sil(k.no); return 'olmadi'; }
  if (k.surum && k.surum !== 'V2') { const p = (r.loglar || []).filter(l => l.topics?.length === 4 && l.topics[0] === E.id('Transfer(address,address,uint256)') && kucuk(l.address) === kucuk(tCoz(YER[k.ag][k.surum].kapi))); if (p.length) { k.poz = BigInt(p[0].topics[3]).toString(); if (k.surum === 'V4') k.pozlar = p.map(x => BigInt(x.topics[3]).toString()); } }   // payın NFT numarası
  delete k.imzali; delete k.son; k.durum = 'tamam'; kaydet(k); return 'tamam';
}
const islemBag = (ag, hash) => disBag('İşlemi TronScan\'de aç', AG[ag].ex + '/transaction/' + hash), havuzBag = (ag, adr) => disBag('Havuzu TronScan\'de aç', AG[ag].ex + '/contract/' + adr);
const havuzDugme = k => !k.havuz ? [] : k.surum === 'V4' ? [kopDugme('Havuz numarasını kopyala', k.havuz)] : [havuzBag(k.ag, k.havuz), kopDugme('Havuz adresini kopyala', k.havuz)];
function ciz() {
  const l = liste().filter(x => x?.ag === acikAg && x.hash); $('gk').hidden = !l.length;
  $('g').replaceChildren(...l.slice(0, 20).map(k => el('div', { className: 't' }, el('b', { textContent: `${k.sembol} / ${k.para} · ${surumAdi(k)}${k.kanca ? ' · Hediye kuralı' : ''}` }), el('p', { className: 's', textContent: k.durum === 'tamam' ? `Konan: ${k.token_} ${k.sembol}${k.para_ ? ` ve ${k.para_} ${k.para}` : ''}.${k.cekildi ? ' Para geri çekildi, havuz boş.' : (k.pozlar?.length || 0) > 1 ? ` Dilimli eğri, ${k.pozlar.length} NFT: ${k.pozlar[0]} - ${k.pozlar.at(-1)}` : k.poz ? ` Payının NFT numarası: ${k.poz}` : ''}` : 'Sonucu bekleniyor. Aynı token için yeniden havuz kurma.' }),
    el('div', { className: 'r' }, ...(k.durum === 'tamam' && k.pozlar && k.ar && !k.cekildi ? [...Object.keys(ALSAT).map(ne => takasDugme(k, ne)), cekDugme(k)] : []), ...(k.durum === 'tamam' && k.kanca ? [payDugme(k), kopDugme('Alıcılara yazılacak notu kopyala', kuralNotu(k))] : []), ...havuzDugme(k), islemBag(k.ag, k.hash)))));
}
const payDugme = k => { const b = el('button', { type: 'button', textContent: 'Satış payı ver' }); b.onclick = () => calis(() => payKontrol(k)); return b; };
const takasDugme = (k, ne) => { const b = el('button', { type: 'button', textContent: ALSAT[ne] }); b.onclick = () => calis(() => takasAc(k, ne)); return b; };
const cekDugme = k => { const b = el('button', { type: 'button', textContent: 'Parayı geri çek' }); b.onclick = () => calis(() => cekKontrol(k)); return b; };

/* ---------- kontrol: cüzdan açılmadan önce her şey ağdan okunur ---------- */
// Ağın sınırları: ekran seçtirmese de burada yeniden bakılır
const sinirBak = (ag, su, kural, mp, pa) => {
  const Y = YER[ag]; if (Y.yalniz && su !== Y.yalniz) throw hata(`Gerçek ağda şimdilik yalnızca SunSwap ${Y.yalniz} açık.`); if (Y.kuralsiz && kural) throw hata('Hediye kuralı gerçek ağda kapalı, kontratı henüz denetlenmedi.');
  if (Y.tavan && mp > BigInt(Y.tavan[pa]) * 10n ** BigInt(PARAHANE)) throw hata(`Gerçek ağda şimdilik bir havuza en çok ${Y.tavan[pa]} ${pa} koyabilirsin.`);
};
const acikMi = ag => { if (!YER[ag]?.acik) throw hata('Havuz kurma bu ağda henüz kapalı.'); };
const havuzVar = (h, t, pa, su, ucret) => hata(`Bu tokenın ${pa} ile SunSwap ${su} havuzu zaten var` + (h.fiyat ? `, şu anki fiyatı 1 ${t.sembol} = ${oran(h.fiyat)} ${pa}` : '') + `. Bu ekran yalnızca yeni havuz kurar${ucret ? ', istersen başka bir alım satım ücreti seç' : ''}. İşlem yapılmadı.`);
// Gereken izinler. V4 tokenı Permit2 üzerinden çeker: önce Permit2'ye, sonra Permit2 içinde SunSwap'a süreli izin verilir
const izinler = (B, l) => l.filter(x => x.m > 0n).flatMap(x => B.surum === 'V4' ? [{ ...x, kime: B.permit2 }, { ...x, ic: 1 }] : [{ ...x, kime: B.kapi }]);
async function izinVar(A, B, sahip, x) {
  if (!x.ic) return await oku(A, x.adr, 'allowance', sahip, x.kime) >= x.m;
  const [m, son] = await okuI(P2, A, B.permit2, 'allowance', sahip, x.adr, B.kapi); return m >= x.m && Number(son) > Date.now() / 1000 + 1200;
}
const icIzin = (B, x) => ({ to: B.permit2, value: 0n, data: P2.encodeFunctionData('approve', [x.adr, B.kapi, x.m, Math.floor(Date.now() / 1000) + 3600]) });
const acilis = (B, t, para, ucret, kok) => { const [a, b] = BigInt(t.adr) < BigInt(para) ? [t.adr, para] : [para, t.adr]; return B.surum === 'V2' ? I.encodeFunctionData('createPair', [t.adr, para]) : B.surum === 'V3' ? I.encodeFunctionData('createAndInitializePoolIfNecessary', [a, b, ucret, kok]) : I.encodeFunctionData('initializePool', [anahtar4(t.adr, para, ucret, B.kanca), kok]); };
function havuzIslemi(B, p, para, sahip) {
  const { t, mt, mp, usdt, ucret, h } = p, son = Math.floor(Date.now() / 1000) + 1800, value = usdt ? 0n : mp;
  // V2: en az miktarlar yazılanla aynıdır. Arada başkası başka fiyatla havuz açarsa işlem gerçekleşmez, para gitmez
  if (B.surum === 'V2') return { to: B.kapi, value, data: usdt ? I.encodeFunctionData('addLiquidity', [t.adr, para, mt, mp, mt, mp, sahip, son]) : I.encodeFunctionData('addLiquidityETH', [t.adr, mt, mt, mp, sahip, son]) };
  const ilk = acilis(B, t, para, ucret, h.kok), enaz = x => x * 995n / 1000n;
  // V3: en az %99,5'i kabul edilir, başka fiyatla açılmış havuzda işlem gerçekleşmez
  if (B.surum === 'V3') return { to: B.kapi, value, data: I.encodeFunctionData('multicall', [[ilk, I.encodeFunctionData('mint', [[...(h.on ? [t.adr, para] : [para, t.adr]), ucret, h.alt, h.ust, h.m0, h.m1, enaz(h.g0), enaz(h.g1), sahip, son]]), ...(value ? [I.encodeFunctionData('refundETH')] : [])]]) };
  // V4: likidite bu fiyata göre hesaplanır, en çok miktarlar aşılamaz. Adımlar: her dilim için pozisyon aç (2), ikisini öde (13), artan TRX'i geri al (20)
  const C = E.AbiCoder.defaultAbiCoder(), k = anahtar4(t.adr, para, ucret, B.kanca), l = h.l || [h], adimlar = '0x' + '02'.repeat(l.length) + '0d' + (value ? '14' : '');
  const icerik = [...l.map(d => C.encode([`tuple${ANAHTAR}`, 'int24', 'int24', 'uint256', 'uint128', 'uint128', 'address', 'bytes'], [k, d.alt, d.ust, d.L, d.m0, d.m1, sahip, '0x'])), C.encode(['address', 'address'], [k[0], k[1]]), ...(value ? [C.encode(['address', 'address'], [SIFIR, sahip])] : [])];
  return { to: B.kapi, value, data: I.encodeFunctionData('multicall', [[ilk, I.encodeFunctionData('modifyLiquidities', [C.encode(['bytes', 'bytes[]'], [adimlar, icerik]), son])]]) };
}
/* ---------- hediye kuralı: her token için bir kez kurulan hook kontratı (hediye-kapisi-kontrat.json) ---------- */
const kapiYukle = async () => { if (!HK) try { const y = await fetch('hediye-kapisi-kontrat.json?v=1'); if (!y.ok) throw 0; HK = await y.json(); H = new E.Interface(HK.abi); } catch { HK = null; throw hata('Hediye kuralı dosyası yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };
const kapiListe = () => { try { const l = JSON.parse(localStorage.getItem(KAPIYER) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const kapiUygun = async (A, B, adr, token, kuran) => { const [p, t, k] = await Promise.all(['poolManager', 'token', 'kuran'].map(x => okuI(H, A, adr, x))); return kucuk(p) === B.fabrika && kucuk(t) === token && kucuk(k) === kuran; };
// Daha önce kurulmuşsa yeniden kullanılır. Boş dönerse kurulması gerekir
async function kapiBul(A, B, ag, token, kuran) { await kapiYukle(); for (const x of kapiListe().filter(x => x?.ag === ag && x.adr === token && x.kuran === kuran)) try { if (await kapiUygun(A, B, x.kanca, token, kuran)) return x.kanca; } catch (e) { if (e.ag) throw e; } return ''; }
const kapiVeri = (B, token) => '0x' + HK.kod + H.encodeDeploy([B.fabrika, token]).slice(2);
async function kapiKur(A, B, c, ag, t) {
  const tx = { data: kapiVeri(B, t.adr), value: 0n, ad: 'HediyeKapisi' }; yaz('Hediye kuralı ağda deneniyor...'); const u = await dene(A, c.adr, tx);
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${t.sembol} için hediye kuralının kurulumu. Bu token için bir kez gerekir. Ağ ücreti en çok ${sayiYaz(u.ust, 6)} TRX.`);
  const r = await bekle(A, await gonder(A, c, tx, u, g => { const l = kapiListe().filter(x => x?.hash !== g?.hash); if (g) l.unshift({ ag, adr: t.adr, kuran: c.adr, kanca: kucuk(g.adr), hash: g.hash }); try { localStorage.setItem(KAPIYER, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } }));
  if (r.durum !== 'tamam') throw hata(r.durum === 'belirsiz' ? 'Hediye kuralının sonucu henüz belli değil. Birkaç dakika sonra yeniden dene, kurulduysa kullanılır.' : 'Hediye kuralı kurulamadı, yalnızca ağ ücreti gitti. Havuz kurulmadı.');
  const adr = kucuk(r.adr); for (let n = 0; n < 10; n++) { try { if (await kapiUygun(A, B, adr, t.adr, c.adr)) return adr; } catch (e) { if (e.ag) throw e; } await T.bek(2000); }
  throw hata('Hediye kuralı kuruldu ama okunamadı. Biraz sonra yeniden dene, yeniden kurulmaz.');
}
async function payKontrol(k) {
  if (k.ag !== acikAg) throw hata('Ağ değişti. Listeyi yeniden aç.'); acikMi(k.ag); ozetKapat(); await kapiYukle(); const A = AG[k.ag], c = await baglan(); if (kucuk(await okuI(H, A, k.kanca, 'kuran')) !== c.adr) throw hata('Satış payını yalnızca havuzu kuran cüzdan verebilir.');
  const hane = Number(await oku(A, k.adr, 'decimals')), g = el('button', { type: 'button', className: 'ana', textContent: 'Payı yaz' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), a = el('input', { id: 'pyA', placeholder: 'T ile başlayan adres', autocomplete: 'off', spellcheck: false }), m = el('input', { id: 'pyM', inputMode: 'decimal', placeholder: 'örnek: 50', autocomplete: 'off' });
  v.onclick = () => { ozetKapat(); yaz(''); }; g.onclick = () => calis(async () => {
    let kime; try { kime = kucuk(tCoz(a.value.trim())); } catch { throw hata('Cüzdan adresi geçerli değil. Yeniden kopyala.'); } const n = /^0+([.,]0+)?$/.test(m.value.trim()) ? 0n : miktarOku(m.value, hane), tx = { to: k.kanca, value: 0n, data: H.encodeFunctionData('payVer', [kime, n]) }, u = await dene(A, c.adr, tx);
    yaz(`Cüzdanında onayla: ${kisa(goster(A, kime))} için ${n ? guzel(n, hane) : '0'} ${k.sembol} satış payı.`); const r = await bekle(A, await gonder(A, c, tx, u, () => {})); if (r.durum !== 'tamam') throw hata(r.durum === 'belirsiz' ? 'Sonuç henüz belli değil. Cüzdanındaki son işlemlere bak.' : 'Pay yazılamadı, yalnızca ağ ücreti gitti.');
    ozetKapat(); yaz(`${kisa(goster(A, kime))} artık havuzdan almadan da ${n ? guzel(n, hane) : '0'} ${k.sembol} satabilir.`);
  });
  $('oz').replaceChildren(el('p', {}, el('b', { textContent: `${k.sembol} satış payı` })), el('p', { className: 's', textContent: 'Yazdığın miktar eskisinin yerine geçer. 0 yazarsan pay kalkar. Bu, token göndermez.' }), el('label', { htmlFor: 'pyA', textContent: 'Cüzdan adresi' }), a, el('label', { htmlFor: 'pyM', textContent: 'Kaç token satabilsin' }), m, g, el('div', { className: 'r' }, v)); yaz('');
  $('oz').hidden = false; $('ko').hidden = true; $('oz').scrollIntoView({ block: 'center' });
}
const kuralNotu = k => `${k.sembol} SunSwap V4 havuzunda hediye kuralı var. Havuzdan aldığın tokenı her zaman satabilirsin. Hediye ya da transferle gelen token bu havuza satılamaz. Tokenı başka cüzdanına taşırsan satış hakkını da kural kontratındaki hakDevret ile taşımalısın. Havuzu kuran bu kuraldan muaftır, elindeki her tokenı satabilir. Kural kontratı: ${goster(AG[k.ag], k.kanca)}`;
async function kontrol() {
  const ag = acikAg, A = AG[ag]; acikMi(ag); ozetKapat(); const c = await baglan(); yaz('Token, bakiye ve SunSwap kontrol ediliyor...');
  const t = await tokenOku(); if (!t) throw hata('Token okunamadı, yeniden dene.');
  const s = bekleyen(ag, t.adr); if (s) { yaz('Bu token için önceki kurulumun sonucu bekleniyor...'); const r = await sonucla(s); ciz(); if (r === 'belirsiz') throw hata('Önceki kurulumun sonucu henüz belli değil. Birkaç dakika sonra yeniden dene.'); }
  const su = $('su').value, tek = tekMi(), egri = egriMi(), ucret = su === 'V2' ? 0 : Number($('uc').value), usdt = $('pr').value === 'usdt', pa = paraAdi();
  const top = miktarOku($('mk').value, t.hane); let mt = top, bas = 0n; if (tek) try { bas = miktarOku($('pm').value, 18); } catch (e) { throw hata(e.message.replace('Miktarı yaz.', 'Başlangıç fiyatını yaz.').replace(/^Miktar/, 'Fiyat')); }
  const mp = tek ? 0n : miktarOku($('pm').value, PARAHANE), B = await borsa(ag, su), para = usdt ? B.usdt : su === 'V4' ? SIFIR : B.wtrx, kural = su === 'V4' && $('hk').value === 'var'; sinirBak(ag, su, kural, mp, pa);
  if (kural) B.kanca = await kapiBul(A, B, ag, t.adr, c.adr); const kapiGerek = kural && !B.kanca;
  if (t.adr === B.wtrx || t.adr === B.usdt) throw hata('Token olarak TRX ya da USDT seçilemez. Kendi tokenını seç.');
  if (mt >= UST || mp >= UST) throw hata('Miktar SunSwap havuzu için çok büyük. Daha az token koy.');
  if (mp > BigInt(Number.MAX_SAFE_INTEGER)) throw hata(`${pa} miktarı çok büyük.`);
  if (!tek && !egri && mt * mp <= 10n ** 8n) throw hata('Miktarlar havuz kurmak için çok küçük. İkisini de artır.');
  if (usdt && Number(await oku(A, para, 'decimals')) !== PARAHANE) throw hata('USDT kontratı beklenenden farklı. İşlem yapılmadı.');
  if (su === 'V3' && Number(await oku(A, B.fabrika, 'feeAmountTickSpacing', ucret)) !== ARALIK[ucret]) throw hata('SunSwap V3 bu alım satım ücretini şu an desteklemiyor. Başka bir ücret seç.');
  const hv = kapiGerek ? { adr: '', dolu: false } : await havuzBak(A, B, t, para, ucret); if (hv.dolu) throw havuzVar(hv, t, pa, su, ucret);
  if (t.bakiye < top) throw hata(`Cüzdanında ${guzel(t.bakiye, t.hane)} ${t.sembol} var, ${guzel(top, t.hane)} yazdın.`);
  if (usdt && mp) { const v = await oku(A, para, 'balanceOf', c.adr); if (v < mp) throw hata(`Cüzdanında ${guzel(v, PARAHANE)} USDT var, ${guzel(mp, PARAHANE)} yazdın.`); }
  const h = su === 'V2' ? null : egri ? egriOku(t) : hesapla({ token: t.adr, para, ucret, tek, mt, mp, ...(tek ? { pay: bas * 10n ** 6n, payda: 10n ** BigInt(18 + t.hane) } : { pay: mp, payda: mt }) });
  if (egri) mt = h.konan;
  // Ağ ücreti: izinler ve havuzun açılması ağda denenir. Para koyma adımı izinden önce denenemez, payı üstüne eklenir
  const iz = []; for (const x of izinler(B, [{ adr: t.adr, m: mt, ad: t.sembol }, { adr: para, m: usdt ? mp : 0n, ad: pa }])) if (!await izinVar(A, B, c.adr, x)) iz.push(x);
  const [ie, kur, var_, cp, trx, ke] = await Promise.all([Promise.all(iz.map(x => { const y = x.ic ? icIzin(B, x) : { to: x.adr, data: I.encodeFunctionData('approve', [x.kime, x.m]) }; return sor(A, c.adr, y.to, y.data); })),
    hv.adr || kapiGerek ? null : sor(A, c.adr, su === 'V2' ? B.fabrika : B.kapi, acilis(B, t, para, ucret, h?.kok)), enerji(A, c.adr), istek(A, '/wallet/getchainparameters', {}), trxBakiye(A, c.adr), kapiGerek ? istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(c.adr), data: kapiVeri(B, t.adr).slice(2) }) : null]);
  if (kapiGerek && !(ke?.result?.result && ke.energy_used)) throw hata('Hediye kuralı ağda denenemedi. İşlem yapılmadı.');
  if (kur && (!kur.tamam || su === 'V4' && Number(I.decodeFunctionResult('initializePool', kur.c)[0]) === 8388607)) throw hata(`SunSwap ${su} bu token için havuz açmayı kabul etmedi. İşlem yapılmadı.`);
  const birim = BigInt(cp.chainParameter.find(x => x.key === 'getEnergyFee')?.value || 100), is_ = (ie.reduce((a, x) => a + x.enerji, 0n) + (kur ? kur.enerji : 0n) + (kapiGerek ? BigInt(ke.energy_used) + 250000n : 0n) + (su === 'V2' ? 400000n : egri ? 400000n + 200000n * BigInt(h.l.length) : 700000n)) * 13n / 10n, ust = (is_ > var_ ? is_ - var_ : 0n) * birim + 3000000n, gerek = ust + (usdt ? 0n : mp);
  if (trx < gerek) throw hata(`Cüzdanında yeterli TRX yok. ${usdt || tek ? 'Ağ ücreti' : 'Havuz ve ağ ücreti'} için yaklaşık ${sayiYaz(gerek, 6)} TRX gerekli, sende ${sayiYaz(trx, 6)} TRX var. İşlem yapılmadı.`);
  plan = { ag, su, kural, t, mt, mp, usdt, pa, ucret, tek, egri, h, kimden: c.adr }; yaz(''); const onay = iz.length + 1 + (kapiGerek ? 1 : 0);
  const sat = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), lg = el('div'), g = el('button', { type: 'button', className: 'ana', textContent: 'Havuzu kur' }), v = el('button', { type: 'button', textContent: 'Vazgeç' });
  const on = A.test ? null : el('input', { type: 'checkbox', id: 'gaO' }); if (on) on.style.cssText = 'width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f';
  const onL = on ? el('label', { htmlFor: 'gaO' }, on, el('span', { textContent: 'Bu gerçek ağ. Gerçek param gidecek, yukarıdaki tutarları ve token adresini kontrol ettim.' })) : ''; if (on) onL.style.cssText = 'display:flex;gap:10px;align-items:flex-start;margin-top:14px';
  g.onclick = () => { if (on && !on.checked) { yaz('Önce "Bu gerçek ağ" kutusunu işaretle.', 1); on.focus(); return; } yaz(''); calis(kurulum); }; v.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(sat(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), sat('Havuz:', `SunSwap ${su}` + (ucret ? `, alım satım ücreti %${oran(ucret / 10000)}` : ', alım satım ücreti %0,3')), sat('Token adresi:', goster(A, t.adr)), sat('Havuza konacak:', `${guzel(mt, t.hane)} ${t.sembol}` + (tek ? `. ${pa} konmaz.` : ` ve ${guzel(mp, PARAHANE)} ${pa}`)),
    sat('İlk fiyat:', `1 ${t.sembol} = ${h ? oran(kokFiyat(h.kok, h.on, t.hane)) : fiyat(mt, mp, t.hane)} ${pa}` + (tek ? '. SunSwap fiyatı en yakın adıma yuvarlar.' : '')),
    ...(egri ? [sat('Cüzdanında kalacak:', `bu miktardan ${guzel(h.kalan, t.hane)} ${t.sembol}.`), sat('Dilimler:', `${h.l.filter(d => d.tur === 'token').length} satış dilimi, son fiyat ${kisaSayi(h.l.at(-1).p2)} kat. ${h.l.filter(d => d.tur === 'para').length} alım dilimi.`), sat('Havuzdaki para:', `${guzel(mp, PARAHANE)} ${pa}`)] : []),
    ...(kural ? [sat('Hediye kuralı:', 'açık. Havuzdan alan satabilir, bedava gelen token satılamaz. Sen muafsın ve bu herkese görünür.')] : []),
    sat('Ağ ücreti:', `yaklaşık en çok ${sayiYaz(ust, 6)} TRX`), sat('Cüzdan onayı:', onay === 1 ? 'bir kez sorulur.' : `${onay} kez sorulur: önce ${kapiGerek ? 'hediye kuralı ve ' : ''}kullanma izni, en son havuz.`), lg, onL, g, el('div', { className: 'r' }, v));
  $('oz').hidden = false; $('ko').hidden = true;
  // Yalnızca hatırlatma: TronScan yanıt vermezse satır çıkmaz, kurulum beklemez
  T.tronscanLogo(ag, goster(A, t.adr)).then(var_ => { if (!var_) lg.replaceChildren(sat('Logo:', 'TronScan\'de henüz yok, cüzdanlarda logosuz görünür. Havuzdan önce girmen iyi olur, sonra da girebilirsin.'), el('div', { className: 'r' }, disBag('Logoyu TronScan\'e gir', `${A.ex.replace('/#', '')}/tokens/update/${goster(A, t.adr)}?type=trc20`))); }).catch(() => {});
}

// Eksik izinleri cüzdana onaylatır. l: [{ adr, m, ad, hane }]
async function izinAl(A, B, c, l) {
  const olmadi = 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.';
  for (const x of izinler(B, l)) {
    if (await izinVar(A, B, c.adr, x)) continue; if (!x.ic) { await izinVer(A, c, x.adr, x.kime, x.m, x.ad, yaz, olmadi, `TronLink miktar sorarsa ${duz(x.m, x.hane)} yaz.`); continue; }
    const tx = icIzin(B, x), u = await dene(A, c.adr, tx); yaz(`Cüzdanında onayla: SunSwap V4 için ${x.ad} izni. Bir saat geçerlidir.`);
    const r = await bekle(A, await gonder(A, c, tx, u, () => {})); if (r.durum !== 'tamam') throw hata(r.durum === 'belirsiz' ? 'Sonuç henüz belli değil. Cüzdanındaki son işlemlere bak, işlem bittiyse yeniden dene.' : olmadi);
    for (let n = 0; n < 10 && !await izinVar(A, B, c.adr, x); n++) await T.bek(2000);
  }
}
/* ---------- kurulum ---------- */
async function kurulum() {
  const p = plan; if (!p || p.ag !== acikAg || agAnahtar() !== p.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); } acikMi(p.ag); sinirBak(p.ag, p.su, p.kural, p.mp, p.pa);
  const A = AG[p.ag], { t, mt, mp, usdt, pa, su, ucret, h } = p, c = await baglan(); if (c.adr !== p.kimden) { ozetKapat(); throw hata('Cüzdandaki hesap değişti. Yeniden kontrol et. İşlem yapılmadı.'); }
  const B = await borsa(p.ag, su), para = usdt ? B.usdt : su === 'V4' ? SIFIR : B.wtrx; ozetKapat(); yaz('Ağda deneniyor...');
  if (p.kural) B.kanca = await kapiBul(A, B, p.ag, t.adr, c.adr) || await kapiKur(A, B, c, p.ag, t);
  await izinAl(A, B, c, [{ adr: t.adr, m: mt, ad: t.sembol, hane: t.hane }, { adr: para, m: usdt ? mp : 0n, ad: pa, hane: PARAHANE }]);
  const hv = await havuzBak(A, B, t, para, ucret); if (hv.dolu) throw havuzVar(hv, t, pa, su, ucret);
  const tx = havuzIslemi(B, p, para, c.adr); yaz('Havuz kurulumu ağda deneniyor...');
  let u; try { u = await dene(A, c.adr, tx); } catch (e) { if (su !== 'V2' && /kabul etmedi/.test(e.message)) throw hata(e.message + ' Transferde kesinti yapan tokenlar V3 ve V4\'te çalışmaz, onlar için V2\'yi seç.'); throw e; }
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${guzel(mt, t.hane)} ${t.sembol}${mp ? ` ve ${guzel(mp, PARAHANE)} ${pa}` : ''} ile SunSwap ${su} havuzu. Ağ ücreti en çok ${sayiYaz(u.ust, 6)} TRX.`);
  const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: p.ag, adr: t.adr, sembol: t.sembol, para: pa, surum: su, ucret, token_: duz(mt, t.hane), para_: mp ? duz(mp, PARAHANE) : '', ...(B.kanca ? { kanca: B.kanca } : {}), ...(su === 'V4' ? { ar: (h.l || [h]).map(d => [d.alt, d.ust]) } : {}), durum: 'bekliyor' };
  await gonder(A, c, tx, u, g => { if (!g) return sil(k.no); Object.assign(k, { hash: g.hash, son: g.son, imzali: g.imzali }); return kaydet(k); });
  yaz('Gönderildi, ağın onayı bekleniyor. Sayfayı kapatma...'); ciz(); const r = await sonucla(k); ciz();
  if (r === 'belirsiz') throw hata('Sonuç henüz belli değil. Yeniden kurma. Birkaç dakika sonra sayfayı yenileyip listeye bak.');
  if (r !== 'tamam') throw hata('Havuz kurulamadı. Token ve para cüzdanında duruyor, yalnızca ağ ücreti gitti.');
  $('mk').value = $('pm').value = ''; await bitti(k, t, pa, para, B).catch(() => yaz('Havuz kuruldu. Bilgisi şu an okunamadı, aşağıdaki listeden işlemi açabilirsin.')); tokenOku().catch(() => {});
}
// Fiyat yazılandan değil havuzun içinden okunur: transferde kesinti yapan tokenlarda V2'de ikisi farklı çıkar
async function bitti(k, t, pa, para, B) {
  const A = AG[k.ag], h = await havuzBak(A, B, t, para, k.ucret); if (!h.dolu) throw 0; k.havuz = k.surum === 'V4' ? h.adr : goster(A, h.adr); kaydet(k); ciz();
  yaz([el('b', { textContent: `SunSwap ${k.surum} havuzu kuruldu, herkese açık.` }), el('p', { textContent: `Şu anki fiyat: 1 ${t.sembol} = ${oran(h.fiyat)} ${pa}` }), ...(k.poz ? [el('p', { textContent: (k.pozlar?.length || 0) > 1 ? `Havuzdaki payın ${k.pozlar.length} NFT olarak cüzdanında. Onları kimseye gönderme. Paranı aşağıdaki listeden topluca geri çekebilirsin.` : `Havuzdaki payın ${k.poz} numaralı NFT olarak cüzdanında. Onu kimseye gönderme.` })] : []), el('div', { className: 'r' }, ...havuzDugme(k), islemBag(k.ag, k.hash))]);
}

/* ---------- V4: parayı geri çekme. Bütün dilimler tek işlemde kapatılır, birikmiş alım satım ücretleri de gelir ---------- */
// Bir dilimin içindeki iki taraf. Aşağı yuvarlanır
const dilimde = (L, kok, alt, ust) => { const a = kokOran(alt), b = kokOran(ust), k = kok < a ? a : kok > b ? b : kok; return [k < b ? (L << 96n) * (b - k) / b / k : 0n, k > a ? L * (k - a) / Q96 : 0n]; };
async function cekKontrol(k) {
  if (k.ag !== acikAg) throw hata('Ağ değişti. Listeyi yeniden aç.'); acikMi(k.ag); ozetKapat(); const A = AG[k.ag], c = await baglan(), B = await borsa(k.ag, 'V4'); yaz('Havuzdaki payın okunuyor...');
  const para = k.para === 'USDT' ? B.usdt : SIFIR, hane = Number(await oku(A, k.adr, 'decimals')), on = BigInt(k.adr) < BigInt(para), anahtar = anahtar4(k.adr, para, k.ucret, k.kanca), l = [];
  for (let i = 0; i < k.pozlar.length; i++) {
    let s; try { s = kucuk(await oku(A, B.kapi, 'ownerOf', k.pozlar[i])); } catch (e) { if (e.ag) throw e; continue; }   // kapatılmış NFT
    if (s !== c.adr) throw hata('Bu havuzun NFT\'leri bağlı cüzdanda değil. Havuzu kuran hesabı seç.'); l.push({ no: k.pozlar[i], alt: k.ar[i][0], ust: k.ar[i][1], L: await oku(A, B.kapi, 'getPositionLiquidity', k.pozlar[i]) });
  }
  if (!l.length) { k.cekildi = 1; kaydet(k); ciz(); throw hata('Bu havuzdaki paran zaten geri çekilmiş.'); }
  const [kok] = await oku(A, B.fabrika, 'getSlot0', kimlik4(anahtar)); let g0 = 0n, g1 = 0n;
  // En az miktarlar: bu sırada fiyat %1'den çok oynarsa işlem gerçekleşmez
  for (const d of l) { const [x, y] = dilimde(d.L, kok, d.alt, d.ust), eksi = v => v > 1n ? v - 2n : 0n; g0 += x; g1 += y; d.e0 = eksi(dilimde(d.L, kok * 1005n / 1000n, d.alt, d.ust)[0]); d.e1 = eksi(dilimde(d.L, kok * 995n / 1000n, d.alt, d.ust)[1]); }
  const C = E.AbiCoder.defaultAbiCoder(), ic = [...l.map(d => C.encode(['uint256', 'uint128', 'uint128', 'bytes'], [d.no, d.e0, d.e1, '0x'])), C.encode(['address', 'address'], [anahtar[0], anahtar[1]])];
  const tx = { to: B.kapi, value: 0n, data: I.encodeFunctionData('modifyLiquidities', [C.encode(['bytes', 'bytes[]'], ['0x' + '03'.repeat(l.length) + '11', ic]), Math.floor(Date.now() / 1000) + 1800]) }, u = await dene(A, c.adr, tx); yaz('');
  const sat = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), g = el('button', { type: 'button', className: 'ana', textContent: 'Parayı geri çek' }), v = el('button', { type: 'button', textContent: 'Vazgeç' });
  v.onclick = () => { ozetKapat(); yaz(''); }; g.onclick = () => calis(async () => {
    ozetKapat(); const c2 = await baglan(); if (c2.adr !== c.adr || agAnahtar() !== k.ag) throw hata('Cüzdan ya da ağ değişti. İşlem yapılmadı.');
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: havuzdaki paranın geri çekilmesi.`); const r = await bekle(A, await gonder(A, c, tx, u, () => {}));
    if (r.durum !== 'tamam') throw hata(r.durum === 'belirsiz' ? 'Sonuç henüz belli değil. Cüzdanındaki son işlemlere bak, sonra yeniden dene.' : 'Para çekilemedi, havuzda duruyor. Yalnızca ağ ücreti gitti. Fiyat bu sırada değişmiş olabilir, yeniden dene.');
    k.cekildi = 1; kaydet(k); ciz(); yaz('Paran cüzdanına döndü. Havuz boşaldı.'); if (bilgi) tokenOku().catch(() => {});
  });
  $('oz').replaceChildren(sat(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), sat('Havuz:', `${k.sembol} / ${k.para} · ${surumAdi(k)}`), sat('Geri gelecek:', `yaklaşık ${guzelAz(on ? g0 : g1, hane)} ${k.sembol} ve ${guzelAz(on ? g1 : g0, PARAHANE)} ${k.para}. Birikmiş alım satım ücretleri de eklenir.`), sat('Sonra:', 'Havuz boşalır. Yeniden para koyan olmazsa kimse alıp satamaz.'), sat('Ağ ücreti:', `en çok ${sayiYaz(u.ust, 6)} TRX`), g, el('div', { className: 'r' }, v));
  $('oz').hidden = false; $('ko').hidden = true; $('oz').scrollIntoView({ block: 'center' });
}

/* ---------- V4: al ve sat. Fiyat SunSwap'ın teklif kontratına sorulur, işlem SunSwap'ın kendi takas kontratıyla yapılır ---------- */
const KAYMA = 2n, ALSAT = { al: 'Al', sat: 'Sat' };   // onay sırasında fiyat en çok %2 kötüleşebilir, fazlasında işlem gerçekleşmez
async function takasBak(ag) {
  const A = AG[ag], B = await borsa(ag, 'V4'), Y = YER[ag].V4, takas = kucuk(tCoz(Y.takas)), teklif = kucuk(tCoz(Y.teklif)), [a, b, d] = await Promise.all([oku(A, takas, 'V4_CL_POSITION_MANAGER'), oku(A, takas, 'clPoolManager'), oku(A, teklif, 'poolManager')]);
  if (kucuk(a) !== B.kapi || kucuk(b) !== B.fabrika || kucuk(d) !== B.fabrika) throw hata('SunSwap\'ın takas kontratı beklenenden farklı görünüyor. Güvenlik için işlem yapılmadı.'); return { ...B, kapi: takas, teklif };
}
async function teklifAl(A, B, sahip, anahtar, yon, m) {
  const r = await sor(A, sahip, B.teklif, I.encodeFunctionData('quoteExactInputSingle', [[anahtar, yon, m, '0x']]));
  if (!r.tamam) throw hata(r.c.includes(E.id('SatisHakkiYok()').slice(2, 10)) ? 'Hediye kuralı bu satışa izin vermiyor: bu cüzdan, havuzdan aldığından ya da satış payından fazlasını satamaz. İşlem yapılmadı.' : r.c.includes(E.id('NotEnoughLiquidity(bytes32)').slice(2, 10)) ? 'Havuzda bu kadar karşılık yok. Daha küçük bir miktar yaz. İşlem yapılmadı.' : 'SunSwap bu miktar için fiyat vermedi. Havuz boş olabilir. İşlem yapılmadı.');
  const [v] = I.decodeFunctionResult('quoteExactInputSingle', r.c); if (!v) throw hata('Havuzda karşılık kalmamış ya da miktar çok küçük. İşlem yapılmadı.'); return v;
}
function takasIslemi(B, anahtar, yon, m, enaz) {
  const C = E.AbiCoder.defaultAbiCoder(), [g, c] = yon ? [anahtar[0], anahtar[1]] : [anahtar[1], anahtar[0]], trx = g === SIFIR;
  const ic = C.encode(['bytes', 'bytes[]'], ['0x060c0f', [C.encode([`tuple(tuple${ANAHTAR},bool,uint128,uint128,bytes)`], [[anahtar, yon, m, enaz, '0x']]), C.encode(['address', 'uint256'], [g, m]), C.encode(['address', 'address', 'uint256'], [c, '0x' + '1'.padStart(40, '0'), enaz])]]);
  // TRX ile alımda havuz hepsini kullanmazsa artanı cüzdana geri döner (komut 4)
  return { to: B.kapi, value: trx ? m : 0n, data: I.encodeFunctionData('execute', [trx ? '0x1204' : '0x12', [ic, ...(trx ? [C.encode(['address', 'address', 'uint256'], [SIFIR, '0x' + '1'.padStart(40, '0'), 0n])] : [])], Math.floor(Date.now() / 1000) + 1200]) };
}
async function takasAc(k, ne) {
  if (k.ag !== acikAg) throw hata('Ağ değişti. Listeyi yeniden aç.'); acikMi(k.ag); ozetKapat(); const A = AG[k.ag], c = await baglan(); yaz('Cüzdan okunuyor...');
  const para = k.para === 'USDT' ? kucuk(tCoz(YER[k.ag].usdt)) : SIFIR, hane = Number(await oku(A, k.adr, 'decimals')), al = ne === 'al', [bt, bp] = await Promise.all([oku(A, k.adr, 'balanceOf', c.adr), para === SIFIR ? trxBakiye(A, c.adr) : oku(A, para, 'balanceOf', c.adr)]);
  let hak = null; if (!al && k.kanca) { await kapiYukle(); const x = await okuI(H, A, k.kanca, 'satilabilir', c.adr); hak = x >= 1n << 255n ? null : x; }
  const m = el('input', { id: 'asM', inputMode: 'decimal', autocomplete: 'off', placeholder: al ? 'örnek: 1' : 'örnek: 5' }), g = el('button', { type: 'button', className: 'ana', textContent: 'Fiyatı gör' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), cins = al ? k.para : k.sembol, gh = al ? PARAHANE : hane, ch = al ? hane : PARAHANE;
  v.onclick = () => { ozetKapat(); yaz(''); }; g.onclick = () => calis(async () => { const n = miktarOku(m.value, gh); await takasOzet(k, { al, n, gh, ch, hane, para, cins, diger: al ? k.sembol : k.para, kimden: c.adr }); });
  $('oz').replaceChildren(el('p', {}, el('b', { textContent: `${k.sembol} ${al ? 'al' : 'sat'}` }), ` · ${surumAdi(k)}`), el('p', { className: 's', textContent: `Cüzdan: ${kisa(goster(A, c.adr))}. Sende ${guzelAz(al ? bp : bt, gh)} ${cins} var.` + (hak === null ? '' : ` Hediye kuralına göre bu cüzdan en çok ${guzelAz(hak, hane)} ${k.sembol} satabilir.`) }),
    el('label', { htmlFor: 'asM', textContent: al ? `Kaç ${k.para} harcayacaksın` : `Kaç ${k.sembol} satacaksın` }), m, g, el('div', { className: 'r' }, v)); yaz(''); $('oz').hidden = false; $('ko').hidden = true; $('oz').scrollIntoView({ block: 'center' });
}
async function takasOzet(k, s) {
  const A = AG[k.ag], c = await baglan(); if (c.adr !== s.kimden) { ozetKapat(); throw hata('Cüzdandaki hesap değişti. Düğmeye yeniden bas.'); } yaz('SunSwap\'tan fiyat soruluyor...');
  const B = await takasBak(k.ag), girdi = s.al ? s.para : k.adr, bak = girdi === SIFIR ? await trxBakiye(A, c.adr) : await oku(A, girdi, 'balanceOf', c.adr); if (bak < s.n) throw hata(`Cüzdanında ${guzelAz(bak, s.gh)} ${s.cins} var, ${guzel(s.n, s.gh)} yazdın.`);
  const anahtar = anahtar4(k.adr, s.para, k.ucret, k.kanca), yon = anahtar[0] === girdi, v = await teklifAl(A, B, c.adr, anahtar, yon, s.n), enaz = v * (100n - KAYMA) / 100n || 1n, birim = s.al ? sayi(s.n, s.gh) / sayi(v, s.ch) : sayi(v, s.ch) / sayi(s.n, s.gh);
  const sat = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), g = el('button', { type: 'button', className: 'ana', textContent: s.al ? 'Al' : 'Sat' }), w = el('button', { type: 'button', textContent: 'Vazgeç' }); w.onclick = () => { ozetKapat(); yaz(''); };
  g.onclick = () => calis(async () => {
    ozetKapat(); const c2 = await baglan(); if (c2.adr !== c.adr || agAnahtar() !== k.ag) throw hata('Cüzdan ya da ağ değişti. İşlem yapılmadı.');
    if (girdi !== SIFIR) await izinAl(A, B, c, [{ adr: girdi, m: s.n, ad: s.cins, hane: s.gh }]);
    yaz('Fiyat yeniden kontrol ediliyor...'); if (await teklifAl(A, B, c.adr, anahtar, yon, s.n) < enaz) throw hata('Fiyat bu sırada %2\'den çok değişti. İşlem yapılmadı, yeniden fiyat al.');
    const tx = takasIslemi(B, anahtar, yon, s.n, enaz), u = await dene(A, c.adr, tx); yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${guzel(s.n, s.gh)} ${s.cins} ver, en az ${guzelAz(enaz, s.ch)} ${s.diger} al. Ağ ücreti en çok ${sayiYaz(u.ust, 6)} TRX.`);
    const g2 = await gonder(A, c, tx, u, () => {}), r = await bekle(A, g2); if (r.durum !== 'tamam') throw hata(r.durum === 'belirsiz' ? 'Sonuç henüz belli değil. Yeniden deneme, cüzdanındaki son işlemlere bak.' : 'İşlem gerçekleşmedi, yalnızca ağ ücreti gitti. Fiyat bu sırada değişmiş olabilir.');
    let f = 0; try { f = (await havuzBak(A, { ...B, kanca: k.kanca }, { adr: k.adr, hane: s.hane }, s.para, k.ucret)).fiyat; } catch { }
    yaz([el('b', { textContent: s.al ? `${k.sembol} alındı.` : `${k.sembol} satıldı.` }), el('p', { textContent: `Yaklaşık ${guzelAz(v, s.ch)} ${s.diger} cüzdanında.` + (f ? ` Havuzun yeni fiyatı: 1 ${k.sembol} = ${oran(f)} ${k.para}` : '') }), el('div', { className: 'r' }, islemBag(k.ag, g2.hash))]); if (bilgi) tokenOku().catch(() => {});
  });
  $('oz').replaceChildren(sat(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), sat('Vereceğin:', `${guzel(s.n, s.gh)} ${s.cins}`), sat('Alacağın:', `yaklaşık ${guzelAz(v, s.ch)} ${s.diger}, en az ${guzelAz(enaz, s.ch)}`), sat('Ortalama fiyat:', `1 ${k.sembol} = ${oran(birim)} ${k.para}`), g, el('div', { className: 'r' }, w)); yaz(''); $('oz').hidden = false; $('ko').hidden = true;
}

$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); };
$('cuB').onclick = () => calis(async () => { await baglan(); if (bilgi) await tokenOku(); });
$('to').onchange = () => { $('el').hidden = $('to').value !== 'elle'; okuSessiz(); }; $('ea').onchange = okuSessiz;
function secimYaz() {
  const s = $('su').value, tek = tekMi(), egri = egriMi(); $('suN').textContent = SURUM[s]; $('v3k').hidden = s === 'V2'; $('skN').hidden = !tek; $('egK').hidden = $('hpK').hidden = !egri;
  $('hkK').hidden = s !== 'V4' || !!YER[acikAg]?.kuralsiz; $('hkN').hidden = $('hk').value !== 'var';
  $('mkE').textContent = egri ? 'Ayıracağın toplam token' : 'Havuza konacak token'; $('hfE').textContent = `Başlangıç fiyatı (1 token kaç ${paraAdi()})`;
  $('pmE').textContent = tek ? `Başlangıç fiyatı (1 token kaç ${paraAdi()})` : egri ? `Koyacağın ${paraAdi()}` : 'Havuza konacak ' + paraAdi(); $('pm').placeholder = tek ? 'örnek: 0,0002' : egri ? 'örnek: 10' : 'örnek: 100'; if (plan) yaz(''); ozetKapat(); ilkYaz();
}
for (const i of ['pr', 'uc', 'kt', 'se', 'ds', 'hk']) $(i).onchange = secimYaz;
$('su').onchange = () => { if ($('su').value !== 'V4' && $('sk').value === 'egri') $('sk').value = 'tam'; secimYaz(); };
$('sk').onchange = () => { if ($('sk').value === 'egri') $('su').value = 'V4'; $('pm').value = ''; secimYaz(); }; secimYaz();
$('hp').onclick = () => { if (!bilgi || bilgi.bakiye === null) { yaz('Önce tokenı seç ve cüzdanı bağla.', 1); return; } ozetKapat(); yaz(''); $('mk').value = duz(bilgi.bakiye, bilgi.hane); ilkYaz(); };
for (const i of ['mk', 'pm', 'ea', 'hf']) $(i).oninput = () => { if (plan) { ozetKapat(); yaz(''); } ilkYaz(); };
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
  const Y = YER[acikAg]; for (const o of $('su').options) o.disabled = !!Y.yalniz && o.value !== Y.yalniz; if (Y.yalniz) $('su').value = Y.yalniz; if (Y.kuralsiz) $('hk').value = 'yok';
  $('snN').hidden = !Y.yalniz; $('snN').textContent = Y.yalniz ? `Gerçek ağda şimdilik yalnızca ${Y.yalniz} açık, bir havuza en çok ${Y.tavan.USDT} USDT ya da ${Y.tavan.TRX} TRX konabilir. Hediye kuralı kapalı. Diğerleri deneme ağında.` : ''; secimYaz();
  const l = uretilenler(acikAg); $('to').replaceChildren(...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); $('el').hidden = !!l.length; if (acik && l.length) okuSessiz(); ciz();
}
async function ac(adr) {                     // adr: Tokenlerim'den gelindiyse o token seçili açılır
  goz(true); try { await hazirla(); } catch (e) { hataYaz(e); return; } if (kutu.hidden || mesgul || !bizim()) return; acikAg = agAnahtar(); agYaz();
  if (adr && [...$('to').options].some(o => o.value === adr)) { $('to').value = adr; $('to').dispatchEvent(new Event('change')); }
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
// İzleme ekranı için: panelden kurulan havuzlar ve o anki fiyatları. Yalnızca okur
const havuzlarim = ag => YER[ag] ? liste().filter(x => x?.ag === ag && x.hash && x.durum === 'tamam') : [];
async function havuzFiyat(k) {
  await hazirla(); await TK.hazirla(); const A = AG[k.ag], su = k.surum || 'V2', B = { ...await borsa(k.ag, su), kanca: k.kanca }, para = k.para === 'USDT' ? B.usdt : su === 'V4' ? SIFIR : B.wtrx;
  const h = await havuzBak(A, B, { adr: k.adr, hane: Number(await oku(A, k.adr, 'decimals')) }, para, k.ucret); return h.dolu && h.fiyat ? oran(h.fiyat) : '';
}
// Tokenlerim'deki Al / Sat: panelden kurulmuş, parası çekilmemiş V4 havuzu
const acikHavuz = (ag, adr) => { let a; try { a = kucuk(/^T/.test(adr) ? tCoz(adr) : adr); } catch { return null; } return havuzlarim(ag).find(k => k.pozlar && k.ar && !k.cekildi && k.adr === a) || null; };
const alSat = async (adr, ne) => { const k = acikHavuz(agAnahtar(), adr); if (!k) return; await ac(adr); await calis(() => takasAc(k, ne)); };
window.tpTronHavuz = { ac, acikHavuz, alSat, havuzlarim, fiyat: havuzFiyat, kapat: () => goz(false), YER, kokOran, adim, hesapla, hesaplaEgri };
})();
