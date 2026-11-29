"use client";

import { useEffect, useState } from "react";
import { api, errMsg, rp } from "@/lib/api";
import { DashboardResponse } from "@/type/dashboardType";
import { Skeleton, Spinner } from "@heroui/react";
import RekapNilai from "./RekapNilai";
import ChartPengadaanPengeluaran from "./ChartPengadaanPengeluaran";
import RekapSaldoRekening from "./RekapSaldoRekening";

const DashboardWrapper = () => {
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(
    null,
  );
  const [err, setErr] = useState("");
  useEffect(() => {
    api
      .get("/dashboard")
      .then((response) => setDashboardData(response.data))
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
  if (!dashboardData) return <LoaderDashboard />;
  return (
    <div className="h-full flex flex-col gap-y-6 p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <RekapNilai data={dashboardData} />
      <ChartPengadaanPengeluaran data={dashboardData} />
      <RekapSaldoRekening data={dashboardData} />
    </div>
  );
};

const LoaderDashboard = () => {
  return (
    <div className="w-full h-screen flex flex-col gap-y-6 p-8">
      {/* <h1 className="text-2xl font-semibold">Dashboard</h1> */}
      <Skeleton className="w-40 h-24 rounded-xl bg-gray-300" />
      <div className="grid w-full grid-cols-3 gap-4">
        <Skeleton className="h-24 rounded-xl bg-gray-300" />
        <Skeleton className="h-24 rounded-xl bg-gray-300" />
        <Skeleton className="h-24 rounded-xl bg-gray-300" />
      </div>
      <Skeleton className="h-full rounded-xl bg-gray-300" />
      <Skeleton className="h-full rounded-xl bg-gray-300" />
    </div>
  );
};

export default DashboardWrapper;
