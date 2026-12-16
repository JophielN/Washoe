/**
 * Seed katalog Washoe (pricelist IG @washoe.idn) + profil toko ke PostgreSQL lokal.
 * Usage: npm run seed:catalog -w @washoe/api
 * (Migration awal Prisma sudah mengisi data yang sama; script ini untuk menyegarkan ulang.)
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url || url.includes("PASSWORD_ANDA")) {
  console.error("DATABASE_URL belum diisi di apps/api/.env");
  process.exit(1);
}

/** Pricelist IG washoe.idn */
const services = [
  {
    name: "Standard Clean",
    description: "2–3 hari, Upper, Midsole, Outsole",
    price: 30000,
    estimated_minutes: 60 * 24 * 3, // up to 3 days
    is_active: true,
  },
  {
    name: "Deep Clean",
    description: "3 hari, Upper, Midsole, Outsole, Inside",
    price: 35000,
    estimated_minutes: 60 * 24 * 3,
    is_active: true,
  },
  {
    name: "Express Clean",
    description: "1 hari, Upper, Midsole, Outsole, Inside",
    price: 50000,
    estimated_minutes: 60 * 24 * 1,
    is_active: true,
  },
];

const store = {
  id: 1,
  store_name: "Washoe — Cuci Sepatu Malang",
  address: "Malang Raya, Free pick-up: Tidar, Dieng, Sigura-Gura, Araya, Gadang",
  phone: "+6289503312319",
  note_footer:
    "Terima kasih sudah cuci di Washoe. FREE ONGKIR Tidar, Dieng, Sigura-Gura, Araya, Gadang, IG @washoe.idn, WA +6289503312319",
  open_time: "09:00",
  close_time: "21:00",
  tracking_enabled: true,
};

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  for (const svc of services) {
    const updated = await client.query(
      `update public.services
         set description = $2, price = $3, estimated_minutes = $4, is_active = $5
       where lower(name) = lower($1)`,
      [svc.name, svc.description, svc.price, svc.estimated_minutes, svc.is_active],
    );
    if (updated.rowCount === 0) {
      await client.query(
        `insert into public.services (name, description, price, estimated_minutes, is_active)
         values ($1, $2, $3, $4, $5)`,
        [svc.name, svc.description, svc.price, svc.estimated_minutes, svc.is_active],
      );
      console.log(`✓ insert jasa: ${svc.name} / Rp${svc.price}`);
    } else {
      console.log(`✓ update jasa: ${svc.name} / Rp${svc.price}`);
    }
  }

  await client.query(
    `insert into public.store_settings
       (id, store_name, address, phone, note_footer, open_time, close_time, tracking_enabled)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (id) do update set
       store_name = excluded.store_name, address = excluded.address,
       phone = excluded.phone, note_footer = excluded.note_footer,
       open_time = excluded.open_time, close_time = excluded.close_time,
       tracking_enabled = excluded.tracking_enabled, updated_at = now()`,
    [store.id, store.store_name, store.address, store.phone, store.note_footer,
     store.open_time, store.close_time, store.tracking_enabled],
  );
  console.log(`✓ pengaturan toko: ${store.store_name}`);
} finally {
  await client.end();
}

console.log("Seed katalog selesai.");
