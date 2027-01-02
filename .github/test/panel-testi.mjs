// Paneli gerçek tarayıcıda, internete kapalı ve sahte cüzdanla dener.
// Log herkese açık: panel içeriğini ya da şifreyi yazdırma, yalnızca kısa sonuç yaz.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const KOK = path.resolve(process.argv[2] || '.'), SIFRE = process.env.SITE_PASSWORD_INDEX || '';
let hata = 0;
// Buz mavisi zemin: parlak beyaz kutu kalmamalı, hiçbir yazı eskisinden zor okunur olmamalı. Yalnızca sayı döner
const zeminDenet = () => { const say = c => { const m = (c.match(/[\d.]+/g) || []).map(Number); return m.length < 3 ? [0,0,0,0] : [m[0], m[1], m[2], m[3] ?? 1]; }, L = c => { const f = c.slice(0,3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }; const el = []; const gez = k => { for (const e of k.querySelectorAll('*')) { if (e.getClientRects().length) el.push(e); if (e.shadowRoot) gez(e.shadowRoot); } }; gez(document); const alt = e => { for (let x = e; x; x = x.parentElement || x.getRootNode().host) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = say(s.backgroundColor); if (c[3] > .95) return c; if (c[3] > 0) return null; } return [255,255,255,1]; }; const oran = e => { const a = alt(e); if (!a) return 99; const x = L(a), y = L(say(getComputedStyle(e).color)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }; const yazili = el.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !/^(OPTION|STYLE|SCRIPT)$/.test(e.tagName)); const yeni = yazili.map(oran), beyaz = el.filter(e => { const c = say(getComputedStyle(e).backgroundColor); return c[3] > .95 && Math.min(c[0], c[1], c[2]) >= 250 && e.offsetWidth * e.offsetHeight > 2000; }); document.documentElement.removeAttribute('data-buz'); const eski = yazili.map(oran); document.documentElement.setAttribute('data-buz', ''); const kotu = yazili.filter((e, i) => yeni[i] < 4.4 && yeni[i] < eski[i]); return { beyaz: beyaz.length, kotu: kotu.length, ekran: [...new Set([...beyaz, ...kotu].map(e => e.getRootNode().host?.id || ''))].join(), enAz: yazili.length ? +Math.min(...yeni).toFixed(2) : 0 }; };
const bak = (ad, tamam, not = '') => { console.log(`${tamam ? '✅' : '❌'} ${ad}${tamam || !not ? '' : ' → ' + not}`); if (!tamam) hata++; };
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');

/* 1. Dosyalar */
const js = fs.readdirSync(KOK).filter(f => f.endsWith('.js'));
for (const f of js) {
  const modul = /(^|[;}\n])\s*export\s*[{*d]/.test(oku(f));
  const r = spawnSync(process.execPath, ['--check', `--input-type=${modul ? 'module' : 'commonjs'}`, '-'], { input: oku(f), encoding: 'utf8' });
  if (r.status !== 0) bak(`${f} yazımı`, false, (r.stderr.match(/\w*Error: .*/) || [''])[0].slice(0, 160));
}
bak(`${js.length} betiğin yazımı denendi`, true);
for (const f of fs.readdirSync(KOK).filter(f => f.endsWith('.json'))) { try { JSON.parse(oku(f)); } catch { bak(`${f} okunuyor`, false); } }

/* 2. Yerel sunucu + dışarıya kapalı tarayıcı */
const TUR = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, y) => {
  const f = path.join(KOK, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(KOK + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { y.writeHead(404); return y.end(); }
  y.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(y);
});
await new Promise(t => srv.listen(0, '127.0.0.1', t));
const U = `http://127.0.0.1:${srv.address().port}/`;
const br = await chromium.launch({ channel: 'chrome' });

async function sayfa(yol) {
  const c = await br.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } }), s = await c.newPage(), hatalar = [], eksik = [], disKod = new Set();
  s.on('pageerror', e => hatalar.push(String(e.message).slice(0, 160)));
  s.on('response', r => { if (r.url().startsWith(U) && r.status() === 404 && !r.url().endsWith('favicon.ico')) eksik.push(new URL(r.url()).pathname); });
  await s.route('**/*', r => {
    const q = r.request(); if (q.url().startsWith(U) || /^(blob|data):/.test(q.url())) return r.continue();
    if (q.resourceType() === 'script') disKod.add(new URL(q.url()).host);
    return r.abort();
  });
  // Yalnızca adres veren sahte Phantom: hiçbir şey imzalamaz.
  await s.addInitScript(() => {
    const A = '11111111111111111111111111111112', pk = { toString: () => A, toBase58: () => A };
    const w = { isPhantom: true, publicKey: null, isConnected: false, on() {}, off() {}, removeListener() {},
      async connect() { this.publicKey = pk; this.isConnected = true; return { publicKey: pk }; }, async disconnect() {},
      signTransaction: async () => { throw new Error('test: imza yok'); }, signAndSendTransaction: async () => { throw new Error('test: imza yok'); } };
    window.phantom = { solana: w }; window.solana = w;
  });
  await s.goto(U + yol);
  return { s, son: ad => { bak(`${ad}: betik hatası yok`, !hatalar.length, [...new Set(hatalar)].join(' | ')); bak(`${ad}: eksik dosya yok`, !eksik.length, eksik.join(', ')); bak(`${ad}: dışarıdan kod yüklemiyor`, !disKod.size, [...disKod].join(', ')); } };
}

