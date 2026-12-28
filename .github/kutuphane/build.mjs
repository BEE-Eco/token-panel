// Panelin kullandığı hazır kütüphaneleri npm'deki sabit sürümlerden derler.
// Kullanım: npm ci --ignore-scripts && node build.mjs [çıktı klasörü]
import { build } from 'esbuild';
import { rmSync, mkdirSync } from 'node:fs';
const out = process.argv[2] || '../../kutuphane';
const all = (p, def) => `export * from '${p}';${def ? `export { default } from '${p}';` : ''}`;
const giris = {
  buffer: all('buffer/index.js'), web3: all('@solana/web3.js'), 'spl-token': all('@solana/spl-token'),
  'spl-metadata': all('@solana/spl-token-metadata'), 'spl-group': all('@solana/spl-token-group'),
  dlmm: all('@meteora-ag/dlmm', true), 'cp-amm': all('@meteora-ag/cp-amm-sdk'), dbc: all('@meteora-ag/dynamic-bonding-curve-sdk'),
  ed25519: all('@noble/curves/ed25519'), sha3: all('@noble/hashes/sha3'), sha256: all('@noble/hashes/sha256'), bs58: all('bs58', true),
};
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
await build({
  entryPoints: Object.keys(giris).map(k => ({ in: 'giris:' + k, out: k })),
  bundle: true, splitting: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true, legalComments: 'eof', charset: 'utf8',
  outdir: out, chunkNames: 'parca-[hash]', mainFields: ['browser', 'module', 'main'], conditions: ['browser', 'import', 'module'],
  define: { 'process.env.NODE_ENV': '"production"', global: 'globalThis' }, inject: ['./ortam.js'], metafile: true, logLevel: 'info',
  plugins: [{ name: 'giris', setup(b) {
    b.onResolve({ filter: /^giris:/ }, a => ({ path: a.path.slice(6), namespace: 'giris' }));
    b.onLoad({ filter: /.*/, namespace: 'giris' }, a => ({ contents: giris[a.path], resolveDir: process.cwd() }));
    // anchor bunu yalnızca Node'da kullanır; tarayıcıda TextDecoder zaten var
    b.onResolve({ filter: /^util$/ }, () => ({ path: 'util', namespace: 'util' }));
    b.onLoad({ filter: /.*/, namespace: 'util' }, () => ({ contents: 'export const TextDecoder = globalThis.TextDecoder;' }));
    b.onResolve({ filter: /^(node:)?buffer$/ }, a => b.resolve('buffer/index.js', { kind: a.kind, resolveDir: process.cwd() }));
  } }],
});
