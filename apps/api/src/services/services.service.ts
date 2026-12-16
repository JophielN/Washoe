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
      'Failed to fetch services',
    );
  }

  async findOne(id: string) {
    const service = await db(
      this.db.services.findUnique({ where: { id } }),
      'Failed to fetch service',
    );
    if (!service) throw new NotFoundException('Service not found');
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
      'Failed to create service',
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
      'Failed to update service',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    return db(
      this.db.services.update({ where: { id }, data: { is_active: false } }),
      'Failed to deactivate service',
    );
  }
}
