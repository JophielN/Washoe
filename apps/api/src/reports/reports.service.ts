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

  /** @param limit jumlah baris maksimal; null = semua (ekspor CSV) */
  async sales(from?: string, to?: string, limit: number | null = 500) {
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
        ...(limit ? { take: limit } : {}),
      }),
      'Gagal memuat laporan penjualan',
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
          description: true,
          quantity: true,
          line_total: true,
          service_id: true,
        },
        take: 2000,
      }),
      'Gagal memuat data terlaris',
    );

    const map = new Map<
      string,
      { name: string; qty: number; amount: number }
    >();

    for (const row of rows) {
      const key = row.service_id ?? row.description;
      const current = map.get(key) ?? {
        name: row.description,
        qty: 0,
        amount: 0,
      };
      current.qty += row.quantity;
      current.amount += Number(row.line_total);
      map.set(key, current);
    }

    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);
  }
}
