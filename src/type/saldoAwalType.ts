export type Master = {
  barang: { rek: string; nama: string }[];
  rekening: { kode: string; uraian: string }[];
  sub: { kode: string; nama: string }[];
};

export type Saldo = {
  baris: number;
  sidik: string;
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  kodeSub: string;
  namaSub: string;
  jumlah: number;
  harga: number;
  total: number;
  adaPengadaan: boolean;
};

export type Form = {
  kodeRek: string;
  kodeSub: string;
  spesifikasi: string;
  satuan: string;
  jumlah: string;
  harga: string;
};
