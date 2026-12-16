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
    const summary = await db(
      this.prisma.callFunction<{ id: string }>('create_pos_order', [
        {
          value: JSON.stringify({
            cashier_id: user.id,
            customer_id: dto.customer_id ?? null,
            notes: dto.notes ?? null,
            discount_amount: dto.discount_amount ?? 0,
            payment_amount: dto.payment_amount ?? 0,
            payment_method: dto.payment_method ?? null,
            payment_reference: dto.payment_reference ?? null,
            items: dto.items,
          }),
          cast: 'jsonb',
        },
      ]),
      'Failed to create order',
    );
    return this.findOne(summary.id);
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
              item_type: true,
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
      'Failed to fetch orders',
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
              products: { select: { id: true, name: true, sku: true } },
              shoe_items: true,
            },
          },
          payments: true,
        },
      }),
      'Failed to fetch order',
    );
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async findByOrderNumber(orderNumber: string) {
    const order = await db(
      this.db.orders.findUnique({
        where: { order_number: orderNumber },
        select: { id: true },
      }),
      'Failed to find order',
    );
    if (!order) throw new NotFoundException('Order not found');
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
      'Failed to add payment',
    );
    return this.findOne(id);
  }

  async updateShoeStatus(
    shoeId: string,
    user: AuthUser,
    dto: UpdateShoeStatusDto,
  ) {
    const existing = await db(
      this.db.shoe_items.findUnique({ where: { id: shoeId }, select: { id: true } }),
      'Failed to update shoe status',
    );
    if (!existing) throw new NotFoundException('Shoe item not found');

    return db(
      this.db.shoe_items.update({
        where: { id: shoeId },
        data: {
          status: dto.status as shoe_status,
          status_updated_at: new Date(),
          status_updated_by: user.id,
        },
        include: {
          order_items: { select: { order_id: true, description: true } },
        },
      }),
      'Failed to update shoe status',
    );
  }

  async listQueue(status?: string) {
    return db(
      this.db.shoe_items.findMany({
        where: status
          ? { status: status as shoe_status }
          : { status: { in: ACTIVE_SHOE_STATUSES } },
        include: {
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
      'Failed to fetch queue',
    );
  }

  async findByTag(tag: string) {
    const shoe = await db(
      this.db.shoe_items.findUnique({
        where: { tag_number: tag },
        include: {
          order_items: {
            include: {
              orders: {
                select: {
                  id: true,
                  order_number: true,
                  payment_status: true,
                  total_amount: true,
                  paid_amount: true,
                  customers: { select: { full_name: true, phone: true } },
                },
              },
            },
          },
        },
      }),
      'Failed to find tag',
    );
    if (!shoe) throw new NotFoundException('Tag tidak ditemukan');
    return shoe;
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
      'Failed to pickup order',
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
      'Failed to cancel order',
    );
    return this.findOne(id);
  }

  async trackPublic(query: { tag?: string; phone?: string }) {
    if (query.tag?.trim()) {
      const shoe = await this.findByTag(query.tag.trim());
      return { type: 'tag' as const, shoe };
    }

    if (query.phone?.trim()) {
      const phone = query.phone.trim();
      const customer = await db(
        this.db.customers.findUnique({
          where: { phone },
          select: { id: true, full_name: true, phone: true },
        }),
        'Failed to find customer',
      );
      if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

      const orders = await db(
        this.db.orders.findMany({
          where: { customer_id: customer.id },
          select: {
            id: true,
            order_number: true,
            payment_status: true,
            total_amount: true,
            paid_amount: true,
            created_at: true,
            order_items: {
              select: {
                id: true,
                description: true,
                shoe_items: {
                  select: {
                    id: true,
                    tag_number: true,
                    status: true,
                    brand: true,
                    color: true,
                  },
                },
              },
            },
          },
          orderBy: { created_at: 'desc' },
          take: 20,
        }),
        'Failed to fetch customer orders',
      );

      return { type: 'phone' as const, customer, orders };
    }

    throw new BadRequestException('tag atau phone wajib diisi');
  }
}
