import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { listStockOpnameDetail } from "@/lib/sheets";
import { galat, tolak } from "@/lib/http";

export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    return NextResponse.json(await listStockOpnameDetail(c.b.sheetId));
  } catch (e) {
    return galat(e);
  }
}
