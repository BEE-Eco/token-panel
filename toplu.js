/* Toplu Gönderim (airdrop): Ethereum, Base, BNB Chain ve Tron. tek-kisilik.js ve transfer.js'ten sonra yüklenir, özel anahtar istemez.
   Dağıtımı TopluGonderim kontratı yapar (toplu-kontrat.json): cüzdan her ağda bir kez kurar. Kontratın sahibi ve ücreti yoktur, içinde token durmaz.
   Çift gönderimi kontrat önler: her partinin numarası vardır, aynı parti ikinci kez geçmez. Sonuç da oradan okunur. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !TK?.gonder || !TR || !net || !ana || window.tpToplu) return;
const { AG, agAnahtar, bek, hata, istek, rpc, bagla, evmUcret, evmSec, evmSayi, tronSatir, disBag, enerji, sayiYaz, uretilenler, goster, tCoz } = T, { dene, gonder, bekle, izinVer, HANE } = TK, { guzel, miktarOku, duz } = TR;
const PARTI = A => A.tron ? 50 : 150, ENCOK = 2000, SIFIR = '0x' + '0'.repeat(40), hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
let E, KT, acikAg = '', mesgul = false, bagli = '', plan = null;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const kutu = el('section', { id: 'topluGonderim', hidden: true }); kutu.setAttribute('aria-label', 'Toplu Gönderim');
const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}select,textarea{width:100%;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit;box-sizing:border-box}select{min-height:48px}textarea{min-height:180px;font:14px/1.5 ui-monospace,monospace;resize:vertical;white-space:pre;overflow:auto}
.ana{width:100%;min-height:54px;justify-content:center;margin-top:18px;background:#e0115f;border-color:#e0115f;color:#fff;font-size:18px}#oz{margin-top:14px;padding:14px;border-radius:10px;border:2px solid #e0115f}#oz p{margin:6px 0}</style>
<div class="k"><p style="margin:0 0 6px"><span id="gercek"></span></p><h2 id="b"></h2><p class="s">Listeyi yapıştır, token herkese gitsin. Bir kerede en çok ${ENCOK} kişi.</p>
<div class="r"><span id="cuY" style="align-self:center"></span><button type="button" id="cuB">Cüzdanı bağla</button><button type="button" id="cuD" hidden>Cüzdanı değiştir</button></div><div id="ts"></div>
<form id="f" novalidate><label for="to">Token</label><select id="to"></select><div id="el" hidden><label for="ea">Token adresi</label><input id="ea" autocomplete="off" spellcheck="false"></div>
<label for="li">Alıcılar: her satıra bir kişi, önce adres sonra miktar</label><textarea id="li" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ls"></textarea><p class="s" id="ls" role="status"></p>
<div class="r"><button type="button" id="dsB">CSV dosyası seç</button><input type="file" id="ds" accept=".csv,.txt,text/csv,text/plain" hidden></div>
<label for="es">Herkese aynı miktar (isteğe bağlı)</label><input id="es" inputmode="decimal" autocomplete="off" placeholder="Yazarsan yalnızca adresler yeterli">
<label for="tk" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px"><input id="tk" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Aynı adres birden çok yazıldıysa miktarlarını topla</span></label>
<button class="ana" id="hz">Listeyi kontrol et</button></form><div id="oz" hidden></div><div id="d" role="status" hidden></div>
<p class="s">Gönderim geri alınamaz, önce 2-3 kişiyle dene. Borsa adresi yazma, oraya giden token kaybolabilir. Tokenı beklemeyen adreslere gönderme: cüzdanlar bunu spam diye gizleyebilir.</p></div>
<div class="k" id="gk" hidden><h3>Toplu gönderimlerin</h3><div id="g"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu); $('ts').append(tronSatir());
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = (e?.message || String(e)).replace(/"Lansmana devam et"/g, '"Devam et"'); yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı, önceki partiler geçerli.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('button,select,input,textarea')) b.disabled = v; };
const yukle = async () => { await TK.hazirla(); E ||= await T.ethers(); if (!KT) try { const y = await fetch('toplu-kontrat.json?v=1'); if (!y.ok) throw 0; KT = await y.json(); } catch { throw hata('Gerekli dosya yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };

/* ---------- ağ okuma ---------- */
const ara = () => new E.Interface(['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function yapildi(address,bytes32) view returns (bool)', 'function gonder(bytes32,address,address[],uint256[])']);
async function oku(A, to, ad, ...p) {
  const i = ara(), data = i.encodeFunctionData(ad, p);
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Bu adreste bir token bulunamadı.', { bos: true }); return i.decodeFunctionResult(ad, c)[0];
}
const adresCoz = (A, s) => { try { return A.tron ? tCoz(s) : E.getAddress(s).toLowerCase(); } catch { return ''; } };
const partiGitti = (k, A, p) => oku(A, k.kontrat, 'yapildi', k.kimden, p.id);

