"use client";
"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  ListBox,
  SearchField,
  Select,
  Spinner,
  Table,
  useOverlayState,
} from "@heroui/react";
import { api, errMsg, rp } from "@/lib/api";
import { DataMaster, DataPengadaan, FormPengadaan } from "@/type/pengadaanType";
import { Pencil, Plus, Trash } from "lucide-react";
import ModalAddPengadaan from "./ModalAddPengadaan";
import ModalDeletePengadaan from "./ModalDeletePengadaan";

// Tanggal lokal (bukan UTC), hanya dipanggil dari event handler
const hariIni = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const kosong = (tanggal = ""): FormPengadaan => ({
  kodeBarang: "",
  namaBarang: "",
  spesifikasi: "",
  merek: "",
  jumlah: "",
  satuan: "",
  harga: "",
  atribusi: "0",
  kodeSub: "",
  kodeRek: "",
  tanggal,
  bentuk: "",
  penyedia: "",
  nomor: "",
  ket: "",
});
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

// Data baris dari API -> isi form
const dariBaris = (r: DataPengadaan): FormPengadaan => ({
  kodeBarang: r.kodeBarang ?? "",
  namaBarang: r.namaBarang ?? "",
  spesifikasi: r.spesifikasi ?? "",
  merek: r.merek ?? "",
  jumlah: String(r.jumlah ?? ""),
  satuan: r.satuan ?? "",
  harga: String(r.harga ?? ""),
  atribusi: String(r.atribusi || 0),
  kodeSub: String(r.kodeSub ?? ""),
  kodeRek: r.kodeRek ?? "",
  tanggal: r.tanggal ?? "",
  bentuk: r.bentuk ?? "",
  penyedia: r.penyedia ?? "",
  nomor: r.nomor ?? "",
  ket: r.ket ?? "",
});

