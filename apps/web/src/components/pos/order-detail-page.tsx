"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { apiFetch } from "@/lib/api";
import {
  formatRupiah,
  paymentMethodLabel,
  paymentStatusLabel,
  shoeStatusLabel,
  WALK_IN,
} from "@/lib/format";
import {
  downloadThermalNota,
  printBrowserNota,
  printTags,
  type PrintOrder,
} from "@/lib/print";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type OrderDetail = Omit<PrintOrder, "payments"> & {
  id: string;
  discount_amount?: number;
  cancel_reason?: string | null;
  payments?: Array<{
    id: string;
    amount: number;
    method: string;
    paid_at: string;
  }>;
};

type OrderRow = {
  id: string;
  order_number: string;
  total_amount: number;
  payment_status: string;
  customers?: { full_name?: string } | null;
};

export function OrderDetailPage() {
  const ask = useConfirm();
  const { user } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id");
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [recent, setRecent] = useState<OrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");

  async function loadById(orderId: string) {
    try {
      setError(null);
      setOrder(await apiFetch<OrderDetail>(`/orders/${orderId}`));
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Gagal memuat detail");
    }
  }

  async function loadRecent() {
    try {
      setRecent(await apiFetch<OrderRow[]>("/orders"));
    } catch {
      setRecent([]);
    }
  }

  useEffect(() => {
    if (id) {
      void loadById(id);
    } else {
      setOrder(null);
      void loadRecent();
    }
  }, [id]);

  useEffect(() => {
    if (!order || typeof window === "undefined") return;
    if (window.location.hash === "#bayar") {
      document.getElementById("bayar")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [order]);

  async function searchOrder() {
    setError(null);
    try {
      const list = await apiFetch<OrderRow[]>(
        `/orders?search=${encodeURIComponent(search.trim())}`,
      );
      const exact = list.find(
        (row) => row.order_number.toLowerCase() === search.trim().toLowerCase(),
      );
      const found = exact ?? list[0];
      if (!found) {
        setError("Pesanan tidak ditemukan");
        return;
      }
      router.push(`/pesanan/detail?id=${found.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencari");
    }
  }

  async function addPayment() {
    if (!id) return;
    try {
      setOrder(
        await apiFetch<OrderDetail>(`/orders/${id}/payments`, {
          method: "POST",
          body: JSON.stringify({
            amount: Number(amount),
            method,
          }),
        }),
      );
      setAmount("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambah pembayaran",
      );
    }
  }

  async function cancelOrder() {
    if (!id) return;
    const reason = await ask({
      title: "Batalkan pesanan ini?",
      description: "Pesanan yang dibatalkan tidak bisa dibuka kembali.",
      input: { label: "Alasan pembatalan" },
      confirmLabel: "Batalkan pesanan",
      cancelLabel: "Kembali",
      danger: true,
    });
    if (!reason) return;
    try {
      setOrder(
        await apiFetch<OrderDetail>(`/orders/${id}/cancel`, {
          method: "POST",
          body: JSON.stringify({ reason }),
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membatalkan");
    }
  }

  async function finishOrder() {
    if (!id) return;
    const agreed = await ask({
      title: "Selesaikan pesanan ini?",
      description:
        "Pastikan semua sepatu sudah diterima pelanggan. Statusnya berubah menjadi selesai.",
      confirmLabel: "Selesaikan",
    });
    if (agreed === null) return;
    try {
      setError(null);
      setOrder(
        await apiFetch<OrderDetail>(`/orders/${id}/pickup`, {
          method: "POST",
          body: JSON.stringify({ pay_remaining: false }),
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyelesaikan pesanan",
      );
    }
  }

  if (!id) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Detail pesanan"
          description="Cari nomor transaksi atau pilih dari daftar terbaru."
        />
        <div className="flex flex-wrap gap-2 rounded-2xl border border-washoe-border bg-washoe-surface p-4">
          <input
            className={`${inputClassName} max-w-sm`}
            placeholder="WS-2609-0001"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void searchOrder();
              }
            }}
          />
          <button
            type="button"
            className={buttonPrimaryClassName}
            onClick={() => void searchOrder()}
          >
            Buka detail
          </button>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-washoe-border-subtle text-washoe-text-muted">
                <th className="px-4 py-3 font-medium">No. transaksi</th>
                <th className="px-4 py-3 font-medium">Pelanggan</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.slice(0, 20).map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/pesanan/detail?id=${row.id}`}
                      className="text-washoe-primary hover:underline"
                    >
                      {row.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {row.customers?.full_name ?? WALK_IN}
                  </td>
                  <td className="px-4 py-3">
                    {formatRupiah(Number(row.total_amount))}
                  </td>
                  <td className="px-4 py-3">
                    {paymentStatusLabel[row.payment_status] ??
                      row.payment_status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <p className="text-sm text-washoe-text-muted">{error ?? "Memuat..."}</p>
    );
  }

  const remaining = Number(order.total_amount) - Number(order.paid_amount);
  const activeShoes = (order.order_items ?? [])
    .flatMap((item) => item.shoe_items ?? [])
    .filter(
      (shoe) => shoe.status !== "picked_up" && shoe.status !== "cancelled",
    );
  const canFinish =
    user?.role !== "washer" &&
    order.payment_status !== "cancelled" &&
    activeShoes.length > 0 &&
    activeShoes.every((shoe) => shoe.status === "ready");

  return (
    <div className="space-y-6">
      <PageHeader
        title={order.order_number}
        description={order.customers?.full_name ?? WALK_IN}
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => router.push("/pesanan/detail")}
            >
              Cari lain
            </button>
            <button
              type="button"
              className={buttonPrimaryClassName}
              onClick={() => printBrowserNota(order)}
            >
              Cetak nota
            </button>
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => downloadThermalNota(order)}
            >
              Thermal
            </button>
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => printTags(order)}
            >
              Cetak tag
            </button>
            {order.payment_status !== "cancelled" ? (
              <button
                type="button"
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                onClick={() => void cancelOrder()}
              >
                Batalkan
              </button>
            ) : null}
          </div>
        }
      />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {order.payment_status === "cancelled" ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Dibatalkan: {order.cancel_reason || "-"}
        </p>
      ) : null}

      {canFinish ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <div>
            <h2 className="font-semibold text-washoe-text">
              Semua sepatu siap diambil
            </h2>
            <p className="mt-1 text-sm text-washoe-text-secondary">
              {remaining > 0
                ? `Lunasi sisa ${formatRupiah(remaining)} di bawah, lalu selesaikan pesanan.`
                : "Selesaikan setelah sepatu diterima pelanggan."}
            </p>
          </div>
          <button
            type="button"
            className={buttonPrimaryClassName}
            disabled={remaining > 0}
            onClick={() => void finishOrder()}
          >
            Selesaikan pesanan
          </button>
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-washoe-border bg-washoe-surface p-4">
          <p className="text-sm text-washoe-text-muted">Total</p>
          <p className="mt-2 text-xl font-semibold">
            {formatRupiah(Number(order.total_amount))}
          </p>
        </div>
        <div className="rounded-2xl border border-washoe-border bg-washoe-surface p-4">
          <p className="text-sm text-washoe-text-muted">Dibayar</p>
          <p className="mt-2 text-xl font-semibold">
            {formatRupiah(Number(order.paid_amount))}
          </p>
        </div>
        <div className="rounded-2xl border border-washoe-border bg-washoe-surface p-4">
          <p className="text-sm text-washoe-text-muted">Status</p>
          <div className="mt-2">
            <StatusBadge
              label={
                paymentStatusLabel[order.payment_status] ?? order.payment_status
              }
              tone={order.payment_status === "paid" ? "success" : "warning"}
            />
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
        <h2 className="font-semibold text-washoe-text">Item</h2>
        <div className="mt-4 space-y-3">
          {(order.order_items ?? []).map((item, idx) => (
            <div
              key={`${item.description}-${idx}`}
              className="rounded-xl border border-washoe-border-subtle p-3"
            >
              <div className="flex justify-between gap-3">
                <p className="text-sm text-washoe-text">
                  {item.description} × {item.quantity}
                </p>
                <p className="text-sm">
                  {formatRupiah(Number(item.line_total))}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(item.shoe_items ?? []).map((shoe) => (
                  <StatusBadge
                    key={shoe.tag_number}
                    label={`${shoe.tag_number}, ${shoeStatusLabel[shoe.status ?? ""] ?? shoe.status}`}
                    tone="info"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {remaining > 0 && order.payment_status !== "cancelled" ? (
        <section
          id="bayar"
          className="scroll-mt-24 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
        >
          <h2 className="font-semibold text-washoe-text">
            Tambah pembayaran (sisa {formatRupiah(remaining)})
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              className={`${inputClassName} max-w-[160px]`}
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Nominal"
            />
            <MenuSelect
              value={method}
              onValueChange={(next) => setMethod(next)}
              options={[
                { value: "cash", label: "Tunai" },
                { value: "qris", label: "QRIS" },
                { value: "transfer", label: "Transfer" },
                { value: "debit", label: "Debit" },
              ]}
              className="max-w-[160px]"
              aria-label="Metode pembayaran"
            />
            <button
              type="button"
              className={buttonPrimaryClassName}
              onClick={() => void addPayment()}
            >
              Bayar
            </button>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
        <h2 className="font-semibold text-washoe-text">Riwayat pembayaran</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(order.payments ?? []).length === 0 ? (
            <li className="text-washoe-text-muted">Belum ada pembayaran.</li>
          ) : (
            (order.payments ?? []).map((p) => (
              <li key={p.id} className="flex justify-between">
                <span>
                  {paymentMethodLabel[p.method] ?? p.method},{" "}
                  {new Date(p.paid_at).toLocaleString("id-ID")}
                </span>
                <span>{formatRupiah(Number(p.amount))}</span>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
