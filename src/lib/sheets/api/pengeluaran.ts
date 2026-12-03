import { InputPengeluaran, StokBarangDetail } from "@/type/pengeluaranType";
import { get, getMany, gid, tulis, ubahStruktur, kosongkan } from "./client";
import { master } from "./master";
import { hargaAcuan, bacaPembelian, cari as cariPembelian } from "./pembelian";
import { KEL, KEL_RANGE, PEM, PEM_RANGE } from "./tata-letak";
import { L, ada, eq, norm, num, str } from "./util";
import { validate } from "./validate";
import type { Baris, Master, Sel, Update } from "@/type/sheetsType";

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

export type BarisPengeluaran = {
  baris: number;
  sidik: string;
  kodeRek: string;
  spesifikasi: string;
  satuan: string;
  harga: number;
  kodeSub: string;
  namaSub: string;
  bulan: { jumlah: number; total: number }[];
  totalJumlah: number;
};

export type StokBarang = {
  kodeRek: string;
  kodeSub: string;
  namaSub: string;
  spesifikasi: string;
  satuan: string;
  total: number;
  lapisan: { harga: number; sisa: number; asal: string }[];
};

type Lapis = {
  harga: number;
  urut: number; // -1 = saldo awal, 0..11 = bulan pembelian pertama, 99 = tidak diketahui
  asal: string;
  masukBulan: number[]; // 12, sudah termasuk saldo awal di indeks 0
  keluarBulan: number[]; // 12, dari PENGELUARAN yang sudah ada (di luar yang dikecualikan)
  barisPem: number;
};

const sidikPengeluaran = (x: Baris, baris: number) =>
  [baris, str(x[1]), str(x[2]), num(x[KEL.hrg]), str(x[6])]
    .concat(Array.from({ length: 12 }, (_, m) => num(x[KEL.qty(m)])))
    .join("|");

const kunciBarang = (
  rek: unknown,
  nama: unknown,
  kodeSub: unknown,
  namaSub: unknown,
  satuan: unknown,
) => [rek, nama, kodeSub, namaSub, satuan].map(norm).join("|");