const Pengadaan = () => {
  const [rows, setRows] = useState<DataPengadaan[] | null>(null);

  const [m, setM] = useState<DataMaster>({
    barang: [],
    rekening: [],
    sub: [],
  });

  const [cari, setCari] = useState("");
  const [bulan, setBulan] = useState("");
  const [subKegiatan, setSubKegiatan] = useState("");
  const [kodeRekening, setKodeRekening] = useState("");
  const [f, setF] = useState<FormPengadaan>(kosong());

  const [edit, setEdit] = useState<{
    baris: number;
    sidik: string;
  } | null>(null);

  const [hapus, setHapus] = useState<DataPengadaan | null>(null);

  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const modal = useOverlayState();
  const konfirmasi = useOverlayState();

  const set = (k: keyof FormPengadaan, v: string) =>
    setF((s) => ({ ...s, [k]: v }));

  const muat = useCallback(() => {
    api
      .get<DataPengadaan[]>("/pengadaan")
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

  const tampil = useMemo(
    () =>
      (rows || []).filter(
        (r) =>
          (!cari ||
            `${r.spesifikasi} ${r.merek} ${r.namaSub} ${r.uraian} ${r.penyedia} ${r.nomor}`
              .toLowerCase()
              .includes(cari.toLowerCase())) &&
          (!bulan || r.tanggal.slice(5, 7) === bulan) &&
          (!subKegiatan || r.kodeSub == subKegiatan) &&
          (!kodeRekening || r.kodeRek == kodeRekening),
      ),
    [rows, cari, bulan, subKegiatan, kodeRekening],
  );

  const namaBarang = useMemo(
    () =>
      Array.from(
        new Set(
          m.barang
            .filter((b) => !f.kodeRek || b.rek === f.kodeRek)
            .map((b) => b.nama),
        ),
      ),
    [m.barang, f.kodeRek],
  );
  const total = (+f.jumlah || 0) * (+f.harga || 0);
  const nilai = total + (+f.atribusi || 0);
  const hargaP = +f.jumlah ? nilai / +f.jumlah : 0;

  const bukaTambah = () => {
    setErr("");
    setEdit(null);
    setF(kosong(hariIni()));
    modal.open();
  };
  const bukaEdit = (r: DataPengadaan) => {
    setErr("");
    setEdit({ baris: r.baris, sidik: r.sidik });
    setF(dariBaris(r));
    modal.open();
  };
  const tutupForm = () => {
    modal.close();
    setEdit(null);
    setF(kosong());
  };
  const bukaHapus = (r: DataPengadaan) => {
    setErr("");
    setHapus(r);
    konfirmasi.open();
  };
  const tutupHapus = () => {
    konfirmasi.close();
    setHapus(null);
  };

  // 409 = data di sheet sudah berubah → muat ulang daftar
  const sudahBerubah = (e: unknown): boolean => {
    if (typeof e !== "object" || e === null || !("response" in e)) {
      return false;
    }

    const response = e.response;

    return (
      typeof response === "object" &&
      response !== null &&
      "status" in response &&
      response.status === 409
    );
  };

  async function simpan() {
    setSaving(true);
    setErr("");
    try {
      const data = {
        ...f,
        jumlah: +f.jumlah,
        harga: +f.harga,
        atribusi: +f.atribusi || 0,
      };
      if (edit) await api.put("/pengadaan", { ...edit, data });
      else await api.post("/pengadaan", data);
      tutupForm();
      setRows(null);
      muat();
    } catch (e) {
      setErr(errMsg(e));
      if (sudahBerubah(e)) {
        tutupForm();
        setRows(null);
        muat();
      }
    } finally {
      setSaving(false);
    }
  }

  async function hapusData(paksa = false) {
    if (!hapus) return;
    setDeleting(true);
    setErr("");
    try {
      await api.delete("/pengadaan", {
        data: { baris: hapus.baris, sidik: hapus.sidik, paksa },
      });
      tutupHapus();
      setRows(null);
      muat();
    } catch (e) {
      setErr(errMsg(e));
      if (sudahBerubah(e)) {
        tutupHapus();
        setRows(null);
        muat();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-6 overflow-hidden rounded-lg bg-white p-5">
        <div className="w-full flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Pengadaan</h1>
            <p className="text-muted">
              Data tersimpan ke Lap Pengadaan dan PEMBELIAN sekaligus.
            </p>
          </div>
        </div>

        <div className="w-full flex justify-between">
          <div className="flex gap-x-3 items-center">
            <SearchField
              name="search"
              aria-label="search-barang"
              value={cari}
              onChange={setCari}
            >
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input placeholder="Search..." />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <Select
              aria-label="Bulan"
              className="w-48"
              placeholder="Semua bulan"
              value={bulan || "all"}
              onChange={(v) => setBulan(v === "all" ? "" : String(v))}
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  <ListBox.Item id="all" textValue="Semua bulan">
                    Semua bulan
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  {BLN.map((b, i) => {
                    const id = String(i + 1).padStart(2, "0");
                    return (
                      <ListBox.Item key={id} id={id} textValue={b}>
                        {b}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    );
                  })}
                </ListBox>
              </Select.Popover>
            </Select>
            <Select
              aria-label="Sub Kegiatan"
              className="w-48 min-w-0 text-ellipsis"
              placeholder="Sub Kegiatan"
              value={subKegiatan || "all"}
              onChange={(v) => setSubKegiatan(v === "all" ? "" : `${v}`)}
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
                  {m.sub.map((b) => {
                    return (
                      <ListBox.Item key={b.kode} id={b.kode} textValue={b.kode}>
                        {`${b.kode} - ${b.nama}`}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    );
                  })}
                </ListBox>
              </Select.Popover>
            </Select>
            <Select
              aria-label="Kode rekening"
              className="w-48 min-w-0 text-ellipsis"
              placeholder="Kode Rekening"
              value={kodeRekening || "all"}
              onChange={(v) => setKodeRekening(v === "all" ? "" : String(v))}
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
                  {m.rekening.map((b) => {
                    return (
                      <ListBox.Item key={b.kode} id={b.kode} textValue={b.kode}>
                        {`${b.kode} - ${b.uraian}`}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    );
                  })}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>
          <Button className="rounded-xl" variant="primary" onPress={bukaTambah}>
            <Plus className="size-4" />
            Pengadaan
          </Button>
        </div>
        {err && !modal.isOpen && !konfirmasi.isOpen && (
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
                <Table.Content aria-label="Daftar pengadaan" className="">
                  <Table.Header className="sticky top-0 z-10">
                    <Table.Column className="text-center" isRowHeader>
                      Tanggal perolehan
                    </Table.Column>
                    <Table.Column className="text-center">
                      Nama barang
                    </Table.Column>
                    <Table.Column className="text-center">Jumlah</Table.Column>
                    <Table.Column className="text-center">Satuan</Table.Column>
                    <Table.Column className="text-center">
                      Harga Satuan
                    </Table.Column>
                    <Table.Column className="text-center">
                      Total Nilai Barang
                    </Table.Column>
                    <Table.Column className="text-center">
                      Kode Sub Kegiatan
                    </Table.Column>
                    <Table.Column className="text-center">
                      Nama Sub Kegiatan
                    </Table.Column>
                    <Table.Column className="text-center">
                      Kode Rekening
                    </Table.Column>
                    <Table.Column className="text-center">
                      Uraian Belanja
                    </Table.Column>
                    <Table.Column className="text-center">Aksi</Table.Column>
                  </Table.Header>
                  <Table.Body
                    renderEmptyState={() => (
                      <p className="p-6 text-center text-muted">
                        Belum ada data pengadaan
                      </p>
                    )}
                  >
                    {tampil.map((r) => (
                      <Table.Row key={r.baris} id={r.baris}>
                        <Table.Cell className="text-center whitespace-nowrap">
                          {r.tanggal}
                        </Table.Cell>
                        <Table.Cell className="text-center font-medium">
                          {r.spesifikasi}
                        </Table.Cell>
                        <Table.Cell className="text-end tabular-nums">
                          {rp(r.jumlah)}
                        </Table.Cell>
                        <Table.Cell className="text-center">
                          {r.satuan}
                        </Table.Cell>
                        <Table.Cell className="text-end tabular-nums">
                          {rp(r.harga)}
                        </Table.Cell>
                        <Table.Cell className="text-end tabular-nums">
                          {rp(r.totalNilai)}
                        </Table.Cell>
                        <Table.Cell className="text-center whitespace-nowrap">
                          {r.kodeSub}
                        </Table.Cell>
                        <Table.Cell className="text-center">
                          {r.namaSub}
                        </Table.Cell>
                        <Table.Cell className="text-center whitespace-nowrap">
                          {r.kodeRek}
                        </Table.Cell>
                        <Table.Cell className="text-center">
                          {r.uraian}
                        </Table.Cell>
                        <Table.Cell>
                          <div className="flex flex-col justify-end gap-2">
                            <Button
                              size="sm"
                              className="rounded-lg"
                              variant="secondary"
                              isIconOnly
                              onPress={() => bukaEdit(r)}
                            >
                              <Pencil className="size-3" />
                            </Button>
                            <Button
                              size="sm"
                              className="rounded-lg"
                              variant="danger"
                              isIconOnly
                              onPress={() => bukaHapus(r)}
                            >
                              <Trash className="size-3" />
                            </Button>
                          </div>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>
          </div>
        )}

        {/* Form tambah / edit */}
        {modal.isOpen && (
          <ModalAddPengadaan
            modal={modal}
            saving={saving}
            tutupForm={tutupForm}
            edit={edit}
            f={f}
            set={set}
            m={m}
            namaBarang={namaBarang}
            err={err}
            simpan={simpan}
            total={total}
            nilai={nilai}
            hargaP={hargaP}
          />
        )}

        {/* Konfirmasi hapus */}
        {konfirmasi.isOpen && (
          <ModalDeletePengadaan
            konfirmasi={konfirmasi}
            tutupHapus={tutupHapus}
            deleting={deleting}
            hapus={hapus}
            err={err}
            hapusData={hapusData}
          />
        )}
      </div>
    </div>
  );
};

export default Pengadaan;
