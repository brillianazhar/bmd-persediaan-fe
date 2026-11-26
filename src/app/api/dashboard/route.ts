import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { dashboard } from "@/lib/sheets";

const pesan = (e: unknown) => (e instanceof Error ? e.message : String(e));

const gagal = (e: unknown) => {
  const msg = pesan(e);
  return NextResponse.json(
    { error: msg },
    { status: msg.includes("sudah berubah") ? 409 : 400 },
  );
};

export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c)
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  try {
    return NextResponse.json(await dashboard(c.b.sheetId));
  } catch (e) {
    return NextResponse.json({ error: pesan(e) }, { status: 500 });
  }
}
