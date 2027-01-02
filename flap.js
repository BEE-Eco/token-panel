/* Flap Lansman: BNB Chain'de flap.sh üzerinden token oluşturma. kolay-uret.js ve transfer.js'ten sonra yüklenir, özel anahtar istemez.
   Kaynak: github.com/flaplaunchpad/flap-sh (docs/bonding-curve/launch-tokens.md, deployments/addresses.json).
   Flap şu an yalnızca vergili türü (TOKEN_TAXED_V3) açık tutuyor; vergisiz tür FeatureDisabled ile reddediliyor. */
(() => {
const T = window.tpKolay, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !net || !ana || window.tpFlap) return;
const { AG, agAnahtar, bek, hata, rpc, bagla, evmUcret, evmSec, evmSayi, logoBagla, kopDugme, disBag, sayiYaz, cuzdanaEkle, listeDugme, logoResim, logoAdresi } = T;
const FLAP = {
  'bsc-main':    { portal: '0xe2cE6ab80874Fa9Fa2aAE65D277Dd6B8e65C9De0', uyg: '0x024f18294970B5c76c0691b87f138A0317156422', usd: '0x55d398326f99059fF775485246999027B3197955', usdAd: 'USDT' },
  'bsc-testnet': { portal: '0x5bEacaF7ABCbB3aB280e80D007FD31fcE26510e9', uyg: '0xE6Ff967a887084c16D0fD71548CF709542cc1557', usd: '0x190C989D5665a0e404B444b53CAE9AbCfb600157', usdAd: 'deneme USD' }
};
const SIFIR = '0x' + '0'.repeat(40), BOS32 = '0x' + '0'.repeat(64), ARZ = 1000000000n, GUN = 86400, YUKLE = 'https://funcs.flap.sh/api/upload', GECIT = 'https://flap.mypinata.cloud/ipfs/';
const ORNEK = 'bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku';   // kontrol sırasında, logo yüklenmeden önce kullanılan boş bilgi adresi
// dağıtım parası (dividendToken) her zaman satış parasıyla aynı yazılır: USDT'de boş bırakılırsa Flap reddediyor
const PAY = { mkt: 'Cüzdanıma gelsin', div: 'Token sahiplerine dağıtılsın', def: 'Token alınıp yakılsın', lp: 'Havuza eklensin' };
const HATA = { '0xac5f6092': 'Flap bu tür token oluşturmayı şu an kapatmış. Token oluşturulmadı.', '0x77146b42': 'Flap kurallarını değiştirmiş, bu ekranın güncellenmesi gerekiyor. Token oluşturulmadı.' };
let E, acikAg = '', mesgul = false, bagli = '', plan = null;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
// Aynı ekranın üç bölümü, her birinin menüde kendi satırı var: Flap, Açık Havuz (acik-havuz.js) ve Kapalı Satış (kapi.js)
const BOLUM = { flap: ['flapNav', 'Flap Lansman'], acik: ['acikNav', 'Açık Havuz'], kapali: ['kapaliNav', 'Kapalı Satış'] }; let bolum = 'flap';
const kutu = el('section', { id: 'flapLansman', hidden: true }); kutu.dataset.bolum = bolum; kutu.setAttribute('aria-label', 'Flap Lansman');
const kok = kutu.attachShadow({ mode: 'open' }), sec = (i, l) => `<select id="${i}">${l.map(([v, m]) => `<option value="${v}">${m}</option>`).join('')}</select>`, ORAN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [n * 100, '%' + n]);
kok.innerHTML = `<style>${T.stil}select{width:100%;min-height:48px;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}.esit{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}@media(max-width:520px){.esit{grid-template-columns:1fr}}
#oz{margin-top:16px;padding:16px;border-radius:12px;border:2px solid #e0115f;font-size:18px}#oz p{margin:8px 0;overflow-wrap:anywhere}#oz img{width:72px;height:72px;border-radius:50%;object-fit:cover}
:host(:not([data-bolum=flap])) #lk,:host(:not([data-bolum=flap])[data-bnb]) #flK,:host(:not([data-bolum=acik])) #acikHavuz,:host(:not([data-bolum=kapali])) #kapaliSatis{display:none!important}</style>
<div class="k" id="flK"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b">Flap Lansman</h2>
<div id="yok" hidden><p id="yokN"></p><div class="r"><button type="button" id="ygG">BNB Chain'e geç</button><button type="button" id="ygT">Önce deneme ağında dene</button></div></div>
<div id="ic"><p class="s">Token flap.sh üzerinde oluşur ve hemen alınıp satılabilir. Havuza para koyman gerekmez. Arz her zaman 1 milyardır.</p>
<div class="r"><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div>
<form id="f" novalidate><div class="esit"><div><label for="ad">Token adı</label><input id="ad" maxlength="32" autocomplete="off" placeholder="örnek: Mavi Token"></div><div><label for="se">Sembol</label><input id="se" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="MAVI"></div></div>
<label for="lo">Logo</label><input id="lo" type="file" accept="image/*">
<label for="ac">Açıklama</label><input id="ac" maxlength="500" autocomplete="off" placeholder="Boş kalabilir">
<label for="si">Web sitesi</label><input id="si" inputmode="url" autocomplete="off" placeholder="https:// (boş kalabilir)">
<div class="esit"><div><label for="xx">X (Twitter)</label><input id="xx" autocomplete="off" placeholder="@hesap"></div><div><label for="tg">Telegram</label><input id="tg" autocomplete="off" placeholder="@grup"></div></div>
<div class="esit"><div><label for="va">Alış vergisi</label>${sec('va', ORAN)}</div><div><label for="vs">Satış vergisi</label>${sec('vs', ORAN)}</div></div>
<p class="s">Flap şu an yalnızca vergili token açıyor, en azı %1. Alıcılar bu vergiyi her alış ve satışta öder ve oranı Flap sayfasında görür. Flap ayrıca %1 işlem ücreti alır.</p>
<label for="ka">Hangi parayla alınıp satılsın?</label><select id="ka"></select><p class="s" id="kaN"></p>
<label for="pa">Toplanan vergi ne olsun?</label>${sec('pa', Object.entries(PAY))}
<label for="su">Vergi ne kadar sürsün?</label>${sec('su', [[365, '1 yıl'], [30, '30 gün']])}
<label for="al" id="alE"></label><input id="al" inputmode="decimal" autocomplete="off" placeholder="Boş bırakırsan kendin almazsın">
<p class="s" id="alN"></p>
<button class="ana" id="hz">Kontrol et</button></form><div id="oz" hidden></div></div><div id="d" role="status" hidden></div></div>
<div class="k" id="lk" hidden><h3>Flap lansmanlarım</h3><div id="l"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu);
const logoVar = logoBagla($('lo'));
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = e?.message || String(e); yaz(e?.code === 4001 || /user (rejected|denied)|cancel/i.test(m) ? 'Cüzdanda onaylamadın. Token oluşturulmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); if (e?.alan) $(e.alan).focus(); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('#f input,#f select,#f button,#cuB,#cuD,#oz button')) b.disabled = v; };
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4), sayfa = (ag, adr) => ag === 'bsc-main' ? 'https://flap.sh/bnb/' + adr : AG[ag].ex + '/address/' + adr;

/* ---------- lansman verisi ---------- */
const TIP = '(string name,string symbol,string meta,uint8 dexThresh,bytes32 salt,uint8 migratorType,address quoteToken,uint256 quoteAmt,address beneficiary,bytes permitData,bytes32 extensionID,bytes extensionData,uint8 dexId,uint8 lpFeeProfile,uint16 buyTaxRate,uint16 sellTaxRate,uint64 taxDuration,uint64 antiFarmerDuration,uint16 mktBps,uint16 deflationBps,uint16 dividendBps,uint16 lpBps,uint256 minimumShareBalance,address dividendToken,address commissionReceiver,uint8 tokenVersion)';
const ara = () => new E.Interface([`function newTokenV6(${TIP} params) payable returns (address)`]);
const veri = (f, meta, tuz) => { const p = k => f.pay === k ? 10000 : 0;
  return ara().encodeFunctionData('newTokenV6', [[f.ad, f.sembol, meta, 1, tuz, 1, f.para || SIFIR, f.alim, f.sahip, '0x', BOS32, '0x', 0, 0, f.alis, f.satis, f.gun * GUN, GUN, p('mkt'), p('def'), p('div'), p('lp'), f.pay === 'div' ? 10000n * 10n ** 18n : 0n, f.para || SIFIR, SIFIR, 6]]); };
// Flap, vergili token adresinin 7777 ile bitmesini ister: uygun sayı burada aranır, ortalama 65 bin deneme
async function tuzBul(ag, yaz_ = () => {}) {
  const { portal, uyg } = FLAP[ag], on = '0xff' + portal.slice(2).toLowerCase(), son = E.keccak256('0x3d602d80600a3d3981f3363d3d373d3d3d363d73' + uyg.slice(2).toLowerCase() + '5af43d82803e903d91602b57fd5bf3').slice(2);
  let t = E.keccak256(E.randomBytes(32));
  for (let n = 0; ; n += 1000) {
    for (let i = 0; i < 1000; i++) { const h = E.keccak256(on + t.slice(2) + son); if (h.endsWith('7777')) return { tuz: t, adr: E.getAddress('0x' + h.slice(26)) }; t = E.keccak256(t); }
    if (n % 10000 === 0) yaz_(n); await new Promise(r => setTimeout(r, 0));
  }
}
// İşlem gönderilmeden önce ağa sorulur: kontrat kabul ediyor mu, beklenen adresi mi veriyor
async function dene(ag, tx, adr) {
  const A = AG[ag]; let y;
  try { y = await rpc(A, 'eth_call', tx, 'latest'); } catch (e) { if (!e.rpc) throw e; const k = /0x[0-9a-f]{8}/i.exec(e.message)?.[0].toLowerCase(); throw hata(HATA[k] || (/insufficient funds/i.test(e.message) ? `Cüzdanında yeterli ${A.para} yok. Token oluşturulmadı.` : `Flap bu bilgilerle token oluşturmayı kabul etmedi${k ? ` (${k})` : ''}. Token oluşturulmadı.`)); }
  if (!/^0x[0-9a-f]{64}$/i.test(y || '') || E.getAddress('0x' + y.slice(-40)) !== adr) throw hata('Flap beklenmeyen bir yanıt verdi. Güvenlik için durduruldu, token oluşturulmadı.');
  return BigInt(await rpc(A, 'eth_estimateGas', tx)) * 12n / 10n;
}

/* ---------- form ---------- */
function bag(i, ad, kokA) {
  const s = $(i).value.trim(); if (!s) return null; let u;
  try { u = new URL(kokA && /^@?\w{2,40}$/.test(s) ? kokA + s.replace('@', '') : /^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { }
  if (!u || u.protocol !== 'https:' || !u.hostname.includes('.')) throw hata(`${ad} adresi geçerli değil. Düzelt ya da boş bırak.`, { alan: i }); return u.href;
}
function formOku() {
  const ad = $('ad').value.trim(), sembol = $('se').value.trim();
  if (!ad) throw hata('Token adını yaz.', { alan: 'ad' }); if (!sembol || /\s/.test(sembol)) throw hata('Sembolü boşluksuz yaz.', { alan: 'se' });
  const logo = $('lo').files[0]; if (!logo) throw hata('Logo seç. Flap\'te logo sonradan eklenemez.', { alan: 'lo' });
  const s = $('al').value.trim(); let alim = 0n; if (s && !/^0([.,]0*)?$/.test(s)) try { alim = window.tpTransfer.miktarOku(s, 18); } catch { throw hata('İlk alımı 0,05 gibi yaz ya da boş bırak.', { alan: 'al' }); }
  return { ad, sembol, logo, alim, aciklama: $('ac').value.trim(), site: bag('si', 'Web sitesi'), x: bag('xx', 'X', 'https://x.com/'), tg: bag('tg', 'Telegram', 'https://t.me/'), alis: Number($('va').value), satis: Number($('vs').value), para: $('ka').value === 'usd' ? FLAP[acikAg].usd : '', pay: $('pa').value, gun: Number($('su').value) };
}
const cuzYaz = () => { $('cuY').textContent = bagli ? 'Bağlı: ' + kisa(E.getAddress(bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = evmSayi() < 2; };
async function baglan() { yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(AG[acikAg]); bagli = c.adr; cuzYaz(); yaz(''); return c; }
const usdA = () => new E.Interface(['function balanceOf(address) view returns (uint256)', 'function allowance(address,address) view returns (uint256)', 'function approve(address,uint256) returns (bool)']);
const usdOku = async (ag, ad, ...p) => { const i = usdA(), y = await rpc(AG[ag], 'eth_call', { to: FLAP[ag].usd, data: i.encodeFunctionData(ad, p) }, 'latest'); return i.decodeFunctionResult(ad, y)[0]; };
const izinOku = (ag, kim) => usdOku(ag, 'allowance', kim, FLAP[ag].portal);
const paraAdi = (ag, f) => f.para ? FLAP[ag].usdAd : AG[ag].para, tutar = v => T.sayiYaz(v, 18);
function paraYaz() {
  const u = $('ka').value === 'usd', ad = u ? FLAP[acikAg].usdAd : AG[acikAg].para; $('alE').textContent = `İlk alım (${ad}, isteğe bağlı)`;
  $('kaN').textContent = u ? `Fiyat ${ad} ile ölçülür, yine alım satımla değişir. Sabit kalmaz. Ağ ücreti ${AG[acikAg].para} ile ödenir.` : 'Fiyat BNB ile ölçülür, alım satımla değişir.';
  $('alN').textContent = `Token oluşurken bu kadar ${ad} ile ilk alımı sen yaparsın. Kimse araya giremez.${u ? ' Yazarsan cüzdanında iki onay çıkar: önce harcama izni, sonra token.' : ''}`;
}
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('hz').hidden = false; }

async function kontrol() {
  const ag = acikAg, A = AG[ag], f = formOku(); ozetKapat();
  const bekleyen = liste().filter(k => k.ag === ag && k.durum === 'bekliyor'); for (const k of bekleyen) await sonucla(k, 1);
  if (bekleyen.some(k => k.durum === 'bekliyor')) throw hata('Önceki lansmanının sonucu henüz belli değil. İki token oluşmasın diye önce onun sonucu beklenir, en çok yarım saat sürer.');
  const c = await baglan(); f.sahip = E.getAddress(c.adr); yaz('Token adresi hazırlanıyor, birkaç saniye sürer...');
  const t = await tuzBul(ag, n => { if (n) yaz(`Token adresi hazırlanıyor... ${n.toLocaleString('tr-TR')} deneme`); });
  yaz('Flap kontratına soruluyor...'); const bak = BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest')), az = ek => hata(`Cüzdanında ${sayiYaz(bak, 18)} ${A.para} var, ${ek} ${A.para} gerekiyor. Token oluşturulmadı.`);
  const yerel = f.para ? 0n : f.alim; if (bak <= yerel) throw az(`ilk alım ve ağ ücreti için ${sayiYaz(yerel, 18)}'den fazla`);
  let izin = false; if (f.para && f.alim) { const [v, i] = await Promise.all([usdOku(ag, 'balanceOf', c.adr), izinOku(ag, c.adr)]); if (v < f.alim) throw hata(`Cüzdanında ${tutar(v)} ${FLAP[ag].usdAd} var, ilk alım için ${tutar(f.alim)} gerekiyor. Token oluşturulmadı.`); izin = i < f.alim; }
  // Harcama izni verilmeden ilk alım denenemez: o zaman ilk alımsız hali sorulur, son kontrol izinden sonra yapılır
  const limit = await dene(ag, { from: c.adr, to: FLAP[ag].portal, data: veri(izin ? { ...f, alim: 0n } : f, ORNEK, t.tuz), value: '0x' + yerel.toString(16) }, t.adr) + (izin ? 900000n : 0n), u = await evmUcret(A), ust = limit * u.tavan;
  if (bak < yerel + ust) throw az('en az ' + sayiYaz(yerel + ust, 18)); if (agAnahtar() !== ag) throw hata('Ağ değişti. Yeniden kontrol et.');
  plan = { ag, f, t, kimden: c.adr }; yaz('');
  const p = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), gn = el('button', { type: 'button', className: 'ana', textContent: 'Flap\'te oluştur' }), vz = el('button', { type: 'button', textContent: 'Vazgeç' });
  gn.onclick = () => calis(olustur); vz.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(el('img', { src: URL.createObjectURL(f.logo), alt: 'Seçtiğin logo' }), p(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), p('Token adı:', f.ad), p('Sembol:', f.sembol), p('Toplam arz:', ARZ.toLocaleString('tr-TR')),
    p('Vergi:', `Alış %${f.alis / 100}, satış %${f.satis / 100}, ${f.gun === 365 ? '1 yıl' : f.gun + ' gün'}`), p('Vergi ne olacak:', PAY[f.pay] + (/mkt|div/.test(f.pay) ? `, ${paraAdi(ag, f)} olarak` : '') + (f.pay === 'div' ? ' (en az 10.000 token tutanlara)' : '')), p('Alım satım parası:', paraAdi(ag, f)), p('İlk alım:', f.alim ? `${tutar(f.alim)} ${paraAdi(ag, f)}` : 'yok'), ...(izin ? [p('Cüzdanda:', 'iki onay çıkar. Önce yalnızca bu tutar için harcama izni, sonra token.')] : []), p('Ağ ücreti en çok:', `${sayiYaz(ust, 18)} ${A.para}`), p('Cüzdan:', f.sahip),
    el('p', {}, el('b', { textContent: 'Oluştuktan sonra ad, sembol, logo ve vergi değiştirilemez.' })), gn, el('div', { className: 'r' }, vz));
  $('oz').hidden = false; $('hz').hidden = true; $('oz').scrollIntoView({ block: 'nearest' });
}

