"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  ComboBox,
  Input,
  Label,
  ListBox,
  Modal,
  SearchField,
  Select,
  Spinner,
  Table,
  TextField,
  useOverlayState,
} from "@heroui/react";
import { api, errMsg, rp } from "@/lib/api";
import {
  DataMaster,
  DataPengadaan,
  FieldProps,
  FormPengadaan,
  PickProps,
} from "@/type/pengadaanType";
import { Pencil, Trash } from "lucide-react";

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

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  className,
}: FieldProps) {
  return (
    <TextField
      fullWidth
      isRequired={required}
      type={type}
      value={value}
      onChange={onChange}
      className={className}
    >
      <Label>{label}</Label>
      <Input min={type === "number" ? 0 : undefined} />
    </TextField>
  );
}

function Pick({
  label,
  value,
  onChange,
  items,
  required,
  className,
  placeholder = "Pilih",
}: PickProps) {
  return (
    <Select
      fullWidth
      isRequired={required}
      className={className}
      placeholder={placeholder}
      aria-label={label}
      value={value || null}
      onChange={(v) => onChange(v ? String(v) : "")}
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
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

export default function Pengadaan() {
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pengadaan</h1>
          <p className="text-muted">
            Data tersimpan ke Lap Pengadaan dan PEMBELIAN sekaligus.
          </p>
        </div>
        <Button variant="primary" onPress={bukaTambah}>
          Tambah pengadaan
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {/* <TextField
          aria-label="Cari"
          className="w-full max-w-sm"
          value={cari}
          onChange={setCari}
        >
          <Input placeholder="Cari barang ..." />
        </TextField> */}
        <SearchField
          name="search"
          aria-label="search-barang"
          value={cari}
          onChange={setCari}
        >
          {/* <Label>Search</Label> */}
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
            <Table.Content aria-label="Daftar pengadaan" className="">
              <Table.Header>
                <Table.Column className="text-center" isRowHeader>
                  Tanggal perolehan
                </Table.Column>
                <Table.Column className="text-center">Nama barang</Table.Column>
                <Table.Column className="text-center">Merek/Tipe</Table.Column>
                <Table.Column className="text-end">Jumlah</Table.Column>
                <Table.Column className="text-center">Satuan</Table.Column>
                <Table.Column className="text-end">Harga satuan</Table.Column>
                <Table.Column className="text-end">
                  Total nilai barang
                </Table.Column>
                <Table.Column className="text-center">
                  Kode sub kegiatan
                </Table.Column>
                <Table.Column className="text-center">
                  Nama sub kegiatan
                </Table.Column>
                <Table.Column className="text-center">
                  Kode rekening
                </Table.Column>
                <Table.Column className="text-center">
                  Uraian belanja
                </Table.Column>
                {/* <Table.Column>Bentuk kontrak</Table.Column>
                <Table.Column>Nama penyedia</Table.Column>
                <Table.Column>Nomor</Table.Column>
                <Table.Column>Keterangan</Table.Column> */}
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
                    <Table.Cell className="text-center">{r.merek}</Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.jumlah)}
                    </Table.Cell>
                    <Table.Cell className="text-center">{r.satuan}</Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.harga)}
                    </Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.totalNilai)}
                    </Table.Cell>
                    <Table.Cell className="text-center whitespace-nowrap">
                      {r.kodeSub}
                    </Table.Cell>
                    <Table.Cell className="text-center">{r.namaSub}</Table.Cell>
                    <Table.Cell className="text-center whitespace-nowrap">
                      {r.kodeRek}
                    </Table.Cell>
                    <Table.Cell className="text-center">{r.uraian}</Table.Cell>
                    {/* <Table.Cell>{r.bentuk}</Table.Cell>
                    <Table.Cell className="min-w-40">{r.penyedia}</Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      {r.nomor}
                    </Table.Cell>
                    <Table.Cell className="min-w-40">{r.ket}</Table.Cell> */}
                    <Table.Cell>
                      <div className="flex justify-end gap-1">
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
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      )}

      {/* Form tambah / edit */}
      <Modal>
        <Modal.Backdrop
          isOpen={modal.isOpen}
          onOpenChange={(o) => (o ? modal.open() : tutupForm())}
          isDismissable={!saving}
        >
          <Modal.Container scroll="inside">
            <Modal.Dialog className="sm:max-w-4xl">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>
                  {edit ? "Edit pengadaan" : "Tambah pengadaan"}
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <div className="grid gap-4 p-1 md:grid-cols-3">
                  <Field
                    label="Tanggal perolehan"
                    type="date"
                    required
                    value={f.tanggal}
                    onChange={(v: string) => set("tanggal", v)}
                  />
                  <Pick
                    label="Kode rekening"
                    required
                    value={f.kodeRek}
                    onChange={(v: string) => set("kodeRek", v)}
                    items={m.rekening.map((r) => ({
                      id: r.kode,
                      text: `${r.kode} – ${r.uraian}`,
                    }))}
                  />
                  <Pick
                    label="Sub kegiatan"
                    required
                    value={f.kodeSub}
                    onChange={(v: string) => set("kodeSub", v)}
                    placeholder={
                      m.sub.length ? "Pilih" : "Isi sheet “Sub Kegiatan” dulu"
                    }
                    items={m.sub.map((s) => ({
                      id: s.kode,
                      text: s.nama,
                    }))}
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
                    <Label>Spesifikasi nama barang</Label>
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
                    label="Merek/Tipe"
                    value={f.merek}
                    onChange={(v: string) => set("merek", v)}
                  />
                  <Field
                    label="Kode barang"
                    value={f.kodeBarang}
                    onChange={(v: string) => set("kodeBarang", v)}
                  />
                  <Field
                    label="Nama barang (penggolongan)"
                    value={f.namaBarang}
                    onChange={(v: string) => set("namaBarang", v)}
                  />
                  <Field
                    label="Satuan"
                    required
                    value={f.satuan}
                    onChange={(v: string) => set("satuan", v)}
                  />
                  <Field
                    label="Jumlah"
                    type="number"
                    required
                    value={f.jumlah}
                    onChange={(v: string) => set("jumlah", v)}
                  />
                  <Field
                    label="Harga satuan (Rp)"
                    type="number"
                    required
                    value={f.harga}
                    onChange={(v: string) => set("harga", v)}
                  />
                  <Field
                    label="Biaya atribusi (Rp)"
                    type="number"
                    value={f.atribusi}
                    onChange={(v: string) => set("atribusi", v)}
                  />
                  <Field
                    label="Bentuk kontrak"
                    value={f.bentuk}
                    onChange={(v: string) => set("bentuk", v)}
                  />
                  <Field
                    label="Nama penyedia"
                    value={f.penyedia}
                    onChange={(v: string) => set("penyedia", v)}
                  />
                  <Field
                    label="Nomor dokumen"
                    value={f.nomor}
                    onChange={(v: string) => set("nomor", v)}
                  />
                  <Field
                    className="md:col-span-3"
                    label="Keterangan"
                    value={f.ket}
                    onChange={(v: string) => set("ket", v)}
                  />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-default p-3 text-sm">
                  <div>
                    <p className="text-muted">Total nilai barang</p>
                    <p className="font-semibold tabular-nums">Rp {rp(total)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Nilai perolehan</p>
                    <p className="font-semibold tabular-nums">Rp {rp(nilai)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Harga satuan perolehan</p>
                    <p className="font-semibold tabular-nums">
                      Rp {rp(hargaP)}
                    </p>
                  </div>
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
                  {edit ? "Simpan perubahan" : "Simpan pengadaan"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* Konfirmasi hapus */}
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
                <Modal.Heading>Hapus pengadaan?</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                {hapus && (
                  <div className="space-y-2 text-sm">
                    <p>
                      <span className="font-medium">{hapus.spesifikasi}</span> (
                      {rp(hapus.jumlah)} {hapus.satuan}) tanggal {hapus.tanggal}{" "}
                      akan dihapus dari Lap Pengadaan, dan jumlahnya dikurangi
                      dari PEMBELIAN.
                    </p>
                    <p className="text-muted">
                      Tindakan ini tidak bisa dibatalkan dari aplikasi.
                    </p>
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
                {/* Hanya muncul setelah baris PEMBELIAN gagal ditemukan */}
                {err.includes("PEMBELIAN") &&
                  err.includes("tidak ditemukan") && (
                    <Button
                      variant="secondary"
                      onPress={() => hapusData(true)}
                      isDisabled={deleting}
                    >
                      Hapus tanpa ubah PEMBELIAN
                    </Button>
                  )}
                <Button
                  variant="danger"
                  onPress={() => hapusData(false)}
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
