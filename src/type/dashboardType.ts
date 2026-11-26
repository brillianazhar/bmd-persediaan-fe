export interface DataPengadaan {
  kode: string;
  uraian: string;
  awal: number;
  masuk: number;
  keluar: number;
  saldo: number;
}

export interface DataSeri {
  bulan: string;
  pengadaan: number;
  pengeluaran: number;
}

export interface DashboardResponse {
  saldoAkhir: number;
  masukBulanIni: number;
  keluarBulanIni: number;
  saldoAwal: number;
  seri: DataSeri[];
  perRekening: DataPengadaan[];
}
