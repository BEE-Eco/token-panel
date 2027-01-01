/* Otomatik kaynak doğrulama: panelde üretilen bütün tokenlar, eskiler dahil. kolay-uret.js'ten sonra yüklenir, cüzdan ya da onay istemez.
   Ethereum, Base, BNB: Sourcify (anahtarsız) ve Etherscan/BaseScan/BscScan (kullanıcının ücretsiz Etherscan anahtarıyla, tek anahtar hepsine yeter).
   Tron: TronScan doğrulamada CAPTCHA istediği için kendiliğinden gönderilemez; dosya ve ayarlar hazır verilir, sonuç TronScan'den okunur. */
(() => {
const T = window.tpKolay; if (!T || window.tpDogrula) return;
const { AG, bek, hata, istek, rpc, goster, tCoz, disBag, kaynakBul, uretilenler, satirlar, indir, TSAPI } = T;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const SF = 'https://sourcify.dev/server/v2/', ES = 'https://api.etherscan.io/v2/api';
const esAd = ag => /^bsc/.test(ag) ? 'BscScan' : /^base/.test(ag) ? 'BaseScan' : 'Etherscan';
let E, calisiyor = false, yeniden = false;

/* ---------- kayıt ---------- */
// sf, es: 1 doğrulandı. guid: Etherscan'e gönderildi, sonucu bekleniyor. ts: TronScan durumu. yok: kontrat panelin kaynağı değil. n, z: deneme sayısı ve son deneme
const YER = 'tp-dogrula', oku = () => { try { const o = JSON.parse(localStorage.getItem(YER)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const anah = (ag, adr) => ag + '|' + (AG[ag].tron ? adr : adr.toLowerCase()), al = (ag, adr) => oku()[anah(ag, adr)] || {};
const yaz = (ag, adr, d) => { try { const o = oku(), a = anah(ag, adr); o[a] = { ...o[a], ...d }; localStorage.setItem(YER, JSON.stringify(o)); } catch { } ciz(); };

/* ---------- Etherscan anahtarı: Pinata anahtarı gibi bu tarayıcıda şifreli ---------- */
const AYER = 'tp:etherscan', b64 = b => btoa(String.fromCharCode(...b)), c64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const anahVar = () => { try { return !!localStorage.getItem(AYER); } catch { return false; } };
async function anahOku() { try { const f = JSON.parse(localStorage.getItem(AYER)); return f ? new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c64(f.iv) }, window.__tpLocalKey, c64(f.ct))) : ''; } catch { return ''; } }
async function anahYaz(a) {
  if (!window.__tpLocalKey) throw hata('Anahtar saklanamadı. Sayfayı yenileyip panele yeniden gir.');
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, window.__tpLocalKey, new TextEncoder().encode(a))); localStorage.setItem(AYER, JSON.stringify({ iv: b64(iv), ct: b64(ct) }));
}

