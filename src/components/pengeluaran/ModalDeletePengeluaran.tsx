"use client";

import { rp } from "@/lib/api";
import { Button, Modal } from "@heroui/react";
import type { OverlayState } from "@/type/pengadaanType";
import type { DataPengeluaran } from "@/type/pengeluaranType";

const ModalDeletePengeluaran = ({
  konfirmasi,
  tutupHapus,
  deleting,
  hapus,
  err,
  hapusData,
}: {
  konfirmasi: OverlayState;
  tutupHapus: () => void;
  deleting: boolean;
  hapus: DataPengeluaran | null;
  err: string;
  hapusData: () => void | Promise<void>;
}) => {
  const jumlah = hapus?.bulan.reduce((a, b) => a + b.jumlah, 0) ?? 0;

  return (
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
              <Modal.Heading>Hapus pengeluaran?</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {hapus && (
                <div className="space-y-2 text-sm">
                  <p>
                    Pengeluaran{" "}
                    <span className="font-medium">{hapus.spesifikasi}</span> (
                    {rp(jumlah)} {hapus.satuan} @ Rp {rp(hapus.harga)}) akan
                    dihapus dari PENGELUARAN. Stok barang ini akan kembali
                    tersedia sejumlah itu.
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
              <Button variant="danger" onPress={hapusData} isPending={deleting}>
                Hapus
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default ModalDeletePengeluaran;
