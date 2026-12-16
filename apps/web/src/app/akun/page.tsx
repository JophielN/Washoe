"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";
import { apiFetch } from "@/lib/api";
import { formatRupiah, shoeStatusLabel } from "@/lib/format";
import { signOut as clearSession } from "@/lib/auth";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
} from "@/components/ui/form";

type ShoeTag = { tag_number: string; status: string };

type CustomerMe = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  phone: string | null;
  customerId: string | null;
  reservations: Array<{
    id: string;
    code: string;
    service_name: string;
    service_price: number;
    shoe_count: number;
    status: string;
    payment_status?: string | null;
    payment_amount?: number | null;
    preferred_date?: string | null;
    preferred_slot?: string | null;
    area?: string | null;
    created_at: string;
  }>;
  orders: Array<{
    id: string;
    order_number: string;
    total_amount: number;
    payment_status: string;
    created_at: string;
    order_items?: Array<{
      shoe_items?: ShoeTag[] | null;
    } | null> | null;
  }>;
};

const accountCardClassName =
  "rounded-3xl border border-washoe-border bg-white p-6 shadow-md shadow-black/10";

export default function CustomerAccountPage() {
  const [data, setData] = useState<CustomerMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await apiFetch<CustomerMe>("/customer/me"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat akun");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const shoeTags = useMemo(() => {
    if (!data?.orders?.length) return [] as ShoeTag[];
    const tags: ShoeTag[] = [];
    for (const order of data.orders) {
      for (const item of order.order_items ?? []) {
        for (const shoe of item?.shoe_items ?? []) {
          if (shoe?.tag_number) tags.push(shoe);
        }
      }
    }
    return tags;
  }, [data]);

  async function signOut() {
    clearSession("/");
  }

  return (
    <div className="min-h-screen bg-washoe-warm-bg">
      <div className="bg-gradient-to-b from-washoe-hero-from via-washoe-hero-mid to-washoe-hero-to px-6 pb-24 pt-10 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <BrandMark href="/" size="md" tone="inverse" />
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/#reservasi"
              className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10"
            >
              Reservasi
            </Link>
            <Link
              href="/lacak"
              className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10"
            >
              Lacak
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg px-3 py-2 text-white/80 hover:bg-white/10"
            >
              Keluar
            </button>
          </nav>
        </div>
        <div className="mx-auto mt-10 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-washoe-accent">
            Akun pelanggan
          </p>
          <h1 className="font-display mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            {loading ? "Memuat..." : (data?.fullName ?? "Halo")}
          </h1>
          <p className="mt-2 text-sm text-white/70">
            {data?.email}
            {data?.phone ? ` · ${data.phone}` : null}
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-12 max-w-3xl space-y-4 px-6 pb-16">
        {error ? (
          <div className={accountCardClassName}>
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

        {data ? (
          <>
            <section className={accountCardClassName}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-washoe-text">
                    Aksi cepat
                  </h2>
                  <p className="mt-1 text-sm text-washoe-text-secondary">
                    Reservasi pick-up atau lacak status sepatu.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/#reservasi" className={buttonPrimaryClassName}>
                    Buat reservasi
                  </Link>
                  <Link
                    href="/lacak"
                    className={`${buttonGhostClassName} border-washoe-primary/30 text-washoe-primary`}
                  >
                    Lacak status
                  </Link>
                </div>
              </div>
            </section>

            <section className={accountCardClassName}>
              <h2 className="font-display text-xl font-bold text-washoe-text">
                Tag untuk lacak
              </h2>
              <p className="mt-1 text-sm text-washoe-text-secondary">
                Pakai nomor tag sepatu di halaman Lacak. Kalau belum ada tag,
                bisa lacak dengan nomor HP.
              </p>

              {data.phone ? (
                <p className="mt-4 rounded-xl border border-washoe-border bg-washoe-warm-bg px-3 py-2.5 text-sm text-washoe-text">
                  No. HP akun:{" "}
                  <span className="font-semibold tracking-wide">
                    {data.phone}
                  </span>
                </p>
              ) : null}

              {shoeTags.length === 0 ? (
                <p className="mt-3 text-sm text-washoe-text-secondary">
                  Belum ada tag sepatu. Tag muncul setelah pesanan diproses di
                  toko (bukan saat reservasi online saja).
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {shoeTags.map((shoe) => (
                    <li
                      key={shoe.tag_number}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-washoe-border bg-washoe-warm-bg px-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-washoe-text-muted">
                          Tag
                        </p>
                        <p className="font-display text-xl font-bold tracking-wide text-washoe-text">
                          {shoe.tag_number}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-washoe-text">
                          {shoeStatusLabel[shoe.status] ?? shoe.status}
                        </p>
                        <Link
                          href="/lacak"
                          className="text-xs font-semibold text-washoe-primary hover:underline"
                        >
                          Lacak →
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={accountCardClassName}>
              <h2 className="font-display text-xl font-bold text-washoe-text">
                Reservasi saya
              </h2>
              {data.reservations.length === 0 ? (
                <p className="mt-3 text-sm text-washoe-text-secondary">
                  Belum ada reservasi.{" "}
                  <Link
                    href="/#reservasi"
                    className="font-semibold text-washoe-primary hover:underline"
                  >
                    Buat sekarang
                  </Link>
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.reservations.map((row) => (
                    <li
                      key={row.id}
                      className="rounded-2xl border border-washoe-border bg-washoe-warm-bg px-4 py-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-washoe-text">
                            {row.code}
                          </p>
                          <p className="mt-1 text-sm text-washoe-text-secondary">
                            {row.service_name} · {row.shoe_count} pasang
                            {row.area ? ` · ${row.area}` : null}
                          </p>
                        </div>
                        <div className="text-right text-xs text-washoe-text-muted">
                          <p className="uppercase tracking-wide">{row.status}</p>
                          <p className="mt-1">
                            {row.payment_status
                              ? `Bayar: ${row.payment_status}`
                              : null}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 text-sm font-medium text-washoe-text">
                        {formatRupiah(
                          Number(row.payment_amount ?? row.service_price),
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {data.orders.length > 0 ? (
              <section className={accountCardClassName}>
                <h2 className="font-display text-xl font-bold text-washoe-text">
                  Pesanan toko
                </h2>
                <ul className="mt-4 space-y-3">
                  {data.orders.map((order) => {
                    const tags = (order.order_items ?? []).flatMap(
                      (item) => item?.shoe_items ?? [],
                    );
                    return (
                      <li
                        key={order.id}
                        className="rounded-2xl border border-washoe-border bg-washoe-warm-bg px-4 py-3"
                      >
                        <div className="flex justify-between gap-3">
                          <p className="font-semibold text-washoe-text">
                            {order.order_number}
                          </p>
                          <p className="text-sm text-washoe-text-secondary">
                            {formatRupiah(Number(order.total_amount))}
                          </p>
                        </div>
                        <p className="mt-1 text-xs text-washoe-text-muted">
                          {order.payment_status} ·{" "}
                          {new Date(order.created_at).toLocaleDateString(
                            "id-ID",
                          )}
                        </p>
                        {tags.length > 0 ? (
                          <p className="mt-2 text-sm text-washoe-text">
                            Tag:{" "}
                            <span className="font-semibold tracking-wide">
                              {tags.map((t) => t.tag_number).join(", ")}
                            </span>
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
