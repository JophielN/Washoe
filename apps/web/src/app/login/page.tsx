import { Suspense } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-6">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#13365f_0%,_#0b2545_45%,_#071a32_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/20 to-transparent"
      />

      <div className="relative w-full max-w-md space-y-8 rounded-2xl border border-white/15 bg-white p-8 shadow-xl shadow-black/20">
        <div>
          <BrandMark href={false} size="lg" />
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-washoe-text-muted">
            Cuci Sepatu Malang
          </p>
          <h1 className="mt-5 text-3xl font-semibold text-washoe-text">Masuk</h1>
          <p className="mt-2 text-sm text-washoe-text-secondary">
            Akses POS pegawai Washoe — bukan untuk pelanggan.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-sm text-washoe-text-muted">Memuat...</p>
          }
        >
          <LoginForm />
        </Suspense>

        <p className="text-center text-sm text-washoe-text-secondary">
          Pelanggan?{" "}
          <Link
            href="/akun/masuk"
            className="font-semibold text-washoe-primary hover:underline"
          >
            Masuk / daftar akun
          </Link>
        </p>
      </div>
    </div>
  );
}
