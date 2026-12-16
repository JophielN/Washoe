/**
 * Feature flags — set false to hide/disable modules without deleting code.
 */
export const FEATURES = {
  /** Warehouse / stock ops (barang masuk, kartu stok, opname, pemasok, dll.) */
  wms: false,
} as const;

export function isWmsPath(pathname: string): boolean {
  return (
    pathname === "/pemasok" ||
    pathname.startsWith("/pemasok/") ||
    pathname === "/inventori" ||
    pathname.startsWith("/inventori/")
  );
}
