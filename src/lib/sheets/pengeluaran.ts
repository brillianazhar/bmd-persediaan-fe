import { Baris, Master, Sel, Update } from "@/type/sheetsType";
import { get, getMany, gid, tulis, ubahStruktur } from "./client";
import { KEL, KEL_RANGE, PEM, PEM_RANGE } from "./tata-letak";
import { ada, eq, L, norm, num, str } from "./util";
import { InputPengeluaran } from "@/type/pengeluaranType";
import { validate } from "./validate";
import { master } from "./master";
import { hargaAcuan } from "./pembelian";

export type BarisPengeluaran = {
  baris: number; // baris di PENGELUARAN
  kodeRek: string; // B
  spesifikasi: string; // C (nama barang)
  satuan: string; // E
  harga: number; // F (harga satuan)
  kodeSub: string; // G
  namaSub: string; // H
  bulan: { jumlah: number; total: number }[]; // 12 bulan, Jan..Des
  totalJumlah: number; // AG
};

export async function listPengeluaran(id: string): Promise<BarisPengeluaran[]> {
  const rows = await get(id, KEL_RANGE);
  const hasil: BarisPengeluaran[] = [];

  rows.forEach((x, i) => {
    if (!x[1]) return; // baris tanpa kode rekening = kosong
    const harga = num(x[KEL.hrg]);

    // total per bulan dari sheet; kalau kosong, jumlah × harga satuan
    const bulan = Array.from({ length: 12 }, (_, m) => {
      const jumlah = num(x[KEL.qty(m)]);
      return {
        jumlah,
        total: ada(x[KEL.tot(m)]) ? num(x[KEL.tot(m)]) : jumlah * harga,
      };
    });

    hasil.push({
      baris: KEL.first + i,
      kodeRek: str(x[1]),
      spesifikasi: str(x[2]),
      satuan: str(x[4]),
      harga,
      kodeSub: str(x[6]),
      namaSub: str(x[7]),
      bulan,
      totalJumlah: ada(x[KEL.totalJml])
        ? num(x[KEL.totalJml])
        : bulan.reduce((a, b) => a + b.jumlah, 0),
    });
  });
  return hasil;
}

// Urutkan B..AF menurut kode sub kegiatan (G) > kode rekening (B) > nama barang (C).
// Kolom A (nomor) dan AG (jumlah pengeluaran) tidak ikut diurutkan.
export async function urutkanPengeluaran(id: string, akhir: number) {
  if (akhir <= KEL.first) return;
  const sheetId = await gid(id, "PENGELUARAN");
  await ubahStruktur(id, [
    {
      sortRange: {
        range: {
          sheetId,
          startRowIndex: KEL.first - 1,
          endRowIndex: akhir,
          startColumnIndex: 1, // B
          endColumnIndex: KEL.tot(11) + 1, // sampai AF
        },
        sortSpecs: [
          { dimensionIndex: 6, sortOrder: "ASCENDING" }, // G kode sub kegiatan
          { dimensionIndex: 1, sortOrder: "ASCENDING" }, // B kode rekening
          { dimensionIndex: 2, sortOrder: "ASCENDING" }, // C nama barang
        ],
      },
    },
  ]);
}

const BULAN_LENGKAP = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const EPS = 1e-9;
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;

export type StokBarang = {
  kodeRek: string;
  kodeSub: string;
  namaSub: string;
  spesifikasi: string;
  satuan: string;
  total: number; // stok semua harga digabung
  lapisan: { harga: number; sisa: number; asal: string }[]; // terlama dulu, hanya sisa > 0
};

type Lapis = {
  harga: number;
  masuk: number;
  keluar: number;
  urut: number; // -1 = saldo awal, 0..11 = bulan pembelian pertama
  baris: number;
  asal: string;
};

const kunciBarang = (
  rek: unknown,
  nama: unknown,
  kodeSub: unknown,
  namaSub: unknown,
  satuan: unknown,
) => [rek, nama, kodeSub, namaSub, satuan].map(norm).join("|");

