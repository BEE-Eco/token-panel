/* Tron adres arayıcısı (arka planda çalışır). Kurulum işleminin zaman bilgisini değiştirerek istenen harflerle başlayan ya da biten token adresini arar.
   Ağa bağlanmaz, anahtar görmez. Bulduğunu panel yeniden hesaplayıp doğrular. */
const K2 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const BAS = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]), w = new Uint32Array(64);
function blok(h, b, o) {
  for (let i = 0; i < 16; i++, o += 4) w[i] = (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3];
  for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)) + w[i - 16]; }
  let [a, c, d, e, f, g, j, k] = h;
  for (let i = 0; i < 64; i++) {
    const t = (k + (((f >>> 6) | (f << 26)) ^ ((f >>> 11) | (f << 21)) ^ ((f >>> 25) | (f << 7))) + ((f & g) ^ (~f & j)) + K2[i] + w[i]) | 0, u = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
    k = j; j = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0;
  }
  h[0] += a; h[1] += c; h[2] += d; h[3] += e; h[4] += f; h[5] += g; h[6] += j; h[7] += k;
}
const yazH = (h, o, n) => { for (let i = 0; i < n; i++) o[i] = h[i >> 2] >>> (24 - 8 * (i & 3)); };
// keccak-f[1600], 32 bitlik çiftlerle
const RC = [[0,1],[0,0x8082],[0x80000000,0x808a],[0x80000000,0x80008000],[0,0x808b],[0,0x80000001],[0x80000000,0x80008081],[0x80000000,0x8009],[0,0x8a],[0,0x88],[0,0x80008009],[0,0x8000000a],[0,0x8000808b],[0x80000000,0x8b],[0x80000000,0x8089],[0x80000000,0x8003],[0x80000000,0x8002],[0x80000000,0x80],[0,0x800a],[0x80000000,0x8000000a],[0x80000000,0x80008081],[0x80000000,0x8080],[0,0x80000001],[0x80000000,0x80008008]];
const DON = [1,3,6,10,15,21,28,36,45,55,2,14,27,41,56,8,25,43,62,18,39,61,20,44], YER = [10,7,11,17,18,3,5,16,8,21,24,4,15,23,19,13,12,2,20,14,22,9,6,1], L = new Uint32Array(25), H = new Uint32Array(25), cl = new Uint32Array(5), ch = new Uint32Array(5);
function keccakF() {
  for (let r = 0; r < 24; r++) {
    for (let x = 0; x < 5; x++) { cl[x] = L[x] ^ L[x + 5] ^ L[x + 10] ^ L[x + 15] ^ L[x + 20]; ch[x] = H[x] ^ H[x + 5] ^ H[x + 10] ^ H[x + 15] ^ H[x + 20]; }
    for (let x = 0; x < 5; x++) { const a = (x + 1) % 5, b = (x + 4) % 5, l = cl[b] ^ ((cl[a] << 1) | (ch[a] >>> 31)), h = ch[b] ^ ((ch[a] << 1) | (cl[a] >>> 31)); for (let y = x; y < 25; y += 5) { L[y] ^= l; H[y] ^= h; } }
    let l = L[1], h = H[1];
    for (let i = 0; i < 24; i++) { const j = YER[i], tl = L[j], th = H[j]; let n = DON[i]; if (n >= 32) { const z = l; l = h; h = z; n -= 32; } if (n) { L[j] = (l << n) | (h >>> (32 - n)); H[j] = (h << n) | (l >>> (32 - n)); } else { L[j] = l; H[j] = h; } l = tl; h = th; }
    for (let y = 0; y < 25; y += 5) { const a = L[y], b = L[y + 1], c = L[y + 2], d = L[y + 3], e = L[y + 4], A = H[y], B = H[y + 1], C = H[y + 2], D = H[y + 3], E = H[y + 4]; L[y] ^= ~b & c; L[y + 1] ^= ~c & d; L[y + 2] ^= ~d & e; L[y + 3] ^= ~e & a; L[y + 4] ^= ~a & b; H[y] ^= ~B & C; H[y + 1] ^= ~C & D; H[y + 2] ^= ~D & E; H[y + 3] ^= ~E & A; H[y + 4] ^= ~A & B; }
    H[0] ^= RC[r][0]; L[0] ^= RC[r][1];
  }
}
const bayt = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16));
const vi = (n, o, i) => { while (n > 127) { o[i++] = (n % 128) | 128; n = Math.floor(n / 128); } o[i++] = n; return i; };
onmessage = ({ data: { on, zaman, limit, sahip, alt, ust, son, adim } }) => {
  const p = bayt(on), sh = bayt(sahip), lo = alt && bayt(alt), hi = ust && bayt(ust), tam = p.length >> 6 << 6, orta = Uint32Array.from(BAS);
  for (let i = 0; i < tam; i += 64) blok(orta, p, i);
  const kalan = p.length - tam, t = new Uint8Array(192), h = new Uint32Array(8), id = new Uint8Array(32), k = new Uint8Array(136), a = new Uint8Array(64), b = new Uint8Array(64);
  t.set(p.subarray(tam)); k.set(sh, 32); k[53] = 1; k[135] = 128; a[0] = 0x41; a[21] = 128; a[63] = 168; b[32] = 128; b[62] = 1;
  const bol = 58 ** Math.min(7, son.length); let hedef = 0; for (const c of son.slice(-7)) hedef = hedef * 58 + '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(c);
  let n = 0;
  const tur = () => {
    const bas = performance.now();
    do for (let q = 0; q < 512; q++, zaman -= 1) {
      if (++n % 5000000 === 0) { zaman += 5000000; limit += adim; }
      t.fill(0, kalan); t[kalan] = 0x70; let i = vi(zaman, t, kalan + 1); t[i++] = 0x90; t[i++] = 0x01; i = vi(limit, t, i); t[i] = 128;
      const uz = i + 9 > 128 ? 192 : i + 9 > 64 ? 128 : 64, bit = (tam + i) * 8; t[uz - 1] = bit; t[uz - 2] = bit >>> 8; t[uz - 3] = bit >>> 16; t[uz - 4] = bit >>> 24;
      h.set(orta); for (let j = 0; j < uz; j += 64) blok(h, t, j); yazH(h, id, 32);
      k.set(id); L.fill(0); H.fill(0); for (let j = 0; j < 17; j++) { const o = j * 8; L[j] = k[o] | (k[o + 1] << 8) | (k[o + 2] << 16) | (k[o + 3] << 24); H[j] = k[o + 4] | (k[o + 5] << 8) | (k[o + 6] << 16) | (k[o + 7] << 24); } keccakF();
      for (let j = 0; j < 20; j++) { const o = j + 12, z = (o & 4 ? H : L)[o >> 3]; a[j + 1] = z >>> (8 * (o & 3)); }
      let iyi = true;
      if (lo) { for (let j = 0; j < 21; j++) if (a[j] !== lo[j]) { iyi = a[j] > lo[j]; break; } if (iyi) for (let j = 0; j < 21; j++) if (a[j] !== hi[j]) { iyi = a[j] < hi[j]; break; } }
      if (iyi && son) { h.set(BAS); blok(h, a, 0); yazH(h, b, 32); h.set(BAS); blok(h, b, 0); let r = 0; for (let j = 0; j < 21; j++) r = (r * 256 + a[j]) % bol; for (let j = 24; j >= 0; j -= 8) r = (r * 256 + ((h[0] >>> j) & 255)) % bol; iyi = r === hedef; }
      if (iyi) postMessage({ zaman, limit });
    } while (performance.now() - bas < 200);
    postMessage({ n }); setTimeout(tur, 0);
  };
  tur();
};
