"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { OrderHistoryList } from "@/components/tracking/order-history-list";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import type { OrderHistory } from "@/lib/tracking";
import { useApi } from "@/lib/use-api";

/** Lacak order pelanggan dari panel staf. Kata kunci disimpan di ?cari=. */
export function AdminTrackingPage() {
  const router = useRouter();
  const query = useSearchParams().get("cari")?.trim() ?? "";
  const [value, setValue] = useState(query);
  const { data, error, loading } = useApi<OrderHistory>(
    `/tracking?search=${encodeURIComponent(query)}`,
  );

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = value.trim();
    router.push(
      next ? `/pelacakan?cari=${encodeURIComponent(next)}` : "/pelacakan",
    );
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Lacak order"
        description="Cari dengan nomor tag, nomor pesanan, kode reservasi, nama, atau nomor HP pelanggan."
      />
      <form onSubmit={onSubmit} className="mb-6 flex flex-wrap gap-2">
        <input
          className={`${inputClassName} max-w-md min-w-[200px] flex-1`}
          placeholder="Contoh: 00000001 atau nama pelanggan"
          aria-label="Cari order"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className={buttonPrimaryClassName}>Lacak</button>
        {query ? (
          <Link
            href="/pelacakan"
            className={buttonGhostClassName}
            onClick={() => setValue("")}
          >
            Hapus pencarian
          </Link>
        ) : null}
      </form>
      <h2 className="mb-3 text-sm font-semibold text-washoe-text">
        {query ? `Hasil untuk "${query}"` : "Order yang sedang berjalan"}
      </h2>
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : loading || !data ? (
        <p className="text-sm text-washoe-text-secondary">Memuat...</p>
      ) : (
        <OrderHistoryList
          history={data}
          staff
          empty={
            query
              ? "Tidak ada order yang cocok. Periksa lagi nomor atau namanya."
              : "Belum ada order yang berjalan."
          }
        />
      )}
    </div>
  );
}
