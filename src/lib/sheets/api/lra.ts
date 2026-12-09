import { get, kosongkan, statusDari, tulis, ubahStruktur } from "./client";
import { bacaLap, daftarLap, type LapRow } from "./lap-pengadaan";
import { master } from "./master";
import { L, ada, num, str } from "./util";
import type { Baris, Master, Sel } from "@/type/sheetsType";
import type {
  BarisDraftLra,
  BarisLra,
  DataLra,
  DraftLra,
  InputKeterangan,
  InputLraBaris,
  TriwulanLra,
} from "@/type/lraType";

const SHEET_LRA = "LRA";
const HEADER_LRA = [
  "Triwulan",
  "Kode Rekening",
  "Nilai LRA",
  "Diinput oleh",
  "Waktu",
];
const SHEET_KET = "LRA Keterangan";
const HEADER_KET = [
  "Triwulan",
  "Kode Rekening",
  "Selisih saat diisi",
  "Keterangan",
  "Diisi oleh",
  "Waktu",
];

const TOLERANSI = 0.5;

const r2 = (v: number) => Math.round(v * 100) / 100;
const teks = (v: Sel) => str(v).trim();
const kosongBaris = (x: Baris) => !x.some((v) => ada(v));
const TGL = /^\d{4}-\d{2}-\d{2}$/;

// Q1=Jan-Mar, Q2=Apr-Jun, Q3=Jul-Sep, Q4=Okt-Des
const triwulanDariBulan = (bulan: number) => Math.ceil(bulan / 3);

const waktuSekarang = () =>
  `${new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date())} WIB`;

const triwulanBerjalan = () =>
  triwulanDariBulan(
    Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        month: "numeric",
      }).format(new Date()),
    ),
  );

const nilaiPengadaan = (o: LapRow) =>
  o.nilai > 0 ? o.nilai : o.jumlah * o.harga + o.atribusi;

async function bacaTabel(
  id: string,
  nama: string,
  kolom: string,
): Promise<Baris[]> {
  return get(id, `'${nama}'!A2:${kolom}`).catch((e: unknown) => {
    if (statusDari(e) === 400) return [] as Baris[]; // sheet belum dibuat
    throw e;
  });
}

async function pastikanSheet(id: string, nama: string, header: string[]) {
  try {
    await get(id, `'${nama}'!A1:A1`);
    return;
  } catch (e) {
    if (statusDari(e) !== 400) throw e;
  }
  await ubahStruktur(id, [{ addSheet: { properties: { title: nama } } }]);
  await tulis(id, [
    { range: `'${nama}'!A1:${L(header.length - 1)}1`, values: [header] },
  ]);
}

// Nilai pengadaan per kode rekening, per BULAN (0-based: 0=Jan .. 11=Des)
function perRekBulanan(lap: LapRow[]): Map<string, number[]> {
  const peta = new Map<string, number[]>();
  lap.forEach((o) => {
    if (!TGL.test(o.tanggal)) return;
    const rek = teks(o.kodeRek);
    if (!rek) return;
    const b = Number(o.tanggal.slice(5, 7)) - 1;
    const arr = peta.get(rek) ?? Array(12).fill(0);
    arr[b] = (arr[b] ?? 0) + nilaiPengadaan(o);
    peta.set(rek, arr);
  });
  return peta;
}

