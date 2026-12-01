"use client";

import { rp } from "@/lib/api";
import { Button, Modal } from "@heroui/react";
import React from "react";
import type { DataPengadaan, OverlayState } from "@/type/pengadaanType";

const ModalDeletePengadaan = ({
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
  hapus: DataPengadaan | null;
  err: string;
  hapusData: (paksa?: boolean) => void | Promise<void>;
}) => {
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
              {err.includes("PEMBELIAN") && err.includes("tidak ditemukan") && (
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
  );
};

export default ModalDeletePengadaan;
