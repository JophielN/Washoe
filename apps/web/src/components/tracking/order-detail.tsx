"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  TrackingFeed,
  TrackingSteps,
} from "@/components/tracking/tracking-feed";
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
  whatsappUrl,
} from "@/lib/format";
import {
  orderStage,
  reservationTotal,
  shoeName,
  stageLabel,
  stageTone,
  type PickupInfo,
  type TrackedOrder,
  type TrackedReservation,
} from "@/lib/tracking";

const STORE_PHONE = "089503312319";

const cardClassName =
  "rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm sm:p-6";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cardClassName}>
      <h2 className="font-display mb-4 text-lg font-bold text-washoe-text">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Line({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3",
        strong
          ? "border-t border-washoe-border-subtle pt-3 text-base font-semibold text-washoe-text"
          : "text-sm",
      )}
    >
      <dt className={strong ? undefined : "text-washoe-text-secondary"}>
        {label}
      </dt>
      <dd className="text-right text-washoe-text tabular-nums">{value}</dd>
    </div>
  );
}

function Summary({
  number,
  createdAt,
  children,
}: {
  number: string;
  createdAt: string;
  children: React.ReactNode;
}) {
  const help = `${whatsappUrl(STORE_PHONE)}?text=${encodeURIComponent(
    `Halo Washoe, saya mau tanya soal order ${number}.`,
  )}`;
  return (
    <aside className="md:sticky md:top-4">
      <Card title="Ringkasan">
        <p className="mb-3 text-sm text-washoe-text-secondary">
          {formatDate(createdAt)}, {formatTime(createdAt)} WIB
        </p>
        <dl className="space-y-2.5">{children}</dl>
        <a
          href={help}
          target="_blank"
          rel="noreferrer"
          className="mt-5 flex min-h-11 items-center justify-center rounded-xl border border-washoe-border text-sm font-semibold text-washoe-text transition hover:border-washoe-primary hover:bg-washoe-neutral-bg"
        >
          Minta bantuan
        </a>
      </Card>
    </aside>
  );
}

function PickupCard({ info }: { info: PickupInfo }) {
  const schedule = [
    info.preferred_date ? formatDate(info.preferred_date) : "Tanggal fleksibel",
    info.preferred_slot
      ? (pickupSlotLabel[info.preferred_slot] ?? info.preferred_slot)
      : null,
  ].filter(Boolean);
  return (
    <Card title="Alamat jemput">
      <div className="space-y-1 text-sm text-washoe-text-secondary">
        <p className="font-medium text-washoe-text">{info.customer_name}</p>
        {info.address ? <p>{info.address}</p> : null}
        {info.area ? <p>{info.area}, Malang</p> : null}
        <p className="tabular-nums">{info.phone}</p>
        <p className="pt-2">Jadwal: {schedule.join(", ")}</p>
      </div>
    </Card>
  );
}

function Layout({
  aside,
  children,
}: {
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-4">{children}</div>
      {aside}
    </div>
  );
}

