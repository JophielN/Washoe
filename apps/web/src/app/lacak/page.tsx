"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search, Tag, Phone, X } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { StatusTimeline } from "@/components/booking/status-timeline";
import { publicApiFetch } from "@/lib/api";
import { formatRupiah, shoeStatusLabel } from "@/lib/format";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type TrackResponse =
  | {
      type: "tag";
      shoe: {
        tag_number: string;
        status: string;
        brand?: string | null;
        color?: string | null;
        order_items?: {
          description?: string;
          orders?: {
            order_number?: string;
            payment_status?: string;
            total_amount?: number;
            customers?: { full_name?: string } | null;
          } | null;
        } | null;
      };
    }
  | {
      type: "phone";
      customer: { full_name: string; phone: string };
      orders: Array<{
        order_number: string;
        payment_status: string;
        total_amount: number;
        created_at: string;
        order_items?: Array<{
          description?: string;
          shoe_items?: Array<{ tag_number: string; status: string }>;
        }>;
      }>;
    };

const POLL_MS = 25_000;

function looksLikePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return /^0\d{9,14}$/.test(digits) || /^62\d{8,13}$/.test(digits);
}

function BackBar() {
  return (
    <div className="mb-8 flex items-center justify-between gap-3">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/15"
      >
        <ArrowLeft className="size-4" />
        Kembali
      </Link>
      <Link
        href="/#reservasi"
        className="text-sm font-medium text-washoe-accent hover:underline"
      >
        Buat reservasi
      </Link>
    </div>
  );
}

