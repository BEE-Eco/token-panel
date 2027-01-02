/* Toplu Gönderim (airdrop): Ethereum, Base, BNB Chain, Tron ve Solana. tek-kisilik.js, transfer.js ve yak.js'ten sonra yüklenir, özel anahtar istemez.
   Dağıtımı TopluGonderim kontratı yapar (toplu-kontrat.json): cüzdan her ağda bir kez kurar. Kontratın sahibi ve ücreti yoktur, içinde token durmaz.
   Çift gönderimi kontrat önler: her partinin numarası vardır, aynı parti ikinci kez geçmez. Sonuç da oradan okunur.
   Solana'da kontrat yoktur: işlemin imzası gönderilmeden önce kaydedilir, ağda geçmediği kesinleşmeden yerine yenisi gönderilmez. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, Y = window.tpYak, net = document.getElementById('net'), ana = document.querySelector('main');
if (!T || !TK?.gonder || !TR || !Y || !net || !ana || window.tpToplu) return;
const { AG, agAnahtar, bek, hata, istek, rpc, bagla, evmUcret, evmSec, evmSayi, tronSatir, disBag, enerji, sayiYaz, uretilenler, tCoz } = T, { dene, gonder, bekle, izinVer } = TK, { SOL, PROG, solRpc, solCuzdan, solDuz } = Y, { guzel, miktarOku, duz } = TR;
const agBul = ag => AG[ag] || SOL[ag], goster = (A, a) => A.sol ? a : T.goster(A, a), HANE = A => A.sol ? 9 : TK.HANE(A);
const PARTI = A => A.sol ? 8 : A.tron ? 50 : 150, ENCOK = 2000, SIFIR = '0x' + '0'.repeat(40), hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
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
<div class="r"><button type="button" id="dsB">Excel ya da CSV seç</button><input type="file" id="ds" accept=".xlsx,.csv,.txt,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></div>
<label for="es">Herkese aynı miktar (isteğe bağlı)</label><input id="es" inputmode="decimal" autocomplete="off" placeholder="Yazarsan yalnızca adresler yeterli">
<label for="tk" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px"><input id="tk" type="checkbox" style="width:22px;min-height:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#e0115f"><span>Aynı adres birden çok yazıldıysa miktarlarını topla</span></label>
<button class="ana" id="hz">Listeyi kontrol et</button></form><div id="oz" hidden></div><div id="d" role="status" hidden></div>
<p class="s">Gönderim geri alınamaz, önce 2-3 kişiyle dene. Borsa adresi yazma, oraya giden token kaybolabilir. Tokenı beklemeyen adreslere gönderme: cüzdanlar bunu spam diye gizleyebilir.</p></div>
<div class="k" id="gk" hidden><h3>Toplu gönderimlerin</h3><div id="g"></div></div>`;
const $ = i => kok.getElementById(i); ana.after(kutu); $('ts').append(tronSatir());
const yaz = (m, h) => { $('d').className = h ? 'h' : ''; $('d').replaceChildren(...[].concat(m)); $('d').hidden = !m; };
const hataYaz = e => { const m = (e?.message || String(e)).replace(/"Lansmana devam et"/g, '"Devam et"'); yaz(e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Bu adım yapılmadı, önceki partiler geçerli.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200), 1); };
const kilitle = v => { mesgul = v; net.disabled = v; for (const b of kok.querySelectorAll('button,select,input,textarea')) b.disabled = v; };
const yukle = async () => { E ||= await T.ethers(); if (SOL[acikAg]) { if (!window.tpSol) throw hata('Solana dosyası yüklenemedi. Sayfayı yenileyip yeniden dene.'); return; } await TK.hazirla(); if (!KT) try { const y = await fetch('toplu-kontrat.json?v=1'); if (!y.ok) throw 0; KT = await y.json(); } catch { throw hata('Gerekli dosya yüklenemedi. İnternetini kontrol edip yeniden dene.'); } };

/* ---------- ağ okuma ---------- */
const ara = () => new E.Interface(['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function yapildi(address,bytes32) view returns (bool)', 'function gonder(bytes32,address,address[],uint256[])', 'function kolaySurum() view returns (uint8)']);
async function oku(A, to, ad, ...p) {
  const i = ara(), data = i.encodeFunctionData(ad, p);
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Bu adreste bir token bulunamadı.', { bos: true }); return i.decodeFunctionResult(ad, c)[0];
}
const adresCoz = (A, s) => { try { if (A.sol) return new window.tpSol.PublicKey(s).toString() === s ? s : ''; return A.tron ? tCoz(s) : E.getAddress(s).toLowerCase(); } catch { return ''; } };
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
    if (A.sol && !yasak[adr] && !window.tpSol.PublicKey.isOnCurve(new window.tpSol.PublicKey(adr).toBytes())) { kotu.push(no + `${kisa(a)} bir cüzdan adresi değil (token hesabı ya da program). Alıcının cüzdan adresini yaz.`); return; }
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

