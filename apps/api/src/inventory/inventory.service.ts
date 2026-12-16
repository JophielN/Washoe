import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AdjustStockDto,
  ConsumeStockDto,
  CreateOpnameDto,
  ReceiveStockDto,
} from './inventory.dto.js';

const OPNAME_INCLUDE = {
  stock_opname_lines: {
    include: { products: { select: { id: true, name: true, sku: true } } },
  },
} as const;

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async receive(user: AuthUser, dto: ReceiveStockDto) {
    await db(
      this.prisma.callFunction('receive_stock', [
        { value: dto.product_id, cast: 'uuid' },
        { value: dto.quantity, cast: 'integer' },
        { value: dto.unit_cost ?? null, cast: 'numeric' },
        { value: dto.supplier_id ?? null, cast: 'uuid' },
        { value: user.id, cast: 'uuid' },
        { value: dto.notes ?? null, cast: 'text' },
      ]),
      'Failed to receive stock',
    );

    return db(
      this.db.products.findUniqueOrThrow({
        where: { id: dto.product_id },
        include: { product_categories: { select: { id: true, name: true } } },
      }),
      'Failed to load product',
    );
  }

  async adjust(user: AuthUser, dto: AdjustStockDto) {
    await db(
      this.prisma.callFunction('adjust_stock', [
        { value: dto.product_id, cast: 'uuid' },
        { value: dto.quantity, cast: 'integer' },
        { value: user.id, cast: 'uuid' },
        { value: dto.notes ?? null, cast: 'text' },
      ]),
      'Failed to adjust stock',
    );
    return this.loadProduct(dto.product_id);
  }

  async consume(user: AuthUser, dto: ConsumeStockDto) {
    await db(
      this.prisma.callFunction('consume_stock', [
        { value: dto.product_id, cast: 'uuid' },
        { value: dto.quantity, cast: 'integer' },
        { value: user.id, cast: 'uuid' },
        { value: dto.notes ?? null, cast: 'text' },
      ]),
      'Failed to consume stock',
    );
    return this.loadProduct(dto.product_id);
  }

  async createOpname(user: AuthUser, dto: CreateOpnameDto) {
    const productIds = dto.lines.map((l) => l.product_id);
    const products = await db(
      this.db.products.findMany({
        where: { id: { in: productIds } },
        select: { id: true, stock_qty: true, name: true },
      }),
      'Failed to load products',
    );
    const map = new Map(products.map((p) => [p.id, p]));

    const lines = dto.lines.map((line) => {
      const product = map.get(line.product_id);
      if (!product) {
        throw new BadRequestException(`Product ${line.product_id} not found`);
      }
      return {
        product_id: line.product_id,
        system_qty: product.stock_qty,
        physical_qty: line.physical_qty,
        difference: line.physical_qty - product.stock_qty,
      };
    });

    // Buat opname + baris + posting dalam satu transaksi
    const opnameId = await db(
      this.db.$transaction(async (tx) => {
        const opname = await tx.stock_opnames.create({
          data: {
            note: dto.note ?? null,
            created_by: user.id,
            status: 'draft',
            stock_opname_lines: { create: lines },
          },
          select: { id: true },
        });
        await tx.$queryRaw`select public.post_stock_opname(${opname.id}::uuid, ${user.id}::uuid)`;
        return opname.id;
      }),
      'Failed to post opname',
    );

    return this.getOpname(opnameId);
  }

  async listOpnames() {
    return db(
      this.db.stock_opnames.findMany({
        include: OPNAME_INCLUDE,
        orderBy: { created_at: 'desc' },
        take: 50,
      }),
      'Failed to list opnames',
    );
  }

  async getOpname(id: string) {
    const opname = await db(
      this.db.stock_opnames.findUnique({
        where: { id },
        include: OPNAME_INCLUDE,
      }),
      'Failed to fetch opname',
    );
    if (!opname) throw new NotFoundException('Opname not found');
    return opname;
  }

  async stockCard(productId?: string) {
    return db(
      this.db.stock_movements.findMany({
        where: productId ? { product_id: productId } : {},
        include: {
          products: { select: { id: true, name: true, sku: true } },
          suppliers: { select: { id: true, name: true } },
          profiles: { select: { id: true, full_name: true } },
        },
        orderBy: { created_at: 'desc' },
        take: 200,
      }),
      'Failed to fetch stock card',
    );
  }

  async getProductMovements(productId: string) {
    const product = await this.loadProduct(productId);
    const movements = await this.stockCard(productId);
    return { product, movements };
  }

  private async loadProduct(productId: string) {
    const product = await db(
      this.db.products.findUnique({
        where: { id: productId },
        select: {
          id: true,
          name: true,
          sku: true,
          stock_qty: true,
          min_stock_qty: true,
          product_kind: true,
        },
      }),
      'Failed to fetch product',
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }
}
