/* İsim değiştirme. Ethereum, Base, BNB, Tron: "İsim sonradan değiştirilebilsin" seçilerek kurulan tokenlar (IsimliToken, isim-kontrat.json).
   Solana: tokenın isim kaydı (Metaplex ya da Token-2022) kilitli değilse, o kaydın yetkili cüzdanı değiştirir.
   Pencere biçimi ve Solana bağlantısı yak.js'inkidir. Özel anahtar istemez; işlem yalnızca yetkili cüzdandan gider. */
(() => {
const T = window.tpKolay; if (!T || window.tpIsim) return;
const { AG, tCoz, bek, hata, istek, rpc, bagla, tronBul, evmUcret, enerji, sayiYaz, byt, goster, disBag, isimKaydet } = T;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
let E, I, acik = null, mesgul = false;
const agBul = ag => AG[ag] || window.tpYak?.SOL[ag];

/* ---------- kayıt: sonucu belli olmayan işlem ikinci kez gönderilmesin ---------- */
const YER = 'tp-isim', liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { try { localStorage.setItem(YER, JSON.stringify([k, ...liste().filter(x => x.no !== k.no)].slice(0, 50))); } catch { } };
const islemBag = k => { const A = agBul(k.ag); return disBag('İşlemi aç', A.sol ? `https://explorer.solana.com/tx/${k.hash}${A.ek}` : A.ex + (A.tron ? '/transaction/' : '/tx/') + k.hash); };

/* ---------- zamanlanan isimler ---------- */
// Solana'da ve "isim sonradan değiştirilebilsin" tokenlarında ağ adı kendiliğinden değiştiremez: süre dolunca panel hatırlatır, sahibi tek onay verir
const PYER = 'tp-isim-plan', planlar = () => { try { const l = JSON.parse(localStorage.getItem(PYER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const planYaz = l => { try { localStorage.setItem(PYER, JSON.stringify(l.slice(0, 100))); return true; } catch { return false; } };
const planBul = (ag, adr) => planlar().find(p => p.ag === ag && p.adr === adr), planSil = (ag, adr) => { planYaz(planlar().filter(p => !(p.ag === ag && p.adr === adr))); bildirCiz(); };
const zaman = t => new Date(t).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
function bildirCiz() {
  let k = document.getElementById('isimPlan'); const l = planlar().filter(p => p.an <= Date.now() && agBul(p.ag)); if (!l.length) { k?.remove(); return; }
  if (!k) { k = el('div', { id: 'isimPlan' }); k.setAttribute('role', 'status'); k.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:40;max-width:560px;margin:0 auto;max-height:50vh;overflow:auto;background:var(--card,#fff);color:var(--ink,#0b1f4b);border:2px solid #e0115f;border-radius:14px;padding:14px 16px;box-shadow:0 8px 30px #0005;overflow-wrap:anywhere'; document.body.append(k); }
  k.replaceChildren(...l.map(p => {
    const d = el('button', { type: 'button', textContent: 'Şimdi değiştir' }), s = el('button', { type: 'button', textContent: 'Vazgeç' }), r = el('div', {}, d, s); r.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
    d.onclick = () => ac({ ag: p.ag, adr: p.adr }); s.onclick = () => planSil(p.ag, p.adr);
    return el('div', {}, el('b', { textContent: 'Süreli ismin zamanı geldi. ' }), `${p.eski} → ${p.ad} (${p.sembol}), ${agBul(p.ag).ad}. Cüzdanında bir onay gerekiyor.`, r);
  }));
}
setInterval(bildirCiz, 5000); setTimeout(bildirCiz, 3000);

/* ---------- ağ ---------- */
async function oku(A, to, ad) {
  const data = I.encodeFunctionData(ad, []);
  let c = '';
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: hex41(to), data: data.slice(2) }); const red = r.transaction?.ret?.[0]?.ret === 'FAILED'; if (!red && !Array.isArray(r.constant_result)) throw hata('Tron ağı yanıt vermedi. Biraz sonra yeniden dene.'); if (!red) c = '0x' + (r.constant_result?.[0] || ''); }
  else try { c = await rpc(A, 'eth_call', { to, data }, 'latest'); } catch (e) { if (!e.rpc || !/revert/i.test(e.message)) throw e; }
  if (!c || c === '0x') throw hata('Token ağdan okunamadı. Biraz sonra yeniden dene.', { bos: true }); return I.decodeFunctionResult(ad, c)[0];
}
async function durum(A, adr) {
  const [ad, sembol] = await Promise.all([oku(A, adr, 'name'), oku(A, adr, 'symbol')]);
  try { const [sahip, kilitli] = await Promise.all([oku(A, adr, 'isimSahibi'), oku(A, adr, 'isimKilitli')]); return { ad, sembol, sahip: sahip.toLowerCase(), kilitli }; }
  catch (e) {
    if (!e.bos) throw e;
    try { const an = Number(await oku(A, adr, 'isimDegisimAni')) * 1000, oldu = Date.now() >= an, [a, s] = await Promise.all(oldu ? [ad, sembol] : [oku(A, adr, 'sonrakiAd'), oku(A, adr, 'sonrakiSembol')]);
      return { ad, sembol, kilitli: true, neden: oldu ? 'Bu token süreli isimle kurulmuştu, adı değişti. Artık kimse değiştiremez.' : `Bu token süreli isimle kurulmuş. ${zaman(an)} tarihinde kendiliğinden ${a} (${s}) olacak. Elle değiştirilemez.` }; } catch (x) { if (!x.bos) throw x; }
    return { ad, sembol, kilitli: true, neden: 'Bu token, isim değiştirme seçeneği olmadan kurulmuş. Adı kontratta kalıcıdır, kimse değiştiremez.' };
  }
}
const RET = 'Ağ bu işlemi kabul etmedi. Hiçbir şey değişmedi.';
// Base, işlem ücretine ek olarak Ethereum'a yazılan veri için de ücret alır. Oynayabildiği için iki katı ayrılır
async function l1Ucret(A, data) {
  if (!/^0x(2105|14a34)$/i.test(await rpc(A, 'eth_chainId'))) return 0n;
  const o = new E.Interface(['function getL1FeeUpperBound(uint256) view returns (uint256)']);
  return 2n * BigInt(await rpc(A, 'eth_call', { to: '0x420000000000000000000000000000000000000f', data: o.encodeFunctionData('getL1FeeUpperBound', [data.length / 2 + 150 | 0]) }, 'latest'));
}
async function planla(A, kim, to, data) {    // göndermeden ağda dener, ücreti hesaplar
  let u;
  if (A.tron) {
    const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kim), contract_address: hex41(to), data: data.slice(2) });
    if (!r.result?.result || !r.energy_used || r.transaction?.ret?.[0]?.ret === 'FAILED') throw hata(RET);
    const [p, var_, x] = await Promise.all([istek(A, '/wallet/getchainparameters', {}), enerji(A, kim), istek(A, '/wallet/getaccount', { address: hex41(kim) })]), al = n => BigInt(p.chainParameter.find(y => y.key === n)?.value || 0), is_ = BigInt(r.energy_used) * 13n / 10n, b = al('getEnergyFee') || 100n;
    u = { limit: is_ * b, ust: (is_ > var_ ? is_ - var_ : 0n) * b + BigInt(data.length / 2 + 400 | 0) * (al('getTransactionFee') || 1000n), hane: 6, bak: BigInt(x.balance || 0) };
  } else {
    let g; try { g = BigInt(await rpc(A, 'eth_estimateGas', { from: kim, to, data })); } catch (e) { if (!e.rpc) throw e; throw hata(/insufficient funds/i.test(e.message) ? `Ağ ücreti için cüzdanında yeterli ${A.para} yok. Hiçbir şey değişmedi.` : RET); }
    const [f, bak, l1] = await Promise.all([evmUcret(A), rpc(A, 'eth_getBalance', kim, 'latest'), l1Ucret(A, data)]); u = { limit: g * 12n / 10n, ust: g * 12n / 10n * f.tavan + l1, alan: f.alan, hane: 18, bak: BigInt(bak) };
  }
  if (u.bak < u.ust) throw hata(`Ağ ücreti için en az ${sayiYaz(u.ust, u.hane)} ${A.para} gerekli, sende ${sayiYaz(u.bak, u.hane)} ${A.para} var. Hiçbir şey değişmedi.`);
  return { data, u, ucret: `en çok ${sayiYaz(u.ust, u.hane)} ${A.para}` };
}
async function gonder(A, h, p, k, yaz) {
  const c = await bagla(A); if (c.adr.toLowerCase() !== h.sahip) throw hata('Cüzdandaki hesap değişti. Pencereyi kapatıp yeniden başla. Hiçbir şey değişmedi.');
  if (A.tron) {
    await window.tpTek.hazirla(); const blok = await istek(A, '/wallet/getnowblock', {}), x = window.tpTek.tronTx(h.sahip, h.adr, p.data.slice(2), 0, blok, Number(p.u.limit), Math.max(Date.now(), blok.block_header.raw_data.timestamp));
    const im = await tronBul().trx.sign(structuredClone(x.tx)), s = im?.signature?.[0]?.replace(/^0x/, '');
    if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== x.tx.txID) throw hata('Cüzdan işlemi imzalamadı. Hiçbir şey değişmedi.');
    Object.assign(k, { hash: x.tx.txID, son: x.son }); kaydet(k); yaz('Ağa gönderiliyor...');
    const y = await istek(A, '/wallet/broadcasthex', { transaction: byt(1, x.tx.raw_data_hex) + byt(2, s.toLowerCase()) }).catch(() => null);
    if (y && !y.result && y.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(y.code)) { k.durum = 'olmadi'; kaydet(k); throw hata('Tron ağı işlemi kabul etmedi, hiçbir şey değişmedi. Neden: ' + (/BAND/.test(y.code) ? 'TRX yetersiz.' : y.code)); }
  } else {
    k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: h.sahip, to: h.adr, data: p.data, value: '0x0', gas: '0x' + p.u.limit.toString(16), ...p.u.alan }] });
    if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden denemeden önce cüzdanındaki son işlemlere bak.'); kaydet(k);
  }
}
/* ---------- Solana ---------- */
// Token-2022'de isim tokenın kendi kaydında, eski SPL Token'da Metaplex kaydında durur. Kayıttaki logo adresi, pay ve diğer bilgiler aynen korunur
const MPL = 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s', SISTEM = '11111111111111111111111111111111', BIRLIK = (...p) => { const c = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { c.set(x, i); i += x.length; } return c; };
const utf = s => new TextEncoder().encode(s), u32 = n => { const d = new Uint8Array(4); new DataView(d.buffer).setUint32(0, n, true); return d; }, sYazi = s => BIRLIK(u32(utf(s).length), utf(s));
// Eski ethers sürümleri baştaki sıfır baytları atlar, burada tamamlanır
const b58 = b => { let n = 0; while (n < b.length && !b[n]) n++; return '1'.repeat(n) + E.encodeBase58(b).replace(/^1+/, ''); };
const mplAdres = mint => { const { PublicKey } = window.tpSol; return PublicKey.findProgramAddressSync([utf('metadata'), new PublicKey(MPL).toBytes(), new PublicKey(mint).toBytes()], new PublicKey(MPL))[0].toString(); };
function mplCoz(b) {
  const g = new DataView(b.buffer, b.byteOffset, b.byteLength); let i = 65; const al = n => { if (i + n > b.length) throw hata('Tokenın isim kaydı okunamadı.'); i += n; return b.slice(i - n, i); }, metin = () => { const n = g.getUint32(i, true); i += 4; return new TextDecoder().decode(al(n)).replace(/\0+$/, ''); };
  if (b[0] !== 4) throw hata('Tokenın isim kaydı tanınmadı.');
  const sec = f => { const t = al(1); return t[0] ? BIRLIK(t, f()) : t; }, r = { sahip: b58(b.slice(1, 33)), ad: metin(), sembol: metin(), uri: metin() };
  r.pay = BIRLIK(al(2), sec(() => { const n = g.getUint32(i, true); return al(4 + n * 34); })); al(1); r.acik = al(1)[0] === 1;
  // Sondaki alanlar eski kayıtlarda bulunmayabilir
  const son = f => i < b.length ? sec(f) : new Uint8Array(1); son(() => al(1)); son(() => al(1)); r.ek = BIRLIK(son(() => al(33)), son(() => al(17))); return r;
}
async function solDurum(ag, mint) {
  const { solRpc, PROG } = window.tpYak, m = (await solRpc(ag, 'getAccountInfo', mint, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value;
  if (!m || !PROG.includes(m.owner) || m.data?.parsed?.type !== 'mint') throw hata(`Bu adreste ${agBul(ag).ad} ağında token yok.`);
  const x = (m.data.parsed.info.extensions || []).find(y => y.extension === 'tokenMetadata')?.state;
  if (x) return { t22: m.owner, boy: Number(m.space ?? m.data.space), lamport: m.lamports, ad: x.name, sembol: x.symbol, sahip: x.updateAuthority || '', kilitli: !x.updateAuthority || x.updateAuthority === SISTEM };
  const kayit = mplAdres(mint), h = (await solRpc(ag, 'getAccountInfo', kayit, { encoding: 'base64', commitment: 'confirmed' }))?.value;
  if (!h || h.owner !== MPL) return { ad: 'isimsiz', sembol: '-', kilitli: true, neden: 'Bu tokenın ağda isim kaydı yok, buradan isim verilemez.' };
  const r = mplCoz(Uint8Array.from(atob(h.data[0]), c => c.charCodeAt(0))); return { kayit, ...r, kilitli: !r.acik || r.sahip === SISTEM };
}
// Metaplex: UpdateMetadataAccountV2 (15). Token-2022: UpdateField ve UpdateAuthority komutları
async function solIslem(ag, h, fn, arg, blok) {
  const { PublicKey, Transaction, TransactionInstruction } = window.tpSol, t = new Transaction({ feePayer: new PublicKey(h.sahip), recentBlockhash: blok });
  const ekle = (prog, data, ...k) => t.add(new TransactionInstruction({ programId: new PublicKey(prog), data, keys: k.map(([a, isSigner, isWritable]) => ({ pubkey: new PublicKey(a), isSigner, isWritable })) }));
  // basim.js: MintToChecked (14), önce gerekiyorsa cüzdanın token hesabı açılır. SetAuthority (6): mint yetkisi kimseye verilmez
  if (fn === 'mint') {
    const ATA = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', b = a => new PublicKey(a).toBytes(), hes = PublicKey.findProgramAddressSync([b(h.sahip), b(h.prog), b(h.adr)], new PublicKey(ATA))[0].toString(), d = new Uint8Array(10);
    d[0] = 14; new DataView(d.buffer).setBigUint64(1, arg[0], true); d[9] = h.hane;
    ekle(ATA, Uint8Array.of(1), [h.sahip, true, true], [hes, false, true], [h.sahip, false, false], [h.adr, false, false], [SISTEM, false, false], [h.prog, false, false]); ekle(h.prog, d, [h.adr, false, true], [hes, false, true], [h.sahip, true, false]); return t;
  }
  if (fn === 'basimiKapat') return ekle(h.prog, Uint8Array.of(6, 0, 0), [h.adr, false, true], [h.sahip, true, false]), t;
  h.depozito = 0n;
  if (h.t22) {
    const hs = [[h.adr, false, true], [h.sahip, true, false]];
    if (fn === 'ismiKilitle') return ekle(h.t22, BIRLIK([215, 228, 166, 228, 84, 100, 86, 123], new Uint8Array(32)), ...hs), t;
    const fark = utf(arg[0]).length - utf(h.ad).length + utf(arg[1]).length - utf(h.sembol).length;
    if (fark > 0) {                            // kayıt büyürse ağın istediği küçük depozito eklenir
      const eksik = await window.tpYak.solRpc(ag, 'getMinimumBalanceForRentExemption', h.boy + fark) - h.lamport;
      if (eksik > 0) { h.depozito = BigInt(eksik); const d = new Uint8Array(12); d[0] = 2; new DataView(d.buffer).setBigUint64(4, BigInt(eksik), true); ekle(SISTEM, d, [h.sahip, true, true], [h.adr, false, true]); }
    }
    arg.forEach((v, n) => { if (v !== [h.ad, h.sembol][n]) ekle(h.t22, BIRLIK([221, 233, 49, 45, 181, 202, 220, 200, n], sYazi(v)), ...hs); }); return t;
  }
  const d = fn === 'ismiKilitle' ? [15, 0, 0, 0, 1, 0] : BIRLIK([15, 1], sYazi(arg[0]), sYazi(arg[1]), sYazi(h.uri), h.pay, h.ek, [0, 0, 0]);
  return ekle(MPL, Uint8Array.from(d), [h.kayit, false, true], [h.sahip, true, false]), t;
}
async function solPlan(ag, h, fn, arg) {
  const { solRpc, solDuz } = window.tpYak, [bak, b] = await Promise.all([solRpc(ag, 'getBalance', h.sahip, { commitment: 'confirmed' }), solRpc(ag, 'getLatestBlockhash', { commitment: 'confirmed' })]);
  if (BigInt(bak.value) < 10000n) throw hata('Ağ ücreti için cüzdanında yeterli SOL yok. Hiçbir şey değişmedi.');
  const r = (await solRpc(ag, 'simulateTransaction', btoa(String.fromCharCode(...solDuz(await solIslem(ag, h, fn, arg, b.value.blockhash)))), { encoding: 'base64', sigVerify: false, commitment: 'confirmed' })).value;
  if (r.err) throw hata(RET + ' Neden: ' + ((r.logs || []).filter(x => /error|insufficient|failed/i.test(x)).slice(-1)[0] || JSON.stringify(r.err)).slice(0, 160));
  return { fn, arg, ucret: h.depozito ? `yaklaşık ${sayiYaz(10000n + h.depozito, 9)} SOL (uzayan isim için ağın istediği depozito dahil)` : 'yaklaşık 0,00001 SOL' };
}
async function solGonder(h, p, k, yaz) {
  const { solRpc, solCuzdan } = window.tpYak, w = solCuzdan(); if (w.publicKey?.toString() !== h.sahip) throw hata('Cüzdandaki hesap değişti. Pencereyi kapatıp yeniden başla. Hiçbir şey değişmedi.');
  const b = (await solRpc(k.ag, 'getLatestBlockhash', { commitment: 'confirmed' })).value, ham = (await w.signTransaction(await solIslem(k.ag, h, p.fn, p.arg, b.blockhash))).serialize();
  Object.assign(k, { hash: b58(ham.slice(1, 65)), son: b.lastValidBlockHeight }); kaydet(k); yaz('Ağa gönderiliyor...');
  try { await solRpc(k.ag, 'sendTransaction', btoa(String.fromCharCode(...ham)), { encoding: 'base64', preflightCommitment: 'confirmed' }); }
  catch (e) { if (e.rpc && /simulation failed|signature verification/i.test(e.message)) { const s = (await solRpc(k.ag, 'getSignatureStatuses', [k.hash]).catch(() => null))?.value; if (s && !s[0]) { k.durum = 'olmadi'; kaydet(k); throw hata('Ağ işlemi kabul etmedi, hiçbir şey değişmedi.'); } } }
}
async function sonucla(k, tur = 60) {
  const A = agBul(k.ag), solRpc = window.tpYak?.solRpc;
  for (let n = 0; n < tur && k.durum === 'bekliyor'; n++) {
    try {
      if (A.sol) {
        const bak = async () => (await solRpc(k.ag, 'getSignatureStatuses', [k.hash], { searchTransactionHistory: true })).value[0], s = await bak();
        if (s?.err) k.durum = 'olmadi'; else if (/^(confirmed|finalized)$/.test(s?.confirmationStatus || '')) k.durum = 'tamam';
        else if (!s && await solRpc(k.ag, 'getBlockHeight', { commitment: 'finalized' }) > k.son + 20 && !await bak()) k.durum = 'olmadi';
      } else if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash }); if (i.id) k.durum = i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS') ? 'olmadi' : 'tamam';
        else if ((await istek(A, '/walletsolidity/getnowblock', {})).block_header?.raw_data?.timestamp > k.son + 60000 && !(await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash })).id) k.durum = 'olmadi';
      } else { const r = await rpc(A, 'eth_getTransactionReceipt', k.hash); if (r) k.durum = BigInt(r.status) === 1n ? 'tamam' : 'olmadi'; }
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (k.durum === 'bekliyor' && n < tur - 1) await bek(A.sol ? 1500 : 3000);
  }
  if (k.durum !== 'bekliyor') kaydet(k); return k.durum;
}

