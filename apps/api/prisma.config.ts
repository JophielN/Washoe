import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node --env-file=.env scripts/seed-users.mjs',
  },
  datasource: {
    // Tidak memakai env() supaya `prisma generate` tetap jalan tanpa .env
    url: process.env.DATABASE_URL ?? '',
  },
});
