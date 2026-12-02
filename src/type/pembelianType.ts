export type SaldoAwalPembelian = {
  jumlah: number;
  harga: number;
  total: number;
  sidik: string;
};

// Satu baris dari GET /pembelian
export type DataPembelian = {
  baris: number;
  kodeSub: string;
  namaSub: string;
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  harga: number;
  saldoAwal: SaldoAwalPembelian | null;
  bulan: { jumlah: number; total: number }[];
  totalJumlah: number;
  adaPengadaan: boolean;
};

// Isi form saldo awal (string, diubah ke angka saat simpan)
export type FormSaldo = {
  kodeRek: string;
  kodeSub: string;
  spesifikasi: string;
  satuan: string;
  jumlah: string;
  harga: string;
};

export type PembelianRow = {
  baris: number;
  kodeSub: string;
  namaSub: string;
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  harga: number;
  saldoAwal: {
    jumlah: number;
    harga: number;
    total: number;
    sidik: string;
  } | null;
  bulan: { jumlah: number; total: number }[]; // 12 elemen
  totalJumlah: number;
  adaPengadaan: boolean;
};
