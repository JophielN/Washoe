import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(search?: string) {
    const q = search?.trim();
    return db(
      this.db.customers.findMany({
        where: q
          ? {
              OR: [
                { phone: { contains: q, mode: 'insensitive' } },
                { full_name: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {},
        orderBy: { created_at: 'desc' },
      }),
      'Failed to fetch customers',
    );
  }

  async findOne(id: string) {
    const customer = await db(
      this.db.customers.findUnique({ where: { id } }),
      'Failed to fetch customer',
    );
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async create(payload: { phone: string; full_name: string; notes?: string }) {
    return db(
      this.db.customers.create({
        data: {
          phone: payload.phone.trim(),
          full_name: payload.full_name.trim(),
          notes: payload.notes?.trim() || null,
        },
      }),
      'Failed to create customer',
    );
  }

  async update(
    id: string,
    payload: Partial<{ phone: string; full_name: string; notes: string }>,
  ) {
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
        },
      }),
      'Failed to update customer',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    await db(
      this.db.customers.delete({ where: { id } }),
      'Failed to delete customer',
    );
    return { success: true };
  }
}
