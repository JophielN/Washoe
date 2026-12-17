"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";

const PICKUP_AREAS = [
  "Tidar",
  "Dieng",
  "Sigura-Gura",
  "Araya",
  "Gadang",
] as const;

/** Gratis antar-jemput hanya berlaku di daerah pada PICKUP_AREAS. */
/** Pilihan area di form reservasi dan data pelanggan. */
export const PICKUP_AREA_CHOICES: readonly string[] = [
  ...PICKUP_AREAS,
  "Lainnya (Malang Raya)",
];

export function isFreePickupArea(area: string) {
  return (PICKUP_AREAS as readonly string[]).includes(area);
}

type PickupAreasCarouselProps = {
  onSelect?: (area: string) => void;
  className?: string;
  /** `dark` = on navy/hero glass. `warm` = on light storytelling sections. */
  variant?: "dark" | "warm";
};

export function PickupAreasCarousel({
  onSelect,
  className = "",
  variant = "dark",
}: PickupAreasCarouselProps) {
  const [index, setIndex] = useState(0);
  const total = PICKUP_AREAS.length;
  const warm = variant === "warm";

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % total);
    }, 2800);
    return () => window.clearInterval(id);
  }, [total]);

  function go(delta: number) {
    setIndex((i) => (i + delta + total) % total);
  }

  const area = PICKUP_AREAS[index];

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <p
          className={[
            "text-xs font-semibold uppercase tracking-[0.16em]",
            warm ? "text-washoe-c-muted" : "text-white/60",
          ].join(" ")}
        >
          Free pick-up
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Sebelumnya"
            onClick={() => go(-1)}
            className={[
              "rounded-lg border p-1.5 transition",
              warm
                ? "border-washoe-c-line bg-washoe-c-bg text-washoe-c-ink hover:bg-white"
                : "border-white/15 bg-black/20 text-white/80 hover:bg-white/10",
            ].join(" ")}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Berikutnya"
            onClick={() => go(1)}
            className={[
              "rounded-lg border p-1.5 transition",
              warm
                ? "border-washoe-c-line bg-washoe-c-bg text-washoe-c-ink hover:bg-white"
                : "border-white/15 bg-black/20 text-white/80 hover:bg-white/10",
            ].join(" ")}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {PICKUP_AREAS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onSelect?.(name)}
              className={[
                "w-full shrink-0 rounded-xl border px-4 py-5 text-left transition",
                warm
                  ? "border-washoe-c-line bg-washoe-c-bg hover:border-washoe-c-navy/40"
                  : "border-white/15 bg-black/20 hover:border-white/35 hover:bg-black/30",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-flex items-center gap-2 text-base font-semibold",
                  warm ? "text-washoe-text" : "text-white",
                ].join(" ")}
              >
                <MapPin className="size-4 text-washoe-accent" />
                {name}
              </span>
              <p
                className={[
                  "mt-1.5 text-xs",
                  warm ? "text-washoe-text-secondary" : "text-white/55",
                ].join(" ")}
              >
                Gratis antar-jemput
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-1.5">
        {PICKUP_AREAS.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-label={`Area ${name}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={[
              "h-1.5 rounded-full transition-all",
              i === index
                ? "w-5 bg-washoe-accent"
                : warm
                  ? "w-1.5 bg-washoe-c-line"
                  : "w-1.5 bg-white/30",
            ].join(" ")}
          />
        ))}
      </div>

      <p
        className={[
          "mt-4 text-xs",
          warm ? "text-washoe-text-secondary" : "text-white/60",
        ].join(" ")}
      >
        Sekarang:{" "}
        <span
          className={[
            "font-medium",
            warm ? "text-washoe-text" : "text-white",
          ].join(" ")}
        >
          {area}
        </span>
        {", "}WA +62 895 0331 2319, IG washoe.idn
      </p>
    </div>
  );
}

export { PICKUP_AREAS };
