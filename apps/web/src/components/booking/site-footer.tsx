import Link from "next/link";
import { BrandMark } from "@/components/brand/brand-mark";

export function SiteFooter() {
  return (
    <footer className="font-landing bg-washoe-c-bg px-4 pb-8 md:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 rounded-[32px] bg-washoe-c-navy px-8 py-12 text-white md:flex-row md:items-center md:justify-between md:px-14">
          <div>
            <h2 className="max-w-md text-3xl leading-tight font-semibold tracking-[-0.02em] md:text-4xl">
              Sepatu kotor numpuk? Biar kami yang jemput.
            </h2>
            <p className="mt-3 text-[15px] text-white/70">
              Gratis ongkir khusus Tidar, Dieng, Sigura-Gura, Araya, dan Gadang. Bisa juga tanya dulu lewat WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="#reservasi"
              className="inline-flex min-h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium text-washoe-c-navy transition hover:bg-washoe-c-sky"
            >
              Pesan pickup
            </a>
            <a
              href="https://wa.me/6289503312319"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-medium text-white transition hover:border-white"
            >
              Chat WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-6 border-t border-washoe-c-line pt-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <BrandMark href="/" size="sm" className="text-washoe-c-navy" />
            <span className="text-sm text-washoe-c-muted">Cuci sepatu Malang</span>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-washoe-c-muted">
            <a href="https://instagram.com/washoe.idn" target="_blank" rel="noreferrer" className="hover:text-washoe-c-navy">
              Instagram @washoe.idn
            </a>
            <Link href="/akun/riwayat" className="hover:text-washoe-c-navy">
              Riwayat order
            </Link>
            <Link href="/akun" className="hover:text-washoe-c-navy">
              Akun
            </Link>
            <Link href="/login" className="hover:text-washoe-c-navy">
              Login pegawai
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
