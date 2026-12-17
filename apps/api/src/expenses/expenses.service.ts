import { Injectable, NotFoundException } from '@nestjs/common';
import { dayKey, parseDay } from '../common/date-range.js';
import type { expenses } from '../generated/prisma/client.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateExpenseDto, UpdateExpenseDto } from './expenses.dto.js';

const serialize = (row: expenses) => ({
  ...row,
  expense_date: dayKey(row.expense_date),
});

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(from?: string, to?: string) {
    const rows = await db(
      this.db.expenses.findMany({
        where: {
          expense_date: {
            ...(from ? { gte: parseDay(from, 'Tanggal awal') } : {}),
            ...(to ? { lte: parseDay(to, 'Tanggal akhir') } : {}),
          },
        },
        orderBy: [{ expense_date: 'desc' }, { created_at: 'desc' }],
        take: 1000,
      }),
      'Gagal memuat pengeluaran',
    );
    return rows.map(serialize);
  }

  async create(userId: string, dto: CreateExpenseDto) {
    const row = await db(
      this.db.expenses.create({
        data: {
          expense_date: parseDay(dto.expense_date, 'Tanggal'),
          category: dto.category,
          description: dto.description.trim(),
          amount: dto.amount,
          created_by: userId,
        },
      }),
      'Gagal menyimpan pengeluaran',
    );
    return serialize(row);
  }

  private async ensure(id: string) {
    const row = await db(
      this.db.expenses.findUnique({ where: { id }, select: { id: true } }),
      'Gagal memuat pengeluaran',
    );
    if (!row) throw new NotFoundException('Pengeluaran tidak ditemukan');
  }

  async update(id: string, dto: UpdateExpenseDto) {
    await this.ensure(id);
    const row = await db(
      this.db.expenses.update({
        where: { id },
        data: {
          expense_date: dto.expense_date
            ? parseDay(dto.expense_date, 'Tanggal')
            : undefined,
          category: dto.category,
          description: dto.description?.trim(),
          amount: dto.amount,
        },
      }),
      'Gagal menyimpan pengeluaran',
    );
    return serialize(row);
  }

  async remove(id: string) {
    await this.ensure(id);
    await db(
      this.db.expenses.delete({ where: { id } }),
      'Gagal menghapus pengeluaran',
    );
    return { success: true };
  }
}
