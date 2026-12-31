import ExcelJS from "exceljs";
import path from "path";
import type { FormBeritaAcara } from "@/type/beritaAcaraType";
import { RekapRekening } from "./sheets/api";

const MAKS_REKENING = 15;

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

  // ==========================================
  // SAMPUL
  // ==========================================

  const s = wb.getWorksheet("Sampul")!;

  s.getCell("A11").value = `Nomor\t: ${form.nomor}`;
  s.getCell("A13").value = form.kalimatTanggal;

  s.getCell(14, 5).value = form.pbp.nama;
  s.getCell(15, 5).value = form.pbp.nip;
  s.getCell(16, 5).value = form.pbp.pangkatGol;
  s.getCell(17, 5).value = form.pbp.jabatan;

  s.getCell("A19").value =
    `Telah mengadakan stok opname dan pemeriksaan fisik terhadap barang persediaan pakai habis pada ${namaBagian} Sekretariat Daerah Kota Semarang, meliputi:`;

  const norm = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/^persediaan barang pakai habis\s*/i, "");

  function formatUraianSampul(uraian: string) {
    return `Persediaan Barang Pakai Habis ${uraian
      .replace(/^Belanja\s+/i, "")
      .trim()}`;
  }

  function formatUraianRekap(uraian: string) {
    return uraian.replace(/^Belanja\s+/i, "").trim();
  }

  function cariIndex(labelTemplate: string[], uraian: string) {
    const t = norm(uraian);
    return labelTemplate.findIndex((l) => norm(l) === t);
  }

  // Daftar rekening Sampul
  const SAMPUL_ITEM_FIRST = 20;
  const SAMPUL_ITEM_COUNT = 16;

  const labelSampul = Array.from({ length: SAMPUL_ITEM_COUNT }, (_, i) =>
    String(s.getCell(SAMPUL_ITEM_FIRST + i, 4).value ?? ""),
  );

  const dipakaiSampul = Array(SAMPUL_ITEM_COUNT).fill(false);

  for (const akun of rekap) {
    const idx = cariIndex(labelSampul, akun.uraian);

    if (idx < 0) {
      throw new Error(
        `Kode rekening "${akun.uraian}" tidak ada di daftar Sampul template — tambahkan dulu barisnya`,
      );
    }

    dipakaiSampul[idx] = true;
  }

  let seqS = 0;

  const posisiS = dipakaiSampul.map((pakai) => (pakai ? ++seqS : -1));

  for (let i = SAMPUL_ITEM_COUNT - 1; i >= 0; i--) {
    const row = SAMPUL_ITEM_FIRST + i;

    if (!dipakaiSampul[i]) {
      s.spliceRows(row, 1);
    } else {
      s.getCell(row, 3).value = `${posisiS[i]}.`;

      const akun = rekap.find((a) => norm(a.uraian) === norm(labelSampul[i]!));

      if (akun) {
        s.getCell(row, 4).value = formatUraianSampul(akun.uraian);
      }
    }
  }

  // Merge dan isi kalimat setelah daftar rekening
  const rowMergeSampul = 38 - (SAMPUL_ITEM_COUNT - rekap.length);

  s.mergeCells(`A${rowMergeSampul}:J${rowMergeSampul}`);

  s.getCell(`A${rowMergeSampul}`).value =
    `Sesuai dengan hasil stok opname beserta pemeriksaan fisik persediaan pakai habis sebagaimana tersebut di atas, ditemui kenyataan sebagaimana tercantum pada Lampiran Berita Acara ini.`;

  // Tanda tangan Sampul
  const offsetSampul = rekap.length - 1;

  const kepalaRowSampul = 30 + offsetSampul;
  const namaRowSampul = 34 + offsetSampul;
  const nipRowSampul = 35 + offsetSampul;

  s.getCell(kepalaRowSampul, 2).value = `Kepala ${namaBagian}`;

  s.getCell(namaRowSampul, 2).value = form.kpb.nama;
  s.getCell(nipRowSampul, 2).value = `NIP. ${form.kpb.nip}`;

  s.getCell(namaRowSampul, 9).value = form.pbp.nama;
  s.getCell(nipRowSampul, 9).value = `NIP. ${form.pbp.nip}`;

  // ==========================================
  // REKAP PERSEDIAAN
  // ==========================================

  const r = wb.getWorksheet("Rekap Persediaan")!;

  r.getCell(1, 6).value = String(r.getCell(1, 6).value ?? "").replace(
    "….....",
    namaBagian.toUpperCase(),
  );

  r.getCell(2, 7).value = form.nomor;
  r.getCell(3, 7).value = form.tanggalSingkat;

  r.getCell(5, 1).value = ` TAHUN ${tahun}`;
  r.getCell(7, 2).value = `Per 31  Desember ${tahun}`;

  const BLOK_DETAIL = [
    9, 22, 35, 48, 61, 74, 87, 100, 113, 126, 139, 152, 165, 178, 191,
  ];

  const labelDetail = BLOK_DETAIL.map((row0) =>
    String(r.getCell(row0, 2).value ?? ""),
  );

  const cocokDetail: (RekapRekening | null)[] = BLOK_DETAIL.map(() => null);

  for (const akun of rekap) {
    const idx = cariIndex(labelDetail, akun.uraian);

    if (idx < 0) {
      throw new Error(
        `Kode rekening "${akun.uraian}" tidak ada di daftar Rekap Persediaan template — tambahkan dulu blok barisnya`,
      );
    }

    cocokDetail[idx] = akun;
  }

  let seqD = 0;

  const posisiD = cocokDetail.map((akun) => (akun ? ++seqD : -1));

  // Isi angka dan hapus blok yang tidak digunakan
  for (let i = BLOK_DETAIL.length - 1; i >= 0; i--) {
    const row0 = BLOK_DETAIL[i]!;
    const akun = cocokDetail[i];

    if (!akun) {
      r.spliceRows(row0, 13);
      continue;
    }

    r.getCell(row0, 1).value = posisiD[i];

    // Uraian tanpa kata "Belanja"
    r.getCell(row0, 2).value = formatUraianRekap(akun.uraian);

    akun.bulan.forEach((b, m) => {
      const row = row0 + m;

      r.getCell(row, 4).value = b.saldoAwal;
      r.getCell(row, 5).value = b.masuk;
      r.getCell(row, 6).value = b.keluar;
      r.getCell(row, 7).value = b.saldoAkhir;
    });
  }

  // ==========================================
  // RINGKASAN PER 31 DESEMBER
  // ==========================================

  const unmatchedBlok = BLOK_DETAIL.length - rekap.length;

  const geser = 13 * unmatchedBlok;

  const totalAwalRow = 206 - geser;
  const headerRow = 208 - geser;
  const itemFirst = 209 - geser;
  const itemLamaCount = 15;

  if (rekap.length < itemLamaCount) {
    r.spliceRows(itemFirst + rekap.length, itemLamaCount - rekap.length);
  }

  const totalAwalJan = rekap.reduce(
    (total, akun) => total + akun.bulan[0]!.saldoAwal,
    0,
  );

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

  r.getCell(itemFirst + rekap.length, 7).value = totalAkhirDes;

  // ==========================================
  // TANDA TANGAN REKAP PERSEDIAAN
  // ==========================================

  const geserAkhir = geser + (itemLamaCount - rekap.length);

  const kepalaRow = 229 - geserAkhir;

  // Nama dan NIP turun 2 baris
  const namaRow = 235 - geserAkhir;
  const nipRow = 236 - geserAkhir;

  // Merge B:C untuk kepala bagian
  r.mergeCells(`B${kepalaRow - 1}:C${kepalaRow - 1}`);
  r.mergeCells(`B${kepalaRow}:C${kepalaRow}`);
  r.mergeCells(`B${kepalaRow + 1}:C${kepalaRow + 1}`);

  r.mergeCells(`F${kepalaRow - 1}:G${kepalaRow - 1}`);
  r.mergeCells(`F${kepalaRow}:G${kepalaRow}`);
  r.mergeCells(`F${kepalaRow + 1}:G${kepalaRow + 1}`);

  // Merge B:C untuk nama dan NIP KPB
  r.mergeCells(`B${namaRow}:C${namaRow}`);
  r.mergeCells(`B${nipRow}:C${nipRow}`);

  // Merge F:G untuk nama dan NIP PBP
  r.mergeCells(`F${namaRow}:G${namaRow}`);
  r.mergeCells(`F${nipRow}:G${nipRow}`);

  // Isi hanya cell utama
  r.getCell(kepalaRow, 2).value = `Kepala ${namaBagian}`;

  r.getCell(namaRow, 2).value = form.kpb.nama;
  r.getCell(nipRow, 2).value = `NIP. ${form.kpb.nip}`;

  r.getCell(namaRow, 6).value = form.pbp.nama;
  r.getCell(nipRow, 6).value = `NIP. ${form.pbp.nip}`;

  // ==========================================
  // EXPORT
  // ==========================================

  const buf = await wb.xlsx.writeBuffer();

  return Buffer.from(buf);
}
