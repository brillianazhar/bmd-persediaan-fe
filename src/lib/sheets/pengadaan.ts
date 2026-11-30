import { tulis } from "./client";
import {
  akhirTerisi,
  bacaLap,
  daftarLap,
  dataLap,
  hapusBarisLap,
  mapLap,
  sisipBarisLap,
  urutkanLap,
  type LapData,
} from "./lap-pengadaan";
import { master } from "./master";
import { kunciDari, ubahPembelian, urutkanPembelian } from "./pembelian";
import { LAP_FIRST } from "./tata-letak";
import { TGL, eq, norm, str } from "./util";
import { validate } from "./validate";
import type { Master, Pengadaan } from "@/type/sheetsType";

export async function listPengadaan(id: string) {
  const [lap, m] = await Promise.all([bacaLap(id), master(id)]);
  // uraian belanja = nama kode rekening, diambil dari master (cache, tanpa baca tambahan)
  const uraian = new Map(m.rekening.map((r) => [r.kode, r.uraian]));
  return daftarLap(lap).map((o) => ({
    ...o,
    uraian: uraian.get(o.kodeRek) || o.uraian,
  }));
}

function cek(m: Master, p: Pengadaan) {
  const sub = m.sub.find((s) => s.kode === p.kodeSub);
  if (!sub) throw new Error("Sub Kegiatan tidak ada di daftar master");
  if (!m.rekening.some((r) => r.kode === p.kodeRek))
    throw new Error("Kode rekening tidak valid");
  if (
    !(p.jumlah > 0) ||
    !(p.harga > 0) ||
    !p.spesifikasi ||
    !TGL.test(p.tanggal)
  )
    throw new Error("Data wajib belum lengkap");
  return sub;
}

// Baris Lap Pengadaan + pengecekan sidik (data belum berubah)
function cekBaris(lap: LapData, baris: number, sidik: string) {
  if (!Number.isInteger(baris) || baris < LAP_FIRST || baris > lap.dataEnd)
    throw new Error("Baris di luar daftar pengadaan");
  const o = mapLap(lap.rows[baris - LAP_FIRST] ?? [], baris);
  if (!o.spesifikasi || o.sidik !== sidik)
    throw new Error(
      "Data sudah berubah di spreadsheet, muat ulang daftar lalu coba lagi",
    );
  if (!TGL.test(o.tanggal))
    throw new Error("Tanggal pada baris ini tidak valid");
  return o;
}

// ===== TAMBAH =====
export async function addPengadaan(id: string, p: Pengadaan) {
  const [, m, lap] = await Promise.all([validate(id), master(id), bacaLap(id)]);
  const sub = cek(m, p);

  // 1) Lap Pengadaan: isi baris kosong, atau sisipkan baris baru di atas bagian TTD
  const kosong = lap.rows.findIndex((x) => !str(x[2]));
  const r =
    kosong >= 0 ? LAP_FIRST + kosong : await sisipBarisLap(id, lap.dataEnd);
  await tulis(id, dataLap(r, p, sub));

  // 2) PEMBELIAN
  const pr = await ubahPembelian(
    id,
    kunciDari({ ...p, namaSub: sub.nama }),
    p.jumlah,
  );

  // 2b) Jaga urutan di PEMBELIAN
  await urutkanPembelian(id).catch((e) =>
    console.error("[urutkanPembelian]", e),
  );

  // 3) Jaga urutan tanggal di Lap Pengadaan
  await urutkanLap(id, Math.max(r, akhirTerisi(lap.rows))).catch((e) =>
    console.error("[urutkanLap]", e),
  );
  return { barisLap: r, barisPembelian: pr };
}

// ===== EDIT =====
export async function editPengadaan(
  id: string,
  baris: number,
  sidik: string,
  p: Pengadaan,
) {
  const [, m, lap] = await Promise.all([validate(id), master(id), bacaLap(id)]);
  const sub = cek(m, p);
  const o = cekBaris(lap, baris, sidik);

  const lama = kunciDari(o);
  const baru = kunciDari({ ...p, namaSub: sub.nama });
  const sama =
    norm(lama.kodeRek) === norm(baru.kodeRek) &&
    norm(lama.spesifikasi) === norm(baru.spesifikasi) &&
    norm(lama.kodeSub) === norm(baru.kodeSub) &&
    norm(lama.namaSub) === norm(baru.namaSub) &&
    eq(lama.price, baru.price) &&
    lama.bln === baru.bln &&
    eq(o.jumlah, p.jumlah);

  // PEMBELIAN hanya disentuh kalau ada yang berpengaruh ke rekap
  if (!sama) {
    await ubahPembelian(id, lama, -o.jumlah);
    try {
      await ubahPembelian(id, baru, p.jumlah);
    } catch (e) {
      await ubahPembelian(id, lama, +o.jumlah); // kembalikan seperti semula
      throw e;
    }
    await urutkanPembelian(id).catch((e) =>
      console.error("[urutkanPembelian]", e),
    );
  }

  await tulis(id, dataLap(baris, p, sub));
  if (o.tanggal !== p.tanggal)
    await urutkanLap(id, akhirTerisi(lap.rows)).catch((e) =>
      console.error("[urutkanLap]", e),
    );
  return { barisLap: baris };
}

// ===== DELETE =====
export async function deletePengadaan(
  id: string,
  baris: number,
  sidik: string,
  paksa = false, // true: tetap hapus walau baris PEMBELIAN-nya tidak ditemukan
) {
  const [, lap] = await Promise.all([validate(id), bacaLap(id)]);
  const o = cekBaris(lap, baris, sidik);

  // PEMBELIAN dulu; kalau gagal, Lap Pengadaan belum disentuh
  try {
    await ubahPembelian(id, kunciDari(o), -o.jumlah);
  } catch (e) {
    if (!paksa) throw e;
  }
  await hapusBarisLap(id, baris, lap.dataEnd);
  await urutkanPembelian(id).catch((e) =>
    console.error("[urutkanPembelian]", e),
  );
  return { dihapus: baris };
}
