"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { useConfirm } from "@/components/ui/confirm-dialog";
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
};

export function ServicesManager() {
  const ask = useConfirm();
  const [rows, setRows] = useState<Service[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);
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

  async function onDelete(id: string) {
    const ok = await ask({
      title: "Hapus jasa ini?",
      description:
        "Jasa tidak muncul lagi di kasir dan website. Pesanan lama tetap tersimpan.",
      confirmLabel: "Hapus jasa",
      danger: true,
    });
    if (ok === null) return;
    try {
      await apiFetch(`/services/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus jasa");
    }
  }

  async function onRestore(id: string) {
    setError(null);
    try {
      await apiFetch(`/services/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: true }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengaktifkan jasa");
    }
  }

  const deletedCount = rows.filter((row) => !row.is_active).length;
  const shown = showDeleted ? rows : rows.filter((row) => row.is_active);

  return (
    <div>
      <PageHeader
        title="Jasa cuci"
        description="Paket cuci yang tampil di kasir dan website."
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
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
              onChange={(e) =>
                setForm((f) => ({ ...f, price: e.target.value }))
              }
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
              ) : shown.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-washoe-text-muted" colSpan={5}>
                    Belum ada jasa.
                  </td>
                </tr>
              ) : (
                shown.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3 text-washoe-text">{row.name}</td>
                    <td className="px-4 py-3">
                      {formatRupiah(Number(row.price))}
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {row.estimated_minutes
                        ? `${row.estimated_minutes} mnt`
                        : "-"}
                    </td>
                    <td className="px-4 py-3">
                      {row.is_active ? "Aktif" : "Dihapus"}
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
                            onClick={() => void onDelete(row.id)}
                          >
                            Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="text-washoe-primary hover:underline"
                            onClick={() => void onRestore(row.id)}
                          >
                            Aktifkan lagi
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {deletedCount ? (
            <button
              type="button"
              className="px-4 py-3 text-sm text-washoe-primary hover:underline"
              onClick={() => setShowDeleted((v) => !v)}
            >
              {showDeleted
                ? "Sembunyikan yang sudah dihapus"
                : `Tampilkan yang sudah dihapus (${deletedCount})`}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
