"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { OrderHistoryList } from "@/components/tracking/order-history-list";
import { cardClassName, inputClassName } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import type { OrderHistory } from "@/lib/tracking";
import { useApi } from "@/lib/use-api";

type Customer = {
  id: string;
  full_name: string;
  phone: string;
  address: string | null;
  area: string | null;
  order_count?: number;
};

/** Riwayat order per pelanggan. Pelanggan terpilih ada di ?id=. */
export function CustomerHistoryPage() {
  const id = useSearchParams().get("id");
  const [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());
  const list = useApi<Customer[]>(
    `/customers${query ? `?search=${encodeURIComponent(query)}` : ""}`,
  );
  const detail = useApi<OrderHistory & { customer: Customer }>(
    id ? `/customers/${id}/history` : null,
  );
  const customer = detail.data?.customer;

  return (
    <div>
      <PageHeader
        title="Riwayat order"
        description="Pilih pelanggan untuk melihat semua reservasi dan pesanannya."
      />
      <div className="grid items-start grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <section className={`${cardClassName} p-4`}>
          <input
            className={inputClassName}
            type="search"
            placeholder="Cari nama atau nomor HP"
            aria-label="Cari pelanggan"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {list.error ? (
            <p className="mt-3 text-sm text-red-600">{list.error}</p>
          ) : null}
          <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto">
            {(list.data ?? []).map((row) => (
              <li key={row.id}>
                <Link
                  href={`/riwayat-order?id=${row.id}`}
                  aria-current={row.id === id ? "true" : undefined}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    row.id === id
                      ? "bg-washoe-primary text-white"
                      : "text-washoe-text hover:bg-washoe-neutral-bg",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {row.full_name}
                    </span>
                    <span className="opacity-75">{row.phone}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums opacity-75">
                    {row.order_count ?? 0} order
                  </span>
                </Link>
              </li>
            ))}
            {list.data?.length === 0 ? (
              <li className="px-3 py-2 text-sm text-washoe-text-secondary">
                Pelanggan tidak ditemukan.
              </li>
            ) : null}
          </ul>
        </section>

        <section className="min-w-0 max-w-3xl">
          {!id ? (
            <p className="text-sm text-washoe-text-secondary">
              Belum ada pelanggan yang dipilih.
            </p>
          ) : detail.error ? (
            <p className="text-sm text-red-600">{detail.error}</p>
          ) : detail.loading || !detail.data || !customer ? (
            <p className="text-sm text-washoe-text-secondary">Memuat...</p>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-washoe-text">
                  {customer.full_name}
                </h2>
                <p className="text-sm text-washoe-text-secondary">
                  {[customer.phone, customer.address, customer.area]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <OrderHistoryList
                key={customer.id}
                history={detail.data}
                staff
                empty="Pelanggan ini belum pernah order."
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
