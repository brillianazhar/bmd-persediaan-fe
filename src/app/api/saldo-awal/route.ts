import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import {
  // listSaldoAwal,
  addSaldoAwal,
  editSaldoAwal,
  deleteSaldoAwal,
  serial,
} from "@/lib/sheets";
import { gagal, galat, tolak } from "@/lib/http";
import { SaldoAwal } from "@/type/sheetsType";

const ref = (b: { baris?: unknown; sidik?: unknown }) => {
  if (!Number.isInteger(b.baris) || typeof b.sidik !== "string" || !b.sidik)
    throw new Error("Baris dan sidik wajib diisi");
  return { baris: b.baris as number, sidik: b.sidik };
};

// export async function GET(req: Request) {
//   const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
//   if (!c) return tolak();
//   try {
//     return NextResponse.json(await listSaldoAwal(c.b.sheetId));
//   } catch (e) {
//     return galat(e);
//   }
// }

export async function POST(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as SaldoAwal;
    return NextResponse.json(
      await serial(c.b.sheetId, () => addSaldoAwal(c.b.sheetId, body)),
    );
  } catch (e) {
    return gagal(e);
  }
}

// Body: { baris, sidik, data: SaldoAwal }
export async function PUT(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as {
      baris?: unknown;
      sidik?: unknown;
      data?: SaldoAwal;
    };
    const { baris, sidik } = ref(body);
    const data = body.data;
    if (!data) throw new Error("Data baru wajib diisi");
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        editSaldoAwal(c.b.sheetId, baris, sidik, data),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}

// Body: { baris, sidik }
export async function DELETE(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as { baris?: unknown; sidik?: unknown };
    const { baris, sidik } = ref(body);
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        deleteSaldoAwal(c.b.sheetId, baris, sidik),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}
