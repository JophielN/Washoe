"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRupiah, paymentStatusLabel, WALK_IN } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  buttonPrimaryClassName,
  tableHeadRowClassName,
  tableWrapClassName,
} from "@/components/ui/form";

type OrderRow = {
  id: string;
  order_number: string;
  total_amount: number;
  paid_amount: number;
  payment_status: string;
  customers?: { full_name?: string } | null;
};

export function PaymentsPage() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const all = await apiFetch<OrderRow[]>("/orders");
        setRows(
          all.filter((o) => ["unpaid", "partial"].includes(o.payment_status)),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat");
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title="Pembayaran"
        description="Pesanan yang masih memiliki sisa pembayaran."
      />
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <div className={tableWrapClassName}>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className={tableHeadRowClassName}>
              <th className="px-4 py-3 font-medium">No. transaksi</th>
              <th className="px-4 py-3 font-medium">Pelanggan</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Sisa</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-washoe-text-muted" colSpan={6}>
                  Tidak ada tagihan terbuka.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const remaining =
                  Number(row.total_amount) - Number(row.paid_amount);
                return (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3">
                      <Link
                        className="font-medium text-washoe-primary hover:underline"
                        href={`/pesanan/detail?id=${row.id}`}
                      >
                        {row.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {row.customers?.full_name ?? WALK_IN}
                    </td>
                    <td className="px-4 py-3">
                      {formatRupiah(Number(row.total_amount))}
                    </td>
                    <td className="px-4 py-3 font-medium text-washoe-warning">
                      {formatRupiah(remaining)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          paymentStatusLabel[row.payment_status] ??
                          row.payment_status
                        }
                        tone="warning"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/pesanan/detail?id=${row.id}#bayar`}
                        className={buttonPrimaryClassName}
                      >
                        Bayar
                      </Link>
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
