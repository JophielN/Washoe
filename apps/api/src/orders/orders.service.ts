import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import type {
  payment_status,
  shoe_status,
} from '../generated/prisma/client.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AddPaymentDto,
  CreateOrderDto,
  PickupOrderDto,
  UpdateShoeStatusDto,
} from './orders.dto.js';

const ACTIVE_SHOE_STATUSES: shoe_status[] = [
  'queued',
  'washing',
  'finishing',
  'ready',
];

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async create(user: AuthUser, dto: CreateOrderDto) {
    const payload = JSON.stringify({
      cashier_id: user.id,
      customer_id: dto.customer_id ?? null,
      notes: dto.notes ?? null,
      discount_amount: dto.discount_amount ?? 0,
      payment_amount: dto.payment_amount ?? 0,
      payment_method: dto.payment_method ?? null,
      payment_reference: dto.payment_reference ?? null,
      items: dto.items,
    });
    const id = await db(
      this.db.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<Array<{ id: string }>>`
          select (public.create_pos_order(${payload}::jsonb) ->> 'id') as id`;
        const orderId = rows[0].id;
        if (dto.reservation_id) {
          // Kolom reservation_id unik: satu reservasi hanya jadi satu pesanan
          const linked = await tx.reservations.updateMany({
            where: { id: dto.reservation_id, status: { not: 'cancelled' } },
            data: { status: 'completed' },
          });
          if (linked.count === 0) {
            throw new BadRequestException(
              'Reservasi tidak ditemukan atau sudah dibatalkan',
            );
          }
          await tx.orders.update({
            where: { id: orderId },
            data: { reservation_id: dto.reservation_id },
          });
        }
        return orderId;
      }),
      'Gagal menyimpan pesanan',
    );
    return this.findOne(id);
  }

  async findAll(filters: {
    search?: string;
    payment_status?: string;
    from?: string;
    to?: string;
  }) {
    const q = filters.search?.trim();
    return db(
      this.db.orders.findMany({
        where: {
          ...(filters.payment_status
            ? { payment_status: filters.payment_status as payment_status }
            : {}),
          ...(filters.from || filters.to
            ? {
                created_at: {
                  ...(filters.from ? { gte: new Date(filters.from) } : {}),
                  ...(filters.to ? { lte: new Date(filters.to) } : {}),
                },
              }
            : {}),
          ...(q
            ? {
                OR: [
                  { order_number: { contains: q, mode: 'insensitive' } },
                  { notes: { contains: q, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        include: {
          customers: { select: { id: true, full_name: true, phone: true } },
          order_items: {
            select: {
              id: true,
              description: true,
              quantity: true,
              line_total: true,
              shoe_items: {
                select: { id: true, tag_number: true, status: true },
              },
            },
          },
        },
        orderBy: { created_at: 'desc' },
        take: 100,
      }),
      'Gagal memuat pesanan',
    );
  }

  async findOne(id: string) {
    const order = await db(
      this.db.orders.findUnique({
        where: { id },
        include: {
          customers: { select: { id: true, full_name: true, phone: true } },
          profiles: { select: { id: true, full_name: true, email: true } },
          order_items: {
            include: {
              services: { select: { id: true, name: true } },
              shoe_items: true,
            },
          },
          payments: true,
        },
      }),
      'Gagal memuat pesanan',
    );
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return order;
  }

  async findByOrderNumber(orderNumber: string) {
    const order = await db(
      this.db.orders.findUnique({
        where: { order_number: orderNumber },
        select: { id: true },
      }),
      'Gagal mencari pesanan',
    );
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return this.findOne(order.id);
  }

  async addPayment(id: string, user: AuthUser, dto: AddPaymentDto) {
    await db(
      this.prisma.callFunction('add_order_payment', [
        { value: id, cast: 'uuid' },
        { value: dto.amount, cast: 'numeric' },
        { value: dto.method, cast: 'payment_method' },
        { value: user.id, cast: 'uuid' },
        { value: dto.reference_code ?? null, cast: 'text' },
        { value: dto.notes ?? null, cast: 'text' },
      ]),
      'Gagal menyimpan pembayaran',
    );
    return this.findOne(id);
  }

  async updateShoeStatus(
    shoeId: string,
    user: AuthUser,
    dto: UpdateShoeStatusDto,
  ) {
    const existing = await db(
      this.db.shoe_items.findUnique({
        where: { id: shoeId },
        select: {
          assigned_to: true,
          accepted_by: true,
          finished_by: true,
        },
      }),
      'Gagal menyimpan status sepatu',
    );
    if (!existing) throw new NotFoundException('Sepatu tidak ditemukan');

    const now = new Date();
    // Catat siapa yang mencuci: washer yang sudah menerima, yang ditugaskan,
    // atau washer yang menekan tombolnya sendiri.
    const worker =
      existing.accepted_by ??
      existing.assigned_to ??
      (user.role === 'washer' ? user.id : null);
    const finished = dto.status === 'ready' && !existing.finished_by && worker;

    return db(
      this.db.shoe_items.update({
        where: { id: shoeId },
        data: {
          status: dto.status as shoe_status,
          status_updated_at: now,
          status_updated_by: user.id,
          ...(dto.status === 'washing' && !existing.accepted_by && worker
            ? { accepted_by: worker, accepted_at: now }
            : {}),
          ...(finished ? { finished_by: worker, finished_at: now } : {}),
        },
        include: {
          order_items: { select: { order_id: true, description: true } },
        },
      }),
      'Gagal menyimpan status sepatu',
    );
  }

  /** Tugaskan sepatu ke washer, atau lepas penugasannya (null). */
  async assignShoe(shoeId: string, washerId: string | null) {
    const shoe = await db(
      this.db.shoe_items.findUnique({
        where: { id: shoeId },
        select: { status: true },
      }),
      'Gagal memuat sepatu',
    );
    if (!shoe) throw new NotFoundException('Sepatu tidak ditemukan');
    if (!['queued', 'washing', 'finishing'].includes(shoe.status)) {
      throw new BadRequestException('Sepatu ini sudah selesai dicuci');
    }
    if (washerId) {
      const washer = await db(
        this.db.profiles.findUnique({
          where: { id: washerId },
          select: { role: true, is_active: true },
        }),
        'Gagal memuat washer',
      );
      if (washer?.role !== 'washer' || !washer.is_active) {
        throw new BadRequestException('Washer tidak ditemukan atau nonaktif');
      }
    }
    return db(
      this.db.shoe_items.update({
        where: { id: shoeId },
        data: {
          assigned_to: washerId,
          assigned_at: washerId ? new Date() : null,
        },
        select: {
          id: true,
          tag_number: true,
          assignee: { select: { id: true, full_name: true } },
        },
      }),
      'Gagal menugaskan washer',
    );
  }

  async listQueue(status?: string) {
    return db(
      this.db.shoe_items.findMany({
        where: status
          ? { status: status as shoe_status }
          : { status: { in: ACTIVE_SHOE_STATUSES } },
        include: {
          assignee: { select: { id: true, full_name: true } },
          order_items: {
            select: {
              id: true,
              description: true,
              order_id: true,
              orders: {
                select: {
                  id: true,
                  order_number: true,
                  customers: { select: { full_name: true, phone: true } },
                },
              },
            },
          },
        },
        orderBy: { created_at: 'asc' },
      }),
      'Gagal memuat antrean',
    );
  }

  async pickup(id: string, user: AuthUser, dto: PickupOrderDto) {
    await db(
      this.prisma.callFunction('pickup_order', [
        { value: id, cast: 'uuid' },
        { value: user.id, cast: 'uuid' },
        { value: dto.pay_remaining ?? true, cast: 'boolean' },
        { value: dto.payment_method ?? 'cash', cast: 'payment_method' },
        { value: dto.reference_code ?? null, cast: 'text' },
      ]),
      'Gagal memproses pengambilan pesanan',
    );
    return this.findOne(id);
  }

  async cancel(id: string, user: AuthUser, reason: string) {
    await db(
      this.prisma.callFunction('cancel_order', [
        { value: id, cast: 'uuid' },
        { value: user.id, cast: 'uuid' },
        { value: reason, cast: 'text' },
      ]),
      'Gagal membatalkan pesanan',
    );
    return this.findOne(id);
  }
}
