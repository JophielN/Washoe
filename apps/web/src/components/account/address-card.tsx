"use client";

import { FormEvent, useState } from "react";
import { PICKUP_AREA_CHOICES } from "@/components/booking/pickup-areas-carousel";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";
import { apiFetch } from "@/lib/api";

/** Alamat utama yang terisi otomatis di form reservasi. */
export function AddressCard({
  initial,
  className,
}: {
  initial: { address: string | null; area: string | null };
  className: string;
}) {
  const [address, setAddress] = useState(initial.address ?? "");
  const [area, setArea] = useState(initial.area ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch("/customer/me/address", {
        method: "PATCH",
        body: JSON.stringify({ address, area }),
      });
      setMessage({ ok: true, text: "Alamat tersimpan." });
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Gagal menyimpan alamat",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      <h2 className="font-display text-xl font-bold text-washoe-text">
        Alamat utama
      </h2>
      <p className="mt-1 text-sm text-washoe-text-secondary">
        Terisi otomatis saat kamu membuat reservasi pickup.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_200px]">
        <Field label="Alamat">
          <input
            className={inputClassName}
            value={address}
            maxLength={240}
            autoComplete="street-address"
            placeholder="Nama jalan, nomor rumah, patokan"
            onChange={(e) => setAddress(e.target.value)}
          />
        </Field>
        <Field label="Area">
          <MenuSelect
            value={area}
            onValueChange={setArea}
            placeholder="Pilih area"
            options={PICKUP_AREA_CHOICES.map((a) => ({ value: a, label: a }))}
          />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className={buttonPrimaryClassName} disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan alamat"}
        </button>
        {message ? (
          <p
            role="status"
            className={`text-sm ${message.ok ? "text-washoe-success" : "text-red-600"}`}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
