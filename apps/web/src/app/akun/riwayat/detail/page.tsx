"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AccountHeader } from "@/components/account/account-header";
import {
  detailStatus,
  OrderDetail,
  ReservationDetail,
} from "@/components/tracking/order-detail";
import type { OrderHistory } from "@/lib/tracking";
import { useApi } from "@/lib/use-api";

/** Detail satu order: ?no=<nomor pesanan atau kode reservasi>&tag=<opsional>. */
function Detail() {
  const params = useSearchParams();
  const no = params.get("no") ?? "";
  const { data, error } = useApi<OrderHistory>("/customer/history");

  // Kode reservasi lama tetap terbuka setelah reservasinya menjadi pesanan
  const order = data?.orders.find(
    (row) => row.order_number === no || row.reservation?.code === no,
  );
  const reservation = data?.reservations.find((row) => row.code === no);
  const found = order ?? reservation;

  return (
    <div className="min-h-screen bg-washoe-warm-bg">
      <AccountHeader
        title={
          order?.order_number ??
          reservation?.code ??
          (data ? "Order tidak ditemukan" : "Detail order")
        }
        back={
          <Link
            href="/akun/riwayat"
            className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-white/80 transition hover:text-white"
          >
            <ChevronLeft className="size-4" aria-hidden />
            Riwayat order
          </Link>
        }
      >
        {found ? (
          <p className="text-base font-semibold text-white">
            {detailStatus(order, reservation)}
          </p>
        ) : null}
      </AccountHeader>
      <main className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 pb-16 sm:px-6">
        {order ? (
          <OrderDetail
            key={order.id}
            order={order}
            initialTag={params.get("tag")}
          />
        ) : reservation ? (
          <ReservationDetail row={reservation} />
        ) : (
          <p className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 text-sm text-washoe-text-secondary shadow-sm">
            {error ??
              (data
                ? "Order ini tidak ada di akunmu. Pilih lagi dari riwayat order."
                : "Memuat order...")}
          </p>
        )}
      </main>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-washoe-warm-bg" />}>
      <Detail />
    </Suspense>
  );
}
