import { Bagian } from "@/type/registryType";

function baca(): Bagian[] {
  try {
    const v: unknown = JSON.parse(process.env.BAGIAN_JSON || "[]");

    if (!Array.isArray(v)) {
      throw new Error("harus berupa array");
    }

    return v as Bagian[];
  } catch (e: unknown) {
    console.error(
      "[registry] BAGIAN_JSON tidak valid:",
      e instanceof Error ? e.message : e,
      "\nPastikan nilainya satu baris dan dibungkus kutip tunggal.",
    );

    return [];
  }
}

export const BAGIAN: Bagian[] = baca();
