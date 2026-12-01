import type { Sel } from "@/type/sheetsType";

export const BULAN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const TGL = /^\d{4}-\d{2}-\d{2}$/;

export const L = (i: number): string =>
  (i < 26 ? "" : L(Math.floor(i / 26) - 1)) +
  String.fromCharCode(65 + (i % 26));
export const eq = (a: number, b: number) => Math.abs(a - b) < 0.005;

export const str = (v: unknown): string => String(v ?? "");
export const num = (v: unknown): number => Number(v) || 0;
export const norm = (s: unknown) =>
  str(s).trim().replace(/\s+/g, " ").toLowerCase();

export const toIso = (v: Sel): string =>
  typeof v === "number"
    ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10)
    : str(v);

export const monthOf = (tgl: string) => Number(tgl.slice(5, 7)) - 1;

export const priceOf = (p: {
  harga: number;
  atribusi?: number;
  jumlah: number;
}) =>
  process.env.HARGA_PAKAI === "satuan" || !(p.jumlah > 0)
    ? p.harga
    : p.harga + (p.atribusi || 0) / p.jumlah;

export const ada = (v: Sel) => v !== undefined && v !== null && v !== "";
