"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";

const LINKS = [
  { href: "#hasil", label: "Hasil cuci" },
  { href: "#paket", label: "Harga" },
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#area", label: "Area jemput" },
  { href: "/akun/riwayat", label: "Riwayat order" },
] as const;

function NavLink({
  href,
  label,
  className,
  onClick,
}: {
  href: string;
  label: string;
  className: string;
  onClick?: () => void;
}) {
  return href.startsWith("/") ? (
    <Link href={href} className={className} onClick={onClick}>
      {label}
    </Link>
  ) : (
    <a href={href} className={className} onClick={onClick}>
      {label}
    </a>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-3 md:px-6 md:pt-4">
      <div className="washoe-c-glass mx-auto flex max-w-6xl items-center justify-between rounded-full py-2 pr-2 pl-5">
        <BrandMark href="/" size="sm" className="text-washoe-c-navy" />
        <nav className="hidden items-center gap-1 text-[15px] md:flex">
          {LINKS.map((link) => (
            <NavLink
              key={link.href}
              {...link}
              className="rounded-full px-3.5 py-2 text-washoe-c-muted transition hover:text-washoe-c-navy"
            />
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link
            href="/akun"
            className="hidden rounded-full px-4 py-2.5 text-[15px] font-medium text-washoe-c-navy transition hover:bg-washoe-c-sky md:inline-flex"
          >
            Masuk
          </Link>
          <a
            href="#reservasi"
            className="hidden min-h-11 items-center rounded-full bg-washoe-c-navy px-5 text-[15px] font-medium text-white transition hover:bg-washoe-c-navy-hover md:inline-flex"
          >
            Pesan pickup
          </a>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full bg-washoe-c-navy px-4 text-sm font-medium text-white md:hidden"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Tutup" : "Menu"}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="mx-auto mt-2 grid max-w-6xl gap-1 rounded-3xl border border-washoe-c-line bg-white p-2 shadow-lg md:hidden">
          {[...LINKS, { href: "/akun", label: "Masuk / Akun" }].map((link) => (
            <NavLink
              key={link.href}
              {...link}
              onClick={() => setOpen(false)}
              className="rounded-2xl px-4 py-3 text-[15px] font-medium text-washoe-c-navy"
            />
          ))}
          <a
            href="#reservasi"
            onClick={() => setOpen(false)}
            className="rounded-2xl bg-washoe-c-navy px-4 py-3 text-center text-[15px] font-medium text-white"
          >
            Pesan pickup
          </a>
        </nav>
      ) : null}
    </header>
  );
}
