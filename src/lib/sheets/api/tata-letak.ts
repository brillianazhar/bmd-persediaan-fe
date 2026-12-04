// ===== Tata letak sheet (indeks kolom 0-based: A=0, B=1, ...) =====
// PEMBELIAN: B kode rek, C nama, E satuan, F kode sub, G nama sub,
//   saldo awal H jumlah / I harga / J total,
//   bulan m: jumlah 10+3m, harga 11+3m, total 12+3m (K sampai AT)
// PENGELUARAN: bulan m: jumlah 9+2m, harga di kolom I
export const PEM = {
  first: 6,
  last: 500,
  awalQty: 7, // H
  awalHrg: 8, // I (harga saldo awal)
  awalTot: 9, // J
  qty: (m: number) => 10 + 3 * m, // K, N, ... AR
  hrg: (m: number) => 11 + 3 * m, // L, O, ... AS (total = hrg + 1: M, P, ... AT)
  totalJml: 46, // AU
  harga: 47, // AV (harga satuan)
};
export const PEM_RANGE = `PEMBELIAN!A${PEM.first}:AV${PEM.last}`;

export const KEL = {
  first: 7,
  last: 517,
  hrg: 5, // F
  qty: (m: number) => 8 + 2 * m,
  tot: (m: number) => 9 + 2 * m,
  totalJml: 32, // AG
};
export const KEL_RANGE = `PENGELUARAN!A${KEL.first}:AJ${KEL.last}`;

export const LAP_FIRST = 16;
export const LAP_SCAN_LAST = 400;
export const RANGE_LAP = `'Lap Pengadaan'!B${LAP_FIRST}:U${LAP_SCAN_LAST}`;

// Stock Opname: baris data pertama (setelah header). Sesuaikan dengan sheet.
export const SO = { first: 6 }; // sheet "Stock Opname", kolom C sampai H
export const SOD = { first: 6 }; // sheet "Stock Opname Detail", kolom C sampai J
