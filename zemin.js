/* Zemin: parlak beyaz kutuları ve açık zemini buz mavisine çevirir. Panelin ve bütün ekranların stil kuralları tek yerden düzeltilir.
   Renkler değişkenle verilir, kuralın kendi rengi yedekte kalır: koyu görünümde ya da bu dosya kaldırılınca eski renkler döner. */
(() => {
const kok = document.documentElement, st = document.createElement('style');
st.textContent = 'html[data-buz]{--buz-zemin:#c5d1e6;--buz-kart:#e1e8f4;--buz-kutu:#f0f4fa;--buz-cizgi:#9fb0d0;--buz-soluk:#3d4a6b;--buz-pembe:#a30d45}html[data-buz] textarea{background-color:var(--buz-kutu);border:1px solid var(--buz-cizgi);color:#0b1f4b}';
document.head.append(st);
const p = document.createElement('i'); p.hidden = true; document.body.append(p);
const say = c => { const m = c.match(/[\d.]+/g) || []; return m.length < 3 || (m.length > 3 && Number(m[3]) < .95) ? null : m.slice(0, 3).map(Number); };
const coz = (oz, v, ne) => { p.style.cssText = ''; p.style.setProperty(oz, v); if (!p.style.length) return null; const c = getComputedStyle(p); return oz === 'background' && c.backgroundImage !== 'none' ? null : say(c[ne]); };
let sayfa = '';
const zeminOku = () => { const c = [document.body, kok].map(x => say(getComputedStyle(x).backgroundColor)).find(Boolean) || [255, 255, 255]; sayfa = c.join(); return Math.min(...c) > 200; };
const acik = c => Math.min(...c) >= 250;
// r: stil kuralı ya da satır içi rengi olan öğe
function kural(r, sec = r.selectorText) {
  if (r.cssRules?.length) for (const x of r.cssRules) kural(x);
  const s = r.style; if (!s || !sec) return;
  const yaz = (oz, v) => s.setProperty(oz, v, s.getPropertyPriority(oz));
  for (const oz of ['background', 'background-color']) {
    const v = s.getPropertyValue(oz); if (!v || v.includes('--buz')) continue; const c = coz(oz, v, 'backgroundColor'); if (!c) continue;
    const ad = acik(c) ? (/\b(input|select|textarea)\b/.test(sec) ? 'kutu' : 'kart') : c.join() === sayfa ? 'zemin' : ''; if (ad) { yaz(oz, `var(--buz-${ad},${v})`); break; }
  }
  { const v = s.getPropertyValue('color'); const c = v && !v.includes('--buz') && coz('color', v, 'color')?.join(), ad = { '90,103,136': 'soluk', '224,17,95': 'pembe' }[c]; if (ad) yaz('color', `var(--buz-${ad},${v})`); }
  for (const oz of ['border', 'border-top', 'border-bottom', 'border-color']) {
    const v = s.getPropertyValue(oz); if (!v || v.includes('--buz')) continue;
    const m = oz === 'border-color' ? ['', '', v] : v.match(/^(\S+ (?:solid|dashed) )(.+)$/); if (!m) continue; const renk = m[2] || m[1], on = oz === 'border-color' ? '' : m[1];
    const c = coz('color', renk, 'color'); if (c && Math.min(...c) >= 195 && !acik(c)) yaz(oz, `${on}var(--buz-cizgi,${renk})`);
  }
}
function gez(k) {
  for (const e of k.querySelectorAll('[style]')) kural(e, e.tagName.toLowerCase());
  for (const y of k.styleSheets) { if (y.ownerNode === st) continue; try { for (const r of y.cssRules) kural(r); } catch { } } }
// Bazı kutular her çizimde stilini de yeniden yazar: ekrana basılmadan hemen çevrilir
const golge = new MutationObserver(l => { if (kok.hasAttribute('data-buz')) for (const k of new Set(l.map(x => x.target))) gez(k); }), gorulen = new WeakSet();
function uygula() {
  kok.removeAttribute('data-buz'); const isik = zeminOku();
  const ic = k => { gez(k); for (const x of k.querySelectorAll('*')) if (x.shadowRoot) { ic(x.shadowRoot); if (!gorulen.has(x)) { gorulen.add(x); golge.observe(x.shadowRoot, { childList: true }); } } }; if (isik) ic(document);
  kok.toggleAttribute('data-buz', isik);
}
let sira = 0; const iste = () => { if (!sira) sira = setTimeout(() => { sira = 0; uygula(); }, 30); };
const izle = new MutationObserver(iste); izle.observe(document.head, { childList: true }); izle.observe(document.body, { childList: true });
const ana = document.querySelector('main')?.parentElement; if (ana && ana !== document.body) izle.observe(ana, { childList: true });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', iste); addEventListener('load', iste);
// Tıklamayla sonradan çizilen kutular da çevrilsin
addEventListener('click', iste, true); document.addEventListener('visibilitychange', iste);
uygula(); window.tpZemin = uygula;
})();
