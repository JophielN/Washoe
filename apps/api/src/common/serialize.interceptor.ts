import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';

type DecimalLike = { toNumber(): number; d: unknown; e: unknown; s: unknown };

function isDecimal(value: unknown): value is DecimalLike {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as DecimalLike).toNumber === 'function' &&
    'd' in value &&
    'e' in value &&
    's' in value
  );
}

/**
 * Supabase mengembalikan kolom numeric sebagai number, sedangkan Prisma
 * mengembalikan Decimal (yang di-JSON-kan menjadi string). Fungsi ini mengubah
 * semua Decimal menjadi number supaya frontend menerima bentuk data yang sama.
 */
export function normalize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (isDecimal(value)) return value.toNumber();
  if (value instanceof Date) return value;
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) out[key] = normalize(val);
    return out;
  }
  return value;
}

@Injectable()
export class SerializeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((data) => normalize(data)));
  }
}
