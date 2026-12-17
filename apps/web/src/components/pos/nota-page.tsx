"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  downloadThermalNota,
  printBrowserNota,
  printTags,
  type PrintOrder,
} from "@/lib/print";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

export function NotaPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<(PrintOrder & { id: string }) | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setError(null);
    try {
      const list = await apiFetch<Array<PrintOrder & { id: string }>>(
        `/orders?search=${encodeURIComponent(orderNumber.trim())}`,
      );
      const found = list.find(
        (row) =>
          row.order_number.toLowerCase() === orderNumber.trim().toLowerCase(),
      );
      if (!found) {
        setOrder(null);
        setError("Nota tidak ditemukan");
        return;
      }
      setOrder(await apiFetch(`/orders/${found.id}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencari nota");
    }
  }

  return (
    <div>
      <PageHeader
        title="Nota & tag"
        description="Cetak ulang nota (browser/thermal) dan tag angka."
      />
      <div className="max-w-xl space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
        <Field label="Nomor transaksi">
          <div className="flex gap-2">
            <input
              className={inputClassName}
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="WS-2609-0001"
            />
            <button
              type="button"
              className={buttonPrimaryClassName}
              onClick={() => void search()}
            >
              Cari
            </button>
          </div>
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {order ? (
          <div className="space-y-3">
            <p className="text-washoe-text">
              Ditemukan: <strong>{order.order_number}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonPrimaryClassName}
                onClick={() => printBrowserNota(order)}
              >
                Cetak browser
              </button>
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => downloadThermalNota(order)}
              >
                Unduh thermal
              </button>
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => printTags(order)}
              >
                Cetak tag
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
