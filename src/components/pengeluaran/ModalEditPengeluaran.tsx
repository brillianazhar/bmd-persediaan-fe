"use client";

import { useMemo } from "react";
import { Button, Modal } from "@heroui/react";
import { rp } from "@/lib/api";
import { hitungBatas } from "@/lib/batas-bulan";
import type { OverlayState } from "@/type/pengadaanType";
import Field from "../form-fields/Field";
import { EditPengeluaran } from "@/type/pengeluaranType";

const BULAN_PANJANG = [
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

const ModalEditPengeluaran = ({
  modal,
  saving,
  tutupForm,
  edit,
  setBulan,
  err,
  simpan,
}: {
  modal: OverlayState;
  saving: boolean;
  tutupForm: () => void;
  edit: EditPengeluaran | null;
  setBulan: (i: number, v: string) => void;
  err: string;
  simpan: () => void | Promise<void>;
}) => {
  const jumlahSemua = (edit?.bulan ?? []).reduce((a, v) => a + (+v || 0), 0);

  const kapasitas = edit?.kapasitas;
  const bulan = edit?.bulan;

  const batas = useMemo(
    () =>
      kapasitas && kapasitas.length === 12
        ? hitungBatas(
            kapasitas,
            Array.from({ length: 12 }, (_, i) => +(bulan?.[i] ?? "") || 0),
          )
        : null,
    [kapasitas, bulan],
  );
  const dimuat = edit?.kapasitas !== null;
  const lebih = !!batas?.adaLebih;

  return (
    <Modal>
      <Modal.Backdrop
        isOpen={modal.isOpen}
        onOpenChange={(o) => (o ? modal.open() : tutupForm())}
        isDismissable={!saving}
      >
        <Modal.Container scroll="inside">
          <Modal.Dialog className="sm:max-w-3xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Edit pengeluaran</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {edit && (
                <>
                  <div className="mb-4 rounded-lg bg-default p-3 text-sm">
                    <p className="font-medium">{edit.nama}</p>
                    <p className="text-muted">
                      Satuan: {edit.satuan}. Kode rekening, sub kegiatan, dan
                      harga tidak bisa diubah dari sini.
                    </p>
                  </div>

                  <p className="mb-2 text-sm font-medium">
                    Jumlah per bulan (kosongkan bulan yang tidak ada
                    pengeluaran)
                  </p>
                  <div className="grid gap-3 p-1 sm:grid-cols-2 md:grid-cols-4">
                    {BULAN_PANJANG.map((b, i) => (
                      <div key={b}>
                        <Field
                          label={b}
                          type="number"
                          value={edit.bulan[i] ?? ""}
                          onChange={(v) => setBulan(i, v)}
                        />
                        {batas ? (
                          <p
                            className={`mt-1 text-xs tabular-nums ${
                              batas.lebih[i] ? "text-danger" : "text-muted"
                            }`}
                          >
                            maks {rp(batas.maks[i] ?? 0)}
                          </p>
                        ) : (
                          !dimuat && (
                            <p className="mt-1 text-xs text-muted">memuat…</p>
                          )
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-lg bg-default p-3 text-sm">
                    <p className="text-muted">Jumlah pengeluaran</p>
                    <p className="font-semibold tabular-nums">
                      {rp(jumlahSemua)} {edit.satuan}
                    </p>
                  </div>
                  {lebih && (
                    <p role="alert" className="mt-3 text-danger">
                      Jumlah pengeluaran melebihi batas pada salah satu bulan.
                      Lihat angka maks di bawah tiap bulan.
                    </p>
                  )}
                </>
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
                onPress={tutupForm}
                isDisabled={saving}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                onPress={simpan}
                isPending={saving}
                isDisabled={!dimuat || lebih}
              >
                Simpan perubahan
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default ModalEditPengeluaran;
