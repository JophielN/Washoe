import { cn } from "@/lib/cn";

type FieldProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
};

export function Field({ label, children, className }: FieldProps) {
  return (
    <label className={cn("block space-y-2", className)}>
      <span className="text-sm text-washoe-text-secondary">{label}</span>
      {children}
    </label>
  );
}

export const inputClassName =
  "w-full rounded-xl border border-washoe-border bg-washoe-surface px-3 py-2.5 text-sm text-washoe-text outline-none ring-washoe-primary placeholder:text-washoe-text-muted focus:ring-2";

/** Tombol pembuka MenuSelect (pengganti `<select>`). */
export const selectClassName =
  "w-full rounded-xl border border-washoe-border bg-washoe-surface px-3 py-2.5 text-sm font-medium text-washoe-text outline-none ring-washoe-primary transition hover:border-washoe-primary/40 focus:ring-2 disabled:opacity-60";

export const buttonPrimaryClassName =
  "inline-flex items-center justify-center rounded-xl bg-washoe-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-washoe-primary-hover disabled:opacity-60";

export const buttonGhostClassName =
  "inline-flex items-center justify-center rounded-xl border border-washoe-border px-4 py-2.5 text-sm font-medium text-washoe-text-secondary transition hover:bg-washoe-neutral-bg hover:text-washoe-text disabled:opacity-60";

export const buttonDangerClassName =
  "inline-flex shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60";

export const cardClassName =
  "rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm";

export const tableWrapClassName =
  "overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm";

export const tableHeadRowClassName =
  "border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted";
