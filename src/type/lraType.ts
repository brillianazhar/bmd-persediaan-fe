export type BarisLra = {
  kodeSub: string;
  namaSub: string;
  kodeRek: string;
  uraian: string;
  lra: number;
  pengadaan: number;
  selisih: number; // lra − pengadaan
  keterangan: string; // kosong kalau belum diisi atau tidak ada selisih
  selisihTercatat: number | null; // selisih saat keterangan diisi
  perluTinjau: boolean; // keterangan ada, tetapi selisih sudah berubah
  oleh: string;
  waktu: string;
};

export type BulanLra = {
  bulan: number; // 1..12
  status: "belum" | "sama" | "selisih"; // belum = LRA bulan ini belum diinput admin
  diinputOleh: string;
  totalLra: number;
  totalPengadaan: number;
  selisih: number;
  jumlahSelisih: number; // jumlah baris yang berselisih
  belumKeterangan: number; // baris berselisih tanpa keterangan, atau keterangannya perlu ditinjau
  baris: BarisLra[]; // kosong kalau status "belum"
};

export type DataLra = {
  bulan: BulanLra[]; // 12 elemen
  bulanBerjalan: number; // 1..12, zona waktu Jakarta
};

export type InputLraBaris = { kodeSub: string; kodeRek: string; nilai: number };

export type InputKeterangan = {
  bulan: number;
  kodeSub: string;
  kodeRek: string;
  keterangan: string; // kosong = hapus keterangan
};
