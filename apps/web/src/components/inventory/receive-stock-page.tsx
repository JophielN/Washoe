"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  cardClassName,
  inputClassName,
} from "@/components/ui/form";

type Product = { id: string; name: string; sku: string; stock_qty: number };
type Supplier = { id: string; name: string; is_active: boolean };

type Line = {
  key: string;
  product_id: string;
  quantity: string;
  unit_cost: string;
};

function newLine(): Line {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    product_id: "",
    quantity: "1",
    unit_cost: "",
  };
}

export function ReceiveStockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const [p, s] = await Promise.all([
        apiFetch<Product[]>("/products"),
        apiFetch<Supplier[]>("/suppliers?active=true"),
      ]);
      setProducts(p);
      setSuppliers(s.filter((x) => x.is_active));
    })();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const valid = lines.filter((l) => l.product_id && Number(l.quantity) > 0);
    if (valid.length === 0) {
      setError("Tambahkan minimal satu baris produk.");
      return;
    }
    setSaving(true);
    try {
      const results: string[] = [];
      for (const line of valid) {
        const product = await apiFetch<{ name: string; stock_qty: number }>(
          "/inventory/receive",
          {
            method: "POST",
            body: JSON.stringify({
              product_id: line.product_id,
              supplier_id: supplierId || undefined,
              quantity: Number(line.quantity),
              unit_cost: line.unit_cost ? Number(line.unit_cost) : undefined,
              notes: notes || undefined,
            }),
          },
        );
        results.push(`${product.name} → stok ${product.stock_qty}`);
      }
      setMessage(`Berhasil: ${results.join("; ")}`);
      setLines([newLine()]);
      setNotes("");
      const refreshed = await apiFetch<Product[]>("/products");
      setProducts(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerima barang");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Barang masuk"
        description="Tambah stok dari pemasok (bisa beberapa baris sekaligus)."
      />
      <form onSubmit={onSubmit} className={`${cardClassName} max-w-3xl space-y-4`}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Pemasok">
            <select
              className={inputClassName}
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">Opsional</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Catatan">
            <input
              className={inputClassName}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-washoe-text">Baris barang</h2>
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => setLines((prev) => [...prev, newLine()])}
            >
              + Baris
            </button>
          </div>
          {lines.map((line, index) => (
            <div
              key={line.key}
              className="grid gap-2 rounded-xl border border-washoe-border bg-washoe-bg p-3 md:grid-cols-[1.4fr_100px_120px_auto]"
            >
              <select
                className={inputClassName}
                required
                value={line.product_id}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === index ? { ...l, product_id: e.target.value } : l,
                    ),
                  )
                }
              >
                <option value="">Pilih produk</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) · stok {p.stock_qty}
                  </option>
                ))}
              </select>
              <input
                className={inputClassName}
                type="number"
                min={1}
                required
                placeholder="Qty"
                value={line.quantity}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === index ? { ...l, quantity: e.target.value } : l,
                    ),
                  )
                }
              />
              <input
                className={inputClassName}
                type="number"
                min={0}
                placeholder="Harga"
                value={line.unit_cost}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === index ? { ...l, unit_cost: e.target.value } : l,
                    ),
                  )
                }
              />
              <button
                type="button"
                className="text-sm text-red-600 hover:underline disabled:opacity-40"
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((prev) => prev.filter((_, i) => i !== index))
                }
              >
                Hapus
              </button>
            </div>
          ))}
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-washoe-success">{message}</p> : null}
        <button className={buttonPrimaryClassName} disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan barang masuk"}
        </button>
      </form>
    </div>
  );
}
