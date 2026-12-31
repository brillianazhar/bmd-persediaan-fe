import { get, getMany, statusDari } from "./client";
import { str } from "./util";
import type { Baris, Master } from "@/type/sheetsType";

const TTL = 60_000;

async function masterBaca(id: string): Promise<Master> {
  const [[nb = [], rek = []], sub] = await Promise.all([
    getMany(
      id,
      ["'NAMA BARANG'!D2:J1500", "'KODE REK'!B2:C100"],
      "FORMATTED_VALUE",
    ),
    get(id, "'Sub Kegiatan'!A2:B200", "FORMATTED_VALUE").catch((e: unknown) => {
      // Hanya "sheet belum ada" (400) yang dianggap kosong; kuota/jaringan tetap error
      if (statusDari(e) === 400) return [] as Baris[];
      throw e;
    }),
  ]);
  const codes = nb[0] ?? [];
  const barang: Master["barang"] = [];
  nb.slice(2).forEach((r) =>
    codes.forEach((c, j) => {
      if (r[j]) barang.push({ rek: str(c), nama: str(r[j]).trim() });
    }),
  );
  return {
    barang,
    rekening: rek.map((r) => ({ kode: str(r[0]), uraian: str(r[1]) })),
    sub: sub
      .filter((r) => r[0])
      .map((r) => ({ kode: str(r[0]), nama: str(r[1]) })),
  };
}

const cache = new Map<string, { exp: number; v: Master }>();

export async function master(id: string) {
  const c = cache.get(id);
  if (c && c.exp > Date.now()) return c.v;
  const v = await masterBaca(id);
  cache.set(id, { exp: Date.now() + TTL, v });
  return v;
}

// Panggil setelah master diubah dari aplikasi (misalnya tambah sub kegiatan)
export const hapusCacheMaster = (id: string) => cache.delete(id);
