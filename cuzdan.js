/* Telefonda ve eklentisi olmayan bilgisayarda cüzdan bağlama.
   KOD doluysa WalletConnect kullanılır (telefonda cüzdan uygulaması açılır, bilgisayarda karekod çıkar);
   boşsa telefonda panel, seçilen cüzdan uygulamasının içindeki tarayıcıda açılır. */
(() => {
const T = window.tpKolay; if (!T || window.tpCuzdan) return;
const { AG, agAnahtar, hata, tGoster } = T, KOD = window.TP_WC_KOD ?? 'ca49b9cdf591f66936b9e54b9865c9a3';
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const telefon = /Android|iPhone|iPad/i.test(navigator.userAgent), TRONZ = { 'tron-main': 'tron:0x2b6653dc', 'tron-nile': 'tron:0xcd8690dc' };
const zincir = A => A.tron ? TRONZ[anahtar(A)] : 'eip155:' + A.id, anahtar = A => Object.keys(AG).find(k => AG[k].id === A.id && !!AG[k].tron === !!A.tron);
const hepsi = tron => Object.keys(AG).filter(k => !!AG[k].tron === tron && (!tron || TRONZ[k])).map(k => zincir(AG[k]));
const YONTEM = ['eth_sendTransaction', 'personal_sign', 'eth_signTypedData_v4', 'wallet_switchEthereumChain', 'wallet_addEthereumChain', 'wallet_watchAsset'];
document.head.append(el('style', { textContent: '#cuzBag{box-sizing:border-box;margin:auto;border:0;border-radius:16px;padding:24px;width:min(400px,calc(100vw - 32px));background:#fff;color:#0b1f4b;font:16px/1.5 system-ui,sans-serif}#cuzBag::backdrop{background:rgba(11,31,75,.5)}#cuzBag h2{margin:0 0 14px;font-size:20px}#cuzBag p{margin:0 0 14px;color:#5a6788}#cuzBag div{display:grid;gap:8px}#cuzBag a,#cuzBag button,#cuzBar a{display:flex;align-items:center;justify-content:center;min-height:50px;box-sizing:border-box;width:100%;font:inherit;font-weight:700;border-radius:10px;border:1px solid #d0d8e8;background:#fff;color:#0b1f4b;padding:8px 16px;cursor:pointer;text-decoration:none}#cuzBag a[aria-disabled]{opacity:.5;pointer-events:none}#cuzBag svg{width:100%;height:auto;display:block;margin:0 auto 14px;max-width:340px}#cuzBar{position:fixed;z-index:99999;left:12px;right:12px;bottom:12px;max-width:440px;margin:auto;background:#0b1f4b;color:#fff;border-radius:14px;padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;font:16px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)}#cuzBar a{width:auto;flex:none;min-height:44px;border:0}' }));

/* ---------- WalletConnect ---------- */
let c = null, yukleniyor = null; const otur = { evm: null, tron: null }, aktif = { evm: 0, tron: '' };
const tur = A => A.tron ? 'tron' : 'evm', hesaplar = s => Object.values(s?.namespaces || {}).flatMap(n => n.accounts || []);
const hesap = (s, z) => hesaplar(s).find(h => h.startsWith(z + ':'))?.slice(z.length + 1) || '';
const istemci = () => yukleniyor ||= (async () => {
  if (!window.tpWC) await new Promise((t, o) => { const s = el('script', { src: 'wc.js?v=1' }); s.onload = t; s.onerror = () => o(hata('Bağlantı dosyası yüklenemedi, internetini kontrol et.')); document.head.append(s); });
  const kok = location.origin + location.pathname;
  c = await window.tpWC.SignClient.init({ projectId: KOD, metadata: { name: 'Token Paneli', description: 'Token Paneli', url: location.origin, icons: [kok + 'simge/192.png'], redirect: { universal: kok } } });
  const sil = ({ topic }) => { for (const t of ['evm', 'tron']) if (otur[t]?.topic === topic) otur[t] = null; };
  c.on('session_delete', sil); c.on('session_expire', sil); c.on('session_update', ({ topic }) => { for (const t of ['evm', 'tron']) if (otur[t]?.topic === topic) otur[t] = c.session.get(topic); });
  for (const s of c.session.getAll()) { if (s.expiry * 1000 < Date.now()) continue; if (s.namespaces.eip155) otur.evm = s; if (s.namespaces.tron) otur.tron = s; }
  return c;
})().catch(e => { yukleniyor = null; throw e; });
function cubuk(s) {
  document.getElementById('cuzBar')?.remove(); if (!s) return; const r = s.peer?.metadata?.redirect || {}, u = [r.native, r.universal].find(x => /^[a-z][\w.+-]*:\/\//i.test(x || '') && !/^(javascript|data|file):/i.test(x));
  document.body.append(el('div', { id: 'cuzBar', role: 'status' }, telefon ? 'Cüzdanında onay bekliyor' : 'Telefonundaki cüzdanda onayla', ...(telefon && u ? [el('a', { href: u, textContent: 'Cüzdanı aç' })] : [])));
}
async function sor(t, z, method, params) {
  const s = otur[t]; if (!s) throw hata('Cüzdan bağlantısı koptu. Yeniden bağlan.'); cubuk(s);
  try { return await c.request({ topic: s.topic, chainId: z, request: { method, params } }); }
  catch (e) { throw e?.code === 5000 || e?.code === 4001 || /reject|declin|denied|cancel/i.test(e?.message || '') ? Object.assign(new Error('Reddedildi'), { code: 4001 }) : e; }
  finally { cubuk(null); }
}
const evm = { request: async ({ method, params = [] }) => {
  if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [hesap(otur.evm, 'eip155:' + aktif.evm)].filter(Boolean);
  if (method === 'eth_chainId') return '0x' + aktif.evm.toString(16);
  // Ağ telefondaki cüzdanda yoksa önce oraya eklenir; cüzdan eklediği ağı bağlantıya koymazsa bir kez yeniden bağlanılır
  if (method === 'wallet_switchEthereumChain') { const id = Number(params[0].chainId); if (!hesap(otur.evm, 'eip155:' + id)) throw Object.assign(new Error('Ağ bağlantıda yok'), { code: 4902 }); aktif.evm = id; return null; }
  if (method === 'wallet_addEthereumChain') {
    const id = Number(params[0].chainId), z = 'eip155:' + id;
    if (!hesap(otur.evm, z)) {
      try { await sor('evm', 'eip155:' + aktif.evm, method, params); } catch (e) { if (e?.code === 4001) throw e; }
      for (let n = 0; n < 16 && !hesap(otur.evm, z); n++) await new Promise(r => setTimeout(r, 500));
      if (!hesap(otur.evm, z)) { const A = AG[Object.keys(AG).find(k => !AG[k].tron && AG[k].id === id)]; await window.tpCuzdan.kes('evm'); await baglan(A); if (!hesap(otur.evm, z)) throw hata(`Cüzdanında ${A.ad} ağı yok. Ağı cüzdanına ekleyip yeniden bağlan.`); }
    }
    aktif.evm = id; return null;
  }
  if (!otur.evm?.namespaces.eip155.methods.includes(method)) throw Object.assign(new Error('Desteklenmiyor'), { code: 4200 });
  return sor('evm', 'eip155:' + aktif.evm, method, params);
} };
const tron = {
  tronWeb: { get defaultAddress() { return { base58: hesap(otur.tron, aktif.tron) || false }; }, trx: { sign: async tx => {
    const address = hesap(otur.tron, aktif.tron), y = await sor('tron', aktif.tron, 'tron_signTransaction', { address, transaction: otur.tron?.sessionProperties?.tron_method_version === 'v1' ? tx : { transaction: tx } });
    let r = y?.result || y; if (typeof r === 'string') try { r = JSON.parse(r); } catch { r = { signature: r }; }
    return { ...tx, ...r, signature: [r?.signature].flat() };
  } } },
  request: async ({ method }) => { if (method === 'tron_requestAccounts') return { code: 200 }; throw Object.assign(new Error('Desteklenmiyor'), { code: 4200 }); }
};

/* ---------- bağlanma penceresi ---------- */
const adres = A => { const g = i => document.getElementById(i), e = g('tekKisilik') && !g('tekKisilik').hidden ? 'solo' : g('egriLansman') && !g('egriLansman').hidden ? 'dbc' : ''; return `${location.origin}${location.pathname}?ag=${anahtar(A)}${e ? '&ekran=' + e : ''}`; };
const icinde = {                              // panel cüzdan uygulamasının tarayıcısında açılır
  MetaMask: A => 'https://link.metamask.io/dapp/' + adres(A).replace(/^https:\/\//, ''),
  'Trust Wallet': A => `https://link.trustwallet.com/open_url?coin_id=${A.tron ? 195 : 60}&url=${encodeURIComponent(adres(A))}`,
  TronLink: A => 'tronlinkoutside://pull.activity?param=' + encodeURIComponent(JSON.stringify({ action: 'open', actionId: String(Date.now()), callbackUrl: location.origin, dappIcon: location.origin + location.pathname + 'simge/192.png', dappName: 'Token Paneli', url: adres(A), protocol: 'TronLink', version: '1.0', chainId: '0x2b6653dc' }))
};
const wcAc = { MetaMask: u => 'metamask://wc?uri=' + encodeURIComponent(u), 'Trust Wallet': u => 'trust://wc?uri=' + encodeURIComponent(u), 'Başka cüzdan': u => u };
function baglan(A) {
  document.getElementById('cuzBag')?.remove();
  return new Promise((tamam, olmaz) => {
    const w = el('dialog', { id: 'cuzBag' }), ic = el('div'), not = el('p', { textContent: '' }), v = el('button', { type: 'button', textContent: 'Vazgeç' }); let bitti = false;
    const son = (f, x) => { if (bitti) return; bitti = true; w.remove(); f(x); };
    v.onclick = () => w.close(); w.onclose = () => son(olmaz, Object.assign(new Error('Cüzdan seçilmedi.'), { code: 4001 }));
    const ac = ad => { const a = el('a', { href: icinde[ad](A), textContent: ad }); a.onclick = () => setTimeout(() => son(olmaz, hata(`Panel ${ad} içinde açılıyor, devamını orada yap.`)), 300); return a; };
    const wl = !KOD ? [] : !telefon ? [] : (A.tron ? ['Trust Wallet', 'Başka cüzdan'] : ['MetaMask', 'Trust Wallet', 'Başka cüzdan']).map(ad => { const a = el('a', { textContent: ad }); a.setAttribute('aria-disabled', 'true'); a.wc = wcAc[ad]; return a; });
    ic.append(...(A.tron && telefon ? [ac('TronLink'), ac('MetaMask')] : []), ...(KOD ? wl : (A.tron ? ['Trust Wallet'] : ['MetaMask', 'Trust Wallet']).map(ac)), v);
    not.textContent = KOD ? (telefon ? 'Cüzdanını seç.' : 'Karekod hazırlanıyor...') : 'Panel seçtiğin cüzdanın içinde açılır.';
    w.append(el('h2', { textContent: 'Cüzdanı bağla' }), not, ic); document.body.append(w); w.showModal();
    if (KOD) (async () => {
      const SURE = new Promise((_, o) => setTimeout(() => o(hata('Bağlantı sunucusuna ulaşılamadı. Bu internet ağı engelliyor olabilir, başka bir internetle dene.')), 25000));
      await Promise.race([istemci(), SURE]); if (bitti) return; const z = zincir(A), ad = A.tron ? 'tron' : 'eip155', zler = [z, ...hepsi(!!A.tron).filter(x => x !== z)];
      const { uri, approval } = await Promise.race([SURE, c.connect({ optionalNamespaces: { [ad]: { chains: zler, methods: A.tron ? ['tron_signTransaction', 'tron_signMessage'] : YONTEM, events: A.tron ? [] : ['chainChanged', 'accountsChanged'] } } })]);
      for (const a of wl) { a.href = a.wc(uri); a.removeAttribute('aria-disabled'); }
      if (!telefon) { const q = window.tpWC.qrcode(0, 'L'); q.addData(uri); q.make(); not.textContent = 'Telefonundaki cüzdan uygulamasıyla karekodu okut.'; not.insertAdjacentHTML('afterend', q.createSvgTag({ cellSize: 4, margin: 8, scalable: true })); }
      const s = await approval(); try { localStorage.setItem('tp-wc', '1'); } catch { } otur[tur(A)] = s; const ilk = hesaplar(s)[0]?.split(':'); aktif[tur(A)] = A.tron ? z : hesap(s, z) ? A.id : Number(ilk?.[1]);
      if (!hesap(s, z) && (A.tron || !ilk)) return son(olmaz, hata(`Cüzdan ${A.ad} ağını bağlantıya eklemedi. Cüzdanında bu ağı açıp yeniden bağlan.`));
      son(tamam);
    })().catch(e => son(olmaz, e?.bizim ? e : e?.code === 5000 || /reject|declin/i.test(e?.message || '') ? Object.assign(new Error('Reddedildi'), { code: 4001 }) : hata('Cüzdan bağlantısı kurulamadı. Yeniden dene.')));
  });
}
const yol = () => telefon || !!KOD;
window.tpCuzdan = {
  adres: (t, A) => hesap(otur[t], zincir(A)) || (t === 'evm' ? hesaplar(otur.evm)[0]?.split(':')[2] || '' : ''),
  yol, evm: () => otur.evm ? evm : null, tron: () => otur.tron ? tron : null, ad: t => String(otur[t]?.peer?.metadata?.name || 'Cüzdan').slice(0, 40),
  hazirla: async A => {                       // eklenti yokken: kayıtlı bağlantı bu ağı içeriyorsa sürer, yoksa pencere açılır
    if (!yol()) return false; if (KOD) await istemci().catch(() => {}); const t = tur(A), z = zincir(A);
    if (A.tron ? !hesap(otur[t], z) : !hesaplar(otur[t]).length) await baglan(A); if (hesap(otur[t], z)) aktif[t] = A.tron ? z : A.id; return true;
  },
  kes: async t => { const s = otur[t]; otur[t] = null; if (!otur.evm && !otur.tron) try { localStorage.removeItem('tp-wc'); } catch { } if (s) await c.disconnect({ topic: s.topic, reason: { code: 6000, message: 'Kullanıcı bağlantıyı kesti' } }).catch(() => {}); }
};
if (KOD) try { if (localStorage.getItem('tp-wc')) istemci().then(() => { const k = agAnahtar(); for (const t of ['evm', 'tron']) if (otur[t]) { const h = hesaplar(otur[t])[0].split(':'); aktif[t] = k && tur(AG[k]) === t && hesap(otur[t], zincir(AG[k])) ? (t === 'tron' ? zincir(AG[k]) : AG[k].id) : t === 'tron' ? h[0] + ':' + h[1] : Number(h[1]); } }).catch(() => {}); } catch { }
})();
