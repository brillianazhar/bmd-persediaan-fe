import { get, kosongkan, statusDari, tulis, ubahStruktur } from "./client";
import { bacaLap, daftarLap, type LapRow } from "./lap-pengadaan";
import { master } from "./master";
import { L, ada, num, str } from "./util";
import type { Baris, Master, Sel } from "@/type/sheetsType";
import type {
  BarisLra,
  BulanLra,
  DataLra,
  InputKeterangan,
  InputLraBaris,
} from "@/type/lraType";

const SHEET_LRA = "LRA";
const HEADER_LRA = [
  "Bulan",
  "Kode Sub Kegiatan",
  "Kode Rekening",
  "Nilai LRA",
  "Diinput oleh",
  "Waktu",
];
const SHEET_KET = "LRA Keterangan";
const HEADER_KET = [
  "Bulan",
  "Kode Sub Kegiatan",
  "Kode Rekening",
  "Selisih saat diisi",
  "Keterangan",
  "Diisi oleh",
  "Waktu",
];

// Selisih di bawah ini dianggap sama (pembulatan)
const TOLERANSI = 0.5;

const r2 = (v: number) => Math.round(v * 100) / 100;
const teks = (v: Sel) => str(v).trim();
const kunci = (b: number, sub: string, rek: string) => `${b}|${sub}|${rek}`;
const bulanDari = (v: Sel) => Math.round(num(v));
const kosongBaris = (x: Baris) => !x.some((v) => ada(v));

// Teks, bukan tanggal: sufiks "WIB" mencegah Sheets mengubahnya jadi sel tanggal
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

// Pengadaan = nilai perolehan; kalau kolom K kosong, hitung dari harga x jumlah + atribusi
const nilaiPengadaan = (o: LapRow) =>
  o.nilai > 0 ? o.nilai : o.jumlah * o.harga + o.atribusi;

