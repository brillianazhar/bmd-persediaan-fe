// Satu baris dari GET /pengeluaran
export type DataPengeluaran = {
  baris: number;
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  harga: number;
  kodeSub: string;
  namaSub: string;
  bulan: { jumlah: number; total: number }[]; // 12 bulan, Jan..Des
  totalJumlah: number;
};
