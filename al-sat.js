/* Al / Sat: Tokenlerim'deki her tokenın altından açılan pencere. tek-kisilik.js, transfer.js ve yak.js'ten sonra yüklenir, özel anahtar istemez.
   Ethereum, Base, BNB ve Tron: ağın kendi borsasındaki V2 ve V3 havuzlarına (Uniswap, PancakeSwap, SunSwap) doğrudan sorulur, en iyi fiyat veren seçilir.
   Fiyat, ağa hiçbir şey göndermeyen bir deneme çağrısıyla okunur (kaynağı fiyat-sor.sol). Solana: fiyatı ve işlemi Jupiter hazırlar, cüzdan imzalar.
   V4 havuzları: Tron'da panelden kurulanlar Havuz Planlayıcı'nın al / sat ekranına yönlendirilir. */
(() => {
const T = window.tpKolay, TK = window.tpTek, TR = window.tpTransfer, Y = window.tpYak; if (!T || !TK?.gonder || !TR || !Y || window.tpAlSat) return;
const { AG, agAnahtar, bek, hata, istek, rpc, bagla, goster, tCoz, disBag, sayiYaz, tronSatir } = T, { dene, gonder, bekle, izinVer, hazirla, HANE } = TK, { guzel, duz, miktarOku } = TR, { SOL, PROG, solRpc, solCuzdan } = Y;
// V2 yönlendiricileri ve fabrikaları. Kaynak: Uniswap sdk-core, PancakeSwap belgeleri, SunSwap belgeleri. Birbirine bağlı oldukları her işlemden önce ağdan okunur
const V2 = {
  'eth-main': ['0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D', '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f'], 'base-main': ['0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24', '0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6'],
  'bsc-main': ['0x10ED43C718714eb63d5aA57B78B54704E256024E', '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73'], 'bsc-testnet': ['0xD99D1c33F9fC3444f8101754aBC46c52416550D1', '0x6725F303b657a9451d8BA641348b6761A6CC7a17'],
  'eth-sepolia': ['0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3', '0xF62c03E08ada871A0bEb309762E260a7a6a880E6'], 'base-sepolia': ['0x1689E7B1F10000AE47eBfE339a4f69dECd19F602', '0x7Ae58f10f7849cA6F5fB71b7f45CB416c9204b1e'],
  'tron-main': ['TNJVzGqKBWkJxJB5XYSqGAwUTV15U24pPq', 'TKWJdrQkqHisa1X8HUdHEfREvTzw4pMAaY'], 'tron-nile': ['TYMjxCXfqLpMWW1QToP6hbcjpion7EE25p', 'THomLGMLhAjMecQf9FQjbZ8a1RtwsZLrGE']
};
const BORSA = ag => /^tron/.test(ag) ? 'SunSwap' : /^bsc/.test(ag) ? 'PancakeSwap' : 'Uniswap', UCRET = ag => /^bsc/.test(ag) ? [100, 500, 2500, 10000] : [100, 500, 3000, 10000];
const FIYAT = '0x6080604052346100c057610af9803803809161001a826100f7565b608039608081810191126100c057610030610170565b9061003b60a0610186565b60c051916001600160401b0383116100c05780609f840112156100c05782608001516100668161019a565b93610074604051958661013d565b81855260a0602086019260051b820101908382116100c05760a001915b8183106100c557505060e0519190506001600160401b0382116100c0576100ba916080016101b1565b926104c9565b600080fd5b825162ffffff811681036100c057815260209283019201610091565b634e487b7160e01b600052604160045260246000fd5b6080601f91909101601f19168101906001600160401b0382119082101761011d57604052565b6100e1565b606081019081106001600160401b0382111761011d57604052565b601f909101601f19168101906001600160401b0382119082101761011d57604052565b9061016e604051928361013d565b565b608051906001600160a01b03821682036100c057565b51906001600160a01b03821682036100c057565b6001600160401b03811161011d5760051b60200190565b81601f820112156100c0578051906101c88261019a565b926101d6604051948561013d565b828452602060608186019402830101918183116100c057602001925b828410610200575050505090565b6060848303126100c057602060609160405161021b81610122565b61022487610186565b8152610231838801610186565b83820152604087015160408201528152019301926101f2565b634e487b7160e01b600052601160045260246000fd5b906001820180921161026e57565b61024a565b9190820180921161026e57565b8181029291811591840414171561026e57565b9061029d8261019a565b6102aa604051918261013d565b82815280926102bb601f199161019a565b019060409060005b8381106102d05750505050565b60209083516102df858261013d565b84368237828285010152016102c3565b6040513d6000823e3d90fd5b6040516060919061030c838261013d565b6002815291601f1901366020840137565b634e487b7160e01b600052603260045260246000fd5b8051600110156103435760400190565b61031d565b8051156103435760200190565b80518210156103435760209160051b010190565b6020818303126100c0578051906001600160401b0382116100c057019080601f830112156100c057815161039c8161019a565b926103aa604051948561013d565b81845260208085019260051b8201019283116100c057602001905b8282106103d25750505090565b81518152602091820191016103c5565b60606020916040810193815260408382015284518094520192019060005b81811061040d5750505090565b82516001600160a01b0316845260209384019390920191600101610400565b60001981019190821161026e57565b908160209103126100c05761044f90610186565b90565b91908260409103126100c0576020825192015190565b602060408183019282815284518094520192019060005b81811061048c5750505090565b909192835181906000915b600283106104b35750505060400192602001919060010161047f565b6020806001928451815201920192019190610497565b91906104d58251610260565b906104e96104e4838751610280565b610293565b60405161028d8082016001600160401b0381118382101761011d57829161086c833903906000f091821561077c5761051f6102fb565b60005b88518110156108435761058c8961058361056b602061055c866105566105488288610355565b51516001600160a01b031690565b95610355565b5101516001600160a01b031690565b61057486610333565b6001600160a01b039091169052565b61057484610348565b873b610781575b8860015b8781106105a8575050600101610522565b60206105c58161055c866105bf6105488289610355565b96610355565b6105e36105da6105d48561042c565b8d610355565b5162ffffff1690565b604051630b4c774160e11b81526001600160a01b039586166004820152918516602483015262ffffff166044820152928390606490829089165afa801561077c5760019260009161074e575b50803b610640575b50018990610597565b60408c81610682876106556105488286610355565b610673610667602061055c8589610355565b6001600160a01b031690565b90898060a01b03161093610355565b510151825163ed993c5360e01b81526001600160a01b039490941660048501529015156024840152604483015281606481600060a088901b8890038d165af19081600091829361071c575b506106d9575b50610637565b610714916106e76040610160565b9182526020820152610702836106fd8c88610280565b610273565b9061070d828a610355565b5287610355565b5038806106d3565b909250610740915060403d8111610747575b610738818361013d565b810190610452565b91386106cd565b503d61072e565b61076f915060203d8111610775575b610767818361013d565b81019061043b565b3861062f565b503d61075d565b6102ef565b6107b28960008460406107948685610355565b51015160405163d06ca61f60e01b81529485928392600484016103e2565b03816001600160a01b038e165afa60009281610820575b506107d6575b5050610593565b6107f66108189260406107ec8661055683610160565b5101518352610333565b5160208201526108068884610280565b906108118288610355565b5285610355565b5038896107cf565b61083c91933d8091833e610834818361013d565b810190610369565b91386107c9565b8360405161086781610859602082019485610468565b03601f19810183528261013d565b5190f3fe60808060405234601557610272908161001b8239f35b600080fdfe6080604052600436101561001a575b3415610234575b600080fd5b60003560e01c63ed993c530361000e5734610015576060366003190112610015576004356001600160a01b03811681036100155760243580151581036100155760409161006a9160443591610109565b82519182526020820152f35b634e487b7160e01b600052604160045260246000fd5b90601f8019910116810190811067ffffffffffffffff8211176100ae57604052565b610076565b9190826040910312610015576020825192015190565b3d15610104573d9067ffffffffffffffff82116100ae57604051916100f8601f8201601f19166020018461008c565b82523d6000602084013e565b606090565b9290604061017791600095600095826000146101f05760006401000276a4935b8551630251596160e31b8152306004820152901515602482015260448101929092526001600160a01b03909316606482015260a06084820152600060a48201529384928391829060c4820190565b03926001600160a01b03165af190816101c2575b506101c0576101986100c9565b8051604081146101a6575050565b9193506101bc92506020918101820191016100b3565b9091565b565b6101e39060403d6040116101e9575b6101db818361008c565b8101906100b3565b5061018b565b503d6101d1565b600073fffd8963efd1fc6a506488495d951d5263988d2593610129565b600160ff1b811461021e5760000390565b634e487b7160e01b600052601160045260246000fd5b36604411610015576004356024356000821315610262576102549061020d565b905b60005260205260406000fd5b9061026c9061020d565b9061025656';
const SIFIR = '0x' + '0'.repeat(40), hex41 = a => '41' + a.slice(2).toLowerCase(), kucuk = a => a.toLowerCase(), kisa = a => a.slice(0, 6) + '…' + a.slice(-4);
let E, I, acik = null, mesgul = false;
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const sayi = (v, h) => Number(v) / 10 ** h, oran = n => !(n > 0) ? '0' : n.toLocaleString('tr-TR', { maximumFractionDigits: n >= 1000 ? 2 : Math.min(18, Math.max(4, 3 - Math.floor(Math.log10(n)))) });
// Uzun küsurat okunmaz: büyük tutarda 4, küçükte anlamlı ilk haneler
const kes = (v, h) => { const a = h - (sayi(v, h) >= 1 ? 4 : Math.min(h, 3 - Math.floor(Math.log10(sayi(v, h) || 1)))); return guzel(a > 0 ? v / 10n ** BigInt(a) * 10n ** BigInt(a) : v, h); };
const ABI = ['function symbol() view returns (string)', 'function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function factory() view returns (address)', 'function WETH9() view returns (address)', 'function WETH() view returns (address)',
  'function swapExactETHForTokensSupportingFeeOnTransferTokens(uint256,address[],address,uint256) payable', 'function swapExactTokensForETHSupportingFeeOnTransferTokens(uint256,uint256,address[],address,uint256)', 'function swapExactTokensForTokensSupportingFeeOnTransferTokens(uint256,uint256,address[],address,uint256)',
  'function exactInputSingle((address,address,uint24,address,uint256,uint256,uint256,uint160)) payable returns (uint256)', 'function multicall(bytes[]) payable returns (bytes[])', 'function multicall(uint256,bytes[]) payable returns (bytes[])', 'function unwrapWETH9(uint256,address) payable', 'function refundETH() payable'];
const I2 = () => new E.Interface(['function exactInputSingle((address,address,uint24,address,uint256,uint256,uint160)) payable returns (uint256)']);

/* ---------- Ethereum, Base, BNB, Tron ---------- */
const coz = (A, a) => kucuk(A.tron && /^T/.test(a) ? tCoz(a) : a);
async function oku(A, to, ad, ...p) {
  const data = I.encodeFunctionData(ad, p), c = A.tron ? '0x' + ((await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), contract_address: hex41(to), data: data.slice(2) })).constant_result?.[0] || '') : await rpc(A, 'eth_call', { to, data }, 'latest');
  if (!c || c === '0x') throw hata('Kontrat ağdan okunamadı, yeniden dene.'); return I.decodeFunctionResult(ad, c)[0];
}
const para = async (A, a) => A.tron ? BigInt((await istek(A, '/wallet/getaccount', { address: hex41(a) })).balance || 0) : BigInt(await rpc(A, 'eth_getBalance', a, 'latest'));
// Borsa kontratları beklenen fabrikaya ve sarılmış paraya bağlı değilse o sürüm kullanılmaz
async function borsa(ag) {
  const A = AG[ag], [r3, tur] = TK.TAKAS[ag], R3 = coz(A, r3), npm = coz(A, TK.YER[ag].npm), v2 = V2[ag], r2 = v2 ? coz(A, v2[0]) : '';
  const [f, w, nf, nw, f2, w2] = await Promise.all([oku(A, R3, 'factory'), oku(A, R3, 'WETH9'), oku(A, npm, 'factory'), oku(A, npm, 'WETH9'), ...['factory', 'WETH'].map(x => r2 ? oku(A, r2, x).catch(e => { if (e.ag) throw e; return ''; }) : '')]), R2 = f2 && kucuk(f2) === coz(A, v2[1]) && w2 === w ? r2 : '';   // V2 tutmazsa yalnızca V3 kullanılır
  if (f !== nf || w !== nw) throw hata(`${BORSA(ag)} kontratları beklenenden farklı görünüyor. Güvenlik için işlem yapılmadı.`);
  return { R2, R3, tur, f3: kucuk(f), sarili: kucuk(w) };
}
function paralar(ag, B) {
  const A = AG[ag], l = [{ ad: A.para, adr: SIFIR, yol: B.sarili, hane: HANE(A) }], ekle = (ad, a) => { a = coz(A, a); if (!l.some(x => x.adr === a)) l.push({ ad, adr: a, yol: a }); };
  for (const [ad, a] of Object.entries(TK.YER[ag].para || {})) ekle(ad, a); const t = window.tpTronHavuz?.YER[ag]?.usdt, u = window.tpAcikHavuz?.USD[ag]; if (t) ekle('USDT', t); if (u) ekle(u.ad, u.adr); return l;
}
// s: [[giren, çıkan, miktar]]. Dönen: her soru için havuz havuz { surum, ucret, g: harcanan, c: alınan }
async function fiyatSor(ag, B, s) {
  const A = AG[ag], uc = UCRET(ag), data = FIYAT + E.AbiCoder.defaultAbiCoder().encode(['address', 'address', 'uint24[]', 'tuple(address,address,uint256)[]'], [B.R2 || SIFIR, B.f3, uc, s]).slice(2); let c;
  if (A.tron) { const r = await istek(A, '/wallet/triggerconstantcontract', { owner_address: hex41(SIFIR), data: data.slice(2) }); c = r.transaction?.ret?.[0]?.ret === 'FAILED' ? '' : '0x' + (r.constant_result?.[0] || ''); } else c = await rpc(A, 'eth_call', { from: '0x000000000000000000000000000000000000dEaD', data }, 'latest');
  if (!c || c.length < 130) throw hata('Fiyat ağdan okunamadı, yeniden dene.'); const [y] = E.AbiCoder.defaultAbiCoder().decode(['uint256[2][]'], c), n = uc.length + 1;
  return s.map((_, i) => Array.from({ length: n }, (_, j) => ({ surum: j ? 'V3' : 'V2', ucret: j ? uc[j - 1] : 0, g: y[i * n + j][0], c: y[i * n + j][1] })));
}
// Yazılan miktarın tamamını karşılayan havuzların en iyisi
const enIyi = (l, m) => l.filter(x => x.c > 0n && x.g === m).sort((a, b) => (a.c < b.c ? 1 : -1))[0];
function islem(B, h, gir, cik, m, enaz, kim) {
  const son = BigInt(Math.floor(Date.now() / 1000) + 1200), ver = gir.adr === SIFIR, al = cik.adr === SIFIR, yol = [gir.yol, cik.yol];
  if (h.surum === 'V2') return { to: B.R2, value: ver ? m : 0n, data: ver ? I.encodeFunctionData('swapExactETHForTokensSupportingFeeOnTransferTokens', [enaz, yol, kim, son]) : I.encodeFunctionData(al ? 'swapExactTokensForETHSupportingFeeOnTransferTokens' : 'swapExactTokensForTokensSupportingFeeOnTransferTokens', [m, enaz, yol, kim, son]) };
  // V3: paranın kendisi alınacaksa önce yönlendiriciye gelir, aynı işlemde açılıp cüzdana geçer
  const kime = al ? '0x' + (B.tur === 2 ? '2' : '0').padStart(40, '0') : kim, p = [...yol, h.ucret, kime], ic = B.tur === 2 ? I2().encodeFunctionData('exactInputSingle', [[...p, m, enaz, 0n]]) : I.encodeFunctionData('exactInputSingle', [[...p, son, m, enaz, 0n]]);
  const l = [ic, ...(al ? [I.encodeFunctionData('unwrapWETH9', [enaz, kim])] : []), ...(ver ? [I.encodeFunctionData('refundETH')] : [])];
  return { to: B.R3, value: ver ? m : 0n, data: B.tur === 2 ? I.encodeFunctionData('multicall(uint256,bytes[])', [son, l]) : I.encodeFunctionData('multicall(bytes[])', [l]) };
}
const agda = {                                 // pencerenin kullandığı dört iş: bağlan, bakiye, fiyat, yap
  async basla(ag, adr) {
    await hazirla(); const A = AG[ag], t = coz(A, adr), c = await bagla(A), B = await borsa(ag), [sem, hane] = await Promise.all([oku(A, t, 'symbol'), oku(A, t, 'decimals')]), token = { ad: String(sem).slice(0, 16), adr: t, yol: t, hane: Number(hane) };
    const l = paralar(ag, B).filter(p => p.yol !== t); await Promise.all(l.map(async p => { p.hane ??= Number(await oku(A, p.adr, 'decimals')); }));
    // Hangi parayla havuzu var: küçük bir alım ve küçük bir satış sorulur
    const kk = h => 10n ** BigInt(Math.max(0, h - 3)), y = await fiyatSor(ag, B, l.flatMap(p => [[p.yol, t, kk(p.hane)], [t, p.yol, kk(token.hane)]])), puan = i => [...y[2 * i], ...y[2 * i + 1]].some(x => x.g > 0n && x.c > 0n);
    return { ag, A, B, c, kim: c.adr, kimYazi: goster(A, c.adr), token, paralar: l.filter((_, i) => puan(i)) };
  },
  bakiye: (h, v) => v.adr === SIFIR ? para(h.A, h.kim) : oku(h.A, v.adr, 'balanceOf', h.kim),
  async fiyat(h, gir, cik, m) {
    const [l] = await fiyatSor(h.ag, h.B, [[gir.yol, cik.yol, m]]), x = enIyi(l, m);
    if (!x) throw hata(l.some(y => y.g > 0n && y.g < m) ? 'Havuzda bu kadar karşılık yok. Daha küçük bir miktar yaz.' : gir.adr === h.token.adr ? `Havuzda bu satışı karşılayacak ${cik.ad} yok.` : 'Bu miktar için fiyat çıkmadı. Miktarı değiştirip yeniden dene.');
    return { ...x, al: x.c, yer: `${BORSA(h.ag)} ${x.surum}${x.ucret ? ` · %${oran(x.ucret / 10000)}` : ''}` };
  },
  async yap(h, gir, cik, m, f, kayma, yaz) {
    const { A, B, ag } = h, c = await bagla(A); if (c.adr !== h.kim || agAnahtar() !== ag) throw hata('Cüzdan ya da ağ değişti. Pencereyi kapatıp yeniden aç. İşlem yapılmadı.');
    const enaz = f.al * BigInt(10000 - kayma) / 10000n || 1n, olmadi = 'İzin işlemi olmadı, yalnızca ağ ücreti gitti. Alım satım yapılmadı.';
    if (gir.adr !== SIFIR) await izinVer(A, c, gir.adr, f.surum === 'V2' ? B.R2 : B.R3, m, gir.ad, yaz, olmadi, A.tron ? `TronLink miktar sorarsa ${duz(m, gir.hane)} yaz.` : undefined);
    yaz('Fiyat yeniden kontrol ediliyor...'); const [l] = await fiyatSor(ag, B, [[gir.yol, cik.yol, m]]), y = l.find(x => x.surum === f.surum && x.ucret === f.ucret); if (!y || y.g !== m || y.c < enaz) throw hata('Fiyat bu sırada izin verdiğinden çok değişti. İşlem yapılmadı, yeniden fiyat al.');
    const tx = islem(B, f, gir, cik, m, enaz, c.adr); let u; try { u = await dene(A, c.adr, tx); } catch (e) { if (/INSUFFICIENT_OUTPUT|fiyat bu sırada değişti/i.test(e.message)) throw hata('Ağ bu fiyatla kabul etmedi. Tokenda alım satım vergisi varsa fiyat farkını yükselt. İşlem yapılmadı.'); throw e; }
    yaz(`${A.test ? '' : 'GERÇEK AĞ. '}Cüzdanında onayla: ${guzel(m, gir.hane)} ${gir.ad} ver, en az ${kes(enaz, cik.hane)} ${cik.ad} al. Ağ ücreti en çok ${sayiYaz(u.ust, HANE(A))} ${A.para}.`);
    const g = await gonder(A, c, tx, u, () => {}), bag = disBag('İşlemi aç', A.ex + (A.tron ? '/transaction/' : '/tx/') + g.hash); yaz('Gönderildi, ağın onayı bekleniyor...'); const r = await bekle(A, g);
    return { durum: r.durum, bag };
  }
};

