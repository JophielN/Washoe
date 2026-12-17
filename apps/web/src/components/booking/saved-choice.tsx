"use client";

import { useState } from "react";
import { MenuSelect, type MenuSelectOption } from "@/components/ui/menu-select";
import { inputClassName } from "@/components/ui/form";

const OTHER = "__lain";

type SavedChoiceProps = {
  /** Data yang pernah dipakai; yang pertama adalah data akun */
  options: MenuSelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Contoh: "Pakai nomor lain" */
  otherLabel: string;
  "aria-label": string;
} & Pick<
  React.ComponentProps<"input">,
  "placeholder" | "inputMode" | "autoComplete" | "maxLength"
>;

/** Terisi otomatis dari akun, dengan pilihan mengetik data lain. */
export function SavedChoice({
  options,
  value,
  onChange,
  otherLabel,
  "aria-label": ariaLabel,
  ...input
}: SavedChoiceProps) {
  const [typing, setTyping] = useState(false);
  const other = typing || !options.some((o) => o.value === value);

  return (
    <span className="block space-y-2">
      {options.length ? (
        <MenuSelect
          value={other ? OTHER : value}
          onValueChange={(next) => {
            setTyping(next === OTHER);
            onChange(next === OTHER ? "" : next);
          }}
          options={[...options, { value: OTHER, label: otherLabel }]}
          triggerClassName="washoe-glass-field"
          aria-label={ariaLabel}
        />
      ) : null}
      {other || !options.length ? (
        <input
          {...input}
          className={`${inputClassName} washoe-glass-field`}
          aria-label={options.length ? otherLabel : ariaLabel}
          required
          value={value}
          onChange={(e) => {
            setTyping(true);
            onChange(e.target.value);
          }}
        />
      ) : null}
    </span>
  );
}
