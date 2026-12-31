"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Accordion,
  Button,
  Spinner,
  Table,
  useOverlayState,
} from "@heroui/react";
import { CircleExclamationPoint, Pen, RotateCw } from "lucide-react";
import Link from "next/link";
import { api, errMsg, rp } from "@/lib/api";
import type { BarisLra, DataLra, TriwulanLra } from "@/type/lraType";
import type { UserProfile } from "@/type/layoutType";
import ModalKeteranganLra, {
  selisihTeks,
  type TargetKeterangan,
} from "./ModalKeteranganLra";

const LABEL_TRIWULAN = [
  "Triwulan I (Jan–Mar)",
  "Triwulan II (Apr–Jun)",
  "Triwulan III (Jul–Sep)",
  "Triwulan IV (Okt–Des)",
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
        setBuka((s) =>
          s.size
            ? s
            : new Set(
                r.data.triwulan
                  .filter((t) => t.belumKeterangan > 0)
                  .map((t) => t.triwulan),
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

  const toggle = (t: number) =>
    setBuka((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });

  const bukaKeterangan = (t: TriwulanLra, baris: BarisLra) => {
    setSaveErr("");
    setKet(baris.keterangan);
    setTarget({
      triwulan: t.triwulan,
      namaTriwulan: LABEL_TRIWULAN[t.triwulan - 1] ?? "",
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
        triwulan: target.triwulan,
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

  const perlu = data?.triwulan.filter((t) => t.belumKeterangan > 0) ?? [];
  const totalPerlu = perlu.reduce((a, t) => a + t.belumKeterangan, 0);

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-5 overflow-hidden rounded-lg bg-surface p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Sinkronisasi LRA</h1>
            <p className="text-muted">
              Pengadaan dibandingkan dengan LRA yang diinput admin tiap
              triwulan, secara kumulatif. Selisih = LRA − pengadaan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="tertiary"
              className="rounded-xl"
              // isIconOnly
              aria-label="Muat ulang"
              isDisabled={!data}
              onPress={() => {
                setData(null);
                muat();
              }}
            >
              <RotateCw className="size-4" />
              Refresh
            </Button>
            {me?.role === "admin" && (
              <Link href="/sinkronisasi-lra/kelola">
                <Button size="sm" variant="secondary" className="rounded-xl">
                  <Pen className="size-4" />
                  Kelola LRA
                </Button>
              </Link>
            )}
          </div>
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
          <div
            role="alert"
            className="w-fit rounded-lg p-3 text-sm text-white bg-red-400 flex items-center gap-x-3"
          >
            <CircleExclamationPoint className="size-5" />
            <p>Terdapat {totalPerlu} selisih yang memerlukan keterangan</p>
          </div>
        )}

        {!data ? (
          !err && (
            <div className="flex items-center gap-2 text-muted">
              <Spinner size="sm" /> Memuat data…
            </div>
          )
        ) : (
          <div className="flex flex-col">
            <Accordion allowsMultipleExpanded className="w-full">
              {data.triwulan.map((t) => {
                const st = STATUS[t.status];
                const bisaBuka = t.status !== "belum";
                return (
                  <Accordion.Item isDisabled={!bisaBuka} key={t.triwulan}>
                    <Accordion.Heading>
                      <Accordion.Trigger>
                        <div>{bisaBuka && <Accordion.Indicator />}</div>
                        <div className="w-full flex pl-2 justify-between">
                          <span className="w-40 text-left font-medium">
                            {LABEL_TRIWULAN[t.triwulan - 1]}
                          </span>
                          <span
                            className={`w-28 text-left text-sm ${st.warna}`}
                          >
                            {st.teks}
                          </span>
                          <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
                            <span className="text-muted">LRA </span>
                            {t.status === "belum"
                              ? "–"
                              : `Rp ${rp(t.totalLra)}`}
                          </span>
                          <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
                            <span className="text-muted">Pengadaan </span>Rp{" "}
                            {rp(t.totalPengadaan)}
                          </span>
                          <span
                            className={`w-36 text-end text-sm font-semibold tabular-nums ${
                              t.status === "selisih" ? "text-danger" : ""
                            }`}
                          >
                            {t.status === "belum"
                              ? ""
                              : `Selisih ${selisihTeks(t.selisih)}`}
                          </span>
                          <span className="w-28 text-end text-xs text-muted">
                            {t.belumKeterangan > 0
                              ? `${t.belumKeterangan} perlu keterangan`
                              : ""}
                          </span>
                        </div>
                      </Accordion.Trigger>
                    </Accordion.Heading>
                    <Accordion.Panel>
                      <Accordion.Body>
                        <div
                          key={t.triwulan}
                          className="rounded-xl border border-border"
                        >
                          <div className="p-2">
                            <Table>
                              <Table.ScrollContainer>
                                <Table.Content
                                  aria-label={`Perbandingan ${LABEL_TRIWULAN[t.triwulan - 1]}`}
                                  className="min-w-225"
                                >
                                  <Table.Header>
                                    <Table.Column isRowHeader>
                                      Kode rekening
                                    </Table.Column>
                                    <Table.Column className="text-end">
                                      LRA (kumulatif)
                                    </Table.Column>
                                    <Table.Column className="text-end">
                                      Pengadaan (kumulatif)
                                    </Table.Column>
                                    <Table.Column className="text-end">
                                      Selisih
                                    </Table.Column>
                                    <Table.Column>Keterangan</Table.Column>
                                  </Table.Header>
                                  <Table.Body>
                                    {t.baris.map((r) => {
                                      const beda = Math.abs(r.selisih) >= 0.5;
                                      return (
                                        <Table.Row
                                          key={r.kodeRek}
                                          id={r.kodeRek}
                                        >
                                          <Table.Cell className="min-w-56">
                                            {[r.kodeRek, r.uraian]
                                              .filter(Boolean)
                                              .join(" - ")}
                                          </Table.Cell>
                                          <Table.Cell className="text-end tabular-nums">
                                            {rp(r.lraKumulatif)}
                                          </Table.Cell>
                                          <Table.Cell className="text-end tabular-nums">
                                            {rp(r.pengadaanKumulatif)}
                                          </Table.Cell>
                                          <Table.Cell
                                            className={`text-end tabular-nums ${beda ? "font-semibold text-danger" : ""}`}
                                          >
                                            {beda
                                              ? selisihTeks(r.selisih)
                                              : "0"}
                                          </Table.Cell>
                                          <Table.Cell className="min-w-64">
                                            {!beda ? (
                                              <span className="text-muted">
                                                Sesuai
                                              </span>
                                            ) : (
                                              <div className="flex items-center gap-2">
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
                                                      Selisih berubah sejak
                                                      diisi, periksa lagi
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
                                                  onPress={() =>
                                                    bukaKeterangan(t, r)
                                                  }
                                                >
                                                  {r.keterangan
                                                    ? "Ubah"
                                                    : "Isi"}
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
                        </div>
                      </Accordion.Body>
                    </Accordion.Panel>
                  </Accordion.Item>
                );
              })}
            </Accordion>
          </div>
          // <div className="flex h-full flex-col gap-3 overflow-auto">
          //   {data.triwulan.map((t) => {
          //     const open = buka.has(t.triwulan);
          //     const bisaBuka = t.status !== "belum";
          //     const st = STATUS[t.status];
          //     const Kepala = (
          //       <>
          //         {bisaBuka ? (
          //           open ? (
          //             <ChevronDown className="size-4 shrink-0" />
          //           ) : (
          //             <ChevronRight className="size-4 shrink-0" />
          //           )
          //         ) : (
          //           <span className="size-4 shrink-0" />
          //         )}
          //         <span className="w-40 text-left font-medium">
          //           {LABEL_TRIWULAN[t.triwulan - 1]}
          //         </span>
          //         <span className={`w-28 text-left text-sm ${st.warna}`}>
          //           {st.teks}
          //         </span>
          //         <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
          //           <span className="text-muted">LRA </span>
          //           {t.status === "belum" ? "–" : `Rp ${rp(t.totalLra)}`}
          //         </span>
          //         <span className="hidden flex-1 text-end text-sm tabular-nums md:block">
          //           <span className="text-muted">Pengadaan </span>Rp{" "}
          //           {rp(t.totalPengadaan)}
          //         </span>
          //         <span
          //           className={`w-36 text-end text-sm font-semibold tabular-nums ${
          //             t.status === "selisih" ? "text-danger" : ""
          //           }`}
          //         >
          //           {t.status === "belum"
          //             ? ""
          //             : `Selisih ${selisihTeks(t.selisih)}`}
          //         </span>
          //         <span className="w-28 text-end text-xs text-muted">
          //           {t.belumKeterangan > 0
          //             ? `${t.belumKeterangan} perlu keterangan`
          //             : ""}
          //         </span>
          //       </>
          //     );
          //     return (
          //       <div
          //         key={t.triwulan}
          //         className="rounded-xl border border-border"
          //       >
          //         {bisaBuka ? (
          //           <button
          //             type="button"
          //             aria-expanded={open}
          //             onClick={() => toggle(t.triwulan)}
          //             className="flex w-full items-center gap-3 px-4 py-3 hover:bg-default"
          //           >
          //             {Kepala}
          //           </button>
          //         ) : (
          //           <div className="flex w-full items-center gap-3 px-4 py-3 opacity-70">
          //             {Kepala}
          //           </div>
          //         )}

          //         {open && bisaBuka && (
          //           <div className="border-t border-border p-2">
          //             <Table>
          //               <Table.ScrollContainer>
          //                 <Table.Content
          //                   aria-label={`Perbandingan ${LABEL_TRIWULAN[t.triwulan - 1]}`}
          //                   className="min-w-225"
          //                 >
          //                   <Table.Header>
          //                     <Table.Column isRowHeader>
          //                       Kode rekening
          //                     </Table.Column>
          //                     <Table.Column className="text-end">
          //                       LRA (kumulatif)
          //                     </Table.Column>
          //                     <Table.Column className="text-end">
          //                       Pengadaan (kumulatif)
          //                     </Table.Column>
          //                     <Table.Column className="text-end">
          //                       Selisih
          //                     </Table.Column>
          //                     <Table.Column>Keterangan</Table.Column>
          //                   </Table.Header>
          //                   <Table.Body>
          //                     {t.baris.map((r) => {
          //                       const beda = Math.abs(r.selisih) >= 0.5;
          //                       return (
          //                         <Table.Row key={r.kodeRek} id={r.kodeRek}>
          //                           <Table.Cell className="min-w-56">
          //                             {[r.kodeRek, r.uraian]
          //                               .filter(Boolean)
          //                               .join(" - ")}
          //                           </Table.Cell>
          //                           <Table.Cell className="text-end tabular-nums">
          //                             {rp(r.lraKumulatif)}
          //                           </Table.Cell>
          //                           <Table.Cell className="text-end tabular-nums">
          //                             {rp(r.pengadaanKumulatif)}
          //                           </Table.Cell>
          //                           <Table.Cell
          //                             className={`text-end tabular-nums ${beda ? "font-semibold text-danger" : ""}`}
          //                           >
          //                             {beda ? selisihTeks(r.selisih) : "0"}
          //                           </Table.Cell>
          //                           <Table.Cell className="min-w-64">
          //                             {!beda ? (
          //                               <span className="text-muted">
          //                                 Sesuai
          //                               </span>
          //                             ) : (
          //                               <div className="flex items-start gap-2">
          //                                 <div className="min-w-0 flex-1 text-sm">
          //                                   {r.keterangan ? (
          //                                     <p className="whitespace-pre-wrap">
          //                                       {r.keterangan}
          //                                     </p>
          //                                   ) : (
          //                                     <p className="text-danger">
          //                                       Belum ada keterangan
          //                                     </p>
          //                                   )}
          //                                   {r.perluTinjau && (
          //                                     <p className="text-xs text-warning">
          //                                       Selisih berubah sejak diisi,
          //                                       periksa lagi
          //                                     </p>
          //                                   )}
          //                                 </div>
          //                                 <Button
          //                                   size="sm"
          //                                   variant={
          //                                     r.keterangan
          //                                       ? "tertiary"
          //                                       : "primary"
          //                                   }
          //                                   className="shrink-0 rounded-lg"
          //                                   onPress={() => bukaKeterangan(t, r)}
          //                                 >
          //                                   {r.keterangan ? "Ubah" : "Isi"}
          //                                 </Button>
          //                               </div>
          //                             )}
          //                           </Table.Cell>
          //                         </Table.Row>
          //                       );
          //                     })}
          //                   </Table.Body>
          //                 </Table.Content>
          //               </Table.ScrollContainer>
          //             </Table>
          //           </div>
          //         )}
          //       </div>
          //     );
          //   })}
          // </div>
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
