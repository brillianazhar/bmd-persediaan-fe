import { get, kosongkan, statusDari, tulis, ubahStruktur } from "./client";
import { bacaLap, daftarLap, type LapRow } from "./lap-pengadaan";
import { master } from "./master";
import { L, ada, num, str } from "./util";
import type { Baris, Master, Sel } from "@/type/sheetsType";
import type {
  BarisDraftLra,
  BarisLra,
  BulanLra,
  DataLra,
  DraftLra,
  InputKeterangan,
  InputLraBaris,
} from "@/type/lraType";

const SHEET_LRA = "LRA";
const HEADER_LRA = [
  "Bulan",
  "Kode Rekening",
  "Nilai LRA",
  "Diinput oleh",
  "Waktu",
];
const SHEET_KET = "LRA Keterangan";
const HEADER_KET = [
  "Bulan",
  "Kode Rekening",
  "Selisih saat diisi",
  "Keterangan",
  "Diisi oleh",
  "Waktu",
];

const TOLERANSI = 0.5;

const r2 = (v: number) => Math.round(v * 100) / 100;
const teks = (v: Sel) => str(v).trim();
const kunci = (b: number, rek: string) => `${b}|${rek}`;
const bulanDari = (v: Sel) => Math.round(num(v));
const kosongBaris = (x: Baris) => !x.some((v) => ada(v));

const waktuSekarang = () =>
  `${new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date())} WIB`;

const bulanBerjalan = () =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      month: "numeric",
    }).format(new Date()),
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

