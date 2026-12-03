import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import {
  listPengeluaran,
  addPengeluaran,
  serial,
  editPengeluaran,
  deletePengeluaran,
} from "@/lib/sheets";
import { gagal, galat, tolak } from "@/lib/http";
import { InputPengeluaran } from "@/type/pengeluaranType";

const ref = (b: { baris?: unknown; sidik?: unknown }) => {
  if (!Number.isInteger(b.baris) || typeof b.sidik !== "string" || !b.sidik)
    throw new Error("Baris dan sidik wajib diisi");
  return { baris: b.baris as number, sidik: b.sidik };
};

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

// Body: { baris, sidik, bulan: number[12] }
export async function PUT(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as {
      baris?: unknown;
      sidik?: unknown;
      bulan?: unknown;
    };
    const { baris, sidik } = ref(body);
    const bulan = Array.isArray(body.bulan) ? body.bulan.map(Number) : [];
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        editPengeluaran(c.b.sheetId, baris, sidik, bulan),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}

export async function DELETE(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as { baris?: unknown; sidik?: unknown };
    const { baris, sidik } = ref(body);
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        deletePengeluaran(c.b.sheetId, baris, sidik),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}
