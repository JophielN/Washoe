"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  formatRupiah,
  paymentStatusLabel,
  shoeStatusLabel,
} from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  inputClassName,
  buttonGhostClassName,
  tableHeadRowClassName,
  tableWrapClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type OrderRow = {
  id: string;
  order_number: string;
  total_amount: number;
  payment_status: string;
  created_at: string;
  customers?: { full_name?: string } | null;
  order_items?: Array<{
    item_type: string;
    quantity: number;
    shoe_items?: Array<{ status: string }>;
  }>;
};

function paymentTone(status: string) {
  if (status === "paid") return "success" as const;
  if (status === "partial") return "warning" as const;
  if (status === "cancelled") return "neutral" as const;
  return "warning" as const;
}

function workLabel(order: OrderRow) {
  const statuses =
    order.order_items?.flatMap((i) =>
      (i.shoe_items ?? []).map((s) => s.status),
    ) ?? [];
  if (statuses.length === 0) {
    const products = order.order_items?.filter(
      (i) => i.item_type === "product",
    ).length;
    return products ? "Produk" : "-";
  }
  if (statuses.every((s) => s === "picked_up")) return "Diambil";
  if (statuses.some((s) => s === "ready")) return "Siap diambil";
  if (statuses.some((s) => s === "finishing")) return "Finishing";
  if (statuses.some((s) => s === "washing")) return "Pencucian";
  return "Antrian";
}

export function OrdersListPage() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (paymentStatus) params.set("payment_status", paymentStatus);
      const qs = params.toString();
      setRows(await apiFetch<OrderRow[]>(`/orders${qs ? `?${qs}` : ""}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat pesanan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <PageHeader
        title="Pesanan"
        description="Daftar transaksi jasa dan produk."
        action={
          <Link
            href="/kasir"
            className="rounded-xl bg-washoe-primary px-4 py-2.5 text-sm font-semibold text-white"
          >
            + Transaksi baru
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className={`${inputClassName} max-w-xs`}
          placeholder="Cari no. transaksi"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <MenuSelect
          value={paymentStatus}
          onValueChange={(next) => setPaymentStatus(next)}
          options={[
            { value: "", label: "Semua pembayaran" },
            { value: "unpaid", label: "Belum lunas" },
            { value: "partial", label: "Sebagian" },
            { value: "paid", label: "Lunas" },
          ]}
          className="max-w-[180px]"
          aria-label="Status pembayaran"
        />
        <button
          type="button"
          className={buttonGhostClassName}
          onClick={() => void load()}
        >
          Filter
        </button>
      </div>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <div className={tableWrapClassName}>
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead>
            <tr className={tableHeadRowClassName}>
              <th className="px-4 py-3 font-medium">No. transaksi</th>
              <th className="px-4 py-3 font-medium">Pelanggan</th>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Pengerjaan</th>
              <th className="px-4 py-3 font-medium">Pembayaran</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-washoe-text-muted" colSpan={6}>
                  Memuat...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-washoe-text-muted" colSpan={6}>
                  Belum ada pesanan.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const itemCount = row.order_items?.length ?? 0;
                const jasa =
                  row.order_items?.filter((i) => i.item_type === "service")
                    .length ?? 0;
                const produk =
                  row.order_items?.filter((i) => i.item_type === "product")
                    .length ?? 0;
                return (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/pesanan/detail?id=${row.id}`}
                        className="font-medium text-washoe-primary hover:underline"
                      >
                        {row.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {row.customers?.full_name ?? "Walk-in"}
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {itemCount ? `${jasa} jasa, ${produk} produk` : "-"}
                    </td>
                    <td className="px-4 py-3">
                      {formatRupiah(Number(row.total_amount))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          shoeStatusLabel[
                            Object.entries(shoeStatusLabel).find(
                              ([, label]) => label === workLabel(row),
                            )?.[0] ?? ""
                          ] || workLabel(row)
                        }
                        tone={
                          workLabel(row) === "Siap diambil" ||
                          workLabel(row) === "Diambil"
                            ? "success"
                            : workLabel(row) === "Antrian"
                              ? "neutral"
                              : "info"
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          paymentStatusLabel[row.payment_status] ??
                          row.payment_status
                        }
                        tone={paymentTone(row.payment_status)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
