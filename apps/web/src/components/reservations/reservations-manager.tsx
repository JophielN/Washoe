"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { apiFetch } from "@/lib/api";
import {
  formatDate,
  formatRupiah,
  pickupSlotLabel,
  reservationPaymentLabel,
  reservationStatusLabel,
  whatsappUrl,
} from "@/lib/format";
import { canAccess } from "@/lib/roles";
import { PageHeader } from "@/components/ui/page-header";
import {
  buttonDangerClassName,
  buttonGhostClassName,
  buttonPrimaryClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type Reservation = {
  id: string;
  code: string;
  customer_name: string;
  phone: string;
  area: string | null;
  address: string | null;
  service_name: string;
  service_price: number;
  preferred_date: string | null;
  preferred_slot: string | null;
  shoe_count: number;
  notes: string | null;
  status: string;
  payment_status?: string;
  payment_amount?: number | null;
  created_at: string;
  orders?: { id: string; order_number: string } | null;
};

export function ReservationsManager() {
  const { user } = useAuth();
  const ask = useConfirm();
  const canCashier = !!user && canAccess(user.role, "/kasir");
  const [rows, setRows] = useState<Reservation[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = status ? `?status=${encodeURIComponent(status)}` : "";
      setRows(await apiFetch<Reservation[]>(`/reservations${qs}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat reservasi");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setReservationStatus(id: string, next: string) {
    setError(null);
    try {
      await apiFetch(`/reservations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status");
    }
  }

  async function cancelReservation(row: Reservation) {
    const ok = await ask({
      title: `Batalkan ${row.code}?`,
      description: `Reservasi ${row.customer_name} akan ditutup dan pelanggan melihat statusnya dibatalkan.`,
      confirmLabel: "Batalkan reservasi",
      cancelLabel: "Kembali",
      danger: true,
    });
    if (ok !== null) await setReservationStatus(row.id, "cancelled");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reservasi pickup"
        description="Permintaan jemput dari website. Konfirmasi, jemput sepatunya, lalu proses di kasir."
        action={
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className={buttonGhostClassName}
          >
            Buka website
          </a>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <MenuSelect
          value={status}
          onValueChange={(next) => setStatus(next)}
          options={[
            { value: "", label: "Semua status" },
            ...Object.entries(reservationStatusLabel).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
          className="max-w-[220px]"
          aria-label="Status reservasi"
        />
        <button
          type="button"
          className={buttonGhostClassName}
          onClick={() => void load()}
        >
          Muat ulang
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {loading ? (
        <p className="text-sm text-washoe-text-muted">Memuat...</p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead>
            <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
              <th className="px-4 py-3 font-medium">Kode</th>
              <th className="px-4 py-3 font-medium">Pelanggan</th>
              <th className="px-4 py-3 font-medium">Paket</th>
              <th className="px-4 py-3 font-medium">Bayar</th>
              <th className="px-4 py-3 font-medium">Jemput</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-washoe-border-subtle last:border-0"
              >
                <td className="px-4 py-3 font-medium text-washoe-text">
                  {row.code}
                  <p className="text-xs font-normal text-washoe-text-muted">
                    {new Date(row.created_at).toLocaleString("id-ID")}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p>{row.customer_name}</p>
                  <p className="text-xs text-washoe-text-secondary">
                    {row.phone}
                  </p>
                  <p className="text-xs text-washoe-text-muted">
                    {[row.area, row.address].filter(Boolean).join(", ") || "-"}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p>{row.service_name}</p>
                  <p className="text-xs text-washoe-text-secondary">
                    {row.shoe_count} pasang,{" "}
                    {formatRupiah(Number(row.service_price))}
                  </p>
                  {row.notes ? (
                    <p className="mt-1 text-xs text-washoe-text-muted">
                      {row.notes}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {reservationPaymentLabel[row.payment_status ?? "unpaid"] ??
                      "Belum dibayar"}
                  </p>
                  <p className="text-xs text-washoe-text-secondary">
                    {formatRupiah(
                      Number(
                        row.payment_amount ??
                          Number(row.service_price) * row.shoe_count,
                      ),
                    )}
                  </p>
                </td>
                <td className="px-4 py-3 text-washoe-text-secondary">
                  {row.preferred_date
                    ? formatDate(row.preferred_date)
                    : "Fleksibel"}
                  <br />
                  <span className="text-xs">
                    {row.preferred_slot
                      ? (pickupSlotLabel[row.preferred_slot] ??
                        row.preferred_slot)
                      : null}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {reservationStatusLabel[row.status] ?? "Diproses"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {row.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          className={buttonPrimaryClassName}
                          onClick={() =>
                            void setReservationStatus(row.id, "confirmed")
                          }
                        >
                          Konfirmasi
                        </button>
                        <button
                          type="button"
                          className={buttonDangerClassName}
                          onClick={() => void cancelReservation(row)}
                        >
                          Batalkan
                        </button>
                      </>
                    ) : null}
                    {row.status === "confirmed" ? (
                      <button
                        type="button"
                        className={buttonGhostClassName}
                        onClick={() =>
                          void setReservationStatus(row.id, "picked_up")
                        }
                      >
                        Sudah dijemput
                      </button>
                    ) : null}
                    {row.orders ? (
                      <Link
                        href={`/pesanan/detail?id=${row.orders.id}`}
                        className={buttonGhostClassName}
                      >
                        {row.orders.order_number}
                      </Link>
                    ) : row.status === "picked_up" ? (
                      canCashier ? (
                        <Link
                          href={`/kasir?reservasi=${row.id}`}
                          className={buttonPrimaryClassName}
                        >
                          Proses ke kasir
                        </Link>
                      ) : (
                        <span className="self-center text-washoe-text-secondary">
                          Menunggu kasir
                        </span>
                      )
                    ) : null}
                    <a
                      className={buttonGhostClassName}
                      href={whatsappUrl(row.phone)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-washoe-text-muted"
                >
                  Belum ada reservasi.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
