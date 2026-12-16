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

/** Native `<select>` styled like Washoe option dropdowns (chevron + padded). */
export const selectClassName =
  "w-full appearance-none rounded-xl border border-washoe-border bg-washoe-surface bg-[length:14px_14px] bg-[position:right_12px_center] bg-no-repeat px-3 py-2.5 pr-10 text-sm font-medium text-washoe-text outline-none ring-washoe-primary transition hover:border-washoe-primary/40 focus:ring-2 disabled:opacity-60 [background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2214%22 height=%2214%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%230b2545%22 stroke-width=%222.2%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpolyline points=%226 9 12 15 18 9%22/%3E%3C/svg%3E')]";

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
