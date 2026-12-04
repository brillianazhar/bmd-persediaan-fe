export type BarisStockOpname = {
  baris: number; // nomor baris di sheet
  kodeRek: string; // C
  spesifikasi: string; // D (nama barang)
  satuan: string; // E
  jumlah: number | null; // F
  harga: number | null; // G
  total: number | null; // H
};

export type BarisStockOpnameDetail = {
  baris: number;
  kodeSub: string; // C
  namaSub: string; // D
  kodeRek: string; // E
  spesifikasi: string; // F (nama barang)
  satuan: string; // G
  jumlah: number | null; // H
  harga: number | null; // I
  total: number | null; // J
};
