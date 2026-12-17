import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCustomerDto, UpdateCustomerDto } from './customers.dto.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(search?: string) {
    const q = search?.trim();
    const rows = await db(
      this.db.customers.findMany({
        where: q
          ? {
              OR: [
                { phone: { contains: q, mode: 'insensitive' } },
                { full_name: { contains: q, mode: 'insensitive' } },
                { address: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {},
        include: { _count: { select: { orders: true } } },
        orderBy: { created_at: 'desc' },
      }),
      'Gagal memuat pelanggan',
    );
    return rows.map(({ _count, ...row }) => ({
      ...row,
      order_count: _count.orders,
    }));
  }

  async findOne(id: string) {
    const customer = await db(
      this.db.customers.findUnique({ where: { id } }),
      'Gagal memuat pelanggan',
    );
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');
    return customer;
  }

  async create(payload: CreateCustomerDto) {
    return db(
      this.db.customers.create({
        data: {
          phone: payload.phone.trim(),
          full_name: payload.full_name.trim(),
          notes: payload.notes?.trim() || null,
          address: payload.address?.trim() || null,
          area: payload.area?.trim() || null,
        },
      }),
      'Gagal menyimpan pelanggan',
    );
  }

  async update(id: string, payload: UpdateCustomerDto) {
    await this.findOne(id);
    return db(
      this.db.customers.update({
        where: { id },
        data: {
          ...(payload.phone !== undefined
            ? { phone: payload.phone.trim() }
            : {}),
          ...(payload.full_name !== undefined
            ? { full_name: payload.full_name.trim() }
            : {}),
          ...(payload.notes !== undefined
            ? { notes: payload.notes.trim() || null }
            : {}),
          ...(payload.address !== undefined
            ? { address: payload.address.trim() || null }
            : {}),
          ...(payload.area !== undefined
            ? { area: payload.area.trim() || null }
            : {}),
        },
      }),
      'Gagal menyimpan pelanggan',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    await db(
      this.db.customers.delete({ where: { id } }),
      'Gagal menghapus pelanggan',
    );
    return { success: true };
  }
}
