import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import {
  listPengadaan,
  addPengadaan,
  editPengadaan,
  deletePengadaan,
  serial,
  type Pengadaan,
} from "@/lib/sheets";
import { gagal, galat, tolak } from "@/lib/http";

// Validasi baris + sidik dari body, hasilnya bertipe pasti
const ref = (b: { baris?: unknown; sidik?: unknown }) => {
  if (!Number.isInteger(b.baris) || typeof b.sidik !== "string" || !b.sidik)
    throw new Error("Baris dan sidik wajib diisi");
  return { baris: b.baris as number, sidik: b.sidik };
};

export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    return NextResponse.json(await listPengadaan(c.b.sheetId));
  } catch (e) {
    return galat(e);
  }
}

export async function POST(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as Pengadaan;
    return NextResponse.json(
      await serial(c.b.sheetId, () => addPengadaan(c.b.sheetId, body)),
    );
  } catch (e) {
    return gagal(e);
  }
}

// Body: { baris, sidik, data: Pengadaan }
export async function PUT(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as {
      baris?: unknown;
      sidik?: unknown;
      data?: Pengadaan;
    };
    const { baris, sidik } = ref(body);
    const data = body.data;
    if (!data) throw new Error("Data baru wajib diisi");
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        editPengadaan(c.b.sheetId, baris, sidik, data),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}

// Body: { baris, sidik, paksa? }
export async function DELETE(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const body = (await req.json()) as {
      baris?: unknown;
      sidik?: unknown;
      paksa?: unknown;
    };
    const { baris, sidik } = ref(body);
    return NextResponse.json(
      await serial(c.b.sheetId, () =>
        deletePengadaan(c.b.sheetId, baris, sidik, body.paksa === true),
      ),
    );
  } catch (e) {
    return gagal(e);
  }
}
