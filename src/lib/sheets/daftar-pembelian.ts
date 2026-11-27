import {
  adaBulanan,
  bacaPembelian,
  hargaAcuan,
  // hargaBaris
} from "./pembelian";
import { mapSaldo } from "./saldo-awal";
import { PEM } from "./tata-letak";
import { num } from "./util";
import type { Sel } from "@/type/sheetsType";

export type BarisPembelian = {
  baris: number; // baris di PEMBELIAN
  kodeSub: string; // F
  namaSub: string; // G
  kodeRek: string; // B
  spesifikasi: string; // C (nama barang)
  satuan: string; // E
  harga: number; // AV (harga satuan)
  // null = belum ada saldo awal. sidik dipakai untuk edit/hapus saldo awal.
  saldoAwal: {
    jumlah: number;
    harga: number;
    total: number;
    sidik: string;
  } | null;
  bulan: { jumlah: number; total: number }[]; // 12 bulan, Jan..Des
  totalJumlah: number; // AU
  adaPengadaan: boolean;
};

const ada = (v: Sel) => v !== undefined && v !== null && v !== "";

export async function listPembelian(id: string): Promise<BarisPembelian[]> {
  const rows = await bacaPembelian(id);
  const hasil: BarisPembelian[] = [];

  rows.forEach((x, i) => {
    if (!x[1]) return; // baris tanpa kode rekening = kosong

    const s = mapSaldo(x, PEM.first + i);
    // AV; kalau kosong di sheet, pakai harga pertama yang terisi di baris itu
    // const harga = ada(x[PEM.harga]) ? num(x[PEM.harga]) : hargaBaris(x);
    const harga = hargaAcuan(x);

    const bulan = Array.from({ length: 12 }, (_, m) => {
      const jumlah = num(x[PEM.qty(m)]);
      const kolomTotal = PEM.hrg(m) + 1;
      return {
        jumlah,
        total: ada(x[kolomTotal])
          ? num(x[kolomTotal])
          : jumlah * num(x[PEM.hrg(m)]),
      };
    });

    const punyaSaldo = s.jumlah > 0 || s.harga > 0;
    hasil.push({
      baris: s.baris,
      kodeSub: s.kodeSub,
      namaSub: s.namaSub,
      kodeRek: s.kodeRek,
      spesifikasi: s.spesifikasi,
      satuan: s.satuan,
      harga,
      saldoAwal: punyaSaldo
        ? {
            jumlah: s.jumlah,
            harga: s.harga,
            total: ada(x[PEM.awalTot]) ? num(x[PEM.awalTot]) : s.total,
            sidik: s.sidik,
          }
        : null,
      bulan,
      totalJumlah: ada(x[PEM.totalJml])
        ? num(x[PEM.totalJml])
        : s.jumlah + bulan.reduce((a, b) => a + b.jumlah, 0),
      adaPengadaan: adaBulanan(x),
    });
  });
  return hasil;
}
