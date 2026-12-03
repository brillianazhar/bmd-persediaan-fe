"use client";
import { useMemo } from "react";
import { Button, Modal } from "@heroui/react";
import { rp } from "@/lib/api";
import type { DataMaster, OverlayState } from "@/type/pengadaanType";
import type { FormPengeluaran, StokBarang } from "@/type/pengeluaranType";
import Pick from "../form-fields/Pick";
import Field from "../form-fields/Field";
import { hitungBatas } from "@/lib/batas-bulan";

type KunciForm = Exclude<keyof FormPengeluaran, "bulan">;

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

// Isian yang dikosongkan saat sebuah isian diganti
const TURUNAN: Record<KunciForm, KunciForm[]> = {
  kodeRek: ["spesifikasi", "satuan"],
  kodeSub: ["spesifikasi", "satuan"],
  spesifikasi: ["satuan"],
  satuan: [],
};

const unik = (a: string[]) => Array.from(new Set(a.filter(Boolean)));

const ModalAddPengeluaran = ({
  modal,
  saving,
  tutupForm,
  f,
  set,
  setBulan,
  m,
  stok,
  err,
  simpan,
}: {
  modal: OverlayState;
  saving: boolean;
  tutupForm: () => void;
  f: FormPengeluaran;
  set: (k: KunciForm, v: string) => void;
  setBulan: (i: number, v: string) => void;
  m: DataMaster;
  stok: StokBarang[] | null; // null = masih dimuat
  err: string;
  simpan: () => void | Promise<void>;
}) => {
  const dimuat = stok !== null;
  const siap = !!f.kodeRek && !!f.kodeSub;

  // Hanya barang yang masih punya stok
  const cocokSub = useMemo(
    () =>
      !siap
        ? []
        : (stok ?? []).filter(
            (s) => s.kodeRek === f.kodeRek && s.kodeSub === f.kodeSub,
          ),
    [stok, siap, f.kodeRek, f.kodeSub],
  );
  const opsiNama = useMemo(
    () =>
      unik(cocokSub.map((s) => s.spesifikasi)).sort((a, b) =>
        a.localeCompare(b, "id"),
      ),
    [cocokSub],
  );
  const cocokNama = useMemo(
    () =>
      f.spesifikasi
        ? cocokSub.filter((s) => s.spesifikasi === f.spesifikasi)
        : [],
    [cocokSub, f.spesifikasi],
  );
  const opsiSatuan = useMemo(
    () => unik(cocokNama.map((s) => s.satuan)),
    [cocokNama],
  );
  const barang = f.satuan
    ? cocokNama.find((s) => s.satuan === f.satuan)
    : undefined;

  const batas = useMemo(
    () =>
      barang
        ? hitungBatas(
            barang.kapasitas,
            Array.from({ length: 12 }, (_, i) => +(f.bulan[i] ?? "") || 0),
          )
        : null,
    [barang, f.bulan],
  );

  const stokTotal = barang?.total ?? 0;
  const jumlahSemua = f.bulan.reduce((a, v) => a + (+v || 0), 0);
  const sisa = stokTotal - jumlahSemua;
  const lebih = !!batas?.adaLebih;
  const bisaSimpan = !!barang && jumlahSemua > 0 && !lebih;

  // Ganti isian, lalu kosongkan isian di bawahnya agar tidak menyimpang dari PEMBELIAN
  const pilih = (k: KunciForm, v: string) => {
    if (v === f[k]) return;
    set(k, v);
    TURUNAN[k].forEach((x) => set(x, ""));
    if (k === "spesifikasi") {
      // satuan hanya satu: langsung dipilihkan
      const sat = unik(
        cocokSub.filter((s) => s.spesifikasi === v).map((s) => s.satuan),
      );
      if (sat.length === 1 && sat[0]) set("satuan", sat[0]);
    }
  };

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
              <Modal.Heading>Tambah pengeluaran</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="grid gap-4 p-1 md:grid-cols-2">
                <Pick
                  label="Kode rekening"
                  required
                  value={f.kodeRek}
                  onChange={(v) => pilih("kodeRek", v)}
                  items={m.rekening.map((r) => ({
                    id: r.kode,
                    text: `${r.kode} – ${r.uraian}`,
                  }))}
                />
                <Pick
                  label="Sub kegiatan"
                  required
                  value={f.kodeSub}
                  onChange={(v) => pilih("kodeSub", v)}
                  placeholder={
                    m.sub.length ? "Pilih" : "Isi sheet “Sub Kegiatan” dulu"
                  }
                  items={m.sub.map((s) => ({
                    id: s.kode,
                    text: `${s.kode} – ${s.nama}`,
                  }))}
                />
                <Pick
                  className="md:col-span-2"
                  label="Nama barang"
                  required
                  value={f.spesifikasi}
                  onChange={(v) => pilih("spesifikasi", v)}
                  disabled={!dimuat || !siap || opsiNama.length === 0}
                  placeholder={
                    !dimuat
                      ? "Memuat stok…"
                      : !siap
                        ? "Pilih kode rekening dan sub kegiatan dulu"
                        : opsiNama.length
                          ? "Pilih"
                          : "Tidak ada barang yang masih bersisa stok untuk rekening dan sub kegiatan ini"
                  }
                  items={opsiNama.map((n) => ({ id: n, text: n }))}
                />
                <Pick
                  label="Satuan"
                  required
                  value={f.satuan}
                  onChange={(v) => pilih("satuan", v)}
                  disabled={!f.spesifikasi || opsiSatuan.length === 0}
                  placeholder={
                    !f.spesifikasi ? "Pilih nama barang dulu" : "Pilih"
                  }
                  items={opsiSatuan.map((s) => ({ id: s, text: s }))}
                />
                <div className="flex items-end">
                  {barang ? (
                    <div className="w-full rounded-lg bg-default p-3 text-sm">
                      <p className="text-muted">
                        Stok tersedia (semua harga digabung)
                      </p>
                      <p className="font-semibold tabular-nums">
                        {rp(stokTotal)} {barang.satuan}
                      </p>
                    </div>
                  ) : (
                    <p className="pb-2 text-sm text-muted">
                      Stok tampil setelah satuan dipilih.
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-5 mb-2 text-sm font-medium">
                Jumlah per bulan (kosongkan bulan yang tidak ada pengeluaran)
              </p>
              <div className="grid gap-3 p-1 sm:grid-cols-2 md:grid-cols-4">
                {BULAN_PANJANG.map((b, i) => (
                  <div key={b}>
                    <Field
                      label={b}
                      type="number"
                      value={f.bulan[i] ?? ""}
                      onChange={(v) => setBulan(i, v)}
                    />
                    {batas && (
                      <p
                        className={`mt-1 text-xs tabular-nums ${
                          batas.lebih[i] ? "text-danger" : "text-muted"
                        }`}
                      >
                        maks {rp(batas.maks[i] ?? 0)}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-default p-3 text-sm">
                <div>
                  <p className="text-muted">Stok tersedia</p>
                  <p className="font-semibold tabular-nums">
                    {barang ? `${rp(stokTotal)} ${barang.satuan}` : "–"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Jumlah pengeluaran</p>
                  <p className="font-semibold tabular-nums">
                    {rp(jumlahSemua)} {f.satuan}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Sisa stok</p>
                  <p
                    className={`font-semibold tabular-nums ${lebih ? "text-danger" : ""}`}
                  >
                    {barang ? `${rp(sisa)} ${barang.satuan}` : "–"}
                  </p>
                </div>
              </div>
              {lebih && (
                <p role="alert" className="mt-3 text-danger">
                  Jumlah pengeluaran melebihi batas pada salah satu bulan. Lihat
                  angka maks di bawah tiap bulan.
                </p>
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
                isDisabled={!bisaSimpan}
              >
                Simpan pengeluaran
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default ModalAddPengeluaran;
