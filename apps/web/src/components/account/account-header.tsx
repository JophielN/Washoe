"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand/brand-mark";
import { signOut } from "@/lib/auth";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/akun", label: "Akun" },
  { href: "/akun/riwayat", label: "Riwayat order" },
  { href: "/#reservasi", label: "Reservasi" },
];

/** Kepala halaman untuk semua halaman akun pelanggan. */
export function AccountHeader({
  title,
  back,
  children,
}: {
  title: string;
  back?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/akun" ? pathname === href : pathname.startsWith(href);
  const linkClass =
    "rounded-lg px-3 py-2.5 whitespace-nowrap text-white/80 transition hover:bg-white/10 hover:text-white";

  return (
    <div className="bg-gradient-to-b from-washoe-hero-from via-washoe-hero-mid to-washoe-hero-to pt-8 pb-24 text-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 sm:px-6">
        <BrandMark href="/" size="md" tone="inverse" />
        <nav className="-mx-3 flex max-w-[calc(100%+1.5rem)] items-center overflow-x-auto text-sm">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                linkClass,
                isActive(link.href) && "bg-white/15 font-medium text-white",
              )}
            >
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => signOut("/")}
            className={linkClass}
          >
            Keluar
          </button>
        </nav>
      </div>
      <div className="mx-auto mt-8 max-w-4xl px-4 sm:px-6">
        {back}
        <h1 className="font-display text-3xl font-bold tracking-tight lining-nums md:text-4xl">
          {title}
        </h1>
        {children ? (
          <div className="mt-2 text-sm text-white/75">{children}</div>
        ) : null}
      </div>
    </div>
  );
}
