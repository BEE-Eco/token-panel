/* Kayıt yedeği: token listesi, lansmanlar ve işlem geçmişi yalnızca bu tarayıcıda durur. Buradan şifreli dosyaya indirilir, başka tarayıcıda geri yüklenir.
   kolay-uret.js'ten sonra yüklenir, Tokenlerim sayfasının altında görünür. Ağa bağlanmaz, işlem imzalatmaz.
   Dosya panel şifresiyle şifrelenir. Pinata, Etherscan, RPC, e-posta ve cüzdan bağlantısı kayıtları yedeğe girmez: yalnızca aşağıdaki listede adı geçen kayıtlar alınır.
   Süren işlem de girmez: eski bir yedekten dönerse aynı gönderim ikinci kez yapılabilir. */
(() => {
const T = window.tpKolay, ana = document.querySelector('main'); if (!T || !ana || window.tpYedek) return;
const { hata, indir, kaldirildi } = T, TUR = 'token-paneli-yedek', SURUM = 1, ENCOK = 20e6;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };

/* ---------- hangi kayıtlar ---------- */
const LISTE = ['kolay-uret', 'tek-kisilik', 'egri-lansman', 'flap-lansman', 'tp-eklenen', 'acik-havuz', 'tron-havuz', 'tron-kapi', 'tp-bot', 'tp-izle-ek', 'tp-izle-gizli', 'tp-transfer', 'tp-toplu', 'tp-yak', 'tp-isim', 'tp-isim-plan'];
const NESNE = ['tp-karsilik', 'tp-dogrula', 'tek-kisilik-fab', 'tp-toplu-kontrat'];
const PANEL = /^tp:(?:(?:evm|tron):)?((?:sol|eth|base|bsc|tron)-[a-z]+):[\w:.-]{1,120}$|^tp:dbc:(sol-[a-z]+)$/, IZLE = /^tp-izle-(?:alis|cuzdan)-/;
const tur = k => LISTE.includes(k) || PANEL.test(k) ? 'liste' : NESNE.includes(k) ? 'nesne' : IZLE.test(k) ? 'tek' : '';
// Panelin kendi listelerinden yalnızca token kayıtları alınır: adres ya da mint / a alanı olan kayıt
const ADRES = /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/, tokenMi = x => ADRES.test(typeof x === 'string' ? x : x?.mint || x?.a || '');
const nesneMi = v => !!v && typeof v === 'object' && !Array.isArray(v);

// Süren işlem: sonucu belli olmayan, imzalı metni duran ya da partileri bitmemiş kayıt
const suren = (k, x) => /"durum":"bekliyor"|"imzali":/.test(JSON.stringify(x)) || k === 'tp-toplu' && !(Array.isArray(x?.partiler) && x.partiler.every(p => p?.durum === 'tamam'));
// Anahtar gibi görünen alan ya da sayfaya kod sokabilecek yazı taşıyan kayıt alınmaz
const GIZLI = /^(secret|secretkey|private|privatekey|priv|seed|mnemonic|sk|jwt|parola|sifre|anahtar)$/i;
const temiz = v => typeof v === 'string' ? !/<|javascript:/i.test(v) : !v || typeof v !== 'object' ? true
  : Array.isArray(v) && v.length === 64 && v.every(n => Number.isInteger(n) && n >= 0 && n < 256) ? false : Object.entries(v).every(([a, d]) => !GIZLI.test(a) && temiz(d));

function topla() {
  const kayit = {}; let adet = 0, surenSay = 0, atlanan = 0;
  for (const k of Object.keys(localStorage)) {
    const t = tur(k); if (!t) continue; const ham = localStorage.getItem(k); let v; try { v = JSON.parse(ham); } catch { if (t !== 'tek') continue; v = ham; }
    if (t === 'liste') {
      if (!Array.isArray(v)) continue;
      v = v.filter(x => { if (suren(k, x)) { surenSay++; return false; } if (!temiz(x) || PANEL.test(k) && !tokenMi(x)) { atlanan++; return false; } return true; }); if (!v.length) continue; adet += v.length; kayit[k] = v;
    } else if (t === 'nesne') { if (nesneMi(v) && Object.keys(v).length && temiz(v)) kayit[k] = v; } else if (temiz(ham)) kayit[k] = { ham };
  }
  return { kayit, adet, surenSay, atlanan };
}

/* ---------- şifre: panelin tarayıcı anahtarı, index.html ile aynı türetme ---------- */
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }, coz64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sifreden = async p => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('tp-local-v1'), iterations: 200000, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
async function paketle(kayit) {
  if (!window.__tpLocalKey) throw hata('Yedek şifrelenemedi. Sayfayı yenileyip panele yeniden gir.');
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, window.__tpLocalKey, new TextEncoder().encode(JSON.stringify(kayit))));
  return JSON.stringify({ tur: TUR, surum: SURUM, tarih: new Date().toISOString(), iv: b64(iv), ct: b64(ct) });
}
const zarf = m => {
  let j; try { j = JSON.parse(m); } catch { } if (j?.tur !== TUR || typeof j.iv !== 'string' || typeof j.ct !== 'string') throw hata('Bu dosya bir Token Paneli yedeği değil.');
  if (j.surum !== SURUM) throw hata('Bu yedek panelin daha yeni bir sürümüyle alınmış. Sayfayı yenileyip yeniden dene.'); return j;
};
async function ac(j, anahtar) {
  let m; try { m = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: coz64(j.iv) }, anahtar, coz64(j.ct))); } catch { return null; }
  const v = JSON.parse(m); if (!nesneMi(v)) throw hata('Yedeğin içi okunamadı.'); return v;
}

