import { getBagianList } from "@/lib/registry";
import { getLra } from "@/lib/sheets";

export type RingkasanBagian = {
  id: string;
  nama: string;
  belumLra: number[]; // bulan yang sudah lewat tetapi LRA-nya belum diinput
  bulanSelisih: number[]; // bulan yang berselisih
  belumKeterangan: number; // baris selisih yang belum diberi keterangan
  error?: string;
};

let cache: { exp: number; v: RingkasanBagian[] } | null = null;

export async function ringkasanSemua(): Promise<RingkasanBagian[]> {
  if (cache && cache.exp > Date.now()) return cache.v;
  const hasil: RingkasanBagian[] = [];
  // 3 bagian sekaligus agar tidak menghabiskan kuota
  const daftarBagian = await getBagianList();
  for (let i = 0; i < daftarBagian.length; i += 3) {
    const kelompok = daftarBagian.slice(i, i + 3);
    const bagian = await Promise.all(
      kelompok.map(async (b): Promise<RingkasanBagian> => {
        try {
          const d = await getLra(b.sheetId);
          return {
            id: b.id,
            nama: b.nama,
            belumLra: d.bulan
              .filter((x) => x.bulan < d.bulanBerjalan && x.status === "belum")
              .map((x) => x.bulan),
            bulanSelisih: d.bulan
              .filter((x) => x.status === "selisih")
              .map((x) => x.bulan),
            belumKeterangan: d.bulan.reduce((a, x) => a + x.belumKeterangan, 0),
          };
        } catch (e) {
          return {
            id: b.id,
            nama: b.nama,
            belumLra: [],
            bulanSelisih: [],
            belumKeterangan: 0,
            error: e instanceof Error ? e.message : String(e),
          };
        }
      }),
    );
    hasil.push(...bagian);
  }
  cache = { exp: Date.now() + 120_000, v: hasil };
  return hasil;
}
