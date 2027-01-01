/* Açık Havuz: herkesin alıp satabildiği token ve PancakeSwap V2 havuzu. Havuzun parası BNB ya da USDT olur, token oluşurken seçilir. Cüzdandan hediye gelen token havuza satılamaz, kuran hediyenin küçük bir kısmına satış payı verebilir.
   Flap Lansman ekranında Kapalı Satış'ın üstünde durur. kapi.js'ten sonra yüklenir, özel anahtar istemez.
   Kontrat AcikHavuzToken'dır (acik-havuz-kontrat.json). Payların toplamı, havuza ilk konan tokenın kurulumda seçilen yüzdesini (0-20) aşamaz, yüzde sonradan değişmez. Havuzdan alan her zaman satabilir.
   Gerçek ağ, panel sahibinin isteğiyle açıldı: kontrat bağımsız bir uzmana denetletilmedi, ekran bunu yazar ve onay ister. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, net = document.getElementById('net'), yuva = document.getElementById('flapLansman')?.shadowRoot;
if (!T?.bagla || !TK?.gonder || !TR || !net || !yuva || window.tpAcikHavuz) return;
const { AG, agAnahtar, hata, rpc, bagla, evmSec, evmSayi, sayiYaz, kopDugme } = T, { dene, gonder, bekle, izinVer } = TK, { miktarOku, guzel } = TR;
const YON = { 'bsc-main': '0x10ED43C718714eb63d5aA57B78B54704E256024E', 'bsc-testnet': '0xD99D1c33F9fC3444f8101754aBC46c52416550D1' };   // PancakeSwap V2 Router
const USD = { 'bsc-main': { adr: '0x55d398326f99059fF775485246999027B3197955', ad: 'USDT' }, 'bsc-testnet': { adr: '0x190C989D5665a0e404B444b53CAE9AbCfb600157', ad: 'deneme USD' } };   // ikisi de 18 hane, flap.js ile aynı
const YER = 'acik-havuz', OLU = '0x000000000000000000000000000000000000dEaD', ENCOK = 20, YUZDE = [0, 1, 5, 10, 20];
let E, K, acikAg = null, mesgul = false, bagli = '', plan = null, secili = null;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'acikHavuz', hidden: true }); kutu.setAttribute('aria-label', 'Açık Havuz');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}.esit{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}@media(max-width:520px){.esit{grid-template-columns:1fr}}
.oz{margin-top:16px;padding:16px;border-radius:12px;border:2px solid #e0115f;font-size:18px}.oz p{margin:8px 0;overflow-wrap:anywhere}ul{margin:8px 0;padding-left:22px}li{margin:6px 0}#dr{font-size:18px;overflow-wrap:anywhere}
#yz{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#yz button{flex:1 1 72px;min-height:52px;justify-content:center;font-size:18px;font-weight:700}#yz button[aria-pressed=true]{background:#0b1f4b;border-color:#0b1f4b;color:#fff}
.onay{display:flex;gap:12px;align-items:flex-start;margin-top:14px}.onay input{width:26px;min-height:26px;flex:none}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b">Açık Havuz</h2><p class="s">Havuz herkese açıktır. Bedava token alan kişi onu havuza satamaz, yalnızca senin verdiğin kadarını satabilir.</p>
<div class="r"><button type="button" id="ahGos" aria-expanded="false">Açık havuz hazırla</button></div><div id="gov" hidden>
<div id="yok" hidden><p>Bu özellik bu ağda çalışmaz.</p></div>
<div id="ic"><div id="ga" class="oz" hidden><p><b>Gerçek para kullanılır.</b></p><p>Bu kontratı bağımsız bir uzman denetlemedi. Bir hata çıkarsa havuzdaki para kaybolabilir ve kurulan kontrat düzeltilemez. Önce deneme ağında dene, sonra kaybetmeyi göze aldığın küçük bir tutarla başla.</p></div><div class="r"><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div>
<label for="to">Token</label><select id="to"></select><div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false" placeholder="0x..."><div class="r"><button type="button" id="ac">Token'ı aç</button></div></div>
<form id="f1" novalidate><h3>1. Token'ı oluştur</h3><div class="esit"><div><label for="ad">Token adı</label><input id="ad" maxlength="32" autocomplete="off" placeholder="örnek: Mavi Token"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="MAVI"></div></div>
<label for="ar">Toplam arz</label><input id="ar" inputmode="numeric" autocomplete="off" value="1.000.000.000">
<label for="pr">Havuzun parası</label><select id="pr"></select><p class="s" id="prN"></p>
<label id="yzE" for="yo">Hediye satış yüzdesi</label><p class="s">Hediye ettiğin tokenların hepsi birden, havuza koyduğun tokenın en çok yüzde kaçını satabilsin?</p><div id="yz" role="group" aria-labelledby="yzE"></div>
<label for="yo">Başka yüzde (0 ile 20 arası tam sayı)</label><input id="yo" inputmode="numeric" autocomplete="off" value="20"><p id="yzA"></p><p><b>Bu yüzde token oluştuktan sonra değiştirilemez.</b></p>
<button class="ana">Token'ı oluştur</button></form>
<p id="dr" hidden></p>
<form id="f2" novalidate hidden><h3>2. Havuzu kur</h3><p class="s">Bir kez yapılır. Sonradan havuza token eklenemez, miktarı iyi seç. İlk fiyat iki sayının oranıdır.</p>
<div class="esit"><div><label for="mk">Havuza konacak token</label><input id="mk" inputmode="decimal" autocomplete="off"></div><div><label for="bn" id="bnE"></label><input id="bn" inputmode="decimal" autocomplete="off" placeholder="örnek: 0,1"></div></div>
<div id="bir" hidden><div class="r"><button type="button" id="birB"></button></div><p class="s">Para kutusuna yazdığın sayıyı token kutusuna da yazar.</p></div><p id="ilk" style="font-size:18px"></p>
<label class="onay"><input type="checkbox" id="ki"><span>Likiditeyi kalıcı kilitle. Alıcıya güven verir, ama havuza koyduğun parayı bir daha geri alamazsın.</span></label><button class="ana">Kontrol et</button></form>
<form id="f3" novalidate hidden><h3>3. Hediye gönder</h3><label for="hk">Kime (cüzdan adresi)</label><input id="hk" autocomplete="off" spellcheck="false" placeholder="0x...">
<div class="esit"><div><label for="hm">Kaç token</label><input id="hm" inputmode="decimal" autocomplete="off"></div><div><label for="hs">Kaçını havuza satabilir</label><input id="hs" inputmode="decimal" autocomplete="off" value="50"></div></div><button class="ana">Kontrol et</button></form>
<div id="oz" class="oz" hidden></div></div><div id="d" role="status" hidden></div></div></div>
<div class="k" id="nk" hidden><h3>Bilmen gerekenler</h3><ul><li>Havuzdan alan herkes aldığını her zaman satabilir. Bunu kapatan bir ayar yoktur.</li><li>Senin elindeki bedava tokenlar da havuza satılamaz.</li><li>Cüzdandan normal transferle giden tokenın satış payı 0 olur. Pay vermek için yukarıdaki hediye bölümünü kullan.</li><li>Tokenı elden parayla satma: alan kişi havuzda satamaz.</li><li>Havuza senden başkası likidite eklememeli. Geri çekince o tokenın satış hakkı geri gelmez.</li><li>Fiyat 1 USDT'den başlasa da orada sabit kalmaz, alınca yükselir, satılınca düşer. Alıcılarına "1 token her zaman 1 USDT eder" deme.</li><li>Hediye yüzdesini ve bu kuralları alıcılarına baştan söyle.</li></ul></div>`;
const $ = i => kok.getElementById(i), kapali = yuva.getElementById('kapaliSatis'); kapali ? kapali.before(kutu) : yuva.append(kutu);
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').textContent = m; $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /user (rejected|denied)|cancel/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); if (e?.alan) $(e.alan).focus(); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('button,select,input')) b.disabled = v; };
const calis = async f => { if (mesgul) return; kilitle(true); let h = null; try { await yukle(); await f(); } catch (e) { h = e; } kilitle(false); if (h) hataYaz(h); };
const yukle = async () => { E ||= await T.ethers(); await TK.hazirla(); if (!K) try { const y = await fetch('acik-havuz-kontrat.json?v=2'); if (!y.ok) throw 0; K = await y.json(); } catch { throw hata('Gerekli dosya yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), ayni = (a, b) => a.toLowerCase() === b.toLowerCase();
const adresOku = (i, ad) => { try { const s = $(i).value.trim(), a = E.getAddress(s); if (/^0x0{40}$/.test(a)) throw 0; return a; } catch { throw hata(`${ad} geçerli değil. Kopyalayıp yeniden yapıştır.`, { alan: i }); } };
const miktar = (i, sifir) => { if (sifir && /^0+([.,]0+)?$/.test($(i).value.trim())) return 0n; try { return miktarOku($(i).value, 18); } catch (e) { throw hata(e.message, { alan: i }); } };

/* ---------- kayıt: yalnızca adres listesi. Süren kurulum işlem numarasıyla durur, sayfa kapansa da bulunur ---------- */
const liste = () => { try { const l = JSON.parse(localStorage.getItem(YER) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const sakla = l => { try { localStorage.setItem(YER, JSON.stringify(l)); return true; } catch { return false; } };
const ekle = (ag, adr, sembol) => sakla([{ ag, adr, sembol }, ...liste().filter(x => x?.ag !== ag || !x.adr || !ayni(x.adr, adr))]);
const tokenler = sec => { $('to').replaceChildren(new Option('Yeni token oluştur', 'yeni'), ...liste().filter(x => x?.ag === acikAg && /^0x[0-9a-f]{40}$/i.test(x.adr || '')).map(x => new Option(`${x.sembol || 'Token'} · ${kisa(x.adr)}`, x.adr)), new Option('Başka token (adres yaz)', 'elle')); $('to').value = sec || 'yeni'; };
async function bekleyen() {
  for (const x of liste().filter(x => x?.durum === 'bekliyor' && x.ag === acikAg)) { const r = await rpc(AG[x.ag], 'eth_getTransactionReceipt', x.hash); if (!r) continue; sakla(liste().filter(y => y.hash !== x.hash)); if (BigInt(r.status) === 1n) ekle(x.ag, E.getAddress(r.contractAddress), x.sembol); }
}

/* ---------- ağ ---------- */
const arayuz = () => new E.Interface(K.abi), HAVUZ = ['function totalSupply() view returns (uint256)', 'function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)'], ROUTER = ['function WETH() view returns (address)', 'function addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256) returns (uint256,uint256,uint256)', 'function addLiquidityETH(address,uint256,uint256,uint256,address,uint256) payable returns (uint256,uint256,uint256)'];
async function oku(to, i, ad, ...p) { const c = await rpc(AG[acikAg], 'eth_call', { to, data: i.encodeFunctionData(ad, p) }, 'latest'); if (!c || c === '0x') throw hata('Bu adreste beklenen kontrat bulunamadı.'); return i.decodeFunctionResult(ad, c)[0]; }
async function islem(c, tx, mesaj, olmadi, kayit = () => true) {
  const A = AG[acikAg], u = await dene(A, c.adr, tx); yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${mesaj}.`);
  const g = await gonder(A, c, tx, u, kayit); yaz('Ağın onayı bekleniyor. Sayfayı kapatma...'); const r = await bekle(A, g);
  if (r.durum === 'belirsiz') throw hata('Sonuç henüz belli değil. Birkaç dakika sonra sayfayı yenileyip bak, işlemi hemen yineleme.'); if (r.durum !== 'tamam') throw hata(olmadi); return r;
}
const cuzYaz = () => { $('cuY').textContent = bagli ? 'Bağlı: ' + kisa(E.getAddress(bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = evmSayi() < 2; };
async function baglan() { const c = await bagla(AG[acikAg]); bagli = c.adr; cuzYaz(); return c; }
const ozetKapat = () => { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); };
const kapat = () => { secili = null; $('dr').hidden = $('f2').hidden = $('f3').hidden = true; ozetKapat(); };
async function ac(adr) {
  const i = arayuz(); let l; try { l = await Promise.all(['symbol', 'kurucu', 'havuz', 'router', 'hediyeYuzde', 'hediyeTavani', 'verilenHediyeHakki'].map(x => oku(adr, i, x))); } catch (e) { if (e.ag) throw e; throw hata('Bu adreste Açık Havuz tokenı bulunamadı. Ağı ve adresi kontrol et.'); }
  const [sembol, kurucu, havuz, router, yuzde, tavan, verilen] = l; if (!ayni(router, YON[acikAg])) throw hata('Bu token başka bir borsaya bağlı.');
  let usd = null; try { const p = await oku(adr, i, 'para'); if (ayni(p, USD[acikAg].adr)) usd = USD[acikAg]; else if (!ayni(p, await oku(router, new E.Interface(ROUTER), 'WETH'))) throw hata('Bu tokenın havuz parası tanınmıyor.'); } catch (e) { if (e.ag || !e.rpc) throw e; }   // ilk sürüm tokenlarda 'para' yoktu, hepsi BNB'dir
  const kurulu = await oku(havuz, new E.Interface(HAVUZ), 'totalSupply') > 0n, ben = ayni(kurucu, bagli || OLU); secili = { adr, sembol, kurucu, havuz, yuzde, tavan, verilen, kurulu, usd }; const pa = usd ? usd.ad : AG[acikAg].para; $('bnE').textContent = `Havuza konacak ${pa}`; $('bir').hidden = !usd; $('birB').textContent = `1 ${sembol} = 1 ${pa} yap`; ilkYaz();
  $('dr').replaceChildren(el('b', { textContent: sembol + ' ' }), adr, el('br'), `Havuzun parası: ${pa}. Hediye satış yüzdesi: %${yuzde}. ` + (kurulu ? `Havuz kurulu. Satış payı: ${guzel(verilen, 18)} verildi, ${guzel(tavan - verilen, 18)} kaldı.` : 'Havuz henüz kurulmadı.') + (ben ? '' : bagli ? ' Bu token bağlı cüzdana ait değil.' : ' Devam etmek için cüzdanı bağla.'), el('div', { className: 'r' }, kopDugme('Adresi kopyala', adr)));
  $('dr').hidden = false; $('f2').hidden = kurulu || !ben; $('f3').hidden = !kurulu || !ben;
}
const sec = async () => { const v = $('to').value; kapat(); $('f1').hidden = v !== 'yeni'; $('el').hidden = v !== 'elle'; yaz(''); if (/^0x/.test(v)) { yaz('Ağdan okunuyor...'); await ac(v); yaz(''); } };
// İşlemden önce özet sorulur
function sor(satirlar, ad, f) {
  plan = f; const g = el('button', { type: 'button', className: 'ana', textContent: ad }), v = el('button', { type: 'button', textContent: 'Vazgeç' }); const gercek = !AG[acikAg].test, ok = el('input', { type: 'checkbox' }); g.onclick = () => calis(async () => { const p = plan; if (!p) return; if (gercek && !ok.checked) throw hata('Önce üstteki kutuyu işaretle.'); await p(); }); v.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(...satirlar.map(([a, b]) => el('p', {}, el('b', { textContent: a + ' ' }), b)), ...(gercek ? [el('label', { className: 'onay' }, ok, el('span', { textContent: 'Gerçek para harcanacağını ve kontratın denetlenmediğini biliyorum.' }))] : []), g, el('div', { className: 'r' }, v)); $('oz').hidden = false; $('oz').scrollIntoView({ block: 'nearest' });
}
const sahip = async () => { if (agAnahtar() !== acikAg) throw hata('Ağ değişti. Yeniden kontrol et.'); const c = await baglan(); if (secili && !ayni(secili.kurucu, c.adr)) throw hata('Bunu yalnızca tokenı kuran cüzdan yapabilir.'); return c; };

/* ---------- 1. token ---------- */
const yuzdeOku = () => { const s = $('yo').value.trim().replace('%', ''); if (!/^\d{1,2}$/.test(s) || +s > ENCOK) throw hata(`Hediye yüzdesi 0 ile ${ENCOK} arasında tam sayı olmalı.`, { alan: 'yo' }); return +s; };
function yuzdeYaz() {
  let y = null; try { y = yuzdeOku(); } catch { } for (const b of $('yz').children) b.setAttribute('aria-pressed', String(+b.dataset.y === y));
  const t = y * 5000; $('yzA').textContent = y === null ? `0 ile ${ENCOK} arasında tam sayı yaz.` : !y ? 'Hediye edilen hiçbir token havuza satılamaz.' : `Örnek: havuza 500.000 token koyarsan hediyelerin toplam ${t.toLocaleString('tr-TR')} tanesi satılabilir. Kişi başı 50 verirsen ${(t / 50).toLocaleString('tr-TR')} kişiye yeter. Hepsi birden satılırsa fiyat yaklaşık %${Math.round((1 - 1 / (1 + y / 100) ** 2) * 100)} düşer.`;
}
$('yz').append(...YUZDE.map(y => { const b = el('button', { type: 'button', textContent: '%' + y }); b.dataset.y = y; b.onclick = () => { $('yo').value = y; yuzdeYaz(); if (plan) { ozetKapat(); yaz(''); } }; return b; })); $('yo').oninput = yuzdeYaz; yuzdeYaz();
async function tokenKontrol() {
  const ad = $('ad').value.trim(), sembol = $('se').value.trim(), as = $('ar').value.trim().replace(/[., ]/g, ''); ozetKapat();
  if (!ad) throw hata('Token adını yaz.', { alan: 'ad' }); if (!sembol || /\s/.test(sembol)) throw hata('Sembolü boşluksuz yaz.', { alan: 'se' }); if (!/^\d{1,15}$/.test(as) || !BigInt(as)) throw hata('Toplam arzı sayı olarak yaz, örnek 1.000.000.000.', { alan: 'ar' });
  const y = yuzdeOku(), u = $('pr').value === 'usd' ? USD[acikAg] : null; if (liste().some(x => x?.durum === 'bekliyor' && x.ag === acikAg)) { await bekleyen(); tokenler(); if (liste().some(x => x?.durum === 'bekliyor' && x.ag === acikAg)) throw hata('Önceki token kurulumu hâlâ ağda bekliyor. Cüzdanındaki son işlemlere bak, biraz sonra yeniden dene.'); }
  yaz(''); sor([[AG[acikAg].test ? 'Deneme ağı:' : 'GERÇEK AĞ:', AG[acikAg].ad], ['Token:', `${ad} (${sembol})`], ['Toplam arz:', BigInt(as).toLocaleString('tr-TR')], ['Havuzun parası:', `${u ? u.ad : AG[acikAg].para}. Sonradan değiştirilemez.`], ['Hediye satış yüzdesi:', `%${y}. Sonradan değiştirilemez.`]], 'Evet, token\'ı oluştur', async () => {
    const ag = acikAg, c = await sahip(), pr = u ? u.adr : await oku(YON[ag], new E.Interface(ROUTER), 'WETH'), veri = E.concat(['0x' + K.kod, arayuz().encodeDeploy([ad, sembol, BigInt(as), YON[ag], y, pr])]); let hash;
    const sil = () => sakla(liste().filter(x => !hash || x.hash !== hash));
    let r; try { r = await islem(c, { to: null, data: veri, value: 0n }, `${sembol} tokenının oluşturulması`, 'Token oluşturulamadı, yalnızca ağ ücreti gitti.', k => { hash = k?.hash; return hash ? sakla([{ ag, durum: 'bekliyor', hash, sembol }, ...liste()]) : true; }); } catch (e) { if (/yalnızca ağ ücreti/.test(e.message)) sil(); throw e; }
    const adr = E.getAddress(r.adr); sil(); ekle(ag, adr, sembol); tokenler(adr); $('ad').value = $('se').value = ''; await sec(); yaz(`${sembol} oluşturuldu. Sırada havuz var.`);
  });
}

/* ---------- 2. havuz ---------- */
// İlk fiyat, yazarken görünür
const fiyat = (t, b) => { const n = Number(b) / Number(t); return n.toLocaleString('tr-TR', { maximumSignificantDigits: 4, maximumFractionDigits: 20 }); };
function ilkYaz() { let m = ''; if (secili) try { const t = miktarOku($('mk').value, 18), b = miktarOku($('bn').value, 18); if (t && b) m = `İlk fiyat: 1 ${secili.sembol} = ${fiyat(t, b)} ${secili.usd ? secili.usd.ad : AG[acikAg].para}`; } catch { } $('ilk').textContent = m; }
$('birB').onclick = () => { const b = $('bn').value.trim(), t = $('mk').value.trim(); if (!b && !t) { yaz(`Önce kaç ${secili.usd.ad} koyacağını yaz.`, 1); $('bn').focus(); return; } $('mk').value = $('bn').value = b || t; if (plan) ozetKapat(); yaz(''); ilkYaz(); };
for (const i of ['mk', 'bn']) $(i).addEventListener('input', ilkYaz);
async function havuzKontrol() {
  ozetKapat(); const A = AG[acikAg], t = miktar('mk'), b = miktar('bn'), kilit = $('ki').checked, c = await sahip(), s = secili, bak = await oku(s.adr, arayuz(), 'balanceOf', c.adr); if (bak < t) throw hata(`Cüzdanında ${guzel(bak, 18)} ${s.sembol} var.`, { alan: 'mk' });
  const u = s.usd, pa = u ? u.ad : A.para; if (u) { const v = await oku(u.adr, arayuz(), 'balanceOf', c.adr); if (v < b) throw hata(`Cüzdanında ${guzel(v, 18)} ${pa} var.`, { alan: 'bn' }); }
  const para = BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest')); if (!u && para <= b) throw hata(`Cüzdanında ${sayiYaz(para, 18)} ${A.para} var. Ayrıca ağ ücreti gerekir.`, { alan: 'bn' });
  yaz(''); sor([['Havuza konacak:', `${guzel(t, 18)} ${s.sembol} ve ${u ? guzel(b, 18) : sayiYaz(b, 18)} ${pa}`], ['İlk fiyat:', `1 ${s.sembol} = ${fiyat(t, b)} ${pa}. Sabit kalmaz, alım satımla değişir.`], ['Hediyelere verilebilecek toplam satış payı:', `${guzel(t * s.yuzde / 100n, 18)} ${s.sembol} (%${s.yuzde})`], ['Likidite:', kilit ? 'KALICI KİLİTLENECEK, paran geri alınamaz' : 'kilitlenmeyecek'], ['Cüzdanda:', `en çok ${['iki', 'üç', 'dört'][!!u + kilit]} onay çıkar${u ? `. ${pa} izni yalnızca bu tutar içindir` : ''}.`]], 'Evet, havuzu kur', async () => {
    const c = await sahip(), y = YON[acikAg]; await ac(s.adr); if (secili.kurulu) throw hata('Havuz zaten kurulmuş.');
    await izinVer(A, c, s.adr, y, t, s.sembol, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.');
if (u) await izinVer(A, c, u.adr, y, b, pa, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Yeniden dene.');
    const r = new E.Interface(ROUTER), son = Math.floor(Date.now() / 1000) + 1800; await islem(c, { to: y, data: u ? r.encodeFunctionData('addLiquidity', [s.adr, u.adr, t, b, t, b, c.adr, son]) : r.encodeFunctionData('addLiquidityETH', [s.adr, t, t, b, c.adr, son]), value: u ? 0n : b }, `${s.sembol} havuzu, ${u ? guzel(b, 18) : sayiYaz(b, 18)} ${pa}`, 'Havuz kurulamadı, paran ve tokenın cüzdanında.');
    let m = 'Havuz kuruldu, herkese açık.';
    if (kilit) try { const i = new E.Interface(HAVUZ), lp = await oku(s.havuz, i, 'balanceOf', c.adr); await islem(c, { to: s.havuz, data: i.encodeFunctionData('transfer', [OLU, lp]), value: 0n }, 'likiditenin kalıcı kilitlenmesi', 'Kilit işlemi olmadı.'); m += ' Likidite kalıcı kilitlendi.'; } catch (e) { await ac(s.adr); throw hata('Havuz kuruldu ama likidite KİLİTLENMEDİ: ' + (e?.code === 4001 ? 'cüzdanda onaylamadın.' : e.message)); }
    $('mk').value = $('bn').value = ''; ilkYaz(); $('ki').checked = false; await ac(s.adr); ozetKapat(); yaz(m);
  });
}

/* ---------- 3. hediye ---------- */
async function hediyeKontrol() {
  ozetKapat(); const kime = adresOku('hk', 'Cüzdan adresi'), m = miktar('hm'), pay = miktar('hs', true); if (pay > m) throw hata('Satılabilir miktar, gönderilenden fazla olamaz.', { alan: 'hs' });
  await sahip(); await ac(secili.adr); const s = secili; if (ayni(kime, s.kurucu)) throw hata('Kendi cüzdanına satış payı veremezsin.', { alan: 'hk' }); if (pay > s.tavan - s.verilen) throw hata(`Kalan satış payı yetmiyor. Kalan: ${guzel(s.tavan - s.verilen, 18)} ${s.sembol}.`, { alan: 'hs' });
  yaz(''); sor([['Kime:', kime], ['Gönderilecek:', `${guzel(m, 18)} ${s.sembol}`], ['Havuza satabileceği:', `${guzel(pay, 18)} ${s.sembol}`]], 'Evet, hediyeyi gönder', async () => {
    const c = await sahip(); await islem(c, { to: s.adr, data: arayuz().encodeFunctionData('hediyeGonder', [kime, m, pay]), value: 0n }, `${guzel(m, 18)} ${s.sembol} hediye`, 'Hediye gönderilemedi, yalnızca ağ ücreti gitti.');
    $('hk').value = ''; await ac(s.adr); ozetKapat(); yaz('Hediye gönderildi.');
  });
}

/* ---------- ekran ---------- */
for (const [f, g] of [['f1', tokenKontrol], ['f2', havuzKontrol], ['f3', hediyeKontrol]]) { $(f).onsubmit = e => { e.preventDefault(); calis(g); }; for (const o of ['input', 'change']) $(f).addEventListener(o, () => { if (plan) { ozetKapat(); yaz(''); } }); }
$('to').onchange = () => calis(sec); $('ac').onclick = () => calis(async () => { kapat(); const a = adresOku('ea', 'Token adresi'); yaz('Ağdan okunuyor...'); await ac(a); ekle(acikAg, a, secili.sembol); yaz(''); });
const bagliAc = async () => { const s = secili?.adr; await baglan(); if (s) await ac(s); yaz(''); };
$('cuB').onclick = () => calis(async () => { yaz('Cüzdanında bağlantıyı onayla...'); await bagliAc(); }); $('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; ozetKapat(); await bagliAc(); });
$('ahGos').onclick = () => { const a = $('gov').hidden; $('gov').hidden = !a; $('ahGos').setAttribute('aria-expanded', a); $('ahGos').textContent = a ? 'Kapat' : 'Açık havuz hazırla'; agYaz(); if (a && YON[acikAg]) calis(async () => { await bekleyen(); if ($('to').value === 'yeni') tokenler(); }); };
function agYaz() {
  const A = YON[acikAg] && AG[acikAg]; kutu.hidden = !/^bsc/.test(acikAg); bagli = ''; kapat(); yaz(''); $('yok').hidden = !!A; $('ic').hidden = !A; $('gercek').hidden = !A; $('nk').hidden = !A || $('gov').hidden; $('b').textContent = A ? `Açık Havuz · ${A.ad}` : 'Açık Havuz'; if (!A) return;
  const pn = () => { $('prN').textContent = $('pr').value === 'usd' ? `Fiyat ${USD[acikAg].ad} ile ölçülür. Havuzu 1 token = 1 ${USD[acikAg].ad} ile başlatabilirsin, sonra alım satımla değişir. Ağ ücreti yine ${A.para} ile ödenir.` : `Fiyat ${A.para} ile ölçülür.`; }; $('pr').replaceChildren(new Option(A.para, 'yerel'), new Option(USD[acikAg].ad, 'usd')); $('pr').onchange = pn; pn();
  tokenler(); $('f1').hidden = false; $('el').hidden = true; $('bnE').textContent = `Havuza konacak ${A.para}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; $('ga').hidden = !!A.test; cuzYaz();
}
// Flap ekranı açıkken ağı izler
const esitle = async () => { if (mesgul || !yuva.host.offsetParent && yuva.host.hidden) return; E ||= await T.ethers().catch(() => null); const ag = agAnahtar(); if (E && !mesgul && ag !== acikAg) { acikAg = ag; agYaz(); } };
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
window.tpAcikHavuz = { YON, USD };
})();
