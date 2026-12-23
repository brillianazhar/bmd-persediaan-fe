"use client";
import { useEffect, useMemo, useState } from "react";
import { Checkbox, ListBox, SearchField, Select, Spinner } from "@heroui/react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { DataMaster } from "@/type/pengadaanType";
import type { PembelianRow } from "@/type/pembelianType";

type BlokPem = { qty: number; harga: number; total: number };
const kosongBlok: BlokPem = { qty: 0, harga: 0, total: 0 };

// k = -1 saldo awal, 0..11 Januari..Desember
const ambil = (r: PembelianRow, k: number): BlokPem => {
  if (k < 0) {
    const a = r.saldoAwal;
    return a ? { qty: a.jumlah, harga: a.harga, total: a.total } : kosongBlok;
  }
  const b = r.bulan?.[k];
  if (!b) return kosongBlok;
  // API tidak mengirim harga per bulan, pakai harga satuan baris
  return { qty: b.jumlah, harga: b.jumlah > 0 ? r.harga : 0, total: b.total };
};

const totalBeli = (r: PembelianRow) =>
  (r.bulan ?? []).reduce((a, b) => a + b.total, 0);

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

// Selain sel kosong, tampilkan "·" pucat
const Kosong = () => <span className="text-muted/50">·</span>;
const Angka = ({ v }: { v: number }) => (v ? <>{rp(v)}</> : <Kosong />);

type Grup = {
  kodeSub: string;
  namaSub: string;
  total: number;
  reks: { kodeRek: string; total: number; items: PembelianRow[] }[];
};

