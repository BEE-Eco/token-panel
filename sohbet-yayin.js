/* Sohbet kartındaki "Yayına al": yapay zekânın hazırladığı değişikliği gösterir, test geçtiyse onayla yayına alır.
   Yayını sohbet-yayin.yml yapar ve testi orada bir kez daha denetler. Onay verilmeden hiçbir şey yayına çıkmaz. */
(() => {
const log = document.getElementById('sb-log'); if (!log || window.tpSohbetYayin) return; window.tpSohbetYayin = true;
const API = 'https://api.github.com/repos/BEE-Eco/token-panel/', ARA = 4000, asil = window.fetch.bind(window);
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; }, bek = ms => new Promise(r => setTimeout(r, ms)), u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// Yalnızca okuyan ya da görünüşle ilgili dosyalar. Burada olmayan her dosya için uyarı çıkar
const GUVENLI = /^(README\.md|izleme\.js|zemin\.js|manifest\.webmanifest|simge\/[\w.-]+)$/;
async function anahtar() {
  try { await window.__tpKeyReady; const v = JSON.parse(localStorage.getItem('tp:sb-pat')); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(v.iv) }, window.__tpLocalKey, u8(v.ct))); } catch { throw new Error('Önce yukarıdan GitHub anahtarını kaydet.'); }
}
async function al(yol, o = {}) {
  const r = await asil(API + yol + (o.method ? '' : (yol.includes('?') ? '&' : '?') + '_=' + Date.now()), { cache: 'no-store', ...o, headers: { Authorization: 'Bearer ' + await anahtar(), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(r.status === 401 ? 'GitHub anahtarının süresi dolmuş. Yenisini kaydet.' : r.status === 403 ? 'GitHub anahtarının izni yetmiyor ("Actions: Read and write" gerekir).' : `GitHub yanıt vermedi (${r.status}).`);
  return r.status === 204 ? null : r.json();
}
async function testBekle(sha, kart) {
  for (let i = 0; i < 225 && kart.isConnected; i++) {
    const t = (await al(`actions/workflows/panel-testi.yml/runs?head_sha=${sha}&event=workflow_dispatch&per_page=5`).catch(() => null))?.workflow_runs?.[0];
    if (t?.status === 'completed') return t.conclusion === 'success'; if (!t && i > 45) throw new Error('Panelin testi başlamadı.'); await bek(ARA);
  }
  throw new Error('Panelin testi gecikti.');
}
async function yayinla(no, sha, yaz) {
  const istek = crypto.randomUUID(); await al('actions/workflows/sohbet-yayin.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { pr: String(no), sha, istek } }) });
  yaz('Yayına alınıyor, birkaç dakika sürebilir. Sayfayı yenileme...');
  for (let i = 0; i < 240; i++) {
    await bek(ARA); const x = (await al('actions/workflows/sohbet-yayin.yml/runs?per_page=30').catch(() => null))?.workflow_runs?.find(k => String(k.display_title).includes(istek)); if (x?.status !== 'completed') continue;
    if (x.conclusion === 'success') return 'Yayında ✅ Birkaç dakika sonra sayfayı yenileyince görürsün.';
    if ((await al('pulls/' + no).catch(() => null))?.merged) return 'Değişiklik birleştirildi ama yayına çıktığı doğrulanamadı. 10 dakika sonra sayfayı yenileyip bak.';
    throw new Error('Yayına alınamadı, panel eski halinde duruyor. Yeniden dene.');
  }
  throw new Error('GitHub\'dan yanıt gecikti. Birkaç dakika sonra sayfayı yenileyip bak.');
}
async function kur(kart, no) {
  const k = el('div', { className: 'sb-yayin' }), d = el('p'), ic = el('div'), sat = el('div', { className: 'row' }); d.setAttribute('role', 'status'); k.append(ic, d, sat); kart.append(k);
  const sil = g => { const b = kart.querySelector('.sb-del-btn'); if (b) b.hidden = g; }, dugme = (t, f, pri) => { const b = el('button', { type: 'button', textContent: t, className: pri ? 'pri' : '' }); b.onclick = f; return b; };
  const bas = async () => {
    sat.replaceChildren(); ic.replaceChildren(); d.textContent = 'Değişiklik okunuyor...';
    try {
      const p = await al('pulls/' + no); if (p.merged) { d.textContent = 'Bu değişiklik yayına alınmış ✅'; return; } if (p.state !== 'open') { d.textContent = 'Bu değişiklik kapatılmış.'; return; }
      const f = await al(`pulls/${no}/files?per_page=100`), sha = p.head.sha, riskli = f.filter(x => !GUVENLI.test(x.filename)).map(x => x.filename), kapali = f.some(x => /^(index|bot|satis)\.html$/.test(x.filename));
      const dt = el('details', {}, el('summary', { textContent: 'Değişen satırları göster', style: 'min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600' }), ...f.map(x => el('pre', { textContent: x.filename + '\n' + (/\.html$/.test(x.filename) && kapali ? 'Şifreli dosya, içi burada gösterilemez.' : (x.patch || 'Gösterilemiyor.').slice(0, 6000)), style: 'white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px' })));
      ic.append(el('p', {}, el('b', { textContent: 'Değişen dosyalar: ' }), f.map(x => x.filename).join(', ')));
      if (riskli.length) { const u = el('p', { textContent: 'DİKKAT: Bu değişiklik token, cüzdan ya da satış işlemlerini etkileyebilir (' + riskli.join(', ') + ').' + (kapali ? ' Şifreli sayfa da değişti, içi burada görünmez.' : '') + ' Emin değilsen yayına alma.', style: 'font-size:19px;font-weight:700;padding:12px;border:3px solid #b3261e;border-radius:10px' }); ic.append(u); }
      ic.append(dt); d.textContent = 'Panelin testi sürüyor, bitince "Yayına al" düğmesi çıkar...';
      if (!await testBekle(sha, kart)) { d.textContent = 'Panelin testi geçmedi ❌ Bu değişiklik yayına alınamaz. İsteği başka sözlerle yeniden yazabilirsin.'; return; }
      const hazir = () => { d.textContent = 'Panelin testi geçti ✅ Henüz yayında değil.'; sil(false); sat.replaceChildren(dugme('Yayına al', () => {
        d.textContent = 'Herkesin kullandığı panel değişecek. Yayına alınsın mı?'; const v = dugme('Vazgeç', hazir);
        sat.replaceChildren(dugme('Evet, yayına al', async () => { sat.replaceChildren(); sil(true); d.textContent = 'Başlatılıyor...'; try { d.textContent = await yayinla(no, sha, m => { d.textContent = m; }); } catch (e) { d.textContent = e.message; sat.replaceChildren(dugme('Yeniden dene', bas)); } sil(false); }, true), v); v.focus();
      }, true)); }; hazir();
    } catch (e) { d.textContent = e.message; sat.replaceChildren(dugme('Yeniden dene', bas)); }
  };
  bas();
}
const bak = () => { for (const kart of log.children) { const m = kart.querySelector('.sb-status a[href]')?.href.match(/^https:\/\/github\.com\/BEE-Eco\/token-panel\/pull\/(\d+)$/); if (m && !kart.querySelector('.sb-yayin')) kur(kart, m[1]); } };
new MutationObserver(bak).observe(log, { childList: true, subtree: true }); bak();
})();
