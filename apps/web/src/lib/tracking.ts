import { shoeStatusLabel } from "@/lib/format";

/** Bentuk data lacak & riwayat dari API (modul tracking). */

export type TrackEvent = {
  kind: "reservation" | "shoe";
  status: string;
  at: string;
  /** Hanya diisi untuk panel admin */
  by?: string | null;
};

export type TrackedShoe = {
  id: string;
  tag_number: string;
  brand: string | null;
  color: string | null;
  status: string;
  order_item_id: string;
  service_name: string;
  assignee?: { id: string; full_name: string } | null;
  events: TrackEvent[];
};

/** Data penjemputan dari reservasi. */
export type PickupInfo = {
  customer_name: string;
  phone: string;
  address: string | null;
  area: string | null;
  preferred_date: string | null;
  preferred_slot: string | null;
};

export type TrackedOrder = {
  id: string;
  order_number: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  payment_status: string;
  cancel_reason: string | null;
  created_at: string;
  customers: {
    id: string;
    full_name: string;
    phone: string;
    address: string | null;
  } | null;
  reservation: (PickupInfo & { id: string; code: string }) | null;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    line_total: number;
  }>;
  shoes: TrackedShoe[];
};

export type TrackedReservation = PickupInfo & {
  id: string;
  code: string;
  service_name: string;
  service_price: number;
  shoe_count: number;
  notes: string | null;
  status: string;
  payment_status: string;
  payment_amount: number | null;
  created_at: string;
  events: TrackEvent[];
};

export type OrderHistory = {
  orders: TrackedOrder[];
  reservations: TrackedReservation[];
};

const SHOE_STEPS = ["queued", "washing", "finishing", "ready", "picked_up"];

/** Tahap pesanan mengikuti sepatu yang paling belakang pengerjaannya. */
export function orderStage(order: TrackedOrder): string {
  if (order.payment_status === "cancelled") return "cancelled";
  const steps = order.shoes
    .filter((shoe) => shoe.status !== "cancelled")
    .map((shoe) => SHOE_STEPS.indexOf(shoe.status));
  return steps.length ? SHOE_STEPS[Math.min(...steps)] : "picked_up";
}

export type StageGroup = "berjalan" | "selesai" | "dibatalkan";

export function stageGroup(stage: string): StageGroup {
  if (stage === "cancelled") return "dibatalkan";
  return stage === "picked_up" ? "selesai" : "berjalan";
}

export function shoeName(shoe: Pick<TrackedShoe, "brand" | "color">): string {
  return [shoe.brand, shoe.color].filter(Boolean).join(" ") || "Sepatu";
}

export function stageTone(stage: string) {
  if (["ready", "picked_up", "completed"].includes(stage)) {
    return "success" as const;
  }
  return stage === "cancelled" ? ("neutral" as const) : ("info" as const);
}

export function stageLabel(order: TrackedOrder, stage: string): string {
  if (stage === "picked_up") return "Selesai";
  return (
    shoeStatusLabel[stage] ?? (order.shoes.length ? "Diproses" : "Selesai")
  );
}

export function reservationTotal(row: TrackedReservation): number {
  return Number(
    row.payment_amount ?? Number(row.service_price) * row.shoe_count,
  );
}

/** Alamat halaman detail order di akun pelanggan. */
export function orderDetailHref(no: string, tag?: string): string {
  const query = new URLSearchParams({ no, ...(tag ? { tag } : {}) });
  return `/akun/riwayat/detail?${query}`;
}
