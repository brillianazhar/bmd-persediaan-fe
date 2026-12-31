import ExcelJS from "exceljs";
import path from "path";
import type { FormBeritaAcara } from "@/type/beritaAcaraType";
import { RekapRekening } from "./sheets/api";

const BLN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const MAKS_REKENING = 9; // sesuai jumlah blok bawaan template

export async function buatBeritaAcara(
  form: FormBeritaAcara,
  namaBagian: string,
  rekap: RekapRekening[],
): Promise<Buffer> {
  if (rekap.length > MAKS_REKENING) {
    throw new Error(
      `Template hanya mendukung maksimal ${MAKS_REKENING} kode rekening per bagian, ditemukan ${rekap.length}. Hubungi IT untuk perluasan template.`,
    );
  }

  const tahun = new Date().getFullYear();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(
    path.join(process.cwd(), "src/assets/template-ba-so.xlsx"),
  );

  // ===== Sampul =====
  const s = wb.getWorksheet("Sampul")!;
  s.getCell("A11").value = `Nomor\t: ${form.nomor}`;
  s.getCell("A13").value = form.kalimatTanggal;
  s.getCell(14, 5).value = form.pbp.nama; // VERIFIKASI kolom nilai (E)
  s.getCell(15, 5).value = form.pbp.nip;
  s.getCell(16, 5).value = form.pbp.pangkatGol;
  s.getCell(17, 5).value = form.pbp.jabatan;
  s.getCell("A19").value =
    `Telah mengadakan stok opname dan pemeriksaan fisik terhadap barang persediaan pakai habis pada Bagian ${namaBagian} Sekretariat Daerah Kota Semarang, meliputi:`;

  // Daftar rekening: isi sebanyak rekap.length, sembunyikan baris sisa
  const norm = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/^persediaan barang pakai habis\s*/i, "");

  function cariIndex(labelTemplate: string[], uraian: string) {
    const t = norm(uraian);
    return labelTemplate.findIndex((l) => norm(l) === t);
  }

  // ===== Sampul: daftar rekening =====
  const SAMPUL_ITEM_FIRST = 20;
  const SAMPUL_ITEM_COUNT = 16; // 15 akun + 1 baris "dst" (selalu dihapus)

  const labelSampul = Array.from({ length: SAMPUL_ITEM_COUNT }, (_, i) =>
    String(s.getCell(SAMPUL_ITEM_FIRST + i, 4).value ?? ""),
  );
  const dipakaiSampul = Array(SAMPUL_ITEM_COUNT).fill(false);
  for (const akun of rekap) {
    const idx = cariIndex(labelSampul, akun.uraian);
    if (idx < 0)
      throw new Error(
        `Kode rekening "${akun.uraian}" tidak ada di daftar Sampul template — tambahkan dulu barisnya`,
      );
    dipakaiSampul[idx] = true;
  }
  let seqS = 0;
  const posisiS = dipakaiSampul.map((pakai) => (pakai ? ++seqS : -1));
  for (let i = SAMPUL_ITEM_COUNT - 1; i >= 0; i--) {
    const row = SAMPUL_ITEM_FIRST + i;
    if (!dipakaiSampul[i]) {
      s.spliceRows(row, 1);
    } else {
      s.getCell(row, 3).value = `${posisiS[i]}.`; // hanya nomor urut, teks kolom D tidak disentuh
    }
  }

  s.getCell(38, 2).value = `Kepala Bagian ${namaBagian}`;
  s.getCell(42, 2).value = form.kpb.nama;
  s.getCell(43, 2).value = `NIP. ${form.kpb.nip}`;
  s.getCell(42, 9).value = form.pbp.nama;
  s.getCell(43, 9).value = `NIP. ${form.pbp.nip}`;

  // ===== Rekap Persediaan =====
  const r = wb.getWorksheet("Rekap Persediaan")!;
  const BLOK_DETAIL = [
    9, 22, 35, 48, 61, 74, 87, 100, 113, 126, 139, 152, 165, 178, 191,
  ];

  const labelDetail = BLOK_DETAIL.map((row0) =>
    String(r.getCell(row0, 2).value ?? ""),
  );
  const cocokDetail: (RekapRekening | null)[] = BLOK_DETAIL.map(() => null);
  for (const akun of rekap) {
    const idx = cariIndex(labelDetail, akun.uraian);
    if (idx < 0)
      throw new Error(
        `Kode rekening "${akun.uraian}" tidak ada di daftar Rekap Persediaan template — tambahkan dulu blok barisnya`,
      );
    cocokDetail[idx] = akun;
  }
  let seqD = 0;
  const posisiD = cocokDetail.map((a) => (a ? ++seqD : -1));

  // Isi angka / hapus blok, dari bawah ke atas supaya nomor baris di atasnya tetap valid
  for (let i = BLOK_DETAIL.length - 1; i >= 0; i--) {
    const row0 = BLOK_DETAIL[i]!;
    const akun = cocokDetail[i];
    if (!akun) {
      r.spliceRows(row0, 13); // 12 bulan + 1 baris pemisah
      continue;
    }
    r.getCell(row0, 1).value = posisiD[i]; // nomor urut, teks kolom B tidak disentuh
    akun.bulan.forEach((b, m) => {
      const row = row0 + m;
      r.getCell(row, 4).value = b.saldoAwal;
      r.getCell(row, 5).value = b.masuk;
      r.getCell(row, 6).value = b.keluar;
      r.getCell(row, 7).value = b.saldoAkhir;
    });
  }

  // Ringkasan "Per 31 Desember" — ditulis ulang total (formula lama di template sudah salah posisi,
  // jadi tidak dipakai sama sekali, diganti angka murni)
  const unmatchedBlok = BLOK_DETAIL.length - rekap.length;
  const geser = 13 * unmatchedBlok;
  const totalAwalRow = 206 - geser;
  const headerRow = 208 - geser;
  const itemFirst = 209 - geser;
  const itemLamaCount = 15;

  if (rekap.length < itemLamaCount)
    r.spliceRows(itemFirst + rekap.length, itemLamaCount - rekap.length);

  const totalAwalJan = rekap.reduce((a, k) => a + k.bulan[0]!.saldoAwal, 0);
  r.getCell(totalAwalRow, 5).value = `Total Saldo Awal Januari ${tahun}`;
  r.getCell(totalAwalRow, 7).value = totalAwalJan;
  r.getCell(headerRow, 5).value = `SALDO PER 31 DESEMBER ${tahun}`;

  let totalAkhirDes = 0;
  rekap.forEach((akun, i) => {
    const row = itemFirst + i;
    const saldoDes = akun.bulan[11]!.saldoAkhir;
    totalAkhirDes += saldoDes;
    r.getCell(row, 5).value = akun.uraian;
    r.getCell(row, 7).value = saldoDes;
  });
  r.getCell(itemFirst + rekap.length, 7).value = totalAkhirDes; // baris total persis setelah item terakhir

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
