/* Token sahipleri: Tokenlerim'deki her tokenın altından açılır. Yalnızca okur: cüzdan bağlamaz, imza ve özel anahtar istemez, ücreti yoktur.
   Tron: TronGrid, olmazsa TronScan. Ethereum ve Base: Blockscout. Solana: ağın kendisi. BNB Chain'de ücretsiz bir liste sunucusu yoktur:
   tokenın transfer kayıtları ağdan geriye doğru okunur, bakiyelerin toplamı arza eşitlenince liste tamamdır. Aynı yol Blockscout yanıt vermezse Ethereum ve Base'de de denenir. */
(() => {
const T = window.tpKolay, TR = window.tpTransfer, Y = window.tpYak; if (!T || !TR || !Y || window.tpSahip) return;
const { AG, bek, hata, istek, rpc, goster, tCoz, indir, disBag } = T, { guzel, duz, miktarOku } = TR, { SOL, PROG } = Y;
const BS = { 'eth-main': 'eth', 'base-main': 'base', 'eth-sepolia': 'eth-sepolia', 'base-sepolia': 'base-sepolia' }, TG = { 'tron-main': 'https://api.trongrid.io', 'tron-nile': 'https://nile.trongrid.io' }, TS = { 'tron-main': 'https://apilist.tronscanapi.com/api', 'tron-nile': 'https://nileapi.tronscan.org/api' };
// Transfer kaydı verebilen sunucular. BNB'nin kendi sunucusu bu soruyu kapatmıştır
const KAYITRPC = { 'bsc-main': ['https://bsc-rpc.publicnode.com', 'https://bsc.drpc.org'], 'bsc-testnet': ['https://bsc-testnet-rpc.publicnode.com', 'https://bsc-testnet.drpc.org'] };
const SOLRPC = { 'sol-mainnet': ['https://solana-rpc.publicnode.com', 'https://solana-rpc.web.helium.io', 'https://solana.api.pocket.network'], 'sol-devnet': ['https://api.devnet.solana.com'] };
const SIFIR = '0x' + '0'.repeat(40), OLU = new Set([SIFIR, '0x000000000000000000000000000000000000dead', '0x0000000000000000000000000000000000000001']), TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', ENCOK = 10000, TOPLU = 2000;
let E, acik = null;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; }, hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4), sayi = n => Number(n).toLocaleString('tr-TR');
const yuzde = (a, b) => { if (!b) return '%0'; const n = Number(a * 1000000n / b) / 10000; return !a ? '%0' : n < 0.01 ? '%0,01\'den az' : '%' + n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }); };
const kes = (v, h) => { const a = h - (v >= 10n ** BigInt(h) ? 2 : 6); return guzel(a > 0 ? v / 10n ** BigInt(a) * 10n ** BigInt(a) : v, h); };
// Sunucu "çok sık sordun" derse bekleyip yeniden sorar
async function getir(u) {
  for (let n = 0; ; n++) { let y; try { y = await fetch(u, { signal: AbortSignal.timeout(25000) }); } catch (e) { if (n > 1) throw e; await bek(1500); continue; } if (y.ok) return y.json(); if ((y.status === 429 || y.status >= 500) && n < 4) { await bek(1500 * (n + 1)); continue; } throw Object.assign(new Error('HTTP ' + y.status), { kod: y.status }); }
}

