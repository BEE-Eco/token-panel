/* Kolaylıklar eklenerek kurulan tokenların yönetimi (KolayliToken, KolayliBasimToken): kontrattan satış, ücretsiz transfer, kurtarma, yardımcı yetkili, bilgi güncelleme.
   Ethereum, Base, BNB, Tron. İşlem gönderme ve pencere biçimi isim.js ile yak.js'indir. Özel anahtar istemez. Alıcı tarafı token.html'dedir. */
(() => {
const T = window.tpKolay; if (!T || window.tpKolaylik) return;
const { AG, tCoz, bek, hata, istek, rpc, bagla, goster, pinVar, pinOku, pinYaz, pinle, T_jwt, tokenSayfasi, kopDugme, disBag } = T;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const hex41 = a => '41' + a.slice(2).toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4), SIFIR = '0x' + '0'.repeat(40);
const GECIT = 'https://gateway.pinata.cloud/ipfs/';
let E, I, acik = null, mesgul = false;

async function oku(A, to, ad, ...p) {
  const data = I.encodeFunctionData(ad, p); let c = '';
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) }); const red = r.transaction?.ret?.[0]?.ret === 'FAILED'; if (!red && !Array.isArray(r.constant_result)) throw hata('Tron ağı yanıt vermedi. Biraz sonra yeniden dene.'); if (!red) c = '0x' + (r.constant_result?.[0] || ''); }
  else try { c = await rpc(A, 'eth_call', { to, data }, 'latest'); } catch (e) { if (!e.rpc || !/revert/i.test(e.message)) throw e; }
  if (!c || c === '0x') throw hata('Token ağdan okunamadı. Biraz sonra yeniden dene.', { bos: true }); return I.decodeFunctionResult(ad, c)[0];
}
const paraBak = async (A, a) => A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: hex41(a) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', a, 'latest'));
async function durum(A, adr) {
  try { if (Number(await oku(A, adr, 'kolaySurum')) !== 1) throw hata('', { bos: true }); }
  catch (e) { if (!e.bos) throw e; throw hata('Bu token "Kolaylıklar eklensin" seçilerek kurulmamış. Bu özellikler sonradan eklenemez.'); }
  const o = n => oku(A, adr, n), [sembol, hane, sahip, bitti, oran, kalan, bilgiKilitli, bilgi, elde, birim, para] = await Promise.all([o('symbol'), o('decimals'), o('isimSahibi'), o('yetkiBirakildi'), o('satisOrani'), o('satisKalan'), o('bilgiKilitli'), o('contractURI'), oku(A, adr, 'balanceOf', adr), o('paraBirimi'), paraBak(A, adr)]);
  let basim = null; try { basim = !await o('basimKapali'); } catch (e) { if (!e.bos) throw e; }
  return { adr, sembol, hane: Number(hane), sahip: sahip.toLowerCase(), bitti, oran, kalan, bilgiKilitli, bilgi, elde, birim, para, basim };
}
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };

