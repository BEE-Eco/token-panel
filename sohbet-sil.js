/* Sohbet ekranındaki "Sil": kartla birlikte o sohbetin GitHub kayıtlarını da siler.
   Silmeyi sohbet-sil.yml yapar, burası yalnızca onu başlatır ve bitmesini bekler. Silinmeden kart listeden kalkmaz. */
(() => {
const log = document.getElementById('sb-log'); if (!log || window.tpSohbetSil) return; window.tpSohbetSil = true;
const API = 'https://api.github.com/repos/BEE-Eco/token-panel/actions/', IDLER = new WeakMap(), asil = window.fetch;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; }, bek = ms => new Promise(r => setTimeout(r, ms)), u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// Hangi kartın hangi istekle gönderildiği: izin verilip yeniden gönderilen kartın birden çok isteği olur
window.fetch = async function (u, o) {
  let kart, id; if (typeof u === 'string' && u.endsWith('/actions/workflows/sohbet-ai.yml/dispatches')) try { id = JSON.parse(o.body).inputs.request_id; kart = [...log.children].find(k => /^İzinle devam/.test(k.querySelector('.sb-status')?.textContent || '')) || log.firstElementChild; } catch { }
  const r = await asil.apply(this, arguments); if (r.ok && kart && id) IDLER.set(kart, [...(IDLER.get(kart) || []), id]); return r;
};
async function anahtar() {
  try { await window.__tpKeyReady; const v = JSON.parse(localStorage.getItem('tp:sb-pat')); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(v.iv) }, window.__tpLocalKey, u8(v.ct))); } catch { throw new Error('Önce yukarıdan GitHub anahtarını kaydet.'); }
}
async function sil(idler, yaz) {
  const tok = await anahtar(), istek = crypto.randomUUID(), git = (yol, o = {}) => asil(API + yol, { cache: 'no-store', ...o, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
  const r = await git('workflows/sohbet-sil.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { idler: idler.join(), istek } }) });
  if (!r.ok) throw new Error(r.status === 401 ? 'GitHub anahtarının süresi dolmuş. Yenisini kaydet.' : r.status === 403 ? 'GitHub anahtarının izni yetmiyor ("Actions: Read and write" gerekir).' : `GitHub silmeyi başlatmadı (${r.status}).`);
  yaz('GitHub\'dan siliniyor, genelde bir dakika sürer...');
  for (let i = 0; i < 100; i++) {
    await bek(4000); let x; try { const l = await git('workflows/sohbet-sil.yml/runs?per_page=30&_=' + Date.now()); if (!l.ok) continue; x = (await l.json()).workflow_runs.find(k => String(k.display_title).includes(istek)); } catch { continue; }
    if (x?.status !== 'completed') continue;
    if (x.conclusion !== 'success') throw new Error('GitHub\'da silme tamamlanmadı. Yeniden dene.');
    await git('runs/' + x.id, { method: 'DELETE' }).catch(() => { }); return;   // silme işinin kendi kaydı da kalmasın
  }
  throw new Error('GitHub\'dan yanıt gecikti. Biraz sonra yeniden dene.');
}
let sira = Promise.resolve();   // silmeler sırayla: GitHub aynı anda bekleyen ikinci işi iptal eder
log.addEventListener('click', e => {
  const b = e.target.closest('.sb-del-btn'); if (!b) return; const kart = [...log.children].find(k => k.contains(b)), idler = IDLER.get(kart); if (!idler) return;   // GitHub'a hiç gitmemişse yalnızca kart kalkar
  e.preventDefault(); e.stopPropagation(); if (kart.querySelector('.sb-sil')) return; b.hidden = true;
  const d = el('p', { textContent: 'Bu sohbet GitHub\'dan da kalıcı silinsin mi? Geri getirilemez. Yayına almadığın bir değişiklik açtıysa o da kapatılır.' }); d.setAttribute('role', 'status');
  const evet = el('button', { type: 'button', textContent: 'Evet, sil' }), hayir = el('button', { type: 'button', textContent: 'Vazgeç' }), sat = el('div', { className: 'row' }, evet, hayir), k = el('div', { className: 'sb-sil' }, d, sat); kart.append(k); evet.focus();
  hayir.onclick = () => { k.remove(); b.hidden = false; b.focus(); };
  evet.onclick = () => { sat.hidden = true; sat.style.display = 'none'; d.textContent = 'Silme sırasını bekliyor...'; sira = sira.then(async () => { try { await sil(idler, m => { d.textContent = m; }); kart.remove(); } catch (x) { d.textContent = x.message; evet.textContent = 'Yeniden dene'; sat.hidden = false; sat.style.display = ''; } }); };
}, true);
})();