const Pembelian2 = () => {
  const [rows, setRows] = useState<PembelianRow[] | null>(null);
  const [m, setM] = useState<DataMaster>({ barang: [], rekening: [], sub: [] });
  const [err, setErr] = useState("");

  const [cari, setCari] = useState("");
  const [subF, setSubF] = useState("");
  const [rekF, setRekF] = useState("");
  const [sembunyiKosong, setSembunyiKosong] = useState(true);

  // -1 = saldo awal, 0..11 = Januari..Desember
  const [ciut, setCiut] = useState<Set<number>>(new Set());
  const [tutup, setTutup] = useState<Set<string>>(new Set());

  useEffect(() => {
    api
      .get<PembelianRow[]>("/pembelian")
      .then((r) => setRows(r.data))
      .catch((e: unknown) => {
        setErr(errMsg(e));
        setRows([]);
      });
    api
      .get<DataMaster>("/master")
      .then((r) => setM(r.data))
      .catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  const tampil = useMemo(
    () =>
      (rows || []).filter(
        (r) =>
          (!cari ||
            `${r.spesifikasi} ${r.namaSub}`
              .toLowerCase()
              .includes(cari.toLowerCase())) &&
          (!subF || r.kodeSub === subF) &&
          (!rekF || r.kodeRek === rekF),
      ),
    [rows, cari, subF, rekF],
  );

  // Blok yang ditampilkan: -1 (saldo awal) + bulan yang punya data
  const blokAktif = useMemo(() => {
    const semua = [-1, ...Array.from({ length: 12 }, (_, i) => i)];
    if (sembunyiKosong) return semua;
    return semua.filter((k) =>
      (rows || []).some((r) => {
        const d = ambil(r, k);
        return d.qty > 0 || d.harga > 0;
      }),
    );
  }, [rows, sembunyiKosong]);

  // Kelompok Sub Kegiatan > Kode Rekening (data sudah terurut dari sheet)
  const grup = useMemo(() => {
    const out: Grup[] = [];
    for (const r of tampil) {
      let g = out.find((x) => x.kodeSub === r.kodeSub);
      if (!g)
        out.push(
          (g = { kodeSub: r.kodeSub, namaSub: r.namaSub, total: 0, reks: [] }),
        );
      let k = g.reks.find((x) => x.kodeRek === r.kodeRek);
      if (!k) g.reks.push((k = { kodeRek: r.kodeRek, total: 0, items: [] }));
      const nilai = (r.saldoAwal?.total ?? 0) + totalBeli(r);
      k.items.push(r);
      k.total += nilai;
      g.total += nilai;
    }
    return out;
  }, [tampil]);

  const toggle = (key: string) =>
    setTutup((s) => {
      const n = new Set(s);
      if (!n.delete(key)) n.add(key);
      return n;
    });
  const toggleBulan = (k: number) =>
    setCiut((s) => {
      const n = new Set(s);
      if (!n.delete(k)) n.add(k);
      return n;
    });

  const lebarKolom =
    2 + blokAktif.reduce((a, k) => a + (ciut.has(k) ? 1 : 3), 0) + 1;
  const namaRek = (kode: string) =>
    m.rekening.find((r) => r.kode === kode)?.uraian ?? "";
  const judul = (k: number) => (k < 0 ? "Saldo Awal" : BLN[k]);

  const totalAkhir = grup.reduce((a, g) => a + g.total, 0);
  const jumlahItem = tampil.length;

  return (
    <div className="h-full w-full min-w-0 min-h-0 overflow-hidden flex flex-col gap-y-4 rounded-lg bg-white p-5">
      <div>
        <h1 className="text-2xl font-semibold">Pembelian</h1>
        <p className="text-muted">
          Rekap dari sheet PEMBELIAN (hanya baca). Ubah data lewat halaman
          Pengadaan.
        </p>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="rounded-lg bg-default p-3 text-sm">
          <p className="text-muted text-sm">Jumlah item</p>
          <p className="font-semibold text-xl tabular-nums">{jumlahItem}</p>
        </div>
        <div className="rounded-lg bg-default p-3 text-sm">
          <p className="text-muted text-sm">Sub kegiatan</p>
          <p className="font-semibold text-xl tabular-nums">{grup.length}</p>
        </div>
        <div className="rounded-lg bg-default p-3 text-sm">
          <p className="text-muted text-sm">Total Nilai</p>
          <p className="font-semibold text-xl tabular-nums">
            Rp {rp(totalAkhir)}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <SearchField
          name="search"
          aria-label="cari-pembelian"
          variant="secondary"
          value={cari}
          onChange={setCari}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Cari barang..." />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>

        <Select
          aria-label="Sub Kegiatan"
          className="w-48 min-w-0"
          placeholder="Sub Kegiatan"
          variant="secondary"
          value={subF || "all"}
          onChange={(v) => setSubF(v === "all" ? "" : String(v))}
        >
          <Select.Trigger>
            <Select.Value className="min-w-0 flex-1 truncate" />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              <ListBox.Item id="all" textValue="Semua sub kegiatan">
                Semua Sub Kegiatan
                <ListBox.ItemIndicator />
              </ListBox.Item>
              {m.sub.map((b) => (
                <ListBox.Item key={b.kode} id={b.kode} textValue={b.kode}>
                  {`${b.kode} - ${b.nama}`}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <Select
          aria-label="Kode rekening"
          className="w-48 min-w-0"
          placeholder="Kode Rekening"
          variant="secondary"
          value={rekF || "all"}
          onChange={(v) => setRekF(v === "all" ? "" : String(v))}
        >
          <Select.Trigger>
            <Select.Value className="min-w-0 flex-1 truncate" />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              <ListBox.Item id="all" textValue="Semua kode rekening">
                Semua Kode Rekening
                <ListBox.ItemIndicator />
              </ListBox.Item>
              {m.rekening.map((b) => (
                <ListBox.Item key={b.kode} id={b.kode} textValue={b.kode}>
                  {`${b.kode} - ${b.uraian}`}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <Checkbox isSelected={sembunyiKosong} onChange={setSembunyiKosong}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Tampilkan semua bulan
          </Checkbox.Content>
        </Checkbox>
      </div>

      {err && (
        <p
          role="alert"
          className="rounded-lg border border-danger p-3 text-danger"
        >
          {err}
        </p>
      )}

      {!rows ? (
        <div className="flex items-center gap-2 text-muted">
          <Spinner size="sm" /> Memuat data…
        </div>
      ) : (
        <div className="flex-1 min-h-0 min-w-0 overflow-auto rounded-lg border border-default">
          <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-20 bg-default">
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-30 min-w-64 border-b border-r border-default bg-default p-2 text-left"
                >
                  Nama Barang
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-default p-2"
                >
                  Satuan
                </th>
                {blokAktif.map((k) => (
                  <th
                    key={k}
                    colSpan={ciut.has(k) ? 1 : 3}
                    className="cursor-pointer select-none border-b border-r border-default p-2 text-center"
                    onClick={() => toggleBulan(k)}
                    title="Klik untuk ciutkan / perluas"
                  >
                    <span className="inline-flex items-center gap-1">
                      {ciut.has(k) ? (
                        <ChevronRight className="size-3" />
                      ) : (
                        <ChevronDown className="size-3" />
                      )}
                      {judul(k)}
                    </span>
                  </th>
                ))}
                <th rowSpan={2} className="border-b border-default p-2">
                  Total Pembelian
                </th>
              </tr>
              <tr>
                {blokAktif.map((k) =>
                  ciut.has(k) ? (
                    <th
                      key={k}
                      className="border-b border-r border-default p-2 text-right font-medium"
                    >
                      Total
                    </th>
                  ) : (
                    ["Jumlah", "Harga", "Total"].map((h, i) => (
                      <th
                        key={`${k}-${h}`}
                        className={`border-b border-default p-2 text-right font-medium ${i === 2 ? "border-r" : ""}`}
                      >
                        {h}
                      </th>
                    ))
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {grup.length === 0 && (
                <tr>
                  <td
                    colSpan={lebarKolom}
                    className="p-6 text-center text-muted"
                  >
                    Belum ada data pembelian
                  </td>
                </tr>
              )}

              {grup.map((g) => {
                const kunciSub = `s:${g.kodeSub}`;
                const subTutup = tutup.has(kunciSub);
                return (
                  <FragmentGrup key={kunciSub}>
                    <tr
                      className="cursor-pointer bg-gray-300 font-semibold"
                      onClick={() => toggle(kunciSub)}
                    >
                      <td className="sticky left-0 z-10 bg-gray-300 p-2">
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          {subTutup ? (
                            <ChevronRight className="size-4" />
                          ) : (
                            <ChevronDown className="size-4" />
                          )}
                          {g.kodeSub} · {g.namaSub}
                        </span>
                      </td>

                      <td colSpan={lebarKolom - 2} className="bg-gray-300" />

                      <td className="text-end pr-2 text-muted bg-gray-300 whitespace-nowrap">
                        Rp {rp(g.total)}
                      </td>
                    </tr>

                    {!subTutup &&
                      g.reks.map((k) => {
                        const kunciRek = `r:${g.kodeSub}|${k.kodeRek}`;
                        const rekTutup = tutup.has(kunciRek);
                        return (
                          <FragmentGrup key={kunciRek}>
                            <tr
                              className="cursor-pointer bg-gray-200"
                              onClick={() => toggle(kunciRek)}
                            >
                              <td className="sticky left-0 z-10 bg-gray-200 p-2 pl-6">
                                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                                  {rekTutup ? (
                                    <ChevronRight className="size-3" />
                                  ) : (
                                    <ChevronDown className="size-3" />
                                  )}
                                  {k.kodeRek}
                                  {namaRek(k.kodeRek) && (
                                    <span className="text-muted">
                                      – {namaRek(k.kodeRek)}
                                    </span>
                                  )}
                                </span>
                              </td>

                              <td
                                colSpan={lebarKolom - 2}
                                className="bg-gray-200"
                              />

                              <td className="text-end pr-2 text-muted bg-gray-200 whitespace-nowrap">
                                Rp {rp(k.total)}
                              </td>
                            </tr>

                            {!rekTutup &&
                              k.items.map((r) => (
                                <tr
                                  key={r.baris}
                                  className="hover:bg-default/40"
                                >
                                  <td className="sticky left-0 z-10 border-b border-r border-default bg-white p-2 pl-10">
                                    {r.spesifikasi}
                                  </td>
                                  <td className="border-b border-r border-default p-2 text-center">
                                    {r.satuan}
                                  </td>
                                  {blokAktif.map((b) => {
                                    const d = ambil(r, b);
                                    const isi = d.qty > 0 || d.harga > 0;
                                    // const bg = isi ? "bg-accent/5" : "";
                                    const bg = isi ? "" : "";
                                    return ciut.has(b) ? (
                                      <td
                                        key={b}
                                        className={`border-b border-r border-default p-2 text-right tabular-nums ${bg}`}
                                      >
                                        <Angka v={d.total} />
                                      </td>
                                    ) : (
                                      <FragmentGrup key={b}>
                                        <td
                                          className={`border-b border-default p-2 text-right tabular-nums ${bg}`}
                                        >
                                          <Angka v={d.qty} />
                                        </td>
                                        <td
                                          className={`border-b border-default p-2 text-right tabular-nums ${bg}`}
                                        >
                                          <Angka v={d.harga} />
                                        </td>
                                        <td
                                          className={`border-b border-r border-default p-2 text-right font-medium tabular-nums ${bg}`}
                                        >
                                          <Angka v={d.total} />
                                        </td>
                                      </FragmentGrup>
                                    );
                                  })}
                                  <td className="border-b border-default p-2 text-right font-semibold tabular-nums">
                                    <Angka v={totalBeli(r)} />
                                  </td>
                                </tr>
                              ))}
                          </FragmentGrup>
                        );
                      })}
                  </FragmentGrup>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// Pembungkus fragment supaya tidak perlu import React di banyak tempat
const FragmentGrup = ({ children }: { children: React.ReactNode }) => (
  <>{children}</>
);

export default Pembelian2;
