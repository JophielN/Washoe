import { Injectable } from '@nestjs/common';
import type { shoe_status } from '../generated/prisma/client.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

const ACTIVE: shoe_status[] = ['queued', 'washing', 'finishing', 'ready'];

/** 'YYYY-MM-DD' menurut zona waktu server (bukan UTC), supaya hari tidak bergeser. */
function localDateKey(d: Date) {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async summary() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const [orders, readyCount, activeShoes, products, weekOrders, recentOrders] =
      await db(
        Promise.all([
          this.db.orders.findMany({
            where: {
              created_at: { gte: start, lte: end },
              payment_status: { not: 'cancelled' },
            },
            select: {
              id: true,
              total_amount: true,
              payment_status: true,
              created_at: true,
            },
          }),
          this.db.shoe_items.count({ where: { status: 'ready' } }),
          this.db.shoe_items.findMany({
            where: { status: { in: ACTIVE } },
            select: { status: true },
          }),
          this.db.products.findMany({
            where: { is_active: true },
            select: {
              id: true,
              name: true,
              stock_qty: true,
              min_stock_qty: true,
              is_active: true,
            },
          }),
          this.db.orders.findMany({
            where: {
              created_at: { gte: weekStart },
              payment_status: { not: 'cancelled' },
            },
            select: { total_amount: true, created_at: true },
          }),
          this.db.orders.findMany({
            select: {
              id: true,
              order_number: true,
              total_amount: true,
              payment_status: true,
              created_at: true,
              customers: { select: { full_name: true } },
              order_items: {
                select: {
                  id: true,
                  item_type: true,
                  quantity: true,
                  shoe_items: { select: { status: true } },
                },
              },
            },
            orderBy: { created_at: 'desc' },
            take: 8,
          }),
        ]),
        'Failed to load dashboard',
      );

    const omzetHariIni = orders.reduce(
      (sum, row) => sum + Number(row.total_amount),
      0,
    );

    const progress = { queued: 0, washing: 0, finishing: 0, ready: 0 };
    for (const shoe of activeShoes) {
      const key = shoe.status as keyof typeof progress;
      if (key in progress) progress[key] += 1;
    }

    const lowStock = products.filter((p) => p.stock_qty <= p.min_stock_qty);

    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const weeklyMap = new Map<string, number>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      weeklyMap.set(localDateKey(d), 0);
    }
    for (const row of weekOrders) {
      const key = localDateKey(row.created_at);
      if (weeklyMap.has(key)) {
        weeklyMap.set(key, (weeklyMap.get(key) ?? 0) + Number(row.total_amount));
      }
    }
    const weeklySales = [...weeklyMap.entries()].map(([date, amount]) => ({
      date,
      day: days[new Date(date + 'T12:00:00').getDay()],
      amount,
    }));

    const pesananBerjalan = activeShoes.filter((s) =>
      ['queued', 'washing', 'finishing'].includes(s.status),
    ).length;

    return {
      omzetHariIni,
      transaksiHariIni: orders.length,
      pesananBerjalan,
      sepatuDiproses: activeShoes.length,
      siapDiambil: readyCount,
      stokMenipis: lowStock.length,
      lowStockProducts: lowStock.slice(0, 5),
      workProgress: [
        { label: 'Antrian', count: progress.queued, tone: 'neutral' },
        { label: 'Pencucian', count: progress.washing, tone: 'info' },
        { label: 'Finishing', count: progress.finishing, tone: 'primary' },
        { label: 'Siap diambil', count: progress.ready, tone: 'success' },
      ],
      weeklySales,
      recentOrders,
    };
  }
}