// Nilai pengadaan per kode rekening (semua sub kegiatan digabung), per bulan.
// Kunci peta: "<bulan>|<kodeRek>"
function kelompokPengadaan(lap: LapRow[]): Map<string, number> {
  const peta = new Map<string, number>();
  lap.forEach((o) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.tanggal)) return;
    const b = Number(o.tanggal.slice(5, 7));
    const rek = teks(o.kodeRek);
    if (!rek) return;
    const k = kunci(b, rek);
    peta.set(k, r2((peta.get(k) ?? 0) + nilaiPengadaan(o)));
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
  const peng = kelompokPengadaan(lap);

  const lra = new Map<string, number>();
  const diinput = new Map<number, string>(); // bulan -> diinput oleh
  lraRows.forEach((x) => {
    const b = bulanDari(x[0]);
    if (b < 1 || b > 12) return;
    if (!diinput.has(b)) diinput.set(b, teks(x[3]));
    const rek = teks(x[1]);
    if (!rek) return; // penanda "LRA nihil"
    const k = kunci(b, rek);
    lra.set(k, r2((lra.get(k) ?? 0) + num(x[2])));
  });

  const ket = new Map<
    string,
    { keterangan: string; tercatat: number | null; oleh: string; waktu: string }
  >();
  ketRows.forEach((x) => {
    const b = bulanDari(x[0]);
    const isi = teks(x[3]);
    if (b < 1 || b > 12 || !isi) return;
    ket.set(kunci(b, teks(x[1])), {
      keterangan: isi,
      tercatat: ada(x[2]) ? num(x[2]) : null,
      oleh: teks(x[4]),
      waktu: teks(x[5]),
    });
  });

  const bulan: BulanLra[] = [];
  for (let b = 1; b <= 12; b++) {
    const sudahLra = diinput.has(b);
    const totalPeng = r2(
      Array.from(peng.entries())
        .filter(([k]) => k.startsWith(`${b}|`))
        .reduce((a, [, v]) => a + v, 0),
    );

    if (!sudahLra) {
      bulan.push({
        bulan: b,
        status: "belum",
        diinputOleh: "",
        totalLra: 0,
        totalPengadaan: totalPeng,
        selisih: 0,
        jumlahSelisih: 0,
        belumKeterangan: 0,
        baris: [],
      });
      continue;
    }

    const semua = new Set<string>();
    peng.forEach(
      (_, k) => k.startsWith(`${b}|`) && semua.add(k.split("|")[1]!),
    );
    lra.forEach((_, k) => k.startsWith(`${b}|`) && semua.add(k.split("|")[1]!));

    const baris: BarisLra[] = Array.from(semua)
      .map((rek) => {
        const lraV = lra.get(kunci(b, rek)) ?? 0;
        const pengV = peng.get(kunci(b, rek)) ?? 0;
        const selisih = r2(lraV - pengV);
        const berselisih = Math.abs(selisih) >= TOLERANSI;
        const kt = berselisih ? ket.get(kunci(b, rek)) : undefined;
        return {
          kodeRek: rek,
          uraian: uraian.get(rek) ?? "",
          lra: lraV,
          pengadaan: pengV,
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
      .filter((r) => r.lra !== 0 || r.pengadaan !== 0)
      .sort((a, c) => a.kodeRek.localeCompare(c.kodeRek));

    const beda = baris.filter((r) => Math.abs(r.selisih) >= TOLERANSI);
    const totalLra = r2(baris.reduce((a, r) => a + r.lra, 0));
    bulan.push({
      bulan: b,
      status: beda.length ? "selisih" : "sama",
      diinputOleh: diinput.get(b) ?? "",
      totalLra,
      totalPengadaan: totalPeng,
      selisih: r2(totalLra - totalPeng),
      jumlahSelisih: beda.length,
      belumKeterangan: beda.filter((r) => !r.keterangan || r.perluTinjau)
        .length,
      baris,
    });
  }
  return { bulan, bulanBerjalan: bulanBerjalan() };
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

// ===== Baca (user dan admin): perbandingan 12 bulan =====
export async function getLra(id: string): Promise<DataLra> {
  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  return bangunLra(lap, lraRows, ketRows, m);
}

// ===== Admin: data untuk layar input/edit LRA satu bulan =====
export async function getDraftLra(
  id: string,
  bulan: number,
): Promise<DraftLra> {
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12)
    throw new Error("Bulan tidak valid");
  const [lap, lraRows, m] = await Promise.all([
    bacaLap(id).then(daftarLap),
    bacaTabel(id, SHEET_LRA, "E"),
    master(id),
  ]);
  const uraian = new Map(m.rekening.map((r) => [r.kode, r.uraian]));
  const peng = kelompokPengadaan(lap);

  const lra = new Map<string, number>();
  let sudahDiinput = false;
  let diinputOleh = "";
  lraRows.forEach((x) => {
    const b = bulanDari(x[0]);
    if (b !== bulan) return;
    sudahDiinput = true;
    if (!diinputOleh) diinputOleh = teks(x[3]);
    const rek = teks(x[1]);
    if (!rek) return; // penanda "LRA nihil"
    lra.set(rek, r2((lra.get(rek) ?? 0) + num(x[2])));
  });

  const semua = new Set<string>();
  peng.forEach(
    (_, k) => k.startsWith(`${bulan}|`) && semua.add(k.split("|")[1]!),
  );
  lra.forEach((_, rek) => semua.add(rek));

  const baris: BarisDraftLra[] = Array.from(semua)
    .map((rek) => ({
      kodeRek: rek,
      uraian: uraian.get(rek) ?? "",
      pengadaan: peng.get(kunci(bulan, rek)) ?? 0,
      lra: lra.get(rek) ?? 0,
    }))
    .sort((a, c) => a.kodeRek.localeCompare(c.kodeRek));

  return {
    bulan,
    sudahDiinput,
    diinputOleh,
    baris,
    daftarRekening: m.rekening,
  };
}

// ===== Admin: simpan (ganti seluruh) LRA satu bulan. Daftar kosong = "LRA nihil". =====
export async function setLra(
  id: string,
  oleh: string,
  bulan: number,
  baris: InputLraBaris[],
) {
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12)
    throw new Error("Bulan tidak valid");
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
        bulan,
        rek,
        nilai,
        oleh,
        waktu,
      ])
    : [[bulan, "", 0, oleh, waktu]]; // penanda LRA nihil

  const lama = await bacaTabel(id, SHEET_LRA, "E");
  const lain = lama
    .filter((x) => !kosongBaris(x) && bulanDari(x[0]) !== bulan)
    .map((x) => Array.from({ length: 5 }, (_, i) => x[i] ?? ""));
  const semua = [...lain, ...baru].sort(
    (a, b) => num(a[0]) - num(b[0]) || str(a[1]).localeCompare(str(b[1])),
  );

  await kosongkan(id, [`'${SHEET_LRA}'!A2:E`]);
  await tulis(id, [
    { range: `'${SHEET_LRA}'!A2:E${semua.length + 1}`, values: semua },
  ]);
  return { bulan, jumlah: gab.size };
}

// ===== Isi/ubah/hapus keterangan satu baris selisih =====
export async function setKeterangan(
  id: string,
  oleh: string,
  input: InputKeterangan,
) {
  const bulan = Number(input.bulan);
  const rek = teks(input.kodeRek);
  const isi = str(input.keterangan).trim().slice(0, 1000);
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12)
    throw new Error("Bulan tidak valid");

  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  const data = bangunLra(lap, lraRows, ketRows, m);
  const baris = data.bulan[bulan - 1]?.baris.find((r) => r.kodeRek === rek);
  if (!baris || Math.abs(baris.selisih) < TOLERANSI)
    throw new Error(
      "Baris ini tidak memiliki selisih, keterangan tidak diperlukan",
    );

  await pastikanSheet(id, SHEET_KET, HEADER_KET);
  const ada_ = ketRows.findIndex(
    (x) => bulanDari(x[0]) === bulan && teks(x[1]) === rek,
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
      values: [[bulan, rek, baris.selisih, isi, oleh, waktuSekarang()]],
    },
  ]);
  return { ok: true as const };
}
