import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { getRekapEksternal, hapusCacheRekapEksternal } from "@/lib/rekap-data";
import { galat, larang, tolak } from "@/lib/http";
import type { KunciSheetRekap } from "@/type/rekapDataType";

const VALID: KunciSheetRekap[] = ["setda", "ass1", "ass2", "ass3"];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const c = await resolveBagian(url.searchParams.get("bagian"));
  if (!c) return tolak();
  if (c.role !== "admin") return larang();
  try {
    const sheet = url.searchParams.get("sheet") as KunciSheetRekap | null;
    if (!sheet || !VALID.includes(sheet))
      return NextResponse.json(
        { error: "Parameter sheet tidak valid" },
        { status: 400 },
      );
    return NextResponse.json(await getRekapEksternal(sheet));
  } catch (e) {
    return galat(e);
  }
}

export async function POST(req: Request) {
  // Muat ulang cache
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  if (c.role !== "admin") return larang();
  hapusCacheRekapEksternal();
  return NextResponse.json({ ok: true });
}
