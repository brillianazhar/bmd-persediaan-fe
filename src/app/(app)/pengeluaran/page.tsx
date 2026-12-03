"use client";
import {
  Button,
  SearchField,
  Spinner,
  Table,
  useOverlayState,
} from "@heroui/react";
import { Pencil, Plus, Trash } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { DataMaster } from "@/type/pengadaanType";
import { useCallback, useEffect, useMemo, useState } from "react";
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

// Angka 0 dibiarkan kosong, seperti di sheet
const angka = (v: number) => (v ? rp(v) : "");

const kosong = (): FormPengeluaran => ({
  kodeRek: "",
  kodeSub: "",
  spesifikasi: "",
  satuan: "",
  bulan: Array.from({ length: 12 }, () => ""),
});

export default function Page() {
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

  // Nama barang dari master, dipersempit menurut kode rekening yang dipilih
  // const namaBarang = useMemo(
  //   () =>
  //     Array.from(
  //       new Set(
  //         m.barang
  //           .filter((b) => !f.kodeRek || b.rek === f.kodeRek)
  //           .map((b) => b.nama),
  //       ),
  //     ),
  //   [m.barang, f.kodeRek],
  // );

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
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-6 overflow-hidden rounded-lg bg-surface p-5">
        <div>
          <h1 className="text-2xl font-semibold">Pengeluaran</h1>
          <p className="text-muted">Rekap sheet PENGELUARAN per bulan.</p>
        </div>

        <div className="w-full flex justify-between gap-3">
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
          </div>
          <Button className="rounded-xl" variant="primary" onPress={bukaTambah}>
            <Plus className="size-4" />
            Pengeluaran
          </Button>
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
          <div className="h-full overflow-auto">
            <Table className="h-full">
              <Table.ScrollContainer>
                <Table.Content aria-label="Daftar pengeluaran" className="">
                  <Table.Header className="sticky top-0 z-10">
                    <Table.Column className="text-center">Aksi</Table.Column>
                    <Table.Column>Kode rekening</Table.Column>
                    <Table.Column isRowHeader>Nama barang</Table.Column>
                    <Table.Column>Satuan</Table.Column>
                    <Table.Column className="text-end">
                      Harga satuan
                    </Table.Column>
                    <Table.Column>Kode sub kegiatan</Table.Column>
                    <Table.Column>Nama sub kegiatan</Table.Column>
                    {BLN.flatMap((b) => [
                      <Table.Column key={`${b}-j`} className="text-end">
                        {b} jumlah
                      </Table.Column>,
                      <Table.Column key={`${b}-t`} className="text-end">
                        {b} total
                      </Table.Column>,
                    ])}
                    <Table.Column className="text-end">
                      Jumlah pengeluaran
                    </Table.Column>
                  </Table.Header>
                  <Table.Body
                    renderEmptyState={() => (
                      <p className="p-6 text-center text-muted">
                        Belum ada data pengeluaran
                      </p>
                    )}
                  >
                    {tampil.map((r) => (
                      <Table.Row key={r.baris} id={r.baris}>
                        <Table.Cell>
                          <div className="flex justify-center gap-2">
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
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap">
                          {r.kodeRek}
                        </Table.Cell>
                        <Table.Cell className="min-w-56 font-medium">
                          {r.spesifikasi}
                        </Table.Cell>
                        <Table.Cell>{r.satuan}</Table.Cell>
                        <Table.Cell className="text-end tabular-nums">
                          {angka(r.harga)}
                        </Table.Cell>
                        <Table.Cell className="whitespace-nowrap">
                          {r.kodeSub}
                        </Table.Cell>
                        <Table.Cell className="min-w-56">
                          {r.namaSub}
                        </Table.Cell>
                        {r.bulan.flatMap((b, i) => [
                          <Table.Cell
                            key={`j${i}`}
                            className="text-end tabular-nums"
                          >
                            {angka(b.jumlah)}
                          </Table.Cell>,
                          <Table.Cell
                            key={`t${i}`}
                            className="text-end tabular-nums"
                          >
                            {angka(b.total)}
                          </Table.Cell>,
                        ])}
                        <Table.Cell className="text-end font-medium tabular-nums">
                          {angka(r.totalJumlah)}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          </div>
        )}
      </div>

      {modal.isOpen && (
        <ModalAddPengeluaran
          modal={modal}
          saving={saving}
          tutupForm={tutupForm}
          f={f}
          set={set}
          setBulan={setBulan}
          m={m}
          // namaBarang={namaBarang}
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
}
