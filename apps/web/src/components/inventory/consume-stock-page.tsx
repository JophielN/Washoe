"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Product = {
  id: string;
  name: string;
  sku: string;
  stock_qty: number;
  product_kind?: string;
};

export function ConsumeStockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({
    product_id: "",
    quantity: "1",
    notes: "",
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiFetch<Product[]>("/products").then((rows) =>
      setProducts(rows.filter((p) => p.product_kind === "consumable")),
    );
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const product = await apiFetch<{ name: string; stock_qty: number }>(
        "/inventory/consume",
        {
          method: "POST",
          body: JSON.stringify({
            product_id: form.product_id,
            quantity: Number(form.quantity),
            notes: form.notes || undefined,
          }),
        },
      );
      setMessage(`Pemakaian dicatat. Sisa ${product.name}: ${product.stock_qty}`);
      setForm((f) => ({ ...f, quantity: "1", notes: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencatat pemakaian");
    }
  }

  return (
    <div>
      <PageHeader
        title="Pemakaian bahan"
        description="Kurangi stok bahan habis pakai untuk keperluan internal."
      />
      <form
        onSubmit={onSubmit}
        className="max-w-lg space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm shadow-sm"
      >
        <Field label="Bahan">
          <select
            className={inputClassName}
            required
            value={form.product_id}
            onChange={(e) =>
              setForm((f) => ({ ...f, product_id: e.target.value }))
            }
          >
            <option value="">Pilih bahan</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · stok {p.stock_qty}
              </option>
            ))}
          </select>
        </Field>
        {products.length === 0 ? (
          <p className="text-sm text-washoe-text-muted">
            Belum ada produk bertipe bahan habis pakai. Tandai di menu Produk.
          </p>
        ) : null}
        <Field label="Jumlah dipakai">
          <input
            className={inputClassName}
            type="number"
            min={1}
            required
            value={form.quantity}
            onChange={(e) =>
              setForm((f) => ({ ...f, quantity: e.target.value }))
            }
          />
        </Field>
        <Field label="Catatan">
          <textarea
            className={inputClassName}
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-washoe-success">{message}</p> : null}
        <button className={buttonPrimaryClassName} disabled={products.length === 0}>
          Catat pemakaian
        </button>
      </form>
    </div>
  );
}
