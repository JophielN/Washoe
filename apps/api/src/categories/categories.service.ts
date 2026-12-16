import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCategoryDto, UpdateCategoryDto } from './categories.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll() {
    return db(
      this.db.product_categories.findMany({ orderBy: { name: 'asc' } }),
      'Failed to fetch categories',
    );
  }

  async findOne(id: string) {
    const category = await db(
      this.db.product_categories.findUnique({ where: { id } }),
      'Failed to fetch category',
    );
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(payload: CreateCategoryDto) {
    return db(
      this.db.product_categories.create({
        data: {
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
        },
      }),
      'Failed to create category',
    );
  }

  async update(id: string, payload: UpdateCategoryDto) {
    await this.findOne(id);
    return db(
      this.db.product_categories.update({
        where: { id },
        data: {
          ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
          ...(payload.description !== undefined
            ? { description: payload.description.trim() || null }
            : {}),
        },
      }),
      'Failed to update category',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    await db(
      this.db.product_categories.delete({ where: { id } }),
      'Failed to delete category',
    );
    return { success: true };
  }
}