// Sheet belum dibuat (400) dianggap kosong
async function bacaTabel(
  id: string,
  nama: string,
  kolom: string,
): Promise<Baris[]> {
  return get(id, `'${nama}'!A2:${kolom}`).catch((e: unknown) => {
    if (statusDari(e) === 400) return [] as Baris[];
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

// Murni: gabungkan pengadaan, LRA, dan keterangan menjadi perbandingan 12 bulan
function bangunLra(
  lap: LapRow[],
  lraRows: Baris[],
  ketRows: Baris[],
  m: Master,
): DataLra {
  const namaSub = new Map(m.sub.map((s) => [s.kode, s.nama]));
  const uraian = new Map(m.rekening.map((r) => [r.kode, r.uraian]));

  type Isi = { b: number; sub: string; rek: string; nilai: number };

  const peng = new Map<string, Isi>();
  lap.forEach((o) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.tanggal)) return;
    const b = Number(o.tanggal.slice(5, 7));
    const sub = teks(o.kodeSub);
    const rek = teks(o.kodeRek);
    const k = kunci(b, sub, rek);
    const cur = peng.get(k);
    peng.set(k, {
      b,
      sub,
      rek,
      nilai: r2((cur?.nilai ?? 0) + nilaiPengadaan(o)),
    });
  });

  const lra = new Map<string, Isi>();
  const diinput = new Map<number, string>(); // bulan -> diinput oleh
  lraRows.forEach((x) => {
    const b = bulanDari(x[0]);
    if (b < 1 || b > 12) return;
    if (!diinput.has(b)) diinput.set(b, teks(x[4]));
    const sub = teks(x[1]);
    const rek = teks(x[2]);
    if (!rek) return; // baris penanda "LRA nihil"
    const k = kunci(b, sub, rek);
    const cur = lra.get(k);
    lra.set(k, { b, sub, rek, nilai: r2((cur?.nilai ?? 0) + num(x[3])) });
  });

  const ket = new Map<
    string,
    { keterangan: string; tercatat: number | null; oleh: string; waktu: string }
  >();
  ketRows.forEach((x) => {
    const b = bulanDari(x[0]);
    const isi = teks(x[4]);
    if (b < 1 || b > 12 || !isi) return;
    ket.set(kunci(b, teks(x[1]), teks(x[2])), {
      keterangan: isi,
      tercatat: ada(x[3]) ? num(x[3]) : null,
      oleh: teks(x[5]),
      waktu: teks(x[6]),
    });
  });

  const bulan: BulanLra[] = [];
  for (let b = 1; b <= 12; b++) {
    const sudahLra = diinput.has(b);
    const totalPeng = r2(
      Array.from(peng.values())
        .filter((p) => p.b === b)
        .reduce((a, p) => a + p.nilai, 0),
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
    peng.forEach((p, k) => p.b === b && semua.add(k));
    lra.forEach((l, k) => l.b === b && semua.add(k));

    const baris: BarisLra[] = Array.from(semua)
      .map((k) => {
        const p = peng.get(k);
        const l = lra.get(k);
        const sub = (p ?? l)?.sub ?? "";
        const rek = (p ?? l)?.rek ?? "";
        const lraV = l?.nilai ?? 0;
        const pengV = p?.nilai ?? 0;
        const selisih = r2(lraV - pengV);
        const berselisih = Math.abs(selisih) >= TOLERANSI;
        const kt = berselisih ? ket.get(k) : undefined;
        return {
          kodeSub: sub,
          namaSub: namaSub.get(sub) ?? "",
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
      .sort(
        (a, c) =>
          a.kodeSub.localeCompare(c.kodeSub) ||
          a.kodeRek.localeCompare(c.kodeRek),
      );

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
    bacaTabel(id, SHEET_LRA, "F"),
    bacaTabel(id, SHEET_KET, "G"),
    master(id),
  ]);
  return { lap: daftarLap(lap), lraRows, ketRows, m };
}

// ===== Baca (user dan admin) =====
export async function getLra(id: string): Promise<DataLra> {
  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  return bangunLra(lap, lraRows, ketRows, m);
}

// ===== Admin: isi/ganti LRA satu bulan. Daftar kosong = "LRA nihil". =====
export async function setLra(
  id: string,
  oleh: string,
  bulan: number,
  baris: InputLraBaris[],
) {
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12)
    throw new Error("Bulan tidak valid");
  const m = await master(id);

  const gab = new Map<string, InputLraBaris>();
  for (const r of baris ?? []) {
    const sub = teks(r.kodeSub);
    const rek = teks(r.kodeRek);
    const nilai = Number(r.nilai);
    if (!m.sub.some((s) => s.kode === sub))
      throw new Error(`Sub kegiatan "${sub}" tidak ada di daftar master`);
    if (!m.rekening.some((x) => x.kode === rek))
      throw new Error(`Kode rekening "${rek}" tidak valid`);
    if (!Number.isFinite(nilai)) throw new Error("Nilai LRA tidak valid");
    const k = `${sub}|${rek}`;
    gab.set(k, {
      kodeSub: sub,
      kodeRek: rek,
      nilai: r2((gab.get(k)?.nilai ?? 0) + nilai),
    });
  }

  await pastikanSheet(id, SHEET_LRA, HEADER_LRA);
  const waktu = waktuSekarang();
  const baru: Sel[][] = gab.size
    ? Array.from(gab.values()).map((r) => [
        bulan,
        r.kodeSub,
        r.kodeRek,
        r.nilai,
        oleh,
        waktu,
      ])
    : [[bulan, "", "", 0, oleh, waktu]]; // penanda LRA nihil

  const lama = await bacaTabel(id, SHEET_LRA, "F");
  const lain = lama
    .filter((x) => !kosongBaris(x) && bulanDari(x[0]) !== bulan)
    .map((x) => Array.from({ length: 6 }, (_, i) => x[i] ?? ""));
  const semua = [...lain, ...baru].sort(
    (a, b) =>
      num(a[0]) - num(b[0]) ||
      str(a[1]).localeCompare(str(b[1])) ||
      str(a[2]).localeCompare(str(b[2])),
  );

  await kosongkan(id, [`'${SHEET_LRA}'!A2:F`]);
  await tulis(id, [
    { range: `'${SHEET_LRA}'!A2:F${semua.length + 1}`, values: semua },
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
  const sub = teks(input.kodeSub);
  const rek = teks(input.kodeRek);
  const isi = str(input.keterangan).trim().slice(0, 1000);
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12)
    throw new Error("Bulan tidak valid");

  const { lap, lraRows, ketRows, m } = await bacaSemua(id);
  const data = bangunLra(lap, lraRows, ketRows, m);
  const baris = data.bulan[bulan - 1]?.baris.find(
    (r) => r.kodeSub === sub && r.kodeRek === rek,
  );
  if (!baris || Math.abs(baris.selisih) < TOLERANSI)
    throw new Error(
      "Baris ini tidak memiliki selisih, keterangan tidak diperlukan",
    );

  await pastikanSheet(id, SHEET_KET, HEADER_KET);
  const ada_ = ketRows.findIndex(
    (x) =>
      bulanDari(x[0]) === bulan && teks(x[1]) === sub && teks(x[2]) === rek,
  );

  if (!isi) {
    if (ada_ >= 0) {
      const r = ada_ + 2;
      await kosongkan(id, [`'${SHEET_KET}'!A${r}:G${r}`]);
    }
    return { ok: true as const };
  }

  let idx = ada_;
  if (idx < 0) {
    idx = ketRows.findIndex(kosongBaris); // pakai baris kosong dulu
    if (idx < 0) idx = ketRows.length;
  }
  const r = idx + 2;
  await tulis(id, [
    {
      range: `'${SHEET_KET}'!A${r}:G${r}`,
      values: [[bulan, sub, rek, baris.selisih, isi, oleh, waktuSekarang()]],
    },
  ]);
  return { ok: true as const };
}
