import { rp } from "@/lib/api";
import { DashboardResponse } from "@/type/sheetsType";
// import { DashboardResponse } from "@/type/dashboardType";
import { Card } from "@heroui/react";
import React from "react";

const RekapNilai = ({ data }: { data: DashboardResponse | null }) => {
  const kartu = [
    { l: "Saldo Awal", v: data?.saldoAwal },
    { l: "Pengadaan Bulan Ini", v: data?.masukBulanIni },
    { l: "Pengeluaran Bulan Ini", v: data?.keluarBulanIni },
    { l: "Saldo Akhir", v: data?.saldoAkhir, big: true },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kartu.map((k) => (
        <Card
          key={k.l}
          className={`${k.big ? "bg-accent text-accent-foreground" : ""} rounded-lg`}
        >
          <Card.Content>
            <p className={`text-sm ${k.big ? "opacity-80" : "text-muted"}`}>
              {k.l}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              Rp {rp(k.v || 0)}
            </p>
          </Card.Content>
        </Card>
      ))}
    </div>
  );
};

export default RekapNilai;
