import { get, gid, kosongkan, ubahStruktur } from "./client";
import { LAP_FIRST, LAP_SCAN_LAST } from "./tata-letak";
import { num, str, toIso } from "./util";
import type { Baris, Pengadaan, Update } from "@/type/sheetsType";
import { kunciDari, ubahPembelian, urutkanPembelian } from "./pembelian";

export type LapData = { rows: Baris[]; dataEnd: number };

// Susun hasil baca B16:U400: baris data saja + posisi baris data terakhir.
// Batas data = 3 baris di atas bagian TTD (penanda "(31)" di kolom R).
export async function susunLap(id: string, raw: Baris[]): Promise<LapData> {
  let i = raw.findIndex((r) => str(r[16]).includes("(31)"));
  if (i < 0) {
    // cadangan: baca tampilan teks kolom R
    const col = await get(
      id,
      `'Lap Pengadaan'!R${LAP_FIRST}:R${LAP_SCAN_LAST}`,
      "FORMATTED_VALUE",
    );
    i = col.findIndex((r) => str(r[0]).includes("(31)"));
  }
  if (i < 0) throw new Error("Bagian TTD Lap Pengadaan tidak ditemukan");
  return {
    rows: raw.slice(0, Math.max(i - 2, 0)),
    dataEnd: LAP_FIRST + i - 3,
  };
}

export async function bacaLap(id: string) {
  return susunLap(
    id,
    await get(id, `'Lap Pengadaan'!B${LAP_FIRST}:U${LAP_SCAN_LAST}`),
  );
}

export const mapLap = (r: Baris, baris: number) => {
  const o = {
    baris,
    kodeBarang: str(r[0]),
    namaBarang: str(r[1]),
    spesifikasi: str(r[2]),
    merek: str(r[3]),
    jumlah: num(r[4]),
    satuan: str(r[5]),
    harga: num(r[6]),
    total: num(r[7]),
    atribusi: num(r[8]),
    nilai: num(r[9]),
    hargaPerolehan: num(r[10]),
    kodeSub: str(r[11]),
    namaSub: str(r[12]),
    kodeRek: str(r[13]),
    uraian: str(r[14]),
    tanggal: toIso(r[15]),
    bentuk: str(r[16]),
    penyedia: str(r[17]),
    nomor: str(r[18]),
    ket: str(r[19]),
  };
  // sidik jari: dipakai edit/delete untuk memastikan baris belum berubah
  const sidik = [
    o.kodeBarang,
    o.spesifikasi,
    o.jumlah,
    o.harga,
    o.atribusi,
    o.kodeSub,
    o.kodeRek,
    o.tanggal,
  ].join("|");
  return {
    ...o,
    // total nilai barang = harga satuan × jumlah (tanpa biaya atribusi)
    totalNilai: Math.round(o.jumlah * o.harga * 100) / 100,
    sidik,
  };
};
export type LapRow = ReturnType<typeof mapLap>;

export const daftarLap = (lap: LapData): LapRow[] =>
  lap.rows.map((r, i) => mapLap(r, LAP_FIRST + i)).filter((o) => o.spesifikasi);

// Baris data terakhir yang terisi (kolom D)
export const akhirTerisi = (rows: Baris[]) => {
  let akhir = LAP_FIRST - 1;
  rows.forEach((r, i) => {
    if (str(r[2])) akhir = LAP_FIRST + i;
  });
  return akhir;
};

// Isian Lap Pengadaan untuk satu baris
export const dataLap = (
  r: number,
  p: Pengadaan,
  sub: { kode: string; nama: string },
): Update[] => [
  {
    range: `'Lap Pengadaan'!B${r}:H${r}`,
    values: [
      [
        p.kodeBarang,
        p.namaBarang,
        p.spesifikasi,
        p.merek,
        p.jumlah,
        p.satuan,
        p.harga,
      ],
    ],
  },
  { range: `'Lap Pengadaan'!J${r}`, values: [[p.atribusi || 0]] },
  {
    range: `'Lap Pengadaan'!M${r}:O${r}`,
    values: [[sub.kode, sub.nama, p.kodeRek]],
  },
  {
    range: `'Lap Pengadaan'!Q${r}:U${r}`,
    values: [[p.tanggal, p.bentuk, p.penyedia, p.nomor, p.ket]],
  },
];

// Sisipkan satu baris baru di atas bagian TTD (format disalin dari baris data terakhir)
export async function sisipBarisLap(id: string, dataEnd: number) {
  const lapId = await gid(id, "Lap Pengadaan");
  await ubahStruktur(id, [
    {
      insertDimension: {
        range: {
          sheetId: lapId,
          dimension: "ROWS",
          startIndex: dataEnd,
          endIndex: dataEnd + 1,
        },
        inheritFromBefore: true,
      },
    },
    {
      copyPaste: {
        source: {
          sheetId: lapId,
          startRowIndex: dataEnd - 1,
          endRowIndex: dataEnd,
          startColumnIndex: 0,
          endColumnIndex: 21,
        },
        destination: {
          sheetId: lapId,
          startRowIndex: dataEnd,
          endRowIndex: dataEnd + 1,
          startColumnIndex: 0,
          endColumnIndex: 21,
        },
        pasteType: "PASTE_NORMAL",
      },
    },
  ]);
  return dataEnd + 1;
}

// Hapus baris, atau kosongkan isinya kalau ini satu-satunya baris data
export async function hapusBarisLap(
  id: string,
  baris: number,
  dataEnd: number,
) {
  if (dataEnd > LAP_FIRST) {
    const lapId = await gid(id, "Lap Pengadaan");
    await ubahStruktur(id, [
      {
        deleteDimension: {
          range: {
            sheetId: lapId,
            dimension: "ROWS",
            startIndex: baris - 1,
            endIndex: baris,
          },
        },
      },
    ]);
  } else {
    await kosongkan(id, [
      `'Lap Pengadaan'!B${baris}:H${baris}`,
      `'Lap Pengadaan'!J${baris}`,
      `'Lap Pengadaan'!M${baris}:O${baris}`,
      `'Lap Pengadaan'!Q${baris}:U${baris}`,
    ]);
  }
}

// Urutkan menurut tanggal perolehan (kolom Q), terlama ke terbaru.
// Kolom A (nomor urut) tidak ikut diurutkan. Tanpa pembacaan: batas diberikan pemanggil.
export async function urutkanLap(id: string, akhir: number) {
  if (akhir <= LAP_FIRST) return;
  const lapId = await gid(id, "Lap Pengadaan");
  await ubahStruktur(id, [
    {
      sortRange: {
        range: {
          sheetId: lapId,
          startRowIndex: LAP_FIRST - 1,
          endRowIndex: akhir,
          startColumnIndex: 1, // B
          endColumnIndex: 21, // sampai U
        },
        sortSpecs: [{ dimensionIndex: 16, sortOrder: "ASCENDING" }], // Q
      },
    },
  ]);
}
