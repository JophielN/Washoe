"use client";

import { FormEvent, useEffect, useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import { apiFetch } from "@/lib/api";
import { roleLabel } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  cardClassName,
  inputClassName,
  tableHeadRowClassName,
  tableWrapClassName,
} from "@/components/ui/form";
import { MenuSelect } from "@/components/ui/menu-select";

type UserRow = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
};

const emptyForm = {
  email: "",
  password: "",
  full_name: "",
  role: "kasir",
};

export function UsersManager() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", role: "kasir" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setRows(await apiFetch<UserRow[]>("/users"));
  }

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : "Gagal memuat pengguna"),
    );
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah pengguna");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(row: UserRow) {
    setEditingId(row.id);
    setEditForm({ full_name: row.full_name, role: row.role });
  }

  async function saveEdit() {
    if (!editingId) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/users/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: UserRow) {
    setError(null);
    try {
      await apiFetch(`/users/${row.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !row.is_active }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status");
    }
  }

  return (
    <div>
      <PageHeader
        title="Pengguna"
        description="Tambah pegawai, ubah peran, dan atur status aktif."
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <form onSubmit={onSubmit} className={`${cardClassName} space-y-4`}>
          <h2 className="font-semibold text-washoe-text">Tambah pengguna</h2>
          <Field label="Nama">
            <input
              className={inputClassName}
              required
              value={form.full_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, full_name: e.target.value }))
              }
            />
          </Field>
          <Field label="Email">
            <input
              className={inputClassName}
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm((f) => ({ ...f, email: e.target.value }))
              }
            />
          </Field>
          <Field label="Kata sandi">
            <PasswordInput
              className={inputClassName}
              required
              minLength={8}
              value={form.password}
              onChange={(e) =>
                setForm((f) => ({ ...f, password: e.target.value }))
              }
            />
          </Field>
          <Field label="Peran">
            <MenuSelect
              value={form.role}
              onValueChange={(next) => setForm((f) => ({ ...f, role: next }))}
              options={["owner", "admin", "kasir", "washer"].map((r) => ({
                value: r,
                label: roleLabel[r],
              }))}
            />
          </Field>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button className={buttonPrimaryClassName} disabled={saving}>
            {saving ? "Menyimpan..." : "Tambah"}
          </button>
        </form>

        <div className={tableWrapClassName}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className={tableHeadRowClassName}>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Peran</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-washoe-border-subtle last:border-0"
                >
                  <td className="px-4 py-3 text-washoe-text">
                    {editingId === row.id ? (
                      <input
                        className={inputClassName}
                        value={editForm.full_name}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            full_name: e.target.value,
                          }))
                        }
                      />
                    ) : (
                      row.full_name
                    )}
                  </td>
                  <td className="px-4 py-3 text-washoe-text-secondary">
                    {row.email}
                  </td>
                  <td className="px-4 py-3">
                    {editingId === row.id ? (
                      <MenuSelect
                        value={editForm.role}
                        onValueChange={(next) =>
                          setEditForm((f) => ({ ...f, role: next }))
                        }
                        options={["owner", "admin", "kasir", "washer"].map(
                          (r) => ({ value: r, label: roleLabel[r] }),
                        )}
                        aria-label="Peran"
                      />
                    ) : (
                      (roleLabel[row.role] ?? row.role)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.is_active ? "Aktif" : "Nonaktif"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {editingId === row.id ? (
                        <>
                          <button
                            type="button"
                            className={buttonPrimaryClassName}
                            disabled={saving}
                            onClick={() => void saveEdit()}
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            className={buttonGhostClassName}
                            onClick={() => setEditingId(null)}
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="text-washoe-primary hover:underline"
                          onClick={() => startEdit(row)}
                        >
                          Ubah
                        </button>
                      )}
                      <button
                        type="button"
                        className={buttonGhostClassName}
                        onClick={() => void toggleActive(row)}
                      >
                        {row.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
