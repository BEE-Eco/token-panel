// Flap kontratı panelin hazırladığı lansmanı kabul ediyor mu? Yalnızca sorar (eth_call), işlem göndermez, para harcamaz.
// Sonuç bilgi içindir: Flap'teki bir kesinti panelin testini düşürmez.
import fs from 'fs'; import vm from 'vm';
const g = { crypto: globalThis.crypto, TextEncoder, TextDecoder, setTimeout, clearTimeout, console }; g.globalThis = g.window = g.self = g; vm.createContext(g); vm.runInContext(fs.readFileSync(new URL('../../ethers-6.13.4.min.js', import.meta.url), 'utf8'), g);
const E = g.ethers, Z = '0x' + '0'.repeat(40), KIM = '0x1111111111111111111111111111111111111111', COIN = E.AbiCoder.defaultAbiCoder();
const V6 = 'function newTokenV6((string,string,string,uint8,bytes32,uint8,address,uint256,address,bytes,bytes32,bytes,uint8,uint8,uint16,uint16,uint64,uint64,uint16,uint16,uint16,uint16,uint256,address,address,uint8)) payable returns (address)';
const V7 = 'function newTokenV7((string,string,string,uint8,bytes32,uint8,address,uint256,bytes,bytes32,bytes,uint8,uint16,uint16,uint64,uint64,address,uint8,(uint8,uint16,address,address,uint256)[4])) payable returns (address)';
const AG = { 'BNB Chain': { rpc: 'https://bsc-dataseed.bnbchain.org', p: '0xe2cE6ab80874Fa9Fa2aAE65D277Dd6B8e65C9De0', v6: '0x024f18294970B5c76c0691b87f138A0317156422', v7: '0x88881b6f03090462a969eC7f48385744Eeb63333' }, 'BNB Testnet': { rpc: 'https://bsc-testnet-rpc.publicnode.com', p: '0x5bEacaF7ABCbB3aB280e80D007FD31fcE26510e9', v6: '0xE6Ff967a887084c16D0fD71548CF709542cc1557' } };
const sor = async (u, method, params) => (await (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json());
function tuz(portal, uyg, son) { const h = E.keccak256('0x3d602d80600a3d3981f3363d3d373d3d3d363d73' + uyg.slice(2).toLowerCase() + '5af43d82803e903d91602b57fd5bf3'); let s = E.keccak256(E.randomBytes(32)); for (;;) { const a = E.getCreate2Address(portal, s, h); if (a.toLowerCase().endsWith(son)) return [s, a]; s = E.keccak256(s); } }
const CID = 'bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku', B0 = '0x' + '0'.repeat(64);
for (const [ad, A] of Object.entries(AG)) for (const tur of ['v6', 'v7']) { if (!A[tur]) continue; for (const alim of [0n, E.parseEther('0.01')]) try {
  const [s, bekl] = tuz(A.p, A[tur], tur === 'v6' ? '7777' : '8888'), i = new E.Interface([tur === 'v6' ? V6 : V7]), bos = [0, 0, Z, Z, 0];
  const d = tur === 'v6' ? i.encodeFunctionData('newTokenV6', [['Deneme', 'DNM', CID, 1, s, 1, Z, alim, KIM, '0x', B0, '0x', 0, 0, 100, 100, 31536000, 86400, 10000, 0, 0, 0, 0, Z, Z, 6]])
    : i.encodeFunctionData('newTokenV7', [['Deneme', 'DNM', CID, 1, s, 3, Z, alim, '0x', B0, '0x', 0, 0, 0, 0, 86400, Z, 7, [[2, 10000, Z, Z, E.parseEther('10000')], bos, bos, bos]]]);
  const tx = { from: KIM, to: A.p, data: d, value: '0x' + alim.toString(16) }, ek = { [KIM]: { balance: '0x56bc75e2d63100000' } };
  const c = await sor(A.rpc, 'eth_call', [tx, 'latest', ek]), gaz = await sor(A.rpc, 'eth_estimateGas', [tx, 'latest', ek]);
  const ok = c.result && E.getAddress('0x' + c.result.slice(-40)) === bekl; console.log(`${ok ? '✅' : '⚠️'} Flap ${ad} ${tur} ilk alım ${E.formatEther(alim)}: ${ok ? 'kabul ediyor, adres doğru' : JSON.stringify(c.error || c.result).slice(0, 300)} | gaz ${gaz.result ? Number(gaz.result) : JSON.stringify(gaz.error).slice(0, 120)}`);
} catch (e) { console.log(`⚠️ Flap ${ad} ${tur}: ${e.message.slice(0, 200)}`); } }
try { const r = await fetch('https://funcs.flap.sh/api/upload', { method: 'POST', headers: { origin: 'https://bee-eco.github.io', 'content-type': 'application/json' }, body: JSON.stringify({ query: '{__typename}' }) }); console.log(`${/^(\*|https:\/\/bee-eco\.github\.io)$/.test(r.headers.get('access-control-allow-origin') || '') ? '✅' : '⚠️'} Flap logo sunucusu: ${r.status}, tarayıcı izni: ${r.headers.get('access-control-allow-origin')}`); } catch (e) { console.log('⚠️ Flap logo sunucusu: ' + e.message); }
