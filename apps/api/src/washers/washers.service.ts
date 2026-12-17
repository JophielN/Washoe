import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import type { CreateWasherDto, UpdateWasherDto } from './washers.dto.js';

/** Washer = akun pegawai dengan peran washer, plus ringkasan pekerjaannya. */
@Injectable()
export class WashersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll() {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [washers, active, month, total] = await db(
      Promise.all([
        this.db.profiles.findMany({
          where: { role: 'washer', is_active: true },
          select: { id: true, full_name: true, email: true },
          orderBy: { full_name: 'asc' },
        }),
        this.db.shoe_items.groupBy({
          by: ['assigned_to'],
          where: {
            assigned_to: { not: null },
            status: { in: ['queued', 'washing', 'finishing'] },
          },
          _count: { _all: true },
        }),
        this.db.shoe_items.groupBy({
          by: ['finished_by'],
          where: {
            finished_by: { not: null },
            finished_at: { gte: monthStart },
            status: { not: 'cancelled' },
          },
          _count: { _all: true },
        }),
        this.db.shoe_items.groupBy({
          by: ['finished_by'],
          where: { finished_by: { not: null }, status: { not: 'cancelled' } },
          _count: { _all: true },
        }),
      ]),
      'Gagal memuat washer',
    );

    const counts = <T extends { _count: { _all: number } }>(
      rows: T[],
      key: (row: T) => string | null,
    ) => new Map(rows.map((row) => [key(row), row._count._all]));
    const activeBy = counts(active, (r) => r.assigned_to);
    const monthBy = counts(month, (r) => r.finished_by);
    const totalBy = counts(total, (r) => r.finished_by);

    return washers.map((w) => ({
      ...w,
      active_count: activeBy.get(w.id) ?? 0,
      finished_month: monthBy.get(w.id) ?? 0,
      finished_total: totalBy.get(w.id) ?? 0,
    }));
  }

  private async ensureWasher(id: string) {
    const row = await db(
      this.db.profiles.findUnique({ where: { id }, select: { role: true } }),
      'Gagal memuat washer',
    );
    if (row?.role !== 'washer') {
      throw new NotFoundException('Washer tidak ditemukan');
    }
  }

  create(dto: CreateWasherDto) {
    return this.users.create({ ...dto, role: 'washer' });
  }

  async update(id: string, dto: UpdateWasherDto) {
    await this.ensureWasher(id);
    return this.users.update(id, {
      full_name: dto.full_name,
      password: dto.password,
    });
  }

  /**
   * Hapus dari daftar. Akunnya dinonaktifkan, bukan dibuang, supaya catatan
   * siapa yang mencuci tetap ada. Sepatu yang belum dikerjakan dilepas lagi.
   */
  async remove(id: string) {
    await this.ensureWasher(id);
    await db(
      this.db.$transaction([
        this.db.profiles.update({
          where: { id },
          data: { is_active: false },
          select: { id: true },
        }),
        this.db.shoe_items.updateMany({
          where: {
            assigned_to: id,
            status: { in: ['queued', 'washing', 'finishing'] },
          },
          data: { assigned_to: null, assigned_at: null },
        }),
      ]),
      'Gagal menghapus washer',
    );
    return { success: true };
  }
}
