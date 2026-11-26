import { getMany } from "./client";
import { str } from "./util";

const TTL = 2 * 60_000;
const ok_ = new Map<string, number>();

// Pastikan struktur spreadsheet sesuai template sebelum menulis
export async function validate(id: string) {
  if ((ok_.get(id) ?? 0) > Date.now()) return;
  const [p = [], k = [], l = []] = await getMany(id, [
    "PEMBELIAN!F4:G4", // F = Kode Sub, G = Nama Sub
    "PENGELUARAN!G5:H5", // G = Kode Sub, H = Nama Sub
    "'Lap Pengadaan'!B12:D12",
  ]);
  const ok =
    str(p[0]?.[0]) === "Kode Sub Kegiatan" &&
    str(p[0]?.[1]) === "Nama Sub Kegiatan" &&
    str(k[0]?.[0]) === "Kode Sub Kegiatan" &&
    str(k[0]?.[1]) === "Nama Sub Kegiatan" &&
    str(l[0]?.[0]) === "Penggolongan dan Kodefikasi Barang";
  if (!ok)
    throw new Error(
      "Struktur spreadsheet tidak sesuai template (kolom Sub Kegiatan belum ada atau header bergeser)",
    );
  ok_.set(id, Date.now() + TTL);
}
