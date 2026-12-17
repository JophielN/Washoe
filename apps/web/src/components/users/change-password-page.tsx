"use client";

import { FormEvent, useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import {
  Field,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

export function ChangePasswordPage() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("Kata sandi baru minimal 8 karakter");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi tidak sama");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: current,
          new_password: password,
        }),
      });
      setCurrent("");
      setPassword("");
      setConfirm("");
      setMessage("Kata sandi berhasil diubah.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengubah kata sandi",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Kata sandi"
        description="Ganti kata sandi akun yang sedang login."
      />
      <form
        onSubmit={onSubmit}
        className="max-w-md space-y-4 rounded-2xl border border-washoe-border bg-washoe-surface p-5 shadow-sm"
      >
        <Field label="Kata sandi lama">
          <PasswordInput
            className={inputClassName}
            required
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </Field>
        <Field label="Kata sandi baru">
          <PasswordInput
            className={inputClassName}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Konfirmasi">
          <PasswordInput
            className={inputClassName}
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? (
          <p className="text-sm text-washoe-success">{message}</p>
        ) : null}
        <button className={buttonPrimaryClassName} disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan"}
        </button>
      </form>
    </div>
  );
}
