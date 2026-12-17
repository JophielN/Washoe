import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateSettingsDto } from './settings.dto.js';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  async get() {
    const settings = await db(
      this.db.store_settings.findUnique({ where: { id: 1 } }),
      'Gagal memuat pengaturan',
    );
    if (!settings) throw new NotFoundException('Pengaturan toko tidak ditemukan');
    return settings;
  }

  async update(user: AuthUser, dto: UpdateSettingsDto) {
    const text = (v: string) => v.trim() || null;
    const data = {
      ...(dto.store_name !== undefined
        ? { store_name: dto.store_name.trim() }
        : {}),
      ...(dto.address !== undefined ? { address: text(dto.address) } : {}),
      ...(dto.phone !== undefined ? { phone: text(dto.phone) } : {}),
      ...(dto.note_footer !== undefined
        ? { note_footer: text(dto.note_footer) }
        : {}),
      ...(dto.open_time !== undefined ? { open_time: text(dto.open_time) } : {}),
      ...(dto.close_time !== undefined
        ? { close_time: text(dto.close_time) }
        : {}),
      ...(dto.tracking_enabled !== undefined
        ? { tracking_enabled: dto.tracking_enabled }
        : {}),
      updated_at: new Date(),
      updated_by: user.id,
    };

    return db(
      this.db.store_settings.upsert({
        where: { id: 1 },
        update: data,
        create: { id: 1, ...data },
      }),
      'Gagal menyimpan pengaturan',
    );
  }
}