/* ---------- pencere ---------- */
// Kendi mesajlarımız ve ağ hataları, içinde "denied" gibi bir kelime geçse de cüzdan reddi sayılmaz
const hataYazi = e => {
  const m = e?.message || String(e), RED = 'Cüzdanda onaylamadın. Hiçbir şey değişmedi.';
  if (e?.code === 4001) return RED;
  if (e?.code === -32002) return 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.';
  if (e?.bizim) return m;
  return !e?.rpc && !e?.ag && /reject|cancel|denied|declined/i.test(m) ? RED : 'Hata: ' + m.slice(0, 200);
};
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
async function ac(t) {                       // t: { ag, adr }
  const A = agBul(t.ag); if (!A || acik || document.getElementById('yakOrtu')) return; const onceki = document.activeElement, adr = A.sol ? t.adr : A.tron && /^T/.test(t.adr) ? tCoz(t.adr).toLowerCase() : t.adr.toLowerCase(), yazi = a => A.sol ? a : goster(A, a);
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: 'Token ismini değiştir', tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${yazi(adr)}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); };
  const kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(m || ''); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const calis = async f => { if (mesgul) return; mesgul = true; for (const b of k_.querySelectorAll('button,input')) b.disabled = true; try { await f(); } catch (e) { yaz(hataYazi(e), 1); } mesgul = false; for (const b of k_.querySelectorAll('button,input')) b.disabled = false; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  let h; const satir = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b);
  const oku_ = async () => { h = { adr, ...await (A.sol ? solDurum(t.ag, adr) : durum(A, adr)) }; if (!h.neden) isimKaydet(t.ag, adr, h.ad, h.sembol); };
  const form = () => {
    const simdi = satir('Şu anki isim:', `${h.ad} (${h.sembol})`);
    if (h.kilitli) { ic.replaceChildren(simdi, el('p', { textContent: h.neden || 'İsim kalıcı olarak kilitli, artık kimse değiştiremez.' })); return; }
    const plan = planBul(t.ag, adr), a = el('input', { id: 'isA', maxLength: A.sol ? 32 : 50, autocomplete: 'off', value: plan?.ad ?? h.ad }), s = el('input', { id: 'isS', maxLength: A.sol ? 10 : 12, autocomplete: 'off', value: plan?.sembol ?? h.sembol }), sa = el('input', { id: 'isZ', inputMode: 'numeric', maxLength: 10, autocomplete: 'off', placeholder: 'Boş bırak: hemen değişir' }), st = el('p', { className: 's' });
    const devam = dg('Devam', () => calis(async () => {
      const ad = a.value.trim(), sembol = s.value.trim(); if (!ad || !sembol) throw hata('Adı ve sembolü yaz.');
      // Metaplex sınırı karakter değil bayt sayar: ad 32, sembol 10
      if (h.kayit && (utf(ad).length > 32 || utf(sembol).length > 10)) throw hata(`${utf(ad).length > 32 ? 'Ad' : 'Sembol'} çok uzun. ş, ğ, ı gibi Türkçe harfler iki karakter yer tutar, emojiler daha fazla.`);
      if (ad === h.ad && sembol === h.sembol) throw hata('Yeni isim eskisiyle aynı.');
      if (sa.value.trim()) {
        const sn = T.sureOku(sa.value); if (!sn) throw hata('Süreyi saniye olarak yaz: 60 (1 dakika) ile 31536000 (1 yıl) arasında tam sayı.');
        const an = Date.now() + sn * 1000; if (!planYaz([{ ag: t.ag, adr, eski: `${h.ad} (${h.sembol})`, ad, sembol, an }, ...planlar().filter(p => !(p.ag === t.ag && p.adr === adr))])) throw hata('Tarayıcının kayıt alanı dolu ya da kapalı, plan kaydedilemedi.');
        bildirCiz(); form(); yaz(`Planlandı: ${zaman(an)}. O zaman bu tarayıcıda paneli açınca haber verilir, cüzdanında bir onayla değişir.`); return;
      }
      await hazirla('isimDegistir', [ad, sembol], p => [satir('Eski:', `${h.ad} (${h.sembol})`), satir('Yeni:', `${ad} (${sembol})`), satir('Ağ ücreti:', p.ucret), el('p', { textContent: `Değişiklik zincirde kalıcı olarak görünür. ${A.tron ? 'TronScan' : A.sol ? 'Solscan' : 'Etherscan gibi tarayıcılar'}, borsa siteleri ve cüzdanlar eski ismi bir süre ya da kalıcı olarak göstermeye devam edebilir.` })], 'İsmi değiştir', `${ad} (${sembol})`);
    }), 'a');
    sa.oninput = () => { const n = T.sureOku(sa.value); st.textContent = n ? `= ${T.sureYaz(n)}` : ''; };
    a.onkeydown = s.onkeydown = sa.onkeydown = e => { if (e.key === 'Enter') devam.click(); };
    const planNot = plan ? [el('p', {}, el('b', { textContent: 'Planlanan: ' }), `${plan.ad} (${plan.sembol}), ${zaman(plan.an)}`), el('div', { className: 'r' }, dg('Planı sil', () => { if (mesgul) return; planSil(t.ag, adr); yaz('Plan silindi.'); form(); }))] : [];
    ic.replaceChildren(simdi, ...planNot, el('label', { htmlFor: 'isA', textContent: 'Yeni ad' }), el('div', { className: 'r', style: 'margin-top:0' }, a), el('label', { htmlFor: 'isS', textContent: 'Yeni sembol' }), el('div', { className: 'r', style: 'margin-top:0' }, s), el('label', { htmlFor: 'isZ', textContent: 'Kaç saniye sonra? (isteğe bağlı)' }), el('div', { className: 'r', style: 'margin-top:0' }, sa), st, el('p', { className: 's', textContent: 'Süre yazarsan plan yalnızca bu tarayıcıda saklanır. Ağ bunu kendiliğinden yapamaz: süre dolunca panel açıkken hatırlatılır, sen onaylayınca değişir.' }), el('div', { className: 'r' }, devam,
      dg('İsmi kalıcı kilitle', () => calis(() => hazirla('ismiKilitle', [], p => [satir('Kalacak isim:', `${h.ad} (${h.sembol})`), satir('Ağ ücreti:', p.ucret), el('p', {}, el('b', { textContent: 'Geri alınamaz. Sen dahil kimse ismi bir daha değiştiremez.' + (A.sol ? ' Logo ve açıklama adresi de aynı kayıtta olduğu için onlar da kilitlenir.' : '') }))], 'Kalıcı olarak kilitle', '')))));
  };
  const hazirla = async (fn, arg, ozet, dugme, yeni) => {
    yaz('Cüzdanında bağlantıyı onayla...'); let kim;
    if (A.sol) { const w = window.tpYak.solCuzdan(); if (!w.publicKey) await w.connect(); kim = w.publicKey?.toString(); } else kim = (await bagla(A)).adr.toLowerCase();
    if (kim !== h.sahip) throw hata(`İsmi yalnızca ${A.sol ? 'isim yetkisi olan' : 'tokenı kuran'} cüzdan değiştirebilir: ${kisa(yazi(h.sahip))}. Cüzdanında o hesaba geç.`);
    yaz('Ağda deneniyor...'); const p = A.sol ? await solPlan(t.ag, h, fn, arg) : await planla(A, h.sahip, adr, I.encodeFunctionData(fn, arg)); yaz('');
    ic.replaceChildren(el('div', { className: 'u' }, ...ozet(p)), el('div', { className: 'r' }, dg(dugme, () => calis(async () => {
      const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: t.ag, adr, is: fn, yeni, durum: 'bekliyor' };
      yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında işlemi onayla.`);
      try { if (A.sol) await solGonder(h, p, k, yaz); else await gonder(A, h, p, k, yaz); } catch (e) { if (k.hash && k.durum === 'bekliyor') { bekleyen(k); return; } throw e; }
      yaz('Gönderildi, ağın onayı bekleniyor...'); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k))); await sonucla(k); await bitti(k);
    }), 'a'), dg('Vazgeç', () => { yaz(''); form(); })));
  };
  const bitti = async k => {
    if (k.durum === 'bekliyor') { bekleyen(k); return; }
    if (k.durum === 'olmadi') { yaz('İşlem ağda gerçekleşmedi, isim değişmedi. Yalnızca ağ ücreti gitmiş olabilir.', 1); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden dene', basla))); return; }
    // Sunucu bir iki blok geriden gelebilir: beklenen sonuç görünene kadar yeniden okunur
    let oldu = false; for (let n = 0; n < 6 && !oldu; n++) { await oku_().then(() => { oldu = k.is === 'ismiKilitle' ? h.kilitli : `${h.ad} (${h.sembol})` === k.yeni; }).catch(() => {}); if (!oldu) await bek(2000); }
    const pl = planBul(t.ag, adr); if (oldu && pl && (k.is === 'ismiKilitle' || k.yeni === `${pl.ad} (${pl.sembol})`)) planSil(t.ag, adr);
    ic.replaceChildren(el('div', { className: 'r' }, islemBag(k)));
    yaz(!oldu ? 'İşlem onaylandı ama yeni durum ağdan henüz okunamadı. Pencereyi biraz sonra yeniden aç.' : k.is === 'ismiKilitle' ? 'İsim kalıcı olarak kilitlendi.' : `İsim değişti: ${k.yeni}`);
  };
  const bekleyen = k => {
    ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden kontrol et', () => calis(async () => { yaz('Ağdan okunuyor...'); await sonucla(k, 2); await bitti(k); })), dg('Bu kaydı unut', () => { if (mesgul) return; k.durum = 'birakildi'; kaydet(k); basla(); })));
    yaz('İşlemin sonucu henüz belli değil. Yeniden göndermeden önce işlemi açıp bak.', 1);
  };
  const basla = () => calis(async () => { yaz('Ağdan okunuyor...'); await oku_(); yaz(''); form(); });
  await calis(async () => {
    if (A.sol && !window.tpSol) throw hata('Solana dosyası yüklenemedi. Sayfayı yenileyip yeniden dene.');
    yaz('Ağdan okunuyor...'); E ||= await T.ethers(); I ||= new E.Interface(['function name() view returns (string)', 'function symbol() view returns (string)', 'function isimSahibi() view returns (address)', 'function isimKilitli() view returns (bool)', 'function isimDegistir(string,string)', 'function ismiKilitle()', 'function isimDegisimAni() view returns (uint256)', 'function sonrakiAd() view returns (string)', 'function sonrakiSembol() view returns (string)']);
    const b = liste().find(x => x.ag === t.ag && x.adr === adr && !/^(mint|basimiKapat)$|^kolay:/.test(x.is) && x.durum === 'bekliyor' && x.hash); if (b) { await sonucla(b, 2); if (b.durum === 'bekliyor') { bekleyen(b); return; } }
    await oku_(); yaz(''); form();
  });
}
window.tpIsim = { ac, mplCoz, arac: { hazir: async () => (E ||= await T.ethers()), agBul, liste, kaydet, islemBag, planla, gonder, solPlan, solGonder, sonucla, hataYazi } };
})();
