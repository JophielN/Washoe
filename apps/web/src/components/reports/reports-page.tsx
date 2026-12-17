"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FinanceCharts,
  type FinancePoint,
} from "@/components/reports/finance-charts";
import {
  PeriodPicker,
  periodOf,
  type Period,
} from "@/components/reports/period-picker";
import { PageHeader } from "@/components/ui/page-header";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
  cardClassName,
  tableHeadRowClassName,
  tableWrapClassName,
} from "@/components/ui/form";
import { request } from "@/lib/api";
import { getToken } from "@/lib/auth";
import {
  WALK_IN,
  formatDate,
  formatRupiah,
  paymentStatusLabel,
} from "@/lib/format";
import { getApiUrl } from "@/lib/public-url";
import { useApi } from "@/lib/use-api";

type Totals = {
  omzet: number;
  expense: number;
  profit: number;
  orders: number;
  paid: number;
};

type Finance = {
  unit: "day" | "month";
  summary: Totals;
  previous: Totals & { from: string; to: string };
  series: FinancePoint[];
  expense_by_category: Array<{ category: string; amount: number }>;
};

type SalesReport = {
  rows: Array<{
    order_number: string;
    total_amount: number;
    payment_status: string;
    created_at: string;
    customers?: { full_name?: string } | null;
  }>;
};

type SoldRow = { name: string; qty: number; amount: number };

const SALES_SHOWN = 30;

/** Batas awal dan akhir hari menurut jam toko (perangkat ini). */
function isoRange(period: Period) {
  return new URLSearchParams({
    from: new Date(`${period.from}T00:00:00`).toISOString(),
    to: new Date(`${period.to}T23:59:59.999`).toISOString(),
  }).toString();
}

function change(now: number, before: number) {
  if (before <= 0) return "Belum ada pembanding dari periode sebelumnya";
  const percent = Math.round(((now - before) / before) * 100);
  if (percent === 0) return "Sama dengan periode sebelumnya";
  return `${percent > 0 ? "Naik" : "Turun"} ${Math.abs(percent)}% dari periode sebelumnya`;
}

function Kpi({
  label,
  value,
  before,
  note,
}: {
  label: string;
  value: number;
  before: number;
  note: string;
}) {
  return (
    <article className={cardClassName}>
      <p className="text-sm text-washoe-text-secondary">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-washoe-text tabular-nums">
        {formatRupiah(value)}
      </p>
      <p className="mt-1 text-sm text-washoe-text-secondary">
        {change(value, before)}
      </p>
      <p className="mt-3 text-xs text-washoe-text-secondary">{note}</p>
    </article>
  );
}

function SoldList({ title, rows }: { title: string; rows: SoldRow[] }) {
  return (
    <article className={cardClassName}>
      <h2 className="font-semibold text-washoe-text">{title}</h2>
      {rows.length ? (
        <ul className="mt-3 space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.name} className="flex justify-between gap-3">
              <span>{row.name}</span>
              <span className="text-washoe-text-secondary tabular-nums">
                {row.qty} terjual, {formatRupiah(row.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-washoe-text-secondary">
          Belum ada penjualan di periode ini.
        </p>
      )}
    </article>
  );
}

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>(() => periodOf("30"));
  const [exportError, setExportError] = useState<string | null>(null);
  const range = isoRange(period);
  const finance = useApi<Finance>(
    `/reports/finance?from=${period.from}&to=${period.to}`,
  );
  const sales = useApi<SalesReport>(`/reports/sales?${range}`);
  const best = useApi<SoldRow[]>(`/reports/bestsellers?${range}`);

  const error = exportError ?? finance.error ?? sales.error ?? best.error;
  const data = finance.data;
  const saleRows = sales.data?.rows ?? [];

  async function exportCsv() {
    setExportError(null);
    try {
      const response = await request(
        `${getApiUrl()}/reports/sales/export?${range}`,
        { headers: { Authorization: `Bearer ${getToken() ?? ""}` } },
      );
      if (!response.ok) throw new Error("Gagal mengekspor CSV. Coba lagi.");
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `penjualan-washoe-${period.from}-sampai-${period.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Gagal ekspor CSV");
    }
  }

  return (
    <div className="space-y-6 print:space-y-4">
      <PageHeader
        title="Laporan"
        description="Omzet, pengeluaran, keuntungan, dan penjualan toko."
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Link href="/pengeluaran" className={buttonGhostClassName}>
              Catat pengeluaran
            </Link>
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => void exportCsv()}
            >
              Ekspor CSV
            </button>
            <button
              type="button"
              className={buttonPrimaryClassName}
              onClick={() => window.print()}
            >
              Cetak / PDF
            </button>
          </div>
        }
      />

      <PeriodPicker value={period} onChange={setPeriod} />
      <p className="hidden text-sm print:block">
        Periode {formatDate(period.from)} sampai {formatDate(period.to)}
      </p>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {data ? (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <Kpi
              label="Omzet"
              value={data.summary.omzet}
              before={data.previous.omzet}
              note={`${data.summary.orders} pesanan, sudah dibayar ${formatRupiah(data.summary.paid)}.`}
            />
            <Kpi
              label="Pengeluaran"
              value={data.summary.expense}
              before={data.previous.expense}
              note="Dari halaman Pengeluaran."
            />
            <Kpi
              label="Keuntungan"
              value={data.summary.profit}
              before={data.previous.profit}
              note="Omzet dikurangi pengeluaran."
            />
          </section>
          <FinanceCharts
            rows={data.series}
            unit={data.unit}
            categories={data.expense_by_category}
          />
        </>
      ) : finance.loading ? (
        <p className="text-sm text-washoe-text-secondary">Memuat laporan...</p>
      ) : null}

      <SoldList title="Jasa terlaris" rows={best.data ?? []} />

      <section>
        <h2 className="mb-3 font-semibold text-washoe-text">
          Daftar penjualan
        </h2>
        <div className={tableWrapClassName}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className={tableHeadRowClassName}>
                <th className="px-4 py-3 font-medium">Nomor pesanan</th>
                <th className="px-4 py-3 font-medium">Pelanggan</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {saleRows.slice(0, SALES_SHOWN).map((row) => (
                <tr
                  key={row.order_number}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3 text-washoe-text">
                    {row.order_number}
                  </td>
                  <td className="px-4 py-3">
                    {row.customers?.full_name ?? WALK_IN}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatRupiah(Number(row.total_amount))}
                  </td>
                  <td className="px-4 py-3">
                    {paymentStatusLabel[row.payment_status]}
                  </td>
                  <td className="px-4 py-3 text-washoe-text-secondary">
                    {new Date(row.created_at).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
              {saleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-washoe-text-secondary"
                  >
                    {sales.loading
                      ? "Memuat..."
                      : "Belum ada penjualan di periode ini."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {saleRows.length > SALES_SHOWN ? (
          <p className="mt-2 text-sm text-washoe-text-secondary">
            Menampilkan {SALES_SHOWN} dari {saleRows.length} penjualan. Daftar
            lengkap ada di ekspor CSV.
          </p>
        ) : null}
      </section>
    </div>
  );
}