try {
  /* 3. Kütüphaneler */
  { const { s, son } = await sayfa('token.html');
    const r = await s.evaluate(async () => {
      const i = x => import(`/kutuphane/${x}.js`), [B, W, T, M, G, dl, cp, S] = await Promise.all(['buffer', 'web3', 'spl-token', 'spl-metadata', 'spl-group', 'dlmm', 'cp-amm', 'dbc'].map(i));
      window.Buffer = B.Buffer; const k = W.Keypair.fromSeed(new Uint8Array(32).fill(1)), c = new W.Connection('https://x.invalid');
      const t = new W.Transaction({ feePayer: k.publicKey, recentBlockhash: k.publicKey.toBase58() }).add(T.createBurnCheckedInstruction(k.publicKey, k.publicKey, k.publicKey, 5n, 6, [], T.TOKEN_2022_PROGRAM_ID)); t.sign(k);
      return t.verifySignatures() && !!M.pack && Object.keys(G).length > 0 && !!dl.default && !!new cp.CpAmm(c) && !!new S.DynamicBondingCurveClient(c, 'confirmed');
    }).catch(e => String(e.message).slice(0, 160));
    bak('Solana ve Meteora kütüphaneleri çalışıyor', r === true, String(r));
    // Kaydedilen logo internet olmadan, küçültülmüş olarak geri gelmeli
    const l = await s.evaluate(async () => {
      const h = 'bafy' + 'a'.repeat(55), b = await (await fetch('/simge/512.png')).blob(); await window.tpLogo.yeni(h, b);
      const i = new Image(); i.src = await window.tpLogo.getir(h); await i.decode(); return i.naturalWidth;
    }).catch(e => String(e.message).slice(0, 160));
    bak('Logo kayıttan geliyor', l === 160, String(l)); son('token.html'); }

  /* 4. Müşterinin ödeme sayfası (bozuk linkle: kütüphane değil, link hatası görünmeli) */
  { const { s, son } = await sayfa('al.html'); await s.waitForTimeout(3000);
    const m = await s.locator('body').innerText(); bak('al.html: kütüphaneler yükleniyor', /Link eksik ya da bozuk/.test(m)); son('al.html'); }

  /* 5. Şifreli sayfaların giriş ekranı */
  for (const f of ['bot.html', 'satis.html']) { const { s, son } = await sayfa(f); bak(`${f}: giriş ekranı açılıyor`, await s.locator('input').first().isVisible()); son(f); }

  /* 6. Panel */
  { const { s, son } = await sayfa('index.html');
    bak('index.html: giriş ekranı açılıyor', await s.locator('#p').isVisible());
    if (!SIFRE) console.log('⚠️  SITE_PASSWORD_INDEX yok: panelin içi denenmedi.');
    else {
      await s.fill('#p', SIFRE); await s.click('#b'); await s.waitForSelector('nav a[href="#uret"]', { timeout: 30000 }); await s.waitForTimeout(4000);
      bak('Kütüphaneler yüklendi', !(await s.locator('#gatemsg').textContent()).trim());
      // Bütün satırlar açıkta ve menu.js'teki sırayla
      { await s.waitForFunction(() => !!window.tpMenu, null, { timeout: 15000 }).catch(() => {}); await s.waitForTimeout(1200);
        const o = await s.evaluate(() => { const l = [...document.querySelectorAll('nav a')], y = l.filter(a => a.offsetParent).map(a => [a.getBoundingClientRect().top, a.getAttribute('href')]).sort((a, b) => a[0] - b[0]).map(x => x[1]), D = window.tpMenu?.DUZ || [], n = y.map(h => D.indexOf(h)).filter(x => x >= 0); return { hep: l.length, gizli: l.filter(a => !a.offsetParent).map(a => a.getAttribute('href')).sort().join(), gor: y.length, sira: n.every((v, i) => !i || v > n[i - 1]), bilinen: n.length, baslik: document.querySelectorAll('nav .mg').length }; });
        bak('Menüdeki bütün satırlar açıkta ve sırayla', o.hep >= 15 && o.gor === o.hep - o.gizli.split(',').length && /^(#satislar|#satislar,#toplu)$/.test(o.gizli) && o.sira && o.bilinen >= 11 && !o.baslik, JSON.stringify(o)); }
      const menu = (await s.locator('nav a').allInnerTexts()).join(' | ');
      for (const m of ['Token Üret', 'Tokenlerim', 'Havuz', 'Eğrili Lansman', 'Tek Kişilik', 'Adres Üret', 'Karşılık', 'Gönder', 'Satış', 'Sohbet', 'Dosyalar', 'Satış Botu']) bak(`Menüde "${m}" var`, menu.includes(m));
      { const o = await s.evaluate(() => { const y = [...document.querySelectorAll('nav a')].filter(a => a.offsetParent).map(a => Math.round(a.getBoundingClientRect().top)).sort((a, b) => a - b), f = y.slice(1).map((v, i) => v - y[i]).filter(v => v > 0).sort((a, b) => a - b); return { ara: f[f.length >> 1], enAz: f[0], kalin: Math.min(...[...document.querySelectorAll('nav a')].map(a => +getComputedStyle(a).fontWeight)) }; });
        bak('Menü sık ve yazıları kalın', o.enAz >= 28 && o.ara <= 38 && o.kalin >= 600, JSON.stringify(o)); }
      { const renk = async (x, y) => { const b = (await s.screenshot({ clip: { x, y, width: 1, height: 1 } })).toString('base64'); return s.evaluate(async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = document.createElement('canvas').getContext('2d'); c.drawImage(i, 0, 0); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }, b); };
        for (const q of ['nav a[href="#tokenler"]', '#kolayNav', '#flapNav', 'nav a[href="#dbc"]', 'nav a[href="#solo"]', '#transferNav', 'nav a[href="#karsilik"]', 'nav a[href="#uret"]']) {
          if (!await s.locator(q).count()) continue; await s.locator(q).first().click(); await s.waitForTimeout(400);
          const o = await s.evaluate(q => { const v = [...document.querySelectorAll('nav a[data-turkuaz]')]; return { n: v.length, dogru: v[0] === document.querySelector(q) }; }, q);
          bak(`Seçili satır turkuaz: ${q}`, o.n === 1 && o.dogru, JSON.stringify(o));
        }
        const p = await s.evaluate(() => { scrollTo(0, 0); const r = document.querySelector('nav').getBoundingClientRect(), z = document.getElementById('menuZemin'), g = z.getBoundingClientRect().width; let ustte = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || e.closest('nav,header,script,style')) continue; const a = document.createRange(); a.selectNodeContents(w.currentNode); const k = a.getBoundingClientRect(); if (k.width && k.left < g && k.top > r.top) ustte++; } return { sag: Math.round(r.right), g: Math.round(g), ustte }; });
        for (const en of [1000, 1280, 1700]) { await s.setViewportSize({ width: en, height: 900 }); await s.waitForTimeout(1300);
          const o = await s.evaluate(() => { const y = x => Math.round(x), n = document.querySelector('nav').getBoundingClientRect(), k = document.querySelector('nav a').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(), h = document.documentElement, once = y(m.left); h.removeAttribute('data-menu-sol'); const asil = y(document.querySelector('main').getBoundingClientRect().left), ilk = document.querySelector('nav').getBoundingClientRect(), sag = y(Math.min(ilk.left, 8) + ilk.width); h.setAttribute('data-menu-sol', ''); return { sol: y(k.left), sag: y(n.right), asilSag: sag, zemin: y(document.getElementById('menuZemin').getBoundingClientRect().width), main: once, asil, tasma: h.scrollWidth > innerWidth }; });
          bak(`Menü sola yaslı, içerik yerinde (${en})`, o.sol <= 24 && o.sag === o.asilSag && o.zemin <= 260 && o.zemin >= o.sag && o.main === o.asil && !o.tasma, JSON.stringify(o)); }
        await s.setViewportSize({ width: 1280, height: 900 }); await s.waitForTimeout(1300);
        const alt = await renk(5, 880), ic = await renk(p.sag - 2, 860);
        bak('Menü tarafı lacivert', alt === '11,31,75' && ic === '11,31,75', JSON.stringify({ alt, ic, ...p })); bak('Lacivert alanda okunmayan yazı yok', !p.ustte, String(p.ustte)); }
      await s.click('#conn2'); await s.waitForTimeout(1500);
      for (const h of ['uret', 'tokenler', 'havuz', 'dbc', 'solo', 'adres', 'karsilik', 'satis', 'satislar', 'sohbet', 'dosyalar']) {
        await s.evaluate(h => document.querySelector(`nav a[href="#${h}"]`).click(), h); await s.waitForTimeout(400);
        bak(`"${h}" sayfası açılıyor`, await s.locator(`#v-${h}`).isVisible());
        if (h === 'tokenler') { const o = await s.evaluate(() => { const g = document.getElementById('menuZemin').getBoundingClientRect().right; return ['kontratKutu', 'yedekKutu'].filter(i => { const k = document.getElementById(i)?.getBoundingClientRect(); return k?.width && (k.left < g || k.width < 500 || k.right > innerWidth); }).join(); }); bak('Tokenlerim kutuları menünün üstüne binmiyor', !o, o); }
        if (/^satis/.test(h)) { const o = await s.evaluate(() => ({ b: [...document.querySelectorAll('main>[data-sekme] button')].filter(b => b.offsetParent).map(b => b.textContent + b.getAttribute('aria-pressed')).join(), n: getComputedStyle(document.querySelector('nav a[href="#satis"]')).backgroundColor })); bak(`"${h}": Satış sekmeleri`, o.b === (h === 'satis' ? 'Link oluşturtrue,Satışlarımfalse' : 'Link oluşturfalse,Satışlarımtrue') && o.n === 'rgb(64, 224, 208)', JSON.stringify(o)); } else bak(`"${h}": sekme yok`, !await s.evaluate(() => [...document.querySelectorAll('main>[data-sekme]')].some(x => x.offsetParent)));
        { const o = await s.evaluate(zeminDenet); bak(`"${h}" buz mavisi, yazılar okunuyor`, !o.beyaz && !o.kotu, JSON.stringify(o)); }
      }
      // Solana: referans tokenın özellikleri forma doluyor. Ağ yanıtı uydurmadır
      { const M = '11111111111111111111111111111113', yanit = (prog, info) => ({ jsonrpc: '2.0', id: 1, result: { value: { owner: prog, data: { parsed: { type: 'mint', info } } } } }), A = '11111111111111111111111111111112';
        const tam = yanit('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', { decimals: 6, supply: '5000000000000', mintAuthority: A, freezeAuthority: A, extensions: [{ extension: 'transferFeeConfig', state: { newerTransferFee: { transferFeeBasisPoints: 250, maximumFee: '18446744073709551615' } } }, { extension: 'permanentDelegate', state: {} }, { extension: 'interestBearingConfig', state: { currentRate: 500 } }, { extension: 'pausableConfig', state: {} }, { extension: 'mintCloseAuthority', state: {} }, { extension: 'defaultAccountState', state: { accountState: 'frozen' } }] });
        const sade = yanit('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', { decimals: 9, supply: '1000000000000', mintAuthority: null, freezeAuthority: null }); let y = tam;
        const sol = /solana/i, ver = r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }) : /getAccountInfo/.test(r.request().postData() || '') && (r.request().postData() || '').includes(M) ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(y) }) : r.abort(); const nere = u => sol.test(u.hostname); await s.route(nere, ver);
        await s.evaluate(() => document.querySelector('nav a[href="#uret"]').click()); await s.waitForTimeout(400);
        const dene = async () => { await s.fill('#solRef', M); await s.click('#solRefKutu button'); await s.waitForFunction(() => /Okunan token|okunamadı|token yok/.test(document.getElementById('solRefKutu').textContent), null, { timeout: 15000 }).catch(() => {}); await s.waitForTimeout(300);
          return s.evaluate(() => { const f = document.getElementById('f-uret'), a = b => [...f.querySelectorAll('label')].find(l => l.textContent.replace(/\s+/g, ' ').trim().startsWith(b))?.control, v = b => { const e = a(b); return !e ? 'YOK' : e.type === 'checkbox' ? e.checked : e.value; }; return { eksik: /Formda bulunamadı/.test(document.getElementById('solRefKutu').textContent), sab: v('Hazır şablon'), arz: v('Toplam arz'), on: v('Ondalık'), kut: ['Freeze (dondurma)', 'Sonradan basılabilsin', 'İşlem vergisi', 'Transfer edilemez', 'Faizli görünüm', 'Beyaz liste', 'Kalıcı yetkili', 'Durdurulabilir', 'Kapatılabilir', 'Ölçekli gösterim'].map(v).map(x => x === true ? 1 : x === false ? 0 : x).join(''), vergi: v('Vergi oranı'), ust: v('Tek işlemde en fazla vergi'), faiz: v('Yıllık oran'), carpan: v('Başlangıç çarpanı') }; }); };
        const gor = await s.locator('#solRefKutu').isVisible(), o = await dene(); bak('Solana: referans tokenın özellikleri forma doluyor', gor && !o.eksik && o.arz.replace(/\D/g, '') === '5000000' && o.on === '6' && o.kut === '1110111110' && o.vergi === '2.5' && o.ust.replace(/\D/g, '') === '5000000' && o.faiz === '5', JSON.stringify({ gor, ...o }));
        y = yanit('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', { decimals: 6, supply: '5000000', mintAuthority: null, freezeAuthority: null, extensions: [{ extension: 'nonTransferable', state: {} }, { extension: 'scaledUiAmountConfig', state: { multiplier: '2', newMultiplier: '3', newMultiplierEffectiveTimestamp: 0 } }] }); const c = await dene(); bak('Solana: transfer edilemez ve ölçekli token okunuyor', !c.eksik && c.kut === '0001000001' && c.carpan === '3', JSON.stringify(c));
        y = sade; const p = await dene(); bak('Solana: klasik token seçilince ek özellikler kapanıyor', p.sab === 'klasik' && p.arz.replace(/\D/g, '') === '1000' && p.on === '9' && p.kut === '0000000000', JSON.stringify(p)); await s.unroute(nere, ver); }
      bak('Logo hızlandırma yüklü', await s.evaluate(() => !!window.tpLogo && !!window.tpKolay?.logoResim));
      // Kayıt yedeği: indirilen dosya şifreli, süren işlem ve gizli anahtar dışarıda, silinen kayıt geri geliyor
      await s.locator('nav a[href="#tokenler"]').first().click(); await s.waitForTimeout(800);
      bak('Kayıt yedeği kutusu görünüyor', await s.locator('#yedekKutu').isVisible());
      { const X = '0x' + 'ab'.repeat(20);
        await s.evaluate(X => { localStorage.setItem('tp-izle-ek', JSON.stringify([{ ag: 'eth-main', adr: X }])); localStorage.setItem('tp-yak', JSON.stringify([{ no: '1-a', ag: 'eth-main', adr: X, durum: 'bekliyor' }])); localStorage.setItem('tp:rpc:deneme', 'GIZLI'); }, X);
        const [d] = await Promise.all([s.waitForEvent('download', { timeout: 15000 }), s.click('#yedekKutu #in')]), yol = await d.path(), ham = fs.readFileSync(yol, 'utf8');
        bak('Yedek dosyası şifreli', JSON.parse(ham).tur === 'token-paneli-yedek' && !ham.includes(X));
        const ic = await s.evaluate(() => { const t = JSON.stringify(window.tpYedek.topla().kayit); for (const k of ['tp-izle-ek', 'tp-yak', 'tp:rpc:deneme']) localStorage.removeItem(k); return t; });
        bak('Süren işlem ve gizli kayıt yedeğe girmiyor', !ic.includes('tp-yak') && !ic.includes('GIZLI'));
        await s.locator('#yedekKutu #do').setInputFiles({ name: 'yedek.json', mimeType: 'application/json', buffer: Buffer.from(ham) });
        bak('Yedek geri yükleniyor', await s.waitForFunction(X => (localStorage.getItem('tp-izle-ek') || '').includes(X), X, { timeout: 15000 }).then(() => true, () => false));
        await s.evaluate(() => localStorage.removeItem('tp-izle-ek')); }
      await s.click('nav a[href="#adres"]'); await s.fill('#g-pre', 'a'); await s.click('#b-grind');
      const buldu = await s.waitForFunction(() => /\ba[1-9A-HJ-NP-Za-km-z]{31,43}\b/.test(document.querySelector('#v-adres').innerText), null, { timeout: 40000 }).then(() => true, () => false);
      bak('Adres arama çalışıyor', buldu);
      for (const ag of ['eth-sepolia', 'bsc-testnet', 'tron-nile', 'sol-devnet']) {
        await s.selectOption('#net', ag); await s.waitForTimeout(700); bak(`${ag} ağına geçiliyor`, await s.locator('#net').inputValue() === ag);
        if (ag === 'tron-nile') {
          await s.locator('nav a[href="#tokenler"]').first().click(); await s.waitForTimeout(900);
          { const o = await s.evaluate(() => { const k = document.getElementById('kontratKutu'), r = k.shadowRoot, y = k.getBoundingClientRect(); return { acik: !k.hidden, ekle: [...r.querySelectorAll('button')].some(b => b.textContent === 'Ekle'), ust: Math.round(y.top + scrollY), bos: [...document.querySelectorAll('#t-list .hint')].some(p => /^Henüz token yok/.test(p.textContent.trim()) && p.offsetParent) }; });
            bak(`${ag}: Tokenlerim'de token ekleme kutusu hemen üstte`, o.acik && o.ekle && o.ust < 420 && !o.bos, JSON.stringify(o)); const z = await s.evaluate(zeminDenet); bak(`${ag}: Tokenlerim buz mavisi`, !z.beyaz && !z.kotu, JSON.stringify(z)); }
          await s.locator('nav a[href="#havuz"]').first().click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700);
          const h = await s.evaluate(() => { const k = document.getElementById('tronHavuz'), r = k.shadowRoot, t = [...document.querySelectorAll('nav a[data-turkuaz]')]; return { acik: !k.hidden, form: !!r.getElementById('ko').offsetWidth, satir: t.length === 1 && t[0].getAttribute('href') === '#havuz', surum: [...r.getElementById('su').options].map(o => o.value).join(), gercek: (y => y.acik === 1 && y.yalniz === 'V4' && y.kuralsiz === 1 && y.tavan.USDT === 100 && y.tavan.TRX === 300)(window.tpTronHavuz.YER['tron-main']) }; });
          bak(`${ag}: Havuz Planlayıcı açılıyor`, h.acik && h.form && h.satir && h.surum === 'V2,V3,V4', JSON.stringify(h)); bak('Tron havuzu gerçek ağda yalnızca kuralsız V4 ve tutar sınırlı', h.gercek); const z = await s.evaluate(zeminDenet); bak(`${ag}: Havuz Planlayıcı buz mavisi`, !z.beyaz && !z.kotu, JSON.stringify(z));
        }
        { await s.locator(ag === 'sol-devnet' ? '#topluNav' : '#transferNav').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(500); if (ag !== 'sol-devnet') { bak(`${ag}: Gönder tek kişiyle açılıyor`, await s.locator('#tokenTransfer').isVisible()); await s.locator('#tokenTransfer [data-sekme] button').nth(1).click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(500); bak(`${ag}: Gönder satırı seçili`, await s.evaluate(() => getComputedStyle(document.getElementById('transferNav')).backgroundColor === 'rgb(64, 224, 208)')); } bak(`${ag}: Toplu Gönderim açılıyor`, await s.locator('#topluGonderim').isVisible()); }
        { await s.locator('#flapNav').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700); const o = await s.evaluate(() => { const k = document.getElementById('flapLansman'), r = k.shadowRoot; return { acik: !k.hidden, form: !!r.getElementById('hz').offsetWidth, gec: !!r.getElementById('ygG').offsetWidth, tek: document.getElementById('topluGonderim').hidden }; });
          bak(`${ag}: Flap Lansman açılıyor`, o.acik && o.tek && (ag === 'bsc-testnet' ? o.form && !o.gec : o.gec && !o.form), JSON.stringify(o)); const z = await s.evaluate(zeminDenet); bak(`${ag}: Flap Lansman buz mavisi`, !z.beyaz && !z.kotu, JSON.stringify(z));
          // Flap panelin hazırladığı lansmanı kabul ediyor mu: yalnızca sorulur, işlem gönderilmez. Flap'teki kesinti testi düşürmesin diye bilgi olarak yazılır
          if (ag === 'bsc-testnet') {
            const acik = /^https:\/\/(bsc-dataseed\.bnbchain\.org|bsc(-testnet)?-rpc\.publicnode\.com|bsc-testnet\.drpc\.org|funcs\.flap\.sh)\//, gec = r => /eth_send/.test(r.request().postData() || '') ? r.abort() : r.continue(); await s.route(acik, gec);
            for (const [a, e] of [['bsc-testnet', {}], ['bsc-main', {}], ['bsc-main', { pay: 'div', alis: 300, satis: 500 }], ['bsc-main', { pay: 'def', gun: 30 }], ['bsc-main', { pay: 'lp', alis: 1000, satis: 1000 }], ['bsc-main', { para: '0x55d398326f99059fF775485246999027B3197955' }], ['bsc-main', { para: '0x55d398326f99059fF775485246999027B3197955', pay: 'div' }], ['bsc-main', { para: '0x55d398326f99059fF775485246999027B3197955', pay: 'def' }], ['bsc-main', { para: '0x55d398326f99059fF775485246999027B3197955', pay: 'lp' }], ['bsc-testnet', { para: '0x190C989D5665a0e404B444b53CAE9AbCfb600157' }]]) console.log(await s.evaluate(([a, e]) => window.tpFlap.dene(a, e).then(g => '✅ kabul, gaz ' + g, x => '⚠️ ' + x.message), [a, e]), 'Flap', a, JSON.stringify(e));
            console.log(await s.evaluate(() => { const g = new FormData(); g.append('operations', '{"query":"{__typename}"}'); g.append('map', '{}'); return fetch('https://funcs.flap.sh/api/upload', { method: 'POST', body: g }).then(async y => `✅ Flap logo sunucusu sayfadan okunuyor: ${y.status} ${(await y.text()).slice(0, 120)}`, x => '⚠️ Flap logo sunucusuna sayfadan ulaşılamıyor: ' + x.message); }));
            await s.unroute(acik, gec);
          } }
        { const bnb = ag === 'bsc-testnet'; await s.locator('#kapaliNav').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700); if (bnb) await s.locator('#flapLansman #gos').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700); const o = await s.evaluate(() => { const k = document.getElementById('flapLansman').shadowRoot.getElementById('kapaliSatis'), r = k.shadowRoot; return { acik: !!k.offsetWidth, form: !!r.getElementById('hz').offsetWidth, yeni: !!r.getElementById('ad').offsetWidth, muaf: !!r.getElementById('mu').offsetWidth, sec: document.querySelector('nav a[data-turkuaz]')?.id === 'kapaliNav', gec: !!k.parentNode.getElementById('ygG').offsetWidth, aglar: Object.keys(window.tpKapi.KAPI).join() }; });
          bak(`${ag}: Kapalı Satış menüden açılıyor, yalnızca BNB'de`, o.sec && o.gec !== bnb && [o.acik, o.form, o.yeni, o.muaf].every(x => x === bnb), JSON.stringify(o)); bak(`${ag}: Kapalı Satış yalnızca BNB ağlarında`, o.aglar === 'bsc-main,bsc-testnet', o.aglar); const z = await s.evaluate(zeminDenet); bak(`${ag}: Kapalı Satış buz mavisi`, !z.beyaz && !z.kotu, JSON.stringify(z));
          await s.locator('#acikNav').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700); if (bnb) await s.locator('#acikHavuz #ahGos').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(700); const h = await s.evaluate(() => { const k = document.getElementById('flapLansman').shadowRoot.getElementById('acikHavuz'), r = k.shadowRoot, y = [...r.querySelectorAll('#yz button')]; y[2].click(); return { acik: !!k.offsetWidth, form: !!r.getElementById('ad').offsetWidth, yuzde: y.map(x => x.textContent).join() === '%0,%1,%5,%10,%20' && r.getElementById('yo').value === '5' && y.filter(x => x.getAttribute('aria-pressed') === 'true').length === 1, sec: document.querySelector('nav a[data-turkuaz]')?.id === 'acikNav' && !k.parentNode.getElementById('kapaliSatis').offsetWidth, aglar: Object.keys(window.tpAcikHavuz.YON).join() }; });
          bak(`${ag}: Açık Havuz menüden açılıyor, yalnızca BNB'de`, h.sec && [h.acik, h.form].every(x => x === bnb), JSON.stringify(h)); bak(`${ag}: Açık Havuz hediye yüzdesi düğmeleri`, h.yuzde, JSON.stringify(h)); bak(`${ag}: Açık Havuz yalnızca BNB ağlarında`, h.aglar === 'bsc-main,bsc-testnet', h.aglar); { const z = await s.evaluate(zeminDenet); bak(`${ag}: Açık Havuz buz mavisi`, !z.beyaz && !z.kotu, JSON.stringify(z)); }
          // Kilit, PancakeSwap'ın ağdaki gerçek kontratlarıyla sınanır: kur, kapalıyken muaf olmayan, muaf ve listeden çıkarılan cüzdanla sor, yönetimi devret, kapalı havuzdan parayı çek, aç, yeniden sor (kaynağı kapi-canli.json içinde). eth_call olduğu için ağa hiçbir şey yazılmaz. Ağdaki kesinti testi düşürmez
          if (ag === 'bsc-testnet') {
            const acik = /^https:\/\/(bsc-testnet-rpc\.publicnode\.com|bsc-testnet\.drpc\.org|bsc-dataseed\.bnbchain\.org|bsc-rpc\.publicnode\.com)\//, gec = r => /eth_send/.test(r.request().postData() || '') ? r.abort() : r.continue(); await s.route(acik, gec);
            for (const [nere, kimden] of [['bsc-testnet', '0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd'], ['bsc-main', '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c']]) {
            const y = await s.evaluate(async ([canli, nere, kimden]) => { try { const T = window.tpKolay, E = await T.ethers(), K = await (await fetch('satis-kapisi-kontrat.json')).json(), A = T.AG[nere], k = window.tpKapi.KAPI[nere], C = E.AbiCoder.defaultAbiCoder();
              const data = E.concat([canli, C.encode(['bytes', 'address', 'address', 'address', 'address', 'address'], ['0x' + K.kod, k.havuz, k.pozisyon, k.fiyat, k.takas, k.izin])]), c = await T.rpc(A, 'eth_call', { from: kimden, data, value: '0x2386f26fc10000', gas: '0x1c9c380' }, 'latest');
              return { s: C.decode(['uint256[23]'], c)[0].map(String), kurucu: (await T.rpc(A, 'eth_getCode', '0x4e59b44847b379578588920cA78FbF26c0B4956C', 'latest')).length > 2 }; } catch (e) { return { yok: String(e.message).slice(0, 200) }; } }, [JSON.parse(oku('.github/test/kapi-canli.json')).kod, nere, kimden]);
            if (y.yok) console.log('⚠️ ' + nere + ': Kapalı Satış ağdaki kontratlarla sınanamadı: ' + y.yok);
            else { const v = y.s.map(BigInt); bak(nere + ': Kapalı Satış gerçek PancakeSwap kontratlarıyla çalışıyor', y.kurucu && v[0] === 1n && v[1] === 1n && !v[2] && !v[3] && v[4] > 0n && v[5] > 0n && v[6] > 24n * 10n ** 14n && v[7] > 99n * 10n ** 22n && !v[8] && v[9] > 0n && !v[10] && v[11] === 1n && v[20] > 0n && v[21] > 0n && !v[22] && v[12] > 0n && v[13] > 0n && !v[14] && !v[15] && v[18] > 0n && !v[19] && v[16] > 0n && v[17] === 1n, JSON.stringify(y)); }
            // Açık Havuz da gerçek PancakeSwap V2 ile sınanır: hediye payı, alınanı satma, likiditeyi çekme (kaynağı acik-canli.json içinde)
            for (const usd of nere === 'bsc-main' ? [0, 1] : [0]) {   // deneme ağında USD havuzu boş olabilir, orada yalnızca BNB
            const h = await s.evaluate(async ([canli, nere, kimden, usd]) => { try { const T = window.tpKolay, E = await T.ethers(), K = await (await fetch('acik-havuz-kontrat.json')).json(), C = E.AbiCoder.defaultAbiCoder(), { YON, USD } = window.tpAcikHavuz, yon = YON[nere], [weth] = C.decode(['address'], await T.rpc(T.AG[nere], 'eth_call', { to: yon, data: '0xad5c4648' }, 'latest')), para = usd ? USD[nere].adr : weth;
              const tok = E.concat(['0x' + K.kod.replace(/^0x/, ''), C.encode(['string', 'string', 'uint256', 'address', 'uint256', 'address'], ['Deneme', 'DNM', 1000000, yon, 20, para])]), c = await T.rpc(T.AG[nere], 'eth_call', { from: kimden, data: E.concat([canli, C.encode(['bytes', 'address', 'address'], [tok, yon, para])]), value: '0x2386f26fc10000', gas: '0x1c9c380' }, 'latest');
              return { s: C.decode(['uint256[12]'], c)[0].map(String) }; } catch (e) { return { yok: String(e.message).slice(0, 200) }; } }, [JSON.parse(oku('.github/test/acik-canli.json')).kod, nere, kimden, usd]);
            const ad = `${nere}: Açık Havuz (${usd ? 'USDT' : 'BNB'})`;
            if (h.yok) console.log(`⚠️ ${ad} ağdaki kontratlarla sınanamadı: ${h.yok}`);
            else bak(`${ad} gerçek PancakeSwap kontratlarıyla çalışıyor`, h.s.every(x => x === '1'), JSON.stringify(h)); } }
            await s.unroute(acik, gec);
          } }
        // Al / Sat: borsa adresleri ve fiyat sorgusu ağdaki gerçek kontratlarla sınanır. Yalnızca okunur. Ağdaki kesinti testi düşürmez, yanlış adres düşürür
        if (ag === 'bsc-testnet') {
          const acik = /^https:\/\/([a-z0-9.-]+\.)?(publicnode\.com|drpc\.org|bnbchain\.org|base\.org|trongrid\.io|nileex\.io|jup\.ag)\//, gec = r => /eth_send|broadcast/.test(r.request().url() + (r.request().postData() || '')) ? r.abort() : r.continue(); await s.route(acik, gec);
          for (const [nere, tok] of [['eth-main', '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984'], ['base-main', '0x940181a94A35A4569E4529A3CDfB74e38FD98631'], ['bsc-main', '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82'], ['tron-main', 'TSSMHYeV2uE9qYH95DqyoCuNCzEL1NvU3S'], ['eth-sepolia'], ['base-sepolia'], ['bsc-testnet'], ['tron-nile']]) {
            const o = await s.evaluate(async ([nere, tok]) => { for (let n = 0; ; n++) try { const x = await window.tpAlSat.sina(nere), t = tok && (tok[0] === 'T' ? window.tpKolay.tCoz(tok) : tok.toLowerCase()), m = nere === 'tron-main' ? 10000000n : 10n ** 15n, l = t ? (await x.sor([[x.B.sarili, t, m]]))[0] : [];
              return { v2: !!x.B.R2, v3: !!x.B.R3, al: l.filter(y => y.c > 0n).map(y => y.surum + ':' + y.ucret + ':' + y.c + (y.g === m ? '' : ' eksik')) }; } catch (e) { const m = String(e.message).slice(0, 160); if (/beklenenden farklı/.test(m)) return { farkli: m }; if (n > 2) return { yok: m }; await new Promise(t => setTimeout(t, 2500)); } }, [nere, tok]);
            if (o.yok) console.log(`⚠️ ${nere}: Al / Sat ağda sınanamadı: ${o.yok}`); else { console.log(`   ${nere}: ${JSON.stringify(o)}`); bak(`${nere}: Al / Sat gerçek borsa kontratlarıyla fiyat okuyor`, !o.farkli && o.v2 && o.v3 && (!tok || o.al.length > 0), JSON.stringify(o)); }
          }
          const j = await s.evaluate(async () => { try { const x = await window.tpAlSat.sina('bsc-main'), y = await x.jup('order?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=10000000&slippageBps=200'); return { al: String(y.outAmount || '') }; } catch (e) { return { yok: String(e.message).slice(0, 160) }; } });
          if (j.yok) console.log('⚠️ Solana: Jupiter tarayıcıdan sınanamadı: ' + j.yok); else bak('Solana: Jupiter anahtarsız fiyat veriyor', /^\d+$/.test(j.al) && j.al !== '0', JSON.stringify(j));
          await s.unroute(acik, gec);
        }
        { const o = await s.evaluate(() => { const l = [{ a: 'A', v: 9n, tur: '' }, { a: 'B', v: 8n, tur: 'kontrat' }, { a: 'C', v: 7n, tur: 'yakılmış' }, { a: 'D', v: 1n, tur: '' }], y = o => window.tpSahip.suz(l, o).map(x => x.a).join(''); return [y({}), y({ kon: false }), y({ en: 2n }), y({ ben: ['a'] }), typeof window.tpToplu.doldur].join(); }).catch(e => String(e.message)); bak(`${ag}: Sahip listesi süzgeci doğru`, o === 'AD,ABD,A,D,function', o); }
        bak(`${ag}: İzleme menüsü yok, işi Tokenlerim'de`, !await s.locator('#izlemeNav').count());
        if (ag !== 'sol-devnet') for (const [h, k] of [['solo', 'tekKisilik']]) {
          await s.locator(`nav a[href="#${h}"]`).first().click(); await s.waitForTimeout(500);
          const g = await s.evaluate(k => { const e = document.getElementById(k)?.shadowRoot?.getElementById('lo'); return !!e && e.offsetWidth > 100 && getComputedStyle(e).opacity === '1'; }, k); bak(`${ag}: ${k} logo seçme düğmesi görünüyor`, g);
        }
        if (ag !== 'sol-devnet') { await s.locator('#kolayNav').click({ timeout: 8000 }).catch(() => {}); await s.waitForTimeout(400); { const o = await s.evaluate(zeminDenet); bak(`${ag}: Kolay Üret buz mavisi`, !o.beyaz && !o.kotu, JSON.stringify(o)); } bak(`${ag}: referans token kutusu yalnızca Tron'da`, await s.locator('#kolayUret #rf').isVisible() === (ag === 'tron-nile')); bak(`${ag}: Kolaylıklar seçeneği var`, await s.locator('#kolayUret #ko').isVisible() && await s.evaluate(() => !!window.tpKolaylik)); }
      }
    }
    son('index.html'); }
} catch (e) { bak('Test tamamlandı', false, String(e.message).split('\n')[0].slice(0, 200)); }
await br.close(); srv.close();
console.log(hata ? `\n❌ ${hata} sorun var.` : '\n✅ Her şey yolunda.');
process.exit(hata ? 1 : 0);
