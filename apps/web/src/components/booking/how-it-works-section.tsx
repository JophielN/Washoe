const STEPS = [
  {
    title: "Pesan & bayar online",
    body: "Pilih paket, isi alamat jemput, bayar lewat Midtrans. Kode reservasi langsung kamu terima.",
  },
  {
    title: "Kami jemput",
    body: "Kurir datang sesuai slot yang kamu pilih: pagi, siang, atau sore. Ongkir Rp0 untuk Tidar, Dieng, Sigura-Gura, Araya, dan Gadang.",
  },
  {
    title: "Dicuci per pasang",
    body: "Tiap pasang dapat nomor tag sendiri, jadi tidak tertukar. Statusnya bisa kamu cek di halaman Lacak.",
  },
  {
    title: "Diantar balik",
    body: "Begitu selesai, sepatu kami antar ke alamatmu dalam keadaan bersih dan kering.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <section id="cara-kerja" className="font-landing bg-washoe-c-bg px-4 py-20 md:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="text-[15px] font-medium text-washoe-c-blue">Cara kerja</p>
        <h2 className="mt-2 max-w-lg text-3xl leading-tight font-semibold tracking-[-0.02em] text-washoe-c-ink md:text-[2.75rem]">
          Kamu cukup pesan. Sisanya kami yang urus.
        </h2>

        <ol className="mt-12 grid gap-8 md:grid-cols-4 md:gap-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t-2 border-washoe-c-navy/15 pt-5">
              <span className="text-sm font-medium text-washoe-c-blue">
                Langkah {i + 1}
              </span>
              <h3 className="mt-2 text-xl font-semibold text-washoe-c-ink">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-washoe-c-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
