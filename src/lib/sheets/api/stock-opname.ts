import { get } from "./client";
import { SO, SOD } from "./tata-letak";
import { norm, str } from "./util";
import type { Baris, Sel } from "@/type/sheetsType";
import type {
  BarisStockOpname,
  BarisStockOpnameDetail,
} from "@/type/stockOpnameType";

const teks = (v: Sel) => str(v).trim();

// Hanya sel yang benar-benar angka; teks header seperti "Jumlah" menjadi kosong, bukan 0
const angka = (v: Sel): number | null => {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)))
    return Number(v);
  return null;
};

const LABEL = new Set([
  "kode rekening",
  "nama barang",
  "satuan",
  "jumlah",
  "harga",
  "total",
  "kode sub kegiatan",
  "sub kegiatan",
  "nama sub kegiatan",
]);
const barisJudul = (x: Baris) => x.some((v) => LABEL.has(norm(v)));
// baris nomor kolom: (1) (2) (3) ...
const barisNomor = (x: Baris) => {
  const isi = x.map(teks).filter(Boolean);
  return isi.length > 0 && isi.every((s) => /^\(?\d{1,2}\)?$/.test(s));
};

// Indeks (0-based dari baris 1 sheet) baris data pertama.
// Header dicari lewat judul kolom C; kalau tidak ketemu, mulai dari baris cadangan.
// Baris judul/nomor kolom tepat di awal selalu dilewati.
function awalData(rows: Baris[], judulC: string, cadangan: number) {
  const h = rows.slice(0, 60).findIndex((x) => norm(x[0]) === judulC);
  let i = h >= 0 ? h + 1 : cadangan - 1;
  while (i < rows.length) {
    const x = rows[i] ?? [];
    if (!barisJudul(x) && !barisNomor(x)) break;
    i++;
  }
  return i;
}

export async function listStockOpname(id: string): Promise<BarisStockOpname[]> {
  const rows = await get(id, `'Stock Opname'!C1:H`);
  const awal = awalData(rows, "kode rekening", SO.first);
  const hasil: BarisStockOpname[] = [];
  rows.slice(awal).forEach((x, i) => {
    const kodeRek = teks(x[0]);
    const spesifikasi = teks(x[1]);
    const satuan = teks(x[2]);
    if (!kodeRek && !spesifikasi && !satuan) return; // baris kosong
    hasil.push({
      baris: awal + i + 1,
      kodeRek,
      spesifikasi,
      satuan,
      jumlah: angka(x[3]),
      harga: angka(x[4]),
      total: angka(x[5]),
    });
  });
  return hasil;
}

export async function listStockOpnameDetail(
  id: string,
): Promise<BarisStockOpnameDetail[]> {
  const rows = await get(id, `'Stock Opname Detail'!C1:J`);
  const awal = awalData(rows, "kode sub kegiatan", SOD.first);
  const hasil: BarisStockOpnameDetail[] = [];

  // Kalau kode/nama sub kegiatan hanya tertulis di baris pertama grup (atau sel digabung),
  // baris di bawahnya mewarisi nilai terakhir.
  let kodeSub = "";
  let namaSub = "";
  rows.slice(awal).forEach((x, i) => {
    const k = teks(x[0]);
    const n = teks(x[1]);
    if (k || n) {
      kodeSub = k;
      namaSub = n;
    }
    const spesifikasi = teks(x[3]);
    if (!spesifikasi) return; // judul grup, baris total, atau kosong
    hasil.push({
      baris: awal + i + 1,
      kodeSub,
      namaSub,
      kodeRek: teks(x[2]),
      spesifikasi,
      satuan: teks(x[4]),
      jumlah: angka(x[5]),
      harga: angka(x[6]),
      total: angka(x[7]),
    });
  });
  return hasil;
}
