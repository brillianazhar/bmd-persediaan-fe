"use client";

import { rp } from "@/lib/api";
import {
  DataBulanan,
  DataDashboard,
  DataPerRekening,
} from "@/type/dashboardType";
import type { Selection } from "@heroui/react";
import { Button, Card, cn, Table } from "@heroui/react";
import { ChevronRight } from "lucide-react";
import { useState, useEffect, useRef } from "react";

const RekapSaldoRekening = ({ data }: { data: DataDashboard | null }) => {
  const [expandedKeys, setExpandedKeys] = useState<Selection>(() => new Set());

  const tableRef = useRef<HTMLDivElement>(null);
  const previousExpandedCount = useRef(0);

  useEffect(() => {
    const currentCount =
      expandedKeys === "all"
        ? (data?.perRekening.length ?? 0)
        : expandedKeys.size;

    if (currentCount > previousExpandedCount.current) {
      requestAnimationFrame(() => {
        tableRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      });
    }

    previousExpandedCount.current = currentCount;
  }, [expandedKeys, data]);

  // Render baris anak (bulanan)
  const renderChildRow = (r: DataBulanan, kode: string) => (
    <Table.Row id={`${kode}-${r.uraian}`} textValue={r.uraian}>
      <Table.Cell />

      <Table.Cell>{r.uraian}</Table.Cell>

      <Table.Cell className="text-end tabular-nums">{rp(r.awal)}</Table.Cell>

      <Table.Cell className="text-end tabular-nums">{rp(r.masuk)}</Table.Cell>

      <Table.Cell className="text-end tabular-nums">{rp(r.keluar)}</Table.Cell>

      <Table.Cell className="text-end font-medium tabular-nums">
        {rp(r.saldo)}
      </Table.Cell>
    </Table.Row>
  );

  // Render baris utama (kode rekening)
  const renderExpandableRow = (r: DataPerRekening) => (
    <Table.Row id={r.kode} textValue={r.uraian}>
      <Table.Cell className="whitespace-nowrap">
        {({ hasChildItems, isDisabled, isExpanded, isTreeColumn }) => (
          <span className="flex items-center gap-1">
            {hasChildItems && isTreeColumn && (
              <Button
                isIconOnly
                aria-label="Toggle row"
                isDisabled={isDisabled}
                size="sm"
                slot="chevron"
                variant="ghost"
              >
                <ChevronRight
                  className={cn(
                    "size-4 text-muted transition-transform duration-150",
                    isExpanded && "rotate-90",
                  )}
                />
              </Button>
            )}

            <span>{r.kode}</span>
          </span>
        )}
      </Table.Cell>

      <Table.Cell>{r.uraian}</Table.Cell>

      <Table.Cell className="text-end tabular-nums"></Table.Cell>

      <Table.Cell className="text-end tabular-nums"></Table.Cell>

      <Table.Cell className="text-end tabular-nums"></Table.Cell>

      <Table.Cell className="text-end font-medium tabular-nums"></Table.Cell>

      <Table.Collection items={r.children}>
        {(child) => renderChildRow(child, r.kode)}
      </Table.Collection>
    </Table.Row>
  );

  return (
    <Card className="rounded-lg">
      <Card.Header>
        <Card.Title>Rekap Saldo Persediaan</Card.Title>
      </Card.Header>

      <Card.Content>
        <Table ref={tableRef}>
          <Table.ScrollContainer className="max-h-none overflow-visible">
            <Table.Content
              aria-label="Saldo per kode rekening"
              className=""
              expandedKeys={expandedKeys}
              onExpandedChange={setExpandedKeys}
              treeColumn="kode"
            >
              <Table.Header className="sticky top-0 z-10">
                <Table.Column isRowHeader id="kode">
                  Kode rekening
                </Table.Column>

                <Table.Column id="uraian">Uraian</Table.Column>

                <Table.Column id="awal" className="text-end">
                  Saldo awal
                </Table.Column>

                <Table.Column id="masuk" className="text-end">
                  Pengadaan
                </Table.Column>

                <Table.Column id="keluar" className="text-end">
                  Pengeluaran
                </Table.Column>

                <Table.Column id="saldo" className="text-end">
                  Saldo akhir
                </Table.Column>
              </Table.Header>

              <Table.Body
                items={data?.perRekening ?? []}
                renderEmptyState={() => (
                  <p className="p-4 text-center text-muted">Belum ada data</p>
                )}
                className="h-10 overflow-hidden"
              >
                {renderExpandableRow}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Card.Content>
    </Card>
  );
};

export default RekapSaldoRekening;
