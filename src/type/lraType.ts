export type BarisLra = {
  kodeRek: string;
  uraian: string;
  lra: number;
  pengadaan: number;
  selisih: number; // lra − pengadaan
  keterangan: string;
  selisihTercatat: number | null;
  perluTinjau: boolean;
  oleh: string;
  waktu: string;
};

export type BulanLra = {
  bulan: number; // 1..12
  status: "belum" | "sama" | "selisih";
  diinputOleh: string;
  totalLra: number;
  totalPengadaan: number;
  selisih: number;
  jumlahSelisih: number;
  belumKeterangan: number;
  baris: BarisLra[];
};

export type DataLra = {
  bulan: BulanLra[]; // 12 elemen
  bulanBerjalan: number; // 1..12, zona waktu Jakarta
};

export type InputLraBaris = { kodeRek: string; nilai: number };

export type InputKeterangan = {
  bulan: number;
  kodeRek: string;
  keterangan: string; // kosong = hapus
};

// ===== Admin: data mentah untuk input/edit LRA satu bulan =====
export type BarisDraftLra = {
  kodeRek: string;
  uraian: string;
  pengadaan: number; // nilai pengadaan bulan ini, semua sub kegiatan digabung
  lra: number; // nilai LRA tersimpan sekarang (0 kalau belum diisi)
};

export type DraftLra = {
  bulan: number;
  sudahDiinput: boolean;
  diinputOleh: string;
  baris: BarisDraftLra[]; // kodeRek yang ada pengadaan ATAU sudah ada LRA
  daftarRekening: { kode: string; uraian: string }[]; // untuk dropdown "tambah kode rekening"
};
