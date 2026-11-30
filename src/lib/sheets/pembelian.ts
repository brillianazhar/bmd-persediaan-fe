import { get, gid, kosongkan, tulis, ubahStruktur } from "./client";
import { PEM, PEM_RANGE } from "./tata-letak";
import { L, eq, monthOf, norm, num, priceOf } from "./util";
import type { Baris, Kunci, KunciRow, Sel, Update } from "@/type/sheetsType";

export const bacaPembelian = (id: string) => get(id, PEM_RANGE);

// Kolom H (saldo awal) sampai AT (total Desember)
const H = PEM.awalQty;
const AT = PEM.hrg(11) + 1;
export const rangeHAT = (pr: number) => `PEMBELIAN!${L(H)}${pr}:${L(AT)}${pr}`;

// Satu baris H:AT, semua kosong kecuali kolom yang diisi
export const isiHAT = (pr: number, isi: Record<number, Sel>): Update => ({
  range: rangeHAT(pr),
  values: [Array.from({ length: AT - H + 1 }, (_, i) => isi[H + i] ?? "")],
});

export const rumusKali = (pr: number, a: number, b: number) =>
  `=${L(a)}${pr}*${L(b)}${pr}`;

// Harga satuan baris = harga pertama yang > 0 (saldo awal atau bulan mana pun)
export const hargaBaris = (x: Baris) =>
  [PEM.awalHrg, ...Array.from({ length: 12 }, (_, m) => PEM.hrg(m))]
    .map((c) => num(x[c]))
    .find((v) => v > 0) ?? 0;

export const hargaAcuan = (x: Baris) =>
  num(x[PEM.harga]) > 0 ? num(x[PEM.harga]) : hargaBaris(x);

export const cari = (rows: Baris[], k: KunciRow) =>
  rows.findIndex(
    (x) =>
      norm(x[1]) === norm(k.kodeRek) &&
      norm(x[2]) === norm(k.spesifikasi) &&
      norm(x[5]) === norm(k.kodeSub) &&
      norm(x[6]) === norm(k.namaSub) &&
      eq(hargaAcuan(x), k.price),
  );

// Apakah baris ini berisi data pengadaan (bulan Jan-Des)?
export const adaBulanan = (x: Baris) =>
  Array.from({ length: 12 }, (_, m) => m).some(
    (m) => num(x[PEM.qty(m)]) > 0 || num(x[PEM.hrg(m)]) > 0,
  );

// Baris kosong pertama di PEMBELIAN
export function barisBebas(rows: Baris[]): number {
  const gap = rows.findIndex((x) => !x[1]);
  const free = gap >= 0 ? gap : rows.length;
  if (free > PEM.last - PEM.first)
    throw new Error(`PEMBELIAN penuh (batas baris ${PEM.last})`);
  return PEM.first + free;
}

export const kunciDari = (o: {
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  kodeSub: string;
  namaSub: string;
  harga: number;
  atribusi?: number;
  jumlah: number;
  tanggal: string;
}): Kunci => ({
  kodeRek: o.kodeRek,
  spesifikasi: o.spesifikasi,
  satuan: o.satuan,
  kodeSub: o.kodeSub,
  namaSub: o.namaSub,
  price: priceOf({
    harga: +o.harga,
    atribusi: +(o.atribusi || 0),
    jumlah: +o.jumlah,
  }),
  bln: monthOf(o.tanggal),
});

// Tambah (delta > 0) atau kurangi (delta < 0) jumlah pengadaan di bulan terkait
export async function ubahPembelian(
  id: string,
  k: Kunci,
  delta: number,
): Promise<number> {
  const qtyCol = PEM.qty(k.bln);
  const hrgCol = PEM.hrg(k.bln);
  const totCol = hrgCol + 1;
  const rows = await bacaPembelian(id);
  const hit = cari(rows, k);

  // ---- Kurangi ----
  if (delta < 0) {
    const x = hit >= 0 ? rows[hit] : undefined;
    if (!x) throw new Error("Baris PEMBELIAN untuk data ini tidak ditemukan");
    const pr = PEM.first + hit;
    const sisa = num(x[qtyCol]) + delta;

    if (sisa > 1e-6) {
      await tulis(id, [
        { range: `PEMBELIAN!${L(qtyCol)}${pr}`, values: [[sisa]] },
      ]);
      return pr;
    }

    // Jumlah bulan ini habis: kosongkan jumlah, harga, total bulan itu
    const ranges = [`PEMBELIAN!${L(qtyCol)}${pr}:${L(totCol)}${pr}`];
    const masihAda =
      num(x[PEM.awalQty]) > 0 ||
      num(x[PEM.awalHrg]) > 0 ||
      Array.from({ length: 12 }, (_, m) => m).some(
        (m) =>
          m !== k.bln && (num(x[PEM.qty(m)]) > 0 || num(x[PEM.hrg(m)]) > 0),
      );
    // Kalau baris tidak punya isi lain, kosongkan juga identitasnya
    if (!masihAda)
      ranges.push(`PEMBELIAN!B${pr}:C${pr}`, `PEMBELIAN!E${pr}:G${pr}`);
    await kosongkan(id, ranges);
    return pr;
  }

  // ---- Tambah ----
  if (hit >= 0) {
    const pr = PEM.first + hit;
    await tulis(id, [
      {
        range: `PEMBELIAN!${L(qtyCol)}${pr}`,
        values: [[num(rows[hit]?.[qtyCol]) + delta]],
      },
      { range: `PEMBELIAN!${L(hrgCol)}${pr}`, values: [[k.price]] },
      {
        range: `PEMBELIAN!${L(totCol)}${pr}`,
        values: [[rumusKali(pr, qtyCol, hrgCol)]],
      },
    ]);
    return pr;
  }

  // Baris baru: identitas + H:AT dalam satu request (bulan lain dibiarkan kosong)
  const pr = barisBebas(rows);
  await tulis(id, [
    { range: `PEMBELIAN!B${pr}:C${pr}`, values: [[k.kodeRek, k.spesifikasi]] },
    {
      range: `PEMBELIAN!E${pr}:G${pr}`,
      values: [[k.satuan, k.kodeSub, k.namaSub]],
    },
    isiHAT(pr, {
      [qtyCol]: delta,
      [hrgCol]: k.price,
      [totCol]: rumusKali(pr, qtyCol, hrgCol),
    }),
  ]);
  return pr;
}

export async function urutkanPembelian(id: string) {
  const sheetId = await gid(id, "PEMBELIAN");
  await ubahStruktur(id, [
    {
      sortRange: {
        range: {
          sheetId,
          startRowIndex: PEM.first - 1,
          endRowIndex: PEM.last,
          startColumnIndex: 1, // B
          endColumnIndex: 48, // sampai AV (eksklusif), AY:BA tidak ikut
        },
        sortSpecs: [
          { dimensionIndex: 5, sortOrder: "ASCENDING" }, // F kode sub
          { dimensionIndex: 1, sortOrder: "ASCENDING" }, // B kode rekening
          { dimensionIndex: 2, sortOrder: "ASCENDING" }, // C spesifikasi
        ],
      },
    },
  ]);
}
