"use client";
import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { api, errMsg } from "@/lib/api";
import type { OverlayState } from "@/type/pengadaanType";
import type { FormBeritaAcara } from "@/type/beritaAcaraType";
import Field from "../form-fields/Field";

const kosong = (): FormBeritaAcara => ({
  nomor: "",
  tanggalSingkat: "",
  kalimatTanggal:
    "Pada hari ini ……. tanggal ……. yang bertanda tangan di bawah ini:",
  pbp: { nama: "", nip: "", pangkatGol: "", jabatan: "" },
  kpb: { nama: "", nip: "" },
});

const ModalBeritaAcara = ({ modal }: { modal: OverlayState }) => {
  const [f, setF] = useState<FormBeritaAcara>(kosong());
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function unduh() {
    setSaving(true);
    setErr("");
    try {
      const res = await api.post("/stock-opname/berita-acara", f, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Berita-Acara-Stock-Opname.xlsx";
      a.click();
      URL.revokeObjectURL(url);
      modal.close();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal>
      <Modal.Backdrop
        isOpen={modal.isOpen}
        onOpenChange={(o) => o && modal.open()}
        isDismissable={!saving}
      >
        <Modal.Container scroll="inside">
          <Modal.Dialog className="sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Download Berita Acara Stock Opname</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Nomor BA"
                  value={f.nomor}
                  onChange={(v) => setF((s) => ({ ...s, nomor: v }))}
                />
                <Field
                  label="Tanggal singkat (mis. 31 Desember 2026)"
                  value={f.tanggalSingkat}
                  onChange={(v) => setF((s) => ({ ...s, tanggalSingkat: v }))}
                />
              </div>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  Kalimat tanggal (Sampul)
                </span>
                <textarea
                  value={f.kalimatTanggal}
                  onChange={(e) =>
                    setF((s) => ({ ...s, kalimatTanggal: e.target.value }))
                  }
                  rows={3}
                  className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
                />
              </label>

              <p className="font-medium text-sm">
                Pengurus Barang Pembantu (PBP)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Nama"
                  value={f.pbp.nama}
                  onChange={(v) =>
                    setF((s) => ({ ...s, pbp: { ...s.pbp, nama: v } }))
                  }
                />
                <Field
                  label="NIP"
                  value={f.pbp.nip}
                  onChange={(v) =>
                    setF((s) => ({ ...s, pbp: { ...s.pbp, nip: v } }))
                  }
                />
                <Field
                  label="Pangkat/Gol"
                  value={f.pbp.pangkatGol}
                  onChange={(v) =>
                    setF((s) => ({ ...s, pbp: { ...s.pbp, pangkatGol: v } }))
                  }
                />
                <Field
                  label="Jabatan"
                  value={f.pbp.jabatan}
                  onChange={(v) =>
                    setF((s) => ({ ...s, pbp: { ...s.pbp, jabatan: v } }))
                  }
                />
              </div>

              <p className="font-medium text-sm">Kuasa Pengguna Barang (KPB)</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Nama"
                  value={f.kpb.nama}
                  onChange={(v) =>
                    setF((s) => ({ ...s, kpb: { ...s.kpb, nama: v } }))
                  }
                />
                <Field
                  label="NIP"
                  value={f.kpb.nip}
                  onChange={(v) =>
                    setF((s) => ({ ...s, kpb: { ...s.kpb, nip: v } }))
                  }
                />
              </div>

              {err && (
                <p role="alert" className="text-danger">
                  {err}
                </p>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button
                variant="tertiary"
                onPress={modal.close}
                isDisabled={saving}
              >
                Batal
              </Button>
              <Button variant="primary" onPress={unduh} isPending={saving}>
                Download
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default ModalBeritaAcara;
