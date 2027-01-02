/* Solana Token Üret: referans token. Adresi yazılan tokenın özelliklerini ağdan okur, formu doldurur. Hiçbir şey imzalatmaz.
   yak.js'ten sonra yüklenir. Form panelin şifreli bölümündedir: alanlar etiket yazısından bulunur, bulunamayan alan kullanıcıya söylenir. */
(() => {
const T = window.tpKolay, Y = window.tpYak, net = document.getElementById('net'), form = document.getElementById('f-uret'); if (!T || !Y?.solRpc || !net || !form || window.tpSolReferans) return;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const ACIKLAMA = 'Arz, ondalık, yetkiler, vergi ve diğer özellikler aşağıya dolar. Ad, sembol ve logoyu sen girersin.';
const g = el('input', { id: 'solRef', autocomplete: 'off', spellcheck: false, placeholder: 'Token (mint) adresi' }), b = el('button', { type: 'button', textContent: 'Özelliklerini yükle' }), d = el('div', { textContent: ACIKLAMA });
g.autocapitalize = 'off'; g.style.cssText = 'flex:1 1 260px;width:auto;min-width:0'; d.setAttribute('role', 'status'); d.style.cssText = 'font-size:14px;margin-top:8px;overflow-wrap:anywhere'; b.style.cssText = 'min-height:44px;font:inherit;font-weight:700;border:1px solid #0b1f4b;border-radius:10px;background:#0b1f4b;color:#fff;padding:8px 18px;cursor:pointer';
const r = el('div', {}, g, b); r.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap'; const k = el('div', { id: 'solRefKutu' }, el('label', { htmlFor: 'solRef', textContent: 'Referans token (isteğe bağlı)' }), r, d); k.style.cssText = 'border:1px solid #9fb0d0;border-radius:12px;padding:12px 14px;margin-bottom:16px'; form.prepend(k);

const duz = s => s.replace(/\s+/g, ' ').trim(), alan = bas => [...form.querySelectorAll('label')].find(l => !k.contains(l) && duz(l.textContent).startsWith(bas))?.control || null;
const haber = e => { for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); };
const ondalikli = (ham, h) => { const s = BigInt(ham).toString().padStart(h + 1, '0'), t = h ? s.slice(0, -h) : s, k = h ? s.slice(-h).replace(/0+$/, '') : ''; return k ? t + '.' + k : t; };

async function oku(ag, adr) {
  const v = (await Y.solRpc(ag, 'getAccountInfo', adr, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value, i = v?.data?.parsed?.info;
  if (!v || !Y.PROG.includes(v.owner) || v.data?.parsed?.type !== 'mint') throw T.hata('Bu adreste seçili ağda token yok. Adresi ve üstteki ağı kontrol et.');
  const u = Object.fromEntries((i.extensions || []).map(x => [x.extension, x.state || {}])), ucret = u.transferFeeConfig?.newerTransferFee || u.transferFeeConfig?.olderTransferFee, faiz = Number(u.interestBearingConfig?.currentRate), olcek = u.scaledUiAmountConfig, md = u.tokenMetadata || {};
  const carpan = olcek ? Number(olcek.newMultiplierEffectiveTimestamp) * 1000 <= Date.now() && olcek.newMultiplier ? olcek.newMultiplier : olcek.multiplier : 0;
  return { ad: md.name || '', sembol: md.symbol || '', klasik: v.owner === Y.PROG[0], on: i.decimals, ham: BigInt(i.supply), mint: !!i.mintAuthority, dondur: !!i.freezeAuthority, ucret, faiz, carpan, kanca: !!u.transferHook?.programId, grup: !!u.tokenGroup, uye: !!u.tokenGroupMember, var_: n => n in u, beyaz: u.defaultAccountState?.accountState === 'frozen' };
}
let no = 0;
async function yukle() {
  const ag = net.value, n = ++no, adr = g.value.trim(); if (!/^sol-/.test(ag)) return;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(adr)) { d.textContent = 'Token adresini kontrol et. 32 ile 44 karakter arasında olur.'; g.focus(); return; }
  b.disabled = true; d.textContent = 'Token ağdan okunuyor...';
  try {
    const t = await oku(ag, adr); if (n !== no || net.value !== ag) return;
    const sablon = alan('Hazır şablon'), eksik = [], yapilan = [];
    if (sablon) { const v = t.klasik ? 'klasik' : ''; if ([...sablon.options].some(o => o.value === v)) { sablon.value = v; haber(sablon); } }
    const koy = (bas, v, ad) => { const e = alan(bas); if (!e) { if (v) eksik.push(ad || bas); return; } if (e.type === 'checkbox') { if (e.checked !== !!v) { e.checked = !!v; haber(e); } } else { e.value = String(v); haber(e); } if (v && v !== true) return; if (v) { yapilan.push(ad); const k = e.closest('details'); if (k) k.open = true; } };
    koy('Toplam arz', ondalikli(t.ham, t.on).split('.')[0], 'toplam arz'); koy('Ondalık', String(t.on), 'ondalık');
    koy('İşlem vergisi', !!t.ucret, 'işlem vergisi'); if (t.ucret) { const ust = BigInt(t.ucret.maximumFee || 0), s = t.ham > 0n && ust > t.ham ? t.ham : ust; koy('Vergi oranı', String(Number(t.ucret.transferFeeBasisPoints) / 100)); koy('Tek işlemde en fazla vergi', ondalikli(s, t.on)); }
    koy('Transfer edilemez', t.var_('nonTransferable'), 'transfer edilemez'); koy('Faizli görünüm', t.var_('interestBearingConfig'), 'faizli görünüm'); if (t.var_('interestBearingConfig') && Number.isFinite(t.faiz)) koy('Yıllık oran', String(t.faiz / 100));
    koy('Beyaz liste', t.beyaz, 'beyaz liste'); koy('Kalıcı yetkili', t.var_('permanentDelegate'), 'kalıcı yetkili'); koy('Durdurulabilir', t.var_('pausableConfig'), 'durdurulabilir'); koy('Kapatılabilir', t.var_('mintCloseAuthority'), 'kapatılabilir');
    koy('Ölçekli gösterim', t.var_('scaledUiAmountConfig'), 'ölçekli gösterim'); if (t.carpan) koy('Başlangıç çarpanı', String(t.carpan));
    koy('Sonradan basılabilsin', t.mint, 'sonradan basma (mint)'); koy('Freeze (dondurma)', t.dondur, 'dondurma yetkisi');   // en sonda: beyaz liste açıkken form dondurmayı kendisi işaretler
    const p = m => el('div', { textContent: m }), elle = [t.grup && 'koleksiyon', t.uye && 'koleksiyon üyeliği', t.kanca && 'transfer kancası (hook)'].filter(Boolean);
    d.replaceChildren(el('b', { textContent: `Okunan token: ${(t.ad || 'adı okunamadı').slice(0, 60)}${t.sembol ? ` (${t.sembol.slice(0, 20)})` : ''}` }), p(`Türü: ${t.klasik ? 'Klasik SPL' : 'Token-2022'}`), p(`Toplam arz: ${BigInt(ondalikli(t.ham, t.on).split('.')[0]).toLocaleString('tr-TR')}, ondalık: ${t.on}`),
      p(yapilan.length ? `İşaretlenen özellikler: ${yapilan.join(', ')}` : 'Ek özelliği ve açık yetkisi yok.'), ...(t.ucret ? [p(`Vergi: %${(Number(t.ucret.transferFeeBasisPoints) / 100).toLocaleString('tr-TR')}`)] : []),
      ...(elle.length ? [p(`Bunu kendiliğinden ayarlayamadım: ${elle.join(', ')}.`)] : []), ...(eksik.length ? [p(`Formda bulunamadı, elle ayarla: ${eksik.join(', ')}.`)] : []), p('Ad, sembol ve logoyu kendi tokenın için sen gir.'));
  } catch (e) { if (n === no) d.textContent = e?.bizim ? e.message : 'Token şu an okunamadı. Biraz sonra yeniden dene.'; }
  if (n === no) b.disabled = false;
}
b.onclick = yukle; g.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); yukle(); } };
net.addEventListener('change', () => { no++; g.value = ''; b.disabled = false; d.textContent = ACIKLAMA; });
window.tpSolReferans = { oku };
})();
