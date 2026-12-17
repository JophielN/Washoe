import { BadRequestException, Injectable } from '@nestjs/common';
import { dayKey, parseDay } from '../common/date-range.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

const DAY = 86_400_000;
/** Rentang lebih panjang dari ini digambar per bulan, bukan per hari. */
const MAX_DAILY = 62;

type Bucket = { bucket: string; amount: number };
type Totals = {
  omzet: number;
  expense: number;
  profit: number;
  orders: number;
  paid: number;
};

/**
 * Omzet     = total pesanan yang tidak dibatalkan.
 * Keuntungan = omzet - pengeluaran.
 * Hari dihitung menurut waktu Malang (Asia/Jakarta).
 */
@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async finance(fromRaw?: string, toRaw?: string) {
    const from = parseDay(fromRaw, 'Tanggal awal');
    const to = parseDay(toRaw, 'Tanggal akhir');
    if (from > to) {
      throw new BadRequestException(
        'Tanggal awal harus sebelum tanggal akhir',
      );
    }
    const days = Math.round((to.getTime() - from.getTime()) / DAY) + 1;
    if (days > 3660) {
      throw new BadRequestException('Rentang laporan maksimal 10 tahun');
    }
    const unit = days <= MAX_DAILY ? 'day' : 'month';
    const prevTo = new Date(from.getTime() - DAY);
    const prevFrom = new Date(from.getTime() - days * DAY);

    const [current, previous, byCategory] = await db(
      Promise.all([
        this.series(dayKey(from), dayKey(to), unit),
        this.series(dayKey(prevFrom), dayKey(prevTo), 'month'),
        this.prisma.client.expenses.groupBy({
          by: ['category'],
          where: { expense_date: { gte: from, lte: to } },
          _sum: { amount: true },
        }),
      ]),
      'Gagal memuat laporan keuangan',
    );

    return {
      unit,
      summary: current.totals,
      previous: {
        from: dayKey(prevFrom),
        to: dayKey(prevTo),
        ...previous.totals,
      },
      series: this.fill(from, to, unit, current),
      expense_by_category: byCategory
        .map((row) => ({
          category: row.category,
          amount: Number(row._sum.amount ?? 0),
        }))
        .sort((a, b) => b.amount - a.amount),
    };
  }

  private async series(from: string, to: string, unit: 'day' | 'month') {
    const client = this.prisma.client;
    const [orders, expenses] = await Promise.all([
      client.$queryRaw<Array<Bucket & { orders: number; paid: number }>>`
        select to_char(date_trunc(${unit}, created_at at time zone 'Asia/Jakarta'), 'YYYY-MM-DD') as bucket,
               sum(total_amount)::float8 as amount,
               sum(paid_amount)::float8 as paid,
               count(*)::int as orders
        from public.orders
        where payment_status <> 'cancelled'
          and created_at >= (${from}::date)::timestamp at time zone 'Asia/Jakarta'
          and created_at < (${to}::date + 1)::timestamp at time zone 'Asia/Jakarta'
        group by 1`,
      client.$queryRaw<Bucket[]>`
        select to_char(date_trunc(${unit}, expense_date::timestamp), 'YYYY-MM-DD') as bucket,
               sum(amount)::float8 as amount
        from public.expenses
        where expense_date between ${from}::date and ${to}::date
        group by 1`,
    ]);

    const sum = (rows: Bucket[]) => rows.reduce((s, r) => s + r.amount, 0);
    const omzet = sum(orders);
    const expense = sum(expenses);
    const totals: Totals = {
      omzet,
      expense,
      profit: omzet - expense,
      orders: orders.reduce((s, r) => s + r.orders, 0),
      paid: orders.reduce((s, r) => s + r.paid, 0),
    };
    return { orders, expenses, totals };
  }

  /** Hari/bulan tanpa transaksi tetap muncul sebagai 0 di grafik. */
  private fill(
    from: Date,
    to: Date,
    unit: 'day' | 'month',
    data: { orders: Bucket[]; expenses: Bucket[] },
  ) {
    const lookup = (rows: Bucket[]) =>
      new Map(rows.map((r) => [r.bucket, r.amount]));
    const omzetBy = lookup(data.orders);
    const expenseBy = lookup(data.expenses);

    const points = [];
    const cursor = new Date(from);
    if (unit === 'month') cursor.setUTCDate(1);
    while (cursor <= to) {
      const date = dayKey(cursor);
      const omzet = omzetBy.get(date) ?? 0;
      const expense = expenseBy.get(date) ?? 0;
      points.push({
        date,
        omzet,
        expense,
        profit: omzet - expense,
      });
      if (unit === 'day') cursor.setUTCDate(cursor.getUTCDate() + 1);
      else cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return points;
  }
}