// Stok per barang, per harga. `kecuali` = nomor baris PENGELUARAN yang pengeluarannya
// diabaikan (dianggap kembali ke stok). Dipakai nanti untuk edit.
export function hitungStok(
  pem: Baris[],
  kel: Baris[],
  kecuali: number[] = [],
): StokBarang[] {
  const lewati = new Set(kecuali);
  const kelompok = new Map<
    string,
    { info: Omit<StokBarang, "total" | "lapisan">; lapis: Lapis[] }
  >();

  // 1) Masuk: saldo awal + pembelian Jan..Des, digabung per harga
  pem.forEach((x, i) => {
    if (!x[1] || !x[2]) return;
    const harga = hargaAcuan(x);
    if (!(harga > 0)) return;

    const awal = num(x[PEM.awalQty]);
    let masuk = awal;
    let bulanPertama = -1;
    for (let m = 0; m < 12; m++) {
      const q = num(x[PEM.qty(m)]);
      masuk += q;
      if (q > 0 && bulanPertama < 0) bulanPertama = m;
    }
    if (!(masuk > 0)) return;

    const k = kunciBarang(x[1], x[2], x[5], x[6], x[4]);
    let g = kelompok.get(k);
    if (!g) {
      g = {
        info: {
          kodeRek: str(x[1]),
          kodeSub: str(x[5]),
          namaSub: str(x[6]),
          spesifikasi: str(x[2]).trim(),
          satuan: str(x[4]).trim(),
        },
        lapis: [],
      };
      kelompok.set(k, g);
    }

    const urut = awal > 0 ? -1 : bulanPertama >= 0 ? bulanPertama : 99;
    const asal =
      awal > 0
        ? "saldo awal"
        : bulanPertama >= 0
          ? `pembelian ${BULAN_LENGKAP[bulanPertama]}`
          : "";
    const sama = g.lapis.find((l) => eq(l.harga, harga));
    if (sama) {
      sama.masuk += masuk;
      if (urut < sama.urut) {
        sama.urut = urut;
        sama.asal = asal;
      }
    } else {
      g.lapis.push({
        harga,
        masuk,
        keluar: 0,
        urut,
        baris: PEM.first + i,
        asal,
      });
    }
  });

  // 2) Keluar: semua pengeluaran dengan barang, satuan, dan harga yang sama
  kel.forEach((x, i) => {
    if (lewati.has(KEL.first + i)) return;
    if (!x[1] || !x[2]) return;
    const g = kelompok.get(kunciBarang(x[1], x[2], x[6], x[7], x[4]));
    const l = g?.lapis.find((y) => eq(y.harga, num(x[KEL.hrg])));
    if (!l) return;
    for (let m = 0; m < 12; m++) l.keluar += num(x[KEL.qty(m)]);
  });

  return Array.from(kelompok.values()).map(({ info, lapis }) => {
    const lapisan = [...lapis]
      .sort((a, b) => a.urut - b.urut || a.baris - b.baris)
      .map((l) => ({
        harga: l.harga,
        sisa: r6(Math.max(0, l.masuk - l.keluar)),
        asal: l.asal,
      }))
      .filter((l) => l.sisa > EPS);
    return {
      ...info,
      total: r6(lapisan.reduce((a, l) => a + l.sisa, 0)),
      lapisan,
    };
  });
}

// Barang yang masih punya stok, untuk pilihan di modal
export async function listStok(id: string, kecuali: number[] = []) {
  const [pem = [], kel = []] = await getMany(id, [PEM_RANGE, KEL_RANGE]);
  return hitungStok(pem, kel, kecuali)
    .filter((g) => g.total > 0)
    .sort((a, b) => a.spesifikasi.localeCompare(b.spesifikasi, "id"));
}

function cekPengeluaran(m: Master, p: InputPengeluaran) {
  const sub = m.sub.find((s) => s.kode === p.kodeSub);
  if (!sub) throw new Error("Sub Kegiatan tidak ada di daftar master");
  if (!m.rekening.some((r) => r.kode === p.kodeRek))
    throw new Error("Kode rekening tidak valid");
  if (!p.spesifikasi || !p.satuan) throw new Error("Data wajib belum lengkap");
  if (p.bulan.length !== 12 || p.bulan.some((v) => !(v >= 0)))
    throw new Error("Jumlah per bulan tidak valid");
  if (!p.bulan.some((v) => v > 0))
    throw new Error("Isi jumlah minimal pada satu bulan");
  return sub;
}

// Keluarkan dari harga terlama dulu, bulan demi bulan (Jan..Des).
// hasil[i][b] = jumlah yang diambil dari lapisan ke-i pada bulan b.
function alokasiFifo(g: StokBarang, bulan: number[]) {
  const sisa = g.lapisan.map((l) => l.sisa);
  const hasil = g.lapisan.map(() => Array.from({ length: 12 }, () => 0));
  bulan.forEach((q, b) => {
    let butuh = q;
    for (let i = 0; i < sisa.length && butuh > EPS; i++) {
      const ambil = Math.min(sisa[i] ?? 0, butuh);
      if (ambil <= 0) continue;
      sisa[i] = (sisa[i] ?? 0) - ambil;
      butuh -= ambil;
      const baris = hasil[i];
      if (baris) baris[b] = r6((baris[b] ?? 0) + ambil);
    }
  });
  return hasil;
}

