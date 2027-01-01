/* Kapalı Satış: PancakeSwap Infinity'de alım satımı kapalı bekleyen BNB/token havuzu, sonra kalıcı açılış. Bedava gelen token açılıştan sonra da havuza satılamaz. Flap Lansman ekranının en altında durur, token da burada oluşturulabilir. flap.js'ten sonra yüklenir, özel anahtar istemez.
   Kilit SatisKapisi kontratıdır (satis-kapisi-kontrat.json): sahibi, ücreti, güncelleme yolu yoktur. Kapalıyken yalnızca muaf cüzdanlar alıp satar: kuran baştan muaftır, diğerlerini listeyi yöneten cüzdan ekler ve çıkarır. Muaf olmayan, açılıştan sonra da yalnızca havuzdan aldığı kadarını ve yöneticinin verdiği payı satabilir, bedava geleni satamaz. Yönetim devredilebilir. Açılan bir daha kapanmaz, son tarihte kendiliğinden açılır.
   Kontratı ilk kullanan kurar, adresi herkes için aynıdır (CREATE2). Kayıt tutulmaz, liste ağdan okunur.
   Gerçek ağ, panel sahibinin isteğiyle açıldı: kontrat bağımsız bir uzmana denetletilmedi, ekran bunu kurulumdan önce yazar ve onay ister. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, net = document.getElementById('net'), yuva = document.getElementById('flapLansman')?.shadowRoot;
if (!T?.sabitUret || !TK?.gonder || !TR || !net || !yuva || window.tpKapi) return;
const { AG, agAnahtar, hata, rpc, bagla, evmSec, evmSayi, sayiYaz, uretilenler, kopDugme, disBag, logoBagla, pinVar, T_jwt } = T, { dene, gonder, bekle, izinVer } = TK, { miktarOku, duz, guzel } = TR;
const KAPI = { 'bsc-main': { havuz: '0xa0FfB9c1CE1Fe56963B0321B32E7A0302114058b', pozisyon: '0x55f4c8abA71A1e923edC303eb4fEfF14608cC226', fiyat: '0xd0737C9762912dD34c3271197E362Aa736Df0926', takas: '0xd9C500DfF816a1Da21A48A732d3498Bf09dc9AEB', izin: '0x31c2F6fcFf4F8759b3Bd5Bf0e1084A055615c768', eski: [], onceki: [] }, 'bsc-testnet': { havuz: '0x36A12c70c9Cf64f24E89ee132BF93Df2DCD199d4', pozisyon: '0x77DedB52EC6260daC4011313DBEE09616d30d122', fiyat: '0x5d544D0ad627a72d7Fb53c22D8888663FC5d5B0d', takas: '0x87FD5305E6a40F378da124864B2D479c2028BD86', izin: '0x31c2F6fcFf4F8759b3Bd5Bf0e1084A055615c768', eski: ['0xC7019dEacc5120d9b0c4944FaC078dA23829B8aE'], onceki: ['0x53Ce00E66dB28d7d4283Ba1aE7EB286692320206'] } };   // takas: PancakeSwap Universal Router, izin: PancakeSwap Permit2 (github.com/pancakeswap/infinity-universal-router). eski: muaf listesi olmayan ilk kilit, havuzları listede kalsın diye. onceki: muaf listesi olan ama çıkarma ve devir olmayan kilit
const KURUCU = '0x4e59b44847b379578588920cA78FbF26c0B4956C', SIFIR = '0x' + '0'.repeat(40), ENUZUN = 179, ENMUAF = 99, CIKAN = 'Listeden çıkarılan cüzdan yalnızca havuzdan aldığı kadarını satabilir, bedava gelen tokenı satamaz.', BIRIM = 1n << 96n;
const KEY = '(address,address,address,address,uint24,bytes32)';
let E, K, acikAg = null, mesgul = false, bagli = '', plan = null, satirlar = [], bulunan = [];
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'kapaliSatis', hidden: true }); kutu.setAttribute('aria-label', 'Kapalı Satış');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select,textarea{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}textarea{min-height:110px;box-sizing:border-box;resize:vertical}.esit{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}@media(max-width:520px){.esit{grid-template-columns:1fr}}
.oz{margin-top:16px;padding:16px;border-radius:12px;border:2px solid #e0115f;font-size:18px}.oz p{margin:8px 0;overflow-wrap:anywhere}ul{margin:8px 0;padding-left:22px}li{margin:6px 0}li.m{font-size:18px;overflow-wrap:anywhere}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b">Kapalı Satış</h2><p class="s">İsteğe bağlı. Satış hemen başlamasın istiyorsan token ve havuz burada birlikte kurulur, müşterin hazır olunca sen açarsın.</p>
<div class="r"><button type="button" id="gos" aria-expanded="false">Kapalı satış hazırla</button></div><div id="gov" hidden>
<div id="yok" hidden><p>Bu özellik bu ağda çalışmaz.</p><div class="r"><button type="button" id="yg">Deneme ağında dene</button></div></div>
<div id="ic"><div id="ga" class="oz" hidden><p><b>Gerçek para kullanılır.</b></p><p>Bu kilidi bağımsız bir uzman denetlemedi. Bir hata çıkarsa havuzdaki para kaybolabilir ve kurulan kilit düzeltilemez. Önce deneme ağında dene, sonra kaybetmeyi göze aldığın küçük bir tutarla başla.</p></div><p class="s">Flap'te oluşan token hemen satışa açılır, kapatılamaz. Bu yüzden kapalı satışın tokenı burada oluşur ve PancakeSwap havuzuyla açılır.</p>
<ul class="s"><li>Kapalıyken yalnızca sen ve muaf yazdığın cüzdanlar alıp satabilir.</li><li>Açınca herkes alabilir, bir daha kapatılamaz.</li><li>Bedava gönderdiğin token havuza satılamaz, satış açıldıktan sonra da. Herkes yalnızca havuzdan aldığı kadarını satabilir.</li><li>İstersen hediye alan birine küçük bir satış payı verirsin, örnek: 50 token. Miktarı sen belirlersin.</li><li>Muaf cüzdanlar elindekinin hepsini satabilir.</li><li>Son tarih gelince kendiliğinden açılır.</li><li>Havuza konan para kapalıyken de geri çekilebilir.</li></ul>
<div class="r"><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div>
<form id="f" novalidate><label for="to">Token</label><select id="to"></select><div id="yn"><div class="esit"><div><label for="ad">Token adı</label><input id="ad" maxlength="32" autocomplete="off" placeholder="örnek: Mavi Token"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="MAVI"></div></div>
<label for="ar">Toplam arz</label><input id="ar" inputmode="numeric" autocomplete="off" value="1.000.000.000"><label for="lo">Logo</label><input id="lo" type="file" accept="image/*">
<div id="pk" hidden><label for="pi">Pinata anahtarı (JWT, yalnızca ilk sefer)</label><input id="pi" type="text" name="pinata-jwt" autocomplete="off" spellcheck="false" data-1p-ignore data-lpignore="true" style="-webkit-text-security:disc"><p class="s">Logo internette kalıcı dursun diye gerekir. Bu tarayıcıda şifreli saklanır.</p></div></div><div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false" placeholder="0x..."></div>
<div class="esit"><div><label for="mk">Havuza konacak token</label><input id="mk" inputmode="decimal" autocomplete="off" placeholder="Boş bırakırsan tamamı"></div><div><label for="bn" id="bnE"></label><input id="bn" inputmode="decimal" autocomplete="off" placeholder="örnek: 0,1"></div></div>
<p class="s">İlk fiyat bu iki sayının oranıdır.</p>
<label for="uc">Alım satım ücreti (havuza para koyana kalır)</label><select id="uc"><option value="2500">%0,25</option><option value="10000">%1</option><option value="30000">%3</option></select>
<label for="ac">Satışı açacak cüzdan</label><input id="ac" autocomplete="off" spellcheck="false" placeholder="Boş bırakırsan bağlı cüzdan açar"><p class="s">Yalnızca bu cüzdan açabilir. Paraya dokunamaz.</p>
<label for="mu">Muaf cüzdanlar (isteğe bağlı)</label><textarea id="mu" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Her satıra bir adres, 0x..."></textarea><p class="s">Satış kapalıyken de alıp satabilirler, bedava gelen tokenı da satabilirler. Havuzu kuran cüzdan baştan muaftır, yazman gerekmez. Sonradan ekleyebilir ve çıkarabilirsin. Çıkardığın cüzdan yalnızca havuzdan aldığı kadarını satabilir.</p>
<label for="ta">En geç ne zaman açılsın?</label><input id="ta" type="date">
<button class="ana" id="hz">Kontrol et</button></form><div id="oz" class="oz" hidden></div></div><div id="d" role="status" hidden></div></div></div>
<div class="k" id="lk" hidden><h3>Kapalı satış havuzlarım</h3><div id="l"></div><div class="r"><button type="button" id="ye">Yenile</button></div><label for="ha">Başkasının kurduğu havuzu bul</label><input id="ha" autocomplete="off" spellcheck="false" placeholder="Token adresi, 0x..."><div class="r"><button type="button" id="hb">Havuzu bul</button></div><p class="s">Seni muaf yaptılarsa havuz bu listede kendiliğinden çıkmaz, token adresiyle buradan bulursun.</p></div>
<div class="k" id="nk" hidden><h3>Bilmen gerekenler</h3><ul><li>Muaf listesi ağda herkese açıktır. Muaflar açılıştan önce daha ucuza alabilir, bunu alıcılarına baştan söyle.</li><li>Havuzun kendisini muaf yazman gerekmez. Kilit havuzdaki paranın çekilmesini durdurmaz.</li><li>PancakeSwap bu kilidi kendi sitesinde tanımadan havuzu sitesinde göstermeyebilir. Bunun için PancakeSwap'a başvurulur.</li><li>Kilit yalnızca bu havuz içindir. Elinde token olan biri başka yerde ayrı bir havuz açabilir, hediye token orada satılabilir. Açılışa kadar tokenı kimseye dağıtma.</li><li>Alıcılarına baştan söyle: satış hakkı, tokenı havuzdan alan cüzdana bağlıdır. Tokenı başka cüzdana gönderirse oradan satamaz, geri gönderirse satar. Ağ ücretini başkasının ödediği akıllı cüzdanlarla alan kişi satamayabilir, normal cüzdan kullansın.</li><li>Bu havuza para koymayı yalnızca muaf cüzdanlar yapabilir.</li><li>Her transferde kesinti yapan tokenlarla çalışmaz.</li></ul></div>`;
const $ = i => kok.getElementById(i); yuva.append(kutu); const logoVar = logoBagla($('lo'));
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /user (rejected|denied)|cancel/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); if (e?.alan) $(e.alan).focus(); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('button,select,input,textarea')) b.disabled = v; };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), gun = s => new Date(Number(s) * 1000).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const yukle = async () => { E ||= await T.ethers(); await TK.hazirla(); if (!K) try { const y = await fetch('satis-kapisi-kontrat.json?v=3'); if (!y.ok) throw 0; K = await y.json(); } catch { throw hata('Gerekli dosya yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };

/* ---------- ağ ---------- */
const kod = ag => E.concat(['0x' + K.kod, E.AbiCoder.defaultAbiCoder().encode(['address', 'address'], [KAPI[ag].havuz, KAPI[ag].pozisyon])]);
const kapiAdr = ag => E.getCreate2Address(KURUCU, '0x' + '0'.repeat(64), E.keccak256(kod(ag)));
const ERC = ['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)'];
const DIS = [`function quoteExactInputSingle((${KEY} poolKey,bool zeroForOne,uint128 exactAmount,bytes hookData)) returns (uint256,uint256)`, 'function getSlot0(bytes32) view returns (uint160,int24,uint24,uint24)', 'function getPositionLiquidity(uint256) view returns (uint128)', 'function ownerOf(uint256) view returns (address)', 'function modifyLiquidities(bytes,uint256) payable', 'function execute(bytes,bytes[],uint256) payable'];
const kapiA = () => new E.Interface(K.abi), disA = () => new E.Interface(DIS);
const oku = (ag, to, i, ad, ...p) => okuKim('', ag, to, i, ad, ...p);
async function okuKim(kim, ag, to, i, ad, ...p) { const c = await rpc(AG[ag], 'eth_call', { ...(kim ? { from: kim } : {}), to, data: i.encodeFunctionData(ad, p) }, 'latest'); if (!c || c === '0x') throw hata('Bu adreste beklenen kontrat bulunamadı.'); return i.decodeFunctionResult(ad, c); }
const kuruluMu = async (ag, adr) => ((await rpc(AG[ag], 'eth_getCode', adr, 'latest')) || '').length > 2;
async function islem(A, c, tx, mesaj, olmadi) {
  const u = await dene(A, c.adr, tx); yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${mesaj}.`);
  const g = await gonder(A, c, tx, u, () => true); yaz('Ağın onayı bekleniyor. Sayfayı kapatma...'); const r = await bekle(A, g);
  if (r.durum === 'belirsiz') throw hata('Sonuç henüz belli değil. Birkaç dakika sonra "Yenile" düğmesine bas.'); if (r.durum !== 'tamam') throw hata(olmadi); return r;
}

/* ---------- kurma ---------- */
const cuzYaz = () => { $('cuY').textContent = bagli ? 'Bağlı: ' + kisa(E.getAddress(bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = evmSayi() < 2; };
async function baglan() { const c = await bagla(AG[acikAg]); if (c.adr !== bagli) { bagli = c.adr; satirlar = []; bulunan = []; } cuzYaz(); return c; }
function adresCoz(s) { const a = E.getAddress(s.toLowerCase().startsWith('0x') && s === s.toUpperCase().replace('X', 'x') ? s.toLowerCase() : s); if (a === SIFIR) throw 0; return a; }
function adresOku(i, ad) { try { return adresCoz($(i).value.trim()); } catch { throw hata(`${ad} geçerli değil. Kopyalayıp yeniden yapıştır.`, { alan: i }); } }
const miktar = (i, h) => { try { return miktarOku($(i).value, h); } catch (e) { throw hata(e.message, { alan: i }); } };
// Kilit, işlemi imzalayan cüzdana bakar: kontrat cüzdanlar ve havuz adresleri muaf yazılsa da çalışmaz, baştan uyarılır
async function muafOku(ag, metin, haric, e) {
  const l = []; for (const s of metin.split(/[\s,;]+/).filter(Boolean)) { let a; try { a = adresCoz(s); } catch { throw hata(`Listede geçersiz adres var: ${s.slice(0, 50)}`, e); } if (!l.includes(a) && !haric.some(x => x.toLowerCase() === a.toLowerCase())) l.push(a); }
  if (l.length > ENMUAF) throw hata(`En çok ${ENMUAF} cüzdan yazabilirsin, ${l.length} tane yazdın.`, e);
  for (let n = 0; n < l.length; n += 10) await Promise.all(l.slice(n, n + 10).map(async a => { const k = await rpc(AG[ag], 'eth_getCode', a, 'latest') || ''; if (k.length > 2 && !/^0xef0100/i.test(k)) throw hata(`${kisa(a)} bir cüzdan değil, kontrat adresi. Kontratlar burada çalışmaz, listeden sil.`, e); }));
  return l;
}
const ozetKapat = () => { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('hz').hidden = false; };
const gunEkle = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
async function kontrol() {
  const ag = acikAg, A = AG[ag], yeni = $('to').value === 'yeni' ? yeniOku() : null; ozetKapat(); const token = yeni ? '' : $('to').value === 'elle' ? adresOku('ea', 'Token adresi') : E.getAddress($('to').value);
  const t = $('ta').value; if (!t || t <= gunEkle(0) || t > gunEkle(ENUZUN)) throw hata(`Yarından başlayarak en çok ${ENUZUN} gün sonrası için bir tarih seç.`, { alan: 'ta' });
  const son = Math.floor(new Date(t + 'T23:59:00').getTime() / 1000), acan = $('ac').value.trim() ? adresOku('ac', 'Açacak cüzdan') : ''; yaz('Cüzdanında bağlantıyı onayla...'); const c = await baglan(); yaz('Ağdan okunuyor...'); const muaf = await muafOku(ag, $('mu').value, [c.adr], { alan: 'mu' });
  const erc = new E.Interface(ERC); let hane = 18, sembol = yeni?.f.sembol, bak = yeni ? BigInt(yeni.f.birim) : 0n; if (!yeni) try { hane = Number((await oku(ag, token, erc, 'decimals'))[0]); sembol = (await oku(ag, token, erc, 'symbol'))[0]; bak = (await oku(ag, token, erc, 'balanceOf', c.adr))[0]; } catch (e) { if (e.ag) throw e; throw hata('Bu adreste bir token bulunamadı. Ağı ve adresi kontrol et.'); }
  const mk = $('mk').value.trim() ? miktar('mk', hane) : bak, bnb = miktar('bn', 18), ucret = Number($('uc').value); if (!mk || bak < mk) throw hata(yeni ? 'Havuza konacak token toplam arzdan fazla olamaz.' : `Cüzdanında ${guzel(bak, hane)} ${sembol} var${mk ? `, ${guzel(mk, hane)} yazdın` : ''}.`, { alan: 'mk' });
  const para = BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest')); if (para <= bnb) throw hata(`Cüzdanında ${sayiYaz(para, 18)} ${A.para} var. Havuz için ${sayiYaz(bnb, 18)} ve ayrıca ağ ücreti gerekir.`, { alan: 'bn' });
  const adr = kapiAdr(ag), kurulu = await kuruluMu(ag, adr); if (kurulu && !yeni) { const i = kapiA(), h = (await oku(ag, adr, i, 'havuzu', token, ucret))[0]; if ((await oku(ag, adr, i, 'kayit', havuzNo(h)))[0] !== SIFIR) throw hata('Bu token için bu ücretle kapalı havuz zaten var. Başka bir ücret seç.', { alan: 'uc' }); }
  plan = { ag, kimden: c.adr, yeni, token, sembol, hane, mk, bnb, ucret, acan: acan || E.getAddress(c.adr), son, muaf }; yaz('');
  const p = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), gn = el('button', { type: 'button', className: 'ana', textContent: yeni ? 'Token\'ı ve kapalı havuzu kur' : 'Kapalı havuzu kur' }), vz = el('button', { type: 'button', textContent: 'Vazgeç' }), fiyat = Number(bnb) / 1e18 / (Number(mk) / 10 ** hane);
  const ok = el('input', { type: 'checkbox', style: 'width:28px;min-height:28px;flex:none' }); gn.onclick = () => calis(async () => { if (!A.test && !ok.checked) throw hata('Önce üstteki kutuyu işaretle.'); await kur(); }); vz.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(p(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), ...(yeni ? [p('Yeni token:', `${yeni.f.ad} (${sembol})`), p('Toplam arz:', BigInt(yeni.f.arz).toLocaleString('tr-TR')), p('Logo:', yeni.m ? 'var' : 'yok')] : [p('Token:', `${sembol} (${token})`)]), p('Havuza konacak:', `${guzel(mk, hane)} ${sembol} ve ${sayiYaz(bnb, 18)} ${A.para}`), p('İlk fiyat:', `1 ${sembol} = ${fiyat.toLocaleString('tr-TR', { maximumSignificantDigits: 4, maximumFractionDigits: 20 })} ${A.para}`), p('Alım satım ücreti:', '%' + (ucret / 10000).toLocaleString('tr-TR')),
    p('Açacak cüzdan:', plan.acan + (plan.acan.toLowerCase() === c.adr.toLowerCase() ? ' (bağlı cüzdan)' : '')), p('Kapalıyken alıp satabilenler:', muaf.length ? `bağlı cüzdan ve ${muaf.length} cüzdan daha:` : 'yalnızca bağlı cüzdan'), ...(muaf.length ? [el('ul', {}, ...muaf.map(a => el('li', { className: 'm', textContent: a })))] : []), p('Kendiliğinden açılma:', gun(son)), p('Cüzdanda:', `en çok ${['', '', 'iki', 'üç', 'dört'][2 + !kurulu + !!yeni]} onay çıkar: ${[yeni && 'token', !kurulu && 'kilit kontratı', 'token izni'].filter(Boolean).join(', ')} ve havuz.`), el('p', {}, el('b', { textContent: `Açacak cüzdan ve tarih${yeni ? ', tokenın adı, arzı ve logosu' : ''} sonradan değiştirilemez. Muaf cüzdan eklenebilir ve çıkarılabilir. Bedava gönderdiğin token bu havuza satılamaz. Yalnızca muaf cüzdanlar ve senin pay verdiklerin satabilir.` })), ...(A.test ? [] : [el('label', { style: 'display:flex;gap:12px;align-items:flex-start;margin-top:14px;font-size:18px' }, ok, el('span', { textContent: 'Gerçek para harcanacağını ve kilidin denetlenmediğini biliyorum.' }))]), gn, el('div', { className: 'r' }, vz));
  $('oz').hidden = false; $('hz').hidden = true; $('oz').scrollIntoView({ block: 'nearest' });
}
const flapMi = a => { try { return JSON.parse(localStorage.getItem('flap-lansman') || '[]').some(x => x?.ag === acikAg && String(x.adr).toLowerCase() === a.toLowerCase()); } catch { return false; } };
const secYaz = () => { $('yn').hidden = $('to').value !== 'yeni'; $('el').hidden = $('to').value !== 'elle'; };
function tokenler(sec = 'yeni') { const l = uretilenler(acikAg).filter(([a]) => !flapMi(a)); $('to').replaceChildren(new Option('Yeni token oluştur', 'yeni'), ...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); const o = [...$('to').options].find(x => x.value.toLowerCase() === sec.toLowerCase()); $('to').value = o ? o.value : 'elle'; if (!o) $('ea').value = sec; secYaz(); }
function yeniOku() {
  const ad = $('ad').value.trim(), sembol = $('se').value.trim(), as = $('ar').value.trim().replace(/[., ]/g, '');
  if (!ad) throw hata('Token adını yaz.', { alan: 'ad' }); if (!sembol || /\s/.test(sembol)) throw hata('Sembolü boşluksuz yaz.', { alan: 'se' });
  if (!/^\d{1,15}$/.test(as) || !BigInt(as)) throw hata('Toplam arzı sayı olarak yaz, örnek 1.000.000.000.', { alan: 'ar' });
  const logo = $('lo').files[0] || null; if (!logo && !logoVar(ad + '|' + sembol)) throw hata('Logo seçmedin, token logosuz kurulur ve sonradan eklenemez. Logosuz kurmak istiyorsan düğmeye bir daha bas.');
  if (logo && (!/^image\/(png|jpeg)$/.test(logo.type) || logo.size > 1048576)) throw hata('Logo PNG ya da JPG ve en fazla 1 MB olmalı.', { alan: 'lo' });
  const anahtar = logo ? T_jwt($('pi')) : ''; if (logo && !anahtar && !pinVar()) { $('pk').hidden = false; throw hata('Logo için Pinata anahtarını yapıştır ya da logoyu kaldır.', { alan: 'pi' }); }
  const arz = BigInt(as); return { f: { ad, sembol, arz: String(arz), ondalik: 18, birim: String(arz * 10n ** 18n) }, m: logo ? { logo, aciklama: '', bag: {}, anahtar } : null };
}
const havuzNo = h => E.keccak256(E.AbiCoder.defaultAbiCoder().encode([KEY], [[...h]]));
async function kur() {
  const p = plan, A = AG[p?.ag]; if (!p || p.ag !== acikAg || agAnahtar() !== p.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); }
  const c = await baglan(); if (c.adr !== p.kimden) { ozetKapat(); throw hata('Cüzdandaki hesap değişti. Yeniden kontrol et.'); }
  const adr = kapiAdr(p.ag); yaz('Hazırlanıyor...');
  if (!await kuruluMu(p.ag, adr)) { if (!await kuruluMu(p.ag, KURUCU)) throw hata('Bu ağda kilit kontratı kurulamıyor.'); await islem(A, c, { to: KURUCU, data: E.concat(['0x' + '0'.repeat(64), kod(p.ag)]), value: 0n }, 'kilit kontratının kurulması (bir kez yapılır)', 'Kilit kontratı kurulamadı, yalnızca ağ ücreti gitti.'); if (!await kuruluMu(p.ag, adr)) throw hata('Kilit kontratı henüz görünmüyor. Biraz bekleyip yeniden bas, kaldığı yerden sürer.'); }
  // Token oluştuktan sonra bir adım yarım kalırsa düğme kaldığı yerden sürer, ikinci token oluşmaz
  if (p.yeni) { const k = await T.sabitUret(p.ag, c, p.yeni.f, p.yeni.m, yaz); p.yeni = null; p.token = E.getAddress(k.adr); tokenler(p.token); $('pi').value = ''; $('pk').hidden = true; }
  await izinVer(A, c, p.token, adr, p.mk, p.sembol, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.');
  await islem(A, c, { to: adr, data: kapiA().encodeFunctionData('kur', [p.token, p.mk, p.ucret, p.acan, p.son, p.muaf]), value: p.bnb }, `${p.sembol} havuzu, ${sayiYaz(p.bnb, 18)} ${A.para}`, 'Havuz kurulamadı, paran ve tokenın cüzdanında. Token her transferde kesinti yapıyorsa bu havuz kurulamaz.');
  ozetKapat(); for (const i of ['mk', 'bn', 'ad', 'se', 'mu']) $(i).value = ''; await listele(); yaz(`${p.sembol} havuzu kuruldu. Alım satım kapalı, yalnızca muaf cüzdanlar alıp satabilir.`);
}

/* ---------- liste ---------- */
async function listele() {
  const ag = acikAg, kim = bagli; if (!kim) return; const l = (await Promise.all([kapiAdr(ag), ...KAPI[ag].onceki, ...KAPI[ag].eski].map(adr => kilitOku(ag, adr, kim)))).flat();
  if (ag === acikAg && kim === bagli) { satirlar = l; ciz(); }
}
async function kilitOku(ag, adr, kim) {
  if (!await kuruluMu(ag, adr)) return []; const son = adr === kapiAdr(ag), yeni = son || KAPI[ag].onceki.includes(adr);   // ilk kilitte muaf listesi yoktu, çıkarma ve devir yalnızca sonuncuda var
  const i = kapiA(), d = disA(), { havuz, pozisyon } = KAPI[ag], [a, b] = await Promise.all(['acaninHavuzlari', 'kuraninHavuzlari'].map(x => oku(ag, adr, i, x, kim).then(y => [...y[0]])));
  return Promise.all([...new Set([...[...a, ...b].reverse().slice(0, 30), ...bulunan.filter(z => z.adr === adr).map(z => z.id)])].map(async id => {
    const k = await oku(ag, adr, i, 'kayit', id), erc = new E.Interface(ERC), bos = e => { if (e.ag) throw e; return null; };
    const [acik, h, sembol, hane, s, lk, sahip, muaflar, alinan, pay, paylar] = await Promise.all([oku(ag, adr, i, 'acikMi', id).then(x => x[0]), oku(ag, adr, i, 'havuzu', k.token, k.ucret).then(x => [...x[0]]), oku(ag, k.token, erc, 'symbol').then(x => x[0]).catch(() => 'Token'), oku(ag, k.token, erc, 'decimals').then(x => Number(x[0])), oku(ag, havuz, d, 'getSlot0', id).then(x => x[0]), oku(ag, pozisyon, d, 'getPositionLiquidity', k.nft).then(x => x[0]).catch(bos), oku(ag, pozisyon, d, 'ownerOf', k.nft).then(x => x[0]).catch(bos), yeni ? oku(ag, adr, i, 'muaflar', id).then(x => [...x[0]]) : [], son ? oku(ag, adr, i, 'alinan', id, kim).then(x => x[0]) : 0n, son ? oku(ag, adr, i, 'pay', id, kim).then(x => x[0]) : 0n, son ? oku(ag, adr, i, 'paylar', id).then(x => [...x[0]].map((a, n) => [a, x[1][n]])) : []]);
    const liq = lk ?? 0n; return { id, kapi: adr, yeni, yonet: son, sinir: son && !muaflar.some(z => z.toLowerCase() === kim.toLowerCase()), alinan, pay, hak: alinan + pay, paylar, muaflar, kuran: k.kuran, token: k.token, acan: k.acan, son: k.sonTarih, nft: k.nft, acik, h, sembol, hane, sahip, liq, bnb: liq * BIRIM / s, tk: liq * s / BIRIM };
  }));
}
const yuvar = (v, h) => { const b = 10n ** BigInt(Math.max(h - 2, 0)); return v > 100n * b ? (v + b / 2n) / b * b : v; };   // gösterirken iki hane
const ben = a => !!a && a.toLowerCase() === bagli.toLowerCase();
// Geri alınamayan iki işlem önce satırın içinde sorulur
function sor(y, soru, ad, f) { const e = el('button', { type: 'button', className: 'ana', textContent: ad }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), k = el('div', { className: 'oz' }, el('p', { textContent: soru }), e, el('div', { className: 'r' }, v)); e.onclick = () => calis(f); v.onclick = () => k.remove(); y.querySelector('.oz')?.remove(); y.append(k); e.focus(); }
function ciz() {
  const A = AG[acikAg]; $('lk').hidden = !bagli; if (!satirlar.length) { $('l').replaceChildren(el('p', { className: 's', textContent: 'Bu cüzdanın kapalı satış havuzu yok.' })); return; }
  $('l').replaceChildren(...satirlar.map(x => {
    const y = el('div', { className: 't' }, el('b', { textContent: `${x.sembol} / ${A.para}` }), el('div', { textContent: x.acik ? x.yonet ? 'AÇIK: herkes alabilir, havuzdan aldığı kadarını satabilir' : 'AÇIK: herkes alıp satabilir' : x.yeni ? 'KAPALI: yalnızca muaf cüzdanlar alıp satabilir' : 'KAPALI: kimse alıp satamaz' }), el('div', { className: 's', textContent: x.liq ? `Havuzda yaklaşık ${sayiYaz(x.bnb, 18)} ${A.para} ve ${guzel(yuvar(x.tk, x.hane), x.hane)} ${x.sembol}` : 'Havuzdaki para çekilmiş.' }), ...(x.acik ? [] : [el('div', { className: 's', textContent: `En geç ${gun(x.son)} tarihinde açılır. Açacak cüzdan: ${ben(x.acan) ? 'bu cüzdan' : kisa(x.acan)}` })]), ...(x.sinir ? [el('div', { textContent: `Bu cüzdan muaf değil. ${x.hak ? `En çok ${guzel(x.hak, x.hane)} ${x.sembol} satabilir${x.pay ? ` (havuzdan aldığı ${guzel(x.alinan, x.hane)}, verilen pay ${guzel(x.pay, x.hane)})` : ', havuzdan aldığı kadar'}.` : 'Havuzdan token almadığı ve satış payı olmadığı için satamaz.'}` })] : []), ...(x.paylar.length ? [payKutu(x)] : []), ...(x.yonet || x.yeni && !x.acik ? [muafKutu(x, (a, li) => sor(li, `${kisa(a)} listeden çıkarılacak. ${CIKAN}`, 'Evet, çıkar', () => muafCikar(x, a)))] : [])), r = el('div', { className: 'r' }), dg = (ad, f) => { const b = el('button', { type: 'button', textContent: ad }); b.onclick = f; r.append(b); };
    if (!x.acik && ben(x.acan)) dg('Satışı aç', () => sor(y, `${x.sembol} satışı açılacak: herkes alabilir, aldığı kadarını satabilir.${x.yonet ? ' Bedava gelen token yine satılamaz.' : ' Elinde token olan herkes satabilir.'} Bir daha kapatılamaz.`, 'Evet, satışı aç', () => satisAc(x)));
    if ((x.yonet || x.yeni && !x.acik) && ben(x.kuran) && x.muaflar.length <= ENMUAF) dg('Muaf cüzdan ekle', () => muafForm(y, x));
    if (x.yonet && ben(x.kuran)) dg('Hediyeye satış payı ver', () => payForm(y, x));
    if (x.yonet && ben(x.kuran)) dg('Yönetimi devret', () => devretForm(y, x));
    { const alir = x.acik || x.muaflar.some(ben); if (x.liq && alir) dg('Al', () => alSatForm(y, x, true)); if (x.liq && (x.sinir ? x.hak : alir)) dg('Sat', () => alSatForm(y, x, false)); }
    dg('Alım satımı sına', () => calis(() => sina(x))); if (x.liq && ben(x.sahip)) dg('Havuzdaki parayı çek', () => sor(y, `Havuzdaki paranın tamamı cüzdanına döner.${x.acik ? ' Alıcılar artık bu havuzda satış yapamaz.' : ''}`, 'Evet, parayı çek', () => cek(x)));
    r.append(kopDugme('Token adresini kopyala', x.token), disBag('BscScan\'de aç', A.ex + '/token/' + x.token)); y.append(r); return y;
  }));
}
const payKutu = x => el('details', { className: 'py', style: 'margin:8px 0' }, el('summary', { style: 'min-height:44px;cursor:pointer;display:list-item;padding:10px 0', textContent: `Satış payı verilenler (${x.paylar.length})` }), el('ul', {}, ...x.paylar.map(([a, k]) => el('li', { className: 'm', textContent: `${a}${ben(a) ? ' (bu cüzdan)' : ''}: ${k ? `kalan pay ${guzel(k, x.hane)} ${x.sembol}` : 'payı bitti'}` }))));
const muafKutu = (x, cikar) => el('details', { style: 'margin:8px 0' }, el('summary', { style: 'min-height:44px;cursor:pointer;display:list-item;padding:10px 0', textContent: `Muaf cüzdanlar (${x.muaflar.length})` }), el('ul', {}, ...x.muaflar.map(a => { const li = el('li', { className: 'm' }, a + (ben(a) ? ' (bu cüzdan)' : '') + (a.toLowerCase() === x.kuran.toLowerCase() ? ' (yönetici)' : '')); if (x.yonet && ben(x.kuran) && !ben(a)) { const b = el('button', { type: 'button', textContent: 'Listeden çıkar', onclick: () => cikar(a, li) }); b.setAttribute('aria-label', `${kisa(a)} cüzdanını listeden çıkar`); li.append(el('div', { className: 'r' }, b)); } return li; })));
function muafForm(y, x) {
  const t = el('textarea', { id: 'muE', rows: 4, spellcheck: false, autocomplete: 'off', placeholder: 'Her satıra bir adres, 0x...' }), e = el('button', { type: 'button', className: 'ana', textContent: 'Listeye ekle' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), k = el('div', { className: 'oz' }, el('label', { htmlFor: 'muE', textContent: 'Muaf olacak cüzdanlar (elindekinin hepsini satabilir)' }), t, el('p', { textContent: x.yonet ? 'İstersen sonra çıkarabilirsin. ' + CIKAN : 'Bu havuz eski kilitle kuruldu: eklenen cüzdan bir daha çıkarılamaz.' }), e, el('div', { className: 'r' }, v));
  e.onclick = () => calis(() => muafEkle(x, t.value)); v.onclick = () => k.remove(); for (const o of kok.querySelectorAll('#l .oz')) o.remove(); y.append(k); t.focus();
}
async function muafEkle(x, metin) {
  const ag = acikAg, c = await baglan(); if (!ben(x.kuran)) throw hata('Listeyi yalnızca yöneten cüzdan değiştirebilir.'); yaz('Adresler kontrol ediliyor...'); const l = await muafOku(ag, metin, x.muaflar);
  if (!l.length) throw hata('Yeni bir cüzdan adresi yaz. Listede olanlar yeniden eklenmez.'); if (x.muaflar.length + l.length > ENMUAF + 1) throw hata(`Listede ${ENMUAF + 1 - x.muaflar.length} cüzdanlık yer kaldı.`);
  await islem(AG[ag], c, { to: x.kapi, data: kapiA().encodeFunctionData('muafEkle', [x.id, l]), value: 0n }, `${x.sembol} havuzuna ${l.length} muaf cüzdan eklenmesi`, 'Cüzdan eklenemedi, yalnızca ağ ücreti gitti. Satış bu arada açılmış olabilir.'); await listele(); yaz(`${l.length} cüzdan muaf listesine eklendi.`);
}
function payForm(y, x) {
  const t = el('textarea', { id: 'pyA', rows: 3, spellcheck: false, autocomplete: 'off', placeholder: 'Her satıra bir adres, 0x...' }), m = el('input', { id: 'pyM', inputMode: 'decimal', autocomplete: 'off', placeholder: 'örnek: 50' }), e = el('button', { type: 'button', className: 'ana', textContent: 'Payı ver' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), k = el('div', { className: 'oz' }, el('label', { htmlFor: 'pyA', textContent: 'Hediye alan cüzdanlar' }), t, el('label', { htmlFor: 'pyM', textContent: `Her biri en çok kaç ${x.sembol} satabilsin?` }), m, el('p', { textContent: 'Havuz kapalıyken de satabilirler. Sattıkça pay azalır. Aynı cüzdana yeniden yazarsan yeni miktar eskisinin yerine geçer. 0 yazarsan pay kalkar.' }), e, el('div', { className: 'r' }, v));
  e.onclick = () => calis(() => payVer(x, t.value, m.value)); v.onclick = () => k.remove(); for (const o of kok.querySelectorAll('#l .oz')) o.remove(); y.append(k); t.focus();
}
async function payVer(x, metin, yazi) {
  const ag = acikAg, c = await baglan(); if (!ben(x.kuran)) throw hata('Payı yalnızca yöneten cüzdan verebilir.'); let m; if (/^\s*0+([.,]0+)?\s*$/.test(yazi)) m = 0n; else try { m = miktarOku(yazi, x.hane); } catch (e) { throw hata(e.message); } if (m === undefined || m >= 1n << 128n) throw hata('Geçerli bir miktar yaz.');
  yaz('Adresler kontrol ediliyor...'); const l = await muafOku(ag, metin, []); if (!l.length) throw hata('Hediye alan cüzdanın adresini yaz.'); const mu = l.find(a => x.muaflar.some(b => b.toLowerCase() === a.toLowerCase())); if (m && mu) throw hata(`${kisa(mu)} muaf listesinde, zaten hepsini satabiliyor. Pay vermek için önce listeden çıkar.`);
  if (m && new Set([...x.paylar.map(([a]) => a.toLowerCase()), ...l.map(a => a.toLowerCase())]).size > ENMUAF + 1) throw hata(`En çok ${ENMUAF + 1} cüzdana pay verilebilir. Payı biten birine 0 yazıp yer aç.`);
  const n = `${guzel(m, x.hane)} ${x.sembol}`; await islem(AG[ag], c, { to: x.kapi, data: kapiA().encodeFunctionData('payVer', [x.id, l, m]), value: 0n }, m ? `${l.length} cüzdana ${n} satış payı` : `${l.length} cüzdanın satış payının kaldırılması`, 'Pay yazılamadı, yalnızca ağ ücreti gitti.'); await listele(); yaz(m ? `${l.length} cüzdan, her biri en çok ${n} satabilir.` : `${l.length} cüzdanın satış payı kaldırıldı.`);
}
async function muafCikar(x, a) {
  const ag = acikAg, c = await baglan(); if (!ben(x.kuran)) throw hata('Listeyi yalnızca yöneten cüzdan değiştirebilir.');
  await islem(AG[ag], c, { to: x.kapi, data: kapiA().encodeFunctionData('muafCikar', [x.id, [a]]), value: 0n }, `${kisa(a)} cüzdanının ${x.sembol} listesinden çıkarılması`, 'Cüzdan çıkarılamadı, yalnızca ağ ücreti gitti. Satış bu arada açılmış olabilir.'); await listele(); yaz(`${kisa(a)} listeden çıkarıldı. Yalnızca havuzdan aldığı kadarını satabilir.`);
}
function devretForm(y, x) {
  const t = el('input', { id: 'dvA', spellcheck: false, autocomplete: 'off', placeholder: '0x...' }), e = el('button', { type: 'button', className: 'ana', textContent: 'Yönetimi devret' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), k = el('div', { className: 'oz' }, el('label', { htmlFor: 'dvA', textContent: 'Listeyi yönetecek yeni cüzdan' }), t, el('p', { textContent: 'Listeyi artık yalnızca o cüzdan değiştirir, seni de listeden çıkarabilir. Çıkarırsa yalnızca havuzdan aldığın kadarını satabilirsin, elindeki diğer tokenları bu havuza satamazsın. Devri geri alamazsın. Havuzdaki para ve satışı açma yetkisi değişmez.' }), e, el('div', { className: 'r' }, v));
  e.onclick = () => calis(() => devret(x, t.value)); v.onclick = () => k.remove(); for (const o of kok.querySelectorAll('#l .oz')) o.remove(); y.append(k); t.focus();
}
async function devret(x, metin) {
  const ag = acikAg, c = await baglan(); if (!ben(x.kuran)) throw hata('Yönetimi yalnızca yöneten cüzdan devredebilir.'); yaz('Adres kontrol ediliyor...'); const l = await muafOku(ag, metin, [x.kuran]);
  if (l.length !== 1) throw hata('Kendi cüzdanından farklı, tek bir cüzdan adresi yaz.'); if (x.muaflar.length > ENMUAF && !x.muaflar.some(a => a.toLowerCase() === l[0].toLowerCase())) throw hata('Liste dolu. Önce listeden bir cüzdan çıkar.');
  await islem(AG[ag], c, { to: x.kapi, data: kapiA().encodeFunctionData('yonetimDevret', [x.id, l[0]]), value: 0n }, `${x.sembol} listesinin yönetimini ${l[0]} cüzdanına devretme`, 'Yönetim devredilemedi, yalnızca ağ ücreti gitti. Satış bu arada açılmış olabilir.'); await listele(); yaz(`Listeyi artık ${kisa(l[0])} yönetiyor.`);
}
/* ---------- al ve sat: PancakeSwap'ın kendi takas kontratıyla ---------- */
function alSatForm(y, x, al) {
  const A = AG[acikAg], t = el('input', { id: 'asM', inputMode: 'decimal', autocomplete: 'off', placeholder: al ? 'örnek: 0,01' : 'örnek: 1000' }), b = el('p', {}), f = el('button', { type: 'button', className: 'ana', textContent: 'Fiyatı gör' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }), o = el('div', {}), r = el('div', { className: 'r' }), k = el('div', { className: 'oz' }, el('label', { htmlFor: 'asM', textContent: al ? `Kaç ${A.para} ile alacaksın?` : `Kaç ${x.sembol} satacaksın?` }), t, b, f, o, r);
  const sifirla = () => { o.replaceChildren(); f.hidden = false; }; t.oninput = sifirla; v.onclick = () => k.remove(); r.append(v);
  if (!al) { const h = el('button', { type: 'button', textContent: 'Hepsi' }); h.onclick = () => calis(async () => { t.value = duz(await satilabilir(x), x.hane); sifirla(); }); r.prepend(h); }
  f.onclick = () => calis(async () => {
    const p = await fiyatSor(x, al, t.value), ad = al ? x.sembol : A.para, yz = z => al ? guzel(yuvar(z, x.hane), x.hane) : sayiYaz(z, 18), s = (a, c) => el('p', {}, el('b', { textContent: a + ' ' }), c), e = el('button', { type: 'button', className: 'ana', textContent: al ? 'Satın al' : 'Sat' });
    e.onclick = () => calis(() => takas(x, p)); o.replaceChildren(s('Ödeyeceğin:', al ? `${sayiYaz(p.m, 18)} ${A.para}` : `${guzel(p.m, x.hane)} ${x.sembol}`), s('Yaklaşık alacağın:', `${yz(p.cik)} ${ad}`), s('En az:', `${yz(p.az)} ${ad}. Daha azı çıkarsa işlem yapılmaz.`), s('Fiyat kaybı (ücret dahil):', '%' + p.kayip.toLocaleString('tr-TR', { maximumFractionDigits: 2 })), ...(p.kayip > 5 ? [el('p', { className: 'h', textContent: 'Dikkat: Bu tutar havuz için büyük, fiyatı belirgin biçimde oynatıyor. Daha az yazarsan kaybın azalır.' })] : []), ...(al ? [] : [el('p', { textContent: 'Cüzdanda en çok üç onay çıkar: yalnızca bu tutar için iki izin, sonra satış.' })]), e); f.hidden = true; yaz('');
  });
  for (const z of kok.querySelectorAll('#l .oz')) z.remove(); y.append(k); t.focus();
}
const satilabilir = async x => { const b = await bakiye(x); return x.sinir && x.hak < b ? x.hak : b; };   // muaf olmayan yalnızca havuzdan aldığı kadarını ve payını satar
const bakiye = async x => (await oku(acikAg, x.token, new E.Interface(ERC), 'balanceOf', bagli))[0];
async function fiyatSor(x, al, metin) {
  const ag = acikAg, d = disA(), kim = bagli; let m; try { m = miktarOku(metin, al ? 18 : x.hane); } catch (e) { throw hata(e.message); } if (!m || m >= 1n << 127n) throw hata('Geçerli bir tutar yaz.'); yaz('Fiyat soruluyor...');
  const bak = al ? BigInt(await rpc(AG[ag], 'eth_getBalance', kim, 'latest')) : await bakiye(x); if (bak < m) throw hata(`Cüzdanında ${al ? sayiYaz(bak, 18) + ' ' + AG[ag].para : guzel(bak, x.hane) + ' ' + x.sembol} var, yazdığın tutar daha fazla.`); if (!al && x.sinir && m > x.hak) throw hata(`Bu cüzdan muaf değil. En çok ${guzel(x.hak, x.hane)} ${x.sembol} satabilir.`);
  let cik; try { cik = (await okuKim(kim, ag, KAPI[ag].fiyat, d, 'quoteExactInputSingle', [x.h, al, m, '0x']))[0]; } catch (e) { if (e.ag) throw e; throw hata('Bu havuzda bu tutarla işlem yapılamıyor. Satış kapalı olabilir ya da tutar çok büyük.'); }
  const az = cik * 98n / 100n; if (!az) throw hata('Tutar çok küçük, karşılığı sıfır çıkıyor.'); const s = (await oku(ag, KAPI[ag].havuz, d, 'getSlot0', x.id))[0], tam = al ? m * s / BIRIM * s / BIRIM : m * BIRIM / s * BIRIM / s;
  return { ag, kim, al, m, cik, az, kayip: tam > cik ? Number((tam - cik) * 10000n / tam) / 100 : 0 };
}
async function takas(x, p) {
  const ag = acikAg, A = AG[ag], c = await baglan(), { takas: yer, izin } = KAPI[ag], C = E.AbiCoder.defaultAbiCoder(), simdi = () => Math.floor(Date.now() / 1000); if (ag !== p.ag || c.adr !== p.kim) throw hata('Ağ ya da cüzdan değişti. Fiyata yeniden bak.');
  if (!p.al) {   // satışta PancakeSwap iki izin ister: token -> Permit2 -> takas kontratı. İkisi de yalnızca bu tutar içindir, ikincisi yarım saatte biter
    await izinVer(A, c, x.token, izin, p.m, x.sembol, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.');
    const i = new E.Interface(['function approve(address,address,uint160,uint48)', 'function allowance(address,address,address) view returns (uint160,uint48,uint48)']), yeter = async () => { const [v, s] = await oku(ag, izin, i, 'allowance', c.adr, x.token, yer); return v >= p.m && Number(s) > simdi() + 300; };
    if (!await yeter()) { await islem(A, c, { to: izin, data: i.encodeFunctionData('approve', [x.token, yer, p.m, simdi() + 1800]), value: 0n }, `${x.sembol} satış izni`, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.'); for (let n = 0; n < 10 && !await yeter(); n++) await T.bek(2000); }
  }
  const [g, k] = p.al ? [SIFIR, x.token] : [x.token, SIFIR], ic = C.encode(['bytes', 'bytes[]'], ['0x060c0f', [C.encode([`tuple(${KEY},bool,uint128,uint128,bytes)`], [[x.h, p.al, p.m, p.az, '0x']]), C.encode(['address', 'uint256'], [g, p.m]), C.encode(['address', 'uint256'], [k, p.az])]]);   // takas, öde, al
  try { await islem(A, c, { to: yer, data: disA().encodeFunctionData('execute', ['0x10', [ic], simdi() + 1200]), value: p.al ? p.m : 0n }, p.al ? `${sayiYaz(p.m, 18)} ${A.para} ile ${x.sembol} alımı` : `${guzel(p.m, x.hane)} ${x.sembol} satışı`, 'İşlem olmadı, yalnızca ağ ücreti gitti. Fiyat değişmiş olabilir, yeniden bak.'); }
  catch (e) { throw /^Ağ deneme işlemini kabul etmedi/.test(e.message) ? hata('Fiyat bu sırada değişti ya da satış bu cüzdana kapalı. İşlem yapılmadı, fiyata yeniden bak.') : e; }
  await listele(); yaz(p.al ? `${x.sembol} satın alındı, cüzdanında.` : `${x.sembol} satıldı, ${A.para} cüzdanında.`);
}
async function havuzBul() {
  const ag = acikAg, token = adresOku('ha', 'Token adresi'), i = kapiA(); yaz('Ağdan aranıyor...'); let n = 0;
  for (const adr of [kapiAdr(ag), ...KAPI[ag].onceki, ...KAPI[ag].eski]) if (await kuruluMu(ag, adr)) for (const u of [2500, 10000, 30000]) { const id = havuzNo((await oku(ag, adr, i, 'havuzu', token, u))[0]); if ((await oku(ag, adr, i, 'kayit', id))[0] === SIFIR) continue; n++; if (!bulunan.some(z => z.id === id)) bulunan.push({ adr, id }); }
  if (!n) throw hata('Bu token için kapalı satış havuzu bulunamadı. Adresi ve ağı kontrol et.', { alan: 'ha' }); await listele(); $('ha').value = ''; yaz(n === 1 ? 'Havuz listeye eklendi.' : `${n} havuz listeye eklendi.`);
}
async function satisAc(x) { const ag = acikAg, c = await baglan(); if (!ben(x.acan)) throw hata('Bu satışı yalnızca ' + kisa(x.acan) + ' cüzdanı açabilir.'); await islem(AG[ag], c, { to: x.kapi, data: kapiA().encodeFunctionData('ac', [x.id]), value: 0n }, `${x.sembol} satışının açılması`, 'Satış açılamadı, yalnızca ağ ücreti gitti.'); await listele(); yaz(`${x.sembol} satışı açıldı.`); }
// En az tutarlar son anda ağdan okunan fiyata göre yazılır: araya giren biri fiyatı oynatırsa işlem geçmez
async function cek(x) {
  const ag = acikAg, c = await baglan(), { havuz, pozisyon } = KAPI[ag], d = disA(); if (!ben(x.sahip)) throw hata('Parayı yalnızca havuzu kuran cüzdan çekebilir.');
  const s = (await oku(ag, havuz, d, 'getSlot0', x.id))[0], l = (await oku(ag, pozisyon, d, 'getPositionLiquidity', x.nft))[0], kod_ = E.AbiCoder.defaultAbiCoder(), az = v => v * 97n / 100n;
  const v = kod_.encode(['bytes', 'bytes[]'], ['0x0311', [kod_.encode(['uint256', 'uint128', 'uint128', 'bytes'], [x.nft, az(l * BIRIM / s), az(l * s / BIRIM), '0x']), kod_.encode(['address', 'address', 'address'], [SIFIR, x.token, c.adr])]]);
  await islem(AG[ag], c, { to: pozisyon, data: d.encodeFunctionData('modifyLiquidities', [v, Math.floor(Date.now() / 1000) + 1200]), value: 0n }, `${x.sembol} havuzundaki paranın çekilmesi`, 'Para çekilemedi, havuzda duruyor. Yeniden dene.'); await listele(); yaz('Para ve tokenlar cüzdanına döndü.');
}
// Ağa sorulur, işlem göndermez
async function sina(x) {
  yaz('Ağa soruluyor...'); const ag = acikAg, kim = bagli, d = disA(), s = async (al, m, kim_ = '0x000000000000000000000000000000000000dEaD') => { try { return (await okuKim(kim_, ag, KAPI[ag].fiyat, d, 'quoteExactInputSingle', [x.h, al, m, '0x']))[0] > 0n; } catch (e) { if (e.ag) throw e; return false; } };
  const a = x.bnb / 1000n || 10n ** 12n, b = x.tk / 1000n || 10n ** 12n, muaf = (x.yonet || !x.acik) && x.muaflar.some(ben), [al, sat, mal, msat] = await Promise.all([s(true, a), s(false, b), muaf && s(true, a, kim), muaf && s(false, b, kim)]); await listele(); const y = v => v ? 'geçiyor' : 'geçmiyor'; yaz(`${x.sembol} sınandı. ${muaf ? 'Herkes için alış' : 'Alış'} ${y(al)}, satış ${y(sat)}.${muaf ? ` Senin için (muaf) alış ${y(mal)}, satış ${y(msat)}.` : ''}${x.yonet ? ' Satış, havuzdan almamış bir cüzdan için sorulur: geçmemesi doğrudur. Havuzdan alan, aldığı kadarını satabilir.' : ''}${!x.liq ? ' Havuzda para yok.' : ''}`);
}
const calis = async f => { if (mesgul) return; kilitle(true); try { await yukle(); await f(); } catch (e) { hataYaz(e); } kilitle(false); };
$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); }; for (const o of ['input', 'change']) $('f').addEventListener(o, () => { if (plan) { ozetKapat(); yaz(''); } });
$('to').onchange = secYaz;
$('gos').onclick = () => { const a = $('gov').hidden; $('gov').hidden = !a; $('gos').setAttribute('aria-expanded', a); $('gos').textContent = a ? 'Kapat' : 'Kapalı satış hazırla'; agYaz(); };
$('cuB').onclick = () => calis(async () => { yaz('Cüzdanında bağlantıyı onayla...'); await baglan(); await listele(); yaz(''); }); $('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; ozetKapat(); await baglan(); await listele(); yaz(''); });
$('ye').onclick = () => calis(async () => { yaz('Ağdan okunuyor...'); await listele(); yaz(''); });
$('hb').onclick = () => calis(havuzBul);
$('yg').onclick = () => { const o = [...net.options].find(x => agAnahtar(x.textContent) === 'bsc-testnet'); if (o) { net.value = o.value; net.dispatchEvent(new Event('change', { bubbles: true })); } };

/* ---------- ekran ---------- */
function agYaz() {
  const A = KAPI[acikAg] && AG[acikAg]; kutu.hidden = !/^bsc/.test(acikAg); bagli = ''; satirlar = []; bulunan = []; ozetKapat(); yaz(''); $('yok').hidden = !!A; $('ic').hidden = !A; $('gercek').hidden = !A; $('lk').hidden = true; $('nk').hidden = !A || $('gov').hidden;
  $('b').textContent = A ? `Kapalı Satış · ${A.ad}` : 'Kapalı Satış'; if (!A) return; tokenler();
  $('bnE').textContent = `Havuza konacak ${A.para}`; $('ta').min = gunEkle(1); $('ta').max = gunEkle(ENUZUN); $('ta').value ||= gunEkle(30); $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; $('ga').hidden = !!A.test; cuzYaz();
}
// Flap ekranı açıkken ağı izler
const esitle = async () => { if (mesgul || !yuva.host.offsetParent && yuva.host.hidden) return; E ||= await T.ethers().catch(() => null); const ag = agAnahtar(); if (E && !mesgul && ag !== acikAg) { acikAg = ag; agYaz(); } };
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
window.tpKapi = { KAPI };
})();
