import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

function dateRange(from?: string, to?: string) {
  if (!from && !to) return undefined;
  return {
    ...(from ? { gte: new Date(from) } : {}),
    ...(to ? { lte: new Date(to) } : {}),
  };
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async sales(from?: string, to?: string) {
    const rows = await db(
      this.db.orders.findMany({
        where: {
          payment_status: { not: 'cancelled' },
          created_at: dateRange(from, to),
        },
        select: {
          id: true,
          order_number: true,
          total_amount: true,
          paid_amount: true,
          payment_status: true,
          created_at: true,
          customers: { select: { full_name: true, phone: true } },
        },
        orderBy: { created_at: 'desc' },
        take: 500,
      }),
      'Failed to load sales report',
    );

    const total = rows.reduce((sum, r) => sum + Number(r.total_amount), 0);
    return { total, count: rows.length, rows };
  }

  async bestsellers(from?: string, to?: string) {
    const rows = await db(
      this.db.order_items.findMany({
        where: {
          orders: {
            payment_status: { not: 'cancelled' },
            created_at: dateRange(from, to),
          },
        },
        select: {
          item_type: true,
          description: true,
          quantity: true,
          line_total: true,
          service_id: true,
          product_id: true,
        },
        take: 2000,
      }),
      'Failed to load bestsellers',
    );

    const map = new Map<
      string,
      { key: string; item_type: string; name: string; qty: number; amount: number }
    >();

    for (const row of rows) {
      const key = `${row.item_type}:${row.service_id ?? row.product_id ?? row.description}`;
      const current = map.get(key) ?? {
        key,
        item_type: row.item_type,
        name: row.description,
        qty: 0,
        amount: 0,
      };
      current.qty += row.quantity;
      current.amount += Number(row.line_total);
      map.set(key, current);
    }

    const ranked = [...map.values()].sort((a, b) => b.qty - a.qty);
    return {
      services: ranked.filter((r) => r.item_type === 'service').slice(0, 10),
      products: ranked.filter((r) => r.item_type === 'product').slice(0, 10),
    };
  }

  async stock() {
    return db(
      this.db.products.findMany({
        where: { is_active: true },
        select: {
          id: true,
          sku: true,
          name: true,
          stock_qty: true,
          min_stock_qty: true,
          sell_price: true,
          product_kind: true,
          is_active: true,
          product_categories: { select: { name: true } },
        },
        orderBy: { name: 'asc' },
      }),
      'Failed to load stock report',
    );
  }
}