// Baris kosong berikutnya di PENGELUARAN (indeks 0-based dari baris pertama)
function barisKosong(rows: Baris[], dipakai: Set<number>) {
  let i = rows.findIndex((x, j) => !ada(x[1]) && !dipakai.has(j));
  if (i < 0) {
    i = rows.length;
    while (dipakai.has(i)) i++;
  }
  if (i > KEL.last - KEL.first)
    throw new Error(`PENGELUARAN penuh (batas baris ${KEL.last})`);
  dipakai.add(i);
  return i;
}

export async function addPengeluaran(id: string, input: InputPengeluaran) {
  const [, m, [pem = [], rows = []]] = await Promise.all([
    validate(id),
    master(id),
    getMany(id, [PEM_RANGE, KEL_RANGE]),
  ]);
  const p: InputPengeluaran = {
    kodeRek: str(input.kodeRek),
    kodeSub: str(input.kodeSub),
    spesifikasi: str(input.spesifikasi).trim(),
    satuan: str(input.satuan).trim(),
    bulan: (input.bulan ?? []).map(Number),
  };
  const sub = cekPengeluaran(m, p);

  // Stok barang ini, semua harga digabung
  const g = hitungStok(pem, rows).find(
    (s) =>
      norm(s.kodeRek) === norm(p.kodeRek) &&
      norm(s.kodeSub) === norm(p.kodeSub) &&
      norm(s.namaSub) === norm(sub.nama) &&
      norm(s.spesifikasi) === norm(p.spesifikasi) &&
      norm(s.satuan) === norm(p.satuan),
  );
  const butuh = r6(p.bulan.reduce((a, v) => a + v, 0));
  if (!g || g.total <= 0)
    throw new Error(
      `Stok ${p.spesifikasi} (${p.satuan}) tidak ada di PEMBELIAN untuk rekening dan sub kegiatan ini`,
    );
  if (butuh > g.total + EPS)
    throw new Error(
      `Stok ${p.spesifikasi} hanya ${g.total} ${p.satuan}, tidak cukup untuk pengeluaran ${butuh} ${p.satuan}`,
    );

  const alokasi = alokasiFifo(g, p.bulan);
  const rumus = (r: number, b: number) =>
    `=${L(KEL.qty(b))}${r}*${L(KEL.hrg)}${r}`;

  const update: Update[] = [];
  const dipakai = new Set<number>();
  const disentuh: number[] = [];
  let terakhir = rows.map((x) => ada(x[1])).lastIndexOf(true);

  g.lapisan.forEach((l, i) => {
    const tambah = alokasi[i] ?? [];
    if (!tambah.some((v) => v > 0)) return;

    // Baris PENGELUARAN untuk harga ini: sudah ada atau baru
    const hit = rows.findIndex(
      (x) =>
        norm(x[1]) === norm(p.kodeRek) &&
        norm(x[2]) === norm(p.spesifikasi) &&
        norm(x[4]) === norm(p.satuan) &&
        norm(x[6]) === norm(p.kodeSub) &&
        norm(x[7]) === norm(sub.nama) &&
        eq(num(x[KEL.hrg]), l.harga),
    );

    if (hit >= 0) {
      // Tambahkan ke bulan yang terpakai; bulan lain tidak disentuh
      const r = KEL.first + hit;
      const x = rows[hit] ?? [];
      tambah.forEach((v, b) => {
        if (v > 0)
          update.push({
            range: `PENGELUARAN!${L(KEL.qty(b))}${r}:${L(KEL.tot(b))}${r}`,
            values: [[r6(num(x[KEL.qty(b)]) + v), rumus(r, b)]],
          });
      });
      disentuh.push(r);
      return;
    }

    // Baris baru; bulan yang tidak terpakai dibiarkan kosong
    const idx = barisKosong(rows, dipakai);
    const r = KEL.first + idx;
    const blok: Sel[] = tambah.flatMap((v, b) =>
      v > 0 ? [v, rumus(r, b)] : ["", ""],
    );
    update.push(
      {
        range: `PENGELUARAN!B${r}:C${r}`,
        values: [[p.kodeRek, p.spesifikasi]],
      },
      {
        range: `PENGELUARAN!E${r}:H${r}`,
        values: [[p.satuan, l.harga, sub.kode, sub.nama]],
      },
      {
        range: `PENGELUARAN!${L(KEL.qty(0))}${r}:${L(KEL.tot(11))}${r}`,
        values: [blok],
      },
    );
    disentuh.push(r);
    terakhir = Math.max(terakhir, idx);
  });

  await tulis(id, update);

  // Jaga urutan: kode sub > kode rekening > nama barang
  const akhir = KEL.first + Math.max(terakhir, ...Array.from(dipakai));
  await urutkanPengeluaran(id, akhir).catch((e) =>
    console.error("[urutkanPengeluaran]", e),
  );
  return { baris: disentuh };
}
