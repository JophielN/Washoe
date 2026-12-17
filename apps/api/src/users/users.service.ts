import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUserDto, UpdateUserDto } from './users.dto.js';

const PUBLIC_FIELDS = {
  id: true,
  email: true,
  full_name: true,
  role: true,
  is_active: true,
  created_at: true,
  updated_at: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  async findAll() {
    return db(
      this.db.profiles.findMany({
        select: PUBLIC_FIELDS,
        orderBy: { created_at: 'desc' },
      }),
      'Gagal memuat pengguna',
    );
  }

  async create(payload: CreateUserDto) {
    return db(
      this.db.profiles.create({
        data: {
          email: payload.email.trim().toLowerCase(),
          password_hash: await this.auth.hashPassword(payload.password),
          full_name: payload.full_name.trim(),
          role: payload.role,
          is_active: true,
        },
        select: PUBLIC_FIELDS,
      }),
      'Gagal menyimpan pengguna',
    );
  }

  async update(id: string, payload: UpdateUserDto) {
    const existing = await db(
      this.db.profiles.findUnique({ where: { id }, select: { id: true } }),
      'Gagal memuat pengguna',
    );
    if (!existing) throw new NotFoundException('Pengguna tidak ditemukan');

    return db(
      this.db.profiles.update({
        where: { id },
        data: {
          ...(payload.full_name !== undefined
            ? { full_name: payload.full_name.trim() }
            : {}),
          ...(payload.role !== undefined ? { role: payload.role } : {}),
          ...(payload.is_active !== undefined
            ? { is_active: payload.is_active }
            : {}),
          ...(payload.password !== undefined
            ? { password_hash: await this.auth.hashPassword(payload.password) }
            : {}),
        },
        select: PUBLIC_FIELDS,
      }),
      'Gagal menyimpan pengguna',
    );
  }
}
