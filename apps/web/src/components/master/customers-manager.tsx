"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type Customer = {
  id: string;
  phone: string;
  full_name: string;
  notes: string | null;
};

const emptyForm = { phone: "", full_name: "", notes: "" };

export function CustomersManager() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = search.trim()
        ? `?search=${encodeURIComponent(search.trim())}`
        : "";
      const data = await apiFetch<Customer[]>(`/customers${query}`);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat pelanggan");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(row: Customer) {
    setEditingId(row.id);
    setForm({
      phone: row.phone,
      full_name: row.full_name,
      notes: row.notes ?? "",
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
        await apiFetch(`/customers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/customers", {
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

  async function onDelete(id: string) {
    if (!confirm("Hapus pelanggan ini?")) return;
    setError(null);
    try {
      await apiFetch(`/customers/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus");
    }
  }

  return (
    <div>
      <PageHeader
        title="Pelanggan"
        description="Daftarkan dan cari pelanggan berdasarkan nomor HP."
      />

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
        >
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah pelanggan" : "Tambah pelanggan"}
          </h2>
          <Field label="Nomor HP">
            <input
              className={inputClassName}
              required
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </Field>
          <Field label="Nama lengkap">
            <input
              className={inputClassName}
              required
              value={form.full_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, full_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Catatan">
            <textarea
              className={inputClassName}
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </Field>
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : null}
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

        <div className="rounded-2xl border border-washoe-border bg-washoe-surface">
          <div className="flex items-center gap-3 border-b border-washoe-border-subtle p-4">
            <input
              className={inputClassName}
              placeholder="Cari nama atau nomor HP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className={buttonGhostClassName}
              onClick={() => void load()}
            >
              Cari
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-washoe-border-subtle bg-washoe-neutral-bg text-washoe-text-muted">
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">HP</th>
                  <th className="px-4 py-3 font-medium">Catatan</th>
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
                      Belum ada pelanggan.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-washoe-border-subtle last:border-0"
                    >
                      <td className="px-4 py-3 text-washoe-text">{row.full_name}</td>
                      <td className="px-4 py-3 text-washoe-text-secondary">
                        {row.phone}
                      </td>
                      <td className="px-4 py-3 text-washoe-text-secondary">
                        {row.notes || "-"}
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
                          <button
                            type="button"
                            className="text-red-600 hover:underline"
                            onClick={() => void onDelete(row.id)}
                          >
                            Hapus
                          </button>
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
    </div>
  );
}

export function AddCustomerShortcut() {
  return (
    <span className="inline-flex items-center gap-2">
      <Plus className="size-4" /> Pelanggan
    </span>
  );
}
