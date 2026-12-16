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
  queued: "Antrian",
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
