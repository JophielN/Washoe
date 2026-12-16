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
        <h1 className="text-2xl font-semibold tracking-tight text-washoe-text">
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
