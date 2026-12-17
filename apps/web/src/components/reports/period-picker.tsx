"use client";

import { Field, inputClassName } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { dateKey } from "@/lib/format";

/** Rentang tanggal 'YYYY-MM-DD', keduanya ikut dihitung. */
export type Period = { preset: string; from: string; to: string };

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateKey(date);
}

const PRESETS = [
  { value: "7", label: "7 hari", from: () => daysAgo(6) },
  { value: "30", label: "30 hari", from: () => daysAgo(29) },
  {
    value: "bulan",
    label: "Bulan ini",
    from: () => `${dateKey().slice(0, 7)}-01`,
  },
  {
    value: "tahun",
    label: "Tahun ini",
    from: () => `${dateKey().slice(0, 4)}-01-01`,
  },
];

export function periodOf(preset: string): Period {
  const found = PRESETS.find((p) => p.value === preset) ?? PRESETS[0];
  return { preset: found.value, from: found.from(), to: dateKey() };
}

export function PeriodPicker({
  value,
  onChange,
}: {
  value: Period;
  onChange: (next: Period) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 print:hidden">
      <div
        role="group"
        aria-label="Periode"
        className="flex gap-1 overflow-x-auto rounded-xl border border-washoe-border bg-washoe-surface p-1"
      >
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            aria-pressed={value.preset === preset.value}
            onClick={() => onChange(periodOf(preset.value))}
            className={cn(
              "min-h-9 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition",
              value.preset === preset.value
                ? "bg-washoe-primary text-white"
                : "text-washoe-text-secondary hover:bg-washoe-neutral-bg",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <Field label="Dari">
        <input
          type="date"
          className={inputClassName}
          value={value.from}
          max={value.to}
          onChange={(e) =>
            e.target.value &&
            onChange({ ...value, preset: "", from: e.target.value })
          }
        />
      </Field>
      <Field label="Sampai">
        <input
          type="date"
          className={inputClassName}
          value={value.to}
          min={value.from}
          onChange={(e) =>
            e.target.value &&
            onChange({ ...value, preset: "", to: e.target.value })
          }
        />
      </Field>
    </div>
  );
}
