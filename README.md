# Washoe POS

Monorepo untuk sistem POS jasa cuci sepatu Washoe.

| App | Stack | Path | Port |
| --- | --- | --- | --- |
| API | NestJS + Prisma | `apps/api` | `3001` |
| Web | Next.js | `apps/web` | `3000` |
| DB | PostgreSQL (lokal, mis. lewat pgAdmin) | `apps/api/prisma/` | `5432` |

## Prasyarat

- Node.js 20+
- PostgreSQL 14+ (bisa dikelola lewat pgAdmin)

## Setup pertama kali

1. Install dependency (otomatis menjalankan `prisma generate`):

   ```bash
   npm install
   ```

2. Buat database kosong bernama `washoe` di pgAdmin
   (klik kanan **Databases → Create → Database…**).

3. Salin `apps/api/.env.example` → `apps/api/.env`, lalu isi:
   - `DATABASE_URL`: ganti `PASSWORD_ANDA` dengan password user `postgres`
   - `JWT_SECRET`: string acak minimal 32 karakter

4. Salin `apps/web/.env.local.example` → `apps/web/.env.local`.
   Isi `JWT_SECRET` dengan nilai yang **sama** seperti di API.

5. Buat tabel + isi data awal:

   ```bash
   npm run db:migrate        # membuat 11 tabel, fungsi transaksi, jasa & pengaturan toko
   npm run seed:users        # akun owner / kasir / washer (kata sandi awal: lihat user.txt)
   npm run seed:demo         # akun uji untuk demo (lihat "Akun uji" di bawah)
   npm run seed:customers    # opsional: 10 contoh pelanggan
   ```

## Menjalankan lokal

Terminal 1, API:

```bash
npm run dev:api
```

Terminal 2, Web:

```bash
npm run dev:web
```

- Web: http://localhost:3000
- API: http://localhost:3001/api
- Health: http://localhost:3001/api/health

Opsional (Windows): `npm run db:start`, `db:stop`, dan `db:status` mengatur server PostgreSQL
terpisah di `~/washoe-db` (port 5433), kalau server itu sudah dibuat dengan `initdb`.

Lihat/ubah isi database: pgAdmin, atau `npm run db:studio` (Prisma Studio).

## Akun uji

Buat dengan `npm run seed:demo`. Semua memakai kata sandi `washoe123`:

| Email | Peran | Halaman masuk |
| --- | --- | --- |
| `owner@washoe.test` | Owner (semua menu) | http://localhost:3000/login |
| `kasir@washoe.test` | Kasir | http://localhost:3000/login |
| `washer@washoe.test` | Washer (antrean cuci) | http://localhost:3000/login |
| `user@washoe.test` | User / pelanggan | http://localhost:3000/akun |

> Hanya untuk development. `npm run seed:demo` menolak berjalan di database online, dan
> menjalankannya lagi mengembalikan kata sandi akun uji ke nilai di atas.

## Mengubah struktur database

Ubah `apps/api/prisma/schema.prisma`, lalu jalankan di folder `apps/api`:

```bash
npx prisma migrate dev --name nama_perubahan
```

Constraint CHECK, trigger `updated_at`, dan fungsi transaksi (`create_pos_order`,
`cancel_order`, `pickup_order`, dll.) ditulis sebagai SQL di
`apps/api/prisma/migrations/*/migration.sql`.

## Struktur

```
Washoe2.0/
├── apps/
│   ├── api/
│   │   ├── prisma/         # schema.prisma + migrations (SQL)
│   │   ├── scripts/        # seed users / customers / catalog
│   │   └── src/            # NestJS modules
│   └── web/                # Next.js frontend
├── docs/                   # ERD, PRD
├── supabase/               # (arsip) migration versi Supabase lama, tidak dipakai lagi
└── package.json            # npm workspaces
```

## Catatan arsitektur

- **Database**: PostgreSQL diakses lewat Prisma (`@prisma/adapter-pg`). Kolom & relasi
  memakai nama snake_case yang sama dengan versi Supabase, sehingga bentuk JSON API tidak berubah.
- **Login**: API menerbitkan JWT sendiri (`POST /api/auth/login`, kata sandi di-hash bcrypt).
  Web menyimpan token di cookie `washoe_token`; middleware memakainya untuk mengarahkan halaman
  sesuai role, dan API memverifikasi ulang token di setiap request.
- Endpoint auth: `POST /auth/login`, `GET /auth/me`, `POST /auth/change-password`,
  `POST /auth/customer/register`, `GET /customer/me`. Owner/admin bisa reset kata sandi staf
  lewat `PATCH /users/:id` dengan field `password`.
- Prefix API global: `/api`.
- Deploy: database lokal di laptop tidak bisa dijangkau dari Vercel. Untuk online, pakai
  PostgreSQL yang bisa diakses publik (Neon, Railway, VPS, dll.) lalu isi `DATABASE_URL`-nya.
