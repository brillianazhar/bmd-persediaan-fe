"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  SearchField,
  Spinner,
  useOverlayState,
} from "@heroui/react";
import { ChevronDown, ChevronRight, Pencil, Plus, Trash } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { DataMaster } from "@/type/pengadaanType";
import { FilterSelect } from "@/components/filter/FilterSelect";
import type {
  DataPengeluaran,
  EditPengeluaran,
  FormPengeluaran,
  StokBarang,
} from "@/type/pengeluaranType";
import ModalAddPengeluaran from "@/components/pengeluaran/ModalAddPengeluaran";
import ModalEditPengeluaran from "@/components/pengeluaran/ModalEditPengeluaran";
import ModalDeletePengeluaran from "@/components/pengeluaran/ModalDeletePengeluaran";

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

type BlokKel = { qty: number; total: number };
const kosongBlok: BlokKel = { qty: 0, total: 0 };

const ambil = (r: DataPengeluaran, k: number): BlokKel => {
  const b = r.bulan?.[k];
  if (!b) return kosongBlok;
  return { qty: b.jumlah, total: b.total };
};

// Total nilai (Rp) pengeluaran satu baris, semua bulan
const totalKeluar = (r: DataPengeluaran) =>
  (r.bulan ?? []).reduce((a, b) => a + b.total, 0);

// Selain sel kosong, tampilkan "·" pucat
const Kosong = () => <span className="text-muted/50">·</span>;
const Angka = ({ v }: { v: number }) => (v ? <>{rp(v)}</> : <Kosong />);

const kosong = (): FormPengeluaran => ({
  kodeRek: "",
  kodeSub: "",
  spesifikasi: "",
  satuan: "",
  bulan: Array.from({ length: 12 }, () => ""),
});

type Grup = {
  kodeSub: string;
  namaSub: string;
  total: number; // Rp
  reks: { kodeRek: string; total: number; items: DataPengeluaran[] }[];
};