function ErrorPopup({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lacak-error-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-washoe-border bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              id="lacak-error-title"
              className="font-display text-lg font-bold text-washoe-text"
            >
              Tidak ditemukan
            </p>
            <p className="mt-2 text-sm leading-relaxed text-washoe-text-secondary">
              {message}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="rounded-lg p-1.5 text-washoe-text-muted hover:bg-washoe-neutral-bg"
          >
            <X className="size-4" />
          </button>
        </div>
        <button
          type="button"
          className={`${buttonPrimaryClassName} mt-5 w-full`}
          onClick={onClose}
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}

function statusFingerprint(data: TrackResponse): string {
  if (data.type === "tag") return `${data.shoe.tag_number}:${data.shoe.status}`;
  return data.orders
    .flatMap((o) =>
      (o.order_items ?? []).flatMap((item) =>
        (item.shoe_items ?? []).map((s) => `${s.tag_number}:${s.status}`),
      ),
    )
    .join("|");
}

export default function TrackingPage() {
  const [mode, setMode] = useState<"tag" | "phone">("phone");
  const [value, setValue] = useState("");
  const [result, setResult] = useState<TrackResponse | null>(null);
  const [popupError, setPopupError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedBanner, setUpdatedBanner] = useState(false);
  const [pollQuery, setPollQuery] = useState<string | null>(null);
  const lastFp = useRef<string | null>(null);

  useEffect(() => {
    publicApiFetch<{ tracking_enabled?: boolean }>("/settings")
      .then((s) => setEnabled(s.tracking_enabled !== false))
      .catch(() => setEnabled(true));
  }, []);

  useEffect(() => {
    if (!pollQuery) return;
    const id = window.setInterval(() => {
      void (async () => {
        try {
          const next = await publicApiFetch<TrackResponse>(
            `/track?${pollQuery}`,
          );
          const fp = statusFingerprint(next);
          if (lastFp.current && lastFp.current !== fp) {
            setUpdatedBanner(true);
            window.setTimeout(() => setUpdatedBanner(false), 2800);
          }
          lastFp.current = fp;
          setResult(next);
        } catch {
          // keep last good result
        }
      })();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [pollQuery]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPopupError(null);
    setResult(null);
    setUpdatedBanner(false);
    setPollQuery(null);
    setLoading(true);

    let activeMode = mode;
    const trimmed = value.trim();
    if (mode === "tag" && looksLikePhone(trimmed)) {
      activeMode = "phone";
      setMode("phone");
    }

    try {
      const qs =
        activeMode === "tag"
          ? `tag=${encodeURIComponent(trimmed)}`
          : `phone=${encodeURIComponent(trimmed)}`;
      const data = await publicApiFetch<TrackResponse>(`/track?${qs}`);
      lastFp.current = statusFingerprint(data);
      setResult(data);
      setPollQuery(qs);
    } catch (err) {
      lastFp.current = null;
      const raw =
        err instanceof Error ? err.message : "Data tidak ditemukan";
      if (activeMode === "tag") {
        setPopupError(
          `${raw}. Nomor tag biasanya seperti 00000001 (dari toko). Kalau yang Anda punya nomor HP, pilih tab No. HP.`,
        );
      } else {
        setPopupError(
          `${raw}. Pastikan nomor HP sama dengan yang dipakai saat reservasi / di kasir.`,
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (enabled === false) {
    return (
      <div className="min-h-screen bg-washoe-warm-bg">
        <div className="bg-gradient-to-b from-washoe-hero-from via-washoe-hero-mid to-washoe-hero-to px-6 pb-16 pt-10 text-white">
          <div className="mx-auto max-w-lg">
            <BackBar />
            <BrandMark href="/" size="md" tone="inverse" />
            <h1 className="font-display mt-5 text-3xl font-bold">
              Pelacakan nonaktif
            </h1>
            <p className="mt-2 text-sm text-white/70">
              Fitur lacak status sedang dimatikan oleh toko.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-washoe-warm-bg">
      {popupError ? (
        <ErrorPopup message={popupError} onClose={() => setPopupError(null)} />
      ) : null}

      <div className="relative overflow-hidden bg-gradient-to-b from-washoe-hero-from via-washoe-hero-mid to-washoe-hero-to px-6 pb-20 pt-10 text-white">
        <div className="pointer-events-none absolute -right-8 top-8 h-44 w-44 opacity-40 md:right-10 md:h-56 md:w-56">
          <Image
            src="/assets/customer/illus-sneaker-2.jpg"
            alt=""
            fill
            className="object-contain"
            sizes="224px"
          />
        </div>
        <div className="relative mx-auto max-w-lg">
          <BackBar />
          <BrandMark href="/" size="md" tone="inverse" />
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-washoe-accent">
            Cuci Sepatu Malang · @washoe.idn
          </p>
          <h1 className="font-display mt-4 text-3xl font-bold tracking-tight md:text-4xl">
            Lacak status sepatu
          </h1>
          <p className="mt-3 max-w-sm text-sm text-white/70">
            Pakai nomor HP akun, atau nomor tag sepatu dari toko (bukan kode
            RSV).
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-10 max-w-lg space-y-4 px-6 pb-16">
        {updatedBanner ? (
          <p className="rounded-xl border border-washoe-accent/40 bg-washoe-accent/15 px-3 py-2 text-center text-sm font-medium text-washoe-primary">
            Status diperbarui
          </p>
        ) : null}

        <section className="rounded-2xl border border-washoe-warm-border bg-washoe-warm-surface p-5 shadow-sm">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-washoe-warm-bg p-1">
              <button
                type="button"
                className={[
                  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  mode === "tag"
                    ? "bg-washoe-primary text-white shadow-sm"
                    : "text-washoe-text-secondary hover:text-washoe-text",
                ].join(" ")}
                onClick={() => setMode("tag")}
              >
                <Tag className="size-3.5" />
                Tag
              </button>
              <button
                type="button"
                className={[
                  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  mode === "phone"
                    ? "bg-washoe-primary text-white shadow-sm"
                    : "text-washoe-text-secondary hover:text-washoe-text",
                ].join(" ")}
                onClick={() => setMode("phone")}
              >
                <Phone className="size-3.5" />
                No. HP
              </button>
            </div>

            <p className="text-xs leading-relaxed text-washoe-text-muted">
              {mode === "tag"
                ? "Tag = nomor di stiker sepatu / diberikan kasir (contoh 00000001). Bukan kode RSV-… dan bukan nomor HP."
                : "Masukkan nomor HP yang dipakai saat daftar/reservasi (contoh 08xxxxxxxxxx)."}
            </p>

            <Field label={mode === "tag" ? "Nomor tag" : "Nomor HP"}>
              <input
                className={inputClassName}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={mode === "tag" ? "00000001" : "08xxxxxxxxxx"}
                inputMode={mode === "phone" ? "tel" : "text"}
              />
            </Field>

            <button
              type="submit"
              disabled={loading}
              className={`${buttonPrimaryClassName} w-full gap-2`}
            >
              <Search className="size-4" />
              {loading ? "Mencari..." : "Cek status"}
            </button>
          </form>
        </section>

        {result?.type === "tag" ? (
          <section className="rounded-2xl border border-washoe-warm-border bg-washoe-warm-surface p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-washoe-warm-muted">
              Hasil tag
            </p>
            <p className="font-display mt-2 text-3xl font-bold tracking-wide text-washoe-text">
              {result.shoe.tag_number}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-washoe-warm-border bg-washoe-warm-bg px-3 py-3">
                <p className="text-xs text-washoe-text-muted">Status</p>
                <p className="mt-1 font-semibold text-washoe-text">
                  {shoeStatusLabel[result.shoe.status] ?? result.shoe.status}
                </p>
              </div>
              <div className="rounded-xl border border-washoe-warm-border bg-washoe-warm-bg px-3 py-3">
                <p className="text-xs text-washoe-text-muted">Pesanan</p>
                <p className="mt-1 font-semibold text-washoe-text">
                  {result.shoe.order_items?.orders?.order_number ?? "—"}
                </p>
              </div>
            </div>
            <StatusTimeline status={result.shoe.status} />
            <p className="mt-4 text-sm text-washoe-text-secondary">
              {result.shoe.order_items?.orders?.customers?.full_name ??
                "Pelanggan"}
              {result.shoe.order_items?.description
                ? ` · ${result.shoe.order_items.description}`
                : null}
            </p>
            {(result.shoe.brand || result.shoe.color) && (
              <p className="mt-1 text-sm text-washoe-text-muted">
                {[result.shoe.brand, result.shoe.color]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <p className="mt-3 text-[11px] text-washoe-text-muted">
              Auto-refresh tiap 25 detik
            </p>
          </section>
        ) : null}

        {result?.type === "phone" ? (
          <div className="space-y-3">
            <section className="rounded-2xl border border-washoe-warm-border bg-washoe-warm-surface p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-washoe-warm-muted">
                Pelanggan
              </p>
              <p className="font-display mt-2 text-lg font-bold text-washoe-text">
                {result.customer.full_name}
              </p>
              <p className="text-sm text-washoe-text-secondary">
                {result.customer.phone}
              </p>
              <p className="mt-2 text-[11px] text-washoe-text-muted">
                Auto-refresh tiap 25 detik
              </p>
            </section>

            {result.orders.length === 0 ? (
              <section className="rounded-2xl border border-washoe-warm-border bg-washoe-warm-surface p-5 shadow-sm">
                <p className="text-sm text-washoe-text-secondary">
                  Belum ada pesanan toko dengan tag sepatu. Reservasi online
                  (RSV-…) belum punya tag sampai diproses kasir.
                </p>
              </section>
            ) : null}

            {result.orders.map((order) => (
              <section
                key={order.order_number}
                className="rounded-2xl border border-washoe-warm-border bg-washoe-warm-surface p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-washoe-text">
                      {order.order_number}
                    </p>
                    <p className="mt-1 text-sm text-washoe-text-secondary">
                      {formatRupiah(Number(order.total_amount))} ·{" "}
                      {order.payment_status}
                    </p>
                  </div>
                  <p className="text-xs text-washoe-text-muted">
                    {new Date(order.created_at).toLocaleDateString("id-ID")}
                  </p>
                </div>
                <ul className="mt-4 space-y-3">
                  {(order.order_items ?? []).flatMap((item) =>
                    (item.shoe_items ?? []).map((shoe) => (
                      <li
                        key={shoe.tag_number}
                        className="rounded-xl border border-washoe-warm-border bg-washoe-warm-bg px-3 py-3"
                      >
                        <p className="text-sm font-medium text-washoe-text">
                          Tag {shoe.tag_number}
                          <span className="text-washoe-text-secondary">
                            {" · "}
                            {shoeStatusLabel[shoe.status] ?? shoe.status}
                          </span>
                        </p>
                        <StatusTimeline status={shoe.status} compact />
                      </li>
                    )),
                  )}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

        <p className="pt-4 text-center text-xs text-washoe-text-muted">
          <Link href="/" className={`${buttonGhostClassName} text-xs`}>
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </div>
  );
}