async function ac(t) {                       // t: { ag, adr }
  const R = window.tpIsim?.arac, TR = window.tpTransfer, A = AG[t.ag]; if (!R || !TR || !A || acik || document.getElementById('yakOrtu')) return; const onceki = document.activeElement;
  const adr = A.tron && /^T/.test(t.adr) ? tCoz(t.adr).toLowerCase() : t.adr.toLowerCase(), yazi = a => goster(A, a), H = A.tron ? 6 : 18;
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: 'Kolaylıklar', tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${yazi(adr)}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); };
  const kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(m || ''); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const kilit = v => { for (const b of k_.querySelectorAll('button,input,textarea')) b.disabled = v; };
  const calis = async f => { if (mesgul) return; mesgul = true; kilit(true); try { await f(); } catch (e) { yaz(R.hataYazi(e), 1); } mesgul = false; kilit(false); };
  addEventListener('keydown', tus); document.body.append(o); bas.focus();
  let h; const mik = v => `${TR.guzel(v, h.hane)} ${h.sembol}`, par = v => `${TR.guzel(v, H)} ${A.para}`, satir = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), not = m => el('p', { className: 's', textContent: m });
  const kutu = (id, ad, ek = {}) => { const g = el('input', { id, autocomplete: 'off', spellcheck: false, ...ek }); return { g, k: [el('label', { htmlFor: id, textContent: ad }), el('div', { className: 'r', style: 'margin-top:0' }, g)] }; };
  const adresOku = s => { s = s.trim(); try { return (A.tron ? tCoz(s) : E.getAddress(s)).toLowerCase(); } catch { throw hata(`Geçerli bir ${A.ad} adresi yaz.`); } };
  const geri = () => dg('Geri', () => { if (mesgul) return; yaz(''); menu(); });
  const ekran = (baslik, ...c) => { ic.replaceChildren(el('h3', { textContent: baslik, style: 'margin:14px 0 4px;font-size:18px' }), ...c); };
  const tazele = async () => { h = await durum(A, adr); };

  /* işlem: önce ağda denenir, özet gösterilir, cüzdan onayından sonra sonucu beklenir */
  const basla = async (fn, arg, ozet, dugme, x = {}) => {   // x: { kim: 'sahip' | 1 | 2 (yardımcı yetkisi) | 'herkes', oldu, son, once }
    yaz('Cüzdanında bağlantıyı onayla...'); const kim = (await bagla(A)).adr.toLowerCase(), y = x.kim || 'sahip';
    if (y !== 'herkes' && kim !== h.sahip && !(typeof y === 'number' && Number(await oku(A, adr, 'yardimci', kim)) & y)) throw hata(`Bunu yalnızca tokenı kuran cüzdan${typeof y === 'number' ? ' ya da yetki verdiği yardımcı' : ''} yapabilir. Kuran: ${kisa(yazi(h.sahip))}. Cüzdanında o hesaba geç.`);
    await x.once?.(kim); const a = typeof arg === 'function' ? arg(kim) : arg; yaz('Ağda deneniyor...'); const p = await R.planla(A, kim, adr, I.encodeFunctionData(fn, a)); yaz('');
    ic.replaceChildren(el('div', { className: 'u' }, ...ozet(kim), satir('Ağ ücreti:', p.ucret)), el('div', { className: 'r' }, dg(dugme, () => calis(async () => {
      const k = { no: Date.now() + '-' + Math.random().toString(36).slice(2, 7), ag: t.ag, adr, is: 'kolay:' + fn, durum: 'bekliyor' }; yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında işlemi onayla.`);
      try { await R.gonder(A, { sahip: kim, adr }, p, k, yaz); } catch (e) { if (k.hash && k.durum === 'bekliyor') { bekleyen(k, x); return; } throw e; }
      yaz('Gönderildi, ağın onayı bekleniyor...'); ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k))); await R.sonucla(k); await bitti(k, x);
    }), 'a'), dg('Vazgeç', () => { if (mesgul) return; yaz(''); menu(); })));
  };
  const bitti = async (k, x = {}) => {
    if (k.durum === 'bekliyor') { bekleyen(k, x); return; }
    const alt = () => ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k), dg('Kolaylıklara dön', () => calis(async () => { yaz('Ağdan okunuyor...'); await tazele(); yaz(''); menu(); }))));
    if (k.durum !== 'tamam') { alt(); yaz('İşlem ağda gerçekleşmedi, hiçbir şey değişmedi. Yalnızca ağ ücreti gitmiş olabilir.', 1); return; }
    // Sunucu bir iki blok geriden gelebilir: beklenen durum görünene kadar yeniden okunur
    let g = !x.oldu; for (let n = 0; n < 6 && !g; n++) { await tazele().then(async () => { g = await x.oldu(); }).catch(() => {}); if (!g) await bek(2000); }
    alt(); const m = !g ? 'İşlem onaylandı ama yeni durum ağdan henüz okunamadı. Biraz sonra yeniden bak.' : typeof x.son === 'function' ? x.son() : x.son || 'Tamam, işlem onaylandı.'; yaz(m);
  };
  const bekleyen = (k, x) => {
    ic.replaceChildren(el('div', { className: 'r' }, R.islemBag(k), dg('Yeniden kontrol et', () => calis(async () => { yaz('Ağdan okunuyor...'); await R.sonucla(k, 2); await bitti(k, x); })), dg('Bu kaydı unut', () => { if (mesgul) return; k.durum = 'birakildi'; R.kaydet(k); calis(async () => { await tazele(); yaz(''); menu(); }); })));
    yaz('İşlemin sonucu henüz belli değil. Yeniden göndermeden önce işlemi açıp bak.', 1);
  };

  /* ---------- 1. kontrattan satış ---------- */
  const sayfa = tokenSayfasi(t.ag, yazi(adr)), oranYaz = r => `1 ${A.para} = ${mik(r)}`;
  const satis = () => {
    const ac_ = h.oran > 0n, m = kutu('koM', ac_ ? 'Satışa eklenecek miktar (boş kalabilir)' : `Satışa konacak miktar (${h.sembol})`, { inputMode: 'decimal' }), f = kutu('koF', `Fiyat: 1 ${A.para} karşılığında kaç ${h.sembol} verilsin?`, { inputMode: 'decimal', value: ac_ ? TR.duz(h.oran, h.hane) : '' });
    ekran('Kontrattan satış', ...(ac_ ? [satir('Satış açık:', oranYaz(h.oran)), satir('Satışta kalan:', mik(h.kalan)), not('Alıcılar token sayfasından alır. Bağlantıyı paylaş:'), el('div', { className: 'r' }, kopDugme('Satış bağlantısını kopyala', sayfa), disBag('Token sayfasını aç', sayfa))] : [not(`Alıcı ${A.para} öder, tokenı aynı anda alır. Para doğrudan senin cüzdanına gelir, havuz gerekmez. Satışa koyduğun miktar cüzdanından kontrata geçer, satılmayanı istediğin an geri alırsın.`)]),
      ...m.k, ...f.k, el('div', { className: 'r' }, dg(ac_ ? 'Satışı güncelle' : 'Satışı aç', () => calis(async () => {
        const v = m.g.value.trim() ? TR.miktarOku(m.g.value, h.hane) : 0n; if (!ac_ && v <= 0n) throw hata('Satışa konacak miktarı yaz.'); if (!f.g.value.trim()) throw hata('Fiyatı yaz.');
        const r = TR.miktarOku(f.g.value, h.hane); if (r <= 0n) throw hata('Fiyat sıfırdan büyük olmalı.'); if (!v && r === h.oran) throw hata('Değişen bir şey yok. Miktar ekle ya da fiyatı değiştir.');
        const kal = h.kalan + v;
        await basla('satisAc', [v, r], () => [satir('Satışa eklenen:', mik(v)), satir('Satıştaki toplam:', mik(kal)), satir('Fiyat:', oranYaz(r)), satir('Hepsi satılırsa gelecek:', par(kal * h.birim / r))], ac_ ? 'Satışı güncelle' : 'Satışı aç',
          { once: async kim => { const b = await oku(A, adr, 'balanceOf', kim); if (b < v) throw hata(`Bakiyen yetmiyor. Sende ${mik(b)} var.`); }, oldu: () => h.oran === r, son: 'Satış açık. "Kolaylıklar" ekranındaki satış bağlantısını paylaşabilirsin.' });
      }), 'a'), ...(ac_ ? [dg('Satışı kapat', () => calis(() => basla('satisKapat', [], () => [satir('Cüzdanına dönecek:', mik(h.kalan)), el('p', { textContent: 'Satış durur. Daha önce satılanlar etkilenmez.' })], 'Satışı kapat', { oldu: () => h.oran === 0n, son: 'Satış kapandı, satılmayan tokenlar cüzdanına döndü.' })))] : []), geri()));
  };

  /* ---------- 2. ücretini senin ödediğin transfer ---------- */
  const ucretsiz = () => {
    const g = kutu('koK', 'Kullanıcının verdiği kod', { placeholder: 'TPU1...' });
    ekran('Ücretsiz transfer', not(`Cüzdanında ${A.para} olmayan biri de tokenını gönderebilir. Kişi token sayfasını açar, "${A.para} olmadan gönder" bölümünde alıcıyı ve miktarı yazıp cüzdanında imzalar ve çıkan kodu sana yollar. Kodu buraya yapıştırınca transfer yapılır, ağ ücretini sen ödersin. Kod yalnızca o transfere yarar, değiştirilemez, 24 saat geçerlidir.`),
      el('div', { className: 'r' }, kopDugme('Token sayfasını kopyala', sayfa)), ...g.k, el('div', { className: 'r' }, dg('Kodu kontrol et', () => calis(async () => {
        let k; try { const m = /TPU1([A-Za-z0-9+/=]+)/.exec(g.g.value.replace(/\s/g, ''))[1]; k = JSON.parse(atob(m)); if (![k.t, k.g, k.a].every(x => /^0x[0-9a-f]{40}$/i.test(x)) || !/^0x[0-9a-f]{64}$/i.test(k.n) || !/^\d+$/.test(k.m) || !Number.isSafeInteger(k.s)) throw 0; } catch { throw hata('Kod okunamadı. TPU1 ile başlayan kodun tamamını yapıştır.'); }
        if (k.ag !== t.ag || k.t.toLowerCase() !== adr) throw hata('Bu kod başka bir token ya da ağ için.'); if (k.s * 1000 < Date.now()) throw hata('Kodun 24 saatlik süresi dolmuş. Kişiden yeni kod iste.');
        let s; try { let x = k.i.replace(/^0x/, ''); if (/0[01]$/.test(x)) x = x.slice(0, -2) + (x.endsWith('1') ? '1c' : '1b'); s = E.Signature.from('0x' + x); } catch { throw hata('Koddaki imza bozuk. Kişiden yeni kod iste.'); }
        if (await oku(A, adr, 'authorizationState', k.g, k.n)) throw hata('Bu kod daha önce kullanılmış. Transfer zaten yapıldı.'); const v = BigInt(k.m), b = await oku(A, adr, 'balanceOf', k.g); if (b < v) throw hata(`Gönderenin bakiyesi yetmiyor. Onda ${mik(b)} var.`);
        await basla('transferWithAuthorization', [k.g, k.a, v, 0, k.s, k.n, s.v, s.r, s.s], () => [satir('Gönderen:', yazi(k.g)), satir('Alıcı:', yazi(k.a)), satir('Miktar:', mik(v)), not('Token gönderenin cüzdanından gider. Sen yalnızca ağ ücretini ödersin.')], 'Transferi yap', { kim: 'herkes', oldu: () => oku(A, adr, 'authorizationState', k.g, k.n), son: () => `Transfer yapıldı: ${mik(v)}` });
      }), 'a'), geri()));
  };

  /* ---------- 3. yanlış gelen varlık ---------- */
  const kurtarma = () => {
    const fazla = h.elde - h.kalan, a = kutu('koV', 'Başka bir token geldiyse adresi', { placeholder: A.tron ? 'T ile başlayan adres' : '0x ile başlayan adres' });
    const al = (v, tutar, ad, var_) => basla('kurtar', [v, tutar], () => [satir('Cüzdanına gelecek:', ad)], 'Cüzdanıma al', { oldu: var_, son: `Cüzdanına alındı: ${ad}` });
    ekran('Yanlış geleni kurtar', not('Birisi tokenın kontrat adresine yanlışlıkla para ya da token gönderdiyse buradan cüzdanına alırsın. Gerçek sahibine geri yollamak sana kalır.'), satir(`Kontratta bekleyen ${A.para}:`, par(h.para)), satir(`Yanlış gelen ${h.sembol}:`, mik(fazla)),
      el('div', { className: 'r' }, ...(h.para > 0n ? [dg(`${A.para} al`, () => calis(() => al(SIFIR, h.para, par(h.para), () => h.para === 0n)))] : []), ...(fazla > 0n ? [dg(`${h.sembol} al`, () => calis(() => al(adr, fazla, mik(fazla), () => h.elde === h.kalan)))] : [])),
      ...a.k, el('div', { className: 'r' }, dg('Bak ve al', () => calis(async () => {
        const v = adresOku(a.g.value); if (v === adr) throw hata('Bu, tokenın kendi adresi. Yukarıdaki satıra bak.'); yaz('Ağdan okunuyor...'); const [b, hn, s] = await Promise.all([oku(A, v, 'balanceOf', adr), oku(A, v, 'decimals'), oku(A, v, 'symbol')]);
        if (!b) throw hata(`Kontratta hiç ${String(s).slice(0, 16)} yok.`); await al(v, b, `${TR.guzel(b, Number(hn))} ${String(s).slice(0, 16)}`, async () => await oku(A, v, 'balanceOf', adr) === 0n);
      }), 'a'), geri()));
  };

  /* ---------- 4. yardımcı yetkili ---------- */
  const yardim = () => {
    const a = kutu('koY', 'Yardımcının cüzdan adresi'), sec = (id, ad) => { const g = el('input', { id, type: 'checkbox', style: 'flex:none;width:22px;height:22px;min-height:22px;accent-color:#e0115f' }); return { g, k: el('label', { htmlFor: id, style: 'display:flex;gap:10px;align-items:center;font-weight:400' }, g, ad) }; };
    const b = sec('koY1', 'Yeni token basabilsin'), c = sec('koY2', 'Logo, bilgi ve isim değiştirebilsin');
    ekran('Yardımcı yetkili', not('Güvendiğin birine yalnızca seçtiğin işi yaptırırsın. Satışa, paraya ve diğer yetkilere dokunamaz. Yetkiyi geri almak için adresi yaz, kutuları boş bırak.'), ...a.k, ...(h.basim !== null ? [b.k] : []), c.k,
      not('Yardımcı "Kolaylıklar" ekranını kendi cüzdanıyla açar. Basma yetkisi olan, sınırsız token basabilir.'), el('div', { className: 'r' }, dg('Devam', () => calis(async () => {
        const k = adresOku(a.g.value), y = (h.basim !== null && b.g.checked ? 1 : 0) + (c.g.checked ? 2 : 0); if (k === h.sahip) throw hata('Bu senin adresin, yetkilerin zaten var.'); if (Number(await oku(A, adr, 'yardimci', k)) === y) throw hata(y ? 'Bu kişide bu yetki zaten var.' : 'Bu kişide zaten yetki yok.');
        await basla('yardimciYaz', [k, y], () => [satir('Kişi:', yazi(k)), satir('Yetki:', [y & 1 && 'yeni token basma', y & 2 && 'logo, bilgi ve isim'].filter(Boolean).join(', ') || 'hiçbiri (yetki geri alınıyor)')], y ? 'Yetkiyi ver' : 'Yetkiyi geri al', { oldu: async () => Number(await oku(A, adr, 'yardimci', k)) === y, son: y ? 'Yetki verildi.' : 'Yetki geri alındı.' });
      }), 'a'), geri()));
  };

  /* ---------- 5. token basma (yardımcı da kullanır) ---------- */
  const basma = () => {
    const m = kutu('koB', `Basılacak miktar (${h.sembol})`, { inputMode: 'decimal' });
    ekran('Token bas', not('Yeni tokenlar bağlı cüzdana gelir, toplam arz artar.'), ...m.k, el('div', { className: 'r' }, dg('Devam', () => calis(async () => {
      const v = TR.miktarOku(m.g.value, h.hane); if (v <= 0n) throw hata('Basılacak miktarı yaz.'); const arz = await oku(A, adr, 'totalSupply'); if (arz + v > (1n << 255n)) throw hata('Bu miktar çok büyük.');
      await basla('mint', kim => [kim, v], kim => [satir('Basılacak:', mik(v)), satir('Gideceği cüzdan:', yazi(kim)), satir('Yeni toplam arz:', mik(arz + v))], 'Token bas', { kim: 1, oldu: async () => await oku(A, adr, 'totalSupply') >= arz + v, son: 'Token basıldı.' });
    }), 'a'), geri()));
  };

  /* ---------- 6. logo ve bilgiler ---------- */
  const web = (s, ad) => { s = s.trim(); if (s && !/^https:\/\/[^\s"<>]+\.[^\s"<>]+$/.test(s)) throw hata(ad + ' adresi https:// ile başlamalı.'); return s; };
  const bilgiler = () => calis(async () => {
    yaz('Şimdiki bilgiler okunuyor...'); let e = {}; const m = /^ipfs:\/\/(\w{46,})$/.exec(h.bilgi)?.[1];
    if (m) try { const y = await fetch(GECIT + m, { signal: AbortSignal.timeout(20000) }); if (!y.ok) throw 0; e = await y.json(); } catch { throw hata('Şimdiki bilgiler okunamadı. Eskiler silinmesin diye durduruldu, biraz sonra yeniden dene.'); }
    yaz(''); const ac_ = kutu('koA', 'Açıklama', { maxLength: 500, value: e.description || '' }), si = kutu('koS', 'Web sitesi', { value: e.external_link || '' }), xx = kutu('koX', 'X (Twitter)', { value: e.links?.x || '' }), tg = kutu('koT', 'Telegram', { value: e.links?.telegram || '' }), lo = kutu('koL', `Yeni logo (${e.image ? 'boş bırakırsan eskisi kalır' : 'PNG ya da JPG'})`, { type: 'file', accept: 'image/png,image/jpeg' }), pi = kutu('koP', 'Pinata anahtarı (JWT, yalnızca ilk sefer)', { style: '-webkit-text-security:disc' });
    ekran('Logo ve bilgiler', ...lo.k, ...ac_.k, ...si.k, ...xx.k, ...tg.k, ...(pinVar() ? [] : pi.k), not('Token sayfası hemen yenisini gösterir. Cüzdanlar ve borsa siteleri eskisini göstermeye devam edebilir.'), el('div', { className: 'r' }, dg('Devam', () => calis(async () => {
      const f = lo.g.files[0], b = { ...e, description: ac_.g.value.trim() || undefined, external_link: web(si.g.value, 'Web sitesi') || undefined }, l = { ...e.links, x: web(xx.g.value, 'X') || undefined, telegram: web(tg.g.value, 'Telegram') || undefined }; b.links = Object.values(l).some(Boolean) ? l : undefined; b.symbol = h.sembol; b.name = await oku(A, adr, 'name');
      if (f && (!/^image\/(png|jpeg)$/.test(f.type) || f.size > 1048576)) throw hata('Logo PNG ya da JPG ve en fazla 1 MB olmalı.'); if (!f && JSON.stringify(b) === JSON.stringify(JSON.parse(JSON.stringify(e)))) throw hata('Değişen bir şey yok.');
      const yeni = T_jwt(pi.g); if (!yeni && !pinVar()) throw hata('Pinata anahtarını yapıştır.'); let u;
      await basla('bilgiDegistir', () => [u], () => [satir('Logo:', f ? 'yenisi' : e.image ? 'aynı kalıyor' : 'yok'), satir('Açıklama:', b.description || 'yok')], 'Bilgileri değiştir', { kim: 2, once: async () => {
        yaz('Logo ve bilgiler yükleniyor...'); const j = yeni || await pinOku(); if (f) b.image = 'ipfs://' + await pinle(j, f, 'logo.' + (f.type === 'image/png' ? 'png' : 'jpg')); u = 'ipfs://' + await pinle(j, new Blob([JSON.stringify(b)], { type: 'application/json' }), h.sembol.replace(/[^\w-]/g, '_') + '.json'); if (yeni) await pinYaz(yeni);
      }, oldu: () => h.bilgi === u, son: 'Bilgiler değişti.' });
    }), 'a'), dg('Bilgileri kalıcı kilitle', () => calis(() => basla('bilgiyiKilitle', [], () => [el('p', {}, el('b', { textContent: 'Geri alınamaz. Logo ve bilgiler bir daha değiştirilemez.' }))], 'Kalıcı olarak kilitle', { oldu: () => h.bilgiKilitli, son: 'Logo ve bilgiler kalıcı olarak kilitlendi.' }))), geri()));
  });

  /* ---------- menü ---------- */
  const menu = () => {
    const g = (m, f) => { const b = dg(m, () => { if (mesgul) return; yaz(''); f(); }); b.style.width = '100%'; return b; };
    if (h.bitti) { ic.replaceChildren(not('Bu tokenın bütün yetkileri kalıcı olarak bırakılmış. Toplu gönderim ve ücretsiz transfer çalışmaya devam eder.'), el('div', { className: 'r' }, g('Ücretsiz transfer', ucretsiz))); return; }
    ic.replaceChildren(satir('Satış:', h.oran > 0n ? `açık, ${oranYaz(h.oran)}, kalan ${mik(h.kalan)}` : 'kapalı'), el('div', { className: 'r' }, g(h.oran > 0n ? 'Satışı yönet' : 'Kontrattan satış', satis), g('Ücretsiz transfer', ucretsiz), g('Yanlış geleni kurtar', kurtarma), g('Yardımcı yetkili', yardim), ...(h.basim ? [g('Token bas', basma)] : []), ...(h.bilgiKilitli ? [] : [g('Logo ve bilgileri değiştir', bilgiler)]),
      g('Bütün yetkileri bırak', () => calis(() => basla('yetkileriBirak', [], () => [el('p', {}, el('b', { textContent: 'Geri alınamaz.' })), el('p', { textContent: `Satış kapanır${h.kalan ? `, ${mik(h.kalan)} cüzdanına döner` : ''}. İsim, bilgi, basma, kurtarma ve yardımcı yetkileri sonsuza kadar biter. Önce kontratta kurtarılacak bir şey olmadığına bak.` })], 'Hepsini kalıcı bırak', { oldu: () => h.bitti, son: 'Bütün yetkiler kalıcı olarak bırakıldı.' })))),
      not('Toplu gönderim için sol menüdeki Toplu Gönderim\'i kullan. Bu tokenda izin ve ayrı kontrat istemez.'));
  };
  await calis(async () => {
    yaz('Ağdan okunuyor...'); E = await R.hazir(); I ||= new E.Interface(['function kolaySurum() view returns (uint8)', 'function name() view returns (string)', 'function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function totalSupply() view returns (uint256)', 'function balanceOf(address) view returns (uint256)', 'function contractURI() view returns (string)', 'function isimSahibi() view returns (address)', 'function yetkiBirakildi() view returns (bool)', 'function satisOrani() view returns (uint256)', 'function satisKalan() view returns (uint256)', 'function bilgiKilitli() view returns (bool)', 'function basimKapali() view returns (bool)', 'function paraBirimi() view returns (uint256)', 'function yardimci(address) view returns (uint8)', 'function authorizationState(address,bytes32) view returns (bool)',
      'function satisAc(uint256,uint256)', 'function satisKapat()', 'function kurtar(address,uint256)', 'function yardimciYaz(address,uint8)', 'function bilgiDegistir(string)', 'function bilgiyiKilitle()', 'function yetkileriBirak()', 'function mint(address,uint256)', 'function transferWithAuthorization(address,address,uint256,uint256,uint256,bytes32,uint8,bytes32,bytes32)']);
    await tazele(); const b = R.liste().find(x => x.ag === t.ag && x.adr === adr && x.durum === 'bekliyor' && x.hash && /^kolay:/.test(x.is)); if (b) { await R.sonucla(b, 2); if (b.durum === 'bekliyor') { bekleyen(b); return; } await tazele(); }
    yaz(''); menu();
  });
}
window.tpKolaylik = { ac };
})();
