"use client";

import { shoeStatusLabel } from "@/lib/format";

const PIPELINE = [
  "queued",
  "washing",
  "finishing",
  "ready",
  "picked_up",
] as const;

type StatusTimelineProps = {
  status: string;
  compact?: boolean;
};

export function StatusTimeline({ status, compact = false }: StatusTimelineProps) {
  const activeIdx = PIPELINE.indexOf(
    status as (typeof PIPELINE)[number],
  );
  const cancelled = status === "cancelled";
  const idx = activeIdx < 0 ? (cancelled ? -1 : 0) : activeIdx;

  return (
    <div className={compact ? "mt-2" : "mt-5"}>
      {cancelled ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          Dibatalkan
        </p>
      ) : (
        <ol
          className={[
            "relative",
            compact ? "space-y-2" : "space-y-0",
          ].join(" ")}
        >
          {!compact ? (
            <div
              aria-hidden
              className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-washoe-warm-border"
            />
          ) : null}
          {PIPELINE.map((key, i) => {
            const done = idx >= i;
            const current = idx === i;
            return (
              <li
                key={key}
                className={[
                  "relative flex items-center gap-3",
                  compact ? "" : "py-2.5",
                ].join(" ")}
              >
                <span
                  className={[
                    "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                    current
                      ? "bg-washoe-accent text-washoe-primary ring-4 ring-washoe-accent/25"
                      : done
                        ? "bg-washoe-primary text-white"
                        : "bg-washoe-warm-border text-washoe-text-muted",
                  ].join(" ")}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span
                  className={[
                    compact ? "text-xs" : "text-sm",
                    current
                      ? "font-semibold text-washoe-text"
                      : done
                        ? "font-medium text-washoe-text"
                        : "text-washoe-text-muted",
                  ].join(" ")}
                >
                  {shoeStatusLabel[key] ?? key}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