export async function listPengeluaran(id: string): Promise<BarisPengeluaran[]> {
  const rows = await get(id, KEL_RANGE);
  const hasil: BarisPengeluaran[] = [];
  rows.forEach((x, i) => {
    if (!x[1]) return;
    const harga = num(x[KEL.hrg]);
    const bulan = Array.from({ length: 12 }, (_, m) => {
      const jumlah = num(x[KEL.qty(m)]);
      const kt = KEL.tot(m);
      return { jumlah, total: ada(x[kt]) ? num(x[kt]) : jumlah * harga };
    });
    const baris = KEL.first + i;
    hasil.push({
      baris,
      sidik: sidikPengeluaran(x, baris),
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

// Stok berlapis per harga, dengan rincian masuk/keluar PER BULAN (untuk validasi waktu).
// `kecuali` = nomor baris PENGELUARAN yang diabaikan (dianggap kembali ke stok) — dipakai saat edit.
function hitungLapisan(pem: Baris[], kel: Baris[], kecuali: number[] = []) {
  const lewati = new Set(kecuali);
  const kelompok = new Map<
    string,
    { info: Omit<StokBarang, "total" | "lapisan">; lapis: Lapis[] }
  >();

  pem.forEach((x, i) => {
    if (!x[1] || !x[2]) return;
    const harga = hargaAcuan(x);
    if (!(harga > 0)) return;

    const awal = num(x[PEM.awalQty]);
    const masukBulan = Array.from({ length: 12 }, (_, m) => num(x[PEM.qty(m)]));
    masukBulan[0] = (masukBulan[0] ?? 0) + awal; // saldo awal tersedia mulai Januari
    const totalMasuk = masukBulan.reduce((a, b) => a + b, 0);
    if (!(totalMasuk > 0)) return;

    const bulanPertama = Array.from({ length: 12 }, (_, m) => m).find(
      (m) => num(x[PEM.qty(m)]) > 0,
    );
    const urut = awal > 0 ? -1 : bulanPertama !== undefined ? bulanPertama : 99;
    const asal =
      awal > 0
        ? "saldo awal"
        : bulanPertama !== undefined
          ? `pembelian ${BULAN_LENGKAP[bulanPertama]}`
          : "";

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
    const sama = g.lapis.find((l) => eq(l.harga, harga));
    if (sama) {
      sama.masukBulan = sama.masukBulan.map((v, m) => v + (masukBulan[m] ?? 0));
      if (urut < sama.urut) {
        sama.urut = urut;
        sama.asal = asal;
      }
    } else {
      g.lapis.push({
        harga,
        urut,
        asal,
        masukBulan,
        keluarBulan: Array(12).fill(0),
        barisPem: PEM.first + i,
      });
    }
  });

  kel.forEach((x, i) => {
    if (lewati.has(KEL.first + i)) return;
    if (!x[1] || !x[2]) return;
    const g = kelompok.get(kunciBarang(x[1], x[2], x[6], x[7], x[4]));
    const l = g?.lapis.find((y) => eq(y.harga, num(x[KEL.hrg])));
    if (!l) return;
    for (let m = 0; m < 12; m++)
      l.keluarBulan[m] = (l.keluarBulan[m] ?? 0) + num(x[KEL.qty(m)]);
  });

  return Array.from(kelompok.entries()).map(([k, g]) => ({
    kunci: k,
    info: g.info,
    lapis: [...g.lapis].sort(
      (a, b) => a.urut - b.urut || a.barisPem - b.barisPem,
    ),
  }));
}

export async function listStok(id: string, kecuali: number[] = []) {
  const [pem = [], kel = []] = await getMany(id, [PEM_RANGE, KEL_RANGE]);
  return hitungLapisan(pem, kel, kecuali)
    .map(({ info, lapis }) => {
      const lapisan = lapis
        .map((l) => ({
          harga: l.harga,
          sisa: r6(
            Math.max(
              0,
              l.masukBulan.reduce((a, b) => a + b, 0) -
                l.keluarBulan.reduce((a, b) => a + b, 0),
            ),
          ),
          asal: l.asal,
          kapasitas: kapasitasLapis(l),
        }))
        .filter((l) => l.sisa > EPS);
      const kapasitas = Array.from({ length: 12 }, (_, b) =>
        r6(lapisan.reduce((a, l) => a + (l.kapasitas[b] ?? 0), 0)),
      );
      return {
        ...info,
        total: r6(lapisan.reduce((a, l) => a + l.sisa, 0)),
        kapasitas,
        lapisan,
      } satisfies StokBarangDetail;
    })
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

function saldoBerjalan(l: Lapis): number[] {
  const run: number[] = [];
  let acc = 0;
  for (let m = 0; m < 12; m++) {
    acc = r6(acc + (l.masukBulan[m] ?? 0) - (l.keluarBulan[m] ?? 0));
    run.push(acc);
  }
  return run;
}

// Batas per bulan untuk satu lapisan: saldo berjalan TERKECIL dari bulan itu sampai Desember
function kapasitasLapis(l: Lapis): number[] {
  const run = saldoBerjalan(l);
  const cap = Array<number>(12).fill(0);
  cap[11] = Math.max(0, run[11] ?? 0);
  for (let m = 10; m >= 0; m--)
    cap[m] = Math.max(0, Math.min(run[m] ?? 0, cap[m + 1] ?? 0));
  return cap;
}

// Batas aman per lapisan: untuk tiap bulan, saldo berjalan TERKECIL dari bulan itu sampai
// Desember, supaya pengeluaran bulan berikutnya yang sudah tercatat tetap terpenuhi.
function alokasiBulanan(lapis: Lapis[], butuh: number[], namaBarang: string) {
  const run = lapis.map((l) => saldoBerjalan(l));
  const cap = lapis.map((l) => kapasitasLapis(l));
  const sudah = lapis.map(() => 0);
  const hasil = lapis.map(() => Array.from({ length: 12 }, () => 0));

  for (let b = 0; b < 12; b++) {
    const total = butuh[b] ?? 0;
    if (total <= EPS) continue;

    const bisa = lapis.map((_, i) =>
      Math.max(0, r6((cap[i]?.[b] ?? 0) - (sudah[i] ?? 0))),
    );
    const tersedia = r6(bisa.reduce((a, v) => a + v, 0));
    if (total > tersedia + EPS) {
      const saldo = r6(
        lapis.reduce(
          (a, _, i) => a + Math.max(0, (run[i]?.[b] ?? 0) - (sudah[i] ?? 0)),
          0,
        ),
      );
      const catatan =
        saldo > tersedia + EPS
          ? ` (stok ${BULAN_LENGKAP[b]} ${saldo}, tetapi ${r6(saldo - tersedia)} dibutuhkan pengeluaran bulan berikutnya)`
          : "";
      throw new Error(
        `Stok ${namaBarang} pada bulan ${BULAN_LENGKAP[b]} hanya ${tersedia} yang bisa dikeluarkan, tidak cukup untuk pengeluaran ${total}${catatan}`,
      );
    }

    let perlu = total;
    for (let i = 0; i < lapis.length && perlu > EPS; i++) {
      const ambil = Math.min(bisa[i] ?? 0, perlu);
      if (ambil <= 0) continue;
      sudah[i] = r6((sudah[i] ?? 0) + ambil);
      perlu = r6(perlu - ambil);
      const baris = hasil[i];
      if (baris) baris[b] = r6((baris[b] ?? 0) + ambil);
    }
  }
  return hasil;
}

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
          startColumnIndex: 1,
          endColumnIndex: KEL.tot(11) + 1,
        },
        sortSpecs: [
          { dimensionIndex: 6, sortOrder: "ASCENDING" },
          { dimensionIndex: 1, sortOrder: "ASCENDING" },
          { dimensionIndex: 2, sortOrder: "ASCENDING" },
        ],
      },
    },
  ]);
}