/* ---------- Ethereum, Base, BNB ---------- */
const json = async (u, o = {}) => { const y = await fetch(u, { signal: AbortSignal.timeout(30000), ...o }); let j = null; try { j = await y.json(); } catch { } return { kod: y.status, j }; };
// Panel kaydı: kuruluş işlemi ve kuruluş değerleri buradan gelir. Tek Kişilik'te hash havuzun işlemidir, tokenınki tokenHash'tir
function kayitBul(ag, adr) {
  for (const y of ['kolay-uret', 'tek-kisilik']) try { const k = (JSON.parse(localStorage.getItem(y)) || []).find(x => x?.ag === ag && x.adr?.toLowerCase() === adr.toLowerCase()); if (k) return { ...k, kurHash: y === 'kolay-uret' ? k.hash : k.tokenHash }; } catch { }
  return null;
}
async function sourcify(A, adr, s, hash) {
  const g = await json(`${SF}contract/${A.id}/${adr}`); if (g.kod === 200 && g.j?.match) return true;
  const y = await json(`${SF}verify/${A.id}/${adr}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stdJsonInput: s.J.girdi, compilerVersion: s.J.surum, contractIdentifier: s.tam, ...(hash ? { creationTransactionHash: hash } : {}) }) });
  if (y.kod === 409) return true; const no = y.j?.verificationId; if (!no) return false;
  for (let n = 0; n < 20; n++) { await bek(3000); const r = await json(SF + 'verify/' + no); if (r.j?.isJobCompleted) return !!r.j.contract?.match; } return false;
}
// Kuruluş değerleri zincirdeki işlemden alınır (isim sonradan değişmiş olabilir); işlem bilinmiyorsa kayıttan kurulur
async function kurulusDegeri(A, k, s) {
  const h = k?.kurHash && await rpc(A, 'eth_getTransactionByHash', k.kurHash), d = (h?.input || '').replace(/^0x/, ''); if (s.J.kod && d.startsWith(s.J.kod)) return d.slice(s.J.kod.length);
  if (!k?.f?.sahip) return ''; const f = k.f, ond = f.ondalik ?? f.dt, sahip = s.eski && k.fab ? k.fab : f.sahip;
  return E.AbiCoder.defaultAbiCoder().encode(['string', 'string', 'uint8', 'uint256', 'address', 'string', ...(f.kolay ? ['bool', 'bool', 'uint256'] : f.sureli ? ['string', 'string', 'uint256'] : f.mint ? ['bool'] : [])], [f.sureli?.ilkAd || f.ad, f.sureli?.ilkSembol || f.sembol, ond, f.birim || String(BigInt(f.arz) * 10n ** BigInt(ond)), sahip, f.bilgi || '', ...(f.kolay ? [!!f.deg, !!f.bilgiAcik, 10n ** 18n] : f.sureli ? [f.sureli.ad, f.sureli.sembol, f.sureli.sn] : f.mint ? [!!f.deg] : [])]).slice(2);
}
// { tamam } | { guid } | { neden }
const esCevap = r => { const m = String(r.j?.result ?? r.j?.message ?? 'HTTP ' + r.kod); return /already verified|pass - verified/i.test(m) ? { tamam: 1 } : /pending|in progress|queue/i.test(m) ? { bekle: 1 } : { neden: m.slice(0, 160) }; };
async function etherscan(ag, adr, s, key) {
  const A = AG[ag], d = al(ag, adr); let guid = d.guid;
  const bak = async tur => { for (let n = 0; n < tur; n++) { const c = esCevap(await json(`${ES}?chainid=${A.id}&module=contract&action=checkverifystatus&guid=${encodeURIComponent(guid)}&apikey=${encodeURIComponent(key)}`)); if (!c.bekle) return c; await bek(5000); } return { guid }; };
  if (guid) { const c = await bak(3); if (c.tamam || c.guid) return c; }
  const k = kayitBul(ag, adr), deger = await kurulusDegeri(A, k, s);
  for (let n = 0; n < 5; n++) {
    const r = await json(`${ES}?chainid=${A.id}&module=contract&action=verifysourcecode`, { method: 'POST', body: new URLSearchParams({ apikey: key, contractaddress: adr, sourceCode: JSON.stringify(s.J.girdi), codeformat: 'solidity-standard-json-input', contractname: s.tam, compilerversion: 'v' + s.J.surum, constructorArguments: deger, licenseType: '3' }) });
    if (String(r.j?.status) === '1' && r.j.result) { guid = r.j.result; yaz(ag, adr, { guid }); await bek(5000); return bak(12); }
    const c = esCevap(r); if (c.tamam || !/unable to locate|rate limit/i.test(c.neden || '')) return c; if (n < 4) await bek(15000);   // site yeni kontratı biraz geç görür
  }
  return { neden: 'Site kontratı henüz görmüyor.' };
}
async function evmBir(ag, adr, key) {
  const A = AG[ag], d = al(ag, adr), kod = await rpc(A, 'eth_getCode', adr, 'latest'); if (!kod || kod === '0x') return;
  const s = await kaynakBul(ag, kod);
  if (!s) { const g = await json(`${SF}contract/${A.id}/${adr}`); yaz(ag, adr, { yok: 1, ...(g.kod === 200 && g.j?.match ? { sf: 1 } : {}) }); return; }
  if (!d.sf) { const k = kayitBul(ag, adr); if (await sourcify(A, adr, s, k?.kurHash).catch(() => false)) yaz(ag, adr, { sf: 1 }); }
  if (!d.es && key) { const c = await etherscan(ag, adr, s, key); yaz(ag, adr, c.tamam ? { es: 1, guid: '', neden: '' } : c.guid ? { guid: c.guid, neden: '' } : { guid: '', neden: c.neden }); if (/invalid api key|missing/i.test(c.neden || '')) throw hata('Etherscan anahtarı kabul edilmedi. Yenisini gir.', { anahtar: true }); }
}

/* ---------- Tron ---------- */
const tronBir = async (ag, adr) => { const r = await json(`${TSAPI[ag]}/contract?contract=${adr}`), v = r.j?.data?.[0]?.verify_status; if (v !== undefined) yaz(ag, adr, { ts: Number(v) }); return Number(v) === 2; };
const izlenen = new Set();
async function tronHazirla(ag, adr, kap) {
  kap.textContent = 'Ağdan okunuyor...'; const c = await istek(AG[ag], '/wallet/getcontract', { value: '41' + tCoz(adr).slice(2) }), s = c.bytecode && await kaynakBul(ag, c.bytecode);
  if (!s) { yaz(ag, adr, { yok: 1 }); kap.textContent = 'Bu tokenın kontratı panelin şimdiki kaynağıyla kurulmamış, TronScan doğrulaması buradan yapılamaz.'; return; }
  indir(s.ad + '.sol', new Blob([s.J.tron.kaynak], { type: 'text/plain' })); let kop = false; try { await navigator.clipboard.writeText(adr); kop = true; } catch { }
  const p = (a, b) => el('p', { className: 's' }, el('b', { textContent: a + ' ' }), b);
  kap.replaceChildren(p('1.', `${s.ad}.sol indirildi${kop ? ', token adresi kopyalandı' : ''}. Doğrulama sayfasını aç ve adresi yapıştır.`), el('div', { className: 'r' }, disBag('Doğrulama sayfasını aç', AG[ag].ex + '/contracts/verify'), T.kopDugme('Adresi kopyala', adr)),
    p('2.', `Main Contract: ${s.ad}. Compiler: tron_v0.8.20. License: MIT. Optimization: Activated. Runs: 200. VM version: shanghai.`), p('3.', 'İndirilen dosyayı yükle (adını değiştirme), "Robot değilim" kutusunu işaretle ve Verify and Publish\'e bas.'), p('', 'Bu sayfa açık kalsın, doğrulanınca burada yazar.'));
  if (izlenen.has(adr)) return; izlenen.add(adr); for (let n = 0; n < 60; n++) { await bek(20000); if (await tronBir(ag, adr).catch(() => false)) break; } izlenen.delete(adr);
}

/* ---------- sıra: açılışta, yeni token kurulunca ve elle ---------- */
const bitti = (ag, d, key) => AG[ag].tron ? d.ts === 2 || d.yok : d.yok || (d.sf && (d.es || !key)), GUN = 86400000;
const zamani = d => !d.z || Date.now() - d.z > Math.min(120000 * 2 ** Math.min(d.n || 0, 12), GUN);
async function tara(hepsi) {
  if (calisiyor) { yeniden = true; return; } calisiyor = true;
  try {
    E = await T.ethers(); const key = await anahOku();
    if (hepsi) { const o = oku(); for (const a in o) { delete o[a].z; delete o[a].n; } localStorage.setItem(YER, JSON.stringify(o)); }
    for (const ag in AG) for (const [adr] of uretilenler(ag)) { if (flapMi(ag, adr)) continue;
      const d = al(ag, adr); if (bitti(ag, d, key) || !zamani(d)) continue;
      yaz(ag, adr, { z: Date.now(), n: (d.n || 0) + 1, sur: 1 });
      try { if (AG[ag].tron) await tronBir(ag, adr); else await evmBir(ag, adr, key); } catch (e) { if (e?.anahtar) { durumYaz(e.message, 1); yaz(ag, adr, { sur: 0 }); break; } }
      yaz(ag, adr, { sur: 0 });
    }
  } catch { }
  calisiyor = false; if (yeniden) { yeniden = false; return tara(); }
}

/* ---------- ekran ---------- */
function satirYaz(e, ag, adr) {
  if (!AG[ag] || !adr) return; const d = al(ag, adr), A = AG[ag], acik = calisiyor && d.sur;
  if (A.tron) {
    if (d.ts === 2) { if (e.dataset.tron !== '2') { e.dataset.tron = 2; e.textContent = '✓ TronScan\'de doğrulandı.'; } return; } if (d.yok) { e.textContent = 'TronScan doğrulaması bu token için panelden yapılamaz.'; return; }
    if (e.dataset.tron) return; e.dataset.tron = 1;
    const kap = el('div'), b = el('button', { type: 'button', textContent: 'TronScan\'de doğrula' }); b.onclick = async () => { b.disabled = true; try { await Promise.race([tronHazirla(ag, adr, kap), bek(8000)]); } catch (h) { kap.textContent = h?.bizim ? h.message : 'Hazırlanamadı, yeniden dene.'; } b.disabled = false; };
    e.replaceChildren('Kaynak kodu TronScan\'de henüz doğrulanmadı. ', b, kap); return;
  }
  const g = esAd(ag), l = []; if (d.sf) l.push('Sourcify'); if (d.es) l.push(g);
  const m = [l.length ? `✓ ${l.join(' ve ')} üzerinde doğrulandı.` : '', d.yok && !d.sf ? 'Bu tokenın kontratı panelin kaynağı değil, buradan doğrulanamaz.' : '', acik ? 'Kaynak kodu doğrulanıyor...' : '', !acik && !d.yok && !d.sf ? 'Kaynak kodu henüz doğrulanmadı, kendiliğinden yeniden denenecek.' : '',
    !d.yok && !d.es && !acik ? d.guid ? `${g} sonucu bekleniyor.` : d.neden ? `${g} kabul etmedi: ${d.neden}` : !anahVar() ? `${g} için Tokenlerim sayfasında Etherscan anahtarını bir kez gir.` : '' : ''].filter(Boolean).join(' '); if (e.textContent !== m) e.textContent = m;
}
// Flap'te oluşan tokenın kodu Flap'indir, panel doğrulamaz
const flapMi = (ag, adr) => { try { return JSON.parse(localStorage.getItem('flap-lansman') || '[]').some(x => x?.ag === ag && String(x.adr).toLowerCase() === String(adr).toLowerCase()); } catch { return false; } };
function ciz() { for (const x of satirlar) if (flapMi(x.ag, x.adr)) satirlar.delete(x); else if (x.e.isConnected) { x.gor = 1; satirYaz(x.e, x.ag, x.adr); } else if (x.gor) satirlar.delete(x); }
let durumEl; const durumYaz = (m, h) => { if (durumEl) { durumEl.textContent = m; durumEl.style.color = h ? '#c81e1e' : ''; } };
function kutu(ag) {
  const A = AG[ag], k = el('div', { className: 't' }, el('b', { textContent: 'Otomatik doğrulama' })); durumEl = el('p', { className: 's' }); durumEl.setAttribute('role', 'status');
  if (A.tron) { k.append(el('p', { className: 's', textContent: 'TronScan her doğrulamada "Robot değilim" kutusu istiyor, bu yüzden son adımı sen yaparsın. Tokenın altındaki "TronScan\'de doğrula" dosyayı ve ayarları hazırlar, sonucu panel takip eder.' })); return k; }
  const g = el('input', { id: 'esA', type: 'text', autocomplete: 'off', spellcheck: false }), form = el('div', {}, el('label', { htmlFor: 'esA', textContent: 'Etherscan API anahtarı' }), g), s = el('button', { type: 'button' }), sil = el('button', { type: 'button', textContent: 'Anahtarı sil' }), t = el('button', { type: 'button', textContent: 'Şimdi doğrula' });
  g.style.cssText = '-webkit-text-security:disc'; g.dataset.lpignore = 'true';
  const yenile = () => { const v = anahVar(); form.hidden = v; s.hidden = v; sil.hidden = !v; s.textContent = 'Anahtarı kaydet'; durumYaz(v ? 'Etherscan anahtarı kayıtlı. Yeni ve eski tokenların kendiliğinden doğrulanır.' : 'Sourcify anahtarsız çalışır. Etherscan, BaseScan ve BscScan için bir kez ücretsiz anahtar gir, hepsine yeter.'); };
  s.onclick = async () => { const a = g.value.trim(); if (!/^[A-Za-z0-9]{30,40}$/.test(a)) { durumYaz('Bu bir Etherscan API anahtarı değil. Harf ve rakamdan oluşan 34 karakterlik anahtarı kopyala.', 1); g.focus(); return; } try { await anahYaz(a); g.value = ''; yenile(); tara(true); } catch (e) { durumYaz(e.message, 1); } };
  sil.onclick = () => { localStorage.removeItem(AYER); yenile(); ciz(); }; t.onclick = () => { durumYaz('Doğrulanıyor, sonuç her tokenın altında yazar.'); tara(true); };
  yenile(); k.append(durumEl, form, el('div', { className: 'r' }, s, sil, t, disBag('Ücretsiz anahtar al', 'https://etherscan.io/apidashboard'))); return k;
}
window.tpDogrula = { tara, kutu, ciz };
addEventListener('tp-liste', () => setTimeout(ciz, 500)); setInterval(ciz, 1500); setTimeout(tara, 4000); setInterval(tara, 300000);
})();