/* ---------- logo ve bilgi: Flap yalnızca kendi sunucusuna yüklenen logoyu gösterir ---------- */
let sonYuk = null;                           // ikinci denemede aynı logo yeniden yüklenmez
async function logoYukle(f) {
  const im = JSON.stringify([f.logo.name, f.logo.size, f.logo.lastModified, f.aciklama, f.site, f.x, f.tg, f.sahip]); if (sonYuk?.im === im) return sonYuk.cid;
  const g = new FormData(); g.append('operations', JSON.stringify({ query: 'mutation Create($file: Upload!, $meta: MetadataInput!) { create(file: $file, meta: $meta) }', variables: { file: null, meta: { website: f.site, twitter: f.x, telegram: f.tg, description: f.aciklama, creator: f.sahip } } })); g.append('map', '{"0":["variables.file"]}'); g.append('0', f.logo, f.logo.name || 'logo.png');
  let y; try { y = await fetch(YUKLE, { method: 'POST', body: g, signal: AbortSignal.timeout(60000) }); } catch { throw hata('Logo Flap\'e yüklenemedi. İnternetini kontrol edip yeniden dene. Token oluşturulmadı.'); }
  const cid = y.ok && (await y.json().catch(() => null))?.data?.create; if (!/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,80})$/.test(cid || '')) throw hata('Flap logoyu kabul etmedi. Başka bir logo seç ya da biraz sonra yeniden dene. Token oluşturulmadı.');
  sonYuk = { im, cid }; return cid;
}
const logoOku = async cid => { try { const i = (await (await fetch(GECIT + cid, { signal: AbortSignal.timeout(15000) })).json()).image, h = /^(?:ipfs:\/\/)?(\w{46,90})$/.exec(i || '')?.[1]; return h ? GECIT + h : ''; } catch { return ''; } };

