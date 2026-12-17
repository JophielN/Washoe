import { BadRequestException, Injectable } from '@nestjs/common';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import type { RegisterCustomerDto, UpdateMyAddressDto } from './customer-auth.dto.js';

@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /**
   * Daftar akun pelanggan, lalu hubungkan ke data pelanggan (berdasarkan no. HP).
   * Mengembalikan token login sekaligus, jadi pelanggan langsung masuk.
   */
  async register(dto: RegisterCustomerDto) {
    const email = dto.email.trim().toLowerCase();
    const fullName = dto.full_name.trim();
    const phone = dto.phone.trim();
    const passwordHash = await this.auth.hashPassword(dto.password);

    const exists = await db(
      this.db.profiles.findUnique({ where: { email }, select: { id: true } }),
      'Gagal menyimpan akun',
    );
    if (exists) {
      throw new BadRequestException('Email sudah terdaftar');
    }
    const phoneOwner = await db(
      this.db.customers.findUnique({
        where: { phone },
        select: { user_id: true },
      }),
      'Gagal menyimpan akun',
    );
    if (phoneOwner?.user_id) {
      throw new BadRequestException(
        'Nomor HP sudah dipakai akun lain. Silakan masuk.',
      );
    }

    const { profile, customerId } = await db(
      this.db.$transaction(async (tx) => {
        const profile = await tx.profiles.create({
          data: {
            email,
            password_hash: passwordHash,
            full_name: fullName,
            role: 'customer',
            is_active: true,
          },
        });
        const rows = await tx.$queryRaw<Array<{ id: string }>>`
          select public.link_customer_account(${profile.id}::uuid, ${fullName}, ${phone}) as id`;
        const customerId = rows[0]?.id ?? null;
        if (customerId && dto.address?.trim()) {
          await tx.customers.update({
            where: { id: customerId },
            data: {
              address: dto.address.trim(),
              area: dto.area?.trim() || null,
            },
          });
        }
        return { profile, customerId };
      }),
      'Gagal menyimpan akun',
    );

    const session = await this.auth.issueToken({
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: 'customer',
      isActive: true,
    });

    return {
      id: profile.id,
      email,
      fullName,
      role: 'customer' as const,
      phone,
      customerId,
      access_token: session.access_token,
      token_type: session.token_type,
      expires_in: session.expires_in,
    };
  }

  async updateAddress(userId: string, dto: UpdateMyAddressDto) {
    return db(
      this.db.customers.update({
        where: { user_id: userId },
        data: {
          address: dto.address.trim() || null,
          ...(dto.area !== undefined ? { area: dto.area.trim() || null } : {}),
        },
        select: { address: true, area: true },
      }),
      'Gagal menyimpan alamat',
    );
  }

  async me(userId: string) {
    const profile = await db(
      this.db.profiles.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          full_name: true,
          role: true,
          is_active: true,
        },
      }),
      'Akun tidak ditemukan',
    );
    if (!profile) throw new BadRequestException('Akun tidak ditemukan');
    if (profile.role !== 'customer') {
      throw new BadRequestException('Bukan akun pelanggan');
    }

    const customer = await db(
      this.db.customers.findUnique({
        where: { user_id: userId },
        select: {
          id: true,
          phone: true,
          full_name: true,
          address: true,
          area: true,
        },
      }),
      'Gagal memuat data pelanggan',
    );

    const reservations = customer
      ? await db(
          this.db.reservations.findMany({
            where: {
              OR: [{ customer_id: customer.id }, { phone: customer.phone }],
            },
            select: {
              id: true,
              code: true,
              service_name: true,
              service_price: true,
              shoe_count: true,
              status: true,
              payment_status: true,
              payment_amount: true,
              preferred_date: true,
              preferred_slot: true,
              phone: true,
              area: true,
              address: true,
              created_at: true,
            },
            orderBy: { created_at: 'desc' },
            take: 20,
          }),
          'Gagal memuat reservasi',
        )
      : [];

    const orders = customer
      ? await db(
          this.db.orders.findMany({
            where: { customer_id: customer.id },
            select: {
              id: true,
              order_number: true,
              total_amount: true,
              payment_status: true,
              created_at: true,
              order_items: {
                select: {
                  shoe_items: { select: { tag_number: true, status: true } },
                },
              },
            },
            orderBy: { created_at: 'desc' },
            take: 10,
          }),
          'Gagal memuat pesanan',
        )
      : [];

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      isActive: profile.is_active,
      phone: customer?.phone ?? null,
      address: customer?.address ?? null,
      area: customer?.area ?? null,
      customerId: customer?.id ?? null,
      reservations: reservations.map((r) => ({
        ...r,
        preferred_date: r.preferred_date
          ? r.preferred_date.toISOString().slice(0, 10)
          : null,
      })),
      orders,
    };
  }
}
