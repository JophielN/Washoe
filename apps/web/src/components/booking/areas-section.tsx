"use client";

import { useEffect, useState } from "react";
import { PickupAreasCarousel, PICKUP_AREAS, isFreePickupArea } from "@/components/booking/pickup-areas-carousel";

type AreasSectionProps = {
  onSelect: (area: string) => void;
  selectedArea?: string;
};

export function AreasSection({ onSelect, selectedArea }: AreasSectionProps) {
  const [active, setActive] = useState(selectedArea ?? PICKUP_AREAS[0]);

  useEffect(() => {
    if (selectedArea) setActive(selectedArea);
  }, [selectedArea]);

  function pick(name: string) {
    setActive(name);
    onSelect(name);
    document
      .getElementById("reservasi")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      id="area"
      className="font-landing bg-washoe-c-bg px-4 py-20 md:px-6 md:py-24"
    >
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_1.1fr] md:items-center">
        <div>
          <p className="text-[15px] font-medium text-washoe-c-blue">
            Area jemput
          </p>
          <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-[-0.02em] text-washoe-c-ink md:text-[2.75rem]">
            Gratis ongkir khusus 5 daerah.
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-washoe-c-muted">
            Pilih area di bawah — kami atur jadwal jemput setelah reservasi
            terbayar.
          </p>
          <p className="mt-5 text-[15px] font-medium text-washoe-c-navy">
            {isFreePickupArea(active) ? "Ongkir Rp0" : "Belum termasuk ongkir"} untuk {active}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {PICKUP_AREAS.map((name) => {
              const selected = active === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => pick(name)}
                  className={[
                    "rounded-full border px-3.5 py-2 text-sm font-medium transition",
                    selected
                      ? "border-washoe-c-navy bg-washoe-c-navy text-white"
                      : "border-washoe-c-line bg-white text-washoe-c-ink hover:border-washoe-c-navy/40",
                  ].join(" ")}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="rounded-3xl border border-washoe-c-line bg-white p-5">
          <PickupAreasCarousel variant="warm" onSelect={pick} />
        </div>
      </div>
    </section>
  );
}
