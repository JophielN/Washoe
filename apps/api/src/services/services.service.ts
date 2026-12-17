import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateServiceDto, UpdateServiceDto } from './services.dto.js';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(activeOnly = false) {
    return db(
      this.db.services.findMany({
        where: activeOnly ? { is_active: true } : {},
        orderBy: { name: 'asc' },
      }),
      'Gagal memuat jasa',
    );
  }

  async findOne(id: string) {
    const service = await db(
      this.db.services.findUnique({ where: { id } }),
      'Gagal memuat jasa',
    );
    if (!service) throw new NotFoundException('Jasa tidak ditemukan');
    return service;
  }

  async create(payload: CreateServiceDto) {
    return db(
      this.db.services.create({
        data: {
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          price: payload.price,
          estimated_minutes: payload.estimated_minutes ?? null,
          is_active: payload.is_active ?? true,
        },
      }),
      'Gagal menyimpan jasa',
    );
  }

  async update(id: string, payload: UpdateServiceDto) {
    await this.findOne(id);
    return db(
      this.db.services.update({
        where: { id },
        data: {
          ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
          ...(payload.description !== undefined
            ? { description: payload.description.trim() || null }
            : {}),
          ...(payload.price !== undefined ? { price: payload.price } : {}),
          ...(payload.estimated_minutes !== undefined
            ? { estimated_minutes: payload.estimated_minutes }
            : {}),
          ...(payload.is_active !== undefined
            ? { is_active: payload.is_active }
            : {}),
        },
      }),
      'Gagal menyimpan jasa',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    // Jasa yang pernah dipakai hanya disembunyikan, supaya riwayat dan laporan
    // tetap utuh. Yang belum pernah dipakai benar-benar dihapus.
    const used = await db(
      this.db.services.findFirst({
        where: {
          id,
          OR: [{ order_items: { some: {} } }, { reservations: { some: {} } }],
        },
        select: { id: true },
      }),
      'Gagal menghapus jasa',
    );
    if (used) {
      await db(
        this.db.services.update({ where: { id }, data: { is_active: false } }),
        'Gagal menghapus jasa',
      );
    } else {
      await db(
        this.db.services.delete({ where: { id } }),
        'Gagal menghapus jasa',
      );
    }
    return { success: true };
  }
}
