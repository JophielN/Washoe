"use client";

import { motion, useReducedMotion } from "framer-motion";
import { PICKUP_AREAS } from "@/components/booking/pickup-areas-carousel";
import { WashoeSwoosh } from "@/components/brand/brand-mark";
import { formatRupiah } from "@/lib/format";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  estimated_minutes: number | null;
};

type PackagesSectionProps = {
  services: Service[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/** Deskripsi di database berformat "2–3 hari, Upper, Midsole, Outsole" (data lama memakai titik tengah). */
function splitDescription(description: string | null) {
  if (!description) return { duration: null, detail: "Cuci sepatu profesional" };
  const text = description.replace(/\s*\u00b7\s*/g, ", ");
  const match = /^([^,]*\b(?:hari|jam)),\s*(.+)$/i.exec(text);
  return match
    ? { duration: match[1], detail: match[2] }
    : { duration: null, detail: text };
}

export function PackagesSection({
  services,
  selectedId,
  onSelect,
}: PackagesSectionProps) {
  const reduce = useReducedMotion();

  return (
    <section id="paket" className="font-landing bg-washoe-c-bg px-4 py-20 md:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[15px] font-medium text-washoe-c-blue">Harga</p>
            <h2 className="mt-2 max-w-xl text-3xl leading-tight font-semibold tracking-[-0.02em] text-washoe-c-ink md:text-[2.75rem]">
              Satu harga per pasang, gratis antar-jemput di 5 daerah.
            </h2>
          </div>
          <p className="max-w-xs text-[15px] leading-relaxed text-washoe-c-muted">
            Pilih paket, nanti kamu atur jadwal jemput di form reservasi.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {services.map((svc, i) => {
            const active = svc.id === selectedId;
            const { duration, detail } = splitDescription(svc.description);
            return (
              <motion.button
                key={svc.id}
                type="button"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                onClick={() => {
                  onSelect(svc.id);
                  document
                    .getElementById("reservasi")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={[
                  "group flex flex-col rounded-3xl border p-7 text-left transition",
                  active
                    ? "border-washoe-c-navy bg-washoe-c-navy text-white"
                    : "border-washoe-c-line bg-white text-washoe-c-ink hover:border-washoe-c-navy/40",
                ].join(" ")}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${
                      active ? "bg-white/10" : "bg-washoe-c-sky"
                    }`}
                  >
                    <WashoeSwoosh
                      className={`h-4 w-8 ${active ? "text-white" : "text-washoe-c-navy"}`}
                    />
                  </span>
                  {duration ? (
                    <span
                      className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                        active ? "bg-white/10 text-white" : "bg-washoe-c-bg text-washoe-c-muted"
                      }`}
                    >
                      {duration}
                    </span>
                  ) : null}
                </div>
                <p className="mt-6 text-2xl font-semibold tracking-[-0.01em]">{svc.name}</p>
                <p
                  className={`mt-2 text-[15px] leading-relaxed ${
                    active ? "text-white/75" : "text-washoe-c-muted"
                  }`}
                >
                  {detail}
                </p>
                <p className="mt-auto pt-8 text-3xl font-semibold tracking-[-0.02em]">
                  {formatRupiah(Number(svc.price))}
                  <span
                    className={`ml-1 text-sm font-normal ${
                      active ? "text-white/70" : "text-washoe-c-muted"
                    }`}
                  >
                    /pasang
                  </span>
                </p>
                <span
                  className={`mt-5 text-[15px] font-medium ${
                    active ? "text-white" : "text-washoe-c-blue group-hover:underline"
                  }`}
                >
                  {active ? "Dipilih untuk reservasi" : "Pilih paket ini"}
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-4 rounded-3xl border border-washoe-c-line bg-white p-7 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xl font-semibold tracking-[-0.01em] text-washoe-c-ink">
              Gratis antar-jemput
            </p>
            <p className="mt-1 text-[15px] text-washoe-c-muted">Khusus daerah:</p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {PICKUP_AREAS.map((area) => (
              <li
                key={area}
                className="rounded-full bg-washoe-c-sky px-4 py-2 text-[15px] font-medium text-washoe-c-navy"
              >
                {area}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
