/* İsim değiştirme: Kolay Üret'te "İsim sonradan değiştirilebilsin" seçilerek kurulan tokenlar (IsimliToken, isim-kontrat.json).
   kolay-uret.js ve yak.js'ten sonra yüklenir, pencere biçimi yak.js'inkidir. Özel anahtar istemez; işlem yalnızca tokenı kuran cüzdandan gider. */
(() => {
const T = window.tpKolay; if (!T || window.tpIsim) return;
const { AG, bek, hata, istek, rpc, bagla, tronBul, evmUcret, enerji, sayiYaz, byt, goster, disBag, taklit, isimKaydet } = T;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
let E, I, acik = null, mesgul = false;

/* ---------- kayıt: sonucu belli olmayan işlem ikinci kez gönderilmesin ---------- */
const YER = 'tp-isim', liste = () => { try { const l = JSON.parse(localStorage.getItem(YER)); return Array.isArray(l) ? l : []; } catch { return []; } };
const kaydet = k => { try { localStorage.setItem(YER, JSON.stringify([k, ...liste().filter(x => x.no !== k.no)].slice(0, 50))); } catch { } };
const islemBag = k => { const A = AG[k.ag]; return disBag('İşlemi aç', A.ex + (A.tron ? '/transaction/' : '/tx/') + k.hash); };

/* ---------- ağ ---------- */
async function oku(A, to, ad) {
  const data = I.encodeFunctionData(ad, []);
  const c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: '41' + '0'.repeat(40), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Token ağdan okunamadı. Biraz sonra yeniden dene.'); return I.decodeFunctionResult(ad, c)[0];
}
const durum = async (A, adr) => { const [ad, sembol, sahip, kilitli] = await Promise.all(['name', 'symbol', 'isimSahibi', 'isimKilitli'].map(x => oku(A, adr, x))); return { ad, sembol, sahip: sahip.toLowerCase(), kilitli }; };
const RET = 'Ağ bu işlemi kabul etmedi. Hiçbir şey değişmedi.';
async function planla(A, kim, to, data) {    // göndermeden ağda dener, ücreti hesaplar
  let u;
  if (A.tron) {
    const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(kim), contract_address: hex41(to), data: data.slice(2) });
    if (!r.result?.result || !r.energy_used || r.transaction?.ret?.[0]?.ret === 'FAILED') throw hata(RET);
    const [p, var_, x] = await Promise.all([istek(A, '/wallet/getchainparameters', {}), enerji(A, kim), istek(A, '/wallet/getaccount', { address: hex41(kim) })]), al = n => BigInt(p.chainParameter.find(y => y.key === n)?.value || 0), is_ = BigInt(r.energy_used) * 13n / 10n, b = al('getEnergyFee') || 100n;
    u = { limit: is_ * b, ust: (is_ > var_ ? is_ - var_ : 0n) * b + BigInt(data.length / 2 + 400 | 0) * (al('getTransactionFee') || 1000n), hane: 6, bak: BigInt(x.balance || 0) };
  } else {
    let g; try { g = BigInt(await rpc(A, 'eth_estimateGas', { from: kim, to, data })); } catch (e) { if (!e.rpc) throw e; throw hata(/insufficient funds/i.test(e.message) ? `Ağ ücreti için cüzdanında yeterli ${A.para} yok. Hiçbir şey değişmedi.` : RET); }
    const [f, bak] = await Promise.all([evmUcret(A), rpc(A, 'eth_getBalance', kim, 'latest')]); u = { limit: g * 12n / 10n, ust: g * 12n / 10n * f.tavan, alan: f.alan, hane: 18, bak: BigInt(bak) };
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
async function sonucla(k, tur = 60) {
  const A = AG[k.ag];
  for (let n = 0; n < tur && k.durum === 'bekliyor'; n++) {
    try {
      if (A.tron) {
        const i = await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash }); if (i.id) k.durum = i.result === 'FAILED' || (i.receipt?.result && i.receipt.result !== 'SUCCESS') ? 'olmadi' : 'tamam';
        else if ((await istek(A, '/walletsolidity/getnowblock', {})).block_header?.raw_data?.timestamp > k.son + 60000 && !(await istek(A, '/wallet/gettransactioninfobyid', { value: k.hash })).id) k.durum = 'olmadi';
      } else { const r = await rpc(A, 'eth_getTransactionReceipt', k.hash); if (r) k.durum = BigInt(r.status) === 1n ? 'tamam' : 'olmadi'; }
    } catch (e) { if (!e.ag && !e.rpc) throw e; }
    if (k.durum === 'bekliyor' && n < tur - 1) await bek(3000);
  }
  if (k.durum !== 'bekliyor') kaydet(k); return k.durum;
}