/* ---------- liste ---------- */
// Satır: "adres, miktar" ya da "adres miktar"; ayraç virgül, noktalı virgül, sekme ya da boşluk olabilir
function satirBol(s) { const m = /^["']?\s*([^\s,;"']+)["']?(?:[\s,;]+(.*))?$/.exec(s.trim()); return m ? [m[1], (m[2] || '').trim().replace(/^["']|["';,]+$/g, '').trim()] : ['', '']; }
function listeOku(A, hane, yasak) {
  const esit = $('es').value.trim() ? miktarOku($('es').value, hane) : null, topla = $('tk').checked, m = new Map(), kotu = [];
  $('li').value.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((s, i) => {
    if (!s.trim()) return; const [a, y] = satirBol(s), no = `${i + 1}. satır: `;
    if (i === 0 && /^(adres|address|wallet|c[uü]zdan|al[iı]c[iı])/i.test(a)) return;   // başlık satırı
    const adr = adresCoz(A, a); if (!adr) { kotu.push(no + `"${a.slice(0, 44)}" geçerli bir ${A.ad} adresi değil.`); return; }
    if (yasak[adr] || /^0x0{36}/.test(adr)) { kotu.push(no + (yasak[adr] || 'bu adrese giden token kaybolur.')); return; }
    let v = esit; if (esit === null) try { if (!y) throw hata('miktar yazılmamış.'); v = miktarOku(y, hane); } catch (e) { kotu.push(no + e.message); return; }
    if (m.has(adr)) { if (!topla) { kotu.push(no + `${kisa(a)} daha önce yazılmış. Bilerek yazdıysan aşağıdaki "topla" kutusunu işaretle.`); return; } v += m.get(adr); }
    m.set(adr, v);
  });
  if (kotu.length) throw hata([`Listede ${kotu.length} hatalı satır var, düzelt ve yeniden kontrol et. Hiçbir şey gönderilmedi.`, ...kotu.slice(0, 8), ...(kotu.length > 8 ? [`... ve ${kotu.length - 8} satır daha.`] : [])].join('\n'));
  if (!m.size) throw hata('Alıcı listesini yapıştır.'); if (m.size > ENCOK) throw hata(`Listede ${m.size} kişi var. Bir kerede en çok ${ENCOK} kişi olabilir, listeyi böl.`);
  return [...m];
}
const listeSay = () => { const n = $('li').value.split(/\r?\n/).filter(x => x.trim()).length; $('ls').textContent = n ? `${n} satır` : ''; };

/* ---------- kayıt ---------- */
const YER = 'tp-toplu', KYER = 'tp-toplu-kontrat', json = (k, b) => { try { return JSON.parse(localStorage.getItem(k)) ?? b; } catch { return b; } };
const liste = () => { const l = json(YER, []); return Array.isArray(l) ? l : []; };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YER, JSON.stringify(l)); return true; } catch { return false; } };
const biten = k => k.partiler.filter(p => p.durum === 'tamam'), kisiSay = l => l.reduce((t, p) => t + p.l.length, 0), kalan = k => k.partiler.filter(p => p.durum !== 'tamam');
const kontratYaz = (ag, kim, v) => { try { const f = json(KYER, {}); if (v) f[ag + kim] = v; else delete f[ag + kim]; localStorage.setItem(KYER, JSON.stringify(f)); } catch { } };

/* ---------- kontrol: göndermeden önce ---------- */
const cuzYaz = () => { const A = AG[acikAg]; $('cuY').textContent = bagli && A ? 'Bağlı: ' + kisa(goster(A, bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = !A || !!A.tron || evmSayi() < 2; };
async function baglan(A) { yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A); if (c.adr !== bagli) { bagli = c.adr; cuzYaz(); } yaz(''); return c; }
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('hz').hidden = false; }
async function kontrol() {
  const ag = acikAg, A = AG[ag]; ozetKapat(); const ham = $('to').value === 'elle' ? $('ea').value.trim() : $('to').value, token = adresCoz(A, ham); if (!token) throw hata(`Token adresi geçerli bir ${A.ad} adresi değil.`);
  const c = await baglan(A); yaz('Token ve liste kontrol ediliyor...');
  const [sembol, h, bakiye] = await Promise.all([oku(A, token, 'symbol'), oku(A, token, 'decimals'), oku(A, token, 'balanceOf', c.adr)]), hane = Number(h), ad = String(sembol).slice(0, 16);
  const l = listeOku(A, hane, { [token]: 'bu, tokenın kendi adresi. Oraya giden token kaybolur.', [c.adr]: 'bu, gönderen cüzdanın kendisi.' }), toplam = l.reduce((t, x) => t + x[1], 0n);
  if (toplam > bakiye) throw hata(`Bakiyen yetmiyor. Listenin toplamı ${guzel(toplam, hane)} ${ad}, sende ${guzel(bakiye, hane)} ${ad} var.`);
  const var_ = json(KYER, {})[ag + c.adr], n = PARTI(A), partiler = []; for (let i = 0; i < l.length; i += n) partiler.push({ id: E.hexlify(crypto.getRandomValues(new Uint8Array(32))), l: l.slice(i, i + n).map(([a, v]) => [a, String(v)]), durum: 'sirada' });
  // Yaklaşık ücret: kesin tutar her adımda ağda denenip ayrıca söylenir
  const is_ = BigInt((var_ ? 0 : 750000) + 60000 + partiler.length * 80000 + l.length * 36000), birim = A.tron ? BigInt((await istek(A, '/wallet/getchainparameters', {})).chainParameter.find(x => x.key === 'getEnergyFee')?.value || 100) : (await evmUcret(A)).tavan;
  const en = A.tron ? await enerji(A, c.adr) : 0n, ucret = (is_ > en ? is_ - en : 0n) * birim + (A.tron ? BigInt(l.length * 64 + partiler.length * 900 + 4000) * 1000n : 0n), para = A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: hex41(c.adr) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest'));
  if (para < ucret) throw hata(`Ağ ücreti için yaklaşık ${sayiYaz(ucret, HANE(A))} ${A.para} gerekli, sende ${sayiYaz(para, HANE(A))} ${A.para} var. Hiçbir şey gönderilmedi.`);
  plan = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, token, sembol: ad, hane, kimden: c.adr, toplam: String(toplam), partiler }; yaz('');
  const p = (a, b, m) => el('p', {}, el('b', { textContent: a + ' ' }), el('span', { className: m ? 'm' : '', textContent: b })), gn = el('button', { type: 'button', className: 'ana', textContent: 'Gönderimi başlat' }), vz = el('button', { type: 'button', textContent: 'Vazgeç' });
  gn.onclick = () => calis(async () => { const k = plan; if (!k || agAnahtar() !== k.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); } if (!kaydet(k)) throw hata('Tarayıcının kayıt alanı dolu ya da kapalı, gönderim takip edilemez. Eski kayıtları listeden kaldırıp yeniden dene. Hiçbir şey gönderilmedi.'); ozetKapat(); ciz(); await surdur(k); }); vz.onclick = () => { ozetKapat(); yaz(''); };
  const onay = partiler.length + 1 + (var_ ? 0 : 1);
  $('oz').replaceChildren(p(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), p('Token:', `${ad} · ${goster(A, token)}`, 1), p('Alıcı sayısı:', l.length.toLocaleString('tr-TR')), p('Toplam gidecek:', `${guzel(toplam, hane)} ${ad}`), p('Sende kalacak:', `${guzel(bakiye - toplam, hane)} ${ad}`),
    p('Cüzdan onayı:', `yaklaşık ${onay} (${var_ ? '' : 'bir kereye mahsus kontrat kurulumu, '}token izni, ${partiler.length} parti gönderim)`), p('Ağ ücreti:', `yaklaşık en çok ${sayiYaz(ucret, HANE(A))} ${A.para}`),
    el('details', {}, el('summary', { textContent: 'Listeyi gör' }), el('div', { className: 'm', style: 'max-height:220px;overflow:auto;white-space:pre-wrap', textContent: l.map(([a, v]) => `${goster(A, a)}  ${guzel(v, hane)}`).join('\n') })),
    el('p', { className: 's', textContent: 'Token izni yalnızca bu toplam kadardır. Yarıda kalırsa aşağıdaki listeden "Devam et" ile sürdürürsün, tokenı alan kişiye ikinci kez gitmez.' }), gn, el('div', { className: 'r' }, vz));
  $('oz').hidden = false; $('hz').hidden = true;
}

