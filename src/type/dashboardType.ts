export type DataBulanan = {
  uraian: string;
  awal: number;
  masuk: number;
  keluar: number;
  saldo: number;
};

export type DataPerRekening = {
  kode: string;
  uraian: string;
  awal: number;
  masuk: number;
  keluar: number;
  saldo: number;
  children: DataBulanan[];
};

export type DataDashboard = {
  saldoAkhir: number;
  saldoAwal: number;
  totalMasuk: number;
  totalKeluar: number;
  masukBulanIni: number;
  keluarBulanIni: number;
  jumlahBaris: number;
  seri: {
    bulan: string;
    pengadaan: number;
    pengeluaran: number;
  }[];
  perRekening: DataPerRekening[];
};

export type Bulanan = {
  uraian: string;
  awal: number;
  masuk: number;
  keluar: number;
  saldo: number;
};

export type Total = {
  awal: number;
  masuk: number;
  keluar: number;
  children: Bulanan[];
};
