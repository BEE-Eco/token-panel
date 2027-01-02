// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Ağa kurulmaz. Panel bunu yalnızca deneme çağrısıyla (eth_call, triggerconstantcontract) çalıştırır:
// V2 yönlendiricisine ve V3 havuzlarına "şu kadar versem ne alırım" diye sorar. Her takas geri alınır, hiçbir para hareket etmez.
interface IV2 { function getAmountsOut(uint256, address[] calldata) external view returns (uint256[] memory); }
interface IV3F { function getPool(address, address, uint24) external view returns (address); }
interface IV3P { function swap(address, bool, int256, uint160, bytes calldata) external returns (int256, int256); }
struct Soru { address gir; address cik; uint256 m; }
contract Soran {
    function sor(address h, bool yon, uint256 m) external returns (uint256 g, uint256 c) {
        try IV3P(h).swap(address(this), yon, int256(m), yon ? 4295128740 : 1461446703485210103287273052203988822378723970341, "") {} catch (bytes memory r) { if (r.length == 64) return abi.decode(r, (uint256, uint256)); }
    }
    // Havuzun geri araması (Uniswap, PancakeSwap ve SunSwap'ta adı farklıdır): tutarları okur, takası geri alır
    fallback() external {
        (int256 a, int256 b) = abi.decode(msg.data[4:68], (int256, int256)); (uint256 g, uint256 c) = a > 0 ? (uint256(a), uint256(-b)) : (uint256(b), uint256(-a));
        assembly { mstore(0, g) mstore(32, c) revert(0, 64) }
    }
}
contract FiyatSor {
    // Dönen: her soru için sırayla V2, sonra her V3 ücreti: (harcanan, alınan)
    constructor(address v2, address v3, uint24[] memory ucret, Soru[] memory s) {
        uint256 n = ucret.length + 1; uint256[2][] memory y = new uint256[2][](s.length * n); Soran o = new Soran(); address[] memory yol = new address[](2);
        for (uint256 i; i < s.length; i++) {
            (yol[0], yol[1]) = (s[i].gir, s[i].cik);
            if (v2.code.length != 0) try IV2(v2).getAmountsOut(s[i].m, yol) returns (uint256[] memory r) { y[i * n] = [s[i].m, r[1]]; } catch {}
            for (uint256 j = 1; j < n; j++) { address h = IV3F(v3).getPool(s[i].gir, s[i].cik, ucret[j - 1]); if (h.code.length != 0) try o.sor(h, s[i].gir < s[i].cik, s[i].m) returns (uint256 g, uint256 c) { y[i * n + j] = [g, c]; } catch {} }
        }
        bytes memory d = abi.encode(y); assembly { return(add(d, 32), mload(d)) }
    }
}
