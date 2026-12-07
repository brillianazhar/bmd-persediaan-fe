import { NextResponse } from "next/server";

export const pesan = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

export const tolak = () =>
  NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

// Data sudah berubah di sheet → 409, kesalahan lain → 400
export const gagal = (e: unknown) => {
  const msg = pesan(e);
  return NextResponse.json(
    { error: msg },
    { status: msg.includes("sudah berubah") ? 409 : 400 },
  );
};

// Kesalahan server → 500
export const galat = (e: unknown) =>
  NextResponse.json({ error: pesan(e) }, { status: 500 });

export const larang = (pesan = "Hanya admin yang boleh melakukan ini") =>
  NextResponse.json({ error: pesan }, { status: 403 });
