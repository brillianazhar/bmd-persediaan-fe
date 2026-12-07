"use client";

import { Button, Modal } from "@heroui/react";
import { rp } from "@/lib/api";
import type { OverlayState } from "@/type/pengadaanType";
import type { BarisLra } from "@/type/lraType";

export type TargetKeterangan = {
  bulan: number;
  namaBulan: string;
  baris: BarisLra;
};

export const selisihTeks = (v: number) =>
  v === 0 ? "0" : `${v > 0 ? "+" : "−"}${rp(Math.abs(v))}`;

const ModalKeteranganLra = ({
  modal,
  target,
  nilai,
  setNilai,
  saving,
  err,
  simpan,
  tutup,
}: {
  modal: OverlayState;
  target: TargetKeterangan | null;
  nilai: string;
  setNilai: (v: string) => void;
  saving: boolean;
  err: string;
  simpan: () => void | Promise<void>;
  tutup: () => void;
}) => {
  const b = target?.baris;
  return (
    <Modal>
      <Modal.Backdrop
        isOpen={modal.isOpen}
        onOpenChange={(o) => (o ? modal.open() : tutup())}
        isDismissable={!saving}
      >
        <Modal.Container scroll="inside">
          <Modal.Dialog className="sm:max-w-lg">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Keterangan selisih</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {target && b && (
                <div className="space-y-3 text-sm">
                  <div className="rounded-lg bg-default p-3">
                    <p className="font-medium">
                      {target.namaBulan} ·{" "}
                      {[b.kodeSub, b.namaSub].filter(Boolean).join(" - ")}
                    </p>
                    <p className="text-muted">
                      {[b.kodeRek, b.uraian].filter(Boolean).join(" - ")}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2 tabular-nums">
                      <div>
                        <p className="text-muted">LRA</p>
                        <p className="font-semibold">Rp {rp(b.lra)}</p>
                      </div>
                      <div>
                        <p className="text-muted">Pengadaan</p>
                        <p className="font-semibold">Rp {rp(b.pengadaan)}</p>
                      </div>
                      <div>
                        <p className="text-muted">Selisih</p>
                        <p className="font-semibold text-danger">
                          {selisihTeks(b.selisih)}
                        </p>
                      </div>
                    </div>
                  </div>
                  {b.perluTinjau && b.selisihTercatat !== null && (
                    <p className="text-warning">
                      Selisih berubah sejak keterangan ini diisi (saat itu{" "}
                      {selisihTeks(b.selisihTercatat)}). Periksa lagi isinya.
                    </p>
                  )}
                  <label className="block">
                    <span className="mb-1 block font-medium">
                      Penjelasan selisih
                    </span>
                    <textarea
                      value={nilai}
                      onChange={(e) => setNilai(e.target.value)}
                      rows={5}
                      maxLength={1000}
                      placeholder="Contoh: pembelian ATK tanggal 28 belum masuk pengadaan karena barang diterima bulan berikutnya"
                      className="w-full rounded-lg border border-border bg-surface p-3 text-sm outline-none focus:border-accent"
                    />
                    <span className="text-xs text-muted">
                      {nilai.length}/1000. Kosongkan lalu simpan untuk menghapus
                      keterangan.
                    </span>
                  </label>
                </div>
              )}
              {err && (
                <p role="alert" className="mt-3 text-danger">
                  {err}
                </p>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" onPress={tutup} isDisabled={saving}>
                Batal
              </Button>
              <Button variant="primary" onPress={simpan} isPending={saving}>
                Simpan keterangan
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default ModalKeteranganLra;
