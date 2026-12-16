"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiFetch } from "@/lib/api";
import { FEATURES } from "@/lib/features";
import {
  formatRupiah,
  greetingForHour,
  paymentStatusLabel,
} from "@/lib/format";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Summary = {
  omzetHariIni: number;
  transaksiHariIni: number;
  pesananBerjalan: number;
  sepatuDiproses: number;
  siapDiambil: number;
  stokMenipis: number;
  workProgress: Array<{
    label: string;
    count: number;
    tone: "neutral" | "info" | "primary" | "success";
  }>;
  weeklySales: Array<{ day: string; amount: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    total_amount: number;
    payment_status: string;
    customers?: { full_name?: string } | null;
    order_items?: Array<{
      item_type: string;
      quantity: number;
      shoe_items?: Array<{ status: string }>;
    }>;
  }>;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setData(await apiFetch<Summary>("/dashboard/summary"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat dashboard");
      }
    })();
  }, []);

  const name = user?.fullName?.split(" ")[0] ?? "tim";

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-washoe-text">
            {greetingForHour()}, {name}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-washoe-text-secondary">
            Ringkasan operasional Washoe hari ini dari data live.
          </p>
        </div>
        <Link
          href="/kasir"
          className="inline-flex items-center gap-2 rounded-xl bg-washoe-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-washoe-primary-hover"
        >
          <Plus className="size-4" strokeWidth={2.25} />
          Transaksi baru
        </Link>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <section
        className={`grid gap-4 md:grid-cols-2 ${FEATURES.wms ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}
      >
        <StatCard
          label="Omzet hari ini"
          value={formatRupiah(data?.omzetHariIni ?? 0)}
          hint={`${data?.transaksiHariIni ?? 0} transaksi`}
        />
        <StatCard
          label="Pesanan berjalan"
          value={String(data?.pesananBerjalan ?? 0)}
          hint={`${data?.sepatuDiproses ?? 0} pasang diproses`}
        />
        <StatCard
          label="Siap diambil"
          value={String(data?.siapDiambil ?? 0)}
          hint="Status ready"
        />
        {FEATURES.wms ? (
          <StatCard
            label="Stok menipis"
            value={String(data?.stokMenipis ?? 0)}
            hint="Di bawah minimum"
          />
        ) : null}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <h2 className="text-base font-semibold text-washoe-text">
            Penjualan minggu ini
          </h2>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weeklySales ?? []} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />
                <YAxis hide />
                <Tooltip
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                  }}
                  formatter={(value) => [
                    formatRupiah(Number(value ?? 0)),
                    "Omzet",
                  ]}
                />
                <Bar dataKey="amount" fill="#0b2545" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm">
          <h2 className="text-base font-semibold text-washoe-text">
            Pengerjaan hari ini
          </h2>
          <ul className="mt-6 space-y-4">
            {(data?.workProgress ?? []).map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between border-b border-washoe-border-subtle pb-4 last:border-0"
              >
                <StatusBadge label={item.label} tone={item.tone} />
                <p className="text-sm text-washoe-text">
                  {item.count}{" "}
                  <span className="text-washoe-text-muted">pasang</span>
                </p>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <article className="rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
        <div className="flex items-center justify-between px-5 py-5">
          <h2 className="text-base font-semibold text-washoe-text">Pesanan terbaru</h2>
          <Link href="/pesanan" className="text-sm text-washoe-primary">
            Lihat semua
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-y border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                <th className="px-5 py-3 font-medium">No. transaksi</th>
                <th className="px-5 py-3 font-medium">Pelanggan</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Pembayaran</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentOrders ?? []).map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/pesanan/detail?id=${order.id}`}
                      className="text-washoe-primary"
                    >
                      {order.order_number}
                    </Link>
                  </td>
                  <td className="px-5 py-4">
                    {order.customers?.full_name ?? "Walk-in"}
                  </td>
                  <td className="px-5 py-4">
                    {formatRupiah(Number(order.total_amount))}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge
                      label={
                        paymentStatusLabel[order.payment_status] ??
                        order.payment_status
                      }
                      tone={
                        order.payment_status === "paid" ? "success" : "warning"
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
