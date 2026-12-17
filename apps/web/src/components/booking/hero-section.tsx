"use client";

import { motion, useReducedMotion } from "framer-motion";
import { BeforeAfter } from "@/components/booking/before-after";
import { WashoeSwoosh } from "@/components/brand/brand-mark";
import { isFreePickupArea } from "@/components/booking/pickup-areas-carousel";
import { formatRupiah } from "@/lib/format";
import { MenuSelect } from "@/components/ui/menu-select";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
};

type HeroSectionProps = {
  services: Service[];
  serviceId: string;
  onServiceChange: (id: string) => void;
  areas: readonly string[];
  area: string;
  onAreaChange: (area: string) => void;
};

export function HeroSection({
  services,
  serviceId,
  onServiceChange,
  areas,
  area,
  onAreaChange,
}: HeroSectionProps) {
  const reduce = useReducedMotion();
  const selected = services.find((s) => s.id === serviceId);

  function goReservasi() {
    document
      .getElementById("reservasi")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section className="relative bg-gradient-to-b from-[#e3ebfc] via-washoe-c-bg to-washoe-c-bg px-4 pt-28 pb-16 md:px-6 md:pt-36 md:pb-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="flex items-center gap-2 text-[15px] font-medium text-washoe-c-blue">
            <WashoeSwoosh className="h-4 w-8" />
            Cuci sepatu di Malang, dijemput & diantar
          </p>
          <h1 className="font-landing mt-5 text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.03em] text-washoe-c-ink md:text-[4.2rem]">
            Sepatu{" "}
            <span className="font-logo font-black italic tracking-normal text-washoe-c-blue">
              kinclong
            </span>{" "}
            lagi, tanpa keluar rumah.
          </h1>
          <p className="font-landing mt-6 max-w-lg text-lg leading-relaxed text-washoe-c-muted">
            Pesan dari HP, kurir kami jemput gratis di Tidar, Dieng,
            Sigura-Gura, Araya, dan Gadang. Sepatumu dicuci per pasang, dapat
            nomor tag, dan statusnya bisa kamu cek sendiri.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={goReservasi}
              className="inline-flex min-h-12 items-center rounded-full bg-washoe-c-navy px-6 text-[15px] font-medium text-white transition hover:bg-washoe-c-navy-hover"
            >
              Pesan pickup
            </button>
            <a
              href="/akun/riwayat"
              className="inline-flex min-h-12 items-center rounded-full border border-washoe-c-line bg-white px-6 text-[15px] font-medium text-washoe-c-navy transition hover:border-washoe-c-navy/40"
            >
              Cek status order
            </a>
          </div>
        </motion.div>

        <motion.div
          id="bukti"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-[28px] border-[6px] border-white shadow-[0_24px_60px_rgba(18,40,90,0.14)]">
            <BeforeAfter
              beforeSrc="/assets/customer/ig/polo-sebelum.webp"
              afterSrc="/assets/customer/ig/polo-sesudah.webp"
              aspectClass="aspect-square"
              priority
            />
          </div>
          <p className="font-landing mt-3 text-center text-sm text-washoe-c-muted">
            Sepatu pelanggan asli, difoto di meja kami. Geser untuk bandingkan.
          </p>
        </motion.div>
      </div>

      {/* Bar booking: data layanan langsung dari database */}
      <div className="mx-auto mt-12 max-w-6xl md:mt-16">
        <div className="washoe-c-glass font-landing grid gap-1 rounded-[28px] p-2 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-center md:rounded-full">
          <label className="rounded-full px-5 py-2.5 transition hover:bg-white/70">
            <span className="block text-[13px] text-washoe-c-muted">
              Layanan
            </span>
            <MenuSelect
              value={serviceId}
              onValueChange={(next) => onServiceChange(next)}
              options={services.map((s) => ({
                value: s.id,
                label: s.name,
                detail: formatRupiah(Number(s.price)),
              }))}
              disabled={services.length === 0}
              variant="bare"
              placeholder="Memuat layanan..."
            />
          </label>
          <label className="rounded-full px-5 py-2.5 transition hover:bg-white/70 md:border-l md:border-washoe-c-line">
            <span className="block text-[13px] text-washoe-c-muted">
              Area jemput
            </span>
            <MenuSelect
              value={area}
              onValueChange={(next) => onAreaChange(next)}
              options={areas.map((a) => ({ value: a, label: a }))}
              variant="bare"
            />
          </label>
          <div className="px-5 py-2.5 md:border-l md:border-washoe-c-line">
            <span className="block text-[13px] text-washoe-c-muted">
              Estimasi
            </span>
            <span className="text-[15px] font-medium text-washoe-c-ink">
              {selected ? formatRupiah(Number(selected.price)) : "Memuat"}
              <span className="font-normal text-washoe-c-muted">
                {" "}
                /pasang,{" "}
                {isFreePickupArea(area)
                  ? "ongkir Rp0"
                  : "belum termasuk ongkir"}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={goReservasi}
            className="min-h-12 rounded-full bg-washoe-c-blue px-7 text-[15px] font-medium text-white transition hover:bg-washoe-c-navy"
          >
            Jadwalkan
          </button>
        </div>
      </div>
    </section>
  );
}
