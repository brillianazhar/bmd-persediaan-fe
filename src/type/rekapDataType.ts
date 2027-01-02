export type BarisRekapBulan = {
  bulan: string;
  saldoAwal: number;
  saldoAwalSalah: boolean;
  penambahan: number;
  penambahanSalah: boolean;
  pengeluaran: number;
  pengeluaranSalah: boolean;
  saldoAkhir: number;
  saldoAkhirSalah: boolean;
};

export type GrupRekapKode = {
  kodeRek: string;
  barang: string;
  adaSalah: boolean; // true kalau ada minimal 1 bulan yang salah di kolom manapun
  bulan: BarisRekapBulan[]; // 12
  saldoAkhirDesember: number;
};

export type RekapEksternal = {
  judul: string;
  subjudul: string;
  periode: string;
  grup: GrupRekapKode[];
};

export type KunciSheetRekap = "setda" | "ass1" | "ass2" | "ass3";
