import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { rekapTahunanBagian } from "@/lib/sheets";
import { buatBeritaAcara } from "@/lib/berita-acara";
import { gagal, tolak } from "@/lib/http";
import type { FormBeritaAcara } from "@/type/beritaAcaraType";

export async function POST(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  try {
    const form = (await req.json()) as FormBeritaAcara;
    if (
      !form.nomor ||
      !form.kalimatTanggal ||
      !form.pbp?.nama ||
      !form.kpb?.nama
    )
      throw new Error("Isian belum lengkap");

    const rekap = await rekapTahunanBagian(c.b.sheetId);
    const file = await buatBeritaAcara(form, c.b.nama, rekap);

    const blob = new Blob([file as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    return new NextResponse(blob, {
      headers: {
        "Content-Disposition": `attachment; filename="Berita-Acara-Stock-Opname-${c.b.nama}.xlsx"`,
      },
    });
  } catch (e) {
    return gagal(e);
  }
}
