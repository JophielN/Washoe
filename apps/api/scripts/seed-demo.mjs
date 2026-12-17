/**
 * Akun uji untuk penilaian/demo (satu akun per peran). Hanya untuk development.
 * Usage: npm run seed:demo
 * Aman diulang: akun yang sudah ada dikembalikan ke kata sandi awal.
 */
import bcrypt from 'bcryptjs';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url || url.includes('PASSWORD_ANDA')) {
  console.error('DATABASE_URL belum diisi di apps/api/.env');
  process.exit(1);
}
// Kata sandi ini tertulis di README, jadi jangan sampai masuk database online.
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname)) {
  console.error('Akun uji hanya boleh dibuat di database lokal.');
  process.exit(1);
}

const PASSWORD = 'washoe123';
const accounts = [
  { email: 'owner@washoe.test', full_name: 'Owner Uji', role: 'owner' },
  { email: 'kasir@washoe.test', full_name: 'Kasir Uji', role: 'kasir' },
  { email: 'washer@washoe.test', full_name: 'Washer Uji', role: 'washer' },
  { email: 'user@washoe.test', full_name: 'Pelanggan Uji', role: 'customer' },
];
const customer = {
  phone: '081200000001',
  address: 'Jl. Tidar No. 1',
  area: 'Tidar',
};

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query('begin');
  const hash = await bcrypt.hash(PASSWORD, 10);
  for (const account of accounts) {
    const { rows } = await client.query(
      `insert into public.profiles (email, password_hash, full_name, role, is_active)
       values ($1, $2, $3, $4::public.user_role, true)
       on conflict (email) do update
         set password_hash = excluded.password_hash,
             full_name = excluded.full_name,
             role = excluded.role,
             is_active = true
       returning id`,
      [account.email, hash, account.full_name, account.role],
    );
    if (account.role === 'customer') {
      const linked = await client.query(
        'select 1 from public.customers where user_id = $1',
        [rows[0].id],
      );
      if (linked.rowCount === 0) {
        await client.query(
          `insert into public.customers (phone, full_name, address, area, user_id)
           values ($1, $2, $3, $4, $5)`,
          [
            customer.phone,
            account.full_name,
            customer.address,
            customer.area,
            rows[0].id,
          ],
        );
      }
    }
    console.log(`✓ ${account.role}: ${account.email}`);
  }
  await client.query('commit');
  console.log('Akun uji siap. Kata sandinya ada di README.');
} catch (err) {
  await client.query('rollback');
  throw err;
} finally {
  await client.end();
}
