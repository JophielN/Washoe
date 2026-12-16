import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

function findMessage(value: unknown, depth = 0): string | undefined {
  if (!value || typeof value !== 'object' || depth > 5) return undefined;
  const obj = value as Record<string, unknown>;
  for (const key of ['originalMessage', 'message']) {
    if (typeof obj[key] === 'string' && obj[key]) return obj[key] as string;
  }
  for (const key of ['driverAdapterError', 'cause', 'meta']) {
    const found = findMessage(obj[key], depth + 1);
    if (found) return found;
  }
  return undefined;
}

/**
 * Ubah error Prisma/PostgreSQL menjadi HttpException yang rapi.
 * Pesan dari `raise exception` di fungsi SQL diteruskan apa adanya
 * (sama seperti perilaku versi Supabase).
 */
export function toHttpError(error: unknown, fallback: string): HttpException {
  if (error instanceof HttpException) return error;

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2025') {
      return new NotFoundException('Data tidak ditemukan');
    }
    if (error.code === 'P2002') {
      const target = error.meta?.target as string[] | string | undefined;
      const fields = Array.isArray(target) ? target.join(', ') : (target ?? '');
      return new ConflictException(
        fields ? `Data sudah ada (duplikat: ${fields})` : 'Data sudah ada',
      );
    }
    if (error.code === 'P2003') {
      return new BadRequestException('Data masih dipakai oleh data lain');
    }
    const raw = findMessage(error.meta) ?? error.message;
    return new BadRequestException(raw.split('\n').pop()?.trim() || fallback);
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return new BadRequestException(fallback);
  }

  return new BadRequestException(findMessage(error) || fallback);
}

/** Jalankan query; jika gagal, lempar HttpException dengan pesan yang jelas. */
export async function db<T>(promise: Promise<T>, fallback: string): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    throw toHttpError(error, fallback);
  }
}
