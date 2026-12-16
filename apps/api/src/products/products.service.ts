import { Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateProductDto, UpdateProductDto } from './products.dto.js';

const WITH_CATEGORY = {
  product_categories: { select: { id: true, name: true } },
} as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll(search?: string, lowStockOnly = false) {
    const q = search?.trim();
    const rows = await db(
      this.db.products.findMany({
        where: q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { barcode: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {},
        include: WITH_CATEGORY,
        orderBy: { name: 'asc' },
      }),
      'Failed to fetch products',
    );

    if (!lowStockOnly) return rows;
    return rows.filter((row) => row.stock_qty <= row.min_stock_qty);
  }

  async findOne(id: string) {
    const product = await db(
      this.db.products.findUnique({ where: { id }, include: WITH_CATEGORY }),
      'Failed to fetch product',
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(payload: CreateProductDto) {
    return db(
      this.db.products.create({
        data: {
          category_id: payload.category_id || null,
          sku: payload.sku.trim(),
          barcode: payload.barcode?.trim() || null,
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          sell_price: payload.sell_price,
          cost_price: payload.cost_price ?? 0,
          stock_qty: payload.stock_qty ?? 0,
          min_stock_qty: payload.min_stock_qty ?? 0,
          product_kind: payload.product_kind ?? 'sellable',
          is_active: payload.is_active ?? true,
        },
        include: WITH_CATEGORY,
      }),
      'Failed to create product',
    );
  }

  async update(id: string, payload: UpdateProductDto) {
    await this.findOne(id);
    return db(
      this.db.products.update({
        where: { id },
        data: {
          ...(payload.category_id !== undefined
            ? { category_id: payload.category_id || null }
            : {}),
          ...(payload.sku !== undefined ? { sku: payload.sku.trim() } : {}),
          ...(payload.barcode !== undefined
            ? { barcode: payload.barcode?.trim() || null }
            : {}),
          ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
          ...(payload.description !== undefined
            ? { description: payload.description?.trim() || null }
            : {}),
          ...(payload.sell_price !== undefined
            ? { sell_price: payload.sell_price }
            : {}),
          ...(payload.cost_price !== undefined
            ? { cost_price: payload.cost_price }
            : {}),
          ...(payload.min_stock_qty !== undefined
            ? { min_stock_qty: payload.min_stock_qty }
            : {}),
          ...(payload.product_kind !== undefined
            ? { product_kind: payload.product_kind }
            : {}),
          ...(payload.is_active !== undefined
            ? { is_active: payload.is_active }
            : {}),
        },
        include: WITH_CATEGORY,
      }),
      'Failed to update product',
    );
  }

  async remove(id: string) {
    await this.findOne(id);
    return db(
      this.db.products.update({
        where: { id },
        data: { is_active: false },
        include: WITH_CATEGORY,
      }),
      'Failed to deactivate product',
    );
  }
}
