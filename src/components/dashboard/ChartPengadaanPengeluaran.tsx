import { rp } from "@/lib/api";
import { DashboardResponse } from "@/type/dashboardType";
import { Card } from "@heroui/react";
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

const ChartPengadaanPengeluaran = ({
  data,
}: {
  data: DashboardResponse | null;
}) => {
  return (
    <Card className="rounded-lg">
      <Card.Header>
        <Card.Title>Pengadaan dan pengeluaran per bulan</Card.Title>
      </Card.Header>
      <Card.Content>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={data?.seri}>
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
  );
};

export default ChartPengadaanPengeluaran;