function bangunLra(
  lap: LapRow[],
  lraRows: Baris[],
  ketRows: Baris[],
  m: Master,
): DataLra {
  const uraian = new Map(m.rekening.map((r) => [r.kode, r.uraian]));
  const pengBulanan = perRekBulanan(lap);

  // Nilai LRA mentah per rek, per triwulan (index 0..3)
  const lraTriwulan = new Map<string, number[]>();
  const diinput = new Map<number, string>(); // triwulan -> diinput oleh
  lraRows.forEach((x) => {
    const t = Math.round(num(x[0]));
    if (t < 1 || t > 4) return;
    if (!diinput.has(t)) diinput.set(t, teks(x[3]));
    const rek = teks(x[1]);
    if (!rek) return; // penanda "LRA nihil"
    const arr = lraTriwulan.get(rek) ?? Array(4).fill(0);
    arr[t - 1] = (arr[t - 1] ?? 0) + num(x[2]);
    lraTriwulan.set(rek, arr);
  });

  const ket = new Map<
    string,
    { keterangan: string; tercatat: number | null; oleh: string; waktu: string }
  >();
  ketRows.forEach((x) => {
    const t = Math.round(num(x[0]));
    const isi = teks(x[3]);
    if (t < 1 || t > 4 || !isi) return;
    ket.set(`${t}|${teks(x[1])}`, {
      keterangan: isi,
      tercatat: ada(x[2]) ? num(x[2]) : null,
      oleh: teks(x[4]),
      waktu: teks(x[5]),
    });
  });

  const semuaRek = new Set<string>([
    ...pengBulanan.keys(),
    ...lraTriwulan.keys(),
  ]);
  const triwulan: TriwulanLra[] = [];

  for (let t = 1; t <= 4; t++) {
    const sudah = diinput.has(t);
    const bulanAkhir = t * 3; // kumulatif s.d. bulan ke-(t*3)

    const totalPengThisQ = r2(
      Array.from(pengBulanan.values()).reduce(
        (a, arr) =>
          a + arr.slice((t - 1) * 3, t * 3).reduce((x, y) => x + y, 0),
        0,
      ),
    );

    if (!sudah) {
      triwulan.push({
        triwulan: t,
        status: "belum",
        diinputOleh: "",
        totalLra: 0,
        totalPengadaan: totalPengThisQ,
        selisih: 0,
        jumlahSelisih: 0,
        belumKeterangan: 0,
        baris: [],
      });
      continue;
    }

    const baris: BarisLra[] = Array.from(semuaRek)
      .map((rek) => {
        const bln = pengBulanan.get(rek) ?? Array(12).fill(0);
        const lraArr = lraTriwulan.get(rek) ?? Array(4).fill(0);
        const pengadaanThisQ = r2(
          bln.slice((t - 1) * 3, t * 3).reduce((a, b) => a + b, 0),
        );
        const pengadaanKum = r2(
          bln.slice(0, bulanAkhir).reduce((a, b) => a + b, 0),
        );
        const lraThisQ = r2(lraArr[t - 1] ?? 0);
        const lraKum = r2(lraArr.slice(0, t).reduce((a, b) => a + b, 0));
        const selisih = r2(lraKum - pengadaanKum);
        const berselisih = Math.abs(selisih) >= TOLERANSI;
        const kt = berselisih ? ket.get(`${t}|${rek}`) : undefined;
        return {
          kodeRek: rek,
          uraian: uraian.get(rek) ?? "",
          lra: lraThisQ,
          pengadaan: pengadaanThisQ,
          lraKumulatif: lraKum,
          pengadaanKumulatif: pengadaanKum,
          selisih,
          keterangan: kt?.keterangan ?? "",
          selisihTercatat: kt?.tercatat ?? null,
          perluTinjau:
            !!kt &&
            kt.tercatat !== null &&
            Math.abs(kt.tercatat - selisih) >= TOLERANSI,
          oleh: kt?.oleh ?? "",
          waktu: kt?.waktu ?? "",
        };
      })
      .filter((r) => r.lraKumulatif !== 0 || r.pengadaanKumulatif !== 0)
      .sort((a, c) => a.kodeRek.localeCompare(c.kodeRek));

    const beda = baris.filter((r) => Math.abs(r.selisih) >= TOLERANSI);
    const totalLra = r2(baris.reduce((a, r) => a + r.lraKumulatif, 0));
    const totalPengadaan = r2(
      baris.reduce((a, r) => a + r.pengadaanKumulatif, 0),
    );
    triwulan.push({
      triwulan: t,
      status: beda.length ? "selisih" : "sama",
      diinputOleh: diinput.get(t) ?? "",
      totalLra,
      totalPengadaan,
      selisih: r2(totalLra - totalPengadaan),
      jumlahSelisih: beda.length,
      belumKeterangan: beda.filter((r) => !r.keterangan || r.perluTinjau)
        .length,
      baris,
    });
  }
  return { triwulan, triwulanBerjalan: triwulanBerjalan() };
}

async function bacaSemua(id: string) {
  const [lap, lraRows, ketRows, m] = await Promise.all([
    bacaLap(id),
    bacaTabel(id, SHEET_LRA, "E"),
    bacaTabel(id, SHEET_KET, "F"),
    master(id),
  ]);
  return { lap: daftarLap(lap), lraRows, ketRows, m };
}

// ===== Baca (user dan admin): perbandingan 4 triwulan, kumulatif =====
export async function getLra(id: string): Promise<DataLra> {
  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  return bangunLra(lap, lraRows, ketRows, m);
}

