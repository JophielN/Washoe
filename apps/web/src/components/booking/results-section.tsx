import { BeforeAfter } from "@/components/booking/before-after";

/** Foto asli dari postingan Instagram @washoe.idn (slide 1 = sebelum, slide 2 = sesudah). */
const RESULTS = [
  {
    slug: "runner",
    shoe: "Runner mesh abu-abu",
    note: "Debu di mesh & midsole kusam",
    post: "https://www.instagram.com/p/DWOz9AXEZ33/",
  },
  {
    slug: "chunky",
    shoe: "Chunky sneaker abu-abu",
    note: "Panel menguning & midsole penuh noda",
    post: "https://www.instagram.com/p/DVk7FPlkRA0/",
  },
  {
    slug: "polo",
    shoe: "Polo kanvas putih",
    note: "Noda tanah di sisi sol",
    post: "https://www.instagram.com/p/DV7n8lSET22/",
  },
] as const;

export function ResultsSection() {
  return (
    <section id="hasil" className="font-landing bg-white px-4 py-20 md:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[15px] font-medium text-washoe-c-blue">Hasil cuci</p>
            <h2 className="mt-2 max-w-xl text-3xl leading-tight font-semibold tracking-[-0.02em] text-washoe-c-ink md:text-[2.75rem]">
              Sepatu pelanggan kami, sebelum dan sesudah.
            </h2>
          </div>
          <a
            href="https://instagram.com/washoe.idn"
            target="_blank"
            rel="noreferrer"
            className="text-[15px] font-medium text-washoe-c-navy underline-offset-4 hover:underline"
          >
            Lihat lebih banyak di @washoe.idn
          </a>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {RESULTS.map((r) => (
            <figure key={r.slug}>
              <div className="overflow-hidden rounded-3xl">
                <BeforeAfter
                  beforeSrc={`/assets/customer/ig/${r.slug}-sebelum.webp`}
                  afterSrc={`/assets/customer/ig/${r.slug}-sesudah.webp`}
                  aspectClass="aspect-square"
                  sizes="(max-width: 768px) 100vw, 380px"
                />
              </div>
              <figcaption className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-washoe-c-ink">{r.shoe}</p>
                  <p className="text-sm text-washoe-c-muted">{r.note}</p>
                </div>
                <a
                  href={r.post}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-sm text-washoe-c-blue hover:underline"
                >
                  Postingan
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
