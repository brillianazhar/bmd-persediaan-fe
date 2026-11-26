import { getMany } from "./client";
import { master } from "./master";
import { KEL, KEL_RANGE, PEM, PEM_RANGE } from "./tata-letak";
import { BULAN, num, str } from "./util";

type Total = { awal: number; masuk: number; keluar: number };

export async function dashboard(id: string) {
  const [[pem = [], kel = []], m] = await Promise.all([
    getMany(id, [PEM_RANGE, KEL_RANGE]),
    master(id),
  ]);

  const per: Record<string, Total> = {};
  const ambil = (k: string): Total => {
    const o = per[k] ?? { awal: 0, masuk: 0, keluar: 0 };
    per[k] = o;
    return o;
  };
  const seri = BULAN.map((bulan) => ({ bulan, pengadaan: 0, pengeluaran: 0 }));
  let item = 0;

  for (const x of pem) {
    if (!x[1]) continue;
    item++;
    const o = ambil(str(x[1]));
    o.awal += num(x[PEM.awalQty]) * num(x[PEM.awalHrg]);
    for (let b = 0; b < 12; b++) {
      const v = num(x[PEM.qty(b)]) * num(x[PEM.hrg(b)]);
      o.masuk += v;
      const s = seri[b];
      if (s) s.pengadaan += v;
    }
  }
  for (const x of kel) {
    if (!x[1]) continue;
    const o = ambil(str(x[1]));
    for (let b = 0; b < 12; b++) {
      const v = num(x[KEL.qty(b)]) * num(x[KEL.hrg]);
      o.keluar += v;
      const s = seri[b];
      if (s) s.pengeluaran += v;
    }
  }

  const nama = Object.fromEntries(m.rekening.map((r) => [r.kode, r.uraian]));
  const perRekening = Object.entries(per).map(([kode, v]) => ({
    kode,
    uraian: nama[kode] || "",
    ...v,
    saldo: v.awal + v.masuk - v.keluar,
  }));
  const sum = (k: keyof Total) => perRekening.reduce((a, b) => a + b[k], 0);
  const bi = seri[new Date().getMonth()];

  return {
    saldoAkhir: sum("awal") + sum("masuk") - sum("keluar"),
    saldoAwal: sum("awal"),
    totalMasuk: sum("masuk"),
    totalKeluar: sum("keluar"),
    masukBulanIni: bi?.pengadaan ?? 0,
    keluarBulanIni: bi?.pengeluaran ?? 0,
    jumlahBaris: item,
    seri,
    perRekening,
  };
}