// ===== Admin: data untuk layar input/edit LRA satu triwulan (nilai per-triwulan, bukan kumulatif) =====
export async function getDraftLra(
  id: string,
  triwulan: number,
): Promise<DraftLra> {
  if (!Number.isInteger(triwulan) || triwulan < 1 || triwulan > 4)
    throw new Error("Triwulan tidak valid");
  const [lap, lraRows, m] = await Promise.all([
    bacaLap(id).then(daftarLap),
    bacaTabel(id, SHEET_LRA, "E"),
    master(id),
  ]);
  const uraian = new Map(m.rekening.map((r) => [r.kode, r.uraian]));
  const pengBulanan = perRekBulanan(lap);

  const lra = new Map<string, number>();
  let sudahDiinput = false;
  let diinputOleh = "";
  lraRows.forEach((x) => {
    const t = Math.round(num(x[0]));
    if (t !== triwulan) return;
    sudahDiinput = true;
    if (!diinputOleh) diinputOleh = teks(x[3]);
    const rek = teks(x[1]);
    if (!rek) return; // penanda LRA nihil
    lra.set(rek, r2((lra.get(rek) ?? 0) + num(x[2])));
  });

  const semua = new Set<string>();
  const awal = (triwulan - 1) * 3;
  pengBulanan.forEach((arr, rek) => {
    if (arr.slice(awal, awal + 3).some((v) => v !== 0)) semua.add(rek);
  });
  lra.forEach((_, rek) => semua.add(rek));

  const baris: BarisDraftLra[] = Array.from(semua)
    .map((rek) => ({
      kodeRek: rek,
      uraian: uraian.get(rek) ?? "",
      pengadaan: r2(
        (pengBulanan.get(rek) ?? Array(12).fill(0))
          .slice(awal, awal + 3)
          .reduce((a, b) => a + b, 0),
      ),
      lra: lra.get(rek) ?? 0,
    }))
    .sort((a, c) => a.kodeRek.localeCompare(c.kodeRek));

  return {
    triwulan,
    sudahDiinput,
    diinputOleh,
    baris,
    daftarRekening: m.rekening,
  };
}

// ===== Admin: simpan (ganti seluruh) LRA satu triwulan. Daftar kosong = "LRA nihil". =====
export async function setLra(
  id: string,
  oleh: string,
  triwulan: number,
  baris: InputLraBaris[],
) {
  if (!Number.isInteger(triwulan) || triwulan < 1 || triwulan > 4)
    throw new Error("Triwulan tidak valid");
  const m = await master(id);

  const gab = new Map<string, number>();
  for (const r of baris ?? []) {
    const rek = teks(r.kodeRek);
    const nilai = Number(r.nilai);
    if (!m.rekening.some((x) => x.kode === rek))
      throw new Error(`Kode rekening "${rek}" tidak valid`);
    if (!Number.isFinite(nilai)) throw new Error("Nilai LRA tidak valid");
    gab.set(rek, r2((gab.get(rek) ?? 0) + nilai));
  }

  await pastikanSheet(id, SHEET_LRA, HEADER_LRA);
  const waktu = waktuSekarang();
  const baru: Sel[][] = gab.size
    ? Array.from(gab.entries()).map(([rek, nilai]) => [
        triwulan,
        rek,
        nilai,
        oleh,
        waktu,
      ])
    : [[triwulan, "", 0, oleh, waktu]];

  const lama = await bacaTabel(id, SHEET_LRA, "E");
  const lain = lama
    .filter((x) => !kosongBaris(x) && Math.round(num(x[0])) !== triwulan)
    .map((x) => Array.from({ length: 5 }, (_, i) => x[i] ?? ""));
  const semua = [...lain, ...baru].sort(
    (a, b) => num(a[0]) - num(b[0]) || str(a[1]).localeCompare(str(b[1])),
  );

  await kosongkan(id, [`'${SHEET_LRA}'!A2:E`]);
  await tulis(id, [
    { range: `'${SHEET_LRA}'!A2:E${semua.length + 1}`, values: semua },
  ]);
  return { triwulan, jumlah: gab.size };
}

// ===== Isi/ubah/hapus keterangan satu baris selisih =====
export async function setKeterangan(
  id: string,
  oleh: string,
  input: InputKeterangan,
) {
  const triwulan = Number(input.triwulan);
  const rek = teks(input.kodeRek);
  const isi = str(input.keterangan).trim().slice(0, 1000);
  if (!Number.isInteger(triwulan) || triwulan < 1 || triwulan > 4)
    throw new Error("Triwulan tidak valid");

  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  const data = bangunLra(lap, lraRows, ketRows, m);
  const baris = data.triwulan[triwulan - 1]?.baris.find(
    (r) => r.kodeRek === rek,
  );
  if (!baris || Math.abs(baris.selisih) < TOLERANSI)
    throw new Error(
      "Baris ini tidak memiliki selisih, keterangan tidak diperlukan",
    );

  await pastikanSheet(id, SHEET_KET, HEADER_KET);
  const ada_ = ketRows.findIndex(
    (x) => Math.round(num(x[0])) === triwulan && teks(x[1]) === rek,
  );

  if (!isi) {
    if (ada_ >= 0) {
      const r = ada_ + 2;
      await kosongkan(id, [`'${SHEET_KET}'!A${r}:F${r}`]);
    }
    return { ok: true as const };
  }

  let idx = ada_;
  if (idx < 0) {
    idx = ketRows.findIndex(kosongBaris);
    if (idx < 0) idx = ketRows.length;
  }
  const r = idx + 2;
  await tulis(id, [
    {
      range: `'${SHEET_KET}'!A${r}:F${r}`,
      values: [[triwulan, rek, baris.selisih, isi, oleh, waktuSekarang()]],
    },
  ]);
  return { ok: true as const };
}
