import { BadRequestException, type ValidationError } from '@nestjs/common';

/** Nama isian seperti yang dilihat pengguna di layar. */
const FIELD_LABEL: Record<string, string> = {
  address: 'Alamat',
  amount: 'Nominal',
  area: 'Area',
  category: 'Kategori',
  current_password: 'Kata sandi lama',
  currentPassword: 'Kata sandi lama',
  customer_id: 'Pelanggan',
  customer_name: 'Nama',
  description: 'Keterangan',
  discount_amount: 'Diskon',
  email: 'Email',
  estimated_minutes: 'Estimasi',
  expense_date: 'Tanggal',
  full_name: 'Nama',
  items: 'Keranjang',
  method: 'Metode pembayaran',
  name: 'Nama',
  new_password: 'Kata sandi baru',
  newPassword: 'Kata sandi baru',
  notes: 'Catatan',
  password: 'Kata sandi',
  payment_amount: 'Nominal pembayaran',
  payment_method: 'Metode pembayaran',
  phone: 'Nomor HP',
  preferred_date: 'Tanggal jemput',
  preferred_slot: 'Slot waktu',
  price: 'Harga',
  quantity: 'Jumlah',
  reason: 'Alasan',
  role: 'Peran',
  service_id: 'Paket jasa',
  shoe_count: 'Jumlah pasang',
  status: 'Status',
  washer_id: 'Washer',
};

function limit(raw: string | undefined) {
  return raw?.match(/\d+(\.\d+)?/)?.[0] ?? '';
}

function describe(error: ValidationError): string {
  const label = FIELD_LABEL[error.property] ?? 'Salah satu isian';
  const rules = error.constraints ?? {};
  const empty =
    error.value === undefined || error.value === null || error.value === '';

  if (rules.whitelistValidation) return 'Data yang dikirim tidak dikenali';
  if (empty) return `${label} wajib diisi`;
  if (rules.isEmail) return 'Format email belum benar';
  if (rules.matches) {
    return error.property === 'phone'
      ? 'Nomor HP diawali 08 dan berisi 10 sampai 15 angka'
      : `Format ${label.toLowerCase()} belum benar`;
  }
  if (rules.minLength) {
    return `${label} minimal ${limit(rules.minLength)} karakter`;
  }
  if (rules.maxLength) {
    return `${label} maksimal ${limit(rules.maxLength)} karakter`;
  }
  if (rules.min) return `${label} minimal ${limit(rules.min)}`;
  if (rules.max) return `${label} maksimal ${limit(rules.max)}`;
  if (rules.arrayMinSize) return `${label} masih kosong`;
  if (rules.isNumber || rules.isInt) return `${label} harus berupa angka`;
  if (rules.isDateString) return `${label} belum benar`;
  return `${label} belum benar`;
}

function collect(errors: ValidationError[]): string[] {
  return errors.flatMap((error) =>
    error.children?.length ? collect(error.children) : [describe(error)],
  );
}

/** Pesan class-validator (bahasa Inggris, nama kolom) → kalimat untuk pengguna. */
export function validationException(errors: ValidationError[]) {
  return new BadRequestException([...new Set(collect(errors))]);
}
