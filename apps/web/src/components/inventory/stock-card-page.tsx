"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { buttonGhostClassName } from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type Product = { id: string; name: string; sku: string };
type Movement = {
  id: string;
  movement_type: string;
  quantity: number;
  balance_after: number;
  unit_cost: number | null;
  notes: string | null;
  created_at: string;
  products?: { name?: string; sku?: string } | null;
  suppliers?: { name?: string } | null;
};

export function StockCardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [rows, setRows] = useState<Movement[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiFetch<Product[]>("/products").then(setProducts);
  }, []);

  async function load() {
    setError(null);
    try {
      if (productId) {
        const data = await apiFetch<{ movements: Movement[] }>(
          `/inventory/stock-card?product_id=${productId}`,
        );
        setRows(data.movements);
      } else {
        setRows(await apiFetch<Movement[]>("/inventory/stock-card"));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kartu stok");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <PageHeader
        title="Kartu stok"
        description="Riwayat keluar-masuk barang."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <MenuSelect
          value={productId}
          onValueChange={(next) => setProductId(next)}
          options={[
            { value: "", label: "Semua produk" },
            ...products.map((p) => ({
              value: p.id,
              label: p.name,
              detail: p.sku,
            })),
          ]}
          className="max-w-sm"
          aria-label="Produk"
        />
        <button
          type="button"
          className={buttonGhostClassName}
          onClick={() => void load()}
        >
          Tampilkan
        </button>
      </div>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead>
            <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
              <th className="px-4 py-3 font-medium">Waktu</th>
              <th className="px-4 py-3 font-medium">Produk</th>
              <th className="px-4 py-3 font-medium">Tipe</th>
              <th className="px-4 py-3 font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Saldo</th>
              <th className="px-4 py-3 font-medium">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-washoe-text-muted" colSpan={6}>
                  Belum ada pergerakan stok.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3 text-washoe-text-secondary">
                    {new Date(row.created_at).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3">{row.products?.name ?? "-"}</td>
                  <td className="px-4 py-3">{row.movement_type}</td>
                  <td className="px-4 py-3">{row.quantity}</td>
                  <td className="px-4 py-3">{row.balance_after}</td>
                  <td className="px-4 py-3 text-washoe-text-secondary">
                    {row.notes ||
                      (row.unit_cost != null
                        ? formatRupiah(Number(row.unit_cost))
                        : "-")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
