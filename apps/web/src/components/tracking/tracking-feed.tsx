import {
  Bike,
  CalendarCheck2,
  CalendarPlus,
  Check,
  PackageCheck,
  Sparkles,
  Store,
  Waves,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate, formatTime } from "@/lib/format";
import type { TrackEvent } from "@/lib/tracking";

const EVENT: Record<string, { title: string; text: string; icon: LucideIcon }> =
  {
    "reservation:pending": {
      title: "Reservasi dibuat",
      text: "Kami akan mengonfirmasi jadwal jemputnya.",
      icon: CalendarPlus,
    },
    "reservation:confirmed": {
      title: "Reservasi dikonfirmasi",
      text: "Kurir menjemput sesuai jadwal yang dipilih.",
      icon: CalendarCheck2,
    },
    "reservation:picked_up": {
      title: "Sepatu sudah dijemput",
      text: "Sepatu dalam perjalanan ke toko.",
      icon: Bike,
    },
    "reservation:completed": {
      title: "Reservasi selesai",
      text: "Reservasi sudah ditutup.",
      icon: Check,
    },
    "reservation:cancelled": {
      title: "Reservasi dibatalkan",
      text: "Hubungi kami kalau ini keliru.",
      icon: XCircle,
    },
    "shoe:queued": {
      title: "Sepatu diterima di toko",
      text: "Sudah dicatat, diberi nomor tag, dan masuk antrean cuci.",
      icon: Store,
    },
    "shoe:washing": {
      title: "Sepatu sedang dicuci",
      text: "Washer kami sedang mengerjakan sepatu ini.",
      icon: Waves,
    },
    "shoe:finishing": {
      title: "Tahap finishing",
      text: "Dikeringkan, dirapikan, lalu dicek ulang.",
      icon: Sparkles,
    },
    "shoe:ready": {
      title: "Sepatu siap diambil",
      text: "Sudah bersih dan menunggu diambil atau diantar.",
      icon: PackageCheck,
    },
    "shoe:picked_up": {
      title: "Pesanan selesai",
      text: "Sepatu sudah kembali ke pemiliknya.",
      icon: Check,
    },
    "shoe:cancelled": {
      title: "Pesanan dibatalkan",
      text: "Pengerjaan sepatu dihentikan.",
      icon: XCircle,
    },
  };

const STEPS = [
  { status: "queued", label: "Diterima", icon: Store },
  { status: "washing", label: "Dicuci", icon: Waves },
  { status: "finishing", label: "Finishing", icon: Sparkles },
  { status: "ready", label: "Siap", icon: PackageCheck },
  { status: "picked_up", label: "Selesai", icon: Check },
];

/** Tahapan singkat di bagian atas, seperti status pesanan di marketplace. */
export function TrackingSteps({ status }: { status: string }) {
  const current = STEPS.findIndex((step) => step.status === status);
  if (current < 0) return null;

  return (
    <ol className="grid grid-cols-5">
      {STEPS.map((step, i) => {
        const done = i <= current;
        const Icon = step.icon;
        return (
          <li
            key={step.status}
            aria-current={i === current ? "step" : undefined}
            className="relative flex flex-col items-center gap-1.5 text-center"
          >
            {i > 0 ? (
              <span
                aria-hidden
                className={cn(
                  "absolute top-[17px] right-1/2 h-0.5 w-full",
                  done ? "bg-washoe-primary" : "bg-washoe-border",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-9 items-center justify-center rounded-full",
                done
                  ? "bg-washoe-primary text-white"
                  : "border border-washoe-border bg-washoe-surface text-washoe-text-muted",
                i === current && "ring-4 ring-washoe-accent/30",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
            </span>
            <span
              className={cn(
                "text-xs",
                i === current
                  ? "font-semibold text-washoe-text"
                  : "text-washoe-text-secondary",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Kejadian terakhir, untuk ringkasan di daftar order. */
export function latestEvent(events: TrackEvent[]) {
  const last = events
    .filter((e) => EVENT[`${e.kind}:${e.status}`] && e.status !== "completed")
    .sort((a, b) => a.at.localeCompare(b.at))
    .at(-1);
  return last
    ? { title: EVENT[`${last.kind}:${last.status}`].title, at: last.at }
    : null;
}

/** Feed perjalanan order, kejadian terbaru di atas. */
export function TrackingFeed({ events }: { events: TrackEvent[] }) {
  // "Reservasi selesai" terjadi bersamaan dengan sepatu diterima di toko
  const hasShoe = events.some((e) => e.kind === "shoe");
  const rows = events
    .filter(
      (e) =>
        EVENT[`${e.kind}:${e.status}`] &&
        !(hasShoe && e.status === "completed"),
    )
    .reverse();

  if (rows.length === 0) {
    return (
      <p className="text-sm text-washoe-text-secondary">
        Belum ada perkembangan yang tercatat.
      </p>
    );
  }

  return (
    <ol>
      {rows.map((event, i) => {
        const info = EVENT[`${event.kind}:${event.status}`];
        const Icon = info.icon;
        const latest = i === 0;
        const last = i === rows.length - 1;
        return (
          <li
            key={`${event.kind}-${event.status}-${event.at}`}
            className="grid grid-cols-[4.75rem_2rem_1fr] gap-x-2 sm:grid-cols-[6rem_2rem_1fr] sm:gap-x-3"
          >
            <time
              dateTime={event.at}
              className="pt-1 text-right text-xs leading-snug text-washoe-text-secondary tabular-nums"
            >
              {formatDate(event.at)}
              <br />
              {formatTime(event.at)}
            </time>
            <span className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  latest
                    ? "bg-washoe-primary text-white"
                    : "bg-washoe-neutral-bg text-washoe-text-secondary",
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              </span>
              {last ? null : (
                <span aria-hidden className="w-0.5 flex-1 bg-washoe-border" />
              )}
            </span>
            <div className={cn("pt-1", !last && "pb-6")}>
              <p
                className={cn(
                  "text-sm text-washoe-text",
                  latest ? "font-semibold" : "font-medium",
                )}
              >
                {info.title}
              </p>
              <p className="mt-0.5 text-sm text-washoe-text-secondary">
                {info.text}
              </p>
              {event.by ? (
                <p className="mt-0.5 text-xs text-washoe-text-secondary">
                  Oleh {event.by}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
