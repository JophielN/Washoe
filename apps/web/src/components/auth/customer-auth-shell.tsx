import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";

export function CustomerAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-washoe-warm-bg px-6 py-16">
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-washoe-hero-from via-washoe-hero-mid to-washoe-hero-to"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-washoe-accent/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-16 h-80 w-80 rounded-full bg-white/20 blur-3xl"
      />

      <div className="relative w-full max-w-md space-y-6">
        <div className="text-center">
          <BrandMark href="/" size="lg" tone="inverse" />
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-washoe-accent">
            Akun pelanggan · @washoe.idn
          </p>
        </div>

        <div className="washoe-glass-panel rounded-3xl p-7 md:p-8">
          <h1 className="font-display text-2xl font-bold text-washoe-text md:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-washoe-text-secondary">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <p className="text-center text-xs text-white/55">
          Pegawai?{" "}
          <Link href="/login" className="text-washoe-accent hover:underline">
            Login POS
          </Link>
        </p>
      </div>
    </div>
  );
}
