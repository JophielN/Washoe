"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type StickyReservasiCtaProps = {
  customerAuthed: boolean | null;
};

export function StickyReservasiCta({ customerAuthed }: StickyReservasiCtaProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.querySelector("main > section");
      const threshold = hero
        ? (hero as HTMLElement).offsetHeight * 0.65
        : 420;
      setVisible(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  function goReservasi() {
    if (customerAuthed === false) {
      window.location.assign(
        `/akun/masuk?next=${encodeURIComponent("/#reservasi")}`,
      );
      return;
    }
    document
      .getElementById("reservasi")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 p-4 md:bottom-6 md:left-auto md:right-6 md:w-auto md:p-0">
      <div className="pointer-events-auto mx-auto flex max-w-lg items-center gap-2 rounded-full washoe-c-glass font-landing p-1.5 shadow-xl shadow-washoe-primary/10 md:mx-0">
        <button
          type="button"
          onClick={goReservasi}
          className="flex-1 rounded-full bg-washoe-c-navy px-5 py-3 text-sm font-medium text-white transition hover:bg-washoe-c-navy-hover md:flex-none"
        >
          Reservasi
        </button>
        <Link
          href="/akun/riwayat"
          className="rounded-full px-4 py-3 text-sm font-medium text-washoe-c-navy transition hover:bg-washoe-c-sky"
        >
          Riwayat order
        </Link>
      </div>
    </div>
  );
}
