import { Bagian } from "@/type/registryType";

import { get } from "@/lib/sheets";

const PENGGUNA_SHEET_ID = process.env.PENGGUNA_SHEET_ID;
const RANGE = "'Bagian'!A2:D";
const TTL = 10 * 60_000; // 10 menit — registry jarang berubah

let cache: { exp: number; v: Bagian[] } | null = null;

// Jaring pengaman sementara: kalau tab 'Bagian' belum ada/gagal dibaca,
// coba pakai BAGIAN_JSON lama. Hapus setelah migrasi dipastikan stabil.
function bagianDariEnvLama(): Bagian[] | null {
  const raw = process.env.BAGIAN_JSON;
  if (!raw) return null;
  try {
    const arr = JSON.parse(raw) as Bagian[];
    return Array.isArray(arr) && arr.length ? arr : null;
  } catch {
    return null;
  }
}

async function bacaRegistry(): Promise<Bagian[]> {
  if (!PENGGUNA_SHEET_ID)
    throw new Error("PENGGUNA_SHEET_ID belum diisi di environment");

  try {
    const rows = await get(PENGGUNA_SHEET_ID, RANGE);
    const hasil: Bagian[] = [];
    for (const r of rows) {
      const id = String(r[0] ?? "").trim();
      const nama = String(r[1] ?? "").trim();
      const sheetId = String(r[2] ?? "").trim();
      const aktifRaw = String(r[3] ?? "")
        .trim()
        .toLowerCase();
      const aktif = aktifRaw === "" || ["true", "1", "ya"].includes(aktifRaw);
      if (id && sheetId && aktif) hasil.push({ id, nama, sheetId });
    }
    if (hasil.length) return hasil;
  } catch (e) {
    console.error("[registry] gagal baca tab 'Bagian', coba fallback env", e);
  }

  const fallback = bagianDariEnvLama();
  if (fallback) return fallback;
  throw new Error(
    "Tab 'Bagian' kosong/gagal dibaca, dan BAGIAN_JSON tidak tersedia sebagai cadangan",
  );
}

export async function getBagianList(): Promise<Bagian[]> {
  if (cache && cache.exp > Date.now()) return cache.v;
  const v = await bacaRegistry();
  cache = { exp: Date.now() + TTL, v };
  return v;
}

export async function getBagianById(id: string): Promise<Bagian | null> {
  const semua = await getBagianList();
  return semua.find((b) => b.id === id) ?? null;
}

// Dipanggil tombol "Muat ulang daftar bagian" di halaman admin
export function hapusCacheRegistry() {
  cache = null;
}
