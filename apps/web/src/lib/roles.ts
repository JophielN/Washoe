export type UserRole = "owner" | "admin" | "kasir" | "washer" | "customer";

export type AuthProfile = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
};

const STAFF_ROLES: UserRole[] = ["owner", "admin", "kasir", "washer"];

export function isStaffRole(role: UserRole | string | null | undefined): boolean {
  return !!role && STAFF_ROLES.includes(role as UserRole);
}

export function isCustomerRole(
  role: UserRole | string | null | undefined,
): boolean {
  return role === "customer";
}

const roleAccess: Record<UserRole, string[] | "*"> = {
  owner: "*",
  admin: [
    "/dashboard",
    "/pelanggan",
    "/jasa",
    "/laporan",
    "/pengguna",
    "/pengaturan",
    "/kata-sandi",
    "/reservasi",
    "/booking",
    "/pelacakan",
    "/riwayat-order",
    "/pesanan",
    "/pesanan/detail",
    "/washer",
    "/pengeluaran",
  ],
  kasir: [
    "/dashboard",
    "/kasir",
    "/reservasi",
    "/booking",
    "/pelacakan",
    "/riwayat-order",
    "/pesanan",
    "/pesanan/detail",
    "/pembayaran",
    "/nota",
    "/pelanggan",
    "/jasa",
    "/kata-sandi",
  ],
  washer: [
    "/dashboard",
    "/antrean",
    "/pesanan",
    "/pesanan/detail",
    "/kata-sandi",
  ],
  customer: ["/akun"],
};

export function canAccess(role: UserRole, href: string): boolean {
  const allowed = roleAccess[role];
  if (allowed === "*") return true;
  return allowed.includes(href);
}

/** POS shell paths: customers must not enter. */
export function isPosPath(pathname: string): boolean {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return true;
  }
  const posPrefixes = [
    "/kasir",
    "/reservasi",
    "/booking",
    "/pelacakan",
    "/riwayat-order",
    "/washer",
    "/pengeluaran",
    "/pesanan",
    "/antrean",
    "/pembayaran",
    "/nota",
    "/pelanggan",
    "/jasa",
    "/laporan",
    "/pengguna",
    "/pengaturan",
    "/kata-sandi",
  ];
  return posPrefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}
