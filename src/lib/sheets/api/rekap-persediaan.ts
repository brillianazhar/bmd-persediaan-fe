import { listPembelian } from "./daftar-pembelian";
import { listPengeluaran } from "./pengeluaran";
import { master } from "./master";

export type BulanRekening = {
  saldoAwal: number;
  masuk: number;
  keluar: number;
  saldoAkhir: number;
};
export type RekapRekening = {
  kodeRek: string;
  uraian: string;
  bulan: BulanRekening[]; // 12
};

export async function rekapTahunanBagian(id: string): Promise<RekapRekening[]> {
  const [pembelian, pengeluaran, m] = await Promise.all([
    listPembelian(id),
    listPengeluaran(id),
    master(id),
  ]);

  const kode = new Set<string>();
  const awal = new Map<string, number>();
  const masuk = new Map<string, number[]>();
  const keluar = new Map<string, number[]>();

  for (const r of pembelian) {
    const adaSaldo = (r.saldoAwal?.total ?? 0) !== 0;
    const adaBeli = r.bulan.some((b) => b.total !== 0);
    if (!adaSaldo && !adaBeli) continue;
    kode.add(r.kodeRek);
    awal.set(r.kodeRek, (awal.get(r.kodeRek) ?? 0) + (r.saldoAwal?.total ?? 0));
    const arr = masuk.get(r.kodeRek) ?? Array(12).fill(0);
    r.bulan.forEach((b, i) => (arr[i] = (arr[i] ?? 0) + b.total));
    masuk.set(r.kodeRek, arr);
  }
  for (const r of pengeluaran) {
    if (!kode.has(r.kodeRek)) continue; // hanya rekening yang "ada datanya"
    const arr = keluar.get(r.kodeRek) ?? Array(12).fill(0);
    r.bulan.forEach((b, i) => (arr[i] = (arr[i] ?? 0) + b.total));
    keluar.set(r.kodeRek, arr);
  }

  const uraian = new Map(m.rekening.map((x) => [x.kode, x.uraian]));

  return Array.from(kode)
    .sort()
    .map((kodeRek) => {
      const bulan: BulanRekening[] = [];
      let saldo = awal.get(kodeRek) ?? 0;
      for (let i = 0; i < 12; i++) {
        const saldoAwal = saldo;
        const mIn = masuk.get(kodeRek)?.[i] ?? 0;
        const kOut = keluar.get(kodeRek)?.[i] ?? 0;
        saldo = saldoAwal + mIn - kOut;
        bulan.push({ saldoAwal, masuk: mIn, keluar: kOut, saldoAkhir: saldo });
      }
      return { kodeRek, uraian: uraian.get(kodeRek) ?? "", bulan };
    });
}
