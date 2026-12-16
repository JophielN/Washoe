import Link from "next/link";

type BrandMarkProps = {
  /** Pass `false` for non-link wordmark (e.g. login card). */
  href?: string | false;
  size?: "sm" | "md" | "lg" | "hero";
  /** `inverse` = white logo for dark (navy) backgrounds. */
  tone?: "default" | "inverse";
  /** `stacked` = swoosh above the wordmark, like the Instagram logo. */
  layout?: "inline" | "stacked";
  className?: string;
};

const sizeClass = {
  sm: "text-[1.1rem]",
  md: "text-[1.35rem]",
  lg: "text-[1.65rem]",
  hero: "text-[2.1rem] md:text-[2.75rem]",
} as const;

/** Swoosh + speed lines from the official @washoe.idn logo. */
export function WashoeSwoosh({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 32"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M4 15h15M8 20.5h13M13 26h10"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M17 27.5c13.5-.6 25.6-7.4 33.2-17.6 2.6-3.5 6.9-4.6 10.3-2.3.9.6.4 1.8-.7 1.6-2.4-.4-4.4.5-5.9 2.6C46.2 22.6 33.4 29.9 17.6 30.4c-1.9.1-2.5-2.8-.6-2.9Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Official Washoe logo (from IG @washoe.idn): swoosh + bold italic WASHOE. */
export function BrandMark({
  href = "/",
  size = "md",
  tone = "default",
  layout = "inline",
  className = "",
}: BrandMarkProps) {
  const toneClass = tone === "inverse" ? "text-white" : "text-washoe-text";
  const stacked = layout === "stacked";

  const content = (
    <span
      className={`inline-flex ${stacked ? "flex-col items-center gap-0" : "items-center gap-2"} ${toneClass} ${sizeClass[size]} ${className}`}
      aria-label="Washoe"
    >
      <WashoeSwoosh
        className={stacked ? "h-[1.1em] w-[2.2em]" : "h-[1em] w-[2em]"}
      />
      <span className="font-logo font-black italic leading-none tracking-[0.02em]">
        WASHOE
      </span>
    </span>
  );

  if (href === false) return content;
  return (
    <Link href={href ?? "/"} className="inline-flex no-underline">
      {content}
    </Link>
  );
}
