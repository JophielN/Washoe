"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { buttonGhostClassName, cardClassName } from "@/components/ui/form";
import {
  WALK_IN,
  formatDate,
  formatRupiah,
  paymentStatusLabel,
  pickupSlotLabel,
  reservationPaymentLabel,
  shoeStatusLabel,
} from "@/lib/format";
import { canAccess } from "@/lib/roles";
import {
  orderStage,
  shoeName,
  type OrderHistory,
  type TrackedOrder,
  type TrackedReservation,
} from "@/lib/tracking";
import { useApi } from "@/lib/use-api";

const cardClass =
  "rounded-xl border border-washoe-border bg-washoe-bg p-3 text-sm";
const linkClass =
  "inline-flex min-h-9 items-center font-medium text-washoe-primary hover:underline";

function ReservationItem({
  row,
  canCashier,
}: {
  row: TrackedReservation;
  canCashier: boolean;
}) {
  return (
    <article className={cardClass}>
      <p className="font-semibold text-washoe-text">{row.customer_name}</p>
      <p className="text-washoe-text-secondary">{row.code}</p>
      <p className="mt-2 text-washoe-text">
        {row.service_name}, {row.shoe_count} pasang
      </p>
      <p className="mt-1 text-washoe-text-secondary">
        {[
          row.preferred_date ? formatDate(row.preferred_date) : "Fleksibel",
          row.preferred_slot
            ? (pickupSlotLabel[row.preferred_slot] ?? row.preferred_slot)
            : null,
        ]
          .filter(Boolean)
          .join(", ")}
      </p>
      <p className="text-washoe-text-secondary">
        {[row.address, row.area].filter(Boolean).join(", ")}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-washoe-text-secondary">
          {reservationPaymentLabel[row.payment_status] ?? "Belum dibayar"}
        </span>
        {row.status === "picked_up" && canCashier ? (
          <Link href={`/kasir?reservasi=${row.id}`} className={linkClass}>
            Proses ke kasir
          </Link>
        ) : (
          <Link href="/reservasi" className={linkClass}>
            Buka reservasi
          </Link>
        )}
      </div>
    </article>
  );
}

function OrderItem({ order }: { order: TrackedOrder }) {
  const remaining = Number(order.total_amount) - Number(order.paid_amount);
  return (
    <article className={cardClass}>
      <p className="font-semibold text-washoe-text">
        {order.customers?.full_name ?? WALK_IN}
      </p>
      <p className="text-washoe-text-secondary">{order.order_number}</p>
      <ul className="mt-2 space-y-1">
        {order.shoes.map((shoe) => (
          <li key={shoe.id} className="text-washoe-text">
            <span className="font-medium tabular-nums">{shoe.tag_number}</span>{" "}
            {shoeName(shoe)}
            <span className="block text-xs text-washoe-text-secondary">
              {shoeStatusLabel[shoe.status]}
              {shoe.assignee ? `, ${shoe.assignee.full_name}` : null}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-washoe-text-secondary">
          {remaining > 0
            ? `Sisa ${formatRupiah(remaining)}`
            : paymentStatusLabel[order.payment_status]}
        </span>
        {orderStage(order) === "ready" ? (
          <Link href={`/pesanan/detail?id=${order.id}`} className={linkClass}>
            Selesaikan
          </Link>
        ) : (
          <Link
            href={`/pelacakan?cari=${encodeURIComponent(order.order_number)}`}
            className={linkClass}
          >
            Lacak
          </Link>
        )}
      </div>
    </article>
  );
}

/** Semua booking yang belum selesai, dari reservasi masuk sampai siap diambil. */
export function BookingBoard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi<OrderHistory>("/bookings");
  const canCashier = !!user && canAccess(user.role, "/kasir");

  const reservations = (status: string) =>
    (data?.reservations ?? [])
      .filter((r) => r.status === status)
      .map((r) => (
        <ReservationItem key={r.id} row={r} canCashier={canCashier} />
      ));
  const orders = (...stages: string[]) =>
    (data?.orders ?? [])
      .filter((o) => stages.includes(orderStage(o)))
      .map((o) => <OrderItem key={o.id} order={o} />);

  const columns = [
    { title: "Menunggu konfirmasi", cards: reservations("pending") },
    { title: "Siap dijemput", cards: reservations("confirmed") },
    { title: "Menunggu kasir", cards: reservations("picked_up") },
    { title: "Antrean cuci", cards: orders("queued") },
    { title: "Dicuci dan finishing", cards: orders("washing", "finishing") },
    { title: "Siap diambil", cards: orders("ready") },
  ];

  return (
    <div>
      <PageHeader
        title="Booking berjalan"
        description="Semua order yang belum selesai, dari reservasi masuk sampai sepatu siap diambil."
        action={
          <button
            type="button"
            className={buttonGhostClassName}
            onClick={() => void reload()}
          >
            Muat ulang
          </button>
        }
      />
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {columns.map((column) => (
          <section key={column.title} className={`${cardClassName} p-4`}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-washoe-text">
                {column.title}
              </h2>
              <span className="rounded-md bg-washoe-neutral-bg px-2 py-0.5 text-xs font-medium text-washoe-text-secondary tabular-nums">
                {column.cards.length}
              </span>
            </div>
            {column.cards.length ? (
              <div className="space-y-3">{column.cards}</div>
            ) : (
              <p className="text-sm text-washoe-text-secondary">
                {loading ? "Memuat..." : "Kosong"}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