/* ---------- Ethereum, Base, BNB, Tron ---------- */
async function oku(A, to, imza, ...p) {
  const I = new E.Interface(['function ' + imza]), ad = imza.split('(')[0], data = I.encodeFunctionData(ad, p), c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Bu adreste token okunamadı.'); return I.decodeFunctionResult(ad, c)[0];
}
async function tronSahip(ag, adr, ilerle, dur) {
  const l = new Map(); let iz = '', tam = false;
  try {
    for (let n = 0; n < ENCOK / 200; n++) {
      const j = await getir(`${TG[ag]}/v1/contracts/${adr}/tokens?limit=200${iz ? '&fingerprint=' + encodeURIComponent(iz) : ''}`); if (!Array.isArray(j.data)) throw 0;
      for (const x of j.data) for (const [a, v] of Object.entries(x)) try { const h = tCoz(a).toLowerCase(), m = BigInt(v); if (m > 0n) l.set(h, m); } catch { }
      ilerle(l.size); const y = j.meta?.fingerprint || ''; if (!y || y === iz || !j.data.length) { tam = true; break; } iz = y; if (dur()) break; await bek(300);
    }
    if (l.size) return { l, tam, yer: 'TronGrid' };
  } catch { l.clear(); }
  for (let b = 0; b < ENCOK; b += 50) {
    const j = await getir(`${TS[ag]}/token_trc20/holders?start=${b}&limit=50&contract_address=${adr}`), y = j.trc20_tokens || []; for (const x of y) try { const m = BigInt(x.balance); if (m > 0n) l.set(tCoz(x.holder_address).toLowerCase(), m); } catch { }
    ilerle(l.size); if (y.length < 50) { tam = true; break; } if (dur()) break; await bek(300);
  }
  return { l, tam, yer: 'TronScan' };
}
async function blockscout(ag, adr, ilerle, dur) {
  const l = new Map(), kon = new Set(), u = `https://${BS[ag]}.blockscout.com/api/v2/tokens/${adr}/holders`; let q = '', tam = false;
  for (let n = 0; n < ENCOK / 50; n++) {
    const j = await getir(u + q); if (!Array.isArray(j.items)) throw new Error('yanıt yok');
    for (const x of j.items) { const a = String(x.address?.hash || '').toLowerCase(), m = BigInt(x.value || 0); if (!/^0x[0-9a-f]{40}$/.test(a) || m <= 0n) continue; l.set(a, m); if (x.address.is_contract && !/7702/.test(x.address.proxy_type || '')) kon.add(a); }
    ilerle(l.size); if (!j.next_page_params) { tam = true; break; } if (dur()) break; q = '?' + new URLSearchParams(Object.entries(j.next_page_params).map(([k, v]) => [k, String(v ?? '')])); await bek(120);
  }
  return { l, tam, kon, yer: 'Blockscout' };
}
// Transfer kayıtlarından: en yeniden geriye gidilir. Kimsede eksi bakiye kalmayıp toplam arza eşitlenince her kayıt okunmuş demektir
async function kayittan(ag, adr, arz, ilerle, dur) {
  const A = AG[ag], L = KAYITRPC[ag] || A.rpc, m = new Map(), sor = async (a, b) => { let son; for (const u of L) try { const j = await istek({ ad: A.ad, rpc: [u] }, '', { jsonrpc: '2.0', id: 1, method: 'eth_getLogs', params: [{ address: adr, topics: [TRANSFER], fromBlock: '0x' + a.toString(16), toBlock: '0x' + b.toString(16) }] }); if (Array.isArray(j.result)) return j.result; son = j.error; } catch (e) { son = e; } throw son; };
  let ust = Number(await rpc(A, 'eth_blockNumber')), ad = 5000, tam = false, kotu = 0; const bas = ust;
  const bitti = () => { let t = 0n; for (const v of m.values()) { if (v < 0n) return false; t += v; } return t === arz && m.size > 0; };
  for (let n = 0; n < 400 && ust >= 0; n++) {
    const alt = Math.max(0, ust - ad + 1); let k; try { k = await sor(alt, ust); } catch { if (ad > 40) { ad = Math.floor(ad / 4); continue; } if (++kotu > 2) break; await bek(1500); continue; }
    kotu = 0; for (const x of k) { if (x.topics.length !== 3) continue; const v = BigInt(x.data), f = '0x' + x.topics[1].slice(26).toLowerCase(), t = '0x' + x.topics[2].slice(26).toLowerCase(); if (f !== SIFIR) m.set(f, (m.get(f) || 0n) - v); if (t !== SIFIR) m.set(t, (m.get(t) || 0n) + v); }
    ust = alt - 1; ilerle(m.size, `${sayi(bas - ust)} blok geriye gidildi.`); if (bitti()) { tam = true; break; } if (k.length < 2000 && ad < 50000) ad = Math.min(50000, ad * 2); if (dur()) break;
  }
  if (ust < 0) tam = true; if (!m.size) throw hata(`${A.ad} ağındaki ücretsiz sunucular bu tokenın transfer kayıtlarını vermedi. Eski tokenlarda bu olabilir.`);
  if (tam) return { l: new Map([...m].filter(x => x[1] > 0n)), tam, yer: 'ağın transfer kayıtları' };
  // Yarım kalan kayıttan bakiye hesaplanmaz: görülen adreslerin bakiyesi ağdan tek tek okunur
  const a = [...m.keys()].slice(0, 400), l = new Map(); for (let i = 0; i < a.length; i += 8) { await Promise.all(a.slice(i, i + 8).map(async x => { try { const v = await oku(A, adr, 'balanceOf(address) view returns (uint256)', x); if (v > 0n) l.set(x, v); } catch { } })); ilerle(l.size, 'Bakiyeler okunuyor.'); }
  return { l, tam: false, yer: 'ağın transfer kayıtları' };
}
async function kontratlar(A, l) {              // havuz, borsa, kilit gibi adresler. En büyük 40 sahip için sorulur
  const k = new Set(); await Promise.all(l.slice(0, 40).map(async ([a], i) => { await bek(i * 60); try { if (A.tron) { if ((await istek(A, '/wallet/getcontract', { value: hex41(a) }))?.bytecode) k.add(a); } else { const c = await rpc(A, 'eth_getCode', a, 'latest'); if ((c || '').length > 2 && !/^0xef0100/i.test(c)) k.add(a); } } catch { } })); return k;
}
async function agdan(ag, adr0, ilerle, dur) {
  const A = AG[ag], adr = (A.tron ? tCoz(adr0) : E.getAddress(adr0)).toLowerCase(), [sem, hane, arz] = await Promise.all([oku(A, adr, 'symbol() view returns (string)'), oku(A, adr, 'decimals() view returns (uint8)'), oku(A, adr, 'totalSupply() view returns (uint256)')]);
  let r; if (A.tron) r = await tronSahip(ag, adr0, ilerle, dur); else if (BS[ag]) try { r = await blockscout(ag, adr, ilerle, dur); if (!r.l.size) throw 0; } catch { r = await kayittan(ag, adr, arz, ilerle, dur); } else r = await kayittan(ag, adr, arz, ilerle, dur);
  const l = [...r.l].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0)), kon = r.kon || await kontratlar(A, l); kon.add(adr);
  return { ...r, A, sembol: String(sem).slice(0, 16), hane: Number(hane), arz, l: l.map(([a, v]) => ({ a: goster(A, a), v, tur: OLU.has(a) ? 'yakılmış' : kon.has(a) ? 'kontrat' : '' })) };
}