/* ---------- Excel (.xlsx) ---------- */
// .xlsx, içinde XML olan bir zip dosyasıdır; dışarıdan kütüphane yüklemeden tarayıcıda açılır
async function excelOku(b) {
  const D = new DataView(b.buffer, b.byteOffset, b.byteLength), dosya = new Map(); let e = b.length - 22; while (e >= 0 && D.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0;
  for (let i = D.getUint32(e + 16, true), n = D.getUint16(e + 10, true); n--;) { if (D.getUint32(i, true) !== 0x02014b50) throw 0; const a = D.getUint16(i + 28, true); dosya.set(new TextDecoder().decode(b.subarray(i + 46, i + 46 + a)), { tur: D.getUint16(i + 10, true), boy: D.getUint32(i + 20, true), yer: D.getUint32(i + 42, true) }); i += 46 + a + D.getUint16(i + 30, true) + D.getUint16(i + 32, true); }
  const xml = async ad => {
    const f = dosya.get(ad); if (!f) return null; const s = f.yer + 30 + D.getUint16(f.yer + 26, true) + D.getUint16(f.yer + 28, true), v = b.subarray(s, s + f.boy); if (f.tur !== 0 && f.tur !== 8) throw 0;
    const r = (f.tur ? new Blob([v]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : new Blob([v]).stream()).getReader(), p = []; let top = 0; for (;;) { const { done, value } = await r.read(); if (done) break; top += value.length; if (top > 40e6) { r.cancel(); throw hata('Excel dosyası çok büyük. Yalnızca adres ve miktar sütunlarını bırakıp yeniden dene.'); } p.push(value); }
    return new DOMParser().parseFromString(await new Blob(p).text(), 'application/xml');
  }, al = (x, ad) => [...(x?.getElementsByTagNameNS('*', ad) || [])];
  const metin = x => al(x, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''), ortak = al(await xml('xl/sharedStrings.xml'), 'si').map(metin), bag = new Map(al(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const sayfa = al(await xml('xl/workbook.xml'), 'sheet').map(s => bag.get([...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId')?.value)).filter(Boolean).map(t => t.startsWith('/') ? t.slice(1) : 'xl/' + t);
  const adrMi = v => /^(0x[0-9a-f]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/i.test(v), sutun = r => [...(/^[A-Z]+/.exec(r || '')?.[0] || '')].reduce((t, c) => t * 26 + c.charCodeAt(0) - 64, 0);
  // Excel sayıyı 1234.567 diye saklar; "1.234" gibi iki anlamlı görünmesin diye virgüllü yazılır
  const sayi = v => { const n = Number(v); if (v === '' || !Number.isFinite(n)) return v; const s = Number(n.toPrecision(15)).toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 }); return s.includes('.') ? s.replace('.', ',') + '0' : s; };
  for (const ad of sayfa) {
    const l = al(await xml(ad), 'row').map(r => { const h = []; al(r, 'c').forEach((c, i) => { const t = c.getAttribute('t'), v = al(c, 'v')[0]?.textContent ?? ''; h[sutun(c.getAttribute('r')) || i + 1] = (t === 's' ? ortak[+v] ?? '' : t === 'inlineStr' ? metin(c) : t === 'str' ? v : t && t !== 'n' ? '' : sayi(v)).trim(); }); return h; });
    const say = []; for (const h of l) h.forEach((v, i) => { if (v && adrMi(v)) say[i] = (say[i] || 0) + 1; }); const en = Math.max(0, ...say.filter(Boolean)); if (!en) continue; const a = say.indexOf(en);
    const dolu = l.filter(h => h.some(Boolean)), ilk = dolu.findIndex(h => adrMi(h[a] || '')), veri = dolu.slice(ilk), rakam = i => veri.filter(h => /^[\d.,\s]+$/.test(h[i] || '') && /\d/.test(h[i])).length, son = Math.max(...veri.map(h => h.length));
    const baslik = dolu[ilk - 1] || []; let m = 0; for (let i = 1; i < son; i++) if (i !== a && /miktar|adet|tutar|amount|quantity/i.test(baslik[i] || '') && rakam(i)) { m = i; break; } for (let i = a + 1; !m && i < son; i++) if (rakam(i) * 2 > veri.length) m = i; for (let i = a - 1; !m && i > 0; i--) if (rakam(i) * 2 > veri.length) m = i;
    return veri.filter(h => h[a] || h[m]).map(h => m ? `${h[a] || '?'}, ${h[m] || ''}` : h[a]).join('\n');
  }
  throw hata('Excel dosyasında cüzdan adresi bulunamadı. Bir sütunda adresler, yanındaki sütunda miktarlar olmalı.');
}

/* ---------- kayıt ---------- */
const YER = 'tp-toplu', KYER = 'tp-toplu-kontrat', json = (k, b) => { try { return JSON.parse(localStorage.getItem(k)) ?? b; } catch { return b; } };
const liste = () => { const l = json(YER, []); return Array.isArray(l) ? l : []; };
const kaydet = k => { try { const l = liste(), n = l.findIndex(x => x.no === k.no); if (n < 0) l.unshift(k); else l[n] = k; localStorage.setItem(YER, JSON.stringify(l)); return true; } catch { return false; } };
const biten = k => k.partiler.filter(p => p.durum === 'tamam'), kisiSay = l => l.reduce((t, p) => t + p.l.length, 0), kalan = k => k.partiler.filter(p => p.durum !== 'tamam');
const kontratYaz = (ag, kim, v) => { try { const f = json(KYER, {}); if (v) f[ag + kim] = v; else delete f[ag + kim]; localStorage.setItem(KYER, JSON.stringify(f)); } catch { } };

/* ---------- kontrol: göndermeden önce ---------- */
const cuzYaz = () => { const A = agBul(acikAg); $('cuY').textContent = bagli && A ? 'Bağlı: ' + kisa(goster(A, bagli)) : 'Cüzdan bağlı değil.'; $('cuB').hidden = !!bagli; $('cuD').hidden = !A || !!A.tron || !!A.sol || evmSayi() < 2; };
async function baglan(A) { yaz('Cüzdanında bağlantıyı onayla...'); const c = A.sol ? await solBagla() : await bagla(A); if (c.adr !== bagli) { bagli = c.adr; cuzYaz(); } yaz(''); return c; }
function ozetKapat() { plan = null; $('oz').hidden = true; $('oz').replaceChildren(); $('hz').hidden = false; }
async function kontrol() {
  const ag = acikAg, A = agBul(ag); ozetKapat(); const ham = $('to').value === 'elle' ? $('ea').value.trim() : $('to').value, token = adresCoz(A, ham); if (!token) throw hata(`Token adresi geçerli bir ${A.ad} adresi değil.`);
  const c = await baglan(A); yaz('Token ve liste kontrol ediliyor...'); const t = await (A.sol ? solOku : evmOku)(ag, A, c, token), { ad, hane, bakiye } = t;
  const l = listeOku(A, hane, { [token]: 'bu, tokenın kendi adresi. Oraya giden token kaybolur.', [c.adr]: 'bu, gönderen cüzdanın kendisi.' }), toplam = l.reduce((x, y) => x + y[1], 0n);
  if (toplam > bakiye) throw hata(t.dagilmis || `Bakiyen yetmiyor. Listenin toplamı ${guzel(toplam, hane)} ${ad}, sende ${guzel(bakiye, hane)} ${ad} var.`);
  const n = PARTI(A), partiler = []; for (let i = 0; i < l.length; i += n) partiler.push({ id: E.hexlify(crypto.getRandomValues(new Uint8Array(32))), l: l.slice(i, i + n).map(([a, v]) => [a, String(v)]), durum: 'sirada' });
  const u = await (A.sol ? solUcret : evmTahmin)(ag, A, c, t, l, partiler);
  if (u.para < u.ucret) throw hata(`Ağ ücreti için yaklaşık ${sayiYaz(u.ucret, HANE(A))} ${A.para} gerekli, sende ${sayiYaz(u.para, HANE(A))} ${A.para} var. Hiçbir şey gönderilmedi.`);
  plan = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, token, sembol: ad, hane, kimden: c.adr, toplam: String(toplam), ...(A.sol ? { prog: t.prog, kaynak: t.kaynak } : {}), ...(t.kendi ? { kendi: 1 } : {}), partiler }; yaz('');
  const p = (a, b, m) => el('p', {}, el('b', { textContent: a + ' ' }), el('span', { className: m ? 'm' : '', textContent: b })), gn = el('button', { type: 'button', className: 'ana', textContent: 'Gönderimi başlat' }), vz = el('button', { type: 'button', textContent: 'Vazgeç' });
  gn.onclick = () => calis(async () => { const k = plan; if (!k || seciliAg() !== k.ag) { ozetKapat(); throw hata('Ağ değişti. Yeniden kontrol et.'); } if (!kaydet(k)) throw hata('Tarayıcının kayıt alanı dolu ya da kapalı, gönderim takip edilemez. Eski kayıtları listeden kaldırıp yeniden dene. Hiçbir şey gönderilmedi.'); ozetKapat(); ciz(); await surdur(k); }); vz.onclick = () => { ozetKapat(); yaz(''); };
  $('oz').replaceChildren(p(A.test ? 'Deneme ağı:' : 'GERÇEK AĞ:', A.ad), p('Token:', `${ad} · ${goster(A, token)}`, 1), p('Alıcı sayısı:', l.length.toLocaleString('tr-TR')), p('Toplam gidecek:', `${guzel(toplam, hane)} ${ad}`), p('Sende kalacak:', `${guzel(bakiye - toplam, hane)} ${ad}`),
    p('Cüzdan onayı:', u.onay), p('Ağ ücreti:', `yaklaşık en çok ${sayiYaz(u.ucret, HANE(A))} ${A.para}`), ...(u.not || []).map(x => el('p', {}, el('b', { textContent: x }))),
    el('details', {}, el('summary', { textContent: 'Listeyi gör' }), el('div', { className: 'm', style: 'max-height:220px;overflow:auto;white-space:pre-wrap', textContent: l.map(([a, v]) => `${goster(A, a)}  ${guzel(v, hane)}`).join('\n') })),
    el('p', { className: 's', textContent: `${A.sol || t.kendi ? '' : 'Token izni yalnızca bu toplam kadardır. '}Yarıda kalırsa aşağıdaki listeden "Devam et" ile sürdürürsün, tokenı alan kişiye ikinci kez gitmez.` }), gn, el('div', { className: 'r' }, vz));
  $('oz').hidden = false; $('hz').hidden = true;
}
async function evmOku(ag, A, c, token) {
  const [s, h, bakiye] = await Promise.all([oku(A, token, 'symbol'), oku(A, token, 'decimals'), oku(A, token, 'balanceOf', c.adr)]); // Kolaylıklar eklenmiş token toplu gönderimi kendi yapar: ayrı kontrat ve izin gerekmez
  let kendi = 0; try { kendi = Number(await oku(A, token, 'kolaySurum')) === 1 ? 1 : 0; } catch { }
  return { ad: String(s).slice(0, 16), hane: Number(h), bakiye, kendi };
}
// Yaklaşık ücret: kesin tutar her adımda ağda denenip ayrıca söylenir
async function evmTahmin(ag, A, c, t, l, partiler) {
  const var_ = t.kendi || json(KYER, {})[ag + c.adr], is_ = BigInt((var_ ? 0 : 750000) + 60000 + partiler.length * 80000 + l.length * 36000), birim = A.tron ? BigInt((await istek(A, '/wallet/getchainparameters', {})).chainParameter.find(x => x.key === 'getEnergyFee')?.value || 100) : (await evmUcret(A)).tavan;
  const en = A.tron ? await enerji(A, c.adr) : 0n, ucret = (is_ > en ? is_ - en : 0n) * birim + (A.tron ? BigInt(l.length * 64 + partiler.length * 900 + 4000) * 1000n : 0n), para = A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: hex41(c.adr) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', c.adr, 'latest'));
  return { ucret, para, onay: t.kendi ? `${partiler.length} (bu token toplu gönderimi kendi yapıyor, izin ve ayrı kontrat gerekmez)` : `yaklaşık ${partiler.length + 1 + (var_ ? 0 : 1)} (${var_ ? '' : 'bir kereye mahsus kontrat kurulumu, '}token izni, ${partiler.length} parti gönderim)` };
}

/* ---------- Solana ---------- */
const ATAP = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', SISTEM = '1'.repeat(32), BUTCE = 'ComputeBudget111111111111111111111111111111', GRUP = 20, ONCELIK = 50000n, ISBIRIM = n => 60000 * n + 5000, b64 = b => { let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t); };
// Herkese açık sunucu sık soruda "429" verir: biraz bekleyip yeniden sorulur
const srpc = async (ag, ...p) => { for (let n = 0; ; n++) try { return await solRpc(ag, ...p); } catch (e) { if (n > 3 || (e.rpc && !/429|too many|rate/i.test(e.message))) throw e; await bek(1500 * (n + 1)); } };
async function solBagla() { const w = solCuzdan(); if (!w.publicKey) await w.connect(); const adr = w.publicKey?.toString(); if (!adr) throw hata('Cüzdan hesap vermedi. Kilidini açıp yeniden dene.'); return { adr, w }; }
const pk = a => new window.tpSol.PublicKey(a), ataBul = (kim, mint, prog) => window.tpSol.PublicKey.findProgramAddressSync([pk(kim).toBytes(), pk(prog).toBytes(), pk(mint).toBytes()], pk(ATAP))[0].toString();
async function solOku(ag, A, c, token) {
  const m = (await srpc(ag, 'getAccountInfo', token, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value, b = m?.data?.parsed; if (!m || !PROG.includes(m.owner) || b?.type !== 'mint') throw hata(`Bu adreste ${A.ad} ağında token yok.`);
  const ek = x => (b.info.extensions || []).find(y => y.extension === x)?.state;
  if ((b.info.extensions || []).some(y => y.extension === 'nonTransferable')) throw hata('Bu token transfer edilemez türde kurulmuş, toplu gönderilemez.');
  if (ek('transferHook')?.programId) throw hata('Bu tokenda özel transfer kuralı (hook) var. Toplu gönderim bunu desteklemiyor, tek tek gönder.');
  if (ek('pausableConfig')?.paused) throw hata('Bu token şu an durdurulmuş. Önce transferleri aç.');
  const h = (await srpc(ag, 'getTokenAccountsByOwner', c.adr, { mint: token }, { encoding: 'jsonParsed', commitment: 'confirmed' })).value.map(x => ({ adr: x.pubkey, i: x.account.data.parsed.info })).filter(x => x.i.state !== 'frozen').map(x => ({ adr: x.adr, v: BigInt(x.i.tokenAmount.amount) })).sort((x, y) => (x.v < y.v ? 1 : -1));
  const kayit = uretilenler(ag).find(x => x[0] === token)?.[1], tf = ek('transferFeeConfig'), bps = Math.max(tf?.newerTransferFee?.transferFeeBasisPoints || 0, tf?.olderTransferFee?.transferFeeBasisPoints || 0);
  return { token, ad: String(ek('tokenMetadata')?.symbol || kayit || 'token').slice(0, 16), hane: b.info.decimals, bakiye: h[0]?.v || 0n, prog: m.owner, kaynak: h[0]?.adr || '', bps, ...(h.length > 1 ? { dagilmis: 'Tokenın birden çok hesaba dağılmış ya da yetmiyor. Listeyi küçült ya da önce tokenı kendi cüzdanında tek hesapta topla.' } : {}) };
}
async function solHesaplar(ag, l) { const s = []; for (let i = 0; i < l.length; i += 100) s.push(...(await srpc(ag, 'getMultipleAccounts', l.slice(i, i + 100), { encoding: 'base64', dataSlice: { offset: 0, length: 0 }, commitment: 'confirmed' })).value); return s; }
async function solUcret(ag, A, c, t, l, partiler) {
  const sahip = await solHesaplar(ag, l.map(x => x[0])), kotu = l.filter((x, i) => sahip[i] && sahip[i].owner !== SISTEM);
  if (kotu.length) throw hata(['Şu adresler cüzdan değil (token hesabı ya da program olabilir). Alıcının cüzdan adresini yaz. Hiçbir şey gönderilmedi.', ...kotu.slice(0, 8).map(x => x[0])].join('\n'));
  const yeni = (await solHesaplar(ag, l.map(x => ataBul(x[0], t.token, t.prog)))).filter(x => !x).length;
  const [kira, para] = await Promise.all([srpc(ag, 'getMinimumBalanceForRentExemption', t.prog === PROG[0] ? 165 : 190), srpc(ag, 'getBalance', c.adr, { commitment: 'confirmed' })]);
  const ucret = BigInt(yeni) * BigInt(kira) + partiler.reduce((x, p) => x + 5000n + BigInt(ISBIRIM(p.l.length)) * ONCELIK / 1000000n, 0n) + 1000000n;
  const toplu = typeof c.w.signAllTransactions === 'function', n = toplu ? Math.ceil(partiler.length / GRUP) : partiler.length;
  return { ucret, para: BigInt(para.value), onay: `${n} (${partiler.length} işlem${toplu ? `, her onayda en çok ${GRUP}` : ''})`, not: [...(yeni ? [`${yeni.toLocaleString('tr-TR')} kişi bu tokenı ilk kez alacak. Onların hesap ücreti (kişi başı yaklaşık ${sayiYaz(BigInt(kira), 9)} SOL) yukarıdaki tutara dahil.`] : []), ...(t.bps ? [`Dikkat: bu tokenda %${(t.bps / 100).toLocaleString('tr-TR')} transfer vergisi var. Alıcılara yazdığından o kadar eksik gider.`] : [])] };
}
function solIslem(k, p, blok) {
  const { Transaction, TransactionInstruction } = window.tpSol, ben = pk(k.kimden), t = new Transaction({ feePayer: ben, recentBlockhash: blok }), ix = (prog, data, keys) => t.add(new TransactionInstruction({ programId: pk(prog), data: Uint8Array.from(data), keys: keys.map(([a, w, g]) => ({ pubkey: pk(a), isSigner: !!g, isWritable: !!w })) }));
  const sayi = (n, b) => Array.from({ length: b }, (_, i) => Number(BigInt(n) >> BigInt(8 * i) & 255n));
  ix(BUTCE, [2, ...sayi(ISBIRIM(p.l.length), 4)], []); ix(BUTCE, [3, ...sayi(ONCELIK, 8)], []);
  for (const [a, v] of p.l) { const ata = ataBul(a, k.token, k.prog); ix(ATAP, [1], [[k.kimden, 1, 1], [ata, 1], [a], [k.token], [SISTEM], [k.prog]]); ix(k.prog, [12, ...sayi(v, 8), k.hane], [[k.kaynak, 1], [k.token], [ata, 1], [k.kimden, 0, 1]]); }
  return t;
}
const solNeden = r => ((r.logs || []).filter(x => /error|insufficient|failed|frozen/i.test(x)).slice(-1)[0] || JSON.stringify(r.err || '')).slice(0, 160);
// İşlem ağda yok görünüyor. Yeni gönderildiyse ve süresi dolduysa kesindir; eski işlemi sunucu unutmuş olabilir, o zaman hesabın geçmişine bakılır
async function solGecmis(k, p) {
  if (Date.now() - (p.t || 0) < 600000) return 'olmadi';
  const l = await srpc(k.ag, 'getSignaturesForAddress', k.kaynak, { limit: 1000, commitment: 'confirmed' }), x = l.find(y => y.signature === p.hash); if (x) return x.err ? 'olmadi' : 'tamam';
  return l.some(y => y.blockTime && y.blockTime * 1000 < p.t - 60000) ? 'olmadi' : null;
}
async function solBekle(k, l, ham) {
  const acik = () => l.filter(p => p.durum === 'bekliyor');
  const bak = async () => { const a = acik(); if (!a.length) return; const s = (await srpc(k.ag, 'getSignatureStatuses', a.map(p => p.hash), { searchTransactionHistory: true })).value; a.forEach((p, i) => { if (s[i]?.err) p.durum = 'olmadi'; else if (/^(confirmed|finalized)$/.test(s[i]?.confirmationStatus || '')) p.durum = 'tamam'; }); return s; };
  for (let n = 0; n < 120 && acik().length; n++) {
    try {
      await bak(); kaydet(k); ciz(); if (!acik().length) break;
      const y = await srpc(k.ag, 'getBlockHeight', { commitment: 'finalized' }), bitmis = acik().filter(p => y > p.son + 20);
      if (bitmis.length) { await bak(); const a = acik().filter(p => bitmis.includes(p)); for (const p of a) { const r = await solGecmis(k, p); if (!r) throw hata(`Eski bir işlemin sonucu ağdan kesin okunamadı. Çift gönderim olmasın diye durduruldu. "İşlem ${k.partiler.indexOf(p) + 1}" bağlantısını aç: orada görünüyorsa o kişilere gitmiştir.`); p.durum = r; } kaydet(k); }
      else if (ham && n % 5 === 4) for (const p of acik()) if (ham.get(p)) await solRpc(k.ag, 'sendTransaction', ham.get(p), { encoding: 'base64', skipPreflight: true, maxRetries: 0 }).catch(() => {});
    } catch (e) { if (e?.bizim && !e.ag) throw e; }
    if (acik().length) await bek(2000);
  }
}
async function solSurdur(k, A, c) {
  const eski = kalan(k).filter(p => p.durum === 'bekliyor' && p.hash); if (eski.length) { yaz('Önceki işlemlerin sonucu okunuyor...'); await solBekle(k, eski); if (eski.some(p => p.durum === 'bekliyor')) throw hata('Önceki işlemlerin sonucu henüz belli değil. Biraz sonra "Devam et" de.'); }
  while (kalan(k).length) {
    const l = kalan(k).slice(0, typeof c.w.signAllTransactions === 'function' ? GRUP : 1), bas = k.partiler.length - kalan(k).length, adi = `${bas + 1}${l.length > 1 ? '-' + (bas + l.length) : ''}/${k.partiler.length}. işlem, ${kisiSay(l)} kişi`;
    const top = kalan(k).reduce((t, p) => t + p.l.reduce((s, x) => s + BigInt(x[1]), 0n), 0n), bk = BigInt((await srpc(k.ag, 'getTokenAccountBalance', k.kaynak, { commitment: 'confirmed' })).value.amount); if (bk < top) throw hata(`Bakiyen yetmiyor. Kalan kişiler için ${guzel(top, k.hane)} ${k.sembol} gerekli, sende ${guzel(bk, k.hane)} ${k.sembol} var.`);
    yaz(`${adi}: ağda deneniyor...`); let b = (await srpc(k.ag, 'getLatestBlockhash', { commitment: 'confirmed' })).value; const d = solDuz(solIslem(k, l[0], b.blockhash)); if (d.length > 1232) throw hata('İşlem Solana sınırına sığmadı. Hiçbir şey gönderilmedi.');
    const r = (await srpc(k.ag, 'simulateTransaction', b64(d), { encoding: 'base64', sigVerify: false, commitment: 'confirmed' })).value; if (r.err) throw hata('Ağ gönderimi kabul etmiyor, bu adım yapılmadı. Neden: ' + solNeden(r));
    if (c.w.publicKey?.toString() !== k.kimden) throw hata('Cüzdandaki hesap değişti. Gönderimi başlatan hesabı seçip "Devam et" de.');
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${adi}. Bir dakika içinde onayla, yoksa süresi dolar.`); b = (await srpc(k.ag, 'getLatestBlockhash', { commitment: 'confirmed' })).value;
    const t = l.map(p => solIslem(k, p, b.blockhash)), im = l.length > 1 ? await c.w.signAllTransactions(t) : [await c.w.signTransaction(t[0])], ham = new Map(); if (im?.length !== l.length) throw hata('Cüzdan bütün işlemleri imzalamadı. Hiçbir şey gönderilmedi.');
    l.forEach((p, i) => { const h = im[i].serialize(); ham.set(p, b64(h)); Object.assign(p, { hash: E.encodeBase58(h.slice(1, 65)), son: b.lastValidBlockHeight, t: Date.now(), durum: 'bekliyor' }); });
    if (new Set(l.map(p => p.hash)).size !== l.length || !kaydet(k)) { for (const p of l) { p.durum = 'sirada'; delete p.hash; } throw hata('Gönderim kaydı tutulamadı. Eski kayıtları listeden kaldırıp yeniden dene. Bu adım yapılmadı.'); }
    ciz(); yaz(`${adi}: ağa gönderiliyor...`); let neden = '';
    for (const p of l) { await solRpc(k.ag, 'sendTransaction', ham.get(p), { encoding: 'base64', preflightCommitment: 'confirmed', maxRetries: 3 }).catch(e => { neden ||= String(e.message || '').slice(0, 160); }); await bek(80); }
    yaz(`${adi}: gönderildi, ağın onayı bekleniyor...`); await solBekle(k, l, ham); const ol = l.filter(p => p.durum === 'olmadi').length;
    if (l.some(p => p.durum === 'bekliyor')) throw hata('Bazı işlemlerin sonucu henüz belli değil. Biraz sonra "Devam et" de, kaldığı yerden bakar.');
    if (ol) throw hata(`${ol} işlem ağda geçmedi, onlardaki kişilere token gitmedi. "Devam et" ile yalnızca onlara yeniden gönderilir.${neden ? ' Neden: ' + neden : ''}`);
  }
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
async function surdur(k0) {
  // Aynı gönderim iki sekmede birden yürütülmez; kayıt en güncel haliyle okunur
  const is_ = async kilit => { if (!kilit) throw hata('Bu gönderim başka bir sekmede sürüyor. O sekmeyi bekle ya da kapat.'); await yurut(liste().find(x => x.no === k0.no) || k0); };
  return navigator.locks ? navigator.locks.request('tp-toplu-' + k0.no, { ifAvailable: true }, is_) : is_(true);
}
const bittiYaz = k => { ciz(); yaz([el('b', { textContent: `Tamamlandı: ${kisiSay(k.partiler).toLocaleString('tr-TR')} kişiye ${guzel(BigInt(k.toplam), k.hane)} ${k.sembol} gönderildi.` }), el('div', { className: 'r' }, raporDugme(k))]); };
async function yurut(k) {
  const A = agBul(k.ag); if (seciliAg() !== k.ag) throw hata(`Önce yukarıdan ${A.ad} ağını seç.`); await yukle(); const c = await baglan(A);
  if (c.adr !== k.kimden) throw hata(`Bu gönderimi başlatan cüzdan ${kisa(goster(A, k.kimden))}. Cüzdanda o hesabı seçip yeniden dene.`);
  if (A.sol) { await solSurdur(k, A, c); bittiYaz(k); return; }
  if (k.kontrat) { await sonuclari(k, A); } const adr = k.kendi ? k.token : await kontratHazir(k, A, c);
  if (k.kontrat !== adr) { if (biten(k).length || k.partiler.some(p => p.hash)) throw hata('Bu gönderimin kontratı değişmiş görünüyor. Çift gönderim olmasın diye durduruldu.'); k.kontrat = adr; kaydet(k); }
  const gerek = () => kalan(k).reduce((t, p) => t + p.l.reduce((s, x) => s + BigInt(x[1]), 0n), 0n);
  if (kalan(k).length) {
    const bak = await oku(A, k.token, 'balanceOf', c.adr); if (bak < gerek()) throw hata(`Bakiyen yetmiyor. Kalan kişiler için ${guzel(gerek(), k.hane)} ${k.sembol} gerekli, sende ${guzel(bak, k.hane)} ${k.sembol} var.`);
    if (!k.kendi) await izinVer(A, c, k.token, adr, gerek(), k.sembol, yaz, 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Token gönderilmedi, listeden "Devam et" ile sürdür.');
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
  bittiYaz(k);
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
const islemAdr = (A, h) => A.sol ? `https://explorer.solana.com/tx/${h}${A.ek}` : A.ex + (A.tron ? '/transaction/' : '/tx/') + h;
const raporDugme = k => { const b = el('button', { type: 'button', textContent: 'Raporu indir (Excel/CSV)' }); b.onclick = () => {
  const A = agBul(k.ag), s = ['Adres;Miktar;Sembol;Durum;İşlem', ...k.partiler.flatMap(p => p.l.map(([a, v]) => [goster(A, a), duz(BigInt(v), k.hane), '"' + k.sembol.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&") + '"', p.durum === 'tamam' ? 'Gönderildi' : p.durum === 'bekliyor' ? 'Sonucu bekleniyor' : 'Gönderilmedi', p.durum === 'tamam' && p.hash ? islemAdr(A, p.hash) : ''].join(';')))].join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob(['\uFEFF' + s], { type: 'text/csv' })), download: `toplu-gonderim-${k.sembol.replace(/[^\w-]/g, '_')}-${new Date(parseInt(k.no)).toISOString().slice(0, 10)}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}; return b; };
function ciz() {
  const l = liste().filter(k => agBul(k.ag)); $('gk').hidden = !l.length || !E; if (!E) return;
  $('g').replaceChildren(...l.map(k => {
    const A = agBul(k.ag), b = biten(k), bitti = b.length === k.partiler.length, r = el('div', { className: 'r' }), dv = el('button', { type: 'button', textContent: 'Devam et' }), sl = el('button', { type: 'button', textContent: 'Listeden kaldır' });
    dv.onclick = () => calis(() => surdur(k)); let emin = bitti; sl.onclick = () => { if (mesgul) return; if (!emin) { emin = true; sl.textContent = 'Emin misin? Kalanlar unutulur'; return; } try { localStorage.setItem(YER, JSON.stringify(liste().filter(x => x.no !== k.no))); } catch { } ciz(); };
    r.append(...(bitti ? [] : [dv]), raporDugme(k), ...k.partiler.filter(p => p.hash && p.durum !== 'sirada').slice(-3).map(p => disBag(`İşlem ${k.partiler.indexOf(p) + 1}`, islemAdr(A, p.hash))), sl); for (const x of r.querySelectorAll('button')) x.disabled = mesgul;
    return el('div', { className: 't' }, el('b', { textContent: `${guzel(BigInt(k.toplam), k.hane)} ${k.sembol}` }), el('div', { className: 's', textContent: `${A.ad}, ${new Date(parseInt(k.no)).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}` }), el('div', { textContent: `${kisiSay(b)} / ${kisiSay(k.partiler)} kişiye gönderildi.${bitti ? '' : ' Yarım kaldı.'}` }), r);
  }));
}
const calis = async f => { if (mesgul) return; kilitle(true); try { await yukle(); await f(); } catch (e) { hataYaz(e); } kilitle(false); ciz(); };
$('d').style.whiteSpace = 'pre-line';
$('f').onsubmit = e => { e.preventDefault(); calis(kontrol); };
$('cuB').onclick = () => calis(() => baglan(agBul(acikAg))); $('cuD').onclick = () => calis(async () => { await evmSec(); bagli = ''; ozetKapat(); await baglan(agBul(acikAg)); });
$('to').onchange = () => { $('el').hidden = $('to').value !== 'elle'; ozetKapat(); }; for (const i of ['ea', 'es', 'li']) $(i).oninput = () => { ozetKapat(); listeSay(); }; $('tk').onchange = ozetKapat;
$('dsB').onclick = () => $('ds').click();
$('ds').onchange = async () => { const d = $('ds').files[0]; $('ds').value = ''; if (!d) return; if (d.size > 5242880) { yaz('Dosya çok büyük, en çok 5 MB olabilir.', 1); return; } let s;
  try { const b = new Uint8Array(await d.arrayBuffer()); s = b[0] === 0x50 && b[1] === 0x4b ? await excelOku(b) : new TextDecoder().decode(b); if (/\0/.test(s) || (b[0] === 0xd0 && b[1] === 0xcf)) throw 0; } catch (e) { yaz(e?.bizim ? e.message : 'Bu dosya okunamıyor. Excel\'de "Farklı kaydet" ile .xlsx ya da CSV olarak kaydedip yeniden seç.', 1); return; }
  $('li').value = s; ozetKapat(); listeSay(); yaz(''); };

/* ---------- ekran ve menü ---------- */
document.head.append(el('style', { textContent: 'nav[data-toplu] a:not(#topluNav){background:transparent!important;color:inherit!important}' }));
function agYaz() {
  const A = agBul(acikAg); bagli = ''; ozetKapat(); yaz(''); cuzYaz(); $('b').textContent = `Toplu Gönderim · ${A.ad}`; $('gercek').textContent = A.test ? 'Deneme ağı' : 'Gerçek ağ'; $('gercek').className = A.test ? 't' : '';
  $('ea').value = ''; $('ea').placeholder = A.sol ? 'Token (mint) adresi' : A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres'; $('li').placeholder = (A.sol ? ['Cüzdan1, 1000', 'Cüzdan2, 2500'] : A.tron ? ['T...adres1, 1000', 'T...adres2, 2500'] : ['0x...adres1, 1000', '0x...adres2, 2500']).join('\n');
  const l = uretilenler(acikAg); $('to').replaceChildren(...l.map(([a, s]) => new Option(`${s || 'Token'} · ${kisa(a)}`, a)), new Option('Başka token (adres yaz)', 'elle')); $('el').hidden = !!l.length; ciz();
}
const goz = a => { if (!a && kutu.hidden) return; kutu.hidden = !a; ana.style.display = a ? 'none' : ''; document.querySelector('nav')?.toggleAttribute('data-toplu', a); const b = document.getElementById('topluNav'); if (b) b.style.cssText = a ? 'background:#0b1f4b;color:#fff' : ''; };
const ac = async () => { goz(true); try { await yukle(); } catch (e) { hataYaz(e); return; } if (acikAg) agYaz(); };
const seciliAg = () => agAnahtar() || (SOL[net.value] ? net.value : '');
const esitle = () => {
  const n = document.querySelector('nav'), ag = seciliAg(); let b = document.getElementById('topluNav'); if (!n) return;
  if (!ag) { b?.remove(); if (!mesgul) acikAg = ''; goz(false); return; }
  if (!b) { const t = agAnahtar() ? document.getElementById('transferNav') : n.querySelector('a[href="#tokenler"]'); if (!t) return; b = el('a', { id: 'topluNav', href: '#toplu', textContent: 'Toplu Gönderim' }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); ac(); }; t.after(b); if (!kutu.hidden) goz(true); }
  if (ag !== acikAg && !mesgul) { acikAg = ag; if (!kutu.hidden && E) agYaz(); } else if (!kutu.hidden) cuzYaz();
};
net.addEventListener('change', () => setTimeout(esitle, 0)); setInterval(esitle, 400); esitle();
// Sahip listesinden gelen kişiler: liste yazılır, gönderim kullanıcının "Listeyi kontrol et" demesini bekler
const doldur = async (token, l) => {
  if (mesgul) return; window.tpTransfer?.kapat(); await ac(); $('to').value = [...$('to').options].some(o => o.value === token) ? token : 'elle'; $('el').hidden = $('to').value !== 'elle'; if ($('to').value === 'elle') $('ea').value = token;
  $('es').value = ''; $('tk').checked = false; $('li').value = l.map(([a, v]) => `${a} ${/^\d{1,3}[.,]\d{3}$/.test(v) ? v + '0' : v}`).join('\n'); listeSay(); ozetKapat(); yaz(`${l.length.toLocaleString('tr-TR')} kişi sahip listesinden geldi. Hiçbir şey gönderilmedi. Tokenı ve miktarları kontrol edip devam et.`);
};
window.tpToplu = { doldur, kapat: () => goz(false) };
})();
