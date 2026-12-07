import { NextResponse } from "next/server";
import { resolveBagian } from "@/lib/auth";
import { ringkasanSemua } from "@/lib/lra-ringkasan";
import { galat, larang, tolak } from "@/lib/http";

// Admin: status LRA semua bagian
export async function GET(req: Request) {
  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) return tolak();
  if (c.role !== "admin") return larang();
  try {
    return NextResponse.json(await ringkasanSemua());
  } catch (e) {
    return galat(e);
  }
}
