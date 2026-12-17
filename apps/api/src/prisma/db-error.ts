import {
  BadRequestException,
  ConflictException,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

const logger = new Logger('Database');

/** Nama kolom unik → sebutan di layar. */
const UNIQUE_LABEL: Array<[RegExp, string]> = [
  [/phone/, 'Nomor HP'],
  [/email/, 'Email'],
  [/name/, 'Nama'],
];

/** Pesan `raise exception` berbahasa Inggris di fungsi SQL. */
const RAISED: Record<string, string> = {
  'Amount must be > 0': 'Nominal harus lebih dari 0',
  'Order already cancelled': 'Pesanan sudah dibatalkan',
  'Order cancelled': 'Pesanan sudah dibatalkan',
  'Order not found': 'Pesanan tidak ditemukan',
  'Service not found': 'Jasa tidak ditemukan atau sudah dihapus',
  'cashier_id required': 'Kasir tidak dikenali. Silakan masuk lagi.',
  'full_name is required': 'Nama wajib diisi',
  'items required': 'Keranjang masih kosong',
  'payment_method required when payment_amount > 0':
    'Pilih metode pembayaran',
  'phone is required': 'Nomor HP wajib diisi',
};

type PgError = { code?: string; message?: string; constraint?: string };

/** Cari error asli PostgreSQL di dalam bungkus error Prisma. */
function findPgError(value: unknown, depth = 0): PgError | undefined {
  if (!value || typeof value !== 'object' || depth > 5) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.originalCode === 'string') {
    return {
      code: obj.originalCode,
      message:
        typeof obj.originalMessage === 'string'
          ? obj.originalMessage
          : undefined,
    };
  }
  for (const key of ['meta', 'driverAdapterError', 'cause']) {
    const found = findPgError(obj[key], depth + 1);
    if (found) return found;
  }
  return undefined;
}

function duplicate(detail: string) {
  if (/reservation_id/.test(detail)) {
    return new ConflictException('Reservasi ini sudah dibuatkan pesanan');
  }
  const label = UNIQUE_LABEL.find(([pattern]) => pattern.test(detail))?.[1];
  return new ConflictException(
    label ? `${label} sudah dipakai` : 'Data yang sama sudah ada',
  );
}

/**
 * Ubah error Prisma/PostgreSQL menjadi pesan yang bisa dibaca pengguna.
 * Hanya pesan `raise exception` dari fungsi SQL kita yang diteruskan; pesan
 * teknis lain dicatat di log dan diganti `fallback`.
 */
export function toHttpError(error: unknown, fallback: string): HttpException {
  if (error instanceof HttpException) return error;

  const pg = findPgError(error);
  const known =
    error instanceof Prisma.PrismaClientKnownRequestError ? error : null;

  if (pg?.code === 'P0001' && pg.message) {
    return new BadRequestException(RAISED[pg.message] ?? pg.message);
  }
  if (known?.code === 'P2025') {
    return new NotFoundException('Data tidak ditemukan');
  }
  if (known?.code === 'P2002' || pg?.code === '23505') {
    return duplicate(JSON.stringify(known?.meta ?? '') + (pg?.message ?? ''));
  }
  if (known?.code === 'P2003' || pg?.code === '23503') {
    return new BadRequestException('Data masih dipakai oleh data lain');
  }

  logger.error(
    `${fallback}: ${error instanceof Error ? error.message : String(error)}`,
  );
  return new BadRequestException(fallback);
}

/** Jalankan query; jika gagal, lempar HttpException dengan pesan yang jelas. */
export async function db<T>(promise: Promise<T>, fallback: string): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    throw toHttpError(error, fallback);
  }
}
