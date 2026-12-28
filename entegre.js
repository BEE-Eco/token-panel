/* Token Paneli ile Satış Botu'nun ortak dosyası.
   Panelin bu tarayıcıdaki token kayıtlarını yalnızca okur. Hiçbir işlem imzalamaz, satış başlatmaz.
   Sohbet UI uzerinden tetiklenen test calismasi. */
(() => {
if (window.tpEntegre) return;
const EVM = /^0x[0-9a-fA-F]{40}$/;
const BICIM = { sol: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, eth: EVM, bnb: EVM, bnbu: EVM, tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/ };
const AD = { sol: 'Solana', bnb: 'BNB', bnbu: 'BNB Uniswap', eth: 'Ethereum', tron: 'Tron' };
// Panel ekranlarının kayıt anahtarları. Yalnızca gerçek ağlar: bot deneme ağında satmaz.
const PANEL = [[/^tp:sol-mainnet:/, 'sol'], [/^tp:dbc:sol-mainnet$/, 'sol'], [/^tp:evm:eth-main:/, 'eth'], [/^tp:evm:bsc-main:/, 'bnb'], [/^tp:tron:tron-main:/, 'tron']];
const uygun = (bot, adr) => Object.hasOwn(BICIM, bot) && typeof adr === 'string' && BICIM[bot].test(adr);
const oku = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
const anahtar = x => x.bot + ' ' + x.adr;
const kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
const bek = ms => new Promise(r => setTimeout(r, ms));
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const botAdresi = (bot, adr) => new URL(`satis.html#bot=${bot}&token=${adr}`, document.baseURI).href;

function liste() {
  const m = new Map();
  const ekle = (bot, adr, ad, zaman) => {
    if (!uygun(bot, adr)) return;
    const a = bot + ' ' + adr, o = m.get(a) || { bot, adr, ad: '', zaman: 0 };
    o.ad ||= String(ad || '').slice(0, 40); o.zaman ||= Number(zaman) || 0; m.set(a, o);
  };
  for (const x of oku('tp-bot')) ekle(x?.bot, x?.adr, x?.ad, x?.zaman);
  let anahtarlar = []; try { anahtarlar = Object.keys(localStorage); } catch { }
  for (const k of anahtarlar) {
    const p = PANEL.find(([r]) => r.test(k)); if (!p) continue;
    for (const x of oku(k)) typeof x === 'string' ? ekle(p[1], x) : ekle(p[1], x?.mint || x?.a, x?.symbol || x?.name, x?.at);
  }
  return [...m.values()].sort((a, b) => b.zaman - a.zaman);
}

/* ---------- satış botu tarafı ---------- */
function bot(evm) {
  const sol = document.querySelector('main'), grup = document.querySelector('[role=group][aria-label="Ağ seç"]');
  if (!sol || !grup || document.getElementById('panelKutu')) return;
  const TAB = ['sol', ...evm];
  const sec = el('select'), dg = el('button', { type: 'button', textContent: 'Bota ekle' }), durum = el('p', { hidden: true });
  const panel = el('a', { href: './', target: '_blank', rel: 'noopener', textContent: "Token Paneli'ni aç" });
  const satir = el('div', {}, sec, dg), baslik = el('strong', { textContent: 'Panelde ürettiğin tokenlar' }), k = el('div', { id: 'panelKutu' }, baslik, satir, durum, panel);
  sec.setAttribute('aria-label', 'Panelde ürettiğin tokenlar'); durum.setAttribute('role', 'status');
  baslik.style.cssText = 'display:block;margin-bottom:6px;font-size:14px';
  k.style.cssText = 'box-sizing:border-box;margin:0 0 16px;padding:10px 14px;border:1px solid #c9d2e8;border-radius:10px;background:#fff;color:#0b1f4b;font:15px system-ui,sans-serif';
  satir.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:6px';
  sec.style.cssText = 'flex:1 1 220px;width:auto;min-height:44px;margin:0'; dg.style.cssText = 'width:auto;min-height:44px;margin:0;padding:6px 16px';
  durum.style.cssText = 'margin:0 0 6px;overflow-wrap:anywhere'; panel.style.cssText = 'color:#0b1f4b;font-size:14px';
  // Seçili ağın sol sütunu: Solana'da #sol, diğer ağlarda botun kendi ayar bölümü
  const yerlestir = () => {
    const n = [...grup.children].findIndex(b => b.getAttribute('aria-pressed') === 'true');
    const hedef = n > 0 ? document.getElementById(TAB[n] + 'Bot')?.shadowRoot.querySelector('#ayar') : sol.querySelector('#sol') || sol;
    if (hedef && k.parentElement !== hedef) hedef.prepend(k);
  };
  grup.addEventListener('click', yerlestir); yerlestir();
  const adlar = {}; let l = [], sorulan = '';
  const ciz = () => {
    const secili = l[+sec.value];
    l = liste().filter(x => TAB.includes(x.bot)); satir.style.display = l.length ? 'flex' : 'none';
    sec.replaceChildren(...l.map((x, n) => new Option(`${x.ad || adlar[x.adr] || 'Token'} · ${AD[x.bot]} · ${kisa(x.adr)}`, n)));
    const n = secili ? l.findIndex(x => anahtar(x) === anahtar(secili)) : -1; if (n >= 0) sec.value = n;
    adBul();
  };
  async function adBul() {          // adı kayıtlı olmayan Solana tokenlarının sembolü, havuzu varsa fiyat sitesinden okunur
    const s = l.filter(x => x.bot === 'sol' && !x.ad && !adlar[x.adr]).map(x => x.adr).slice(0, 30).join(',');
    if (!s || s === sorulan) return; sorulan = s;
    try {
      const r = await (await fetch('https://api.dexscreener.com/tokens/v1/solana/' + s, { signal: AbortSignal.timeout(6000) })).json();
      let yeni = false;
      for (const p of r) for (const t of [p.baseToken, p.quoteToken]) if (t && s.includes(t.address) && !adlar[t.address]) { adlar[t.address] = String(t.symbol).slice(0, 20); yeni = true; }
      if (yeni) ciz();
    } catch { }
  }
  const calisiyor = x => x.bot === 'sol' ? !!document.querySelector('iframe[sandbox]') : document.getElementById(x.bot + 'Bot')?.shadowRoot.querySelector('#basla')?.textContent === 'Durdur';
  const solKutu = () => [sol.querySelector('#satadres'),
    [...sol.querySelectorAll('button')].find(b => /(listeye|token) ekle|^

 ekle

$/i.test(b.textContent))];
  let sira = Promise.resolve();
  const aktar = x => sira = sira.then(() => ekleBota(x)).catch(e => { console.error(e); });
  async function ekleBota(x) {
    const n = TAB.indexOf(x.bot), yaz = m => { durum.textContent = m; durum.hidden = false; k.hidden = false; };
    grup.children[n].click();
    let kutu, d, ev, kok;
    if (n) {
      ev = document.getElementById(x.bot + 'Bot'); kok = ev.shadowRoot; kutu = kok.querySelector('#adr'); d = kok.querySelector('#ekle');
      yaz(`${AD[x.bot]} botu açılıyor...`);
      for (let i = 0; i < 300 && !ev.dataset.hazir; i++) await bek(200);       // kayıtlı liste yüklenmeden eklenmez: ayarların silinmesin
      if (!ev.dataset.hazir) { kutu.value = x.adr; yaz(`${AD[x.bot]} botu yüklenemedi. Sayfayı yenileyip yeniden dene. Token adresi: ${x.adr}`); return; }
    } else [kutu, d] = solKutu();
    if (!kutu || !d) { yaz(`${AD[x.bot]} adres kutusuna şunu yapıştır: ${x.adr}`); return; }
    const var_ = () => n ? kok.querySelector('#liste').textContent.toLowerCase().includes(x.adr.toLowerCase()) : (localStorage.getItem('usta_satis') || '').includes(x.adr);
    if (var_()) { kutu.scrollIntoView({ block: 'center' }); yaz(`Bu token ${AD[x.bot]} listende zaten var.`); return; }
    if (d.disabled || calisiyor(x)) { yaz(`${AD[x.bot]} botu şu an çalışıyor. Durdurunca "Bota ekle" düğmesine yeniden bas.`); return; }
    kutu.value = x.adr; kutu.dispatchEvent(new Event('input', { bubbles: true })); kutu.scrollIntoView({ block: 'center' });
    yaz(`${AD[x.bot]} listesine ekleniyor...`); d.click();
    for (let i = 0; i < 100 && !var_(); i++) {
      await bek(200);
      if (n && i > 3 && !d.disabled && !var_()) break;       // bot işini bitirdi ama eklemedi: nedeni kendi satırında yazar
    }
    yaz(var_() ? `${AD[x.bot]} listesine eklendi. Ayarlarını seç; satışı sen başlatırsın.`
      : `Kendiliğinden eklenemedi${n ? ': ' + kok.querySelector('#durum').textContent : ''}. Adres kutuda, "Listeye ekle" düğmesine bas.`);
  }
  dg.onclick = () => { const x = l[+sec.value]; if (x) aktar(x); };
  addEventListener('storage', e => {
    if (e.key === 'tp-gonder') {                  // panel açık bota gönderiyor
      let g; try { g = JSON.parse(e.newValue); } catch { return; }
      if (!uygun(g?.bot, g?.adr) || !TAB.includes(g.bot) || calisiyor(g)) return;   // çalışıyorsa panel yeni sekme açar
      try { localStorage.setItem('tp-aldim', String(g.no)); } catch { return; }
      ciz(); aktar(g);
    } else if (e.key === 'tp-bot' || e.key?.startsWith('tp:')) ciz();
  });
  ciz();
  const h = new URLSearchParams(location.hash.slice(1)), gelen = { bot: h.get('bot'), adr: h.get('token') || '' };
  if (uygun(gelen.bot, gelen.adr) && TAB.includes(gelen.bot)) { history.replaceState(null, '', location.pathname + location.search); aktar(gelen); }
}

/* ---------- panel tarafı ---------- */
function panel() {
  let cubuk;
  const kapat = () => { cubuk?.remove(); cubuk = null; };
  const goster = (...icerik) => {
    kapat();
    const x = el('button', { type: 'button', textContent: 'Kapat' }); x.onclick = kapat;
    x.style.cssText = 'width:auto;min-height:40px;margin:0;padding:4px 14px;border:1px solid #fff;border-radius:8px;background:transparent;color:#fff;cursor:pointer';
    cubuk = el('div', { id: 'botCubuk' }, ...icerik, x); cubuk.setAttribute('role', 'status');
    cubuk.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:640px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;padding:12px 16px;border-radius:12px;background:#0b1f4b;color:#fff;font:15px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3)';
    document.body.append(cubuk);
  };
  // Bot açıksa token oraya gider; yanıt gelmezse yeni sekme açılır
  const gonder = (b, adr) => {
    const no = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    try { localStorage.setItem('tp-gonder', JSON.stringify({ bot: b, adr, no })); } catch { }
    setTimeout(() => {
      let aldi = ''; try { aldi = localStorage.getItem('tp-aldim'); } catch { }
      if (aldi === no) goster('Token açık satış botuna gitti. Bot sekmesine geç.');
      else window.open(botAdresi(b, adr), '_blank', 'noopener');
    }, 600);
  };
  document.addEventListener('click', e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const a = e.composedPath().find(x => x.tagName === 'A' && x.href.includes('satis.html#bot='));
    if (!a) return;
    const h = new URLSearchParams(a.href.split('#')[1]), b = h.get('bot'), adr = h.get('token');
    if (!uygun(b, adr)) return;
    e.preventDefault(); gonder(b, adr);
  }, true);
  const menu = () => {
    const n = document.querySelector('nav');
    if (!n || document.getElementById('botNav')) return;
    const a = el('a', { id: 'botNav', href: 'satis.html', target: '_blank', rel: 'noopener', textContent: 'Satış Botu ↗' });
    a.onclick = e => { e.preventDefault(); e.stopPropagation(); window.open(new URL('satis.html', document.baseURI).href, '_blank', 'noopener'); };
    n.append(a);
  };
  // Panelin hangi ekranından üretilirse üretilsin, yeni token kaydı görülünce gönderme çubuğu çıkar
  const acilis = Date.now(), bildik = new Set(liste().map(anahtar));
  const bak = () => {
    menu();
    for (const x of liste()) {
      if (bildik.has(anahtar(x))) continue;
      bildik.add(anahtar(x));
      if (x.zaman && x.zaman < acilis - 60000) continue;      // eski kayıt sonradan listeye girdi
      goster(el('span', { textContent: `Yeni token: ${x.ad || kisa(x.adr)} (${AD[x.bot]})` }),
        el('a', { href: botAdresi(x.bot, x.adr), target: '_blank', rel: 'noopener', textContent: 'Satış botuna gönder', style: 'padding:8px 14px;border-radius:8px;background:#e0115f;color:#fff;text-decoration:none;font-weight:600' }));
    }
  };
  bak(); setInterval(bak, 1500);
}

window.tpEntegre = { liste, bot };
if (document.querySelector('script[src*="kolay-uret.js"]')) panel();
})();