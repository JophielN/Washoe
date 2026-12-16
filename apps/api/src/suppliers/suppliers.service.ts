import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSupplierDto, UpdateSupplierDto } from './suppliers.dto.js';

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(activeOnly = false) {
    return db(
      this.db.suppliers.findMany({
        where: activeOnly ? { is_active: true } : {},
        orderBy: { name: 'asc' },
      }),
      'Failed to fetch suppliers',
    );
  }

  async findOne(id: string) {
    const supplier = await db(
      this.db.suppliers.findUnique({ where: { id } }),
      'Failed to fetch supplier',
    );
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  async create(payload: CreateSupplierDto) {
    return db(
      this.db.suppliers.create({
        data: {
          name: payload.name.trim(),
          contact_name: payload.contact_name?.trim() || null,
          phone: payload.phone?.trim() || null,
          email: payload.email?.trim() || null,
          address: payload.address?.trim() || null,
          notes: payload.notes?.trim() || null,
          is_active: payload.is_active ?? true,
        },
      }),
      'Failed to create supplier',
    );
  }

  async update(id: string, payload: UpdateSupplierDto) {
    await this.findOne(id);
    const text = (v: string | undefined | null) => v?.trim() || null;
    return db(
      this.db.suppliers.update({
        where: { id },
        data: {
          ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
          ...(payload.contact_name !== undefined
            ? { contact_name: text(payload.contact_name) }
            : {}),
          ...(payload.phone !== undefined ? { phone: text(payload.phone) } : {}),
          ...(payload.email !== undefined ? { email: text(payload.email) } : {}),
          ...(payload.address !== undefined
            ? { address: text(payload.address) }
            : {}),
          ...(payload.notes !== undefined ? { notes: text(payload.notes) } : {}),
          ...(payload.is_active !== undefined
            ? { is_active: payload.is_active }
            : {}),
        },
      }),
      'Failed to update supplier',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    return db(
      this.db.suppliers.update({ where: { id }, data: { is_active: false } }),
      'Failed to deactivate supplier',
    );
  }
}
