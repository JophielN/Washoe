"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountHeader } from "@/components/account/account-header";
import { OrderHistoryList } from "@/components/tracking/order-history-list";
import { apiFetch } from "@/lib/api";
import type { OrderHistory } from "@/lib/tracking";

export default function OrderHistoryPage() {
  const [history, setHistory] = useState<OrderHistory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OrderHistory>("/customer/history")
      .then(setHistory)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="min-h-screen bg-washoe-warm-bg">
      <AccountHeader title="Riwayat order">
        Pilih order untuk melihat detail dan melacak sepatumu.
      </AccountHeader>
      <main className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 pb-16 sm:px-6">
        {error ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </p>
        ) : history ? (
          <OrderHistoryList
            history={history}
            empty={
              <>
                Belum ada order.{" "}
                <Link
                  href="/#reservasi"
                  className="font-semibold text-washoe-primary hover:underline"
                >
                  Buat reservasi pertama
                </Link>
              </>
            }
          />
        ) : (
          <p className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 text-sm text-washoe-text-secondary">
            Memuat riwayat...
          </p>
        )}
      </main>
    </div>
  );
}
