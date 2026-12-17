import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, shoe_status } from '../generated/prisma/client.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Sepatu yang masih ada di toko. */
const ACTIVE: shoe_status[] = ['queued', 'washing', 'finishing', 'ready'];

const LOGS = {
  select: {
    status: true,
    created_at: true,
    profiles: { select: { full_name: true } },
  },
  orderBy: { created_at: 'asc' },
} as const;

const RESERVATION_SELECT = {
  id: true,
  code: true,
  customer_name: true,
  phone: true,
  area: true,
  address: true,
  service_name: true,
  service_price: true,
  shoe_count: true,
  preferred_date: true,
  preferred_slot: true,
  notes: true,
  status: true,
  payment_status: true,
  payment_amount: true,
  created_at: true,
  status_logs: LOGS,
} as const satisfies Prisma.reservationsSelect;

const ORDER_SELECT = {
  id: true,
  order_number: true,
  subtotal: true,
  discount_amount: true,
  total_amount: true,
  paid_amount: true,
  payment_status: true,
  cancel_reason: true,
  created_at: true,
  customers: {
    select: { id: true, full_name: true, phone: true, address: true },
  },
  reservations: { select: RESERVATION_SELECT },
  order_items: {
    select: {
      id: true,
      description: true,
      quantity: true,
      line_total: true,
      shoe_items: {
        select: {
          id: true,
          tag_number: true,
          brand: true,
          color: true,
          status: true,
          assignee: { select: { id: true, full_name: true } },
          status_logs: LOGS,
        },
        orderBy: { tag_number: 'asc' },
      },
    },
  },
} as const satisfies Prisma.ordersSelect;

type OrderRow = Prisma.ordersGetPayload<{ select: typeof ORDER_SELECT }>;
type ReservationRow = Prisma.reservationsGetPayload<{
  select: typeof RESERVATION_SELECT;
}>;
type LogRow = OrderRow['order_items'][number]['shoe_items'][number]['status_logs'][number];

export type TrackEvent = {
  kind: 'reservation' | 'shoe';
  status: string;
  at: Date;
  by?: string | null;
};

