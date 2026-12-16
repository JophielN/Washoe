# Shared UI Components — Washoe POS (`apps/web`)

Framework: Next.js 16 (App Router) + React 19 + Tailwind CSS v4  
Component library: custom (no shadcn/MUI). Shared primitives live in `apps/web/src/components/ui/`.

Utility used by most primitives: `apps/web/src/lib/cn.ts` (simple class joiner).

---

## Field (+ form className helpers)

- Path: `apps/web/src/components/ui/form.tsx`
- Exports: `Field`, `inputClassName`, `buttonPrimaryClassName`, `buttonGhostClassName`
- Description: Label wrapper for form controls, plus shared input/button Tailwind class strings
- Key props: `label`, `children`, `className?`

```tsx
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
  "w-full rounded-xl border border-washoe-border bg-washoe-bg px-3 py-2.5 text-sm text-white outline-none ring-washoe-primary focus:ring-2";

export const buttonPrimaryClassName =
  "inline-flex items-center justify-center rounded-xl bg-washoe-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-washoe-primary-hover disabled:opacity-60";

export const buttonGhostClassName =
  "inline-flex items-center justify-center rounded-xl border border-washoe-border px-4 py-2.5 text-sm font-medium text-washoe-text-secondary transition hover:text-white disabled:opacity-60";
```

---

## PageHeader

- Path: `apps/web/src/components/ui/page-header.tsx`
- Export: `PageHeader`
- Description: Page title + optional description + optional right-side action slot
- Key props: `title`, `description?`, `action?`, `className?`

```tsx
import { cn } from "@/lib/cn";

type PageHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  description,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-start justify-between gap-4",
        className,
      )}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-washoe-text-secondary">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
```

---

## StatusBadge

- Path: `apps/web/src/components/ui/status-badge.tsx`
- Export: `StatusBadge`
- Description: Compact status pill with tone variants (success/warning/info/neutral/primary)
- Key props: `label`, `tone`, `className?`

```tsx
import { cn } from "@/lib/cn";

type StatusBadgeProps = {
  label: string;
  tone: "success" | "warning" | "info" | "neutral" | "primary";
  className?: string;
};

const toneClass: Record<StatusBadgeProps["tone"], string> = {
  success: "bg-washoe-success-bg text-washoe-success",
  warning: "bg-washoe-warning-bg text-washoe-warning",
  info: "bg-washoe-info-bg text-washoe-info",
  neutral: "bg-washoe-neutral-bg text-washoe-neutral",
  primary: "bg-washoe-primary/20 text-washoe-primary",
};

export function StatusBadge({ label, tone, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium",
        toneClass[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}
```

---

## PlaceholderPage

- Path: `apps/web/src/components/ui/placeholder-page.tsx`
- Export: `PlaceholderPage`
- Description: “Coming soon” empty state with CTA link back to dashboard
- Key props: `title`, `description`, `ctaHref?`, `ctaLabel?`

```tsx
import Link from "next/link";

type PlaceholderPageProps = {
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
};

export function PlaceholderPage({
  title,
  description,
  ctaHref = "/",
  ctaLabel = "Kembali ke Dashboard",
}: PlaceholderPageProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-start justify-center">
      <p className="text-sm font-medium uppercase tracking-[0.16em] text-washoe-text-muted">
        Segera hadir
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {title}
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-6 text-washoe-text-secondary">
        {description}
      </p>
      <Link
        href={ctaHref}
        className="mt-8 inline-flex rounded-xl border border-washoe-border bg-washoe-surface px-4 py-2.5 text-sm font-medium text-washoe-text transition-colors hover:border-washoe-primary hover:text-white"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
```

---

## cn (shared utility)

- Path: `apps/web/src/lib/cn.ts`

```ts
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
```
