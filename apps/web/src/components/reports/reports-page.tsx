"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { FEATURES } from "@/lib/features";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type SalesReport = {
  total: number;
  count: number;
  rows: Array<{
    order_number: string;
    total_amount: number;
    payment_status: string;
    created_at: string;
    customers?: { full_name?: string } | null;
  }>;
};

type Bestsellers = {
  services: Array<{ name: string; qty: number; amount: number }>;
  products: Array<{ name: string; qty: number; amount: number }>;
};

type StockRow = {
  id: string;
  sku: string;
  name: string;
  stock_qty: number;
  min_stock_qty: number;
  sell_price: number;
};

export function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sales, setSales] = useState<SalesReport | null>(null);
  const [best, setBest] = useState<Bestsellers | null>(null);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", new Date(from).toISOString());
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        qs.set("to", end.toISOString());
      }
      const q = qs.toString();
      const [s, b, st] = await Promise.all([
        apiFetch<SalesReport>(`/reports/sales${q ? `?${q}` : ""}`),
        apiFetch<Bestsellers>(`/reports/bestsellers${q ? `?${q}` : ""}`),
        FEATURES.wms
          ? apiFetch<StockRow[]>("/reports/stock")
          : Promise.resolve([] as StockRow[]),
      ]);
      setSales(s);
      setBest(b);
      setStock(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function exportCsv() {
    void (async () => {
      const qs = new URLSearchParams();
      if (from) qs.set("from", new Date(from).toISOString());
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        qs.set("to", end.toISOString());
      }
      const { getApiUrl } = await import("@/lib/public-url");
      const api = getApiUrl();
      const { getToken } = await import("@/lib/auth");
      const token = getToken();
      const response = await fetch(
        `${api}/reports/sales/export?${qs.toString()}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!response.ok) {
        setError("Gagal ekspor CSV");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "washoe-sales.csv";
      a.click();
      URL.revokeObjectURL(url);
    })();
  }

  function exportPdf() {
    window.print();
  }

  return (
    <div className="space-y-6 print:space-y-4">
      <PageHeader
        title="Laporan"
        description={
          FEATURES.wms
            ? "Penjualan, produk/jasa terlaris, dan posisi stok."
            : "Penjualan dan produk/jasa terlaris."
        }
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" className={buttonGhostClassName} onClick={exportCsv}>
              Ekspor CSV
            </button>
            <button type="button" className={buttonPrimaryClassName} onClick={exportPdf}>
              Cetak / PDF
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 print:hidden">
        <input
          className={`${inputClassName} max-w-[180px]`}
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <input
          className={`${inputClassName} max-w-[180px]`}
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <button type="button" className={buttonGhostClassName} onClick={() => void load()}>
          Terapkan
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section
        className={`grid gap-4 ${FEATURES.wms ? "md:grid-cols-2" : ""}`}
      >
        <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <p className="text-sm text-washoe-text-muted">Total penjualan</p>
          <p className="mt-2 text-2xl font-semibold text-washoe-text">
            {formatRupiah(sales?.total ?? 0)}
          </p>
          <p className="mt-1 text-sm text-washoe-text-secondary">
            {sales?.count ?? 0} transaksi
          </p>
        </article>
        {FEATURES.wms ? (
          <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
            <p className="text-sm text-washoe-text-muted">SKU aktif</p>
            <p className="mt-2 text-2xl font-semibold text-washoe-text">
              {stock.length}
            </p>
          </article>
        ) : null}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <h2 className="font-semibold text-washoe-text">Jasa terlaris</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {(best?.services ?? []).map((row) => (
              <li key={row.name} className="flex justify-between gap-3">
                <span>{row.name}</span>
                <span className="text-washoe-text-secondary">
                  {row.qty} terjual, {formatRupiah(row.amount)}
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <h2 className="font-semibold text-washoe-text">Produk terlaris</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {(best?.products ?? []).map((row) => (
              <li key={row.name} className="flex justify-between gap-3">
                <span>{row.name}</span>
                <span className="text-washoe-text-secondary">
                  {row.qty} terjual, {formatRupiah(row.amount)}
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
              <th className="px-4 py-3 font-medium">No</th>
              <th className="px-4 py-3 font-medium">Pelanggan</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Tanggal</th>
            </tr>
          </thead>
          <tbody>
            {(sales?.rows ?? []).slice(0, 30).map((row) => (
              <tr
                key={row.order_number}
                className="border-b border-washoe-border-subtle last:border-0"
              >
                <td className="px-4 py-3 text-washoe-text">{row.order_number}</td>
                <td className="px-4 py-3">
                  {row.customers?.full_name ?? "Walk-in"}
                </td>
                <td className="px-4 py-3">
                  {formatRupiah(Number(row.total_amount))}
                </td>
                <td className="px-4 py-3">{row.payment_status}</td>
                <td className="px-4 py-3 text-washoe-text-secondary">
                  {new Date(row.created_at).toLocaleString("id-ID")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
