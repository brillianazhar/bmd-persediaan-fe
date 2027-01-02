import { get } from "@/lib/sheets";
import type {
  GrupRekapKode,
  KunciSheetRekap,
  RekapEksternal,
} from "@/type/rekapDataType";

const SHEET_NAMES: Record<KunciSheetRekap, string> = {
  setda: "Rekap Saldo Persediaan Setda",
  ass1: "Rekap Saldo Ass 1",
  ass2: "Rekap Saldo Ass 2",
  ass3: "Rekap Saldo Ass 3",
};

const num = (v: unknown) => Number(v) || 0;
const isBenar = (v: unknown) => String(v ?? "").trim() === "Benar";
// Kolom cek kosong = sheet ini memang tidak punya validasi (Ass 1/2/3) → jangan tandai salah
const isSalah = (v: unknown) =>
  v !== undefined && v !== null && v !== "" && !isBenar(v);

const TTL = 2 * 60_000;
const cache = new Map<KunciSheetRekap, { exp: number; v: RekapEksternal }>();

async function bacaSheet(kunci: KunciSheetRekap): Promise<RekapEksternal> {
  const id = process.env.REKAP_SETDA_SHEET_ID;
  if (!id) throw new Error("REKAP_SETDA_SHEET_ID belum diisi di environment");
  const nama = SHEET_NAMES[kunci];

  const [judulRows, rows] = await Promise.all([
    get(id, `'${nama}'!A1:A3`, "FORMATTED_VALUE"),
    get(id, `'${nama}'!A5:K5000`),
  ]);

  const grup: GrupRekapKode[] = [];
  let current: GrupRekapKode | null = null;

  for (const r of rows) {
    const kode = String(r[0] ?? "").trim();
    if (!kode) continue;
    const barangBaru = String(r[1] ?? "").trim();

    if (!current || current.kodeRek !== kode) {
      current = {
        kodeRek: kode,
        barang: barangBaru,
        adaSalah: false,
        bulan: [],
        saldoAkhirDesember: 0,
      };
      grup.push(current);
    } else if (barangBaru) {
      current.barang = barangBaru;
    }

    const saldoAwal = num(r[3]);
    const penambahan = num(r[4]);
    const pengeluaran = num(r[5]);
    const saldoAkhir = num(r[6]);
    const salahAwal = isSalah(r[7]);
    const salahTambah = isSalah(r[8]);
    const salahKeluar = isSalah(r[9]);
    const salahAkhir = isSalah(r[10]);

    if (salahAwal || salahTambah || salahKeluar || salahAkhir)
      current.adaSalah = true;

    current.bulan.push({
      bulan: String(r[2] ?? "").trim(),
      saldoAwal,
      saldoAwalSalah: salahAwal,
      penambahan,
      penambahanSalah: salahTambah,
      pengeluaran,
      pengeluaranSalah: salahKeluar,
      saldoAkhir,
      saldoAkhirSalah: salahAkhir,
    });
    current.saldoAkhirDesember = saldoAkhir; // nilai bulan terakhir yang terbaca = Desember
  }

  return {
    judul: String(judulRows[0]?.[0] ?? ""),
    subjudul: String(judulRows[1]?.[0] ?? ""),
    periode: String(judulRows[2]?.[0] ?? ""),
    grup,
  };
}

export async function getRekapEksternal(kunci: KunciSheetRekap) {
  const c = cache.get(kunci);
  if (c && c.exp > Date.now()) return c.v;
  const v = await bacaSheet(kunci);
  cache.set(kunci, { exp: Date.now() + TTL, v });
  return v;
}

export function hapusCacheRekapEksternal() {
  cache.clear();
}
