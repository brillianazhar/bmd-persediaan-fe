"use client";
import { useEffect, useState } from "react";
import { Card, Spinner, Table } from "@heroui/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, errMsg, rp } from "@/lib/api";
import { DashboardResponse } from "@/type/dashboardType";

export default function Dashboard() {
  const [d, setD] = useState<DashboardResponse | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api
      .get("/dashboard")
      .then((r) => setD(r.data))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  if (err)
    return (
      <p
        role="alert"
        className="rounded-lg border border-danger p-4 text-danger"
      >
        {err}
      </p>
    );
  if (!d)
    return (
      <div className="flex items-center gap-2 text-muted">
        <Spinner size="sm" /> Memuat data…
      </div>
    );

  const kartu = [
    { l: "Nilai persediaan saat ini", v: d.saldoAkhir, big: true },
    { l: "Pengadaan bulan ini", v: d.masukBulanIni },
    { l: "Pengeluaran bulan ini", v: d.keluarBulanIni },
    { l: "Saldo awal tahun", v: d.saldoAwal },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kartu.map((k) => (
          <Card
            key={k.l}
            className={k.big ? "bg-accent text-accent-foreground" : ""}
          >
            <Card.Content>
              <p className={`text-sm ${k.big ? "opacity-80" : "text-muted"}`}>
                {k.l}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                Rp {rp(k.v)}
              </p>
            </Card.Content>
          </Card>
        ))}
      </div>
      <Card>
        <Card.Header>
          <Card.Title>Pengadaan dan pengeluaran per bulan</Card.Title>
        </Card.Header>
        <Card.Content>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={d.seri}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bulan" />
                <YAxis
                  tickFormatter={(v) => `${Math.round(v / 1e6)} jt`}
                  width={56}
                />
                <Tooltip formatter={(v: number) => `Rp ${rp(v)}`} />
                <Legend />
                <Bar
                  dataKey="pengadaan"
                  name="Pengadaan"
                  fill="#0f5c4d"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  dataKey="pengeluaran"
                  name="Pengeluaran"
                  fill="#c9a227"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card.Content>
      </Card>
      <Card>
        <Card.Header>
          <Card.Title>Saldo per kode rekening</Card.Title>
        </Card.Header>
        <Card.Content>
          <Table>
            <Table.ScrollContainer>
              <Table.Content
                aria-label="Saldo per kode rekening"
                className="min-w-190"
              >
                <Table.Header>
                  <Table.Column isRowHeader>Kode rekening</Table.Column>
                  <Table.Column>Uraian</Table.Column>
                  <Table.Column className="text-end">Saldo awal</Table.Column>
                  <Table.Column className="text-end">Pengadaan</Table.Column>
                  <Table.Column className="text-end">Pengeluaran</Table.Column>
                  <Table.Column className="text-end">Saldo akhir</Table.Column>
                </Table.Header>
                <Table.Body
                  renderEmptyState={() => (
                    <p className="p-4 text-center text-muted">Belum ada data</p>
                  )}
                >
                  {d.perRekening.map((r) => (
                    <Table.Row key={r.kode} id={r.kode}>
                      <Table.Cell className="whitespace-nowrap">
                        {r.kode}
                      </Table.Cell>
                      <Table.Cell>{r.uraian}</Table.Cell>
                      <Table.Cell className="text-end tabular-nums">
                        {rp(r.awal)}
                      </Table.Cell>
                      <Table.Cell className="text-end tabular-nums">
                        {rp(r.masuk)}
                      </Table.Cell>
                      <Table.Cell className="text-end tabular-nums">
                        {rp(r.keluar)}
                      </Table.Cell>
                      <Table.Cell className="text-end font-medium tabular-nums">
                        {rp(r.saldo)}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
        </Card.Content>
      </Card>
    </div>
  );
}
