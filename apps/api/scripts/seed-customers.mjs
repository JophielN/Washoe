/**
 * Seed 10 contoh pelanggan (area Malang) ke PostgreSQL lokal.
 * Usage: npm run seed:customers -w @washoe/api
 */
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url || url.includes("PASSWORD_ANDA")) {
  console.error("DATABASE_URL belum diisi di apps/api/.env");
  process.exit(1);
}

const customers = [
  {
    full_name: "Andi Pratama",
    phone: "081234567801",
    notes: "Langganan Deep Clean · Tidar",
  },
  {
    full_name: "Bella Safira",
    phone: "081234567802",
    notes: "Sering Express · Dieng",
  },
  {
    full_name: "Citra Ayu",
    phone: "081234567803",
    notes: "Pick-up Sigura-Gura",
  },
  {
    full_name: "Dimas Nugroho",
    phone: "081234567804",
    notes: "Sneaker putih · Araya",
  },
  {
    full_name: "Eka Wijaya",
    phone: "081234567805",
    notes: "Pelanggan setia · Gadang",
  },
  {
    full_name: "Fajar Ramadhan",
    phone: "081234567806",
    notes: "Standard Clean rutin",
  },
  {
    full_name: "Gita Maharani",
    phone: "081234567807",
    notes: "Prefer WA konfirmasi",
  },
  {
    full_name: "Hendra Kusuma",
    phone: "081234567808",
    notes: "Sepatu running · Lowokwaru",
  },
  {
    full_name: "Indah Permata",
    phone: "081234567809",
    notes: "Sering Deep Clean",
  },
  {
    full_name: "Joko Santoso",
    phone: "081234567810",
    notes: "Walk-in jadi member",
  },
];

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  for (const row of customers) {
    const res = await client.query(
      `insert into public.customers (full_name, phone, notes)
       values ($1, $2, $3)
       on conflict (phone) do update
         set full_name = excluded.full_name, notes = excluded.notes
       returning (xmax = 0) as inserted`,
      [row.full_name, row.phone, row.notes],
    );
    const action = res.rows[0]?.inserted ? "insert" : "update";
    console.log(`✓ ${action}: ${row.full_name} (${row.phone})`);
  }
} finally {
  await client.end();
}

console.log("Seed 10 pelanggan selesai.");
