export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function greetingForHour(hour = new Date().getHours()): string {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export const shoeStatusLabel: Record<string, string> = {
  queued: "Antrean",
  washing: "Pencucian",
  finishing: "Finishing",
  ready: "Siap diambil",
  picked_up: "Diambil",
  cancelled: "Dibatalkan",
};

export const paymentStatusLabel: Record<string, string> = {
  unpaid: "Belum lunas",
  partial: "DP / sebagian",
  paid: "Lunas",
  cancelled: "Dibatalkan",
};

export const paymentMethodLabel: Record<string, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
  debit: "Debit",
};

export const reservationStatusLabel: Record<string, string> = {
  pending: "Menunggu konfirmasi",
  confirmed: "Dikonfirmasi",
  picked_up: "Sudah dijemput",
  cancelled: "Dibatalkan",
  completed: "Selesai",
};

/** Status pembayaran online reservasi (beda dengan pembayaran pesanan). */
export const reservationPaymentLabel: Record<string, string> = {
  unpaid: "Belum dibayar",
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  failed: "Pembayaran gagal",
  expire: "Pembayaran kedaluwarsa",
  cancelled: "Pembayaran dibatalkan",
};

export const roleLabel: Record<string, string> = {
  owner: "Pemilik",
  admin: "Admin",
  kasir: "Kasir",
  washer: "Washer",
  customer: "Pelanggan",
};

export const expenseCategoryLabel: Record<string, string> = {
  bahan: "Bahan cuci",
  gaji: "Gaji",
  sewa: "Sewa tempat",
  listrik_air: "Listrik & air",
  transport: "Transport jemput",
  peralatan: "Peralatan",
  promosi: "Promosi",
  lainnya: "Lainnya",
};

export const pickupSlotLabel: Record<string, string> = {
  pagi: "Pagi (09:00-12:00)",
  siang: "Siang (12:00-15:00)",
  sore: "Sore (15:00-18:00)",
};

/** Nama saat transaksi tidak memakai data pelanggan. */
export const WALK_IN = "Pelanggan umum";

export function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(value: string | Date): string {
  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 'YYYY-MM-DD' menurut jam perangkat (toISOString memakai UTC). */
export function dateKey(date = new Date()): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "62")}`;
}
