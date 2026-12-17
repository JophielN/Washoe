"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { latestEvent, TrackingFeed } from "@/components/tracking/tracking-feed";
import { cn } from "@/lib/cn";
import {
  formatDate,
  formatRupiah,
  formatTime,
  paymentStatusLabel,
  pickupSlotLabel,
  reservationPaymentLabel,
  reservationStatusLabel,
  shoeStatusLabel,
} from "@/lib/format";
import {
  orderDetailHref,
  orderStage,
  reservationTotal,
  shoeName,
  stageGroup,
  stageLabel,
  stageTone,
  type OrderHistory,
  type StageGroup,
  type TrackedOrder,
  type TrackedReservation,
} from "@/lib/tracking";

type Entry = { at: string; group: StageGroup } & (
  | { order: TrackedOrder; reservation?: undefined }
  | { reservation: TrackedReservation; order?: undefined }
);

const TABS: Array<{ value: "semua" | StageGroup; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "berjalan", label: "Berjalan" },
  { value: "selesai", label: "Selesai" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

function FeedToggle({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-sm font-medium text-washoe-text outline-none focus-visible:ring-2 focus-visible:ring-washoe-primary [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-washoe-text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="pt-3 pb-2">{children}</div>
    </details>
  );
}

function OrderCard({ order }: { order: TrackedOrder }) {
  const stage = orderStage(order);
  const remaining = Number(order.total_amount) - Number(order.paid_amount);
  return (
    <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/pesanan/detail?id=${order.id}`}
            className="font-semibold text-washoe-primary hover:underline"
          >
            {order.order_number}
          </Link>
          <p className="mt-0.5 text-sm text-washoe-text-secondary">
            {formatDate(order.created_at)}
            {order.reservation ? `, dari ${order.reservation.code}` : null}
          </p>
        </div>
        <StatusBadge label={stageLabel(order, stage)} tone={stageTone(stage)} />
      </header>

      <ul className="mt-4 space-y-1.5 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="text-washoe-text">
              {item.description} × {item.quantity}
            </span>
            <span className="text-washoe-text-secondary tabular-nums">
              {formatRupiah(Number(item.line_total))}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-washoe-border-subtle pt-3 text-sm">
        <span className="text-washoe-text-secondary">
          {paymentStatusLabel[order.payment_status]}
          {remaining > 0 && order.payment_status !== "cancelled"
            ? `, sisa ${formatRupiah(remaining)}`
            : null}
        </span>
        <span className="font-semibold text-washoe-text tabular-nums">
          {formatRupiah(Number(order.total_amount))}
        </span>
      </div>
      {order.cancel_reason ? (
        <p className="mt-2 text-sm text-washoe-text-secondary">
          Alasan batal: {order.cancel_reason}
        </p>
      ) : null}

      {order.shoes.length ? (
        <div className="mt-3 divide-y divide-washoe-border-subtle border-t border-washoe-border-subtle">
          {order.shoes.map((shoe) => (
            <FeedToggle
              key={shoe.id}
              label={`Tag ${shoe.tag_number}, ${shoeName(shoe)}: ${shoeStatusLabel[shoe.status] ?? "Diproses"}`}
            >
              <TrackingFeed events={shoe.events} />
            </FeedToggle>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function ReservationCard({ row }: { row: TrackedReservation }) {
  return (
    <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-washoe-text">{row.code}</p>
          <p className="mt-0.5 text-sm text-washoe-text-secondary">
            Reservasi pickup, {formatDate(row.created_at)}
          </p>
        </div>
        <StatusBadge
          label={reservationStatusLabel[row.status] ?? "Diproses"}
          tone={stageTone(row.status)}
        />
      </header>
      <p className="mt-4 text-sm text-washoe-text">
        {row.service_name}, {row.shoe_count} pasang
      </p>
      <p className="mt-1 text-sm text-washoe-text-secondary">
        Jemput:{" "}
        {[
          row.preferred_date ? formatDate(row.preferred_date) : "Fleksibel",
          row.preferred_slot
            ? (pickupSlotLabel[row.preferred_slot] ?? row.preferred_slot)
            : null,
          row.address,
          row.area,
        ]
          .filter(Boolean)
          .join(", ")}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-washoe-border-subtle pt-3 text-sm">
        <span className="text-washoe-text-secondary">
          {reservationPaymentLabel[row.payment_status] ?? "Belum dibayar"}
        </span>
        <span className="font-semibold text-washoe-text tabular-nums">
          {formatRupiah(reservationTotal(row))}
        </span>
      </div>
      <div className="mt-3 border-t border-washoe-border-subtle">
        <FeedToggle label="Lihat perjalanan reservasi">
          <TrackingFeed events={row.events} />
        </FeedToggle>
      </div>
    </article>
  );
}

/** Kartu ringkas untuk pelanggan. Seluruh kartu membuka halaman detail. */
function CustomerCard({ entry }: { entry: Entry }) {
  const { order, reservation } = entry;
  const stage = order ? orderStage(order) : reservation.status;
  const number = order ? order.order_number : reservation.code;
  const pairs = order
    ? order.items.reduce((sum, item) => sum + item.quantity, 0)
    : reservation.shoe_count;
  const services = order
    ? [...new Set(order.items.map((item) => item.description))].join(", ")
    : reservation.service_name;
  const latest = latestEvent(
    order ? order.shoes.flatMap((shoe) => shoe.events) : reservation.events,
  );
  return (
    <Link
      href={orderDetailHref(number)}
      className="group block rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm transition outline-none hover:border-washoe-primary focus-visible:ring-2 focus-visible:ring-washoe-primary"
    >
      <span className="flex flex-wrap items-start justify-between gap-3">
        <span>
          <span className="block font-semibold text-washoe-text">{number}</span>
          <span className="mt-0.5 block text-sm text-washoe-text-secondary">
            {order ? "Pesanan" : "Reservasi pickup"}, {formatDate(entry.at)}
          </span>
        </span>
        <StatusBadge
          label={
            order
              ? stageLabel(order, stage)
              : (reservationStatusLabel[stage] ?? "Diproses")
          }
          tone={stageTone(stage)}
        />
      </span>
      <span className="mt-4 flex items-baseline justify-between gap-3 text-sm text-washoe-text">
        <span>
          {services}, {pairs} pasang
        </span>
        <span className="font-semibold tabular-nums">
          {formatRupiah(
            order ? Number(order.total_amount) : reservationTotal(reservation),
          )}
        </span>
      </span>
      <span className="mt-3 flex items-center justify-between gap-3 border-t border-washoe-border-subtle pt-3 text-sm">
        <span className="min-w-0 text-washoe-text-secondary">
          {latest
            ? `${latest.title}, ${formatDate(latest.at)} ${formatTime(latest.at)}`
            : "Belum ada perkembangan"}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-washoe-primary">
          Lacak
          <ChevronRight
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </span>
      </span>
    </Link>
  );
}

function reservationGroup(status: string): StageGroup {
  if (status === "cancelled") return "dibatalkan";
  return status === "completed" ? "selesai" : "berjalan";
}

/** Riwayat order pelanggan. Dipakai di akun pelanggan dan panel admin. */
export function OrderHistoryList({
  history,
  staff = false,
  empty = "Belum ada order.",
}: {
  history: OrderHistory;
  staff?: boolean;
  empty?: React.ReactNode;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("semua");

  const entries = useMemo(() => {
    const rows: Entry[] = [
      ...history.orders.map((order) => ({
        at: order.created_at,
        group: stageGroup(orderStage(order)),
        order,
      })),
      ...history.reservations.map((reservation) => ({
        at: reservation.created_at,
        group: reservationGroup(reservation.status),
        reservation,
      })),
    ];
    return rows.sort((a, b) => b.at.localeCompare(a.at));
  }, [history]);

  const inTab = (value: typeof tab) =>
    value === "semua" ? entries : entries.filter((e) => e.group === value);
  const shown = inTab(tab);

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-washoe-border bg-washoe-surface p-6 text-sm text-washoe-text-secondary shadow-sm">
        {empty}
      </div>
    );
  }

  return (
    <div>
      <div
        role="group"
        aria-label="Saring riwayat"
        className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-washoe-border bg-washoe-surface p-1"
      >
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "min-h-10 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition",
              tab === item.value
                ? "bg-washoe-primary text-white"
                : "text-washoe-text-secondary hover:bg-washoe-neutral-bg",
            )}
          >
            {item.label} ({inTab(item.value).length})
          </button>
        ))}
      </div>
      <div className="space-y-4">
        {shown.length === 0 ? (
          <p className="px-1 py-4 text-sm text-washoe-text-secondary">
            Tidak ada order di bagian ini.
          </p>
        ) : null}
        {shown.map((entry) =>
          !staff ? (
            <CustomerCard
              key={(entry.order ?? entry.reservation).id}
              entry={entry}
            />
          ) : entry.order ? (
            <OrderCard key={entry.order.id} order={entry.order} />
          ) : (
            <ReservationCard
              key={entry.reservation.id}
              row={entry.reservation}
            />
          ),
        )}
      </div>
    </div>
  );
}
