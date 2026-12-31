import * as api from "./api";
import * as gas from "./appscript";

// SHEETS_BACKEND=appscript → lewat Apps Script; selain itu → Google Sheets API (lama)
const pakaiGas = process.env.SHEETS_BACKEND === "appscript";
const b = (pakaiGas ? gas : api) as unknown as typeof gas;

export const {
  get,
  serial,
  master,
  listPengadaan,
  addPengadaan,
  editPengadaan,
  deletePengadaan,
  addSaldoAwal,
  editSaldoAwal,
  deleteSaldoAwal,
  listPembelian,
  listPengeluaran,
  listStok,
  addPengeluaran,
  editPengeluaran,
  deletePengeluaran,
  dashboard,
  listStockOpname,
  listStockOpnameDetail,
  rekapTahunanBagian,
  getLra,
  setLra,
  setKeterangan,
  getDraftLra,
} = b;

export { BULAN } from "./api";
export type { Pengadaan, SaldoAwal } from "@/type/sheetsType";
export type { InputPengeluaran } from "@/type/pengeluaranType";

if (process.env.SHEETS_LOG === "1")
  console.log(`[sheets] backend: ${pakaiGas ? "appscript" : "sheets-api"}`);
