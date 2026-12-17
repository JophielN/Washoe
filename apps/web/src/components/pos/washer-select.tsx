"use client";

import { useState } from "react";
import { MenuSelect } from "@/components/ui/menu-select";
import { apiFetch } from "@/lib/api";

export type WasherOption = { id: string; full_name: string };

/** Pilih washer untuk satu sepatu; langsung tersimpan. */
export function WasherSelect({
  shoeId,
  tag,
  value,
  washers,
  onSaved,
  onError,
}: {
  shoeId: string;
  tag: string;
  value: string | null;
  washers: WasherOption[];
  onSaved: () => Promise<void> | void;
  onError: (message: string) => void;
}) {
  const [saving, setSaving] = useState(false);

  async function assign(next: string) {
    setSaving(true);
    try {
      await apiFetch(`/shoes/${shoeId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ washer_id: next || null }),
      });
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal menugaskan washer");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MenuSelect
      value={value ?? ""}
      onValueChange={(next) => void assign(next)}
      disabled={saving}
      options={[
        { value: "", label: "Belum ditugaskan" },
        ...washers.map((w) => ({ value: w.id, label: w.full_name })),
      ]}
      aria-label={`Washer untuk tag ${tag}`}
    />
  );
}
