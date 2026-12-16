"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { selectClassName } from "@/components/ui/form";
import { cn } from "@/lib/cn";

export type MenuSelectOption<T extends string = string> = {
  value: T;
  label: string;
  /** Keterangan tambahan (harga, stok, HP) di baris kedua */
  detail?: string;
};

type MenuSelectProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: MenuSelectOption<NoInfer<T>>[];
  /** Tampil saat nilai kosong / tidak ada di daftar */
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** box: kotak form biasa. bare: tanpa kotak, untuk bar booking di hero */
  variant?: "box" | "bare";
  className?: string;
  triggerClassName?: string;
  "aria-label"?: string;
};

/** Warna & font menu mengikuti tema Washoe. */
const theme = {
  "--aui-surface": "#ffffff",
  "--aui-ink": "var(--washoe-text)",
  "--aui-muted": "var(--washoe-text-secondary)",
  "--aui-placeholder": "var(--washoe-text-muted)",
  "--aui-focus": "var(--washoe-primary)",
} as CSSProperties;

/** Pengganti `<select>` berbasis DropdownMenu. */
export function MenuSelect<T extends string>({
  value,
  onValueChange,
  options,
  placeholder = "Pilih",
  required,
  disabled,
  variant = "box",
  className,
  triggerClassName,
  "aria-label": ariaLabel,
}: MenuSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const closedAt = useRef(0);
  const selected = options.find((o) => o.value === value);

  function onOpenChange(next: boolean, time: number) {
    if (!next) closedAt.current = time;
    // Menekan <label> saat menu terbuka: pointerdown menutupnya, lalu klik
    // label diteruskan ke tombol. Jangan langsung dibuka lagi.
    else if (time - closedAt.current < 250) return;
    setOpen(next);
  }

  return (
    <span
      ref={root}
      className={cn("relative block w-full min-w-0", className)}
      style={theme}
      onClick={(e) => {
        // Di dalam <label>, klik item menu jangan diteruskan ke tombol
        if (!(e.target as HTMLElement).closest("button")) e.preventDefault();
      }}
    >
      <DropdownMenu
        className="w-full"
        menuClassName="[font-family:inherit]! min-w-[max(168px,var(--ui-dmc-trigger-w))]!"
        open={open}
        onOpenChange={(next) => onOpenChange(next, performance.now())}
        aria-label={ariaLabel}
        items={options.map((o) => ({
          label: o.label,
          description: o.detail,
          checked: o.value === value,
          onSelect: () => onValueChange(o.value),
        }))}
        empty="Belum ada pilihan"
        trigger={({ triggerProps }) => (
          <button
            type="button"
            {...triggerProps}
            disabled={disabled}
            aria-label={
              ariaLabel
                ? `${ariaLabel}: ${selected?.label ?? placeholder}`
                : undefined
            }
            className={cn(
              "flex items-center gap-2 text-left",
              variant === "box"
                ? selectClassName
                : "w-full rounded-md bg-transparent text-[15px] font-medium text-washoe-c-ink outline-none focus-visible:ring-2 focus-visible:ring-washoe-c-blue disabled:opacity-60",
              triggerClassName,
            )}
          >
            <span className="min-w-0 flex-1 truncate">
              {selected ? selected.label : placeholder}
              {selected?.detail ? (
                <span className="ml-2 font-normal opacity-70">
                  {selected.detail}
                </span>
              ) : null}
            </span>
            <ChevronDown
              aria-hidden
              className={cn(
                "size-4 shrink-0 transition-transform motion-reduce:transition-none",
                open && "rotate-180",
              )}
            />
          </button>
        )}
      />
      {required ? (
        // Hanya untuk validasi "wajib diisi" bawaan form
        <select
          required
          aria-hidden
          tabIndex={-1}
          value={selected ? value : ""}
          onChange={() => {}}
          onFocus={() => root.current?.querySelector("button")?.focus()}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0"
        >
          <option value="" />
          {selected ? <option value={value}>{selected.label}</option> : null}
        </select>
      ) : null}
    </span>
  );
}