/* ---------- geri yükleme: buradaki kayıt her zaman üstündür, hiçbir şey silinmez ---------- */
const BOTAG = { sol: 'sol-mainnet', eth: 'eth-main', bnb: 'bsc-main', bnbu: 'bsc-main', tron: 'tron-main' };
const kimlik = x => !nesneMi(x) ? JSON.stringify(x) : x.no !== undefined ? 'no ' + x.no : x.bot ? `bot ${x.bot} ${x.adr}` : x.mint || x.a ? 'mint ' + (x.mint || x.a) : x.ag && x.adr ? `adr ${x.ag} ${x.adr}` : JSON.stringify(x);
function birlestir(kayit) {
  const yeni = []; let eklenen = 0, vardi = 0, atlanan = 0;
  for (const [k, v] of Object.entries(kayit)) {
    const t = tur(k), ham = localStorage.getItem(k); let ben = null; try { ben = JSON.parse(ham); } catch { }
    if (t === 'liste' && Array.isArray(v)) {
      if (ham !== null && !Array.isArray(ben)) continue; const l = ben || [], var_ = new Set(l.map(kimlik)), pm = k.match(PANEL), pag = pm && (pm[1] || pm[2]), ek = [];
      for (const x of v) {
        const id = kimlik(x); if (var_.has(id)) { vardi++; continue; }
        const ag = pag || BOTAG[x?.bot] || x?.ag, adr = typeof x === 'string' ? x : x?.adr || x?.mint || x?.a;
        if (suren(k, x) || !temiz(x) || pag && !tokenMi(x) || ['kolay-uret', 'tek-kisilik', 'egri-lansman', 'flap-lansman', 'tp-eklenen', 'tp-bot'].includes(k) && !nesneMi(x) || (pag || k === 'tp-bot' || nesneMi(x) && x.f) && kaldirildi(ag, adr)) { atlanan++; continue; }
        var_.add(id); ek.push(x); eklenen++;
      }
      if (!ek.length) continue; const s = [...l, ...ek], no = x => parseInt(x?.no); if (s.every(x => no(x) > 0)) s.sort((a, b) => no(b) - no(a)); yeni.push([k, ham, JSON.stringify(s)]);
    } else if (t === 'nesne' && nesneMi(v) && temiz(v)) { if (ham === null || nesneMi(ben)) { const s = JSON.stringify({ ...v, ...ben }); if (s !== ham) yeni.push([k, ham, s]); } }
    else if (t === 'tek' && ham === null && typeof v?.ham === 'string' && temiz(v.ham)) yeni.push([k, ham, v.ham]);
  }
  const olan = []; try { for (const [k, eski, s] of yeni) { olan.push([k, eski]); localStorage.setItem(k, s); } }
  catch { for (const [k] of olan) localStorage.removeItem(k); for (const [k, eski] of olan) if (eski !== null) try { localStorage.setItem(k, eski); } catch { } throw hata('Tarayıcının kayıt alanı yetmedi. Hiçbir kayıt değişmedi.'); }
  if (yeni.length) { dispatchEvent(new Event('tp-liste')); if (location.hash === '#tokenler') dispatchEvent(new HashChangeEvent('hashchange')); }
  return { eklenen, vardi, atlanan, degisen: yeni.length };
}

