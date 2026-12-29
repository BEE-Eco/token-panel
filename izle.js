/* Canlı izleme: token sayfasında (token.html) ve paneldeki İzleme ekranında kullanılır. Yalnızca okur: cüzdan bağlamaz, imza ya da anahtar istemez.
   Fiyat, likidite ve grafik DexScreener'dan; son alım satımlar ve holder sayısı GeckoTerminal'den; bakiye doğrudan ağdan gelir. */
(() => {
if (window.tpIzle) return;
const AGLAR = {
  'eth-main': { ad: 'Ethereum', ds: 'ethereum', gt: 'eth', para: 'ETH', od: 18, ex: 'https://etherscan.io/tx/', rpc: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'], usdt: ['dac17f958d2ee523a2206206994597c13d831ec7', 6] },
  'base-main': { ad: 'Base', ds: 'base', gt: 'base', para: 'ETH', od: 18, ex: 'https://basescan.org/tx/', rpc: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'], usdt: ['833589fcd6edb6e08f4c7c32d4f71b54bda02913', 6, 'USDC'] },
  'bsc-main': { ad: 'BNB Chain', ds: 'bsc', gt: 'bsc', para: 'BNB', od: 18, ex: 'https://bscscan.com/tx/', rpc: ['https://bsc-dataseed.bnbchain.org', 'https://bsc-rpc.publicnode.com'], usdt: ['55d398326f99059ff775485246999027b3197955', 18] },
  'tron-main': { ad: 'Tron', ds: 'tron', gt: 'tron', tron: 1, para: 'TRX', od: 6, ex: 'https://tronscan.org/#/transaction/', rpc: ['https://tron-rpc.publicnode.com', 'https://api.trongrid.io'], usdt: ['a614f803b6fd780986a42c78ec9c7f77e6ded13c', 6] },
  'sol-mainnet': { ad: 'Solana', ds: 'solana', gt: 'solana', sol: 1, para: 'SOL', od: 9, ex: 'https://solscan.io/tx/', rpc: ['https://solana-rpc.publicnode.com', 'https://solana-rpc.web.helium.io', 'https://solana.api.pocket.network'], usdt: ['Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 6] }
};
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const ALF = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const onalti = a => /^0x[0-9a-f]{40}$/i.test(a) ? a.slice(2).toLowerCase() : /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a) ? [...a].reduce((n, c) => n * 58n + BigInt(ALF.indexOf(c)), 0n).toString(16).padStart(50, '0').slice(2, 42) : '';
const adrUygun = (ag, a) => { const A = AGLAR[ag]; return !!A && typeof a === 'string' && (A.sol ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a) : A.tron ? /^T/.test(a) && !!onalti(a) : /^0x/i.test(a) && !!onalti(a)); };
const ayni = (a, b) => /^0x/i.test(a || '') ? a.toLowerCase() === String(b).toLowerCase() : a === b;
const say = (n, h = 4) => { if (!Number.isFinite(n)) return '?'; if (!n) return '0'; const m = Math.abs(n), b = m < 1 ? Math.min(18, h - 1 - Math.floor(Math.log10(m))) : m < 1000 ? 2 : 0; return n.toLocaleString('tr-TR', { maximumFractionDigits: b }); };
const dolar = n => say(n) + ' dolar', yuzde = n => `%${n > 0 ? '+' : ''}${n.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
const getir = async u => { const y = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(12000) }); if (!y.ok) throw Object.assign(new Error('HTTP ' + y.status), { kod: y.status }); return y.json(); };
const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } }, yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

// Her token için en çok likiditesi olan havuz. Dönen: Map(adres -> havuz)
async function fiyatlar(ag, adresler) {
  const m = new Map();
  for (let i = 0; i < adresler.length; i += 30) for (const p of await getir(`https://api.dexscreener.com/tokens/v1/${AGLAR[ag].ds}/${adresler.slice(i, i + 30).join(',')}`) || []) {
    const a = adresler.find(x => ayni(x, p.baseToken?.address)); if (a && Number(p.priceUsd) > 0 && (p.liquidity?.usd || 0) >= (m.get(a)?.liquidity?.usd || -1)) m.set(a, p);
  }
  return m;
}
// Tek tokenın bütün havuzları: fiyat en işlek havuzdan, likidite, hacim ve işlem sayısı hepsinin toplamı
async function havuzlar(ag, adr) {
  const l = (await getir(`https://api.dexscreener.com/token-pairs/v1/${AGLAR[ag].ds}/${adr}`) || []).filter(p => ayni(adr, p.baseToken?.address) && Number(p.priceUsd) > 0); if (!l.length) return null;
  const top = f => l.reduce((t, p) => t + (Number(f(p)) || 0), 0), en = l.reduce((a, b) => ((b.volume?.h24 || 0) - (a.volume?.h24 || 0) || (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0)) > 0 ? b : a);
  return { ...en, sayi: l.length, liquidity: { usd: top(p => p.liquidity?.usd) }, volume: { h24: top(p => p.volume?.h24) }, txns: { h24: { buys: top(p => p.txns?.h24?.buys), sells: top(p => p.txns?.h24?.sells) } } };
}
async function hareketler(ag, havuz, adr) {
  return ((await getir(`https://api.geckoterminal.com/api/v2/networks/${AGLAR[ag].gt}/pools/${encodeURIComponent(havuz)}/trades`)).data || []).map(x => x.attributes).map(x => {
    const al = ayni(x.to_token_address, adr), sat = ayni(x.from_token_address, adr); if (!al && !sat) return null;
    return { al, usd: Number(x.volume_in_usd), miktar: Number(al ? x.to_token_amount : x.from_token_amount), t: Date.parse(x.block_timestamp), no: x.tx_hash, kim: x.tx_from_address || '' };
  }).filter(Boolean).sort((a, b) => b.t - a.t);
}
async function bakiyeler(ag, adr, cuzdan) {      // { token, para, usdt } okunamayan alan undefined
  const A = AGLAR[ag]; const dene = async f => { for (const u of A.rpc) try { return await f(u); } catch { } return undefined; };
  const at = async (u, g) => { const y = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g), signal: AbortSignal.timeout(12000) }), j = await y.json(); if (!y.ok || j.error) throw 0; return j; };
  const rpc = (u, method, ...params) => at(u, { jsonrpc: '2.0', id: 1, method, params }).then(j => { if (j.result === undefined) throw 0; return j.result; });
  if (A.sol) {
    const tk = mint => dene(async u => (await rpc(u, 'getTokenAccountsByOwner', cuzdan, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' })).value.reduce((t, x) => t + Number(x.account.data.parsed.info.tokenAmount.uiAmountString), 0));
    const [token, para, usdt] = await Promise.all([tk(adr), dene(async u => (await rpc(u, 'getBalance', cuzdan)).value / 1e9), tk(A.usdt[0])]); return { token, para, usdt };
  }
  const w = onalti(cuzdan), cagir = (k, veri) => dene(async u => { const r = A.tron ? (await at(u + '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: '41' + k, data: veri })).constant_result?.[0] : (await rpc(u, 'eth_call', { to: '0x' + k, data: '0x' + veri }, 'latest')).slice(2); if (!r) throw 0; return BigInt('0x' + r.slice(0, 64)); });
  const T = onalti(adr), [ham, hane, us, para] = await Promise.all([cagir(T, '70a08231' + w.padStart(64, '0')), cagir(T, '313ce567'), cagir(A.usdt[0], '70a08231' + w.padStart(64, '0')), dene(async u => A.tron ? (await at(u + '/wallet/getaccount', { address: '41' + w })).balance || 0 : Number(BigInt(await rpc(u, 'eth_getBalance', '0x' + w, 'latest'))))]);
  return { token: ham === undefined || hane === undefined ? undefined : Number(ham) / 10 ** Number(hane), usdt: us === undefined ? undefined : Number(us) / 10 ** A.usdt[1], para: para === undefined ? undefined : para / 10 ** A.od };
}
const grafikAdr = (ag, havuz, koyu) => `https://dexscreener.com/${AGLAR[ag].ds}/${encodeURIComponent(havuz)}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=${koyu ? 'dark' : 'light'}&theme=${koyu ? 'dark' : 'light'}&chartStyle=1&chartType=usd&interval=5`;

const STIL = `:host{display:block;font:16px/1.5 system-ui,sans-serif;--c:light-dark(#d0d8e8,#2a3a68);--m:light-dark(#5a6788,#9aa6c6);--y:light-dark(#0a7a45,#5fd39b);--k:light-dark(#b3123f,#ff8fae);--z:light-dark(#eef1f7,#070f26)}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
p{margin:0}.s{color:var(--m);font-size:14px}.f{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}.f b{font-size:30px;line-height:1.2;overflow-wrap:anywhere}.y{color:var(--y);font-weight:700}.k{color:var(--k);font-weight:700}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0}dt{color:var(--m);font-size:13px}dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}
button,a.d{display:inline-flex;align-items:center;justify-content:center;min-height:46px;font:inherit;font-weight:700;border:1px solid var(--c);border-radius:10px;background:none;color:inherit;padding:8px 14px;cursor:pointer;text-decoration:none}:focus-visible{outline:3px solid #e0115f;outline-offset:2px}
iframe{display:block;width:100%;height:380px;border:0;border-radius:10px;margin-top:10px;background:var(--z)}h3{font-size:16px;margin:20px 0 4px}
ul{list-style:none;margin:0;padding:0;max-height:340px;overflow:auto}li{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;padding:9px 0;border-top:1px solid var(--c);font-size:15px;font-variant-numeric:tabular-nums}li a{color:inherit}li .s{text-align:right}li.b{background:light-dark(#fff4d6,#33290c);padding-inline:8px;border-radius:6px}
label{display:block;font-weight:700;font-size:14px;margin:10px 0 4px}input{width:100%;min-height:46px;font:inherit;border:1px solid var(--c);border-radius:10px;padding:8px 12px;background:var(--z);color:inherit}`;
const gecen = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'az önce' : s < 3600 ? Math.floor(s / 60) + ' dk önce' : Math.floor(s / 3600) + ' sa önce'; };

/* Bir tokenın canlı bölümü. o: { ag, adr, sembol, ilk(p): fiyat ilk gelince }. Dönen: durdur() */
function kur(yer, o) {
  const A = AGLAR[o.ag], kok = yer.shadowRoot || yer.attachShadow({ mode: 'open' }), sem = () => o.sembol || p?.baseToken?.symbol || 'token'; let p = null, dur = false, liste = [], b = null, bz = 0, hz = 0, nf = 0, nh = 0;
  const f = el('p', { className: 'f' }), ds = el('p', { className: 's' }), dl = el('dl'), g = el('button', { type: 'button', textContent: 'Grafiği göster' }), gy = el('div'), hb = el('h3', { textContent: 'Son alım ve satışlar' }), hd = el('p', { className: 's' }), ul = el('ul');
  const cb = el('h3', { textContent: 'Benim cüzdanım' }), ck = 'tp-izle-cuzdan-' + (A.sol ? 'sol' : A.tron ? 'tron' : 'evm'), ak = `tp-izle-alis-${o.ag}-${o.adr}`;
  const ci = el('input', { id: 'c', autocomplete: 'off', spellcheck: false, value: oku(ck, ''), placeholder: A.sol ? 'Phantom adresin' : A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres' }), ai = el('input', { id: 'a', inputMode: 'decimal', autocomplete: 'off', value: oku(ak, ''), placeholder: 'boş kalabilir' }), cd = el('dl'), cn = el('p', { className: 's' });
  dl.hidden = g.hidden = hb.hidden = true; cd.hidden = true; ds.setAttribute('role', 'status'); kok.replaceChildren(el('style', { textContent: STIL }), f, ds, dl, g, gy, hb, hd, ul, cb, el('label', { htmlFor: 'c', textContent: 'Cüzdan adresin' }), ci, el('label', { htmlFor: 'a', textContent: 'Alış fiyatın (dolar)' }), ai, cd, cn);
  cn.textContent = 'Adresin yalnızca bu cihazda saklanır, bakiye doğrudan ağdan okunur. İzlemek için kimse gizli kelimelerini istemez, isteyen dolandırıcıdır.';
  const kutu = (l, d) => d.replaceChildren(...l.flatMap(([a, v, c]) => v === undefined ? [] : [el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: v, className: c || '' }))]));
  const ozet = () => {
    const n24 = Date.now() - 86400000, l = liste.filter(x => x.t > n24);
    kutu([[p.sayi > 1 ? `Likidite (${p.sayi} havuz)` : 'Likidite', p.liquidity?.usd === undefined ? undefined : dolar(p.liquidity.usd)], ['24 saatlik hacim', p.volume?.h24 === undefined ? undefined : dolar(p.volume.h24)], ['24 saatte alım', p.txns?.h24 ? say(p.txns.h24.buys) : undefined], ['24 saatte satış', p.txns?.h24 ? say(p.txns.h24.sells) : undefined], ['Piyasa değeri', p.marketCap ? dolar(p.marketCap) : undefined], ...(b ? [['Holder', b.sayi ? say(b.sayi) : undefined], ['İlk 10 cüzdanın payı', b.on ? yuzde(b.on).replace('+', '') : undefined]] : [])], dl);
  };
  const fiyatCiz = () => { const d = p.priceChange?.h24, u = Number(p.priceUsd); f.replaceChildren(el('b', { textContent: dolar(u) }), ...(d === undefined ? [] : [el('span', { className: d < 0 ? 'k' : 'y', textContent: `${yuzde(d)} (24 saat)` })])); dl.hidden = g.hidden = hb.hidden = false; ozet(); cuzCiz(); };
  const listeCiz = () => { const gor = liste.slice(0, 30), orta = gor.length ? [...gor].sort((x, y) => x.usd - y.usd)[gor.length >> 1].usd : 0, sinir = Math.max(100, orta * 5); ul.replaceChildren(...gor.map(x => el('li', { className: x.usd >= sinir ? 'b' : '' }, el('span', { className: x.al ? 'y' : 'k', textContent: x.al ? 'Alım' : 'Satış' }), el('span', { textContent: `${dolar(x.usd)} · ${say(x.miktar)} ${sem()}` }), el('a', { className: 's', href: A.ex + encodeURIComponent(x.no), target: '_blank', rel: 'noopener noreferrer', textContent: gecen(x.t) })))); hd.textContent = liste.length ? [p?.sayi > 1 ? 'En işlek havuzdaki işlemler.' : '', gor.some(x => x.usd >= sinir) ? 'Sarı satırlar diğerlerinden çok büyük işlemlerdir.' : ''].join(' ').trim() : 'Son 24 saatte alım ya da satış yok.'; };
  let cu = null; const cuzCiz = () => {
    if (!cu) { cd.hidden = true; return; } const u = p ? Number(p.priceUsd) : 0, al = Number(ai.value.trim().replace(',', '.')), d = cu.token === undefined ? undefined : cu.token * u;
    kutu([[sem(), cu.token === undefined ? 'okunamadı' : say(cu.token)], ['Değeri', u && d !== undefined ? dolar(d) : undefined], [A.usdt[2] || 'USDT', cu.usdt === undefined ? 'okunamadı' : say(cu.usdt)], [A.para, cu.para === undefined ? 'okunamadı' : say(cu.para)], ...(al > 0 && u ? [['Kâr / zarar', yuzde((u / al - 1) * 100) + (d ? ` (${dolar(d - cu.token * al)})` : ''), u < al ? 'k' : 'y']] : [])], cd); cd.hidden = false;
  };
  let sira = 0; const cuzOku = async () => { const a = ci.value.trim(), no = ++sira; if (!a) { cu = null; cuzCiz(); return; } if (!adrUygun(o.ag, a)) { cu = null; cuzCiz(); cn.textContent = `Bu bir ${A.ad} adresi değil.`; return; } const r = await bakiyeler(o.ag, o.adr, a); if (no !== sira || dur) return; cu = r; cn.textContent = 'Adresin yalnızca bu cihazda saklanır, bakiye doğrudan ağdan okunur. İzlemek için kimse gizli kelimelerini istemez, isteyen dolandırıcıdır.'; cuzCiz(); };
  ci.onchange = () => { const a = ci.value.trim(); if (!a || adrUygun(o.ag, a)) yaz(ck, a); cuzOku(); }; ai.oninput = () => { yaz(ak, ai.value.trim()); cuzCiz(); };
  g.onclick = () => { if (gy.firstChild) { gy.replaceChildren(); g.textContent = 'Grafiği göster'; return; } if (!p) return; gy.append(el('iframe', { src: grafikAdr(o.ag, p.pairAddress, matchMedia('(prefers-color-scheme:dark)').matches), title: sem() + ' fiyat grafiği', referrerPolicy: 'no-referrer' })); g.textContent = 'Grafiği gizle'; };
  const tur = async () => {
    if (dur) return; if (!document.hidden && yer.isConnected) {
      const an = Date.now();
      if (an >= nf) try { const y = await havuzlar(o.ag, o.adr); if (dur) return; nf = Date.now() + 10000; const ilk = !p && y; if (y) { p = y; fiyatCiz(); if (ilk) o.ilk?.(y); } ds.textContent = y ? `Canlı · ${new Date().toLocaleTimeString('tr-TR')}` : p ? 'Fiyat şu an gelmiyor, son bilinen gösteriliyor.' : 'Fiyatı henüz görünmüyor. Havuz açılıp ilk alım gelince burada çıkar, sayfa kendiliğinden bakmayı sürdürür.'; }
        catch { nf = Date.now() + 20000; ds.textContent = p ? 'Bağlantı kesildi, son bilinen fiyat gösteriliyor. Yeniden deneniyor.' : 'Fiyat sitesi yanıt vermedi, yeniden deneniyor.'; }
      if (p && an >= nh) try { liste = await hareketler(o.ag, p.pairAddress, o.adr); if (dur) return; nh = Date.now() + 30000; listeCiz(); ozet(); } catch { nh = Date.now() + 60000; if (!liste.length) hd.textContent = 'Son işlemler şu an okunamadı, bir dakika sonra yeniden denenecek.'; }
      if (p && an >= bz) { bz = Date.now() + 600000; getir(`https://api.geckoterminal.com/api/v2/networks/${A.gt}/tokens/${o.adr}/info`).then(j => { const h = j.data?.attributes?.holders; if (!dur && h) { b = { sayi: Number(h.count) || 0, on: (x => x > 0 && x <= 100 ? x : 0)(Number(h.distribution_percentage?.top_10)) }; ozet(); } }).catch(() => { bz = Date.now() + 120000; }); }
      if (an >= hz) { hz = Date.now() + 30000; cuzOku().catch(() => {}); }
    }
    if (!dur) zam = setTimeout(tur, 2000);
  };
  let zam = 0; f.replaceChildren(el('span', { className: 's', textContent: 'Fiyat okunuyor...' })); tur();
  return () => { dur = true; clearTimeout(zam); };
}
window.tpIzle = { AGLAR, kur, fiyatlar, adrUygun, onalti, say, dolar, yuzde, oku, yaz, el };
})();
