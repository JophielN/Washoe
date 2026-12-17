"use client";

import { FormEvent, useState } from "react";
import {
  PeriodPicker,
  periodOf,
  type Period,
} from "@/components/reports/period-picker";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { MenuSelect } from "@/components/ui/menu-select";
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
import { apiFetch } from "@/lib/api";
import {
  dateKey,
  expenseCategoryLabel,
  formatDate,
  formatRupiah,
} from "@/lib/format";
import { useApi } from "@/lib/use-api";

type Expense = {
  id: string;
  expense_date: string;
  category: string;
  description: string | null;
  amount: number;
};

const emptyForm = () => ({
  expense_date: dateKey(),
  category: "bahan",
  description: "",
  amount: "",
});

export function ExpensesPage() {
  const ask = useConfirm();
  const [period, setPeriod] = useState<Period>(() => periodOf("bulan"));
  const { data, error, loading, reload } = useApi<Expense[]>(
    `/expenses?from=${period.from}&to=${period.to}`,
  );
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rows = data ?? [];
  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch(editingId ? `/expenses/${editingId}` : "/expenses", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      resetForm();
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan pengeluaran",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(row: Expense) {
    const ok = await ask({
      title: "Hapus pengeluaran ini?",
      description: `${row.description || expenseCategoryLabel[row.category]}, ${formatRupiah(Number(row.amount))}. Laporan keuntungan ikut berubah.`,
      confirmLabel: "Hapus pengeluaran",
      danger: true,
    });
    if (ok === null) return;
    setFormError(null);
    try {
      await apiFetch(`/expenses/${row.id}`, { method: "DELETE" });
      if (editingId === row.id) resetForm();
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menghapus pengeluaran",
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengeluaran"
        description="Catat biaya operasional toko. Angkanya mengurangi keuntungan di laporan."
      />
      <div className="grid items-start grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <form onSubmit={onSubmit} className={`${cardClassName} space-y-4`}>
          <h2 className="font-semibold text-washoe-text">
            {editingId ? "Ubah pengeluaran" : "Tambah pengeluaran"}
          </h2>
          <Field label="Tanggal">
            <input
              className={inputClassName}
              type="date"
              required
              value={form.expense_date}
              onChange={(e) =>
                setForm((f) => ({ ...f, expense_date: e.target.value }))
              }
            />
          </Field>
          <Field label="Kategori">
            <MenuSelect
              value={form.category}
              onValueChange={(category) => setForm((f) => ({ ...f, category }))}
              options={Object.entries(expenseCategoryLabel).map(
                ([value, label]) => ({ value, label }),
              )}
              aria-label="Kategori"
            />
          </Field>
          <Field label="Jumlah (Rp)">
            <input
              className={inputClassName}
              type="number"
              min={1}
              required
              inputMode="numeric"
              value={form.amount}
              onChange={(e) =>
                setForm((f) => ({ ...f, amount: e.target.value }))
              }
            />
          </Field>
          <Field label="Keterangan">
            <input
              className={inputClassName}
              required
              minLength={2}
              placeholder="Contoh: sabun dan sikat"
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </Field>
          {formError ? (
            <p className="text-sm text-red-600">{formError}</p>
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

        <div className="min-w-0 space-y-4">
          <PeriodPicker value={period} onChange={setPeriod} />
          <p className="text-sm text-washoe-text-secondary">
            Total periode ini{" "}
            <span className="text-lg font-semibold text-washoe-text tabular-nums">
              {formatRupiah(total)}
            </span>
          </p>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className={tableWrapClassName}>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className={tableHeadRowClassName}>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium">Keterangan</th>
                  <th className="px-4 py-3 text-right font-medium">Jumlah</th>
                  <th className="px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-washoe-border-subtle last:border-0"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(row.expense_date)}
                    </td>
                    <td className="px-4 py-3">
                      {expenseCategoryLabel[row.category] ?? "Lainnya"}
                    </td>
                    <td className="px-4 py-3 text-washoe-text-secondary">
                      {row.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {formatRupiah(Number(row.amount))}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          className="text-washoe-primary hover:underline"
                          onClick={() => {
                            setEditingId(row.id);
                            setForm({
                              expense_date: row.expense_date.slice(0, 10),
                              category: row.category,
                              description: row.description ?? "",
                              amount: String(Number(row.amount)),
                            });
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
                      {loading
                        ? "Memuat..."
                        : "Belum ada pengeluaran di periode ini."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
