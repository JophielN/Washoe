"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountHeader } from "@/components/account/account-header";
import { AddressCard } from "@/components/account/address-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiFetch } from "@/lib/api";
import { shoeStatusLabel } from "@/lib/format";
import {
  orderDetailHref,
  shoeName,
  stageGroup,
  type OrderHistory,
} from "@/lib/tracking";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
} from "@/components/ui/form";

type CustomerMe = {
  email: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  area: string | null;
};

const cardClassName =
  "rounded-3xl border border-washoe-border bg-white p-6 shadow-md shadow-black/10";

export default function CustomerAccountPage() {
  const [me, setMe] = useState<CustomerMe | null>(null);
  const [history, setHistory] = useState<OrderHistory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<CustomerMe>("/customer/me"),
      apiFetch<OrderHistory>("/customer/history"),
    ])
      .then(([profile, orders]) => {
        setMe(profile);
        setHistory(orders);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const activeShoes = (history?.orders ?? []).flatMap((order) =>
    order.shoes
      .filter((shoe) => stageGroup(shoe.status) === "berjalan")
      .map((shoe) => ({ ...shoe, order_number: order.order_number })),
  );
  const total =
    (history?.orders.length ?? 0) + (history?.reservations.length ?? 0);

  return (
    <div className="min-h-screen bg-washoe-warm-bg">
      <AccountHeader title={me?.fullName ?? (error ? "Akun" : "Memuat...")}>
        {me ? [me.email, me.phone].filter(Boolean).join(", ") : null}
      </AccountHeader>

      <main className="relative z-10 mx-auto -mt-12 max-w-4xl space-y-4 px-4 pb-16 sm:px-6">
        {error ? (
          <div className={cardClassName}>
            <p className="text-sm text-red-600">{error}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/akun/masuk" className={buttonPrimaryClassName}>
                Masuk lagi
              </Link>
              <Link href="/" className={buttonGhostClassName}>
                Beranda
              </Link>
            </div>
          </div>
        ) : null}

        {me && history ? (
          <>
            <section className={cardClassName}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-washoe-text">
                    Sepatu yang sedang diproses
                  </h2>
                  <p className="mt-1 text-sm text-washoe-text-secondary">
                    Pilih sepatu untuk melacak perjalanannya.
                  </p>
                </div>
                <Link href="/#reservasi" className={buttonPrimaryClassName}>
                  Buat reservasi
                </Link>
              </div>
              {activeShoes.length === 0 ? (
                <p className="mt-4 text-sm text-washoe-text-secondary">
                  Belum ada sepatu di toko. Nomor tag muncul setelah sepatumu
                  sampai di toko.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {activeShoes.map((shoe) => (
                    <li key={shoe.id}>
                      <Link
                        href={orderDetailHref(
                          shoe.order_number,
                          shoe.tag_number,
                        )}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-washoe-border bg-washoe-warm-bg px-4 py-3 transition hover:border-washoe-primary"
                      >
                        <span>
                          <span className="block text-lg font-bold tracking-wide tabular-nums text-washoe-text">
                            {shoe.tag_number}
                          </span>
                          <span className="text-sm text-washoe-text-secondary">
                            {shoeName(shoe)}, {shoe.service_name}
                          </span>
                        </span>
                        <StatusBadge
                          label={shoeStatusLabel[shoe.status] ?? "Diproses"}
                          tone={shoe.status === "ready" ? "success" : "info"}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={cardClassName}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-washoe-text">
                    Riwayat order
                  </h2>
                  <p className="mt-1 text-sm text-washoe-text-secondary">
                    {total
                      ? `${total} reservasi dan pesanan tercatat.`
                      : "Belum ada order."}
                  </p>
                </div>
                <Link href="/akun/riwayat" className={buttonGhostClassName}>
                  Lihat riwayat
                </Link>
              </div>
            </section>

            <AddressCard
              initial={{ address: me.address, area: me.area }}
              className={cardClassName}
            />
          </>
        ) : null}
      </main>
    </div>
  );
}
