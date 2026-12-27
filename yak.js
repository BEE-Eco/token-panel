/* Token yakma: Ethereum, Base, BNB Chain, Tron ve Solana. kolay-uret.js'ten sonra yüklenir, özel anahtar istemez.
   Yalnızca bağlı cüzdandaki miktar yanar. Kontratta burn varsa o kullanılır (toplam arz azalır), yoksa token kimsenin açamayacağı ölü adrese gider.
   Solana'da token programının kendi yakma komutu kullanılır. */
(() => {
const T = window.tpKolay; if (!T || window.tpYak) return;
const { AG, bek, hata, istek, rpc, bagla, tronBul, evmUcret, enerji, sayiYaz, byt, goster, tCoz, disBag, kaldirVeBildir, kaldirildi } = T;
const SOL = { 'sol-mainnet': { ad: 'Solana', para: 'SOL', sol: 1, ek: '', rpc: ['https://solana-rpc.publicnode.com'] }, 'sol-devnet': { ad: 'Solana Devnet', para: 'SOL', sol: 1, test: 1, ek: '?cluster=devnet', rpc: ['https://api.devnet.solana.com'] } };
const OLU = '0x000000000000000000000000000000000000dead', SIFIR = '0x' + '0'.repeat(40), PROG = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const hex41 = a => '41' + a.slice(2).toLowerCase(), b64 = b => btoa(String.fromCharCode(...b)), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
const agBul = ag => AG[ag] || SOL[ag];
let E, acik = null, mesgul = false;

/* ---------- kayıt: sonucu belli olmayan yakma iki kez yapılmasın ---------- */
const YER = 'tp-yak', liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { try { localStorage.setItem(YER, JSON.stringify([k, ...liste().filter(x => x.no !== k.no)].slice(0, 50))); } catch { } };
const islemBag = k => { const A = agBul(k.ag); return disBag('İşlemi aç', A.sol ? `https://explorer.solana.com/tx/${k.hash}${A.ek}` : A.ex + (A.tron ? '/transaction/' : '/tx/') + k.hash); };

/* ---------- EVM ve Tron ---------- */
const ara = () => new E.Interface(['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)', 'function burn(uint256)']);
async function oku(A, to, ad, ...p) {
  const i = ara(), data = i.encodeFunctionData(ad, p);
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Bu adreste token okunamadı.'); return i.decodeFunctionResult(ad, c)[0];
}
async function evmHazir(A, adr0) {
  const adr = A.tron ? tCoz(adr0) : E.getAddress(adr0).toLowerCase(), c = await bagla(A), [sembol, hane, bakiye] = await Promise.all([oku(A, adr, 'symbol'), oku(A, adr, 'decimals'), oku(A, adr, 'balanceOf', c.adr)]);
  return { c, adr, kim: c.adr, kimYazi: goster(A, c.adr), sembol: String(sembol).slice(0, 16), hane: Number(hane), bakiye };
}
// İşlem gönderilmeden ağda denenir; null: kontrat bu yolu kabul etmiyor
async function dene(A, kim, to, data, bosOlur) {
  if (A.tron) {
    const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kim), contract_address: hex41(to), data: data.slice(2) });
    return !r.result?.result || !r.energy_used || r.transaction?.ret?.[0]?.ret === 'FAILED' || (!bosOlur && /^0{64}$/.test(r.constant_result?.[0] || '')) ? null : BigInt(r.energy_used);
  }
  const tx = { from: kim, to, data };
  try { const y = await rpc(A, 'eth_call', tx, 'latest'); if (!bosOlur && /^0x0{64}$/.test(y || '')) return null; return BigInt(await rpc(A, 'eth_estimateGas', tx)); }
  catch (e) { if (!e.rpc) throw e; if (/insufficient funds/i.test(e.message)) throw hata(`Ağ ücreti için cüzdanında yeterli ${A.para} yok. Hiçbir şey yakılmadı.`); return null; }
}
async function evmPlan(A, h, v) {
  const i = ara(), kod = A.tron ? (await istek(A, '/wallet/getcontract', { value: hex41(h.adr) })).bytecode || '' : await rpc(A, 'eth_getCode', h.adr, 'latest') || '';
  let data = i.encodeFunctionData('burn', [v]), arz = true, g = /6342966c68/i.test(kod) ? await dene(A, h.kim, h.adr, data, true) : null;
  if (g === null) { arz = false; data = i.encodeFunctionData('transfer', [OLU, v]); g = await dene(A, h.kim, h.adr, data); }
  if (g === null) throw hata('Token kontratı yakmayı kabul etmiyor. Hiçbir şey yakılmadı.');
  let u;
  if (A.tron) {
    const [p, var_, x] = await Promise.all([istek(A, '/wallet/getchainparameters', {}), enerji(A, h.kim), istek(A, '/wallet/getaccount', { address: hex41(h.kim) })]), al = n => BigInt(p.chainParameter.find(y => y.key === n)?.value || 0), is_ = g * 13n / 10n, b = al('getEnergyFee') || 100n;
    u = { limit: is_ * b, ust: (is_ > var_ ? is_ - var_ : 0n) * b + 500n * (al('getTransactionFee') || 1000n), hane: 6, bak: BigInt(x.balance || 0) };
  } else { const [f, bak] = await Promise.all([evmUcret(A), rpc(A, 'eth_getBalance', h.kim, 'latest')]); u = { limit: g * 12n / 10n, ust: g * 12n / 10n * f.tavan, alan: f.alan, hane: 18, bak: BigInt(bak) }; }
  if (u.bak < u.ust) throw hata(`Ağ ücreti için en az ${sayiYaz(u.ust, u.hane)} ${A.para} gerekli, sende ${sayiYaz(u.bak, u.hane)} ${A.para} var. Hiçbir şey yakılmadı.`);
  return { data, arz, u, ucret: `en çok ${sayiYaz(u.ust, u.hane)} ${A.para}` };
}
async function evmGonder(A, h, p, k, yaz) {
  const c = await bagla(A); if (c.adr !== h.kim) throw hata('Cüzdandaki hesap değişti. Pencereyi kapatıp yeniden başla. Hiçbir şey yakılmadı.');
  if (A.tron) {
    await window.tpTek.hazirla(); const blok = await istek(A, '/wallet/getnowblock', {}), x = window.tpTek.tronTx(h.kim, h.adr, p.data.slice(2), 0, blok, Number(p.u.limit), Math.max(Date.now(), blok.block_header.raw_data.timestamp));
    const im = await tronBul().trx.sign(structuredClone(x.tx)), s = im?.signature?.[0]?.replace(/^0x/, '');
    if (!/^[0-9a-f]{130}$/i.test(s || '') || im.txID !== x.tx.txID) throw hata('Cüzdan işlemi imzalamadı. Hiçbir şey yakılmadı.');
    Object.assign(k, { hash: x.tx.txID, son: x.son }); kaydet(k); yaz('Ağa gönderiliyor...');
    const y = await istek(A, '/wallet/broadcasthex', { transaction: byt(1, x.tx.raw_data_hex) + byt(2, s.toLowerCase()) }).catch(() => null);
    if (y && !y.result && y.code && !/DUP_TRANSACTION|SUCCESS|SERVER_BUSY|OTHER_ERROR|NO_CONNECTION|NOT_ENOUGH_EFFECTIVE/.test(y.code)) { k.durum = 'olmadi'; kaydet(k); throw hata('Tron ağı işlemi kabul etmedi, hiçbir şey yakılmadı. Neden: ' + (/BAND/.test(y.code) ? 'TRX yetersiz.' : y.code)); }
  } else {
    k.hash = await c.p.request({ method: 'eth_sendTransaction', params: [{ from: h.kim, to: h.adr, data: p.data, value: '0x0', gas: '0x' + p.u.limit.toString(16), ...p.u.alan }] });
    if (!/^0x[0-9a-f]{64}$/i.test(k.hash || '')) throw hata('Cüzdan işlem numarası vermedi. Yeniden denemeden önce cüzdanındaki son işlemlere bak.'); kaydet(k);
  }
}

