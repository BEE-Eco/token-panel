/* Sonradan token basma ve mint yetkisini kapatma. Ethereum, Base, BNB, Tron: "Sonradan basılabilsin" seçilerek kurulan tokenlar (BasilabilirToken, basim-kontrat.json).
   Solana: mint yetkisi bağlı cüzdanda duran tokenlar. İşlem gönderme ve pencere biçimi isim.js ile yak.js'indir. Özel anahtar istemez; işlem yalnızca yetkili cüzdandan gider. */
(() => {
const T = window.tpKolay; if (!T || window.tpBasim) return;
const { AG, tCoz, bek, hata, istek, rpc, bagla, goster } = T;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4), U64 = (1n << 64n) - 1n;
let I, acik = null, mesgul = false;

async function oku(A, to, ad, ...p) {
  const data = I.encodeFunctionData(ad, p); let c = '';
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: hex41(to), data: data.slice(2) }); if (r.transaction?.ret?.[0]?.ret !== 'FAILED') c = '0x' + (r.constant_result?.[0] || ''); }
  else try { c = await rpc(A, 'eth_call', { to, data }, 'latest'); } catch (e) { if (!e.rpc || !/revert/i.test(e.message)) throw e; }
  if (!c || c === '0x') throw hata('Token ağdan okunamadı. Biraz sonra yeniden dene.', { bos: true }); return I.decodeFunctionResult(ad, c)[0];
}
async function durum(ag, adr) {
  const A = window.tpIsim.arac.agBul(ag);
  if (A.sol) {
    const { solRpc, PROG } = window.tpYak, m = (await solRpc(ag, 'getAccountInfo', adr, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value;
    if (!m || !PROG.includes(m.owner) || m.data?.parsed?.type !== 'mint') throw hata(`Bu adreste ${A.ad} ağında token yok.`); const i = m.data.parsed.info;
    return { prog: m.owner, hane: i.decimals, arz: BigInt(i.supply), sembol: 'token', sahip: i.mintAuthority || '', kapali: !i.mintAuthority };
  }
  const [sembol, hane, arz] = await Promise.all([oku(A, adr, 'symbol'), oku(A, adr, 'decimals'), oku(A, adr, 'totalSupply')]), o = { sembol, hane: Number(hane), arz };
  try { const [kapali, sahip] = await Promise.all([oku(A, adr, 'basimKapali'), oku(A, adr, 'isimSahibi')]); return { ...o, kapali, sahip: sahip.toLowerCase() }; }
  catch (e) { if (!e.bos) throw e; return { ...o, kapali: true, neden: 'Bu token "Sonradan basılabilsin" seçeneği olmadan kurulmuş ya da panelin kontratı değil. Buradan token basılamaz.' }; }
}
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
async function ac(t) {                       // t: { ag, adr }
  const R = window.tpIsim?.arac, A = R?.agBul(t.ag); if (!A || acik || document.getElementById('yakOrtu')) return; const onceki = document.activeElement;
  const adr = A.sol ? t.adr : A.tron && /^T/.test(t.adr) ? tCoz(t.adr).toLowerCase() : t.adr.toLowerCase(), yazi = a => A.sol ? a : goster(A, a), agYazi = A.test ? '' : 'GERÇEK AĞ. ';
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: 'Token bas', tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${yazi(adr)}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); };
  const kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(m || ''); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const calis = async f => { if (mesgul) return; mesgul = true; for (const b of k_.querySelectorAll('button,input')) b.disabled = true; try { await f(); } catch (e) { yaz(R.hataYazi(e), 1); } mesgul = false; for (const b of k_.querySelectorAll('button,input')) b.disabled = false; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  let h; const TR = window.tpTransfer, miktar = v => `${TR.guzel(v, h.hane)} ${h.sembol}`, satir = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b);
  const oku_ = async () => { h = { adr, ...await durum(t.ag, adr) }; };
  const form = () => {
    const arz = satir('Toplam arz:', miktar(h.arz));
    if (h.kapali) { ic.replaceChildren(arz, el('p', { textContent: h.neden || 'Mint yetkisi kalıcı olarak kapalı. Artık kimse yeni token basamaz.' })); return; }
    const g = el('input', { id: 'baM', inputMode: 'decimal', autocomplete: 'off' }), dv = dg('Devam', () => calis(async () => {
      const v = TR.miktarOku(g.value, h.hane); if (v <= 0n) throw hata('Basılacak miktarı yaz.'); if (h.arz + v > (A.sol ? U64 : (1n << 255n))) throw hata('Bu miktar çok büyük.');
      await hazirla('mint', v, p => [satir('Basılacak:', miktar(v)), satir('Gideceği cüzdan:', yazi(h.sahip)), satir('Toplam arz:', `${TR.guzel(h.arz, h.hane)} → ${miktar(h.arz + v)}`), satir('Ağ ücreti:', p.ucret), el('p', { textContent: 'Basılan token zincirde herkese görünür. Havuzda satarsan fiyat düşer.' })], 'Token bas');
    }), 'a');
    g.onkeydown = e => { if (e.key === 'Enter') dv.click(); };
    ic.replaceChildren(arz, el('label', { htmlFor: 'baM', textContent: 'Basılacak miktar' }), el('div', { className: 'r', style: 'margin-top:0' }, g), el('p', { className: 's', textContent: 'Yeni tokenlar yetkili cüzdana gelir, toplam arz bu kadar artar.' }), el('div', { className: 'r' }, dv,
      dg('Mint yetkisini kalıcı kapat', () => calis(() => hazirla('basimiKapat', 0n, p => [satir('Kalacak toplam arz:', miktar(h.arz)), satir('Ağ ücreti:', p.ucret), el('p', {}, el('b', { textContent: 'Geri alınamaz. Sen dahil kimse bir daha token basamaz.' }))], 'Kalıcı olarak kapat')))));
  };
  const hazirla = async (fn, v, ozet, dugme) => {
    yaz('Cüzdanında bağlantıyı onayla...'); let kim;
    if (A.sol) { const w = window.tpYak.solCuzdan(); if (!w.publicKey) await w.connect(); kim = w.publicKey?.toString(); } else kim = (await bagla(A)).adr.toLowerCase();
    if (kim !== h.sahip) throw hata(`Bunu yalnızca mint yetkisi olan cüzdan yapabilir: ${kisa(yazi(h.sahip))}. Cüzdanında o hesaba geç.`);
    yaz('Ağda deneniyor...'); await oku_(); if (h.kapali) { yaz(''); form(); return; }
    const p = A.sol ? await R.solPlan(t.ag, h, fn, [v]) : await R.planla(A, h.sahip, adr, I.encodeFunctionData(fn, fn === 'mint' ? [h.sahip, v] : [])); yaz('');
    if (A.sol && fn === 'mint') p.ucret = 'yaklaşık 0,00001 SOL (cüzdanında token hesabı yoksa 0,002 SOL)';
    ic.replaceChildren(el('div', { className: 'u' }, ...ozet(p)), el('div', { className: 'r' }, dg(dugme, () => calis(async () => {
      const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: t.ag, adr, is: fn, hedef: String(h.arz + v), durum: 'bekliyor' }; yaz(agYazi + 'Cüzdanında işlemi onayla.');
      try { if (A.sol) await R.solGonder(h, p, k, yaz); else await R.gonder(A, h, p, k, yaz); } catch (e) { if (k.hash && k.durum === 'bekliyor') { bekleyen(k); return; } throw e; }
      yaz('Gönderildi, ağın onayı bekleniyor...'); ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k))); await R.sonucla(k); await bitti(k);
    }), 'a'), dg('Vazgeç', () => { yaz(''); form(); })));
  };
  const bitti = async k => {
    if (k.durum === 'bekliyor') { bekleyen(k); return; }
    if (k.durum === 'olmadi') { yaz('İşlem ağda gerçekleşmedi, arz değişmedi. Yalnızca ağ ücreti gitmiş olabilir.', 1); ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k), dg('Yeniden dene', basla))); return; }
    let oldu = false; for (let n = 0; n < 6 && !oldu; n++) { await oku_().then(() => { oldu = k.is === 'mint' ? h.arz >= BigInt(k.hedef) : h.kapali; }).catch(() => {}); if (!oldu) await bek(2000); }
    ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k), ...(oldu && !h.kapali ? [dg('Yeniden bas', () => { yaz(''); form(); })] : [])));
    yaz(!oldu ? 'İşlem onaylandı ama yeni durum ağdan henüz okunamadı. Yeniden basma, pencereyi biraz sonra yeniden aç.' : k.is === 'mint' ? `Token basıldı. Yeni toplam arz: ${miktar(h.arz)}` : 'Mint yetkisi kalıcı olarak kapandı.');
  };
  const bekleyen = k => {
    ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k), dg('Yeniden kontrol et', () => calis(async () => { yaz('Ağdan okunuyor...'); await R.sonucla(k, 2); await bitti(k); })), dg('Bu kaydı unut', () => { if (mesgul) return; k.durum = 'birakildi'; R.kaydet(k); basla(); })));
    yaz('İşlemin sonucu henüz belli değil. Yeniden göndermeden önce işlemi açıp bak.', 1);
  };
  const basla = () => calis(async () => { yaz('Ağdan okunuyor...'); await oku_(); yaz(''); form(); });
  await calis(async () => {
    if (!TR || (A.sol && !window.tpSol)) throw hata('Gerekli dosya yüklenemedi. Sayfayı yenileyip yeniden dene.');
    yaz('Ağdan okunuyor...'); const E = await R.hazir(); I ||= new E.Interface(['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function totalSupply() view returns (uint256)', 'function basimKapali() view returns (bool)', 'function isimSahibi() view returns (address)', 'function mint(address,uint256)', 'function basimiKapat()']);
    await oku_(); const b = R.liste().find(x => x.ag === t.ag && x.adr === adr && x.durum === 'bekliyor' && x.hash && /^(mint|basimiKapat)$/.test(x.is)); if (b) { await R.sonucla(b, 2); if (b.durum === 'bekliyor') { bekleyen(b); return; } await oku_(); }
    yaz(''); form();
  });
}
window.tpBasim = { ac };
})();
