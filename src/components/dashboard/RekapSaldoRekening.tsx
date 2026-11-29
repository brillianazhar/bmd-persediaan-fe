import { rp } from "@/lib/api";
import { DashboardResponse } from "@/type/dashboardType";
import { Card, Table } from "@heroui/react";

const RekapSaldoRekening = ({ data }: { data: DashboardResponse | null }) => {
  return (
    <Card className="rounded-lg">
      <Card.Header>
        <Card.Title>Saldo per kode rekening</Card.Title>
      </Card.Header>
      <Card.Content>
        <Table>
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Saldo per kode rekening"
              // className="min-w-190"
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
                {data?.perRekening.map((r) => (
                  <Table.Row key={r.kode} id={r.kode}>
                    <Table.Cell className="whitespace-nowrap">
                      {r.kode || ""}
                    </Table.Cell>
                    <Table.Cell>{r.uraian}</Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.awal) || ""}
                    </Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.masuk) || ""}
                    </Table.Cell>
                    <Table.Cell className="text-end tabular-nums">
                      {rp(r.keluar) || ""}
                    </Table.Cell>
                    <Table.Cell className="text-end font-medium tabular-nums">
                      {rp(r.saldo) || ""}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Card.Content>
    </Card>
  );
};

export default RekapSaldoRekening;
