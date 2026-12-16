"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Settings = {
  store_name: string;
  address: string | null;
  phone: string | null;
  note_footer: string | null;
  open_time: string | null;
  close_time: string | null;
  tracking_enabled: boolean;
};

export function SettingsPage() {
  const [form, setForm] = useState<Settings>({
    store_name: "Washoe — Cuci Sepatu Malang",
    address: "Malang Raya",
    phone: "+6289503312319",
    note_footer:
      "Terima kasih sudah cuci di Washoe. IG @washoe.idn · WA +6289503312319",
    open_time: "09:00",
    close_time: "21:00",
    tracking_enabled: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const data = await apiFetch<Settings>("/settings");
        setForm({
          store_name: data.store_name,
          address: data.address ?? "",
          phone: data.phone ?? "",
          note_footer: data.note_footer ?? "",
          open_time: data.open_time ?? "09:00",
          close_time: data.close_time ?? "21:00",
          tracking_enabled: data.tracking_enabled,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat pengaturan");
      }
    })();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const data = await apiFetch<Settings>("/settings", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setForm({
        store_name: data.store_name,
        address: data.address ?? "",
        phone: data.phone ?? "",
        note_footer: data.note_footer ?? "",
        open_time: data.open_time ?? "09:00",
        close_time: data.close_time ?? "21:00",
        tracking_enabled: data.tracking_enabled,
      });
      setMessage("Pengaturan disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Pengaturan"
        description="Data toko yang dipakai di nota dan tracking."
      />
      <form
        onSubmit={onSubmit}
        className="grid max-w-3xl gap-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm md:grid-cols-2"
      >
        <Field label="Nama toko" className="md:col-span-2">
          <input
            className={inputClassName}
            required
            value={form.store_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, store_name: e.target.value }))
            }
          />
        </Field>
        <Field label="Telepon">
          <input
            className={inputClassName}
            value={form.phone ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </Field>
        <Field label="Alamat">
          <input
            className={inputClassName}
            value={form.address ?? ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, address: e.target.value }))
            }
          />
        </Field>
        <Field label="Jam buka">
          <input
            className={inputClassName}
            value={form.open_time ?? ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, open_time: e.target.value }))
            }
            placeholder="09:00"
          />
        </Field>
        <Field label="Jam tutup">
          <input
            className={inputClassName}
            value={form.close_time ?? ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, close_time: e.target.value }))
            }
            placeholder="21:00"
          />
        </Field>
        <Field label="Footer nota" className="md:col-span-2">
          <textarea
            className={inputClassName}
            rows={2}
            value={form.note_footer ?? ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, note_footer: e.target.value }))
            }
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-washoe-text-secondary md:col-span-2">
          <input
            type="checkbox"
            checked={form.tracking_enabled}
            onChange={(e) =>
              setForm((f) => ({ ...f, tracking_enabled: e.target.checked }))
            }
          />
          Aktifkan halaman tracking publik (/lacak)
        </label>

        <div className="md:col-span-2">
          <p className="text-sm text-washoe-text-secondary">
            Link tracking:{" "}
            <a href="/lacak" className="text-washoe-primary hover:underline">
              /lacak
            </a>
          </p>
        </div>

        {error ? (
          <p className="text-sm text-red-600 md:col-span-2">{error}</p>
        ) : null}
        {message ? (
          <p className="text-sm text-washoe-success md:col-span-2">{message}</p>
        ) : null}
        <div className="md:col-span-2">
          <button className={buttonPrimaryClassName} disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan pengaturan"}
          </button>
        </div>
      </form>
    </div>
  );
}