const Pengeluaran = () => {
  const [rows, setRows] = useState<DataPengeluaran[] | null>(null);
  const [m, setM] = useState<DataMaster>({ barang: [], rekening: [], sub: [] });
  const [cari, setCari] = useState("");
  const [fSub, setFSub] = useState("");
  const [fRek, setFRek] = useState("");
  const [err, setErr] = useState("");
  const [f, setF] = useState<FormPengeluaran>(kosong());
  const [saving, setSaving] = useState(false);
  const [stok, setStok] = useState<StokBarang[] | null>(null);
  const [edit, setEdit] = useState<EditPengeluaran | null>(null);
  const [hapus, setHapus] = useState<DataPengeluaran | null>(null);
  const [saveErr, setSaveErr] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const modal = useOverlayState();
  const modalEdit = useOverlayState();
  const konfirmasi = useOverlayState();

  // Tampilan tabel: bulan yang diciutkan, dan grup (sub kegiatan/rekening) yang dilipat
  const [sembunyiKosong, setSembunyiKosong] = useState(true);
  const [ciut, setCiut] = useState<Set<number>>(new Set());
  const [tutup, setTutup] = useState<Set<string>>(new Set());

  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

  const bukaEdit = (r: DataPengeluaran) => {
    setSaveErr("");
    setEdit({
      baris: r.baris,
      sidik: r.sidik,
      bulan: r.bulan.map((b) => (b.jumlah ? String(b.jumlah) : "")),
      nama: r.spesifikasi,
      satuan: r.satuan,
      kapasitas: null,
    });
    modalEdit.open();

    api
      .get<StokBarang[]>("/pengeluaran/stok", { params: { kecuali: r.baris } })
      .then((res) => {
        const g = res.data.find(
          (s) =>
            norm(s.kodeRek) === norm(r.kodeRek) &&
            norm(s.kodeSub) === norm(r.kodeSub) &&
            norm(s.namaSub) === norm(r.namaSub) &&
            norm(s.spesifikasi) === norm(r.spesifikasi) &&
            norm(s.satuan) === norm(r.satuan),
        );
        const l = g?.lapisan.find((x) => Math.abs(x.harga - r.harga) < 0.005);
        setEdit((s) =>
          s && s.baris === r.baris
            ? { ...s, kapasitas: l?.kapasitas ?? [] }
            : s,
        );
      })
      .catch(() =>
        setEdit((s) =>
          s && s.baris === r.baris ? { ...s, kapasitas: [] } : s,
        ),
      );
  };
  const tutupEdit = () => {
    modalEdit.close();
    setEdit(null);
  };
  const setBulanEdit = (i: number, v: string) =>
    setEdit((s) =>
      s ? { ...s, bulan: s.bulan.map((x, j) => (j === i ? v : x)) } : s,
    );

  async function simpanEdit() {
    if (!edit) return;
    setSavingEdit(true);
    setSaveErr("");
    try {
      await api.put("/pengeluaran", {
        baris: edit.baris,
        sidik: edit.sidik,
        bulan: edit.bulan.map((v) => +v || 0),
      });
      tutupEdit();
      setRows(null);
      muat();
    } catch (e) {
      setSaveErr(errMsg(e));
    } finally {
      setSavingEdit(false);
    }
  }

  const bukaHapus = (r: DataPengeluaran) => {
    setSaveErr("");
    setHapus(r);
    konfirmasi.open();
  };

  async function hapusData() {
    if (!hapus) return;
    setDeleting(true);
    setSaveErr("");
    try {
      await api.delete("/pengeluaran", {
        data: { baris: hapus.baris, sidik: hapus.sidik },
      });
      konfirmasi.close();
      setHapus(null);
      setRows(null);
      muat();
    } catch (e) {
      setSaveErr(errMsg(e));
    } finally {
      setDeleting(false);
    }
  }

  const set = (k: Exclude<keyof FormPengeluaran, "bulan">, v: string) =>
    setF((s) => ({ ...s, [k]: v }));
  const setBulan = (i: number, v: string) =>
    setF((s) => ({ ...s, bulan: s.bulan.map((x, j) => (j === i ? v : x)) }));

  const bukaTambah = () => {
    setErr("");
    setF(kosong());
    setStok(null);
    modal.open();
    api
      .get<StokBarang[]>("/pengeluaran/stok")
      .then((r) => setStok(r.data))
      .catch((e: unknown) => {
        setErr(errMsg(e));
        setStok([]);
      });
  };

  const tutupForm = () => {
    modal.close();
    setF(kosong());
  };

  const muat = useCallback(() => {
    api
      .get<DataPengeluaran[]>("/pengeluaran")
      .then((r) => setRows(r.data))
      .catch((e: unknown) => {
        setErr(errMsg(e));
        setRows([]);
      });
  }, []);

  useEffect(() => {
    muat();
    api
      .get<DataMaster>("/master")
      .then((r) => setM(r.data))
      .catch((e: unknown) => setErr(errMsg(e)));
  }, [muat]);

  // Pencarian hanya di nama barang, lalu dipersempit oleh dua filter
  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) =>
        (!q || r.spesifikasi.toLowerCase().includes(q)) &&
        (!fSub || r.kodeSub === fSub) &&
        (!fRek || r.kodeRek === fRek),
    );
  }, [rows, cari, fSub, fRek]);

  // Bulan yang ditampilkan: checklist "Tampilkan semua bulan" aktif → semua;
  // nonaktif → hanya bulan yang ada datanya
  const blokAktif = useMemo(() => {
    const semua = Array.from({ length: 12 }, (_, i) => i);
    if (sembunyiKosong) return semua;
    return semua.filter((k) =>
      (rows || []).some((r) => {
        const d = ambil(r, k);
        return d.qty > 0 || d.total > 0;
      }),
    );
  }, [rows, sembunyiKosong]);

  // Kelompok Sub Kegiatan > Kode Rekening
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
      const nilai = totalKeluar(r);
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

  // 3 kolom tetap (Nama Barang, Satuan, Harga) + blok (2 terbuka / 1 ciut) + 1 (Total)
  const lebarKolom =
    3 + blokAktif.reduce((a, k) => a + (ciut.has(k) ? 1 : 2), 0) + 1;
  const namaRek = (kode: string) =>
    m.rekening.find((r) => r.kode === kode)?.uraian ?? "";

  const totalAkhir = grup.reduce((a, g) => a + g.total, 0);
  const jumlahItem = tampil.length;

  async function simpan() {
    setSaving(true);
    setErr("");
    try {
      await api.post("/pengeluaran", {
        kodeRek: f.kodeRek,
        kodeSub: f.kodeSub,
        spesifikasi: f.spesifikasi,
        satuan: f.satuan,
        bulan: f.bulan.map((v) => +v || 0),
      });
      tutupForm();
      setRows(null);
      muat();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="h-full w-full min-w-0 min-h-0 overflow-hidden flex flex-col gap-y-4 rounded-lg bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pengeluaran</h1>
          <p className="text-muted">Rekap sheet PENGELUARAN per bulan.</p>
        </div>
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
          <p className="text-muted text-sm">Total Pengeluaran</p>
          <p className="font-semibold text-xl tabular-nums">
            Rp {rp(totalAkhir)}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <SearchField
          name="search"
          aria-label="Cari nama barang"
          value={cari}
          onChange={setCari}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Cari nama barang" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>

        <FilterSelect
          label="Filter kode sub kegiatan"
          className="w-56 min-w-0"
          semua="Semua sub kegiatan"
          value={fSub}
          onChange={setFSub}
          items={m.sub.map((s) => ({
            id: s.kode,
            text: `${s.kode} - ${s.nama}`,
          }))}
        />
        <FilterSelect
          label="Filter kode rekening"
          className="w-56 min-w-0"
          semua="Semua kode rekening"
          value={fRek}
          onChange={setFRek}
          items={m.rekening.map((r) => ({
            id: r.kode,
            text: `${r.kode} - ${r.uraian}`,
          }))}
        />

        <Checkbox isSelected={sembunyiKosong} onChange={setSembunyiKosong}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Tampilkan semua bulan
          </Checkbox.Content>
        </Checkbox>

        <div className="flex-1 flex justify-end items-center">
          <Button className="rounded-xl" variant="primary" onPress={bukaTambah}>
            <Plus className="size-4" />
            Pengeluaran
          </Button>
        </div>
      </div>

      {err && !modal.isOpen && (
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
                  className="sticky left-0 z-30 min-w-72 border-b border-r border-default bg-default p-2 text-left"
                >
                  Nama Barang
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-default p-2"
                >
                  Satuan
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-default p-2 text-right"
                >
                  Harga
                </th>
                {blokAktif.map((k) => (
                  <th
                    key={k}
                    colSpan={ciut.has(k) ? 1 : 2}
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
                      {BLN[k]}
                    </span>
                  </th>
                ))}
                <th rowSpan={2} className="border-b border-default p-2">
                  Total Pengeluaran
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
                    ["Jumlah", "Total"].map((h, i) => (
                      <th
                        key={`${k}-${h}`}
                        className={`border-b border-default p-2 text-right font-medium ${i === 1 ? "border-r" : ""}`}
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
                    Belum ada data pengeluaran
                  </td>
                </tr>
              )}

              {grup.map((g) => {
                const kunciSub = `s:${g.kodeSub}`;
                const subTutup = tutup.has(kunciSub);
                return (
                  <Fragment key={kunciSub}>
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
                          <Fragment key={kunciRek}>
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
                                  <td className="sticky left-0 z-10 border-b border-r border-default bg-surface p-2 pl-10">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate">
                                        {r.spesifikasi}
                                      </span>
                                      <div className="flex shrink-0 gap-1">
                                        <Button
                                          size="sm"
                                          className="rounded-lg"
                                          variant="secondary"
                                          isIconOnly
                                          aria-label="Edit pengeluaran"
                                          onPress={() => bukaEdit(r)}
                                        >
                                          <Pencil className="size-3" />
                                        </Button>
                                        <Button
                                          size="sm"
                                          className="rounded-lg"
                                          variant="danger"
                                          isIconOnly
                                          aria-label="Hapus pengeluaran"
                                          onPress={() => bukaHapus(r)}
                                        >
                                          <Trash className="size-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="border-b border-r border-default p-2 text-center">
                                    {r.satuan}
                                  </td>
                                  <td className="border-b border-r border-default p-2 text-right tabular-nums">
                                    <Angka v={r.harga} />
                                  </td>
                                  {blokAktif.map((b) => {
                                    const d = ambil(r, b);
                                    return ciut.has(b) ? (
                                      <td
                                        key={b}
                                        className="border-b border-r border-default p-2 text-right tabular-nums"
                                      >
                                        <Angka v={d.total} />
                                      </td>
                                    ) : (
                                      <Fragment key={b}>
                                        <td className="border-b border-default p-2 text-right tabular-nums">
                                          <Angka v={d.qty} />
                                        </td>
                                        <td className="border-b border-r border-default p-2 text-right font-medium tabular-nums">
                                          <Angka v={d.total} />
                                        </td>
                                      </Fragment>
                                    );
                                  })}
                                  <td className="border-b border-default p-2 text-right font-semibold tabular-nums">
                                    <Angka v={totalKeluar(r)} />
                                  </td>
                                </tr>
                              ))}
                          </Fragment>
                        );
                      })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal.isOpen && (
        <ModalAddPengeluaran
          modal={modal}
          saving={saving}
          tutupForm={tutupForm}
          f={f}
          set={set}
          setBulan={setBulan}
          m={m}
          stok={stok}
          err={err}
          simpan={simpan}
        />
      )}

      {modalEdit.isOpen && (
        <ModalEditPengeluaran
          modal={modalEdit}
          saving={savingEdit}
          tutupForm={tutupEdit}
          edit={edit}
          setBulan={setBulanEdit}
          err={saveErr}
          simpan={simpanEdit}
        />
      )}

      {konfirmasi.isOpen && (
        <ModalDeletePengeluaran
          konfirmasi={konfirmasi}
          tutupHapus={() => {
            konfirmasi.close();
            setHapus(null);
          }}
          deleting={deleting}
          hapus={hapus}
          err={saveErr}
          hapusData={hapusData}
        />
      )}
    </div>
  );
};

export default Pengeluaran;
