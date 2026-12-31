"use client";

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
import React from "react";
import Field from "../form-fields/Field";
import Pick from "../form-fields/Pick";
import type {
  DataMaster,
  FormPengadaan,
  OverlayState,
} from "@/type/pengadaanType";
import { rp } from "@/lib/api";

const ModalAddPengadaan = ({
  modal,
  saving,
  tutupForm,
  edit,
  f,
  set,
  m,
  namaBarang,
  err,
  simpan,
  total,
  nilai,
  hargaP,
}: {
  modal: OverlayState;
  saving: boolean;
  tutupForm: () => void;
  edit: { baris: number; sidik: string } | null;
  f: FormPengadaan;
  set: (k: keyof FormPengadaan, v: string) => void;
  m: DataMaster;
  namaBarang: string[];
  err: string;
  simpan: () => void | Promise<void>;
  total: number;
  nilai: number;
  hargaP: number;
}) => {
  return (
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
                  onChange={(v: string) => {
                    if (v !== f.kodeRek) set("spesifikasi", "");
                    set("kodeRek", v);
                  }}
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
                  onSelectionChange={(k) => k && set("spesifikasi", String(k))}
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
                {/* <Field
                  label="Kode barang"
                  value={f.kodeBarang}
                  onChange={(v: string) => set("kodeBarang", v)}
                />
                <Field
                  label="Nama barang (penggolongan)"
                  value={f.namaBarang}
                  onChange={(v: string) => set("namaBarang", v)}
                /> */}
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
                  <p className="text-muted">Total Nilai Barang</p>
                  <p className="font-semibold tabular-nums">
                    Rp {rp(total) || 0}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Nilai Perolehan</p>
                  <p className="font-semibold tabular-nums">
                    Rp {rp(nilai) || 0}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Harga Satuan Perolehan</p>
                  <p className="font-semibold tabular-nums">
                    Rp {rp(hargaP) || 0}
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
  );
};

export default ModalAddPengadaan;
