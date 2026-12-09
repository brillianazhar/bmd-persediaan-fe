export type BarisLra = {
  kodeRek: string;
  uraian: string;
  lra: number; // nilai triwulan ini saja (raw)
  pengadaan: number; // nilai triwulan ini saja (raw)
  lraKumulatif: number; // akumulasi s.d. triwulan ini
  pengadaanKumulatif: number; // akumulasi s.d. triwulan ini
  selisih: number; // lraKumulatif − pengadaanKumulatif
  keterangan: string;
  selisihTercatat: number | null;
  perluTinjau: boolean;
  oleh: string;
  waktu: string;
};

export type TriwulanLra = {
  triwulan: number; // 1..4
  status: "belum" | "sama" | "selisih";
  diinputOleh: string;
  totalLra: number; // kumulatif
  totalPengadaan: number; // kumulatif
  selisih: number;
  jumlahSelisih: number;
  belumKeterangan: number;
  baris: BarisLra[];
};

export type DataLra = {
  triwulan: TriwulanLra[]; // 4 elemen
  triwulanBerjalan: number; // 1..4, zona waktu Jakarta
};

export type InputLraBaris = { kodeRek: string; nilai: number };

export type InputKeterangan = {
  triwulan: number;
  kodeRek: string;
  keterangan: string; // kosong = hapus
};

// ===== Admin: data mentah untuk input/edit LRA satu triwulan (nilai per-triwulan, bukan kumulatif) =====
export type BarisDraftLra = {
  kodeRek: string;
  uraian: string;
  pengadaan: number; // nilai pengadaan TRIWULAN INI saja
  lra: number; // nilai LRA TRIWULAN INI yang tersimpan sekarang (0 kalau belum diisi)
};

export type DraftLra = {
  triwulan: number;
  sudahDiinput: boolean;
  diinputOleh: string;
  baris: BarisDraftLra[];
  daftarRekening: { kode: string; uraian: string }[];
};
