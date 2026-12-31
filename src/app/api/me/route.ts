import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, resolveBagian } from "@/lib/auth";
import { getBagianList } from "@/lib/registry";
import { Bagian } from "@/type/registryType";

export async function GET(req: Request) {
  const s = await getServerSession(authOptions);
  const user = s?.user;
  if (!user?.username)
    return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const c = await resolveBagian(new URL(req.url).searchParams.get("bagian"));
  if (!c) {
    const daftarBagian = await getBagianList();
    console.error(
      "[me] bagian tidak ditemukan untuk",
      user.username,
      "| bagian akun:",
      user.bagian,
      "| daftar BAGIAN:",
      daftarBagian.map((b: Bagian) => b.id),
    );
    return NextResponse.json(
      {
        error:
          "Akun belum terhubung ke bagian yang valid. Periksa kolom “id bagian” di sheet Pengguna dan BAGIAN_JSON di .env.local.",
      },
      { status: 403 },
    );
  }
  return NextResponse.json({
    role: c.role,
    username: c.username,
    nama: c.nama,
    bagian: { id: c.b.id, nama: c.b.nama },
    daftar:
      c.role === "admin"
        ? (await getBagianList()).map((b) => ({ id: b.id, nama: b.nama }))
        : [],
  });
}