/* ---------- Solana: Jupiter ---------- */
const JUP = 'https://api.jup.ag/swap/v2/', WSOL = 'So11111111111111111111111111111111111111112', SPARA = [{ ad: 'SOL', adr: WSOL, hane: 9 }, { ad: 'USDC', adr: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', hane: 6 }, { ad: 'USDT', adr: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', hane: 6 }];
const b64 = b => { let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t); }, b64coz = s => Uint8Array.from(atob(s), x => x.charCodeAt(0));
let jSon = 0;                                  // anahtarsız kullanımda iki saniyede bir soru
async function jup(yol, govde) {
  const d = jSon + 2100 - Date.now(); if (!govde) { if (d > 0) await bek(d); jSon = Date.now(); } let y;
  try { y = await fetch(JUP + yol, { signal: AbortSignal.timeout(25000), ...(govde ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) } : {}) }); } catch { throw hata('Jupiter\'e ulaşılamadı. Birazdan yeniden dene.', { ulasilmadi: 1 }); }
  const j = await y.json().catch(() => ({})); if (y.status === 429) throw hata('Jupiter şu an yoğun. Birkaç saniye sonra yeniden dene.'); if (!y.ok) throw hata(/route|tradable|not found/i.test(JSON.stringify(j)) ? 'Jupiter bu token için havuz bulamadı. Yeni havuzun görünmesi biraz sürebilir.' : 'Jupiter bu isteği kabul etmedi. Miktarı değiştirip yeniden dene.'); return j;
}
const order = (h, gir, cik, m, kayma) => jup('order?' + new URLSearchParams({ inputMint: gir.adr, outputMint: cik.adr, amount: String(m), taker: h.kim, slippageBps: String(kayma), maxSupportedTransactionVersion: '0', excludeRouters: 'jupiterz' }));
const solda = {
  async basla(ag, adr, ad) {
    E ||= await T.ethers(); const w = solCuzdan(); if (!w.publicKey) await w.connect(); const kim = w.publicKey?.toString(); if (!kim) throw hata('Cüzdan hesap vermedi. Kilidini açıp yeniden dene.');
    const m = (await solRpc(ag, 'getAccountInfo', adr, { encoding: 'jsonParsed', commitment: 'confirmed' }))?.value; if (!m || !PROG.includes(m.owner) || m.data?.parsed?.type !== 'mint') throw hata('Bu adreste Solana tokenı yok.');
    return { ag, A: SOL[ag], w, kim, kimYazi: kim, token: { ad: ad || 'token', adr, hane: m.data.parsed.info.decimals }, paralar: SPARA.filter(p => p.adr !== adr) };
  },
  async bakiye(h, v) { if (v.adr === WSOL) return BigInt((await solRpc(h.ag, 'getBalance', h.kim, { commitment: 'confirmed' })).value); return (await solRpc(h.ag, 'getTokenAccountsByOwner', h.kim, { mint: v.adr }, { encoding: 'jsonParsed', commitment: 'confirmed' })).value.reduce((t, x) => t + BigInt(x.account.data.parsed.info.tokenAmount.amount), 0n); },
  async fiyat(h, gir, cik, m, kayma) {
    const j = await order(h, gir, cik, m, kayma), c = BigInt(j.outAmount || 0); if (!c) throw hata('Jupiter bu miktar için fiyat vermedi.');
    return { al: c, yer: 'Jupiter' + (j.feeBps ? ` · ücreti %${oran(j.feeBps / 100)}` : '') };
  },
  async yap(h, gir, cik, m, f, kayma, yaz) {
    if (h.w.publicKey?.toString() !== h.kim || agAnahtarSol() !== h.ag) throw hata('Cüzdan ya da ağ değişti. Pencereyi kapatıp yeniden aç. İşlem yapılmadı.');
    const enaz = f.al * BigInt(10000 - kayma) / 10000n || 1n; yaz('İşlem hazırlanıyor...'); const j = await order(h, gir, cik, m, kayma);
    if (!j.transaction) throw hata(j.errorCode === 2 || /gas|SOL/i.test(j.errorMessage || '') && gir.adr !== WSOL ? 'Ağ ücreti için cüzdanında yeterli SOL yok. İşlem yapılmadı.' : j.errorCode === 1 ? `Cüzdanında yeterli ${gir.ad} yok. İşlem yapılmadı.` : 'Jupiter işlemi hazırlayamadı. İşlem yapılmadı.');
    if (j.inputMint !== gir.adr || j.outputMint !== cik.adr || BigInt(j.inAmount || 0) !== m) throw hata('Jupiter\'in yanıtı istediğinle uyuşmuyor. İşlem yapılmadı.');
    if (BigInt(j.outAmount || 0) < enaz) throw hata('Fiyat bu sırada izin verdiğinden çok değişti. İşlem yapılmadı, yeniden fiyat al.');
    let W; try { W = await import(new URL('kutuphane/web3.js', document.baseURI).href); } catch { throw hata('Solana dosyası yüklenemedi. Sayfayı yenileyip yeniden dene.'); }
    const t = W.VersionedTransaction.deserialize(b64coz(j.transaction)); if (t.message.header.numRequiredSignatures !== 1 || t.message.staticAccountKeys[0].toString() !== h.kim) throw hata('Ağ ücretini cüzdanının ödediği bir işlem hazırlanamadı. Cüzdanına biraz SOL ekleyip yeniden dene. İşlem yapılmadı.');
    const d = (await solRpc(h.ag, 'simulateTransaction', j.transaction, { encoding: 'base64', sigVerify: false, commitment: 'confirmed' })).value; if (d.err) throw hata('Ağ denemede işlemi kabul etmedi, yapılmadı. Bakiyeni ve miktarı kontrol et ya da fiyat farkını yükselt.');
    yaz(`GERÇEK AĞ. Cüzdanında onayla: ${guzel(m, gir.hane)} ${gir.ad} ver, en az ${kes(enaz, cik.hane)} ${cik.ad} al. Bir dakika içinde onayla.`);
    const im = await h.w.signTransaction(t), ham = im.serialize(), no = E.encodeBase58(im.signatures[0]), bag = disBag('İşlemi aç', 'https://solscan.io/tx/' + no); yaz('Gönderildi, ağın onayı bekleniyor...');
    jup('execute', { signedTransaction: b64(ham), requestId: j.requestId, ...(j.lastValidBlockHeight ? { lastValidBlockHeight: String(j.lastValidBlockHeight) } : {}) }).catch(() => solRpc(h.ag, 'sendTransaction', b64(ham), { encoding: 'base64', skipPreflight: true }).catch(() => {}));
    for (let n = 0; n < 70; n++) { await bek(1500); try { const s = (await solRpc(h.ag, 'getSignatureStatuses', [no], { searchTransactionHistory: n % 5 === 4 })).value[0]; if (s?.err) return { durum: 'olmadi', bag }; if (/^(confirmed|finalized)$/.test(s?.confirmationStatus || '')) return { durum: 'tamam', bag };
      if (!s && n > 20 && n % 10 === 0 && j.lastValidBlockHeight && await solRpc(h.ag, 'getBlockHeight', { commitment: 'finalized' }) > Number(j.lastValidBlockHeight) + 20 && !(await solRpc(h.ag, 'getSignatureStatuses', [no], { searchTransactionHistory: true })).value[0]) return { durum: 'olmadi', bag }; } catch (e) { if (!e.ag && !e.rpc) throw e; } }
    return { durum: 'belirsiz', bag };
  }
};
const agAnahtarSol = () => document.getElementById('net')?.value;

