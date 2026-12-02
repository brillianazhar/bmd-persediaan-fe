import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { listStok } from "@/lib/sheets";
import { galat, tolak } from "@/lib/http";

// GET /pengeluaran/stok            → stok semua barang
// GET /pengeluaran/stok?kecuali=7,8 → stok dengan pengeluaran di baris 7 dan 8 dikembalikan (untuk edit)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const c = await resolveBagian(url.searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const kecuali = (url.searchParams.get("kecuali") ?? "")
      .split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
    return NextResponse.json(await listStok(c.b.sheetId, kecuali));
  } catch (e) {
    return galat(e);
  }
}
