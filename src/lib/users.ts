import { get } from "./sheets";

export type Pengguna = {
  username: string;
  hash: string;
  nama: string;
  role: "admin" | "pengurus";
  bagian: string;
  aktif: boolean;
};
let cache: { at: number; rows: Pengguna[] } | null = null;

// Sheet "Pengguna" di spreadsheet registri: A username | B hash bcrypt | C nama | D peran | E id bagian | F aktif (Y/N)
export async function pengguna(): Promise<Pengguna[]> {
  if (cache && Date.now() - cache.at < 30_000) return cache.rows;
  const id = process.env.PENGGUNA_SHEET_ID;
  if (!id) throw new Error("PENGGUNA_SHEET_ID belum diisi");
  const r = await get(id, "Pengguna!A2:F500", "FORMATTED_VALUE");
  const rows = r
    .filter((x) => x[0] && x[1])
    .map((x) => ({
      username: String(x[0]).trim().toLowerCase(),
      hash: String(x[1]).trim(),
      nama: String(x[2] || ""),
      role:
        String(x[3] || "")
          .trim()
          .toLowerCase() === "admin"
          ? ("admin" as const)
          : ("pengurus" as const),
      bagian: String(x[4] || "").trim(),
      aktif:
        String(x[5] || "Y")
          .trim()
          .toUpperCase() !== "N",
    }));
  cache = { at: Date.now(), rows };
  return rows;
}