/* ---------- pencere (biçimi yak.js'inkidir) ---------- */
document.head.append(el('style', { textContent: '#yakKutu.as select{width:100%;min-height:48px;margin:0;font:inherit;border:1px solid light-dark(#d0d8e8,#33457a);border-radius:10px;padding:8px 12px;background:light-dark(#fff,#0b1533);color:inherit}#yakKutu.as button.a{background:#e0115f;border-color:#e0115f}#yakKutu.as .u{border-color:#e0115f}#yakKutu.as button[aria-pressed=true]{background:#0b1f4b;border-color:#0b1f4b;color:#fff}' }));
const hataYazi = e => { const m = String(e?.message || e).replace(/Biraz sonra "Lansmana devam et" ile sürdür\./, 'Biraz sonra yeniden dene.'); return e?.code === 4001 || /reject|cancel|denied|declined/i.test(m) ? 'Cüzdanda onaylamadın. Alım satım yapılmadı.' : e?.code === -32002 ? 'Cüzdanında bekleyen bir istek var. Cüzdanı açıp onu yanıtla.' : e?.bizim ? m : 'Hata: ' + m.slice(0, 200); };
const dg = (m, f, c = '') => { const b = el('button', { type: 'button', textContent: m, className: c }); b.onclick = f; return b; };
const var_ = ag => !!(AG[ag] && TK.TAKAS[ag] || ag === 'sol-mainnet');
async function ac(ag, adr, ad, ne = 'al') {
  if (!var_(ag) || acik || document.getElementById('yakOrtu')) return; const S = ag === 'sol-mainnet' ? solda : agda, A = AG[ag] || SOL[ag], onceki = document.activeElement;
  const ic = el('div'), d = el('p', { className: 'd', hidden: true }), kap = dg('Kapat', () => kapat()), bas = el('h2', { id: 'yakBas', textContent: `${ad || 'Token'} al / sat`, tabIndex: -1 });
  const k_ = el('div', { id: 'yakKutu', className: 'as' }, bas, el('p', { className: 's', textContent: `${A.test ? 'Deneme ağı' : 'GERÇEK AĞ'}: ${A.ad} · ${adr}` }), ic, d, el('div', { className: 'r' }, kap)), o = acik = el('div', { id: 'yakOrtu' }, k_);
  k_.setAttribute('role', 'dialog'); k_.setAttribute('aria-modal', 'true'); k_.setAttribute('aria-labelledby', 'yakBas'); d.setAttribute('role', 'status');
  const tus = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) kapat(); }, kapat = () => { if (mesgul) return; removeEventListener('keydown', tus); o.remove(); acik = null; onceki?.focus?.(); };
  const yaz = (m, h) => { d.replaceChildren(...[].concat(m || '')); d.hidden = !m; d.className = h ? 'd h' : 'd'; };
  const calis = async f => { if (mesgul) return; mesgul = true; for (const b of k_.querySelectorAll('button,input,select')) b.disabled = true; try { await f(); } catch (e) { yaz(hataYazi(e), 1); } mesgul = false; for (const b of k_.querySelectorAll('button,input,select')) b.disabled = false; };
  addEventListener('keydown', tus); document.body.append(o); bas.focus(); let h, yon = ne, sec = 0, kayma = 200;
  // Tron'da panelden kurulan V4 havuzu: al / sat ekranı Havuz Planlayıcı'dadır
  const v4 = () => window.tpTronHavuz?.acikHavuz?.(ag, adr) ? [dg('V4 havuzunda ' + (yon === 'al' ? 'al' : 'sat'), () => { if (mesgul) return; kapat(); window.tpTronHavuz.alSat(adr, yon); }, h?.paralar.length ? '' : 'a')] : [];
  const yok = () => { const v = v4(); ic.replaceChildren(el('p', { textContent: v.length ? 'Bu tokenın havuzu SunSwap V4\'te. Al / sat ekranı Havuz Planlayıcı\'da açılır.' : `${BORSA(ag)} V2 ve V3'te bu tokenın ${h.tumu} ile açık havuzu bulunamadı. Havuzu başka sitede ya da V4'te ise "Havuzu göster" düğmesiyle o siteden alıp satabilirsin. Panelin Kapalı Satış havuzları kendi ekranından alınıp satılır.` }), ...(v.length ? [el('div', { className: 'r' }, ...v)] : [])); };
  const basla = () => calis(async () => { ic.replaceChildren(); yaz('Cüzdanında bağlantıyı onayla...'); E ||= await T.ethers(); I ||= new E.Interface(ABI); h = await S.basla(ag, adr, ad); h.tumu = S === agda ? paralar(ag, h.B).map(p => p.ad).join(', ') : ''; yaz(''); if (!h.paralar.length) return yok(); await form(); });
  const form = async (eski = '') => {
    const p = h.paralar[sec], gir = yon === 'al' ? p : h.token, cik = yon === 'al' ? h.token : p; yaz('Bakiye okunuyor...'); const bak = await S.bakiye(h, gir); yaz('');
    const ys = el('div', { className: 'r', style: 'margin-top:0' }, ...[['al', 'Al'], ['sat', 'Sat']].map(([y, m]) => { const b = dg(m, () => { if (yon === y) return; yon = y; calis(() => form()); }); b.setAttribute('aria-pressed', yon === y); return b; }), ...v4());
    const ps = el('select', { id: 'asP' }, ...h.paralar.map((x, i) => new Option(x.ad, i, false, i === sec))), g = el('input', { id: 'asM', inputMode: 'decimal', autocomplete: 'off', value: eski }), ks = el('select', { id: 'asK' }, ...[[50, '%0,5'], [200, '%2'], [500, '%5'], [1000, '%10'], [2500, '%25 (vergisi yüksek token)']].map(([v, m]) => new Option(m, v, false, v === kayma)));
    ps.onchange = () => { sec = Number(ps.value); const m = g.value; calis(() => form(yon === 'sat' ? m : '')); }; ks.onchange = () => { kayma = Number(ks.value); };
    // Ağ ücreti de aynı paradan ödenir: "Tümü" pay bırakmadan yazılmaz
    const ana_ = gir.ad === A.para, tumu = ana_ ? [] : [dg('Tümü', () => { g.value = duz(bak, gir.hane); })];
    const dv = dg('Fiyatı gör', () => calis(async () => { const m = miktarOku(g.value, gir.hane); if (m > bak) throw hata(`Cüzdanında ${guzel(bak, gir.hane)} ${gir.ad} var, ${guzel(m, gir.hane)} yazdın.`); yaz('Fiyat soruluyor...'); const f = await S.fiyat(h, gir, cik, m, kayma); yaz(''); ozet(gir, cik, m, f); }), 'a'); g.onkeydown = e => { if (e.key === 'Enter') dv.click(); };
    ic.replaceChildren(ys, el('label', { htmlFor: 'asP', textContent: yon === 'al' ? 'Neyle alacaksın' : 'Karşılığında ne alacaksın' }), ps, el('label', { htmlFor: 'asM', textContent: yon === 'al' ? `Kaç ${gir.ad} harcayacaksın` : `Kaç ${gir.ad} satacaksın` }), el('div', { className: 'r', style: 'margin-top:0' }, g, ...tumu), el('p', { className: 's', textContent: `Cüzdanında (${kisa(h.kimYazi)}): ${kes(bak, gir.hane)} ${gir.ad}` }),
      el('label', { htmlFor: 'asK', textContent: 'Kabul edeceğin fiyat farkı' }), ks, el('p', { className: 's', textContent: 'Onay sırasında fiyat bundan çok kötüleşirse işlem yapılmaz.' }), el('div', { className: 'r' }, dv)); setTimeout(() => g.focus(), 0);
  };
  const ozet = (gir, cik, m, f) => {
    const s = (a, b) => el('p', {}, el('b', { textContent: a + ' ' }), b), enaz = f.al * BigInt(10000 - kayma) / 10000n || 1n, al = cik === h.token, birim = al ? sayi(m, gir.hane) / sayi(f.al, cik.hane) : sayi(f.al, cik.hane) / sayi(m, gir.hane);
    ic.replaceChildren(el('div', { className: 'u' }, s('Vereceğin:', `${guzel(m, gir.hane)} ${gir.ad}`), s('Alacağın:', `yaklaşık ${kes(f.al, cik.hane)} ${cik.ad}, en az ${kes(enaz, cik.hane)}`), s('Ortalama fiyat:', `1 ${h.token.ad} = ${oran(birim)} ${al ? gir.ad : cik.ad}`), s('Havuz:', f.yer), s('Cüzdan:', h.kimYazi)),
      el('div', { className: 'r' }, dg(al ? 'Al' : 'Sat', () => calis(async () => { const r = await S.yap(h, gir, cik, m, f, kayma, yaz); son(r, gir, cik, m, f); }), 'a'), dg('Vazgeç', () => calis(() => form(duz(m, gir.hane))))));
  };
  const son = (r, gir, cik, m, f) => {
    const al = cik === h.token; ic.replaceChildren(el('div', { className: 'r' }, r.bag, ...(r.durum === 'belirsiz' ? [] : [dg('Yeni işlem', () => calis(() => form()))])));
    if (r.durum === 'tamam') yaz(al ? `${h.token.ad} alındı. Yaklaşık ${kes(f.al, cik.hane)} ${cik.ad} cüzdanında.` : `${guzel(m, gir.hane)} ${gir.ad} satıldı. Yaklaşık ${kes(f.al, cik.hane)} ${cik.ad} cüzdanında.`);
    else yaz(r.durum === 'belirsiz' ? 'Sonuç henüz belli değil. Yeniden denemeden önce işlemi açıp bak.' : 'İşlem gerçekleşmedi, fiyat o sırada değişmiş olabilir. Paran ve tokenın cüzdanında, yalnızca ağ ücreti gitti.', 1);
  };
  basla();
}
const dugmeler = (ag, adr, ad) => var_(ag) ? [['al', 'Al'], ['sat', 'Sat']].map(([y, m]) => { const b = dg(m, () => ac(ag, adr, ad, y)); b.style.cssText = y === 'al' ? 'background:#e0115f;border-color:#e0115f;color:#fff;font-weight:700' : 'font-weight:700'; return b; }) : [];
window.tpAlSat = { ac, dugmeler, sina: async ag => { await hazirla(); E ||= await T.ethers(); I ||= new E.Interface(ABI); const B = await borsa(ag); return { B, paralar: paralar(ag, B), sor: s => fiyatSor(ag, B, s), jup }; } };   // sina: panel testi yalnızca okur
})();
