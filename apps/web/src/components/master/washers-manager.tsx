"use client";

import { FormEvent, useState } from "react";
import { WasherSelect } from "@/components/pos/washer-select";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { PasswordInput } from "@/components/ui/password-input";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  cardClassName,
  inputClassName,
  tableHeadRowClassName,
  tableWrapClassName,
} from "@/components/ui/form";
import { apiFetch } from "@/lib/api";
import { WALK_IN, shoeStatusLabel } from "@/lib/format";
import { shoeName } from "@/lib/tracking";
import { useApi } from "@/lib/use-api";

type Washer = {
  id: string;
  full_name: string;
  email: string;
  active_count: number;
  finished_month: number;
  finished_total: number;
};

type QueueRow = {
  id: string;
  tag_number: string;
  brand: string | null;
  color: string | null;
  status: string;
  assignee: { id: string; full_name: string } | null;
  order_items?: {
    description?: string;
    orders?: {
      order_number?: string;
      customers?: { full_name?: string } | null;
    } | null;
  } | null;
};

const emptyForm = { full_name: "", email: "", password: "" };

export function WashersManager() {
  const ask = useConfirm();
  const washers = useApi<Washer[]>("/washers");
  const queue = useApi<QueueRow[]>("/queue");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rows = washers.data ?? [];
  // Sepatu yang sudah siap diambil tidak perlu ditugaskan lagi
  const shoes = (queue.data ?? []).filter((s) => s.status !== "ready");
  const unassigned = shoes.filter((s) => !s.assignee).length;

  const reload = () => Promise.all([washers.reload(), queue.reload()]);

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
        await apiFetch(`/washers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            full_name: form.full_name,
            password: form.password || undefined,
          }),
        });
      } else {
        await apiFetch("/washers", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      resetForm();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan washer");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(row: Washer) {
    const ok = await ask({
      title: `Hapus ${row.full_name}?`,
      description:
        "Washer ini tidak bisa login lagi dan sepatu yang belum selesai kembali tanpa petugas. Riwayat kerjanya tetap tersimpan.",
      confirmLabel: "Hapus washer",
      danger: true,
    });
    if (ok === null) return;
    setError(null);
    try {
      await apiFetch(`/washers/${row.id}`, { method: "DELETE" });
      if (editingId === row.id) resetForm();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus washer");
    }
  }

  return (
    <div>
      <PageHeader
        title="Washer"
        description="Data washer dan pembagian tugas cuci sepatu."
      />
      <div className="grid items-start grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <form onSubmit={onSubmit} className={`${cardClassName} space-y-4`}>
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah washer" : "Tambah washer"}
          </h2>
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
          {editingId ? null : (
            <Field label="Email untuk login">
              <input
                className={inputClassName}
                type="email"
                required
                autoComplete="off"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </Field>
          )}
          <Field
            label={
              editingId
                ? "Kata sandi baru (kosongkan jika tetap)"
                : "Kata sandi, minimal 8 karakter"
            }
          >
            <PasswordInput
              className={inputClassName}
              required={!editingId}
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) =>
                setForm((f) => ({ ...f, password: e.target.value }))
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

        <div className={tableWrapClassName}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className={tableHeadRowClassName}>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Dikerjakan</th>
                <th className="px-4 py-3 font-medium">Selesai bulan ini</th>
                <th className="px-4 py-3 font-medium">Total selesai</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3">
                    <span className="block text-washoe-text">
                      {row.full_name}
                    </span>
                    <span className="text-xs text-washoe-text-secondary">
                      {row.email}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {row.active_count} sepatu
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {row.finished_month}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {row.finished_total}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        className="text-washoe-primary hover:underline"
                        onClick={() => {
                          setEditingId(row.id);
                          setForm({ ...emptyForm, full_name: row.full_name });
                        }}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="text-red-600 hover:underline"
                        onClick={() => void onDelete(row)}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-washoe-text-secondary"
                  >
                    {washers.error ??
                      (washers.loading ? "Memuat..." : "Belum ada washer.")}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-washoe-text">
          Tugas cuci sepatu
        </h2>
        <p className="mt-1 mb-4 text-sm text-washoe-text-secondary">
          {shoes.length} sepatu belum selesai, {unassigned} belum ditugaskan.
        </p>
        {assignError ? (
          <p className="mb-3 text-sm text-red-600">{assignError}</p>
        ) : null}
        <div className={tableWrapClassName}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className={tableHeadRowClassName}>
                <th className="px-4 py-3 font-medium">Tag</th>
                <th className="px-4 py-3 font-medium">Sepatu</th>
                <th className="px-4 py-3 font-medium">Pesanan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="w-56 px-4 py-3 font-medium">Washer</th>
              </tr>
            </thead>
            <tbody>
              {shoes.map((shoe) => (
                <tr
                  key={shoe.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3 font-semibold text-washoe-text tabular-nums">
                    {shoe.tag_number}
                  </td>
                  <td className="px-4 py-3">
                    {shoeName(shoe)}
                    <span className="block text-xs text-washoe-text-secondary">
                      {shoe.order_items?.description}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {shoe.order_items?.orders?.order_number}
                    <span className="block text-xs text-washoe-text-secondary">
                      {shoe.order_items?.orders?.customers?.full_name ??
                        WALK_IN}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={shoeStatusLabel[shoe.status] ?? "Diproses"}
                      tone="info"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <WasherSelect
                      shoeId={shoe.id}
                      tag={shoe.tag_number}
                      value={shoe.assignee?.id ?? null}
                      washers={rows}
                      onSaved={async () => {
                        setAssignError(null);
                        await reload();
                      }}
                      onError={setAssignError}
                    />
                  </td>
                </tr>
              ))}
              {shoes.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-washoe-text-secondary"
                  >
                    {queue.error ??
                      (queue.loading
                        ? "Memuat..."
                        : "Tidak ada sepatu yang perlu dicuci.")}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
