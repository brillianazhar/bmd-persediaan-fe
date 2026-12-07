"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Spinner, Table, useOverlayState } from "@heroui/react";
import { ChevronDown, ChevronRight, RotateCw } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { BarisLra, BulanLra, DataLra } from "@/type/lraType";
import ModalKeteranganLra, {
  selisihTeks,
  TargetKeterangan,
} from "./ModalKeteranganLra";
import Link from "next/link";
import type { UserProfile } from "@/type/layoutType";

const NAMA_BULAN = [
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

const STATUS = {
  belum: { teks: "Menunggu LRA", warna: "text-muted" },
  sama: { teks: "Sesuai", warna: "text-success" },
  selisih: { teks: "Ada selisih", warna: "text-danger" },
} as const;

const SinkronisasiLra = () => {
  const [data, setData] = useState<DataLra | null>(null);
  const [buka, setBuka] = useState<Set<number>>(new Set());
  const [err, setErr] = useState("");
  const [saveErr, setSaveErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [target, setTarget] = useState<TargetKeterangan | null>(null);
  const [ket, setKet] = useState("");
  const modal = useOverlayState();
  const awal = useRef(false);

  const [me, setMe] = useState<UserProfile | null>(null);
  useEffect(() => {
    api
      .get<UserProfile>("/me")
      .then((r) => setMe(r.data))
      .catch(() => {});
  }, []);

  const muat = useCallback(() => {
    setErr("");
    api
      .get<DataLra>("/lra")
      .then((r) => {
        setData(r.data);
        // pertama kali: langsung buka bulan yang masih butuh keterangan
        setBuka((s) =>
          s.size
            ? s
            : new Set(
                r.data.bulan
                  .filter((b) => b.belumKeterangan > 0)
                  .map((b) => b.bulan),
              ),
        );
      })
      .catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    if (awal.current) return;
    awal.current = true;
    muat();
  }, [muat]);

  const toggle = (b: number) =>
    setBuka((s) => {
      const n = new Set(s);
      if (n.has(b)) n.delete(b);
      else n.add(b);
      return n;
    });

  const bukaKeterangan = (b: BulanLra, baris: BarisLra) => {
    setSaveErr("");
    setKet(baris.keterangan);
    setTarget({
      bulan: b.bulan,
      namaBulan: NAMA_BULAN[b.bulan - 1] ?? "",
      baris,
    });
    modal.open();
  };
  const tutup = () => {
    modal.close();
    setTarget(null);
  };

  async function simpan() {
    if (!target) return;
    setSaving(true);
    setSaveErr("");
    try {
      await api.put("/lra/keterangan", {
        bulan: target.bulan,
        kodeRek: target.baris.kodeRek,
        keterangan: ket,
      });
      tutup();
      muat();
    } catch (e) {
      setSaveErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  const perlu = data?.bulan.filter((b) => b.belumKeterangan > 0) ?? [];
  const totalPerlu = perlu.reduce((a, b) => a + b.belumKeterangan, 0);

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-5 overflow-hidden rounded-lg bg-surface p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Sinkronisasi LRA</h1>
            <p className="text-muted">
              Pengadaan dibandingkan dengan LRA yang diinput admin tiap bulan.
              Selisih = LRA − pengadaan.
            </p>
          </div>
          <Button
            size="sm"
            variant="tertiary"
            isIconOnly
            aria-label="Muat ulang"
            isDisabled={!data}
            onPress={() => {
              setData(null);
              muat();
            }}
          >
            <RotateCw className="size-4" />
          </Button>
          {me?.role === "admin" && (
            <Link href="/sinkronisasi-lra/kelola">
              <Button size="sm" variant="secondary" className="rounded-xl">
                Kelola LRA
              </Button>
            </Link>
          )}
        </div>

        {err && (
          <p
            role="alert"
            className="rounded-lg border border-danger p-3 text-danger"
          >
            {err}
          </p>
        )}

        {totalPerlu > 0 && (
          <p
            role="alert"
            className="rounded-lg border border-danger p-3 text-sm text-danger"
          >
            Ada {totalPerlu} selisih yang perlu keterangan (
            {perlu.map((b) => NAMA_BULAN[b.bulan - 1]).join(", ")}).
          </p>
        )}

        {!data ? (
          !err && (
            <div className="flex items-center gap-2 text-muted">
              <Spinner size="sm" /> Memuat data…
            </div>
          )
        ) : (
          <div className="flex h-full flex-col gap-3 overflow-auto">
            {data.bulan.map((b) => {
              const open = buka.has(b.bulan);
              const bisaBuka = b.status !== "belum";
              const st = STATUS[b.status];
              const Kepala = (
                <>
                  {bisaBuka ? (
                    open ? (
                      <ChevronDown className="size-4 shrink-0" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0" />
                    )
                  ) : (
                    <span className="size-4 shrink-0" />
                  )}
                  <span className="w-28 text-left font-medium">
                    {NAMA_BULAN[b.bulan - 1]}
                  </span>
                  <span className={`w-28 text-left text-sm ${st.warna}`}>
                    {st.teks}
                  </span>
                  <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
                    <span className="text-muted">LRA </span>
                    {b.status === "belum" ? "–" : `Rp ${rp(b.totalLra)}`}
                  </span>
                  <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
                    <span className="text-muted">Pengadaan </span>Rp{" "}
                    {rp(b.totalPengadaan)}
                  </span>
                  <span
                    className={`w-36 text-end text-sm font-semibold tabular-nums ${
                      b.status === "selisih" ? "text-danger" : ""
                    }`}
                  >
                    {b.status === "belum"
                      ? ""
                      : `Selisih ${selisihTeks(b.selisih)}`}
                  </span>
                  <span className="w-28 text-end text-xs text-muted">
                    {b.belumKeterangan > 0
                      ? `${b.belumKeterangan} perlu keterangan`
                      : ""}
                  </span>
                </>
              );
              return (
                <div key={b.bulan} className="rounded-xl border border-border">
                  {bisaBuka ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => toggle(b.bulan)}
                      className="flex w-full items-center gap-3 px-4 py-3 hover:bg-default"
                    >
                      {Kepala}
                    </button>
                  ) : (
                    <div className="flex w-full items-center gap-3 px-4 py-3 opacity-70">
                      {Kepala}
                    </div>
                  )}

                  {open && bisaBuka && (
                    <div className="border-t border-border p-2">
                      <Table>
                        <Table.ScrollContainer>
                          <Table.Content
                            aria-label={`Perbandingan ${NAMA_BULAN[b.bulan - 1]}`}
                            className="min-w-225"
                          >
                            <Table.Header>
                              <Table.Column isRowHeader>
                                Kode rekening
                              </Table.Column>
                              <Table.Column className="text-end">
                                LRA
                              </Table.Column>
                              <Table.Column className="text-end">
                                Pengadaan
                              </Table.Column>
                              <Table.Column className="text-end">
                                Selisih
                              </Table.Column>
                              <Table.Column>Keterangan</Table.Column>
                            </Table.Header>
                            <Table.Body>
                              {b.baris.map((r) => {
                                const beda = Math.abs(r.selisih) >= 0.5;
                                return (
                                  <Table.Row key={r.kodeRek} id={r.kodeRek}>
                                    <Table.Cell className="min-w-56">
                                      {[r.kodeRek, r.uraian]
                                        .filter(Boolean)
                                        .join(" - ")}
                                    </Table.Cell>
                                    <Table.Cell className="min-w-56">
                                      {[r.kodeRek, r.uraian]
                                        .filter(Boolean)
                                        .join(" - ")}
                                    </Table.Cell>
                                    <Table.Cell className="text-end tabular-nums">
                                      {rp(r.lra)}
                                    </Table.Cell>
                                    <Table.Cell className="text-end tabular-nums">
                                      {rp(r.pengadaan)}
                                    </Table.Cell>
                                    <Table.Cell
                                      className={`text-end tabular-nums ${beda ? "font-semibold text-danger" : ""}`}
                                    >
                                      {beda ? selisihTeks(r.selisih) : "0"}
                                    </Table.Cell>
                                    <Table.Cell className="min-w-64">
                                      {!beda ? (
                                        <span className="text-muted">
                                          Sesuai
                                        </span>
                                      ) : (
                                        <div className="flex items-start gap-2">
                                          <div className="min-w-0 flex-1 text-sm">
                                            {r.keterangan ? (
                                              <p className="whitespace-pre-wrap">
                                                {r.keterangan}
                                              </p>
                                            ) : (
                                              <p className="text-danger">
                                                Belum ada keterangan
                                              </p>
                                            )}
                                            {r.perluTinjau && (
                                              <p className="text-xs text-warning">
                                                Selisih berubah sejak diisi,
                                                periksa lagi
                                              </p>
                                            )}
                                          </div>
                                          <Button
                                            size="sm"
                                            variant={
                                              r.keterangan
                                                ? "tertiary"
                                                : "primary"
                                            }
                                            className="shrink-0 rounded-lg"
                                            onPress={() => bukaKeterangan(b, r)}
                                          >
                                            {r.keterangan ? "Ubah" : "Isi"}
                                          </Button>
                                        </div>
                                      )}
                                    </Table.Cell>
                                  </Table.Row>
                                );
                              })}
                            </Table.Body>
                          </Table.Content>
                        </Table.ScrollContainer>
                      </Table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {modal.isOpen && (
          <ModalKeteranganLra
            modal={modal}
            target={target}
            nilai={ket}
            setNilai={setKet}
            saving={saving}
            err={saveErr}
            simpan={simpan}
            tutup={tutup}
          />
        )}
      </div>
    </div>
  );
};

export default SinkronisasiLra;