/* ---------- ekran ---------- */
const kutu = el('section', { id: 'yedekKutu', hidden: true }); kutu.setAttribute('aria-label', 'Kayıt yedeği'); const kok = kutu.attachShadow({ mode: 'open' });
kok.innerHTML = `<style>${T.stil}[hidden]{display:none!important}</style><div class="k"><h3>Kayıt yedeği</h3>
<p class="s">Token listen, lansmanların ve işlem geçmişin yalnızca bu tarayıcıda durur. Yedeği indir; tarayıcı verisi silinirse ya da başka cihaza geçersen buradan geri yükle.</p>
<div class="r"><button type="button" id="in">Yedeği indir</button><button type="button" id="yu">Yedekten yükle</button></div><input type="file" id="do" accept=".json,application/json" aria-label="Yedek dosyası" hidden>
<form id="sf" hidden><label for="sp">Yedeğin alındığı günkü panel şifresi</label><input id="sp" type="password" autocomplete="off"><div class="r"><button>Yedeği aç</button><button type="button" id="sv">Vazgeç</button></div></form>
<p class="s" id="d" role="status"></p>
<p class="s">Dosya panel şifrenle şifrelidir. Şifreni değiştirirsen eski yedekleri açmak için eski şifren gerekir. Cüzdan anahtarı, Pinata ve Etherscan anahtarı yedekte yer almaz. Satış Botu'nun cüzdan yedeği ayrıdır, onu botun kendi sayfasından indir.</p></div>`;
(document.getElementById('kontratKutu') || ana).after(kutu); const $ = i => kok.getElementById(i), yaz = m => { $('d').textContent = m; }; let bekleyen = null, mesgul = false;
const calis = async f => { if (mesgul) return; mesgul = true; try { await f(); } catch (e) { yaz(e?.bizim ? e.message : 'Olmadı, yeniden dene. Kayıtların değişmedi.'); } mesgul = false; };
const formKapat = () => { bekleyen = null; $('sp').value = ''; $('sf').hidden = true; };
const surenNot = n => n ? ` Süren ${n} işlem yedeğe girmedi, bitince yeniden yedek al.` : '', atlaNot = n => n ? ` ${n} kayıt atlandı.` : '';
const yukle = v => {
  const s = birlestir(v); formKapat();
  yaz((s.eklenen ? `${s.eklenen} kayıt geri yüklendi.` : s.degisen ? 'Ayarlar geri yüklendi.' : 'Yedekteki kayıtlar zaten burada, değişen bir şey yok.') + (s.vardi && s.eklenen ? ` ${s.vardi} kayıt zaten vardı.` : '') + (s.atlanan ? ` ${s.atlanan} kayıt atlandı (listeden kaldırdıkların ya da uygun olmayanlar).` : '') + (s.degisen ? ' Göremediğin kayıt olursa sayfayı yenile.' : ''));
};
$('in').onclick = () => calis(async () => {
  const t = topla(); if (!Object.keys(t.kayit).length) { yaz('Yedeklenecek kayıt yok.' + surenNot(t.surenSay) + atlaNot(t.atlanan)); return; }
  const p = await paketle(t.kayit), g = new Date(), iki = n => String(n).padStart(2, '0'); indir(`token-paneli-yedek-${g.getFullYear()}-${iki(g.getMonth() + 1)}-${iki(g.getDate())}.json`, new Blob([p], { type: 'application/json' }));
  yaz(`Yedek indirildi: ${t.adet} kayıt.` + surenNot(t.surenSay) + atlaNot(t.atlanan));
});
$('yu').onclick = () => { if (!mesgul) $('do').click(); };
$('do').onchange = () => calis(async () => {
  const f = $('do').files[0]; $('do').value = ''; if (!f) return; formKapat(); if (f.size > ENCOK) throw hata('Bu dosya bir Token Paneli yedeği olamayacak kadar büyük.');
  const j = zarf(await f.text()), v = window.__tpLocalKey ? await ac(j, window.__tpLocalKey) : null; if (v) { yukle(v); return; }
  bekleyen = j; $('sf').hidden = false; $('sp').focus(); yaz('Yedek şu anki panel şifrenle açılmadı. Başka bir şifreyle alınmış ya da dosya bozulmuş olabilir.');
});
$('sf').onsubmit = e => { e.preventDefault(); calis(async () => { const p = $('sp').value; if (!bekleyen || !p) return; yaz('Açılıyor...'); const v = await ac(bekleyen, await sifreden(p)); if (!v) throw hata('Şifre yanlış ya da dosya bozuk. Kayıtların değişmedi.'); yukle(v); }); };
$('sv').onclick = () => { formKapat(); yaz(''); };
const goster = () => { kutu.hidden = location.hash !== '#tokenler' || ana.style.display === 'none'; };
setInterval(goster, 500); addEventListener('hashchange', goster); goster();
window.tpYedek = { topla, birlestir };
})();
