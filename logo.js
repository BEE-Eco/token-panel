/* Logoların hızlı gelmesi: panel listeleri ve token sayfası (token.html) kullanır. Yalnızca okur.
   1. Bir kez açılan logo küçültülüp bu tarayıcıda saklanır, sonraki açılışta internet beklenmez. IPFS adresi içeriğe bağlıdır, aynı adresin resmi değişmez.
   2. Pinata geç yanıt verirse beklemek yerine yedek sunucular da sorulur, ilk gelen kullanılır. */
(() => {
if (window.tpLogo) return;
const SUNUCU = ['https://gateway.pinata.cloud/ipfs/', 'https://ipfs.filebase.io/ipfs/', 'https://4everland.io/ipfs/'], ARA = 1200, SURE = 20000;
const DEPO = 'logolar-1', YER = 'https://logo.invalid/', ENCOK = 200, KENAR = 160, KUCUK = 30000, AYNI = 4;
const kimlik = u => /(?:^ipfs:\/\/|\/ipfs\/)([A-Za-z0-9]{46,100})$/.exec(u || '')?.[1] || '';

/* ---------- bu tarayıcıdaki kayıt ---------- */
const depo = async () => { try { return await caches.open(DEPO); } catch { return null; } };   // gizli pencerede kapalı olabilir
const oku = async h => { try { const y = await (await depo())?.match(YER + h); return y ? await y.blob() : null; } catch { return null; } };
const yaz = async (h, b) => { try { const d = await depo(); if (!d) return; await d.put(YER + h, new Response(b, { headers: { 'content-type': b.type } })); const l = await d.keys(); for (const x of l.slice(0, Math.max(0, l.length - ENCOK))) await d.delete(x); } catch { } };
// En büyük gösterim 80 piksel: 160 piksellik küçük kopya yeter. Küçültülemeyen dosya olduğu gibi kalır
async function kucult(b) {
  if (b.size <= KUCUK) return b;
  try {
    const i = await createImageBitmap(b), k = Math.min(1, KENAR / Math.min(i.width, i.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(i.width * k)), height: Math.max(1, Math.round(i.height * k)) }), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.close();
    const y = await new Promise(r => c.toBlob(r, 'image/webp', .88)); return y && y.size < b.size ? y : b;
  } catch { return b; }
}

/* ---------- sunucular ---------- */
// uygun(yanıt): içeriği okur, beklenen türde değilse hata verir. İlk uygun yanıt kazanır, diğerleri iptal edilir
const yaris = (h, uygun) => new Promise((tamam, olmadi) => {
  const iptal = SUNUCU.map(() => new AbortController()); let sira = 0, biten = 0, son = 0, zam = 0;
  const bitir = () => { son = 1; clearTimeout(zam); clearTimeout(sinir); iptal.forEach(x => x.abort()); }, sinir = setTimeout(() => { bitir(); olmadi(new Error('logo: süre doldu')); }, SURE);
  const sonraki = () => {
    clearTimeout(zam); if (son || sira >= SUNUCU.length) return; const n = sira++; if (sira < SUNUCU.length) zam = setTimeout(sonraki, ARA);
    fetch(SUNUCU[n] + h, { signal: iptal[n].signal, credentials: 'omit' }).then(y => { if (!y.ok) throw new Error('HTTP ' + y.status); return uygun(y); })
      .then(v => { if (!son) { bitir(); tamam(v); } }).catch(e => { if (son) return; if (++biten === SUNUCU.length) { bitir(); olmadi(e); } else sonraki(); });
  }; sonraki();
});
const resimMi = async y => { const b = await y.blob(); if (!/^image\//.test(b.type) || !b.size) throw new Error('resim değil'); return b; };
const jsonMu = async y => { const j = await y.json(); if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('bilgi değil'); return j; };

/* ---------- kullanım ---------- */
const adresler = new Map(), bekleyen = []; let acik = 0;
const siraya = f => new Promise((t, o) => { const is_ = () => { acik++; f().then(t, o).finally(() => { acik--; bekleyen.shift()?.(); }); }; acik < AYNI ? is_() : bekleyen.push(is_); });
// Logonun bu tarayıcıdaki adresi (blob:). Aynı logo aynı anda iki kez istenmez; gelmezse bir dahaki istekte yeniden denenir
const getir = h => {
  if (!adresler.has(h)) adresler.set(h, (async () => { let b = await oku(h); if (!b) { b = await kucult(await siraya(() => yaris(h, resimMi))); yaz(h, b); } return URL.createObjectURL(b); })().catch(e => { adresler.delete(h); throw e; }));
  return adresler.get(h);
};
async function bilgi(h) { const b = await oku(h); if (b) try { return JSON.parse(await b.text()); } catch { } const j = await yaris(h, jsonMu); yaz(h, new Blob([JSON.stringify(j)], { type: 'application/json' })); return j; }
// Pinata'ya yeni yüklenen dosya: kayda hemen girer, sunucu da ilk ziyaretçiden önce bir kez uyandırılır
const yeni = async (h, d) => { try { if (/^image\//.test(d.type)) await yaz(h, await kucult(d)); fetch(SUNUCU[0] + h, { credentials: 'omit' }).then(y => y.blob()).catch(() => {}); } catch { } };
// Resmi ekrana yaklaşınca getirir. IPFS dışındaki adres ve gelmeyen logo eskisi gibi doğrudan açılır
const goz = typeof IntersectionObserver === 'function' ? new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { goz.unobserve(x.target); yukle(x.target); } }, { rootMargin: '300px' }) : null, hedef = new WeakMap();
const yukle = i => { const u = hedef.get(i); getir(kimlik(u)).then(a => { i.src = a; }, () => { i.src = u; }); };
const bagla = (i, u) => { if (!kimlik(u)) { i.src = u; return i; } hedef.set(i, u); if (goz) goz.observe(i); else yukle(i); return i; };
window.tpLogo = { kimlik, getir, bilgi, yeni, bagla };
})();
