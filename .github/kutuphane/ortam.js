// Kütüphanelerin beklediği Node.js değişkenleri
export { Buffer } from 'buffer/index.js';
export const process = { env: { NODE_ENV: 'production' }, browser: true, version: '', versions: {}, nextTick: (f, ...a) => queueMicrotask(() => f(...a)), cwd: () => '/' };