/** Pelacakan per sepatu. Kalau sepatunya lebih dari satu, pilih lewat nomor tag. */
function ShoeTracking({
  order,
  initialTag,
}: {
  order: TrackedOrder;
  initialTag: string | null;
}) {
  const [tag, setTag] = useState(initialTag);
  const shoe =
    order.shoes.find((item) => item.tag_number === tag) ?? order.shoes[0];
  if (!shoe) {
    return (
      <p className="text-sm text-washoe-text-secondary">
        Belum ada sepatu yang dicatat di order ini.
      </p>
    );
  }
  return (
    <>
      {order.shoes.length > 1 ? (
        <div
          role="group"
          aria-label="Pilih sepatu"
          className="mb-5 flex flex-wrap gap-2"
        >
          {order.shoes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === shoe.id}
              onClick={() => setTag(item.tag_number)}
              className={cn(
                "min-h-11 rounded-xl border px-3 py-1.5 text-left text-sm transition",
                item.id === shoe.id
                  ? "border-washoe-primary bg-washoe-primary text-white"
                  : "border-washoe-border text-washoe-text hover:border-washoe-primary",
              )}
            >
              <span className="block font-semibold tabular-nums">
                {item.tag_number}
              </span>
              <span className="block text-xs opacity-80">{shoeName(item)}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-washoe-text">
          Tag <span className="tabular-nums">{shoe.tag_number}</span>,{" "}
          {shoeName(shoe)}
        </p>
        <StatusBadge
          label={shoeStatusLabel[shoe.status] ?? "Diproses"}
          tone={stageTone(shoe.status)}
        />
      </div>
      <div className="mb-7">
        <TrackingSteps status={shoe.status} />
      </div>
      <TrackingFeed events={shoe.events} />
    </>
  );
}

export function OrderDetail({
  order,
  initialTag,
}: {
  order: TrackedOrder;
  initialTag: string | null;
}) {
  const total = Number(order.total_amount);
  const paid = Number(order.paid_amount);
  const discount = Number(order.discount_amount);
  const remaining = total - paid;
  const cancelled = order.payment_status === "cancelled";
  return (
    <Layout
      aside={
        <Summary number={order.order_number} createdAt={order.created_at}>
          <Line label="Subtotal" value={formatRupiah(Number(order.subtotal))} />
          {discount > 0 ? (
            <Line label="Diskon" value={`-${formatRupiah(discount)}`} />
          ) : null}
          <Line label="Total" value={formatRupiah(total)} strong />
          <Line label="Dibayar" value={formatRupiah(paid)} />
          {remaining > 0 && !cancelled ? (
            <Line label="Sisa" value={formatRupiah(remaining)} />
          ) : null}
          <Line
            label="Pembayaran"
            value={paymentStatusLabel[order.payment_status]}
          />
        </Summary>
      }
    >
      {order.cancel_reason ? (
        <p className={cn(cardClassName, "text-sm text-washoe-text-secondary")}>
          Alasan batal: {order.cancel_reason}
        </p>
      ) : null}
      <Card title="Layanan">
        <ul className="divide-y divide-washoe-border-subtle">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="font-semibold text-washoe-text">
                  {item.description}
                </p>
                <p className="mt-0.5 text-washoe-text-secondary">
                  {item.quantity} pasang,{" "}
                  {formatRupiah(Number(item.line_total) / item.quantity)} per
                  pasang
                </p>
                {order.shoes
                  .filter((shoe) => shoe.order_item_id === item.id)
                  .map((shoe) => (
                    <p key={shoe.id} className="text-washoe-text-secondary">
                      Tag{" "}
                      <span className="tabular-nums">{shoe.tag_number}</span>,{" "}
                      {shoeName(shoe)}
                    </p>
                  ))}
              </div>
              <p className="shrink-0 font-semibold text-washoe-text tabular-nums">
                {formatRupiah(Number(item.line_total))}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Pelacakan">
        <ShoeTracking order={order} initialTag={initialTag} />
      </Card>
      {order.reservation ? <PickupCard info={order.reservation} /> : null}
    </Layout>
  );
}

export function ReservationDetail({ row }: { row: TrackedReservation }) {
  return (
    <Layout
      aside={
        <Summary number={row.code} createdAt={row.created_at}>
          <Line
            label={`${row.shoe_count} pasang`}
            value={formatRupiah(Number(row.service_price) * row.shoe_count)}
          />
          <Line
            label="Total"
            value={formatRupiah(reservationTotal(row))}
            strong
          />
          <Line
            label="Pembayaran"
            value={
              reservationPaymentLabel[row.payment_status] ?? "Belum dibayar"
            }
          />
        </Summary>
      }
    >
      <Card title="Layanan">
        <div className="flex justify-between gap-4 text-sm">
          <div>
            <p className="font-semibold text-washoe-text">{row.service_name}</p>
            <p className="mt-0.5 text-washoe-text-secondary">
              {row.shoe_count} pasang, {formatRupiah(Number(row.service_price))}{" "}
              per pasang
            </p>
            {row.notes ? (
              <p className="mt-1 text-washoe-text-secondary">
                Catatan: {row.notes}
              </p>
            ) : null}
          </div>
        </div>
      </Card>
      <Card title="Pelacakan">
        <TrackingFeed events={row.events} />
      </Card>
      <PickupCard info={row} />
    </Layout>
  );
}

/** Judul dan status untuk kepala halaman detail. */
export function detailStatus(
  order: TrackedOrder | undefined,
  reservation: TrackedReservation | undefined,
) {
  if (order) return stageLabel(order, orderStage(order));
  return reservation
    ? (reservationStatusLabel[reservation.status] ?? "Diproses")
    : "";
}
