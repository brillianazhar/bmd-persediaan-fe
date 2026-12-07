import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { setKeterangan, serial } from "@/lib/sheets";
import { gagal, tolak } from "@/lib/http";
import type { InputKeterangan } from "@/type/lraType";

// User dan admin. Body: { bulan, kodeSub, kodeRek, keterangan } (keterangan kosong = hapus)
export async function PUT(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const b = (await req.json()) as Partial<InputKeterangan>;
    const input: InputKeterangan = {
      bulan: Number(b.bulan),
      kodeSub: String(b.kodeSub ?? ""),
      kodeRek: String(b.kodeRek ?? ""),
      keterangan: String(b.keterangan ?? ""),
    };
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        setKeterangan(c.b.sheetId, c.username, input),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}
