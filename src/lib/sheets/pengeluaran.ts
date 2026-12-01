import { get } from "./client";
import { KEL, KEL_RANGE } from "./tata-letak";
import { ada, num, str } from "./util";

export type BarisPengeluaran = {
  baris: number; // baris di PENGELUARAN
  kodeRek: string; // B
  spesifikasi: string; // C (nama barang)
  satuan: string; // E
  harga: number; // F (harga satuan)
  kodeSub: string; // G
  namaSub: string; // H
  bulan: { jumlah: number; total: number }[]; // 12 bulan, Jan..Des
  totalJumlah: number; // AG
};

export async function listPengeluaran(id: string): Promise<BarisPengeluaran[]> {
  const rows = await get(id, KEL_RANGE);
  const hasil: BarisPengeluaran[] = [];

  rows.forEach((x, i) => {
    if (!x[1]) return; // baris tanpa kode rekening = kosong
    const harga = num(x[KEL.hrg]);

    // total per bulan dari sheet; kalau kosong, jumlah × harga satuan
    const bulan = Array.from({ length: 12 }, (_, m) => {
      const jumlah = num(x[KEL.qty(m)]);
      return {
        jumlah,
        total: ada(x[KEL.tot(m)]) ? num(x[KEL.tot(m)]) : jumlah * harga,
      };
    });

    hasil.push({
      baris: KEL.first + i,
      kodeRek: str(x[1]),
      spesifikasi: str(x[2]),
      satuan: str(x[4]),
      harga,
      kodeSub: str(x[6]),
      namaSub: str(x[7]),
      bulan,
      totalJumlah: ada(x[KEL.totalJml])
        ? num(x[KEL.totalJml])
        : bulan.reduce((a, b) => a + b.jumlah, 0),
    });
  });
  return hasil;
}
