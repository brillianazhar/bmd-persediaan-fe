import { get, kosongkan, tulis } from "./client";
import { master } from "./master";
import {
  adaBulanan,
  bacaPembelian,
  barisBebas,
  cari,
  isiHAT,
  rumusKali,
} from "./pembelian";
import { L, eq, norm, num, str } from "./util";
import { PEM } from "./tata-letak";
import { validate } from "./validate";
import type { Baris, Master, SaldoAwal, Sel } from "@/type/sheetsType";

const H = PEM.awalQty; // jumlah
const I = PEM.awalHrg; // harga
const J = PEM.awalHrg + 1; // total
const rangeSaldo = (pr: number) => `PEMBELIAN!${L(H)}${pr}:${L(J)}${pr}`;
const nilaiSaldo = (pr: number, jumlah: number, harga: number): Sel[] => [
  jumlah,
  harga,
  rumusKali(pr, H, I),
];

export const mapSaldo = (x: Baris, baris: number) => {
  const o = {
    baris,
    kodeRek: str(x[1]),
    spesifikasi: str(x[2]),
    satuan: str(x[4]),
    kodeSub: str(x[5]),
    namaSub: str(x[6]),
    jumlah: num(x[H]),
    harga: num(x[I]),
  };
  // sidik hanya memuat identitas + saldo awal, sehingga perubahan
  // pengadaan di baris yang sama tidak membuat sidik basi
  const sidik = [
    o.kodeRek,
    o.spesifikasi,
    o.kodeSub,
    o.namaSub,
    o.jumlah,
    o.harga,
  ].join("|");
  return {
    ...o,
    total: o.jumlah * o.harga,
    adaPengadaan: adaBulanan(x),
    sidik,
  };
};

export async function listSaldoAwal(id: string) {
  const rows = await bacaPembelian(id);
  return rows
    .map((x, i) => mapSaldo(x, PEM.first + i))
    .filter((o) => o.kodeRek && (o.jumlah > 0 || o.harga > 0));
}

function cekSaldo(m: Master, s: SaldoAwal) {
  const sub = m.sub.find((x) => x.kode === s.kodeSub);
  if (!sub) throw new Error("Sub Kegiatan tidak ada di daftar master");
  if (!m.rekening.some((r) => r.kode === s.kodeRek))
    throw new Error("Kode rekening tidak valid");
  if (
    !(s.jumlah > 0) ||
    !(s.harga > 0) ||
    !str(s.spesifikasi).trim() ||
    !str(s.satuan).trim()
  )
    throw new Error("Data wajib belum lengkap");
  return sub;
}

// Tulis saldo awal: pakai baris yang cocok (misalnya dari pengadaan) atau buat baris baru.
// Kolom bulanan tidak pernah disentuh pada baris yang sudah ada.
async function pasangSaldo(
  id: string,
  s: SaldoAwal,
  sub: { kode: string; nama: string },
): Promise<number> {
  const rows = await bacaPembelian(id);
  const nama = str(s.spesifikasi).trim();
  const satuan = str(s.satuan).trim();
  const hit = cari(rows, {
    kodeRek: s.kodeRek,
    spesifikasi: nama,
    kodeSub: sub.kode,
    namaSub: sub.nama,
    price: s.harga,
  });

  if (hit >= 0) {
    const x = rows[hit] ?? [];
    if (num(x[H]) > 0 || num(x[I]) > 0)
      throw new Error(
        `Saldo awal untuk barang ini sudah ada (baris ${PEM.first + hit} di PEMBELIAN), gunakan Edit`,
      );
    const pr = PEM.first + hit; // identitas baris (termasuk satuan) tidak diubah
    await tulis(id, [
      { range: rangeSaldo(pr), values: [nilaiSaldo(pr, s.jumlah, s.harga)] },
    ]);
    return pr;
  }

  const pr = barisBebas(rows);
  const [jml, hrg, tot] = nilaiSaldo(pr, s.jumlah, s.harga);
  await tulis(id, [
    { range: `PEMBELIAN!B${pr}:C${pr}`, values: [[s.kodeRek, nama]] },
    {
      range: `PEMBELIAN!E${pr}:G${pr}`,
      values: [[satuan, sub.kode, sub.nama]],
    },
    isiHAT(pr, { [H]: jml, [I]: hrg, [J]: tot }),
  ]);
  return pr;
}

