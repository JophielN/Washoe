"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Product = { id: string; name: string; sku: string; stock_qty: number };
type Opname = {
  id: string;
  note: string | null;
  status: string;
  created_at: string;
  stock_opname_lines?: Array<{
    system_qty: number;
    physical_qty: number;
    difference: number;
    products?: { name?: string; sku?: string } | null;
  }>;
};

export function OpnamePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<Opname[]>([]);
  const [note, setNote] = useState("");
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const [p, h] = await Promise.all([
      apiFetch<Product[]>("/products"),
      apiFetch<Opname[]>("/inventory/opname"),
    ]);
    setProducts(p);
    setHistory(h);
    const initial: Record<string, string> = {};
    for (const row of p) initial[row.id] = String(row.stock_qty);
    setCounts(initial);
  }

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : "Gagal memuat"),
    );
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/inventory/opname", {
        method: "POST",
        body: JSON.stringify({
          note: note || undefined,
          lines: products.map((p) => ({
            product_id: p.id,
            physical_qty: Number(counts[p.id] ?? p.stock_qty),
          })),
        }),
      });
      setMessage("Stock opname berhasil diposting.");
      setNote("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal posting opname");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock opname"
        description="Bandingkan stok sistem vs fisik, lalu posting selisihnya."
      />

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
      >
        <Field label="Catatan">
          <input
            className={inputClassName}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Opname mingguan"
          />
        </Field>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                <th className="px-3 py-2 font-medium">Produk</th>
                <th className="px-3 py-2 font-medium">Sistem</th>
                <th className="px-3 py-2 font-medium">Fisik</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-washoe-border-subtle">
                  <td className="px-3 py-2 text-washoe-text">
                    {p.name}
                    <div className="text-xs text-washoe-text-muted">{p.sku}</div>
                  </td>
                  <td className="px-3 py-2">{p.stock_qty}</td>
                  <td className="px-3 py-2">
                    <input
                      className={`${inputClassName} max-w-[120px]`}
                      type="number"
                      min={0}
                      value={counts[p.id] ?? "0"}
                      onChange={(e) =>
                        setCounts((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-washoe-success">{message}</p> : null}
        <button className={buttonPrimaryClassName} disabled={products.length === 0}>
          Posting opname
        </button>
      </form>

      <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-washoe-text">Riwayat</h2>
          <button type="button" className={buttonGhostClassName} onClick={() => void load()}>
            Refresh
          </button>
        </div>
        <div className="space-y-3">
          {history.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-washoe-border-subtle p-3 text-sm"
            >
              <p className="text-washoe-text">
                {new Date(row.created_at).toLocaleString("id-ID")} · {row.status}
              </p>
              <p className="text-washoe-text-muted">{row.note || "-"}</p>
              <p className="text-washoe-text-secondary">
                {(row.stock_opname_lines ?? []).length} baris produk
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
