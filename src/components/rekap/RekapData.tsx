"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Checkbox, SearchField, Spinner } from "@heroui/react";
import { ChevronDown, ChevronRight, RotateCw } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { KunciSheetRekap, RekapEksternal } from "@/type/rekapDataType";

const TAB: { id: KunciSheetRekap; label: string }[] = [
  { id: "setda", label: "Setda" },
  { id: "ass1", label: "Asisten 1" },
  { id: "ass2", label: "Asisten 2" },
  { id: "ass3", label: "Asisten 3" },
];

const angka = (v: number) =>
  v ? rp(v) : <span className="text-muted/50">·</span>;
const sel = (v: number, salah: boolean) => (
  <span className={salah ? "font-semibold text-danger" : ""}>{angka(v)}</span>
);

const RekapData = () => {
  const [tab, setTab] = useState<KunciSheetRekap>("setda");
  const [data, setData] = useState<
    Record<KunciSheetRekap, RekapEksternal | null>
  >({
    setda: null,
    ass1: null,
    ass2: null,
    ass3: null,
  });
  const [err, setErr] = useState("");
  const [cari, setCari] = useState("");
  const [hanyaSalah, setHanyaSalah] = useState(false);
  const [buka, setBuka] = useState<Set<string>>(new Set());
  const sudah = useRef<Record<string, boolean>>({});

  const muat = useCallback((k: KunciSheetRekap) => {
    setErr("");
    api
      .get<RekapEksternal>("/rekap-data", { params: { sheet: k } })
      .then((r) => setData((s) => ({ ...s, [k]: r.data })))
      .catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    if (!sudah.current[tab]) {
      sudah.current[tab] = true;
      muat(tab);
    }
  }, [tab, muat]);

  const toggle = (kode: string) =>
    setBuka((s) => {
      const n = new Set(s);
      if (!n.delete(kode)) n.add(kode);
      return n;
    });

  const d = data[tab];
  const grupTampil = (d?.grup ?? []).filter(
    (g) =>
      (!hanyaSalah || g.adaSalah) &&
      (!cari ||
        `${g.kodeRek} ${g.barang}`.toLowerCase().includes(cari.toLowerCase())),
  );
  const jumlahSalah = (d?.grup ?? []).filter((g) => g.adaSalah).length;
  const totalAkhir = (d?.grup ?? []).reduce(
    (a, g) => a + g.saldoAkhirDesember,
    0,
  );

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-5 rounded-lg bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Rekap Data</h1>
        </div>
        <Button
          size="sm"
          variant="tertiary"
          isIconOnly
          aria-label="Muat ulang"
          onPress={async () => {
            await api.post(`/rekap-data?bagian=keuangan`); // kosongkan cache
            sudah.current = {};
            setData({ setda: null, ass1: null, ass2: null, ass3: null });
            sudah.current[tab] = true;
            muat(tab);
          }}
        >
          <RotateCw className="size-4" />
        </Button>
      </div>

      <div className="flex gap-1 border-b border-border">
        {TAB.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.id
                ? "border-accent text-accent"
                : "border-transparent text-muted"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {err && (
        <p
          role="alert"
          className="rounded-lg border border-danger p-3 text-danger"
        >
          {err}
        </p>
      )}

      {!d ? (
        !err && (
          <div className="flex items-center gap-2 text-muted">
            <Spinner size="sm" /> Memuat data…
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div className="rounded-lg bg-default p-3 text-sm">
              <p className="text-muted">Jumlah kode rekening</p>
              <p className="text-xl font-semibold tabular-nums">
                {d.grup.length}
              </p>
            </div>
            <div className="rounded-lg bg-default p-3 text-sm">
              <p className="text-muted">Ada kesalahan</p>
              <p
                className={`text-xl font-semibold tabular-nums ${jumlahSalah ? "text-danger" : ""}`}
              >
                {jumlahSalah}
              </p>
            </div>
            <div className="rounded-lg bg-default p-3 text-sm">
              <p className="text-muted">Total saldo akhir Desember</p>
              <p className="text-xl font-semibold tabular-nums">
                Rp {rp(totalAkhir)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SearchField aria-label="Cari" value={cari} onChange={setCari}>
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input placeholder="Cari kode rekening atau nama barang" />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <Checkbox isSelected={hanyaSalah} onChange={setHanyaSalah}>
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                Tampilkan hanya yang ada kesalahan
              </Checkbox.Content>
            </Checkbox>
          </div>

          <div className="flex-1 min-h-0 overflow-auto rounded-lg border border-default">
            {grupTampil.length === 0 ? (
              <p className="p-6 text-center text-muted">
                Tidak ada data yang cocok
              </p>
            ) : (
              grupTampil.map((g) => {
                const open = buka.has(g.kodeRek);
                return (
                  <div
                    key={g.kodeRek}
                    className="border-b border-default last:border-b-0"
                  >
                    <button
                      onClick={() => toggle(g.kodeRek)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-default/40"
                    >
                      {open ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                      <span className="whitespace-nowrap text-sm text-muted">
                        {g.kodeRek}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {g.barang}
                      </span>
                      {g.adaSalah && (
                        <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
                          Ada kesalahan
                        </span>
                      )}
                      <span className="w-40 text-end text-sm font-semibold tabular-nums">
                        Rp {rp(g.saldoAkhirDesember)}
                      </span>
                    </button>
                    {open && (
                      <table className="w-full min-w-max border-collapse text-sm">
                        <thead>
                          <tr className="bg-default text-muted">
                            <th className="p-2 text-left">Bulan</th>
                            <th className="p-2 text-right">Saldo Awal</th>
                            <th className="p-2 text-right">Penambahan</th>
                            <th className="p-2 text-right">Pengeluaran</th>
                            <th className="p-2 text-right">Saldo Akhir</th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.bulan.map((b, i) => (
                            <tr key={i} className="border-t border-default">
                              <td className="p-2">{b.bulan}</td>
                              <td className="p-2 text-right tabular-nums">
                                {sel(b.saldoAwal, b.saldoAwalSalah)}
                              </td>
                              <td className="p-2 text-right tabular-nums">
                                {sel(b.penambahan, b.penambahanSalah)}
                              </td>
                              <td className="p-2 text-right tabular-nums">
                                {sel(b.pengeluaran, b.pengeluaranSalah)}
                              </td>
                              <td className="p-2 text-right tabular-nums">
                                {sel(b.saldoAkhir, b.saldoAkhirSalah)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default RekapData;