/* ---------- Solana ---------- */
async function solda(ag, mint, ad, ilerle) {
  let oz = ''; try { oz = localStorage.getItem('tp:rpc:' + ag) || ''; } catch { } const L = [...(/^https:\/\//.test(oz) ? [oz] : []), ...SOLRPC[ag]], PK = window.tpSol?.PublicKey; if (!PK) throw hata('Solana dosyası yüklenemedi. Sayfayı yenileyip yeniden dene.');
  const sor = async (m, ...p) => { let son; for (const u of L) try { const j = await istek({ ad: SOL[ag].ad, rpc: [u] }, '', { jsonrpc: '2.0', id: 1, method: m, params: p }); if (!j.error) return j.result; son = j.error; } catch (e) { son = e; } throw son; };
  const m = (await sor('getAccountInfo', mint, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value, b = m?.data?.parsed; if (!m || !PROG.includes(m.owner) || b?.type !== 'mint') throw hata('Bu adreste token okunamadı.');
  ilerle(0, 'Solana\'dan bütün hesaplar isteniyor.'); let y; try { y = await sor('getProgramAccounts', m.owner, { encoding: 'base64', commitment: 'confirmed', dataSlice: { offset: 32, length: 40 }, filters: [...(m.owner === PROG[0] ? [{ dataSize: 165 }] : []), { memcmp: { offset: 0, bytes: mint } }] }); } catch { }
  if (!Array.isArray(y)) throw hata('Ücretsiz Solana sunucuları sahip listesini vermedi. Üstteki RPC düğmesinden kendi RPC adresini (örneğin Helius\'un ücretsiz adresi) ekleyip yeniden dene.');
  const h = new Map(); for (const x of y) { const d = Uint8Array.from(atob(x.account.data[0]), c => c.charCodeAt(0)); if (d.length !== 40) continue; const v = new DataView(d.buffer).getBigUint64(32, true); if (!v) continue; const a = E.encodeBase58(d.slice(0, 32)); h.set(a, (h.get(a) || 0n) + v); }
  const l = [...h].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
  return { A: SOL[ag], tam: true, yer: 'Solana ağı', sembol: String(ad || (b.info.extensions || []).find(x => x.extension === 'tokenMetadata')?.state?.symbol || 'token').slice(0, 16), hane: b.info.decimals, arz: BigInt(b.info.supply), l: l.map(([a, v]) => { let c = false; try { c = PK.isOnCurve(new PK(a).toBytes()); } catch { } return { a, v, tur: /^1{32}$|^1nc1nerator/.test(a) ? 'yakılmış' : c ? '' : 'kontrat' }; }) };
}

/* ---------- pencere (biçimi yak.js'inkidir) ---------- */
document.head.append(el('style', { textContent: '#yakKutu.sh{width:min(680px,100%)}#yakKutu.sh input:not([type=checkbox]){width:100%}#yakKutu.sh button.a{background:#e0115f;border-color:#e0115f}#yakKutu.sh .sa{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}#yakKutu.sh .sa div{padding:10px 12px;border-radius:10px;background:light-dark(#eef1f9,#16234b);font-size:13px}#yakKutu.sh .sa b{display:block;font-size:20px}#yakKutu.sh .tb{max-height:320px;overflow:auto;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;margin-top:12px}#yakKutu.sh table{width:100%;border-collapse:collapse;font-size:14px}#yakKutu.sh th,#yakKutu.sh td{padding:8px 10px;text-align:start;border-bottom:1px solid light-dark(#d0d8e8,#33457a);white-space:nowrap}#yakKutu.sh th{position:sticky;top:0;background:light-dark(#fff,#0f1b3d)}#yakKutu.sh td.n,#yakKutu.sh th.n{text-align:end;font-variant-numeric:tabular-nums}#yakKutu.sh td a{color:inherit}#yakKutu.sh label.c{display:flex;gap:10px;align-items:flex-start;font-weight:400;font-size:15px}#yakKutu.sh label.c input{flex:none;width:22px;height:22px;min-height:22px;margin:1px 0 0;accent-color:#e0115f}#yakKutu.sh select{width:100%;min-height:48px;margin:0;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}' }));
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; }, var_ = ag => !!(AG[ag] || SOL[ag]);
// Süzülen kişiler. en: en az bu kadarı olanlar; kon: kontratları çıkar; ben: çıkarılacak cüzdanlar
const suz = (l, { en = 0n, kon = true, ben = [] }) => l.filter(x => x.v >= en && x.tur !== 'yakılmış' && !(kon && x.tur === 'kontrat') && !ben.includes(x.a.toLowerCase()));
const csv = (r, l) => '\uFEFF' + ['sıra;adres;miktar;arzdaki pay (%);tür', ...l.map((x, i) => [i + 1, x.a, duz(x.v, r.hane), r.arz ? (Number(x.v * 100000000n / r.arz) / 1000000).toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 6 }) : '', x.tur || 'cüzdan'].join(';'))].join('\r\n');
async function ac(ag, adr, ad) {
  const A = AG[ag] || SOL[ag]; if (!A || acik || document.getElementById('yakOrtu')) return; const onceki = document.activeElement; let durdu = false;
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), bas = el('h2', { id: 'yakBas', textContent: `${ad || 'Token'} sahipleri`, tabIndex: -1 }), kap = dg('Kapat', () => kapat());
  const k_ = el('div', { id: 'yakKutu', className: 'sh' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'Gerçek ağ'}: ${A.ad} · ${adr}` }), d, ic, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); }, kapat = () => { durdu = true; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); }, yaz = (m, h) => { d.textContent = m || ''; d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  const basla = async () => {
    durdu = false; let yeter = false; const db = dg('Bu kadarı yeter', () => { yeter = true; db.disabled = true; }); ic.replaceChildren(el('div', { className: 'r' }, db)); db.hidden = true; yaz('Sahipler okunuyor...');
    try { E ||= await T.ethers(); const ilerle = (n, ek) => { if (durdu) return; db.hidden = !n; yaz(`Sahipler okunuyor: ${sayi(n)} adres. ${ek || ''}`.trim()); }, r = A.sol ? await solda(ag, adr, ad, ilerle) : await agdan(ag, adr, ilerle, () => yeter || durdu); if (durdu) return; if (!r.l.length) throw hata('Bu tokenın sahibi bulunamadı. Yeni kurulduysa birkaç dakika sonra yeniden dene.'); yaz(''); liste(r); }
    catch (e) { if (durdu) return; yaz(e?.bizim ? e.message : 'Liste sunucusu şu an yanıt vermedi. Birazdan yeniden dene.', 1); ic.replaceChildren(el('div', { className: 'r' }, dg('Yeniden dene', basla, 'a'))); }
  };
  const liste = r => {
    const canli = r.l.filter(x => x.tur !== 'yakılmış'), kisi = canli.filter(x => !x.tur), top = l => l.reduce((t, x) => t + x.v, 0n), yak = top(r.l.filter(x => x.tur === 'yakılmış')), kutu = (b, a) => el('div', {}, el('b', { textContent: b }), a);
    const en = el('input', { id: 'shE', inputMode: 'decimal', autocomplete: 'off', placeholder: 'örnek: 100' }), kc = el('input', { type: 'checkbox', checked: true, id: 'shK' }), cu = el('input', { id: 'shB', autocomplete: 'off', spellcheck: false, placeholder: 'kendi cüzdan adresin' }), sonuc = el('p', { className: 's' }), tb = el('tbody'), ms = el('select', { id: 'shM' }, new Option('Herkese aynı miktar', 'es'), new Option('Elindekinin yüzdesi kadar', 'yu')), mk = el('input', { id: 'shV', inputMode: 'decimal', autocomplete: 'off', placeholder: 'örnek: 10' }), ml = el('label', { htmlFor: 'shV', textContent: 'Kişi başı miktar' }), gd = el('p', { className: 's' }); gd.setAttribute('role', 'status'); sonuc.setAttribute('role', 'status');
    try { cu.value = localStorage.getItem('tp-sahip-ben-' + (A.sol ? 'sol' : A.tron ? 'tron' : 'evm')) || ''; } catch { }
    let s = []; const ex = a => A.sol ? `https://solscan.io/account/${a}${A.test ? '?cluster=devnet' : ''}` : A.ex + (A.tron ? '/address/' : '/address/') + a;
    const suzgec = () => {
      let e = 0n; gd.textContent = ''; try { if (en.value.trim()) e = miktarOku(en.value, r.hane); } catch (x) { sonuc.textContent = x.message; return; } const ben = cu.value.split(/[\s,;]+/).filter(Boolean).map(x => x.toLowerCase()); s = suz(r.l, { en: e, kon: kc.checked, ben }); try { localStorage.setItem('tp-sahip-ben-' + (A.sol ? 'sol' : A.tron ? 'tron' : 'evm'), cu.value.trim()); } catch { }
      sonuc.textContent = `${sayi(s.length)} adres seçildi, toplam ${kes(top(s), r.hane)} ${r.sembol} tutuyorlar.${s.length > 100 ? ' Aşağıda ilk 100\'ü görünüyor, dosyada hepsi var.' : ''}`;
      tb.replaceChildren(...s.slice(0, 100).map((x, i) => el('tr', {}, el('td', { textContent: i + 1 }), el('td', {}, el('a', { href: ex(x.a), target: '_blank', rel: 'noopener noreferrer', textContent: kisa(x.a), title: x.a }), x.tur ? ` · ${x.tur}` : ''), el('td', { className: 'n', textContent: kes(x.v, r.hane) }), el('td', { className: 'n', textContent: yuzde(x.v, r.arz) }))));
    };
    en.oninput = cu.oninput = suzgec; kc.onchange = suzgec; ms.onchange = () => { ml.textContent = ms.value === 'es' ? 'Kişi başı miktar' : 'Yüzde kaçı kadar'; mk.placeholder = ms.value === 'es' ? 'örnek: 10' : 'örnek: 5'; gd.textContent = ''; };
    const aktar = async () => {
      gd.textContent = ''; try {
        if (!s.length) throw hata('Seçili kişi yok. Süzgeci değiştir.'); if (s.length > TOPLU) throw hata(`Toplu Gönderim bir kerede en çok ${sayi(TOPLU)} kişi alır, ${sayi(s.length)} kişi seçili. "En az" miktarını yükselt.`); if (!window.tpToplu?.doldur) throw hata('Toplu Gönderim yüklenemedi. Sayfayı yenileyip yeniden dene.');
        let l; if (ms.value === 'es') { const v = duz(miktarOku(mk.value, r.hane), r.hane); l = s.map(x => [x.a, v]); } else { const y = miktarOku(mk.value, 4), b = 10n ** BigInt(Math.max(0, r.hane - 6)); l = s.map(x => [x.a, x.v * y / 1000000n / b * b]).filter(x => x[1] > 0n).map(([a, v]) => [a, duz(v, r.hane)]); if (!l.length) throw hata('Bu yüzdeyle kimseye gidecek miktar kalmıyor. Yüzdeyi yükselt.'); }
        kapat(); await window.tpToplu.doldur(adr, l);
      } catch (x) { gd.textContent = x?.bizim ? x.message : 'Aktarılamadı, yeniden dene.'; }
    };
    const il10 = kisi.slice(0, 10), tarih = new Date().toISOString().slice(0, 10);
    ic.replaceChildren(...(r.tam ? [] : [el('p', { className: 'd h', textContent: 'Liste eksik olabilir: bütün kayıtlar okunamadı. Görünen bakiyeler doğrudur, ama burada olmayan sahipler olabilir.' })]),
      el('div', { className: 'sa' }, kutu(sayi(kisi.length), 'cüzdan'), kutu(yuzde(top(il10), r.arz), 'en büyük 10 cüzdanın payı'), kutu(yuzde(top(canli.filter(x => x.tur === 'kontrat')), r.arz), 'havuz ve kontratlarda'), kutu(yuzde(yak, r.arz), 'yakım adresinde')),
      el('label', { htmlFor: 'shE', textContent: `En az kaç ${r.sembol} tutanlar (isteğe bağlı)` }), en, el('label', { htmlFor: 'shB', textContent: 'Listeden çıkarılacak cüzdanların (isteğe bağlı)' }), cu, el('label', { className: 'c', htmlFor: 'shK' }, kc, el('span', { textContent: 'Havuz, borsa ve diğer kontratları çıkar' })), sonuc,
      el('div', { className: 'tb' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: '#' }), el('th', { textContent: 'Adres' }), el('th', { className: 'n', textContent: 'Miktar' }), el('th', { className: 'n', textContent: 'Pay' }))), tb)),
      el('div', { className: 'r' }, dg('Excel\'e indir (CSV)', () => indir(`${r.sembol.replace(/[^\p{L}\p{N}_-]/gu, '') || 'token'}-sahipler-${tarih}.csv`, new Blob([csv(r, s)], { type: 'text/csv;charset=utf-8' }))), dg('Yenile', basla)),
      el('label', { htmlFor: 'shM', textContent: 'Bu kişilere token gönder' }), ms, ml, mk, gd, el('div', { className: 'r' }, dg('Toplu Gönderim\'e aktar', aktar, 'a')), el('p', { className: 's', textContent: `Aktarınca hiçbir şey gönderilmez: liste Toplu Gönderim'de açılır, orada kontrol edip onaylarsın. Başka bir token göndermek istersen orada seçebilirsin. Kaynak: ${r.yer}.` }));
    suzgec();
  };
  basla();
}
const dugme = (ag, adr, ad) => var_(ag) ? [dg('Sahipler', () => ac(ag, adr, ad))] : [];
window.tpSahip = { ac, dugme, suz, csv, sina: async (ag, adr) => { E ||= await T.ethers(); return AG[ag] ? agdan(ag, adr, () => {}, () => true) : solda(ag, adr, '', () => {}); } };   // sina: testler yalnızca okur
})();
