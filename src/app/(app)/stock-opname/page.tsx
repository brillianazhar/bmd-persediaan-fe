"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  Button,
  Spinner,
  Table,
  Tabs,
  useOverlayState,
} from "@heroui/react";
import { Download } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import { unduhXlsx, type KolomUnduh } from "@/lib/unduh";
import type {
  BarisStockOpname,
  BarisStockOpnameDetail,
} from "@/type/stockOpnameType";
import ModalBeritaAcara from "@/components/stock-opname/ModalBeritaAcara";

type Tab = "gabungan" | "detail";

// Kosong di sheet = kosong di tabel
const angka = (v: number | null) => (v === null ? "" : rp(v));

const KOLOM_GAB: KolomUnduh[] = [
  { header: "Kode Rekening", key: "kodeRek", width: 24 },
  { header: "Nama Barang", key: "spesifikasi", width: 44 },
  { header: "Satuan", key: "satuan", width: 12 },
  { header: "Jumlah", key: "jumlah", width: 12, numFmt: "#,##0" },
  { header: "Harga", key: "harga", width: 16, numFmt: "#,##0.#00" },
  { header: "Total", key: "total", width: 18, numFmt: "#,##0.#00" },
];
const KOLOM_DET: KolomUnduh[] = [
  { header: "Kode Sub Kegiatan", key: "kodeSub", width: 24 },
  { header: "Sub Kegiatan", key: "namaSub", width: 44 },
  { header: "Kode Rekening", key: "kodeRek", width: 24 },
  { header: "Nama Barang", key: "spesifikasi", width: 44 },
  { header: "Satuan", key: "satuan", width: 12 },
  { header: "Jumlah", key: "jumlah", width: 12, numFmt: "#,##0.##" },
  { header: "Harga", key: "harga", width: 16, numFmt: "#,##0" },
  { header: "Total", key: "total", width: 18, numFmt: "#,##0" },
];

const judulGrup = (kodeSub: string, namaSub: string) =>
  [kodeSub, namaSub].filter(Boolean).join(" - ") || "(Tanpa sub kegiatan)";

