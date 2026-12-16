import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

function createClient(connectionString: string) {
  return new PrismaClient({
    // Sesi DB dipaksa UTC: driver pg mengirim parameter Date tanpa zona waktu,
    // sehingga tanpa ini filter tanggal bergeser sesuai zona server (mis. +07).
    adapter: new PrismaPg({ connectionString, options: '-c TimeZone=UTC' }),
    // password_hash tidak pernah ikut terkirim, kecuali diminta eksplisit
    // dengan `omit: { password_hash: false }` (hanya di AuthService).
    omit: { profiles: { password_hash: true } },
  });
}

export type Db = ReturnType<typeof createClient>;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  readonly client: Db;

  constructor(config: ConfigService) {
    const url = config.get<string>('DATABASE_URL');
    if (!url || url.includes('PASSWORD_ANDA')) {
      this.logger.warn(
        'DATABASE_URL belum diisi di apps/api/.env (contoh: postgresql://postgres:PASSWORD@localhost:5432/washoe)',
      );
    }
    this.client = createClient(url ?? 'postgresql://localhost:5432/washoe');
  }

  async onModuleInit() {
    try {
      await this.client.$connect();
      this.logger.log('Terhubung ke PostgreSQL');
    } catch (error) {
      this.logger.error(
        `Gagal terhubung ke PostgreSQL: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }

  /**
   * Memanggil fungsi PostgreSQL yang mengembalikan satu nilai (jsonb/uuid),
   * pengganti `supabase.rpc()`. Argumen dikirim sebagai parameter ($1, $2, ...).
   */
  async callFunction<T = unknown>(
    name: string,
    args: Array<{ value: unknown; cast?: string }>,
  ): Promise<T> {
    if (!/^[a-z_]+$/.test(name)) {
      throw new Error(`Nama fungsi tidak valid: ${name}`);
    }
    const placeholders = args
      .map((arg, i) => `$${i + 1}${arg.cast ? `::${arg.cast}` : ''}`)
      .join(', ');
    const rows = await this.client.$queryRawUnsafe<Array<{ result: T }>>(
      `select public.${name}(${placeholders}) as result`,
      ...args.map((arg) => arg.value),
    );
    return rows[0]?.result as T;
  }
}
