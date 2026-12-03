const r6 = (v: number) => Math.round(v * 1e6) / 1e6;

// kap[b]   = batas kumulatif pengeluaran sampai bulan b (dari server)
// input[b] = jumlah yang sedang diisi di bulan b
// maks[b]  = jumlah terbesar yang masih boleh di bulan b (bulan lain tetap)
export function hitungBatas(kap: number[], input: number[]) {
  let acc = 0;
  const sisaRuang = kap.map((c, b) => {
    acc += input[b] ?? 0;
    return r6(c - acc);
  });
  const maks = input.map((v, b) => {
    let min = Infinity;
    for (let k = b; k < sisaRuang.length; k++)
      min = Math.min(min, sisaRuang[k] ?? 0);
    return Math.max(0, r6(v + min));
  });
  const lebih = input.map((v, b) => v > (maks[b] ?? 0) + 1e-9);
  return { maks, lebih, adaLebih: sisaRuang.some((s) => s < -1e-9) };
}