const StockOpname = () => {
  const [tab, setTab] = useState<Tab>("gabungan");
  const [gab, setGab] = useState<BarisStockOpname[] | null>(null);
  const [det, setDet] = useState<BarisStockOpnameDetail[] | null>(null);
  const [err, setErr] = useState("");
  const [mengunduh, setMengunduh] = useState(false);

  const modalBA = useOverlayState();

  const muatGab = useCallback(() => {
    setErr("");
    setGab(null);
    api
      .get<BarisStockOpname[]>("/stock-opname")
      .then((r) => setGab(r.data))
      .catch((e: unknown) => {
        setErr(errMsg(e));
        setGab([]);
      });
  }, []);

  const muatDet = useCallback(() => {
    setErr("");
    setDet(null);
    api
      .get<BarisStockOpnameDetail[]>("/stock-opname/detail")
      .then((r) => setDet(r.data))
      .catch((e: unknown) => {
        setErr(errMsg(e));
        setDet([]);
      });
  }, []);

  // Tiap tab dimuat sekali, saat pertama dibuka (hemat pembacaan sheet)
  const sudahGab = useRef(false);
  const sudahDet = useRef(false);
  useEffect(() => {
    if (tab === "gabungan" && !sudahGab.current) {
      sudahGab.current = true;
      muatGab();
    }
    if (tab === "detail" && !sudahDet.current) {
      sudahDet.current = true;
      muatDet();
    }
  }, [tab, muatGab, muatDet]);

  // Kelompok per "kode sub kegiatan - nama sub kegiatan", urutan sesuai sheet
  const grup = useMemo(() => {
    const peta = new Map<
      string,
      {
        kodeSub: string;
        namaSub: string;
        baris: BarisStockOpnameDetail[];
        total: number;
      }
    >();
    (det ?? []).forEach((r) => {
      const k = `${r.kodeSub}|${r.namaSub}`;
      let g = peta.get(k);
      if (!g) {
        g = { kodeSub: r.kodeSub, namaSub: r.namaSub, baris: [], total: 0 };
        peta.set(k, g);
      }
      g.baris.push(r);
      g.total += r.total ?? 0;
    });
    return Array.from(peta.entries()).map(([key, g]) => ({ key, ...g }));
  }, [det]);

  async function unduh() {
    setMengunduh(true);
    setErr("");
    try {
      if (tab === "gabungan")
        await unduhXlsx(
          "stock-opname",
          "Stock Opname",
          KOLOM_GAB,
          (gab ?? []).map((r) => ({
            kodeRek: r.kodeRek,
            spesifikasi: r.spesifikasi,
            satuan: r.satuan,
            jumlah: r.jumlah,
            harga: r.harga,
            total: r.total,
          })),
        );
      else
        await unduhXlsx(
          "stock-opname-detail",
          "Stock Opname Detail",
          KOLOM_DET,
          (det ?? []).map((r) => ({
            kodeSub: r.kodeSub,
            namaSub: r.namaSub,
            kodeRek: r.kodeRek,
            spesifikasi: r.spesifikasi,
            satuan: r.satuan,
            jumlah: r.jumlah,
            harga: r.harga,
            total: r.total,
          })),
        );
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setMengunduh(false);
    }
  }

  const data = tab === "gabungan" ? gab : det;
  const bisaUnduh = !!data && data.length > 0;

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-5 overflow-hidden rounded-lg bg-surface p-5">
        <div>
          <h1 className="text-2xl font-semibold">Stock Opname</h1>
          <p className="text-muted">Data dibaca dari sheet Stock Opname.</p>
        </div>

        <Tabs className="w-full">
          <div className="flex justify-between">
            <Tabs.ListContainer className="w-100 rounded-xl">
              <Tabs.List aria-label="Options">
                <Tabs.Tab
                  className={`${tab == "gabungan" ? "font-medium" : "font-normal"}`}
                  id="gabungan"
                  onPress={() => setTab("gabungan")}
                >
                  Stock Opname
                  <Tabs.Indicator className="rounded-xl" />
                </Tabs.Tab>
                <Tabs.Tab
                  className={`${tab == "detail" ? "font-medium" : "font-normal"}`}
                  id="detail"
                  onPress={() => setTab("detail")}
                >
                  Stock Opname Detail
                  <Tabs.Indicator className="rounded-xl" />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
            <div className="flex items-center gap-x-2">
              <Button
                size="sm"
                variant="primary"
                className="rounded-xl"
                isDisabled={!bisaUnduh}
                isPending={mengunduh}
                onPress={unduh}
              >
                <Download className="size-4" />
                Stock Opname
              </Button>
              <Button
                variant="secondary"
                className="rounded-xl"
                onPress={modalBA.open}
              >
                <Download className="size-4" />
                BA Stock Opname
              </Button>
            </div>
          </div>
          <Tabs.Panel className="pt-4" id="gabungan">
            {!data ? (
              <div className="flex items-center gap-2 text-muted">
                <Spinner size="sm" /> Memuat data…
              </div>
            ) : (
              <div className="h-full overflow-auto">
                <Table>
                  <Table.ScrollContainer>
                    <Table.Content
                      aria-label="Stock opname"
                      // className="min-w-[760px]"
                    >
                      <Table.Header className="sticky top-0 z-10">
                        <Table.Column>Kode rekening</Table.Column>
                        <Table.Column isRowHeader>Nama barang</Table.Column>
                        <Table.Column>Satuan</Table.Column>
                        <Table.Column className="text-end">Jumlah</Table.Column>
                        <Table.Column className="text-end">Harga</Table.Column>
                        <Table.Column className="text-end">Total</Table.Column>
                      </Table.Header>
                      <Table.Body
                        renderEmptyState={() => (
                          <p className="p-6 text-center text-muted">
                            Belum ada data stock opname
                          </p>
                        )}
                      >
                        {(gab ?? []).map((r) => (
                          <Table.Row key={r.baris} id={r.baris}>
                            <Table.Cell className="whitespace-nowrap">
                              {r.kodeRek}
                            </Table.Cell>
                            <Table.Cell className="min-w-56 font-medium">
                              {r.spesifikasi}
                            </Table.Cell>
                            <Table.Cell>{r.satuan}</Table.Cell>
                            <Table.Cell className="text-end tabular-nums">
                              {angka(r.jumlah)}
                            </Table.Cell>
                            <Table.Cell className="text-end tabular-nums">
                              {angka(r.harga)}
                            </Table.Cell>
                            <Table.Cell className="text-end tabular-nums">
                              {angka(r.total)}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Content>
                  </Table.ScrollContainer>
                </Table>
              </div>
            )}
          </Tabs.Panel>
          <Tabs.Panel className="pt-4" id="detail">
            {!data ? (
              <div className="flex items-center gap-2 text-muted">
                <Spinner size="sm" /> Memuat data…
              </div>
            ) : grup.length === 0 ? (
              <p className="p-6 text-center text-muted">
                Belum ada data stock opname detail
              </p>
            ) : (
              <div className="flex h-full flex-col overflow-auto">
                <Accordion allowsMultipleExpanded className="w-full">
                  {grup.map((g) => {
                    const judul = judulGrup(g.kodeSub, g.namaSub);
                    return (
                      <Accordion.Item key={g.key}>
                        <Accordion.Heading>
                          <Accordion.Trigger>
                            <div>
                              <Accordion.Indicator />
                            </div>
                            <div className="w-full flex pl-2 justify-between">
                              <p>
                                {judul}
                                <span className="pl-2 whitespace-nowrap text-xs text-muted">
                                  {g.baris.length} barang
                                </span>
                              </p>
                              <div>Rp {rp(g.total)}</div>
                            </div>
                          </Accordion.Trigger>
                        </Accordion.Heading>
                        <Accordion.Panel>
                          <Accordion.Body>
                            <div className="border-t border-border py-2">
                              <Table>
                                <Table.ScrollContainer>
                                  <Table.Content aria-label={`Barang ${judul}`}>
                                    <Table.Header>
                                      <Table.Column>Kode rekening</Table.Column>
                                      <Table.Column isRowHeader>
                                        Nama barang
                                      </Table.Column>
                                      <Table.Column>Satuan</Table.Column>
                                      <Table.Column className="text-end">
                                        Jumlah
                                      </Table.Column>
                                      <Table.Column className="text-end">
                                        Harga
                                      </Table.Column>
                                      <Table.Column className="text-end">
                                        Total
                                      </Table.Column>
                                    </Table.Header>
                                    <Table.Body>
                                      {g.baris.map((r) => (
                                        <Table.Row key={r.baris} id={r.baris}>
                                          <Table.Cell className="whitespace-nowrap">
                                            {r.kodeRek}
                                          </Table.Cell>
                                          <Table.Cell className="min-w-56 font-medium">
                                            {r.spesifikasi}
                                          </Table.Cell>
                                          <Table.Cell>{r.satuan}</Table.Cell>
                                          <Table.Cell className="text-end tabular-nums">
                                            {angka(r.jumlah)}
                                          </Table.Cell>
                                          <Table.Cell className="text-end tabular-nums">
                                            {angka(r.harga)}
                                          </Table.Cell>
                                          <Table.Cell className="text-end tabular-nums">
                                            {angka(r.total)}
                                          </Table.Cell>
                                        </Table.Row>
                                      ))}
                                    </Table.Body>
                                  </Table.Content>
                                </Table.ScrollContainer>
                              </Table>
                            </div>
                          </Accordion.Body>
                        </Accordion.Panel>
                      </Accordion.Item>
                    );
                  })}
                </Accordion>
              </div>
            )}
          </Tabs.Panel>
        </Tabs>

        {err && (
          <p
            role="alert"
            className="rounded-lg border border-danger p-3 text-danger"
          >
            {err}
          </p>
        )}

        {modalBA.isOpen && <ModalBeritaAcara modal={modalBA} />}
      </div>
    </div>
  );
};

export default StockOpname;
