"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  estimated_minutes: number | null;
  is_active: boolean;
};

const emptyForm = {
  name: "",
  description: "",
  price: "",
  estimated_minutes: "",
  is_active: true,
};

export function ServicesManager() {
  const [rows, setRows] = useState<Service[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await apiFetch<Service[]>("/services"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat jasa");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(row: Service) {
    setEditingId(row.id);
    setForm({
      name: row.name,
      description: row.description ?? "",
      price: String(row.price),
      estimated_minutes: row.estimated_minutes
        ? String(row.estimated_minutes)
        : "",
      is_active: row.is_active,
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name,
      description: form.description || undefined,
      price: Number(form.price),
      estimated_minutes: form.estimated_minutes
        ? Number(form.estimated_minutes)
        : undefined,
      is_active: form.is_active,
    };
    try {
      if (editingId) {
        await apiFetch(`/services/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/services", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onDeactivate(id: string) {
    if (!confirm("Nonaktifkan jasa ini?")) return;
    try {
      await apiFetch(`/services/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menonaktifkan");
    }
  }

  return (
    <div>
      <PageHeader
        title="Jasa cuci"
        description="Paket Washoe: Standard 30K · Deep 35K · Express 50K (referensi IG @washoe.idn)."
      />
      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
        >
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah jasa" : "Tambah jasa"}
          </h2>
          <Field label="Nama jasa">
            <input
              className={inputClassName}
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Field>
          <Field label="Harga">
            <input
              className={inputClassName}
              required
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
          </Field>
          <Field label="Estimasi (menit)">
            <input
              className={inputClassName}
              type="number"
              min={1}
              value={form.estimated_minutes}
              onChange={(e) =>
                setForm((f) => ({ ...f, estimated_minutes: e.target.value }))
              }
            />
          </Field>
          <Field label="Deskripsi">
            <textarea
              className={inputClassName}
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-washoe-text-secondary">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((f) => ({ ...f, is_active: e.target.checked }))
              }
            />
            Aktif
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-2">
            <button className={buttonPrimaryClassName} disabled={saving}>
              {saving ? "Menyimpan..." : editingId ? "Simpan" : "Tambah"}
            </button>
            {editingId ? (
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={resetForm}
              >
                Batal
              </button>
            ) : null}
          </div>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-washoe-border bg-washoe-surface shadow-sm">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Harga</th>
                <th className="px-4 py-3 font-medium">Estimasi</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={5}>
                    Memuat...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={5}>
                    Belum ada jasa.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3 text-washoe-text">{row.name}</td>
                    <td className="px-4 py-3">{formatRupiah(Number(row.price))}</td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {row.estimated_minutes
                        ? `${row.estimated_minutes} mnt`
                        : "-"}
                    </td>
                    <td className="px-4 py-3">
                      {row.is_active ? "Aktif" : "Nonaktif"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="text-washoe-primary hover:underline"
                          onClick={() => startEdit(row)}
                        >
                          Ubah
                        </button>
                        {row.is_active ? (
                          <button
                            type="button"
                            className="text-red-600 hover:underline"
                            onClick={() => void onDeactivate(row.id)}
                          >
                            Nonaktifkan
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
