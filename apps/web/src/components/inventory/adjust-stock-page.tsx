"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type Product = { id: string; name: string; sku: string; stock_qty: number };

export function AdjustStockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({
    product_id: "",
    quantity: "",
    notes: "",
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiFetch<Product[]>("/products").then(setProducts);
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const product = await apiFetch<{ name: string; stock_qty: number }>(
        "/inventory/adjust",
        {
          method: "POST",
          body: JSON.stringify({
            product_id: form.product_id,
            quantity: Number(form.quantity),
            notes: form.notes || undefined,
          }),
        },
      );
      setMessage(
        `Stok ${product.name} kini ${product.stock_qty}. Gunakan angka negatif untuk pengurangan.`,
      );
      setForm((f) => ({ ...f, quantity: "", notes: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyesuaikan stok");
    }
  }

  return (
    <div>
      <PageHeader
        title="Penyesuaian stok"
        description="Koreksi stok rusak/hilang. Isi positif untuk tambah, negatif untuk kurangi."
      />
      <form
        onSubmit={onSubmit}
        className="max-w-lg space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm shadow-sm"
      >
        <Field label="Produk">
          <MenuSelect
            value={form.product_id}
            onValueChange={(next) =>
              setForm((f) => ({ ...f, product_id: next }))
            }
            options={products.map((p) => ({
              value: p.id,
              label: p.name,
              detail: `stok ${p.stock_qty}`,
            }))}
            required
            placeholder="Pilih produk"
          />
        </Field>
        <Field label="Selisih qty">
          <input
            className={inputClassName}
            required
            type="number"
            value={form.quantity}
            onChange={(e) =>
              setForm((f) => ({ ...f, quantity: e.target.value }))
            }
            placeholder="contoh: -2 atau 3"
          />
        </Field>
        <Field label="Alasan">
          <textarea
            className={inputClassName}
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? (
          <p className="text-sm text-washoe-success">{message}</p>
        ) : null}
        <button className={buttonPrimaryClassName}>Simpan penyesuaian</button>
      </form>
    </div>
  );
}
