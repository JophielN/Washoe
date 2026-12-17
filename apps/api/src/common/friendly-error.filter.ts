import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';

const BY_STATUS: Record<number, string> = {
  400: 'Permintaan tidak bisa diproses. Periksa lagi isian Anda.',
  401: 'Sesi Anda sudah berakhir. Silakan masuk lagi.',
  403: 'Anda tidak punya akses ke fitur ini.',
  404: 'Data tidak ditemukan',
  409: 'Data bentrok dengan data lain. Muat ulang halaman.',
  413: 'Data yang dikirim terlalu besar.',
  429: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
};
const SERVER_ERROR =
  'Terjadi gangguan di server. Coba lagi beberapa saat lagi.';

/** Pesan bawaan NestJS/Express yang tidak ditulis untuk pengguna. */
const BUILT_IN =
  /^(Cannot (GET|POST|PUT|PATCH|DELETE) |Validation failed|Unexpected |Bad Request|Unauthorized|Forbidden|Not Found|Conflict|Internal|request entity|.*in JSON)/i;

/**
 * Pengaman terakhir: pesan teknis tidak pernah sampai ke layar.
 * Detail aslinya tetap dicatat di log server.
 */
@Catch()
export class FriendlyErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    if (!(error instanceof HttpException)) {
      const raw = (error as { status?: unknown } | null)?.status;
      const status =
        typeof raw === 'number' && raw >= 400 && raw < 500 ? raw : 500;
      this.logger.error(error instanceof Error ? error.stack : String(error));
      res.status(status).json({
        statusCode: status,
        message: BY_STATUS[status] ?? SERVER_ERROR,
      });
      return;
    }

    const status = error.getStatus();
    const body = error.getResponse();
    const raw =
      typeof body === 'string'
        ? body
        : (body as { message?: string | string[] }).message;
    const message =
      Array.isArray(raw) || (raw && !BUILT_IN.test(raw))
        ? raw
        : (BY_STATUS[status] ?? SERVER_ERROR);
    res.status(status).json({ statusCode: status, message });
  }
}