/* ---------- Solana ---------- */
const solRpc = async (ag, method, ...params) => {
  let o = ''; try { o = localStorage.getItem('tp:rpc:' + ag) || ''; } catch { }
  const L = [...new Set([...(/^https:\/\//.test(o) ? [o] : []), ...SOL[ag].rpc])]; let son;
  for (const u of L) try {                    // sunucuların bazısı bazı soruları reddeder: ret gelirse sıradakine sorulur
    const j = await istek({ ad: SOL[ag].ad, rpc: [u] }, '', { jsonrpc: '2.0', id: 1, method, params }); if (!j.error) return j.result; son = Object.assign(new Error(j.error.message || 'ağ hatası'), { rpc: true, veri: j.error.data });
  } catch (e) { son = e; }
  throw son;
};
const solCuzdan = () => { const t = document.getElementById('wsel')?.value === 'trust', w = t ? window.trustwallet?.solana : window.phantom?.solana || (window.solana?.isPhantom ? window.solana : null); if (!w) throw hata((t ? 'Trust Wallet' : 'Phantom') + ' bulunamadı. Eklentiyi kur ya da bu sayfayı cüzdanın içindeki tarayıcıdan aç.'); return w; };
async function solHazir(ag, mint) {
  if (!window.tpSol) throw hata('Solana dosyası yüklenemedi. Sayfayı yenileyip yeniden dene.');
  const w = solCuzdan(); if (!w.publicKey) await w.connect(); const kim = w.publicKey?.toString(); if (!kim) throw hata('Cüzdan hesap vermedi. Kilidini açıp yeniden dene.');
  const m = (await solRpc(ag, 'getAccountInfo', mint, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value; if (!m || !PROG.includes(m.owner) || m.data?.parsed?.type !== 'mint') throw hata(`Bu adreste ${SOL[ag].ad} ağında token yok.`);
  const l = (await solRpc(ag, 'getTokenAccountsByOwner', kim, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' })).value.map(x => ({ adr: x.pubkey, v: BigInt(x.account.data.parsed.info.tokenAmount.amount), don: x.account.data.parsed.info.state === 'frozen' })).filter(x => x.v > 0n && !x.don).sort((a, b) => (a.v < b.v ? 1 : -1)).slice(0, 8);
  return { w, adr: mint, kim, kimYazi: kim, prog: m.owner, hane: m.data.parsed.info.decimals, sembol: '', hesaplar: l, bakiye: l.reduce((t, x) => t + x.v, 0n) };
}
function solIslem(h, v, blok) {                // BurnChecked: 15, miktar (u64), ondalık (u8)
  const { PublicKey, Transaction, TransactionInstruction } = window.tpSol, sahip = new PublicKey(h.kim), t = new Transaction({ feePayer: sahip, recentBlockhash: blok }); let kalan = v;
  for (const x of h.hesaplar) {
    if (!kalan) break; const m = x.v < kalan ? x.v : kalan, d = new Uint8Array(10); kalan -= m; d[0] = 15; new DataView(d.buffer).setBigUint64(1, m, true); d[9] = h.hane;
    t.add(new TransactionInstruction({ programId: new PublicKey(h.prog), data: d, keys: [[x.adr, false, true], [h.adr, false, true], [h.kim, true, false]].map(([a, isSigner, isWritable]) => ({ pubkey: new PublicKey(a), isSigner, isWritable })) }));
  }
  if (kalan) throw hata('Token birden çok hesaba dağılmış, daha az miktar yaz.'); return t;
}
const solDuz = t => t.serialize({ requireAllSignatures: false, verifySignatures: false });
async function solPlan(ag, h, v) {
  if (BigInt((await solRpc(ag, 'getBalance', h.kim, { commitment: 'confirmed' })).value) < 10000n) throw hata('Ağ ücreti için cüzdanında yeterli SOL yok. Hiçbir şey yakılmadı.');
  const b = (await solRpc(ag, 'getLatestBlockhash', { commitment: 'confirmed' })).value, r = (await solRpc(ag, 'simulateTransaction', b64(solDuz(solIslem(h, v, b.blockhash))), { encoding: 'base64', sigVerify: false, commitment: 'confirmed' })).value;
  if (r.err) throw hata('Ağ yakmayı kabul etmiyor, hiçbir şey yakılmadı. Neden: ' + ((r.logs || []).filter(x => /error|insufficient|failed/i.test(x)).slice(-1)[0] || JSON.stringify(r.err)).slice(0, 160));
  return { arz: true, ucret: 'yaklaşık 0,000005 SOL' };
}
async function solGonder(ag, h, v, k, yaz) {
  if (h.w.publicKey?.toString() !== h.kim) throw hata('Cüzdandaki hesap değişti. Pencereyi kapatıp yeniden başla. Hiçbir şey yakılmadı.');
  const b = (await solRpc(ag, 'getLatestBlockhash', { commitment: 'confirmed' })).value, im = await h.w.signTransaction(solIslem(h, v, b.blockhash)), ham = im.serialize(), imza = ham.slice(1, 65);
  Object.assign(k, { hash: E.encodeBase58(imza), son: b.lastValidBlockHeight }); kaydet(k); yaz('Ağa gönderiliyor...');
  try { await solRpc(ag, 'sendTransaction', b64(ham), { encoding: 'base64', preflightCommitment: 'confirmed' }); }
  catch (e) { if (e.rpc && /simulation failed|signature verification/i.test(e.message)) { const s = (await solRpc(ag, 'getSignatureStatuses', [k.hash]).catch(() => null))?.value; if (s && !s[0]) { k.durum = 'olmadi'; kaydet(k); throw hata('Ağ işlemi kabul etmedi, hiçbir şey yakılmadı.'); } } }
}

/* ---------- sonuç ---------- */
async function sonucla(k, tur = 60) {
  const A = agBul(k.ag);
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
// Telefon cüzdanı çubuğu (#cuzBar) üstte kalıp tıklanabilsin diye showModal kullanılmaz
document.head.append(el('style', { textContent: `#yakOrtu{position:fixed;inset:0;z-index:99990;background:rgba(11,31,75,.5);display:grid;place-items:center;padding:16px;overflow:auto}#yakKutu{box-sizing:border-box;width:min(460px,100%);background:light-dark(#fff,#0f1b3d);color:light-dark(#0b1f4b,#e8ecf7);border-radius:16px;padding:24px;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}#yakKutu *{box-sizing:border-box}#yakKutu [hidden]{display:none!important}#yakKutu h2{margin:0 0 8px;font-size:22px;color:inherit}#yakKutu p{margin:8px 0}#yakKutu .s{font-size:14px;color:light-dark(#5a6788,#9aa6c6)}#yakKutu label{display:block;font-weight:700;font-size:14px;margin:14px 0 4px}#yakKutu .r{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#yakKutu input{flex:1 1 160px;width:auto;min-width:0;min-height:48px;margin:0;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}#yakKutu button,#yakKutu a.b{width:auto;min-height:46px;margin:0;font:inherit;font-weight:700;border-radius:10px;border:1px solid light-dark(#d0d8e8,#33457a);background:transparent;color:inherit;padding:9px 16px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}#yakKutu button.a{background:#c81e1e;border-color:#c81e1e;color:#fff}#yakKutu button:disabled{opacity:.5;cursor:default}#yakKutu .u{padding:12px 14px;border-radius:10px;border:2px solid #c81e1e}#yakKutu .d{padding:12px 14px;border-radius:10px;background:light-dark(#eef1f9,#16234b)}#yakKutu .d.h{background:light-dark(#fde4ec,#3a1030)}` }));
const hataYazi = e => { const m = e?.message || String(e); return e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Hiçbir şey yakılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200); };
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
async function ac(ag, adr, ad) {
  const A = agBul(ag); if (!A || acik) return; const onceki = document.activeElement;
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: `${ad || 'Token'} yak`, tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${adr}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); };
  const kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(m || ''); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const calis = async f => { if (mesgul) return; mesgul = true; for (const b of k_.querySelectorAll('button,input')) b.disabled = true; try { await f(); } catch (e) { yaz(hataYazi(e), 1); } mesgul = false; for (const b of k_.querySelectorAll('button,input')) b.disabled = false; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  let h;
  const TR = window.tpTransfer, miktar = v => `${TR.guzel(v, h.hane)} ${h.sembol || ad || 'token'}`;
  const basla = () => calis(async () => {
    E ||= await T.ethers(); if (!TR) throw hata('Gerekli dosya yüklenemedi. Sayfayı yenileyip yeniden dene.'); yaz('Cüzdanında bağlantıyı onayla...'); h = A.sol ? await solHazir(ag, adr) : await evmHazir(A, adr); yaz(''); form();
  });
  const form = () => {
    if (!h.bakiye) { ic.replaceChildren(el('p', { textContent: `Bağlı cüzdanında (${kisa(h.kimYazi)}) yakılacak token yok. Token başka bir cüzdandaysa onu bağla. Havuzdaki token buradan yakılmaz.` })); return; }
    const g = el('input', { id: 'yakM', inputMode: 'decimal', autocomplete: 'off' }), dv = dg('Devam', () => calis(async () => {
      const v = TR.miktarOku(g.value, h.hane); if (v > h.bakiye) throw hata(`Bakiyen yetmiyor. Sende ${miktar(h.bakiye)} var.`);
      yaz('Ağda deneniyor...'); const p = A.sol ? await solPlan(ag, h, v) : await evmPlan(A, h, v); yaz(''); ozet(v, p);
    }), 'a');
    g.onkeydown = e => { if (e.key === 'Enter') dv.click(); };
    ic.replaceChildren(el('p', { textContent: `Cüzdanında (${kisa(h.kimYazi)}): ${miktar(h.bakiye)}` }), el('label', { htmlFor: 'yakM', textContent: 'Yakılacak miktar' }), el('div', { className: 'r', style: 'margin-top:0' }, g, dg('Tümü', () => { g.value = TR.duz(h.bakiye, h.hane); })), el('p', { className: 's', textContent: 'Yalnızca bağlı cüzdanındaki token yanar. Havuzdaki likidite ve başkalarındaki token etkilenmez.' }), el('div', { className: 'r' }, dv));
    setTimeout(() => g.focus(), 0);
  };
  const ozet = (v, p) => {
    const s = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b);
    ic.replaceChildren(el('div', { className: 'u' }, s('Yanacak:', miktar(v) + (v === h.bakiye ? ' (cüzdanındakinin tamamı)' : '')), s('Cüzdan:', h.kimYazi), s('Ağ ücreti:', p.ucret), el('p', { textContent: p.arz ? 'Toplam arz bu miktar kadar azalır.' : `Bu kontratta yakma komutu yok. Token kimsenin açamayacağı ölü adrese gönderilir (${goster(A, OLU)}). Toplam arz rakamı aynı kalır.` }), el('p', {}, el('b', { textContent: 'Yakılan token geri gelmez.' }))),
      el('div', { className: 'r' }, dg('Kalıcı olarak yak', () => calis(() => yak(v, p)), 'a'), dg('Vazgeç', () => { yaz(''); form(); })));
  };
  const yak = async (v, p) => {
    const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag, adr, miktar: miktar(v), kimden: h.kim, durum: 'bekliyor' };
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında yakmayı onayla: ${k.miktar}`);
    try { if (A.sol) await solGonder(ag, h, v, k, yaz); else await evmGonder(A, h, p, k, yaz); }
    catch (e) { if (k.hash && k.durum === 'bekliyor') { bekleyen(k); return; } throw e; }
    yaz('Gönderildi, ağın onayı bekleniyor...'); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k))); await sonucla(k); bitti(k);
  };
  const bitti = k => {
    if (k.durum === 'bekliyor') { bekleyen(k); return; }
    if (k.durum === 'olmadi') { ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden dene', basla))); yaz('Yakma ağda gerçekleşmedi. Token cüzdanında duruyor, yalnızca ağ ücreti gitmiş olabilir.', 1); return; }
    yaz(`${k.miktar} yakıldı.`); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), ...(kaldirildi(ag, adr) ? [] : [dg('Listeden de kaldır', () => { kapat(); kaldirVeBildir(ag, adr, ad); })])));
  };
  const bekleyen = k => {
    ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden kontrol et', () => calis(async () => { yaz('Ağdan okunuyor...'); await sonucla(k, 2); bitti(k); })), dg('Bu kaydı unut, yeni yakma yap', () => { if (mesgul) return; k.durum = 'birakildi'; kaydet(k); basla(); })));
    yaz(`${k.miktar} yakma işleminin sonucu henüz belli değil. Yeniden yakmadan önce işlemi açıp bak.`, 1);
  };
  const b = liste().find(x => x.ag === ag && x.adr === adr && x.durum === 'bekliyor' && x.hash);
  if (!b) { basla(); return; }
  await calis(async () => { yaz('Önceki yakmanın sonucu okunuyor...'); await sonucla(b, 2); }); if (b.durum === 'bekliyor') bekleyen(b); else if (b.durum === 'tamam') bitti(b); else basla();
}
window.tpYak = { ac, solIslem, OLU, SOL, PROG, solRpc, solCuzdan, solDuz };
})();
