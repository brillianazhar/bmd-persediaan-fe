import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { getLra, setLra, serial } from "@/lib/sheets";
import { gagal, galat, larang, tolak } from "@/lib/http";
import type { InputLraBaris } from "@/type/lraType";

// User dan admin: perbandingan 12 bulan untuk bagian yang aktif
export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    return NextResponse.json(await getLra(c.b.sheetId));
  } catch (e) {
    return galat(e);
  }
}

// Admin: isi/ganti LRA satu triwulan. Body: { triwulan, baris: [{ kodeRek, nilai }] }
// baris kosong = LRA nihil
export async function PUT(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  if (c.role !== "admin") return larang();
  try {
    const body = (await req.json()) as { triwulan?: unknown; baris?: unknown };
    const baris = Array.isArray(body.baris)
      ? (body.baris as InputLraBaris[])
      : [];
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        setLra(c.b.sheetId, c.username, Number(body.triwulan), baris),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}