// Kosongkan H:J. Identitas ikut dikosongkan hanya kalau baris tidak punya data pengadaan.
async function hapusSaldoBaris(id: string, pr: number, x: Baris) {
  const ranges = [rangeSaldo(pr)];
  if (!adaBulanan(x))
    ranges.push(`PEMBELIAN!B${pr}:C${pr}`, `PEMBELIAN!E${pr}:G${pr}`);
  await kosongkan(id, ranges);
}

async function bacaSaldo(id: string, baris: number, sidik: string) {
  if (!Number.isInteger(baris) || baris < PEM.first || baris > PEM.last)
    throw new Error("Baris di luar daftar saldo awal");
  const [x = []] = await get(id, `PEMBELIAN!A${baris}:AT${baris}`);
  const o = mapSaldo(x, baris);
  if (!o.kodeRek || (o.jumlah <= 0 && o.harga <= 0) || o.sidik !== sidik)
    throw new Error(
      "Data sudah berubah di spreadsheet, muat ulang daftar lalu coba lagi",
    );
  return { o, x };
}

// ===== TAMBAH =====
export async function addSaldoAwal(id: string, s: SaldoAwal) {
  const [, m] = await Promise.all([validate(id), master(id)]);
  const sub = cekSaldo(m, s);
  return { barisPembelian: await pasangSaldo(id, s, sub) };
}

// ===== EDIT =====
export async function editSaldoAwal(
  id: string,
  baris: number,
  sidik: string,
  s: SaldoAwal,
) {
  const [, m, { o, x }] = await Promise.all([
    validate(id),
    master(id),
    bacaSaldo(id, baris, sidik),
  ]);
  const sub = cekSaldo(m, s);

  const sama =
    norm(o.kodeRek) === norm(s.kodeRek) &&
    norm(o.spesifikasi) === norm(s.spesifikasi) &&
    norm(o.kodeSub) === norm(sub.kode) &&
    norm(o.namaSub) === norm(sub.nama) &&
    eq(o.harga, s.harga);

  // Kunci sama: cukup timpa H:J di baris yang sama
  if (sama) {
    await tulis(id, [
      {
        range: rangeSaldo(baris),
        values: [nilaiSaldo(baris, s.jumlah, s.harga)],
      },
      // satuan hanya diubah kalau baris tidak berisi data pengadaan
      ...(adaBulanan(x)
        ? []
        : [{ range: `PEMBELIAN!E${baris}`, values: [[str(s.satuan).trim()]] }]),
    ]);
    return { barisPembelian: baris };
  }

  // Barang, sub, atau harga berubah: pindahkan saldo awal saja.
  // Baris lama (beserta pengadaannya) tetap di tempat.
  await hapusSaldoBaris(id, baris, x);
  try {
    return { barisPembelian: await pasangSaldo(id, s, sub) };
  } catch (e) {
    try {
      await pasangSaldo(
        id,
        {
          kodeRek: o.kodeRek,
          spesifikasi: o.spesifikasi,
          satuan: o.satuan,
          kodeSub: o.kodeSub,
          jumlah: o.jumlah,
          harga: o.harga,
        },
        { kode: o.kodeSub, nama: o.namaSub },
      ); // kembalikan seperti semula
    } catch (e2) {
      console.error("[saldo-awal] gagal memulihkan baris", baris, e2);
    }
    throw e;
  }
}

// ===== DELETE =====
export async function deleteSaldoAwal(
  id: string,
  baris: number,
  sidik: string,
) {
  const [, { x }] = await Promise.all([
    validate(id),
    bacaSaldo(id, baris, sidik),
  ]);
  await hapusSaldoBaris(id, baris, x);
  return { dihapus: baris, adaPengadaan: adaBulanan(x) };
}
