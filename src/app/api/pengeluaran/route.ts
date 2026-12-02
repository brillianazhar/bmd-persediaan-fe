import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { listPengeluaran, addPengeluaran, serial } from "@/lib/sheets";
import { gagal, galat, tolak } from "@/lib/http";
import { InputPengeluaran } from "@/type/pengeluaranType";

export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    return NextResponse.json(await listPengeluaran(c.b.sheetId));
  } catch (e) {
    return galat(e);
  }
}

export async function POST(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as InputPengeluaran;
    return NextResponse.json(
      await serial(c.b.sheetId, () => addPengeluaran(c.b.sheetId, body)),
    );
  } catch (e) {
    return gagal(e);
  }
}
