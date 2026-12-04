import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import * as api from "@/lib/sheets/api";
import * as gas from "@/lib/sheets/appscript";

export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production")
    return NextResponse.json({ error: "Tidak tersedia" }, { status: 404 });
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c)
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  const id = c.b.sheetId;

  const uji: Record<string, [() => Promise<unknown>, () => Promise<unknown>]> =
    {
      master: [() => api.master(id), () => gas.master(id)],
      listPengadaan: [() => api.listPengadaan(id), () => gas.listPengadaan(id)],
      listPembelian: [() => api.listPembelian(id), () => gas.listPembelian(id)],
      listPengeluaran: [
        () => api.listPengeluaran(id),
        () => gas.listPengeluaran(id),
      ],
      listStok: [() => api.listStok(id), () => gas.listStok(id)],
      dashboard: [() => api.dashboard(id), () => gas.dashboard(id)],
      listStockOpname: [
        () => api.listStockOpname(id),
        () => gas.listStockOpname(id),
      ],
      listStockOpnameDetail: [
        () => api.listStockOpnameDetail(id),
        () => gas.listStockOpnameDetail(id),
      ],
    };

  const hasil: Record<string, string> = {};
  for (const [nama, [a, g]] of Object.entries(uji)) {
    try {
      const [x, y] = await Promise.all([a(), g()]);
      hasil[nama] = JSON.stringify(x) === JSON.stringify(y) ? "sama" : "BEDA";
    } catch (e) {
      hasil[nama] = "galat: " + (e instanceof Error ? e.message : String(e));
    }
  }
  return NextResponse.json(hasil);
}
