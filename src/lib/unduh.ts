export type KolomUnduh = {
  header: string;
  key: string;
  width?: number;
  numFmt?: string; // format angka, mis. "#,##0"
};

// Buat file .xlsx dari data yang sudah dimuat, lalu unduh. Sel null dikosongkan.
export async function unduhXlsx(
  namaFile: string,
  namaSheet: string,
  kolom: KolomUnduh[],
  baris: Record<string, string | number | null>[],
) {
  const mod = await import("exceljs");
  const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(namaSheet);

  ws.columns = kolom.map((k) => ({
    header: k.header,
    key: k.key,
    width: k.width ?? 18,
  }));
  ws.addRows(baris);
  ws.getRow(1).font = { bold: true };
  kolom.forEach((k, i) => {
    if (k.numFmt) ws.getColumn(i + 1).numFmt = k.numFmt;
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${namaFile}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
