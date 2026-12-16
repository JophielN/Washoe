"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  formatRupiah,
  paymentStatusLabel,
  shoeStatusLabel,
} from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type TagResult = {
  id: string;
  tag_number: string;
  status: string;
  order_items?: {
    order_id?: string;
    description?: string;
    orders?: {
      id: string;
      order_number: string;
      payment_status: string;
      total_amount: number;
      paid_amount: number;
      customers?: { full_name?: string; phone?: string } | null;
    } | null;
  } | null;
};

export function PickupPage() {
  const [tag, setTag] = useState("");
  const [result, setResult] = useState<TagResult | null>(null);
  const [method, setMethod] = useState("cash");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setError(null);
    setMessage(null);
    try {
      setResult(
        await apiFetch<TagResult>(`/tags/${encodeURIComponent(tag.trim())}`),
      );
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Tag tidak ditemukan");
    }
  }

  async function pickup() {
    const orderId = result?.order_items?.orders?.id;
    if (!orderId) return;
    try {
      await apiFetch(`/orders/${orderId}/pickup`, {
        method: "POST",
        body: JSON.stringify({
          pay_remaining: true,
          payment_method: method,
        }),
      });
      setMessage("Pesanan berhasil diambil & dilunasi bila ada sisa.");
      await search();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal proses pengambilan");
    }
  }

  const order = result?.order_items?.orders;
  const remaining = order
    ? Number(order.total_amount) - Number(order.paid_amount)
    : 0;

  return (
    <div>
      <PageHeader
        title="Pengambilan"
        description="Cari tag angka, lunasi sisa, dan serahkan sepatu."
      />
      <div className="max-w-xl space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
        <Field label="Nomor tag">
          <div className="flex gap-2">
            <input
              className={inputClassName}
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Contoh: 00000001"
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
        {message ? (
          <p className="text-sm text-washoe-success">{message}</p>
        ) : null}
        {result && order ? (
          <div className="space-y-3 rounded-xl border border-washoe-border-subtle p-4">
            <p className="text-lg font-semibold text-washoe-text">
              {result.tag_number}
            </p>
            <p className="text-sm text-washoe-text-secondary">
              {order.order_number}, {order.customers?.full_name ?? "Walk-in"}
            </p>
            <p className="text-sm">
              Status sepatu: {shoeStatusLabel[result.status] ?? result.status}
            </p>
            <p className="text-sm">
              Pembayaran: {paymentStatusLabel[order.payment_status]}, sisa{" "}
              {formatRupiah(remaining)}
            </p>
            {remaining > 0 ? (
              <Field label="Metode pelunasan">
                <MenuSelect
                  value={method}
                  onValueChange={(next) => setMethod(next)}
                  options={[
                    { value: "cash", label: "Tunai" },
                    { value: "qris", label: "QRIS" },
                    { value: "transfer", label: "Transfer" },
                    { value: "debit", label: "Debit" },
                  ]}
                />
              </Field>
            ) : null}
            <button
              type="button"
              className={buttonPrimaryClassName}
              onClick={() => void pickup()}
            >
              Serahkan & selesaikan
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
