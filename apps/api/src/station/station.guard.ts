import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Stasiun kamera (FaceDetection) tidak login sebagai pengguna. Ia mengirim
 * header `x-station-key` yang harus sama dengan STATION_API_KEY di .env.
 * Identitas karyawan dikirim sebagai worker_id setelah wajahnya terverifikasi.
 */
@Injectable()
export class StationKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('STATION_API_KEY')?.trim();
    if (!expected || expected.length < 16) {
      throw new ServiceUnavailableException(
        'STATION_API_KEY belum diisi (minimal 16 karakter) di apps/api/.env',
      );
    }
    const request = context.switchToHttp().getRequest<Request>();
    const given = request.headers['x-station-key'];
    const value = Array.isArray(given) ? given[0] : given;
    if (!value || !timingSafeEqual(digest(value), digest(expected))) {
      throw new UnauthorizedException('Kunci stasiun tidak valid');
    }
    return true;
  }
}
