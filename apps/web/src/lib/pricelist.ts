/**
 * Pricelist resmi Washoe, tampil sebelum/selama katalog API belum termuat.
 * Samakan dengan data awal jasa di apps/api (migration init & seed-catalog).
 */
const LOCAL_PREFIX = "pricelist-";

export const PRICELIST = [
  {
    id: `${LOCAL_PREFIX}standard`,
    name: "Standard Clean",
    description: "2-3 hari, Upper, Midsole, Outsole",
    price: 30000,
    estimated_minutes: 4320,
  },
  {
    id: `${LOCAL_PREFIX}deep`,
    name: "Deep Clean",
    description: "3 hari, Upper, Midsole, Outsole, Inside",
    price: 35000,
    estimated_minutes: 4320,
  },
  {
    id: `${LOCAL_PREFIX}express`,
    name: "Express Clean",
    description: "1 hari, Upper, Midsole, Outsole, Inside",
    price: 50000,
    estimated_minutes: 1440,
  },
];

/** ID lokal tidak dikenal server, jadi tidak boleh dikirim sebagai service_id. */
export function isLocalServiceId(id: string) {
  return id.startsWith(LOCAL_PREFIX);
}
