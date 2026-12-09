import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { getDraftLra } from "@/lib/sheets";
import { galat, larang, tolak } from "@/lib/http";

// Admin: data untuk layar kelola LRA satu bulan
export async function GET(req: Request) {
  const url = new URL(req.url);
  const c = await resolveBagian(url.searchParams.get("bagian"));
  if (!c) return tolak();
  if (c.role !== "admin") return larang();
  try {
    const triwulan = Number(url.searchParams.get("triwulan"));
    return NextResponse.json(await getDraftLra(c.b.sheetId, triwulan));
  } catch (e) {
    return galat(e);
  }
}
