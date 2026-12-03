// Satu baris dari GET /pengeluaran
export type DataPengeluaran = {
  baris: number;
  sidik: string; // baru
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  harga: number;
  kodeSub: string;
  namaSub: string;
  bulan: { jumlah: number; total: number }[];
  totalJumlah: number;
};

export type InputPengeluaran = {
  kodeRek: string;
  kodeSub: string;
  spesifikasi: string; // nama barang
  satuan: string;
  bulan: number[]; // 12 angka: jumlah Jan..Des (0 = tidak ada). Harga ditentukan sistem (FIFO).
};

// Isi form tambah pengeluaran (string, diubah ke angka saat simpan)
export type FormPengeluaran = {
  kodeRek: string;
  kodeSub: string;
  spesifikasi: string;
  satuan: string;
  bulan: string[]; // 12 jumlah, Jan..Des
};

// Satu barang dari GET /pengeluaran/stok
export type StokBarangDetail = {
  kodeRek: string;
  kodeSub: string;
  namaSub: string;
  spesifikasi: string;
  satuan: string;
  total: number;
  kapasitas: number[]; // 12: batas kumulatif pengeluaran sampai tiap bulan (semua harga)
  lapisan: { harga: number; sisa: number; asal: string; kapasitas: number[] }[];
};

export type LapisanStok = {
  harga: number;
  sisa: number;
  asal: string;
  kapasitas: number[];
};

export type StokBarang = {
  kodeRek: string;
  kodeSub: string;
  namaSub: string;
  spesifikasi: string;
  satuan: string;
  total: number;
  kapasitas: number[]; // 12: batas kumulatif pengeluaran sampai tiap bulan
  lapisan: LapisanStok[];
};

export type EditPengeluaran = {
  baris: number;
  sidik: string;
  bulan: string[]; // 12 string, Jan..Des
  nama: string;
  satuan: string;
  kapasitas: number[] | null; // null = masih dimuat, [] = gagal dimuat (server tetap memvalidasi)
};
