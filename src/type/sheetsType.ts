// Tipe nilai yang dapat dibaca dari Google Sheets
export type SheetCell = string | number | boolean | null;
export type SheetRow = SheetCell[];
// Isi sel mentah dari Google Sheets
export type Sel = string | number | boolean | null | undefined;
export type Baris = Sel[]; // satu baris
export type Update = { range: string; values: Sel[][] };

export type Master = {
  barang: { rek: string; nama: string }[];
  rekening: { kode: string; uraian: string }[];
  sub: { kode: string; nama: string }[];
};

// Identitas + bulan dan satuan, untuk menulis pengadaan
export type Kunci = KunciRow & { satuan: string; bln: number };

// Struktur data pengadaan untuk tambah dan edit
export interface Pengadaan {
  kodeBarang: string;
  namaBarang: string;
  spesifikasi: string;
  merek: string;
  jumlah: number;
  satuan: string;
  harga: number;
  atribusi: number;
  kodeSub: string;
  kodeRek: string;
  tanggal: string;
  bentuk: string;
  penyedia: string;
  nomor: string;
  ket: string;
}

// Hasil pemetaan baris Lap Pengadaan
export interface DataPengadaan extends Pengadaan {
  baris: number;
  total: number;
  nilai: number;
  hargaPerolehan: number;
  namaSub: string;
  uraian: string;
  sidik: string;
}

// Master barang
export interface DataBarang {
  rek: string;
  nama: string;
}

// Master rekening
export interface DataRekening {
  kode: string;
  uraian: string;
}

// Master sub kegiatan
export interface DataSubKegiatan {
  kode: string;
  nama: string;
}

// Hasil fungsi master()
export interface MasterData {
  barang: DataBarang[];
  rekening: DataRekening[];
  sub: DataSubKegiatan[];
}

// Kunci pencarian data pembelian
export interface KunciPembelian {
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  kodeSub: string;
  namaSub: string;
  price: number;
  bln: number;
}

// Data yang digunakan untuk membuat KunciPembelian
export interface KunciInput {
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  kodeSub: string;
  namaSub: string;
  harga: number;
  atribusi?: number;
  jumlah: number;
  tanggal: string;
}

// Data untuk Google Sheets batchUpdate
export interface SheetValueUpdate {
  range: string;
  values: SheetCell[][];
}

// Data seri grafik dashboard
export interface DataSeri {
  bulan: string;
  pengadaan: number;
  pengeluaran: number;
}

// Data per rekening dashboard
export interface DataPerRekening {
  kode: string;
  uraian: string;
  awal: number;
  masuk: number;
  keluar: number;
  saldo: number;
}

// Hasil fungsi dashboard()
export interface DashboardResponse {
  saldoAkhir: number;
  saldoAwal: number;
  totalMasuk: number;
  totalKeluar: number;
  masukBulanIni: number;
  keluarBulanIni: number;
  jumlahBaris: number;
  seri: DataSeri[];
  perRekening: DataPerRekening[];
}

export type SaldoAwal = {
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  kodeSub: string;
  jumlah: number;
  harga: number;
};

export type KunciRow = {
  kodeRek: string;
  spesifikasi: string;
  kodeSub: string;
  namaSub: string;
  price: number;
};