function rumusKelKali(r: number, b: number) {
  return `=${L(KEL.qty(b))}${r}*${L(KEL.hrg)}${r}`;
}

// Tulis hasil alokasi FIFO ke PENGELUARAN. `set` true = timpa nilai bulan (dipakai edit),
// false = tambahkan ke nilai yang sudah ada (dipakai tambah baru).
async function tulisAlokasi(
  id: string,
  rows: Baris[],
  sh: { sub: { kode: string; nama: string } },
  p: { kodeRek: string; spesifikasi: string; satuan: string },
  lapis: Lapis[],
  alokasi: number[][],
  set: boolean,
) {
  const update: Update[] = [];
  const dipakai = new Set<number>();
  const disentuh: number[] = [];
  let terakhir = rows.map((x) => ada(x[1])).lastIndexOf(true);

  lapis.forEach((l, i) => {
    const tambah = alokasi[i] ?? [];
    if (!tambah.some((v) => v > 0)) return;
    const hit = rows.findIndex(
      (x) =>
        norm(x[1]) === norm(p.kodeRek) &&
        norm(x[2]) === norm(p.spesifikasi) &&
        norm(x[4]) === norm(p.satuan) &&
        norm(x[6]) === norm(sh.sub.kode) &&
        norm(x[7]) === norm(sh.sub.nama) &&
        eq(num(x[KEL.hrg]), l.harga),
    );
    if (hit >= 0) {
      const r = KEL.first + hit;
      const x = rows[hit] ?? [];
      tambah.forEach((v, b) => {
        if (v > 0)
          update.push({
            range: `PENGELUARAN!${L(KEL.qty(b))}${r}:${L(KEL.tot(b))}${r}`,
            values: [
              [set ? v : r6(num(x[KEL.qty(b)]) + v), rumusKelKali(r, b)],
            ],
          });
      });
      disentuh.push(r);
      return;
    }
    const idx = barisKosong(rows, dipakai);
    const r = KEL.first + idx;
    const blok: Sel[] = tambah.flatMap((v, b) =>
      v > 0 ? [v, rumusKelKali(r, b)] : ["", ""],
    );
    update.push(
      {
        range: `PENGELUARAN!B${r}:C${r}`,
        values: [[p.kodeRek, p.spesifikasi]],
      },
      {
        range: `PENGELUARAN!E${r}:H${r}`,
        values: [[p.satuan, l.harga, sh.sub.kode, sh.sub.nama]],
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
  const akhir =
    KEL.first + Math.max(terakhir, ...Array.from(dipakai, () => -1));
  await urutkanPengeluaran(id, akhir).catch((e) =>
    console.error("[urutkanPengeluaran]", e),
  );
  return disentuh;
}

export async function addPengeluaran(id: string, input: InputPengeluaran) {
  const [, m, pem = [], rows = []] = await Promise.all([
    validate(id),
    master(id),
    get(id, PEM_RANGE),
    get(id, KEL_RANGE),
  ]);
  const p: InputPengeluaran = {
    kodeRek: str(input.kodeRek),
    kodeSub: str(input.kodeSub),
    spesifikasi: str(input.spesifikasi).trim(),
    satuan: str(input.satuan).trim(),
    bulan: (input.bulan ?? []).map(Number),
  };
  const sub = cekPengeluaran(m, p);

  const kelompok = hitungLapisan(pem, rows).find(
    ({ info }) =>
      norm(info.kodeRek) === norm(p.kodeRek) &&
      norm(info.kodeSub) === norm(p.kodeSub) &&
      norm(info.namaSub) === norm(sub.nama) &&
      norm(info.spesifikasi) === norm(p.spesifikasi) &&
      norm(info.satuan) === norm(p.satuan),
  );
  if (!kelompok)
    throw new Error(
      `Stok ${p.spesifikasi} (${p.satuan}) tidak ada di PEMBELIAN untuk rekening dan sub kegiatan ini`,
    );

  const alokasi = alokasiBulanan(kelompok.lapis, p.bulan, p.spesifikasi);
  const disentuh = await tulisAlokasi(
    id,
    rows,
    { sub },
    p,
    kelompok.lapis,
    alokasi,
    false,
  );
  return { baris: disentuh };
}

// ===== EDIT (satu baris PENGELUARAN = satu kombinasi harga) =====
export async function editPengeluaran(
  id: string,
  baris: number,
  sidik: string,
  bulanBaru: number[],
) {
  if (!Number.isInteger(baris) || baris < KEL.first || baris > KEL.last)
    throw new Error("Baris di luar daftar pengeluaran");
  if (bulanBaru.length !== 12 || bulanBaru.some((v) => !(v >= 0)))
    throw new Error("Jumlah per bulan tidak valid");

  const [, pem = [], rows = []] = await Promise.all([
    validate(id),
    get(id, PEM_RANGE),
    get(id, KEL_RANGE),
  ]);
  const idx = baris - KEL.first;
  const x = rows[idx];
  if (!x || !x[1]) throw new Error("Baris pengeluaran tidak ditemukan");
  if (sidikPengeluaran(x, baris) !== sidik)
    throw new Error(
      "Data sudah berubah di spreadsheet, muat ulang daftar lalu coba lagi",
    );

  const p = {
    kodeRek: str(x[1]),
    spesifikasi: str(x[2]),
    satuan: str(x[4]),
    kodeSub: str(x[6]),
    namaSub: str(x[7]),
  };
  const harga = num(x[KEL.hrg]);

  // Hitung ulang stok TANPA baris ini, lalu validasi jumlah baru di lapisan harga yang sama
  const kelompok = hitungLapisan(pem, rows, [baris]).find(
    ({ info }) =>
      norm(info.kodeRek) === norm(p.kodeRek) &&
      norm(info.kodeSub) === norm(p.kodeSub) &&
      norm(info.namaSub) === norm(p.namaSub) &&
      norm(info.spesifikasi) === norm(p.spesifikasi) &&
      norm(info.satuan) === norm(p.satuan),
  );
  const lapis = kelompok?.lapis.find((l) => eq(l.harga, harga));
  if (!lapis)
    throw new Error(
      `Stok ${p.spesifikasi} dengan harga ini tidak ditemukan di PEMBELIAN`,
    );

  // Validasi bulanan hanya pada lapisan harga ini (bukan FIFO lintas harga lain)
  // Jumlah KUMULATIF bulanBaru sampai bulan m tidak boleh melebihi saldo berjalan
  // di bulan m (masuk - keluar lapisan ini, di luar baris yang sedang diedit)
  // Jumlah kumulatif tidak boleh melebihi batas lapisan ini di bulan yang sama
  const kap = kapasitasLapis(lapis);
  let cum = 0;
  for (let b = 0; b < 12; b++) {
    cum = r6(cum + (bulanBaru[b] ?? 0));
    if (cum > (kap[b] ?? 0) + EPS) {
      throw new Error(
        `Stok ${p.spesifikasi} pada bulan ${BULAN_LENGKAP[b]} hanya ${kap[b] ?? 0} yang bisa dikeluarkan sampai bulan itu, tidak cukup untuk pengeluaran ${cum}`,
      );
    }
  }

  const rumus = (r: number, b: number) => rumusKelKali(r, b);
  const blok: Sel[] = bulanBaru.flatMap((v, b) =>
    v > 0 ? [v, rumus(baris, b)] : ["", ""],
  );
  await tulis(id, [
    {
      range: `PENGELUARAN!${L(KEL.qty(0))}${baris}:${L(KEL.tot(11))}${baris}`,
      values: [blok],
    },
  ]);
  const akhir = rows.map((y) => ada(y[1])).lastIndexOf(true);
  await urutkanPengeluaran(id, KEL.first + akhir).catch((e) =>
    console.error("[urutkanPengeluaran]", e),
  );
  return { baris };
}

// ===== DELETE =====
export async function deletePengeluaran(
  id: string,
  baris: number,
  sidik: string,
) {
  if (!Number.isInteger(baris) || baris < KEL.first || baris > KEL.last)
    throw new Error("Baris di luar daftar pengeluaran");
  const [row = []] = await get(id, `PENGELUARAN!A${baris}:AJ${baris}`);
  if (!row[1]) throw new Error("Baris pengeluaran tidak ditemukan");
  if (sidikPengeluaran(row, baris) !== sidik)
    throw new Error(
      "Data sudah berubah di spreadsheet, muat ulang daftar lalu coba lagi",
    );

  await kosongkan(id, [
    `PENGELUARAN!B${baris}:C${baris}`,
    `PENGELUARAN!E${baris}:H${baris}`,
    `PENGELUARAN!${L(KEL.qty(0))}${baris}:${L(KEL.tot(11))}${baris}`,
  ]);
  return { dihapus: baris };
}
