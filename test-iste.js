/* Test İste: deneme ağları için ücretsiz test parası isteme düğmesi. kolay-uret.js ve yak.js'ten sonra yüklenir.
   Solana Devnet'te istek panelden gider. Diğer ağların muslukları robot denetimi istediği için adres kopyalanır ve ağın musluğu açılır.
   Gerçek ağ seçiliyken o ağın deneme ağı kullanılır. Özel anahtar istemez, işlem imzalatmaz. */
(() => {
const T = window.tpKolay, net = document.getElementById('net');
if (!T || !net || window.tpTestIste) return;
const { AG, agAnahtar, bek, hata, bagla, goster, tCoz } = T;
const MUSLUK = {
  'sol-devnet':   { ad: 'Solana Devnet', para: 'SOL', m: [['Solana musluğunu aç', 'https://faucet.solana.com/']] },
  'eth-sepolia':  { m: [['Alchemy musluğunu aç', 'https://www.alchemy.com/faucets/ethereum-sepolia'], ['PoW musluğunu aç', 'https://sepolia-faucet.pk910.de/']], not: 'Alchemy, cüzdanında gerçek ağda en az 0,001 ETH ve işlem geçmişi ister. PoW musluğu bakiye istemez, tarayıcın bir süre hesap yapar.' },
  'base-sepolia': { m: [['Alchemy musluğunu aç', 'https://www.alchemy.com/faucets/base-sepolia']] },
  'bsc-testnet':  { m: [['BNB musluğunu aç', 'https://www.bnbchain.org/en/testnet-faucet']], not: 'Bu musluk cüzdanında gerçek ağda en az 0,002 BNB ister.' },
  'tron-nile':    { m: [['Nile musluğunu aç', 'https://nileex.io/join/getJoinPage']] }
};
const DENEME = { 'eth-main': 'eth-sepolia', 'base-main': 'base-sepolia', 'bsc-main': 'bsc-testnet', 'tron-main': 'tron-nile', 'sol-mainnet': 'sol-devnet' };
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const secili = () => agAnahtar() || (/^sol-/.test(net.value) ? net.value : '');

function ac() {
  const ag = secili(), hedef = DENEME[ag] || ag, M = MUSLUK[hedef]; if (!M || document.getElementById('testIste')) return;
  const sol = hedef === 'sol-devnet', A = sol ? M : AG[hedef]; let E;
  const g = el('input', { id: 'testAdr', autocomplete: 'off', autocapitalize: 'off', spellcheck: false }), d = el('p'); d.setAttribute('role', 'status');
  const yaz = (...m) => d.replaceChildren(...m);
  const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
  const hazir = sol ? Promise.resolve() : T.ethers().then(x => { E = x; });
  hazir.catch(e => yaz(e.message));
  const adres = () => {
    const a = g.value.trim();
    if (!a) throw hata('Önce cüzdan adresini yaz ya da "Cüzdanımdan al"a bas.');
    if (!sol && !E) throw hata('Dosyalar yükleniyor, birkaç saniye sonra yeniden bas.');
    try { if (sol) { if (new window.tpSol.PublicKey(a).toString() !== a) throw 0; } else if (A.tron) { if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) throw 0; tCoz(a); } else E.getAddress(a); }
    catch { throw hata(`Bu geçerli bir ${A.ad} adresi değil.`); }
    return a;
  };
  const al = dg('Cüzdanımdan al', async () => {
    al.disabled = true; yaz('Cüzdanında bağlantıyı onayla...');
    try {
      if (sol) { const w = window.tpYak.solCuzdan(); if (!w.publicKey) await w.connect(); g.value = w.publicKey?.toString() || ''; }
      else { await hazir; const S = AG[ag]; g.value = goster(S, (await bagla(S)).adr); }
      yaz('');
    } catch (e) { yaz(e?.code === 4001 || /reject|cancel|denied/i.test(e?.message || '') ? 'Cüzdanda onaylamadın.' : e?.message || String(e)); }
    al.disabled = false;
  });
  const git = M.m.map(([ad, url], i) => dg(ad, () => {
    let a; try { a = adres(); } catch (e) { yaz(e.message); return; }
    const acilan = 'Musluk yeni sekmede açıldı. ';
    navigator.clipboard.writeText(a).then(() => yaz(acilan + 'Adresin kopyalandı, oraya yapıştır.'), () => yaz(acilan + 'Adres kopyalanamadı, buradan elle kopyala.'));
    window.open(url, '_blank', 'noopener');
  }, !sol && !i ? 'a' : ''));
  const iste = sol && dg('1 test SOL iste', async () => {
    let a; try { a = adres(); } catch (e) { yaz(e.message); return; }
    iste.disabled = true; yaz('Test SOL isteniyor...');
    const { solRpc } = window.tpYak; let h;
    try { h = await solRpc(hedef, 'requestAirdrop', a, 1e9); }
    catch { yaz('Solana sunucusu şu an test SOL vermedi. Günlük sınır dolmuş olabilir. Aşağıdaki musluğu dene.'); iste.disabled = false; return; }
    const bag = el('a', { href: `https://explorer.solana.com/tx/${h}?cluster=devnet`, target: '_blank', rel: 'noopener', textContent: 'İşlemi aç' });
    yaz('İstek gönderildi, onay bekleniyor... ', bag);
    let s = null;
    for (let n = 0; n < 20 && !s; n++) {
      await bek(1500);
      try { const x = (await solRpc(hedef, 'getSignatureStatuses', [h]))?.value?.[0]; if (x?.err) s = 'hata'; else if (/confirmed|finalized/.test(x?.confirmationStatus || '')) s = 'tamam'; } catch { }
    }
    yaz(s === 'tamam' ? '1 test SOL cüzdanına geldi. ' : s === 'hata' ? 'İstek ağda başarısız oldu, test SOL gelmedi. ' : 'Onay henüz görülmedi. Durumu bağlantıdan izle. ', bag);
    iste.disabled = false;
  }, 'a');
  const w = el('dialog', { id: 'testIste' },
    el('h2', { textContent: `Test ${A.para} iste · ${A.ad}` }),
    el('p', { textContent: (hedef !== ag ? `Gerçek ağda ücretsiz para verilmez. Test parası ${A.ad} ağına gelir. ` : '') + 'Test parasının gerçek değeri yoktur.' }),
    el('label', { htmlFor: 'testAdr', textContent: 'Cüzdan adresi' }), g, el('div', {}, al),
    ...(M.not ? [el('p', { textContent: M.not })] : []), d,
    el('div', {}, ...(iste ? [iste] : []), ...git, dg('Kapat', () => w.close())));
  w.onclose = () => w.remove(); document.body.append(w); w.showModal();
}

document.head.append(el('style', { textContent: '#testIsteB{display:block!important}#testIste{box-sizing:border-box;border:0;border-radius:16px;padding:24px;width:min(460px,calc(100vw - 32px));background:#fff;color:#0b1f4b;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}#testIste::backdrop{background:rgba(11,31,75,.5)}#testIste h2{margin:0 0 8px;font-size:22px}#testIste p{margin:10px 0}#testIste label{display:block;font-weight:700}#testIste a{color:#b00d4b}#testIste input{width:100%;box-sizing:border-box;min-height:46px;font:inherit;border:1px solid #d0d8e8;border-radius:10px;padding:8px 12px;background:#fff;color:inherit}#testIste div{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#testIste button{min-height:44px;font:inherit;font-weight:700;border-radius:10px;border:1px solid #d0d8e8;background:#fff;color:inherit;padding:8px 16px;cursor:pointer}#testIste button.a{background:#e0115f;border-color:#e0115f;color:#fff}#testIste button:disabled{opacity:.5}' }));
// Düğme, üstteki RPC düğmesinin yanında ve onun görünüşünde durur; panel üst bölümü yeniden çizerse geri konur
const koy = () => {
  if (document.getElementById('testIsteB')) return;
  const r = document.getElementById('rpcb'), b = el('button', { type: 'button', id: 'testIsteB', className: r?.className || '', textContent: 'Test İste' });
  b.onclick = ac; (r || net).after(b);
};
koy(); setInterval(koy, 700);
window.tpTestIste = { ac };
})();