/* ---------- gönderme ---------- */
// Kayıtlı adresteki kod, paneldeki kodla birebir aynı değilse o kontrata izin verilmez
async function kontratAyni(A, adr) {
  for (let n = 0; ; n++) {
    const c = A.tron ? String((await istek(A, '/wallet/getcontract', { value: hex41(adr) })).bytecode || '') : String(await rpc(A, 'eth_getCode', adr, 'latest') || '').replace(/^0x/, '');
    // Tron sunucuları kurulum kodunu ya da onun sonundaki çalışan kodu verebilir
    if (c) return A.tron ? c.length > 2000 && KT.tron.kod.toLowerCase().endsWith(c.toLowerCase()) : c.toLowerCase() === KT.calisan.toLowerCase(); if (n === 5) return null; await bek(2000);
  }
}
async function kontratHazir(k, A, c) {
  let f = json(KYER, {})[k.ag + c.adr];
  const bitir = async r => {
    if (r.durum === 'belirsiz') throw hata('Kontrat kurulumunun sonucu henüz belli değil. Biraz sonra "Devam et" de.');
    if (r.durum !== 'tamam' || !r.adr) { kontratYaz(k.ag, c.adr); throw hata('Dağıtım kontratı kurulamadı, yalnızca ağ ücreti gitti. Token gönderilmedi.'); }
    kontratYaz(k.ag, c.adr, { adr: r.adr, tamam: 1 }); return r.adr;
  };
  if (f && !f.tamam) { yaz('Önceki kurulumun sonucu bekleniyor...'); f = { adr: await bitir(await bekle(A, { ...f, sahip: c.adr }, null, a => kontratAyni(A, a))) }; }
  if (f) { const v = await kontratAyni(A, f.adr); if (v) return f.adr; if (v === null) throw hata('Dağıtım kontratı şu an okunamadı. Biraz sonra yeniden dene.'); kontratYaz(k.ag, c.adr); }
  const tx = { data: '0x' + (A.tron ? KT.tron : KT).kod, value: 0n, ad: 'TopluGonderim' }; yaz('Dağıtım kontratı ağda deneniyor...'); const u = await dene(A, c.adr, tx);
  yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: dağıtım kontratının kurulumu. Bu ağda yalnızca bir kez gerekir. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
  const g = await gonder(A, c, tx, u, v => { kontratYaz(k.ag, c.adr, v); return true; }); yaz('Kontrat kuruluyor, bekleniyor...');
  const adr = await bitir(await bekle(A, g, null, a => kontratAyni(A, a))); if (!await kontratAyni(A, adr)) throw hata('Kontrat kuruldu ama henüz doğrulanamadı. Biraz sonra "Devam et" de.'); return adr;
}
async function surdur(k) {
  const A = AG[k.ag]; if (agAnahtar() !== k.ag) throw hata(`Önce yukarıdan ${A.ad} ağını seç.`); await yukle(); const c = await baglan(A);
  if (c.adr !== k.kimden) throw hata(`Bu gönderimi başlatan cüzdan ${kisa(goster(A, k.kimden))}. Cüzdanda o hesabı seçip yeniden dene.`);
  if (k.kontrat) { await sonuclari(k, A); } const adr = await kontratHazir(k, A, c);
  if (k.kontrat !== adr) { if (biten(k).length || k.partiler.some(p => p.hash)) throw hata('Bu gönderimin kontratı değişmiş görünüyor. Çift gönderim olmasın diye durduruldu.'); k.kontrat = adr; kaydet(k); }
  const gerek = () => kalan(k).reduce((t, p) => t + p.l.reduce((s, x) => s + BigInt(x[1]), 0n), 0n);
  if (kalan(k).length) {
    const bak = await oku(A, k.token, 'balanceOf', c.adr); if (bak < gerek()) throw hata(`Bakiyen yetmiyor. Kalan kişiler için ${guzel(gerek(), k.hane)} ${k.sembol} gerekli, sende ${guzel(bak, k.hane)} ${k.sembol} var.`);
    await izinVer(A, c, k.token, adr, gerek(), k.sembol, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Token gönderilmedi, listeden "Devam et" ile sürdür.');
  }
  for (const [i, p] of k.partiler.entries()) {
    if (p.durum === 'tamam') continue; const sira = `${i + 1}/${k.partiler.length}. parti, ${p.l.length} kişi`;
    const tx = { to: adr, value: 0n, data: ara().encodeFunctionData('gonder', [p.id, k.token, p.l.map(x => x[0]), p.l.map(x => BigInt(x[1]))]) }; yaz(`${sira}: ağda deneniyor...`); const u = await dene(A, c.adr, tx);
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${sira}. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
    await gonder(A, c, tx, u, v => { if (v) Object.assign(p, { hash: v.hash, son: v.son, imzali: v.imzali, blok: v.blok, once: v.once, durum: 'bekliyor' }); else { p.durum = 'sirada'; delete p.hash; } const o = kaydet(k); ciz(); return o; });
    yaz(`${sira}: gönderildi, ağın onayı bekleniyor...`); await partiBekle(k, A, p);
    if (p.durum === 'bekliyor') throw hata(`${sira}: sonuç henüz belli değil. Biraz sonra "Devam et" de, kaldığı yerden bakar.`);
    if (p.durum !== 'tamam') throw hata(`${sira}: ağda gerçekleşmedi, yalnızca ağ ücreti gitti. Bu partidekilere token gitmedi. "Devam et" ile yeniden dene.`);
  }
  ciz(); yaz([el('b', { textContent: `Tamamlandı: ${kisiSay(k.partiler).toLocaleString('tr-TR')} kişiye ${guzel(BigInt(k.toplam), k.hane)} ${k.sembol} gönderildi.` }), el('div', { className: 'r' }, raporDugme(k))]);
}
// Sonuç önce işlemden, belli olmazsa kontrattan okunur
async function partiBekle(k, A, p) {
  const bak = async () => await partiGitti(k, A, p) ? { durum: 'tamam', loglar: [] } : null, r = await bekle(A, { hash: p.hash, son: p.son, imzali: p.imzali, blok: p.blok, once: p.once, sahip: k.kimden }, bak);
  p.durum = r.durum === 'tamam' ? 'tamam' : r.durum === 'olmadi' ? 'olmadi' : 'bekliyor'; if (p.durum !== 'bekliyor') delete p.imzali; kaydet(k); ciz();
}
async function sonuclari(k, A) {
  for (const p of kalan(k)) if (await partiGitti(k, A, p)) { p.durum = 'tamam'; delete p.imzali; kaydet(k); }
  for (const p of kalan(k).filter(x => x.durum === 'bekliyor' && x.hash)) { yaz('Önceki partinin sonucu bekleniyor...'); await partiBekle(k, A, p); if (p.durum === 'bekliyor') throw hata('Önceki partinin sonucu henüz belli değil. Biraz sonra "Devam et" de.'); }
  ciz();
}

/* ---------- geçmiş ve rapor ---------- */
const islemAdr = (A, h) => A.ex + (A.tron ? '/transaction/' : '/tx/') + h;
const raporDugme = k => { const b = el('button', { type: 'button', textContent: 'Raporu indir (Excel/CSV)' }); b.onclick = () => {
  const A = AG[k.ag], s = ['Adres;Miktar;Sembol;Durum;İşlem', ...k.partiler.flatMap(p => p.l.map(([a, v]) => [goster(A, a), duz(BigInt(v), k.hane), '"' + k.sembol.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&") + '"', p.durum === 'tamam' ? 'Gönderildi' : p.durum === 'bekliyor' ? 'Sonucu bekleniyor' : 'Gönderilmedi', p.durum === 'tamam' && p.hash ? islemAdr(A, p.hash) : ''].join(';')))].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob(['\uFEFF' + s], { type: 'text/csv' })), download: `toplu-gonderim-${k.sembol.replace(/[^\w-]/g, '_')}-${new Date(parseInt(k.no)).toISOString().slice(0, 10)}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}; return b; };
function ciz() {
  const l = liste().filter(k => AG[k.ag]); $('gk').hidden = !l.length || !E; if (!E) return;
  $('g').replaceChildren(...l.map(k => {
    const A = AG[k.ag], b = biten(k), bitti = b.length === k.partiler.length, r = el('div', { className: 'r' }), dv = el('button', { type: 'button', textContent: 'Devam et' }), sl = el('button', { type: 'button', textContent: 'Listeden kaldır' });
    dv.onclick = () => calis(() => surdur(k)); let emin = bitti; sl.onclick = () => { if (mesgul) return; if (!emin) { emin = true; sl.textContent = 'Emin misin? Kalanlar unutulur'; return; } try { localStorage.setItem(YER, JSON.stringify(liste().filter(x => x.no !== k.no))); } catch { } ciz(); };
    r.append(...(bitti ? [] : [dv]), raporDugme(k), ...k.partiler.filter(p => p.hash && p.durum !== 'sirada').slice(-3).map(p => disBag(`İşlem ${k.partiler.indexOf(p) + 1}`, islemAdr(A, p.hash))), sl); for (const x of r.querySelectorAll('button')) x.disabled = mesgul;
    return el('div', { className: 't' }, el('b', { textContent: `${guzel(BigInt(k.toplam), k.hane)} ${k.sembol}` }), el('div', { className: 's', textContent: `${A.ad}, ${new Date(parseInt(k.no)).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}` }), el('div', { textContent: `${kisiSay(b)} / ${kisiSay(k.partiler)} kişiye gönderildi.${bitti ? '' : ' Yarım kaldı.'}` }), r);
  }));
}
const calis = async f => { if (mesgul) return; kilitle(true); try { await yukle(); await f(); } catch (e) { hataYaz(e); } kilitle(false); ciz(); };
$('d').style.whiteSpace = 'pre-line';
$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); };
$('cuB').onclick = () => calis(() => baglan(AG[acikAg])); $('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; ozetKapat(); await baglan(AG[acikAg]); });
$('to').onchange = () => { $('el').hidden = $('to').value !== 'elle'; ozetKapat(); }; for (const i of ['ea', 'es', 'li']) $(i).oninput = () => { ozetKapat(); listeSay(); }; $('tk').onchange = ozetKapat;
$('dsB').onclick = () => $('ds').click();
$('ds').onchange = async () => { const d = $('ds').files[0]; $('ds').value = ''; if (!d) return; if (d.size > 1048576) { yaz('Dosya çok büyük, en çok 1 MB olabilir.', 1); return; } const s = await d.text(); if (/\0/.test(s) || s.startsWith('PK')) { yaz('Bu dosya okunamıyor. Excel dosyasını "CSV" olarak kaydedip yeniden seç.', 1); return; } $('li').value = s; ozetKapat(); listeSay(); yaz(''); };

/* ---------- ekran ve menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-toplu] a:not(#topluNav){background:transparent!important;color:inherit!important}' }));
function agYaz() {
  const A = AG[acikAg]; bagli = ''; ozetKapat(); yaz(''); cuzYaz(); $('b').textContent = `Toplu Gönderim · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : '';
  $('ea').value = ''; $('ea').placeholder = A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres'; $('li').placeholder = (A.tron ? ['T...adres1, 1000', 'T...adres2, 2500'] : ['0x...adres1, 1000', '0x...adres2, 2500']).join('\n');
  const l = uretilenler(acikAg); $('to').replaceChildren(...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); $('el').hidden = !!l.length; ciz();
}
const goz = a => { if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-toplu', a); const b = document.getElementById('topluNav'); if (b) b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : ''; };
const ac = async () => { goz(true); try { await yukle(); } catch (e) { hataYaz(e); return; } if (acikAg) agYaz(); };
const esitle = () => {
  const n = document.querySelector('nav'), ag = agAnahtar(); let b = document.getElementById('topluNav'); if (!n) return;
  if (!ag) { b?.remove(); if (!mesgul) acikAg = ''; goz(false); return; }
  if (!b) { const t = document.getElementById('transferNav'); if (!t) return; b = el('a', { id: 'topluNav', href: '#toplu', textContent: 'Toplu Gönderim' }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); ac(); }; t.after(b); if (!kutu.hidden) goz(true); }
  if (ag !== acikAg && !mesgul) { acikAg = ag; if (!kutu.hidden && E) agYaz(); } else if (!kutu.hidden) cuzYaz();
};
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
window.tpToplu = { kapat: () => goz(false) };
})();
