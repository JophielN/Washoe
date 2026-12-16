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
