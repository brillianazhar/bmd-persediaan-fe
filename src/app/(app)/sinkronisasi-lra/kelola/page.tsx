"use client";
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button, Select, ListBox, Spinner, Table } from "@heroui/react";
import { Trash2 } from "lucide-react";
import { api, errMsg, rp } from "@/lib/api";
import type { UserProfile } from "@/type/layoutType";
import type { DraftLra } from "@/type/lraType";
import Field from "@/components/form-fields/Field";

const LABEL_TRIWULAN = [
  "Triwulan I (Januari–Maret)",
  "Triwulan II (April–Juni)",
  "Triwulan III (Juli–September)",
  "Triwulan IV (Oktober–Desember)",
];

const triwulanJakartaSekarang = () => {
  const bulan = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      month: "numeric",
    }).format(new Date()),
  );
  return Math.ceil(bulan / 3);
};

type Baris = {
  kodeRek: string;
  uraian: string;
  pengadaan: number;
  nilai: string;
};

const KelolaLra = () => {
  const [me, setMe] = useState<UserProfile | null | undefined>(undefined);
  const [triwulan, setTriwulan] = useState(triwulanJakartaSekarang());
  const [draft, setDraft] = useState<DraftLra | null>(null);
  const [rows, setRows] = useState<Baris[]>([]);
  const [tambah, setTambah] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<UserProfile>("/me")
      .then((r) => setMe(r.data))
      .catch(() => setMe(null));
  }, []);

  const muat = useCallback((t: number) => {
    setErr("");
    setDraft(null);
    api
      .get<DraftLra>("/lra/draft", { params: { triwulan: t } })
      .then((r) => {
        setDraft(r.data);
        setRows(
          r.data.baris.map((x) => ({
            kodeRek: x.kodeRek,
            uraian: x.uraian,
            pengadaan: x.pengadaan,
            nilai: x.lra ? String(x.lra) : "",
          })),
        );
      })
      .catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    if (me?.role === "admin") {
      startTransition(() => {
        muat(triwulan);
      });
    }
  }, [me, triwulan, muat]);

  const sudahAda = useMemo(() => new Set(rows.map((r) => r.kodeRek)), [rows]);
  const bisaDitambah = useMemo(
    () => (draft?.daftarRekening ?? []).filter((r) => !sudahAda.has(r.kode)),
    [draft, sudahAda],
  );

  const setNilai = (kodeRek: string, v: string) =>
    setRows((s) =>
      s.map((r) => (r.kodeRek === kodeRek ? { ...r, nilai: v } : r)),
    );
  const hapusBaris = (kodeRek: string) =>
    setRows((s) => s.filter((r) => r.kodeRek !== kodeRek));
  const tambahBaris = () => {
    const r = draft?.daftarRekening.find((x) => x.kode === tambah);
    if (!r) return;
    setRows((s) => [
      ...s,
      { kodeRek: r.kode, uraian: r.uraian, pengadaan: 0, nilai: "" },
    ]);
    setTambah("");
  };

  const totalLra = rows.reduce((a, r) => a + (+r.nilai || 0), 0);
  const totalPengadaan = rows.reduce((a, r) => a + r.pengadaan, 0);

  async function simpan() {
    setSaving(true);
    setErr("");
    try {
      await api.put("/lra", {
        triwulan,
        baris: rows.map((r) => ({ kodeRek: r.kodeRek, nilai: +r.nilai || 0 })),
      });
      muat(triwulan);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  async function simpanNihil() {
    setSaving(true);
    setErr("");
    try {
      await api.put("/lra", { triwulan, baris: [] });
      muat(triwulan);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  if (me === undefined)
    return (
      <div className="flex items-center gap-2 p-6 text-muted">
        <Spinner size="sm" /> Memuat…
      </div>
    );
  if (me === null || me.role !== "admin")
    return (
      <div className="p-6">
        <p className="rounded-lg border border-danger p-4 text-danger">
          Halaman ini khusus admin.
        </p>
      </div>
    );

  return (
    <div className="h-full w-full overflow-hidden flex flex-col gap-y-6">
      <div className="h-full w-full flex flex-col gap-y-5 overflow-hidden rounded-lg bg-surface p-5">
        <div>
          <h1 className="text-2xl font-semibold">Kelola LRA</h1>
          <p className="text-muted">
            Input atau ubah nilai LRA per kode rekening untuk satu triwulan.
            Nilai yang diinput adalah realisasi triwulan itu saja (bukan
            kumulatif); perbandingan kumulatif dihitung otomatis.
          </p>
        </div>

        <Select
          aria-label="Triwulan"
          className="w-64"
          value={String(triwulan)}
          onChange={(v) => setTriwulan(Number(v))}
        >
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {LABEL_TRIWULAN.map((label, i) => (
                <ListBox.Item key={i + 1} id={String(i + 1)} textValue={label}>
                  {label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        {err && (
          <p
            role="alert"
            className="rounded-lg border border-danger p-3 text-danger"
          >
            {err}
          </p>
        )}

        {!draft ? (
          !err && (
            <div className="flex items-center gap-2 text-muted">
              <Spinner size="sm" /> Memuat data…
            </div>
          )
        ) : (
          <>
            {draft.sudahDiinput && (
              <p className="text-sm text-muted">
                LRA triwulan ini sudah pernah diinput oleh{" "}
                {draft.diinputOleh || "-"}. Menyimpan di bawah akan menggantikan
                seluruh isi triwulan ini.
              </p>
            )}

            <div className="h-full overflow-auto">
              <Table>
                <Table.ScrollContainer>
                  <Table.Content aria-label="Input LRA" className="min-w-190">
                    <Table.Header>
                      <Table.Column isRowHeader>Kode rekening</Table.Column>
                      <Table.Column className="text-end">
                        Pengadaan triwulan ini
                      </Table.Column>
                      <Table.Column className="text-end">
                        Nilai LRA
                      </Table.Column>
                      <Table.Column className="text-end">Selisih</Table.Column>
                      <Table.Column className="text-center">Aksi</Table.Column>
                    </Table.Header>
                    <Table.Body
                      renderEmptyState={() => (
                        <p className="p-6 text-center text-muted">
                          Belum ada kode rekening. Tambahkan dari daftar di
                          bawah, atau tandai triwulan ini LRA nihil.
                        </p>
                      )}
                    >
                      {rows.map((r) => {
                        const selisih = (+r.nilai || 0) - r.pengadaan;
                        const beda = Math.abs(selisih) >= 0.5;
                        return (
                          <Table.Row key={r.kodeRek} id={r.kodeRek}>
                            <Table.Cell className="min-w-56">
                              {[r.kodeRek, r.uraian]
                                .filter(Boolean)
                                .join(" - ")}
                            </Table.Cell>
                            <Table.Cell className="text-end tabular-nums">
                              {rp(r.pengadaan)}
                            </Table.Cell>
                            <Table.Cell className="w-48">
                              <Field
                                label=""
                                type="number"
                                value={r.nilai}
                                onChange={(v) => setNilai(r.kodeRek, v)}
                              />
                            </Table.Cell>
                            <Table.Cell
                              className={`text-end tabular-nums ${beda ? "font-semibold text-danger" : ""}`}
                            >
                              {selisih === 0 ? "0" : rp(selisih)}
                            </Table.Cell>
                            <Table.Cell className="text-center">
                              <Button
                                size="sm"
                                variant="danger"
                                isIconOnly
                                aria-label="Hapus baris"
                                onPress={() => hapusBaris(r.kodeRek)}
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Content>
                </Table.ScrollContainer>
              </Table>
            </div>

            {bisaDitambah.length > 0 && (
              <div className="flex flex-wrap items-end gap-3">
                <Select
                  aria-label="Tambah kode rekening"
                  className="w-72"
                  placeholder="Tambah kode rekening lain"
                  value={tambah || "none"}
                  onChange={(v) => setTambah(v === "none" ? "" : String(v))}
                >
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      <ListBox.Item id="none" textValue="Pilih">
                        Pilih
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                      {bisaDitambah.map((r) => (
                        <ListBox.Item
                          key={r.kode}
                          id={r.kode}
                          textValue={`${r.kode} – ${r.uraian}`}
                        >
                          {r.kode} – {r.uraian}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
                <Button
                  variant="tertiary"
                  isDisabled={!tambah}
                  onPress={tambahBaris}
                >
                  Tambah
                </Button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 rounded-lg bg-default p-3 text-sm">
              <div>
                <p className="text-muted">Total pengadaan triwulan ini</p>
                <p className="font-semibold tabular-nums">
                  Rp {rp(totalPengadaan)}
                </p>
              </div>
              <div>
                <p className="text-muted">Total LRA</p>
                <p className="font-semibold tabular-nums">Rp {rp(totalLra)}</p>
              </div>
              <div>
                <p className="text-muted">Selisih</p>
                <p className="font-semibold tabular-nums">
                  Rp {rp(totalLra - totalPengadaan)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="tertiary"
                isDisabled={saving}
                onPress={simpanNihil}
              >
                Tandai LRA nihil triwulan ini
              </Button>
              <Button variant="primary" isPending={saving} onPress={simpan}>
                Simpan LRA {LABEL_TRIWULAN[triwulan - 1]}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default KelolaLra;
