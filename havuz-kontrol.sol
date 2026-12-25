// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Ağa kurulmaz. Yalnızca deneme çağrısında (eth_call) çalışır: havuzdan küçük bir alım yapar, aldığını aynı havuza satar, iki sonucu döndürür.
interface IT { function balanceOf(address) external view returns (uint256); function approve(address, uint256) external; }
interface R1 { struct P { address a; address b; uint24 f; address k; uint256 s; uint256 g; uint256 m; uint160 l; } function exactInputSingle(P calldata) external payable returns (uint256); }
interface R2 { struct P { address a; address b; uint24 f; address k; uint256 g; uint256 m; uint160 l; } function exactInputSingle(P calldata) external payable returns (uint256); }
contract HavuzKontrol {
    // r: takas kontratı, w: WETH/WTRX, q: karşı varlık, t: token, f: havuz ücreti, tur: takas kontratının sürümü
    constructor(address r, address w, address q, address t, uint24 f, uint8 tur) payable {
        uint256 al; uint256 sat; uint256 g = msg.value;
        if (q != w) {
            uint24[4] memory u = [uint24(500), 3000, 10000, 100];
            for (uint256 i; i < 4 && IT(q).balanceOf(address(this)) == 0; i++) _takas(r, tur, w, q, u[i], g, g);
            g = IT(q).balanceOf(address(this));
        }
        if (g > 0) {
            if (q != w) IT(q).approve(r, g);
            (bool ok, bytes memory c) = _takas(r, tur, q, t, f, g, q == w ? g : 0);
            if (!ok) _don(c);
            al = IT(t).balanceOf(address(this)); require(al > 0, "alim bos");
            uint256 once = IT(q).balanceOf(address(this));
            IT(t).approve(r, al);
            (ok, c) = _takas(r, tur, t, q, f, al, 0);
            if (!ok) { sat = 0; } else sat = IT(q).balanceOf(address(this)) - once;
        }
        bytes memory d = abi.encode(al, sat);
        assembly { return(add(d, 32), 64) }
    }
    function _takas(address r, uint8 tur, address a, address b, uint24 f, uint256 g, uint256 v) private returns (bool, bytes memory) {
        return r.call{value: v}(tur == 2 ? abi.encodeCall(R2.exactInputSingle, (R2.P(a, b, f, address(this), g, 0, 0))) : abi.encodeCall(R1.exactInputSingle, (R1.P(a, b, f, address(this), block.timestamp + 600, g, 0, 0))));
    }
    function _don(bytes memory c) private pure { assembly { revert(add(c, 32), mload(c)) } }
}
