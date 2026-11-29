"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  ComboBox,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  Spinner,
  Table,
  TextField,
  useOverlayState,
} from "@heroui/react";
import { api, errMsg, rp } from "@/lib/api";
import type { DataMaster } from "@/type/pengadaanType";
import type { DataPembelian, FormSaldo } from "@/type/pembelianType";
import Pick from "../form-fields/Pick";
import Field from "../form-fields/Field";
import { Pencil, Trash } from "lucide-react";

const KOSONG: FormSaldo = {
  kodeRek: "",
  kodeSub: "",
  spesifikasi: "",
  satuan: "",
  jumlah: "",
  harga: "",
};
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

// 409 = data di sheet sudah berubah → muat ulang daftar
const sudahBerubah = (e: unknown): boolean => {
  if (typeof e !== "object" || e === null || !("response" in e)) return false;
  const response = e.response;
  return (
    typeof response === "object" &&
    response !== null &&
    "status" in response &&
    response.status === 409
  );
};

function Filter({
  label,
  value,
  onChange,
  items,
  semua,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { id: string; text: string }[];
  semua: string;
  className?: string;
}) {
  return (
    <Select
      aria-label={label}
      className={className}
      placeholder={semua}
      value={value || "all"}
      onChange={(v) => onChange(v === "all" ? "" : String(v))}
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          <ListBox.Item id="all" textValue={semua}>
            {semua}
            <ListBox.ItemIndicator />
          </ListBox.Item>
          {items.map((i) => (
            <ListBox.Item key={i.id} id={i.id} textValue={i.text}>
              {i.text}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export default function Pembelian() {
  const [rows, setRows] = useState<DataPembelian[] | null>(null);
  const [m, setM] = useState<DataMaster>({ barang: [], rekening: [], sub: [] });
  const [cari, setCari] = useState("");
  const [fRek, setFRek] = useState("");
  const [fSub, setFSub] = useState("");
  const [f, setF] = useState<FormSaldo>(KOSONG);
  const [edit, setEdit] = useState<{
    baris: number;
    sidik: string;
    adaPengadaan: boolean;
  } | null>(null);
  const [hapus, setHapus] = useState<DataPembelian | null>(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const modal = useOverlayState();
  const konfirmasi = useOverlayState();
  const set = (k: keyof FormSaldo, v: string) =>
    setF((s) => ({ ...s, [k]: v }));

  const muat = useCallback(() => {
    api
      .get<DataPembelian[]>("/pembelian")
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

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) =>
        (!q || r.spesifikasi.toLowerCase().includes(q)) &&
        (!fRek || r.kodeRek === fRek) &&
        (!fSub || r.kodeSub === fSub),
    );
  }, [rows, cari, fRek, fSub]);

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

  // Tambah saldo awal. Dari tombol di baris: identitas dan harga terisi,
  // sehingga saldo awal masuk ke baris yang sama.
  const bukaTambah = (r?: DataPembelian) => {
    setErr("");
    setEdit(null);
    // setF(
    //   r
    //     ? {
    //         kodeRek: r.kodeRek,
    //         kodeSub: r.kodeSub,
    //         spesifikasi: r.spesifikasi,
    //         satuan: r.satuan,
    //         jumlah: "",
    //         harga: r.harga ? String(r.harga) : "",
    //       }
    //     : KOSONG,
    // );
    setF(KOSONG);
    modal.open();
  };
  const bukaEdit = (r: DataPembelian) => {
    if (!r.saldoAwal) return;
    setErr("");
    setEdit({
      baris: r.baris,
      sidik: r.saldoAwal.sidik,
      adaPengadaan: r.adaPengadaan,
    });
    setF({
      kodeRek: r.kodeRek,
      kodeSub: r.kodeSub,
      spesifikasi: r.spesifikasi,
      satuan: r.satuan,
      jumlah: String(r.saldoAwal.jumlah),
      harga: String(r.saldoAwal.harga),
    });
    modal.open();
  };
  const tutupForm = () => {
    modal.close();
    setEdit(null);
    setF(KOSONG);
  };
  const bukaHapus = (r: DataPembelian) => {
    setErr("");
    setHapus(r);
    konfirmasi.open();
  };
  const tutupHapus = () => {
    konfirmasi.close();
    setHapus(null);
  };
  const segarkan = () => {
    setRows(null);
    muat();
  };

  async function simpan() {
    setSaving(true);
    setErr("");
    try {
      const data = { ...f, jumlah: +f.jumlah, harga: +f.harga };
      if (edit)
        await api.put("/saldo-awal", {
          baris: edit.baris,
          sidik: edit.sidik,
          data,
        });
      else await api.post("/saldo-awal", data);
      tutupForm();
      segarkan();
    } catch (e) {
      setErr(errMsg(e));
      if (sudahBerubah(e)) {
        tutupForm();
        segarkan();
      }
    } finally {
      setSaving(false);
    }
  }

  async function hapusData() {
    if (!hapus?.saldoAwal) return;
    setDeleting(true);
    setErr("");
    try {
      await api.delete("/saldo-awal", {
        data: { baris: hapus.baris, sidik: hapus.saldoAwal.sidik },
      });
      tutupHapus();
      segarkan();
    } catch (e) {
      setErr(errMsg(e));
      if (sudahBerubah(e)) {
        tutupHapus();
        segarkan();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pembelian</h1>
          <p className="text-muted">
            Rekap sheet PEMBELIAN. Pengadaan masuk otomatis per bulan dari
            halaman Pengadaan, saldo awal diinput di sini.
          </p>
        </div>
        <Button variant="primary" onPress={() => bukaTambah()}>
          Tambah saldo awal
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <TextField
          aria-label="Cari nama barang"
          className="w-full max-w-xs"
          value={cari}
          onChange={setCari}
        >
          <Input placeholder="Cari nama barang" />
        </TextField>
        <Filter
          label="Filter kode rekening"
          className="w-full max-w-sm"
          semua="Semua kode rekening"
          value={fRek}
          onChange={setFRek}
          items={m.rekening.map((r) => ({
            id: r.kode,
            text: `${r.kode} – ${r.uraian}`,
          }))}
        />
        <Filter
          label="Filter kode sub kegiatan"
          className="w-full max-w-sm"
          semua="Semua sub kegiatan"
          value={fSub}
          onChange={setFSub}
          items={m.sub.map((s) => ({
            id: s.kode,
            text: `${s.kode} – ${s.nama}`,
          }))}
        />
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
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Daftar pembelian">
              <Table.Header>
                <Table.Column className="text-center">
                  Aksi Saldo Awal
                </Table.Column>
                {/* <Table.Column className="text-center">
                  Kode Sub Kegiatan
                </Table.Column> */}
                <Table.Column className="text-center">
                  Sub Kegiatan
                </Table.Column>
                <Table.Column className="text-center">
                  Kode Rekening
                </Table.Column>
                <Table.Column className="text-center" isRowHeader>
                  Nama Barang
                </Table.Column>
                <Table.Column className="text-center">Satuan</Table.Column>
                <Table.Column className="text-center">
                  Harga Satuan
                </Table.Column>
                <Table.Column className="text-center">
                  {`Saldo Awal (Jumlah)`}
                </Table.Column>
                <Table.Column className="text-center">
                  {`Saldo Awal (Total)`}
                </Table.Column>
                {BLN.flatMap((b) => [
                  <Table.Column key={`${b}-j`} className="text-center">
                    {`${b} Jumlah`}
                  </Table.Column>,
                  <Table.Column key={`${b}-t`} className="text-center">
                    {`${b} Total`}
                  </Table.Column>,
                ])}
                <Table.Column className="text-center">
                  Total Jumlah
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <p className="p-6 text-center text-muted">
                    Belum ada data pembelian
                  </p>
                )}
              >
                {tampil.map((r) => (
                  <Table.Row key={r.baris} id={r.baris}>
                    <Table.Cell>
                      <div className="flex gap-1">
                        {
                          r.saldoAwal && (
                            <div className="flex flex-col">
                              <Button
                                size="sm"
                                variant="ghost"
                                isIconOnly
                                onPress={() => bukaEdit(r)}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                isIconOnly
                                onPress={() => bukaHapus(r)}
                              >
                                <Trash className="size-4 text-red-600" />
                              </Button>
                            </div>
                          )
                          // : (
                          //   <Button
                          //     size="sm"
                          //     variant="tertiary"
                          //     onPress={() => bukaTambah(r)}
                          //   >
                          //     Tambah saldo awal
                          //   </Button>
                          // )
                        }
                      </div>
                    </Table.Cell>
                    {/* <Table.Cell className="whitespace-nowrap">
                      {r.kodeSub}
                    </Table.Cell> */}
                    <Table.Cell>{r.namaSub}</Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      {r.kodeRek}
                    </Table.Cell>
                    <Table.Cell>{r.spesifikasi}</Table.Cell>
                    <Table.Cell>{r.satuan}</Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {angka(r.harga)}
                    </Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {angka(r.saldoAwal?.jumlah ?? 0)}
                    </Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {angka(r.saldoAwal?.total ?? 0)}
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
                    <Table.Cell className="text-end tabular-nums">
                      {angka(r.totalJumlah)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      )}

      {/* Form tambah / edit saldo awal */}
      <Modal>
        <Modal.Backdrop
          isOpen={modal.isOpen}
          onOpenChange={(o) => (o ? modal.open() : tutupForm())}
          isDismissable={!saving}
        >
          <Modal.Container scroll="inside">
            <Modal.Dialog className="sm:max-w-2xl">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>
                  {edit ? "Edit saldo awal" : "Tambah saldo awal"}
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                {edit?.adaPengadaan && (
                  <p className="mb-3 rounded-lg bg-default p-3 text-sm">
                    Barang ini sudah punya data pengadaan di baris yang sama.
                    Kalau barang, sub kegiatan, atau harga diubah, saldo awal
                    dipindah ke baris lain dan data pengadaan tetap di baris
                    semula.
                  </p>
                )}
                <div className="grid gap-4 p-1 md:grid-cols-2">
                  <Pick
                    label="Kode rekening"
                    required
                    value={f.kodeRek}
                    onChange={(v) => set("kodeRek", v)}
                    items={m.rekening.map((r) => ({
                      id: r.kode,
                      text: `${r.kode} – ${r.uraian}`,
                    }))}
                  />
                  <Pick
                    label="Sub kegiatan"
                    required
                    value={f.kodeSub}
                    onChange={(v) => set("kodeSub", v)}
                    placeholder={
                      m.sub.length ? "Pilih" : "Isi sheet “Sub Kegiatan” dulu"
                    }
                    items={m.sub.map((s) => ({ id: s.kode, text: s.nama }))}
                  />
                  <ComboBox
                    className="md:col-span-2"
                    fullWidth
                    isRequired
                    allowsCustomValue
                    inputValue={f.spesifikasi}
                    onInputChange={(v) => set("spesifikasi", v)}
                    onSelectionChange={(k) =>
                      k && set("spesifikasi", String(k))
                    }
                  >
                    <Label>Nama barang</Label>
                    <ComboBox.InputGroup>
                      <Input placeholder="Ketik atau pilih dari daftar" />
                      <ComboBox.Trigger />
                    </ComboBox.InputGroup>
                    <ComboBox.Popover>
                      <ListBox>
                        {namaBarang.map((n) => (
                          <ListBox.Item key={n} id={n} textValue={n}>
                            {n}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </ComboBox.Popover>
                  </ComboBox>
                  <Field
                    label="Satuan"
                    required
                    value={f.satuan}
                    onChange={(v) => set("satuan", v)}
                  />
                  <Field
                    label="Jumlah"
                    type="number"
                    required
                    value={f.jumlah}
                    onChange={(v) => set("jumlah", v)}
                  />
                  <Field
                    label="Harga satuan (Rp)"
                    type="number"
                    required
                    value={f.harga}
                    onChange={(v) => set("harga", v)}
                  />
                </div>
                <div className="mt-4 rounded-lg bg-default p-3 text-sm">
                  <p className="text-muted">Total saldo awal</p>
                  <p className="font-semibold tabular-nums">Rp {rp(total)}</p>
                </div>
                {err && (
                  <p role="alert" className="mt-3 text-danger">
                    {err}
                  </p>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="tertiary"
                  onPress={tutupForm}
                  isDisabled={saving}
                >
                  Batal
                </Button>
                <Button variant="primary" onPress={simpan} isPending={saving}>
                  {edit ? "Simpan perubahan" : "Simpan saldo awal"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* Konfirmasi hapus saldo awal */}
      <Modal>
        <Modal.Backdrop
          isOpen={konfirmasi.isOpen}
          onOpenChange={(o) => (o ? konfirmasi.open() : tutupHapus())}
          isDismissable={!deleting}
        >
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-md">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>Hapus saldo awal?</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                {hapus?.saldoAwal && (
                  <div className="space-y-2 text-sm">
                    <p>
                      Saldo awal{" "}
                      <span className="font-medium">{hapus.spesifikasi}</span> (
                      {rp(hapus.saldoAwal.jumlah)} {hapus.satuan} @ Rp{" "}
                      {rp(hapus.saldoAwal.harga)}) akan dihapus dari sheet
                      PEMBELIAN.
                    </p>
                    {hapus.adaPengadaan && (
                      <p className="text-muted">
                        Data pengadaan di baris yang sama tidak ikut terhapus.
                      </p>
                    )}
                  </div>
                )}
                {err && (
                  <p role="alert" className="mt-3 text-danger">
                    {err}
                  </p>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="tertiary"
                  onPress={tutupHapus}
                  isDisabled={deleting}
                >
                  Batal
                </Button>
                <Button
                  variant="danger"
                  onPress={hapusData}
                  isPending={deleting}
                >
                  Hapus
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
