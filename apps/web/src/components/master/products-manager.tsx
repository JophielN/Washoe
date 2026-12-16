"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Category = { id: string; name: string };

type Product = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  sell_price: number;
  cost_price: number;
  stock_qty: number;
  min_stock_qty: number;
  is_active: boolean;
  product_kind?: "sellable" | "consumable";
  category_id: string | null;
  product_categories: Category | null;
};

const emptyForm = {
  category_id: "",
  sku: "",
  barcode: "",
  name: "",
  sell_price: "",
  cost_price: "",
  stock_qty: "0",
  min_stock_qty: "0",
  product_kind: "sellable" as "sellable" | "consumable",
  is_active: true,
};

export function ProductsManager() {
  const [rows, setRows] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [products, cats] = await Promise.all([
        apiFetch<Product[]>("/products"),
        apiFetch<Category[]>("/categories"),
      ]);
      setRows(products);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat produk");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(row: Product) {
    setEditingId(row.id);
    setForm({
      category_id: row.category_id ?? "",
      sku: row.sku,
      barcode: row.barcode ?? "",
      name: row.name,
      sell_price: String(row.sell_price),
      cost_price: String(row.cost_price),
      stock_qty: String(row.stock_qty),
      min_stock_qty: String(row.min_stock_qty),
      product_kind: row.product_kind ?? "sellable",
      is_active: row.is_active,
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      category_id: form.category_id || undefined,
      sku: form.sku,
      barcode: form.barcode || undefined,
      name: form.name,
      sell_price: Number(form.sell_price),
      cost_price: Number(form.cost_price || 0),
      stock_qty: editingId ? undefined : Number(form.stock_qty || 0),
      min_stock_qty: Number(form.min_stock_qty || 0),
      product_kind: form.product_kind,
      is_active: form.is_active,
    };
    try {
      if (editingId) {
        const { stock_qty: _stock, ...updatePayload } = payload;
        await apiFetch(`/products/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(updatePayload),
        });
      } else {
        await apiFetch("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onDeactivate(id: string) {
    if (!confirm("Nonaktifkan produk ini?")) return;
    try {
      await apiFetch(`/products/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menonaktifkan");
    }
  }

  return (
    <div>
      <PageHeader
        title="Produk"
        description="Kelola produk retail: SKU, barcode, harga, dan stok minimum."
      />
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
        >
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah produk" : "Tambah produk"}
          </h2>
          <Field label="Nama">
            <input
              className={inputClassName}
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Field>
          <Field label="SKU">
            <input
              className={inputClassName}
              required
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            />
          </Field>
          <Field label="Barcode">
            <input
              className={inputClassName}
              value={form.barcode}
              onChange={(e) =>
                setForm((f) => ({ ...f, barcode: e.target.value }))
              }
            />
          </Field>
          <Field label="Kategori">
            <select
              className={inputClassName}
              value={form.category_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, category_id: e.target.value }))
              }
            >
              <option value="">Tanpa kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Harga jual">
              <input
                className={inputClassName}
                required
                type="number"
                min={0}
                value={form.sell_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sell_price: e.target.value }))
                }
              />
            </Field>
            <Field label="Harga beli">
              <input
                className={inputClassName}
                type="number"
                min={0}
                value={form.cost_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cost_price: e.target.value }))
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!editingId ? (
              <Field label="Stok awal">
                <input
                  className={inputClassName}
                  type="number"
                  min={0}
                  value={form.stock_qty}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stock_qty: e.target.value }))
                  }
                />
              </Field>
            ) : null}
            <Field label="Min. stok">
              <input
                className={inputClassName}
                type="number"
                min={0}
                value={form.min_stock_qty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, min_stock_qty: e.target.value }))
                }
              />
            </Field>
          </div>
          <Field label="Jenis">
            <select
              className={inputClassName}
              value={form.product_kind}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  product_kind: e.target.value as "sellable" | "consumable",
                }))
              }
            >
              <option value="sellable">Dijual (retail)</option>
              <option value="consumable">Bahan habis pakai</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-washoe-text-secondary">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((f) => ({ ...f, is_active: e.target.checked }))
              }
            />
            Aktif
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-2">
            <button className={buttonPrimaryClassName} disabled={saving}>
              {saving ? "Menyimpan..." : editingId ? "Simpan" : "Tambah"}
            </button>
            {editingId ? (
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={resetForm}
              >
                Batal
              </button>
            ) : null}
          </div>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                <th className="px-4 py-3 font-medium">Produk</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Jenis</th>
                <th className="px-4 py-3 font-medium">Harga</th>
                <th className="px-4 py-3 font-medium">Stok</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={7}>
                    Memuat...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={7}>
                    Belum ada produk.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3">
                      <p className="text-washoe-text">{row.name}</p>
                      <p className="text-xs text-washoe-text-muted">
                        {row.product_categories?.name ?? "Tanpa kategori"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {row.sku}
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {row.product_kind === "consumable"
                        ? "Bahan"
                        : "Retail"}
                    </td>
                    <td className="px-4 py-3">
                      {formatRupiah(Number(row.sell_price))}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          row.stock_qty <= row.min_stock_qty
                            ? "text-washoe-warning"
                            : "text-washoe-text"
                        }
                      >
                        {row.stock_qty}
                      </span>
                      <span className="text-washoe-text-muted">
                        {" "}
                        / min {row.min_stock_qty}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {row.is_active ? "Aktif" : "Nonaktif"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="text-washoe-primary hover:underline"
                          onClick={() => startEdit(row)}
                        >
                          Ubah
                        </button>
                        {row.is_active ? (
                          <button
                            type="button"
                            className="text-red-600 hover:underline"
                            onClick={() => void onDeactivate(row.id)}
                          >
                            Nonaktifkan
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
