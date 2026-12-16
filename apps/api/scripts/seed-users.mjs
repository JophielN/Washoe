/**
 * Seed akun staf default Washoe ke PostgreSQL lokal.
 * Usage: npm run seed:users -w @washoe/api
 * Jika email sudah ada, nama & role diperbarui dan kata sandi direset ke nilai seed.
 */
import bcrypt from 'bcryptjs';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url || url.includes('PASSWORD_ANDA')) {
  console.error('DATABASE_URL belum diisi di apps/api/.env');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });

const seeds = [
  {
    email: 'owner@washoe.local',
    password: 'WashoeOwner1!',
    full_name: 'Owner Washoe',
    role: 'owner',
  },
  {
    email: 'kasir@washoe.local',
    password: 'WashoeKasir1!',
    full_name: 'Kasir Washoe',
    role: 'kasir',
  },
  {
    email: 'washer@washoe.local',
    password: 'WashoeWasher1!',
    full_name: 'Washer Washoe',
    role: 'washer',
  },
];

async function upsertUser(seed) {
  const hash = await bcrypt.hash(seed.password, 10);
  await client.query(
    `insert into public.profiles (email, password_hash, full_name, role, is_active)
     values ($1, $2, $3, $4::public.user_role, true)
     on conflict (email) do update
       set password_hash = excluded.password_hash,
           full_name = excluded.full_name,
           role = excluded.role,
           is_active = true`,
    [seed.email.toLowerCase(), hash, seed.full_name, seed.role],
  );
  console.log(`✓ ${seed.role}: ${seed.email}`);
}

async function main() {
  await client.connect();
  try {
    for (const seed of seeds) {
      await upsertUser(seed);
    }
  } finally {
    await client.end();
  }
  console.log('Seed users selesai. Kata sandi awal ada di user.txt (root proyek).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
