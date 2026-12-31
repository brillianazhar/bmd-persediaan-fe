import type { Baris, Master, Pengadaan, SaldoAwal } from "@/type/sheetsType";
import type { DataPengadaan } from "@/type/pengadaanType";
import type { DataPembelian } from "@/type/pembelianType";
import type {
  DataPengeluaran,
  InputPengeluaran,
  StokBarang,
} from "@/type/pengeluaranType";
import { DataDashboard } from "@/type/dashboardType";
import {
  BarisStockOpname,
  BarisStockOpnameDetail,
} from "@/type/stockOpnameType";
import type {
  DataLra,
  DraftLra,
  InputKeterangan,
  InputLraBaris,
} from "@/type/lraType";
import { RekapRekening } from "./api";

type Hasil<T> =
  | { ok: true; data: T; versi?: string }
  | { ok: false; error?: string; versi?: string };

async function panggil<T>(
  action: string,
  id: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret)
    throw new Error("APPS_SCRIPT_URL / APPS_SCRIPT_SECRET belum diisi");

  const t0 = Date.now();
  const res = await fetch(url, {
    method: "POST",
    // text/plain: Apps Script tetap membaca body sebagai teks mentah
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret, action, id, args }),
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  const teks = await res.text();

  let json: Hasil<T>;
  try {
    json = JSON.parse(teks) as Hasil<T>;
  } catch {
    if (process.env.SHEETS_LOG === "1")
      console.log(
        `[appscript] ${action} ${res.status} bukan JSON: ${teks.slice(0, 200)}`,
      );
    throw new Error(
      `Respons Apps Script tidak valid (HTTP ${res.status}). Cek URL deployment dan akses 'Anyone'.`,
    );
  }
  if (process.env.SHEETS_LOG === "1")
    console.log(
      `[appscript] ${action} ${res.status} ${Date.now() - t0}ms versi=${json.versi ?? "?"}`,
    );
  if (!json.ok) throw new Error(json.error || "Apps Script error");
  return json.data;
}

// Urutan penulisan ditangani LockService di Apps Script
export const serial = <T>(_id: string, fn: () => Promise<T>): Promise<T> =>
  fn();

export const get = (id: string, range: string, render = "UNFORMATTED_VALUE") =>
  panggil<Baris[]>("baca", id, { range, render });

export const master = (id: string) => panggil<Master>("master", id);

// ---- Pengadaan ----
export const listPengadaan = (id: string) =>
  panggil<DataPengadaan[]>("listPengadaan", id);
export const addPengadaan = (id: string, data: Pengadaan) =>
  panggil<{ barisLap: number; barisPembelian: number }>("addPengadaan", id, {
    data,
  });
export const editPengadaan = (
  id: string,
  baris: number,
  sidik: string,
  data: Pengadaan,
) => panggil<{ barisLap: number }>("editPengadaan", id, { baris, sidik, data });
export const deletePengadaan = (
  id: string,
  baris: number,
  sidik: string,
  paksa = false,
) =>
  panggil<{ dihapus: number }>("deletePengadaan", id, { baris, sidik, paksa });

// ---- Saldo awal (ditampilkan di halaman Pembelian) ----
export const addSaldoAwal = (id: string, data: SaldoAwal) =>
  panggil<{ barisPembelian: number }>("addSaldoAwal", id, { data });
export const editSaldoAwal = (
  id: string,
  baris: number,
  sidik: string,
  data: SaldoAwal,
) =>
  panggil<{ barisPembelian: number }>("editSaldoAwal", id, {
    baris,
    sidik,
    data,
  });
export const deleteSaldoAwal = (id: string, baris: number, sidik: string) =>
  panggil<{ dihapus: number; adaPengadaan: boolean }>("deleteSaldoAwal", id, {
    baris,
    sidik,
  });

// ---- Pembelian ----
export const listPembelian = (id: string) =>
  panggil<DataPembelian[]>("listPembelian", id);

// ---- Pengeluaran dan stok ----
export const listPengeluaran = (id: string) =>
  panggil<DataPengeluaran[]>("listPengeluaran", id);
export const listStok = (id: string, kecuali: number[] = []) =>
  panggil<StokBarang[]>("listStok", id, { kecuali });
export const addPengeluaran = (id: string, data: InputPengeluaran) =>
  panggil<{ baris: number[] }>("addPengeluaran", id, { data });
export const editPengeluaran = (
  id: string,
  baris: number,
  sidik: string,
  bulan: number[],
) => panggil<{ baris: number }>("editPengeluaran", id, { baris, sidik, bulan });
export const deletePengeluaran = (id: string, baris: number, sidik: string) =>
  panggil<{ dihapus: number }>("deletePengeluaran", id, { baris, sidik });

// ---- Dashboard ----
export const dashboard = (id: string) =>
  panggil<DataDashboard>("dashboard", id);

// ---- Stock Opname ----
export const listStockOpname = (id: string) =>
  panggil<BarisStockOpname[]>("listStockOpname", id);
export const listStockOpnameDetail = (id: string) =>
  panggil<BarisStockOpnameDetail[]>("listStockOpnameDetail", id);
export const rekapTahunanBagian = (id: string) =>
  panggil<RekapRekening[]>("rekapTahunanBagian", id);

// ---- Sinkronisasi LRA ----
export const getLra = (id: string) => panggil<DataLra>("getLra", id);
export const getDraftLra = (id: string, triwulan: number) =>
  panggil<DraftLra>("getDraftLra", id, { triwulan });
export const setLra = (
  id: string,
  oleh: string,
  triwulan: number,
  baris: InputLraBaris[],
) =>
  panggil<{ triwulan: number; jumlah: number }>("setLra", id, {
    oleh,
    triwulan,
    baris,
  });
export const setKeterangan = (
  id: string,
  oleh: string,
  input: InputKeterangan,
) => panggil<{ ok: true }>("setKeterangan", id, { oleh, ...input });
