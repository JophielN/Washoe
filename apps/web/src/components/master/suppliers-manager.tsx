"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Supplier = {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
};

const emptyForm = {
  name: "",
  contact_name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  is_active: true,
};

export function SuppliersManager() {
  const [rows, setRows] = useState<Supplier[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await apiFetch<Supplier[]>("/suppliers"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat pemasok");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(row: Supplier) {
    setEditingId(row.id);
    setForm({
      name: row.name,
      contact_name: row.contact_name ?? "",
      phone: row.phone ?? "",
      email: row.email ?? "",
      address: row.address ?? "",
      notes: row.notes ?? "",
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
    try {
      if (editingId) {
        await apiFetch(`/suppliers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/suppliers", {
          method: "POST",
          body: JSON.stringify(form),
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
    if (!confirm("Nonaktifkan pemasok ini?")) return;
    try {
      await apiFetch(`/suppliers/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menonaktifkan");
    }
  }

  return (
    <div>
      <PageHeader
        title="Pemasok"
        description="Data pemasok untuk pencatatan barang masuk."
      />
      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
        >
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah pemasok" : "Tambah pemasok"}
          </h2>
          <Field label="Nama pemasok">
            <input
              className={inputClassName}
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Field>
          <Field label="Kontak person">
            <input
              className={inputClassName}
              value={form.contact_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, contact_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Telepon">
            <input
              className={inputClassName}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </Field>
          <Field label="Email">
            <input
              className={inputClassName}
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </Field>
          <Field label="Alamat">
            <textarea
              className={inputClassName}
              rows={2}
              value={form.address}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: e.target.value }))
              }
            />
          </Field>
          <Field label="Catatan">
            <textarea
              className={inputClassName}
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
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
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                <th className="px-4 py-3 font-medium">Pemasok</th>
                <th className="px-4 py-3 font-medium">Kontak</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={4}>
                    Memuat...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={4}>
                    Belum ada pemasok.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3">
                      <p className="text-washoe-text">{row.name}</p>
                      <p className="text-xs text-washoe-text-muted">
                        {row.address || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      <p>{row.contact_name || "-"}</p>
                      <p>{row.phone || row.email || "-"}</p>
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