/* ---------- pencere ---------- */
const hataYazi = e => { const m = e?.message || String(e); return e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Hiçbir şey değişmedi.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200); };
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
async function ac(t) {                       // t: Kolay Üret kaydı
  const A = AG[t.ag]; if (!A || acik || document.getElementById('yakOrtu')) return; const onceki = document.activeElement, adr = t.adr.toLowerCase();
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: 'Token ismini değiştir', tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${goster(A, adr)}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); };
  const kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(m || ''); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const calis = async f => { if (mesgul) return; mesgul = true; for (const b of k_.querySelectorAll('button,input')) b.disabled = true; try { await f(); } catch (e) { yaz(hataYazi(e), 1); } mesgul = false; for (const b of k_.querySelectorAll('button,input')) b.disabled = false; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  let h; const satir = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b);
  const oku_ = async () => { h = { adr, ...await durum(A, adr) }; isimKaydet(t.no, h.ad, h.sembol); };
  const form = () => {
    const simdi = satir('Şu anki isim:', `${h.ad} (${h.sembol})`);
    if (h.kilitli) { ic.replaceChildren(simdi, el('p', { textContent: 'İsim kalıcı olarak kilitli, artık kimse değiştiremez.' })); return; }
    const a = el('input', { id: 'isA', maxLength: 50, autocomplete: 'off', value: h.ad }), s = el('input', { id: 'isS', maxLength: 12, autocomplete: 'off', value: h.sembol });
    const devam = dg('Devam', () => calis(async () => {
      const ad = a.value.trim(), sembol = s.value.trim(); if (!ad || !sembol) throw hata('Adı ve sembolü yaz.');
      if (ad === h.ad && sembol === h.sembol) throw hata('Yeni isim eskisiyle aynı.');
      const x = taklit(ad, sembol); if (x) throw hata(x[1]);
      await hazirla('isimDegistir', [ad, sembol], p => [satir('Eski:', `${h.ad} (${h.sembol})`), satir('Yeni:', `${ad} (${sembol})`), satir('Ağ ücreti:', p.ucret), el('p', { textContent: 'Değişiklik zincirde kalıcı olarak görünür. TronScan, borsa siteleri ve cüzdanlar eski ismi göstermeye devam edebilir.' })], 'İsmi değiştir', `${ad} (${sembol})`);
    }), 'a');
    a.onkeydown = s.onkeydown = e => { if (e.key === 'Enter') devam.click(); };
    ic.replaceChildren(simdi, el('label', { htmlFor: 'isA', textContent: 'Yeni ad' }), el('div', { className: 'r', style: 'margin-top:0' }, a), el('label', { htmlFor: 'isS', textContent: 'Yeni sembol' }), el('div', { className: 'r', style: 'margin-top:0' }, s), el('div', { className: 'r' }, devam,
      dg('İsmi kalıcı kilitle', () => calis(() => hazirla('ismiKilitle', [], p => [satir('Kalacak isim:', `${h.ad} (${h.sembol})`), satir('Ağ ücreti:', p.ucret), el('p', {}, el('b', { textContent: 'Geri alınamaz. Sen dahil kimse ismi bir daha değiştiremez.' }))], 'Kalıcı olarak kilitle', '')))));
  };
  const hazirla = async (fn, arg, ozet, dugme, yeni) => {
    yaz('Cüzdanında bağlantıyı onayla...'); const c = await bagla(A);
    if (c.adr.toLowerCase() !== h.sahip) throw hata(`İsmi yalnızca tokenı kuran cüzdan değiştirebilir: ${kisa(goster(A, h.sahip))}. Cüzdanında o hesaba geç.`);
    yaz('Ağda deneniyor...'); const p = await planla(A, h.sahip, adr, I.encodeFunctionData(fn, arg)); yaz('');
    ic.replaceChildren(el('div', { className: 'u' }, ...ozet(p)), el('div', { className: 'r' }, dg(dugme, () => calis(async () => {
      const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: t.ag, adr, is: fn, yeni, durum: 'bekliyor' };
      yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında işlemi onayla.`);
      try { await gonder(A, h, p, k, yaz); } catch (e) { if (k.hash && k.durum === 'bekliyor') { bekleyen(k); return; } throw e; }
      yaz('Gönderildi, ağın onayı bekleniyor...'); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k))); await sonucla(k); await bitti(k);
    }), 'a'), dg('Vazgeç', () => { yaz(''); form(); })));
  };
  const bitti = async k => {
    if (k.durum === 'bekliyor') { bekleyen(k); return; }
    if (k.durum === 'olmadi') { yaz('İşlem ağda gerçekleşmedi, isim değişmedi. Yalnızca ağ ücreti gitmiş olabilir.', 1); ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden dene', basla))); return; }
    // Sunucu bir iki blok geriden gelebilir: beklenen sonuç görünene kadar yeniden okunur
    let oldu = false; for (let n = 0; n < 6 && !oldu; n++) { await oku_().then(() => { oldu = k.is === 'ismiKilitle' ? h.kilitli : `${h.ad} (${h.sembol})` === k.yeni; }).catch(() => {}); if (!oldu) await bek(2000); }
    ic.replaceChildren(el('div', { className: 'r' }, islemBag(k)));
    yaz(!oldu ? 'İşlem onaylandı ama yeni durum ağdan henüz okunamadı. Pencereyi biraz sonra yeniden aç.' : k.is === 'ismiKilitle' ? 'İsim kalıcı olarak kilitlendi.' : `İsim değişti: ${k.yeni}`);
  };
  const bekleyen = k => {
    ic.replaceChildren(el('div', { className: 'r' }, islemBag(k), dg('Yeniden kontrol et', () => calis(async () => { yaz('Ağdan okunuyor...'); await sonucla(k, 2); await bitti(k); })), dg('Bu kaydı unut', () => { if (mesgul) return; k.durum = 'birakildi'; kaydet(k); basla(); })));
    yaz('İşlemin sonucu henüz belli değil. Yeniden göndermeden önce işlemi açıp bak.', 1);
  };
  const basla = () => calis(async () => { yaz('Ağdan okunuyor...'); await oku_(); yaz(''); form(); });
  await calis(async () => {
    yaz('Ağdan okunuyor...'); E ||= await T.ethers(); I ||= new E.Interface(['function name() view returns (string)', 'function symbol() view returns (string)', 'function isimSahibi() view returns (address)', 'function isimKilitli() view returns (bool)', 'function isimDegistir(string,string)', 'function ismiKilitle()']);
    const b = liste().find(x => x.ag === t.ag && x.adr === adr && x.durum === 'bekliyor' && x.hash); if (b) { await sonucla(b, 2); if (b.durum === 'bekliyor') { bekleyen(b); return; } }
    await oku_(); yaz(''); form();
  });
}
window.tpIsim = { ac };
})();