const toEvents = (
  kind: TrackEvent['kind'],
  logs: LogRow[],
  staff: boolean,
): TrackEvent[] =>
  logs.map((log) => ({
    kind,
    status: log.status,
    at: log.created_at,
    // Nama pegawai hanya untuk panel admin
    ...(staff ? { by: log.profiles?.full_name ?? null } : {}),
  }));

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  private shapeReservation(row: ReservationRow, staff: boolean) {
    const { status_logs, ...rest } = row;
    return {
      ...rest,
      preferred_date: isoDate(row.preferred_date),
      events: toEvents('reservation', status_logs, staff),
    };
  }

  private shapeOrder(row: OrderRow, staff: boolean) {
    const { order_items, reservations, ...rest } = row;
    const before = reservations
      ? toEvents('reservation', reservations.status_logs, staff)
      : [];
    return {
      ...rest,
      reservation: reservations
        ? {
            id: reservations.id,
            code: reservations.code,
            customer_name: reservations.customer_name,
            phone: reservations.phone,
            address: reservations.address,
            area: reservations.area,
            preferred_date: isoDate(reservations.preferred_date),
            preferred_slot: reservations.preferred_slot,
          }
        : null,
      items: order_items.map(({ shoe_items, ...item }) => item),
      shoes: order_items.flatMap((item) =>
        item.shoe_items.map(({ status_logs, assignee, ...shoe }) => ({
          ...shoe,
          order_item_id: item.id,
          service_name: item.description,
          ...(staff ? { assignee } : {}),
          events: [...before, ...toEvents('shoe', status_logs, staff)],
        })),
      ),
    };
  }

  /** Lacak order dari panel admin: tag, nomor pesanan, kode reservasi, nama, atau HP. */
  async search(search?: string) {
    const q = search?.trim();
    const text = { contains: q, mode: 'insensitive' as const };
    const [orders, reservations] = await db(
      Promise.all([
        this.db.orders.findMany({
          where: q
            ? {
                OR: [
                  { order_number: text },
                  { customers: { full_name: text } },
                  { customers: { phone: text } },
                  { reservations: { code: text } },
                  {
                    order_items: {
                      some: { shoe_items: { some: { tag_number: text } } },
                    },
                  },
                ],
              }
            : this.ongoingWhere(),
          select: ORDER_SELECT,
          orderBy: { created_at: 'desc' },
          take: 30,
        }),
        // Reservasi yang belum dibuatkan pesanan
        this.db.reservations.findMany({
          where: {
            orders: { is: null },
            ...(q
              ? {
                  OR: [{ code: text }, { customer_name: text }, { phone: text }],
                }
              : { status: { in: ['pending', 'confirmed', 'picked_up'] } }),
          },
          select: RESERVATION_SELECT,
          orderBy: { created_at: 'desc' },
          take: 30,
        }),
      ]),
      'Gagal melacak pesanan',
    );
    return {
      orders: orders.map((row) => this.shapeOrder(row, true)),
      reservations: reservations.map((row) => this.shapeReservation(row, true)),
    };
  }

  private ongoingWhere(): Prisma.ordersWhereInput {
    return {
      payment_status: { not: 'cancelled' },
      order_items: {
        some: { shoe_items: { some: { status: { in: ACTIVE } } } },
      },
    };
  }

  /** Semua booking yang belum selesai: dari reservasi masuk sampai siap diambil. */
  async bookings() {
    const [reservations, orders] = await db(
      Promise.all([
        this.db.reservations.findMany({
          where: {
            status: { in: ['pending', 'confirmed', 'picked_up'] },
            orders: { is: null },
          },
          select: RESERVATION_SELECT,
          orderBy: { created_at: 'asc' },
        }),
        this.db.orders.findMany({
          where: this.ongoingWhere(),
          select: ORDER_SELECT,
          orderBy: { created_at: 'asc' },
        }),
      ]),
      'Gagal memuat booking berjalan',
    );
    return {
      reservations: reservations.map((r) => this.shapeReservation(r, true)),
      orders: orders.map((o) => this.shapeOrder(o, true)),
    };
  }

  private async historyOf(
    customer: { id: string; phone: string },
    staff: boolean,
  ) {
    const [orders, reservations] = await db(
      Promise.all([
        this.db.orders.findMany({
          where: { customer_id: customer.id },
          select: ORDER_SELECT,
          orderBy: { created_at: 'desc' },
          take: 200,
        }),
        // Reservasi yang sudah menjadi pesanan cukup tampil sebagai pesanan
        this.db.reservations.findMany({
          where: {
            OR: [{ customer_id: customer.id }, { phone: customer.phone }],
            orders: { is: null },
          },
          select: RESERVATION_SELECT,
          orderBy: { created_at: 'desc' },
          take: 200,
        }),
      ]),
      'Gagal memuat riwayat order',
    );
    return {
      orders: orders.map((o) => this.shapeOrder(o, staff)),
      reservations: reservations.map((r) => this.shapeReservation(r, staff)),
    };
  }

  /** Riwayat order milik pelanggan yang sedang login. */
  async myHistory(userId: string) {
    const customer = await db(
      this.db.customers.findUnique({
        where: { user_id: userId },
        select: { id: true, phone: true },
      }),
      'Gagal memuat riwayat order',
    );
    if (!customer) return { orders: [], reservations: [] };
    return this.historyOf(customer, false);
  }

  /** Riwayat order seorang pelanggan untuk panel admin. */
  async customerHistory(id: string) {
    const customer = await db(
      this.db.customers.findUnique({
        where: { id },
        select: {
          id: true,
          full_name: true,
          phone: true,
          address: true,
          area: true,
          created_at: true,
        },
      }),
      'Gagal memuat pelanggan',
    );
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    return { customer, ...(await this.historyOf(customer, true)) };
  }
}
