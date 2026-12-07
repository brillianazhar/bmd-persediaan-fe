import { Total } from "@/type/dashboardType";
import { getMany } from "./client";
import { master } from "./master";
import { KEL, KEL_RANGE, PEM, PEM_RANGE } from "./tata-letak";
import { BULAN, num, str } from "./util";

export async function dashboard(id: string) {
  const [[pem = [], kel = []], m] = await Promise.all([
    getMany(id, [PEM_RANGE, KEL_RANGE]),
    master(id),
  ]);

  const per: Record<string, Total> = {};

  const ambil = (k: string): Total => {
    if (!per[k]) {
      per[k] = {
        awal: 0,
        masuk: 0,
        keluar: 0,
        children: BULAN.map((bulan) => ({
          uraian: bulan,
          awal: 0,
          masuk: 0,
          keluar: 0,
          saldo: 0,
        })),
      };
    }

    return per[k];
  };

  const seri = BULAN.map((bulan) => ({
    bulan,
    pengadaan: 0,
    pengeluaran: 0,
  }));

  let item = 0;

  // PEMBELIAN
  for (const x of pem) {
    if (!x[1]) continue;

    item++;

    const o = ambil(str(x[1]));

    o.awal += num(x[PEM.awalQty]) * num(x[PEM.awalHrg]);

    for (let b = 0; b < 12; b++) {
      const v = num(x[PEM.qty(b)]) * num(x[PEM.hrg(b)]);

      const bulan = o.children[b];
      const s = seri[b];

      if (bulan) bulan.masuk += v;
      if (s) s.pengadaan += v;
    }
  }

  // PENGELUARAN
  for (const x of kel) {
    if (!x[1]) continue;

    const o = ambil(str(x[1]));

    for (let b = 0; b < 12; b++) {
      const v = num(x[KEL.qty(b)]) * num(x[KEL.hrg]);

      const bulan = o.children[b];
      const s = seri[b];

      if (bulan) bulan.keluar += v;
      if (s) s.pengeluaran += v;
    }
  }

  // HITUNG SALDO BULANAN
  const nama = Object.fromEntries(m.rekening.map((r) => [r.kode, r.uraian]));

  const perRekening = Object.entries(per).map(([kode, v]) => {
    let saldo = v.awal;

    for (const bulan of v.children) {
      bulan.awal = saldo;

      saldo = bulan.awal + bulan.masuk - bulan.keluar;

      bulan.saldo = saldo;

      v.masuk += bulan.masuk;
      v.keluar += bulan.keluar;
    }

    return {
      kode,
      uraian: nama[kode] || "",
      awal: v.awal,
      masuk: v.masuk,
      keluar: v.keluar,
      saldo,
      children: v.children,
    };
  });

  const sum = (k: keyof Pick<Total, "awal" | "masuk" | "keluar">) =>
    perRekening.reduce((a, b) => a + b[k], 0);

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
