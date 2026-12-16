import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { user_role } from '../generated/prisma/client.js';
import { db } from '../prisma/db-error.js';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';

/** Peran yang boleh mengerjakan sepatu dari stasiun kamera. */
const WORKER_ROLES: user_role[] = ['washer', 'admin', 'owner'];

const STATUS_LABEL: Record<string, string> = {
  queued: 'masih antre',
  washing: 'sedang dicuci',
  finishing: 'tahap finishing',
  ready: 'sudah selesai',
  picked_up: 'sudah diambil pelanggan',
  cancelled: 'dibatalkan',
};

const SHOE_INCLUDE = {
  order_items: {
    select: {
      description: true,
      orders: {
        select: {
          id: true,
          order_number: true,
          notes: true,
          customers: { select: { full_name: true } },
        },
      },
    },
  },
  accepter: { select: { id: true, full_name: true } },
  finisher: { select: { id: true, full_name: true } },
} as const;

@Injectable()
export class StationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  workers() {
    return db(
      this.db.profiles.findMany({
        where: { is_active: true, role: { in: WORKER_ROLES } },
        select: { id: true, full_name: true, role: true },
        orderBy: { full_name: 'asc' },
      }),
      'Gagal memuat daftar karyawan',
    );
  }

  /**
   * Buat akun washer baru dari stasiun kamera, untuk karyawan yang baru
   * didaftarkan wajahnya. Kata sandinya acak dan tidak dikembalikan: akun ini
   * dipakai untuk mencatat siapa yang mencuci. Kalau karyawan perlu login ke POS,
   * owner tinggal mereset kata sandinya di halaman pengguna.
   */
  async createWorker(fullName: string, requestedEmail?: string) {
    const name = fullName.trim().replace(/\s+/g, ' ');
    const wanted = requestedEmail?.trim().toLowerCase();
    if (wanted) {
      const taken = await this.db.profiles.findUnique({ where: { email: wanted }, select: { id: true } });
      if (taken) throw new ConflictException(`Email ${wanted} sudah dipakai akun lain`);
    }
    const base =
      name
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '')
        .slice(0, 40) || 'washer';
    let email = wanted || `${base}@washoe.local`;
    for (let n = 2; !wanted && await this.db.profiles.findUnique({ where: { email }, select: { id: true } }); n += 1) {
      email = `${base}.${n}@washoe.local`;
    }
    const created = await this.users.create({
      email,
      password: randomBytes(24).toString('hex'),
      full_name: name,
      role: 'washer',
    });
    return { id: created.id, full_name: created.full_name, role: created.role, email: created.email };
  }

  /** Sepatu yang menunggu diterima dan yang sedang dicuci. */
  queue() {
    return db(
      this.db.shoe_items.findMany({
        where: { status: { in: ['queued', 'washing'] } },
        include: SHOE_INCLUDE,
        // tag_number sebagai pemecah seri: sepatu dari satu order punya created_at
        // yang sama, dan urutan yang berubah-ubah membuat tombol pindah saat diklik.
        orderBy: [{ created_at: 'asc' }, { tag_number: 'asc' }],
      }),
      'Gagal memuat antrean sepatu',
    );
  }

  /** Sepatu yang diselesaikan seorang karyawan sejak waktu tertentu. */
  finishedSince(workerId: string, since: Date) {
    return db(
      this.db.shoe_items.findMany({
        where: { finished_by: workerId, finished_at: { gte: since } },
        include: SHOE_INCLUDE,
        orderBy: { finished_at: 'desc' },
      }),
      'Gagal memuat sepatu selesai',
    );
  }

  private async worker(workerId: string) {
    const worker = await db(
      this.db.profiles.findUnique({
        where: { id: workerId },
        select: { id: true, full_name: true, role: true, is_active: true },
      }),
      'Gagal memeriksa karyawan',
    );
    if (!worker || !worker.is_active || !WORKER_ROLES.includes(worker.role)) {
      throw new BadRequestException('Akun karyawan tidak aktif atau bukan washer');
    }
    return worker;
  }

  private async current(shoeId: string) {
    const shoe = await db(
      this.db.shoe_items.findUnique({ where: { id: shoeId }, include: SHOE_INCLUDE }),
      'Gagal memuat sepatu',
    );
    if (!shoe) throw new NotFoundException('Sepatu tidak ditemukan');
    return shoe;
  }

  async accept(shoeId: string, workerId: string) {
    await this.worker(workerId);
    const now = new Date();
    // Update bersyarat: hanya berhasil kalau status masih queued, jadi dua
    // karyawan yang menekan Terima bersamaan tidak bisa sama-sama berhasil.
    const result = await db(
      this.db.shoe_items.updateMany({
        where: { id: shoeId, status: 'queued' },
        data: {
          status: 'washing',
          accepted_by: workerId,
          accepted_at: now,
          status_updated_at: now,
          status_updated_by: workerId,
        },
      }),
      'Gagal menerima sepatu',
    );
    const shoe = await this.current(shoeId);
    if (result.count === 0) {
      const who = shoe.accepter?.full_name;
      throw new ConflictException(
        shoe.status === 'washing' && who
          ? `Sepatu ${shoe.tag_number} sudah diterima ${who}`
          : `Sepatu ${shoe.tag_number} ${STATUS_LABEL[shoe.status] ?? shoe.status}`,
      );
    }
    return shoe;
  }

  async finish(shoeId: string, workerId: string) {
    await this.worker(workerId);
    const now = new Date();
    const result = await db(
      this.db.shoe_items.updateMany({
        where: { id: shoeId, status: 'washing', accepted_by: workerId },
        data: {
          status: 'ready',
          finished_by: workerId,
          finished_at: now,
          status_updated_at: now,
          status_updated_by: workerId,
        },
      }),
      'Gagal menyelesaikan sepatu',
    );
    const shoe = await this.current(shoeId);
    if (result.count === 0) {
      if (shoe.status === 'washing' && shoe.accepted_by !== workerId) {
        throw new ConflictException(
          `Sepatu ${shoe.tag_number} dikerjakan ${shoe.accepter?.full_name ?? 'karyawan lain'}`,
        );
      }
      throw new ConflictException(
        `Sepatu ${shoe.tag_number} ${STATUS_LABEL[shoe.status] ?? shoe.status}`,
      );
    }
    return shoe;
  }
}
