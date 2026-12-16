import { cn } from "@/lib/cn";

type StatCardProps = {
  label: string;
  value: string;
  hint: string;
  className?: string;
};

export function StatCard({ label, value, hint, className }: StatCardProps) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-washoe-border bg-washoe-surface px-5 py-5 shadow-sm",
        className,
      )}
    >
      <p className="text-sm text-washoe-text-secondary">{label}</p>
      <p className="mt-3 text-[1.75rem] font-semibold tracking-tight text-washoe-text">
        {value}
      </p>
      <p className="mt-2 text-sm text-washoe-text-muted">{hint}</p>
    </article>
  );
}
