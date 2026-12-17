"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PasswordInput } from "@/components/ui/password-input";
import { signIn } from "@/lib/auth";
import { isCustomerRole } from "@/lib/roles";

export function LoginForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/dashboard";
  const next =
    rawNext === "/" ||
    /^\/pesan([\/?#]|$)/.test(rawNext) ||
    rawNext.startsWith("/login") ||
    rawNext.startsWith("/akun")
      ? "/dashboard"
      : rawNext;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    let me;
    try {
      me = await signIn(email, password);
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Gagal masuk");
      return;
    }

    // Pelanggan tidak boleh masuk ke POS
    window.location.assign(isCustomerRole(me.role) ? "/akun" : next);
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-md space-y-5">
      <div>
        <label className="mb-2 block text-sm text-washoe-text-secondary">
          Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-washoe-border bg-washoe-surface px-4 py-3 text-sm text-washoe-text outline-none ring-washoe-primary focus:ring-2"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-washoe-text-secondary">
          Kata sandi
        </label>
        <PasswordInput
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-washoe-border bg-washoe-surface px-4 py-3 text-sm text-washoe-text outline-none ring-washoe-primary focus:ring-2"
        />
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-washoe-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-washoe-primary-hover disabled:opacity-60"
      >
        {loading ? "Masuk..." : "Masuk"}
      </button>
    </form>
  );
}