/* ---------- oluşturma ---------- */
const YER = 'flap-lansman', liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; try { localStorage.setItem(YER, JSON.stringify(l)); return true; } catch { return false; } };
const sil = k => { try { localStorage.setItem(YER, JSON.stringify(liste().filter(x => x.no !== k.no))); } catch { } };
async function olustur() {
  const p = plan, A = AG[p?.ag]; if (!p || p.ag !== acikAg || agAnahtar() !== p.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); }
  const { f, t, ag } = p, c = await bagla(A); if (c.adr !== p.kimden) { bagli = c.adr; cuzYaz(); ozetKapat(); throw hata('Cüzdandaki hesap değişti. Yeniden kontrol et. Token oluşturulmadı.'); }
  yaz('Logo Flap\'e yükleniyor...'); const cid = await logoYukle(f);
  if (f.para && f.alim && await izinOku(ag, c.adr) < f.alim) {
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında 1. onay: Flap'e yalnızca ${tutar(f.alim)} ${FLAP[ag].usdAd} harcama izni. Daha yüksek bir tutar yazıyorsa reddet.`);
    const ix = { from: c.adr, to: f.para, data: usdA().encodeFunctionData('approve', [FLAP[ag].portal, f.alim]), value: '0x0' }, g = BigInt(await rpc(A, 'eth_estimateGas', ix)) * 12n / 10n;
    const h = await c.p.request({ method: 'eth_sendTransaction', params: [{ ...ix, gas: '0x' + g.toString(16), ...(await evmUcret(A)).alan }] }); yaz('İzin ağa gönderildi, onayı bekleniyor...');
    let r = null, i = 0n; for (let n = 0; n < 60 && i < f.alim; n++) { await bek(n ? 2000 : 500); try { i = await izinOku(ag, c.adr); r ||= await rpc(A, 'eth_getTransactionReceipt', h); } catch (e) { if (!e.ag && !e.rpc) throw e; } if (r && BigInt(r.status) !== 1n) break; if (r && i < f.alim && n > 20) break; }
    if (i < f.alim) throw hata('Harcama izni tamamlanmadı ya da daha düşük verildi. Token oluşturulmadı, paran cüzdanında. Yeniden dene.');
  }
  yaz('Son kontrol yapılıyor...'); const tx = { from: c.adr, to: FLAP[ag].portal, data: veri(f, cid, t.tuz), value: '0x' + (f.para ? 0n : f.alim).toString(16) }, limit = await dene(ag, tx, t.adr), u = await evmUcret(A);
  const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, adr: t.adr, durum: 'bekliyor', zaman: Date.now(), hash: '', f: { ad: f.ad, sembol: f.sembol, sahip: f.sahip, arz: String(ARZ), logo: '', bilgi: cid } };
  if (!kaydet(k)) throw hata('Tarayıcının kayıt alanı dolu ya da kapalı. Token kaydı tutulamayacağı için durduruldu, token oluşturulmadı.');
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında token'ı onayla: ${f.ad} (${f.sembol})${f.alim ? `, ilk alım ${tutar(f.alim)} ${paraAdi(ag, f)}` : ''}.`);
  try { k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ ...tx, gas: '0x' + limit.toString(16), ...u.alan }] }); } catch (e) { if (e?.code === 4001 || e?.code === -32002 || /user (rejected|denied)/i.test(e?.message || '')) sil(k); else ozetKapat(); throw e; }
  kaydet(k); ozetKapat(); ciz(); yaz('Gönderildi, ağın onayı bekleniyor. Sayfayı kapatma...'); await sonucla(k); ciz();
  if (k.durum === 'olmadi') throw hata('Token ağda oluşmadı. İlk alım paran cüzdanında, yalnızca ağ ücreti gitmiş olabilir.');
  if (k.durum !== 'tamam') { yaz('Sonuç henüz belli değil. Yeniden oluşturma, birkaç dakika sonra listeye bak.', 1); return; }
  yaz([el('b', { textContent: `${f.ad} (${f.sembol}) Flap'te oluştu.` }), dugmeler(k)]); for (const i of ['ad', 'se', 'ac', 'si', 'xx', 'tg', 'al']) $(i).value = ''; sonYuk = null;
}
// Cüzdanda hızlandırılan işlemin numarası değişir: token adresi baştan belli olduğu için adreste kontrat var mı diye de bakılır
async function sonucla(k, tur = 100) {
  const A = AG[k.ag];
  for (let n = 0; n < tur; n++) {
    try {
      const r = k.hash && await rpc(A, 'eth_getTransactionReceipt', k.hash); if (r) { k.durum = BigInt(r.status) === 1n ? 'tamam' : 'olmadi'; break; }
      if ((await rpc(A, 'eth_getCode', k.adr, 'latest') || '').length > 2) { k.durum = 'tamam'; break; }
      if (tur === 1 && Date.now() - k.zaman > 1800000 && !(k.hash && await rpc(A, 'eth_getTransactionByHash', k.hash))) { k.durum = 'olmadi'; break; }   // yarım saattir ağda izi yok
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (n < tur - 1) await bek(3000);
  }
  if (k.durum !== 'bekliyor') { kaydet(k); dispatchEvent(new Event('tp-liste')); }
}
const dugmeler = k => { const e = el('button', { type: 'button', textContent: 'Cüzdanıma ekle' }); e.onclick = async () => { try { await cuzdanaEkle(AG[k.ag], k.adr, k.f.sembol, 18, k.f.logo); } catch (x) { hataYaz(x); } };
  return el('div', { className: 'r' }, disBag(k.ag === 'bsc-main' ? 'Flap sayfasını aç' : 'BscScan\'de aç', sayfa(k.ag, k.adr)), kopDugme('Token adresini kopyala', k.adr), e); };
function ciz() {
  const l = liste().filter(k => FLAP[k.ag] && k.ag === acikAg && k.durum !== 'olmadi'); $('lk').hidden = !l.length;
  $('l').replaceChildren(...T.listeSuz('flap-lansman', l, $('l'), ciz).slice(0, 30).map(k => el('div', { className: 't' }, ...(k.f.logo ? [logoResim(k.f.logo)] : []), el('b', { textContent: `${k.f.ad} (${k.f.sembol})` }), el('div', { className: 's', textContent: k.durum === 'tamam' ? AG[k.ag].ad : 'Sonucu bekleniyor, yeniden oluşturma.' }), el('div', { className: 'm', textContent: k.adr }), dugmeler(k), ...(k.durum === 'tamam' ? [listeDugme(k.ag, k.adr, k.f.ad, k.no)] : []))));
  for (const k of l) if (k.durum === 'tamam' && !k.f.logo && !k.baktim) { k.baktim = 1; logoOku(k.f.bilgi).then(u => { if (u) { k.f.logo = u; delete k.baktim; kaydet(k); if (!mesgul) ciz(); } }); }
}
const calis = async f => { if (mesgul) return; kilitle(true); try { E ||= await T.ethers(); await f(); } catch (e) { hataYaz(e); } kilitle(false); };
$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); }; $('f').addEventListener('input', () => { if (plan) { ozetKapat(); yaz(''); } }); $('f').addEventListener('change', () => { if (plan) { ozetKapat(); yaz(''); } });
$('ka').onchange = paraYaz; $('cuB').onclick = () => calis(baglan); $('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; ozetKapat(); await baglan(); });
const agSec = ag => { const o = [...net.options].find(x => agAnahtar(x.textContent) === ag); if (o) { net.value = o.value; net.dispatchEvent(new Event('change', { bubbles: true })); } };
$('ygG').onclick = () => agSec('bsc-main'); $('ygT').onclick = () => agSec('bsc-testnet');

/* ---------- ekran ve menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-flap] a:not([data-flap-sec]){background:transparent!important;color:inherit!important}' }));
function agYaz() {
  const A = FLAP[acikAg] && AG[acikAg]; kutu.toggleAttribute('data-bnb', !!A); $('yokN').textContent = `${BOLUM[bolum][1]}, panelde BNB Chain'de çalışır. Üstteki ağı değiştir.`; bagli = ''; ozetKapat(); yaz(''); $('yok').hidden = !!A; $('ic').hidden = !A; $('gercek').hidden = !A; $('lk').hidden = true;
  $('b').textContent = A ? `Flap Lansman · ${A.ad}` : BOLUM[bolum][1]; if (!A) return;
  $('ka').replaceChildren(new Option(A.para, 'yerel'), new Option(FLAP[acikAg].usdAd + ' (dolarla ölçülür)', 'usd')); paraYaz();
  $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : ''; cuzYaz(); ciz();
  for (const k of liste().filter(x => x.ag === acikAg && x.durum === 'bekliyor')) sonucla(k, 1).then(ciz).catch(() => {});
}
const goz = a => {
  if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-flap', a);
  for (const k in BOLUM) { const b = document.getElementById(BOLUM[k][0]), s = a && k === bolum; if (b) { b.style.cssText = s ? 'background:#0b1f4b;color:#fff' : ''; b.toggleAttribute('data-flap-sec', s); } }
};
const ac = async (k = 'flap') => { bolum = k; kutu.dataset.bolum = k; kutu.setAttribute('aria-label', BOLUM[k][1]); goz(true); try { E ||= await T.ethers(); } catch (e) { hataYaz(e); return; } acikAg = agAnahtar(); agYaz(); };
const esitle = () => {
  const n = document.querySelector('nav'); if (!n) return;
  if (!document.getElementById('flapNav')) { let t = n.querySelector('a[href="#solo"]'); for (const k in BOLUM) { const b = el('a', { id: BOLUM[k][0], href: '#' + k, textContent: BOLUM[k][1] }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (!mesgul) ac(k); }; if (t) t.after(b); else n.append(b); t = b; } if (!kutu.hidden) goz(true); }
  const ag = agAnahtar(); if (!kutu.hidden && E && !mesgul && ag !== acikAg) { acikAg = ag; agYaz(); }
};
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
// dene: panelin testi için. Yalnızca ağa sorar, işlem göndermez
window.tpFlap = { kapat: () => goz(false), dene: async (ag, ek = {}) => { E ||= await T.ethers(); const f = { ad: 'Deneme', sembol: 'DNM', sahip: '0x1111111111111111111111111111111111111111', alim: 0n, alis: 100, satis: 100, gun: 365, pay: 'mkt', ...ek }, t = await tuzBul(ag); return Number(await dene(ag, { from: f.sahip, to: FLAP[ag].portal, data: veri(f, ORNEK, t.tuz), value: '0x0' }, t.adr)); } };
})();
