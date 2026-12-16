"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { publicApiFetch } from "@/lib/api";
import { setToken, signIn } from "@/lib/auth";

type Mode = "masuk" | "daftar";

type CustomerAuthFormProps = {
  mode: Mode;
};

function safeNext(raw: string | null): string {
  if (!raw) return "/akun";
  if (raw.startsWith("/akun/masuk") || raw.startsWith("/akun/daftar")) {
    return "/akun";
  }
  if (raw.startsWith("/login") || raw.startsWith("/dashboard")) {
    return "/akun";
  }
  if (
    raw === "/" ||
    raw.startsWith("/#") ||
    raw.startsWith("/lacak") ||
    raw.startsWith("/akun") ||
    /^\/pesan([\/?#]|$)/.test(raw)
  ) {
    return raw;
  }
  return "/akun";
}

export function CustomerAuthForm({ mode }: CustomerAuthFormProps) {
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const nextQs = `?next=${encodeURIComponent(next)}`;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === "daftar") {
        // Daftar langsung mengembalikan token, jadi pelanggan otomatis masuk
        const created = await publicApiFetch<{
          access_token: string;
          expires_in: number;
        }>("/auth/customer/register", {
          method: "POST",
          body: JSON.stringify({
            full_name: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
            password,
          }),
        });
        setToken(created.access_token, created.expires_in);
      } else {
        await signIn(email, password);
      }

      window.location.assign(next);
    } catch (err) {
      let message =
        err instanceof Error ? err.message : "Gagal memproses";
      try {
        const parsed = JSON.parse(message) as
          | { message?: string | string[] }
          | Array<{ constraints?: Record<string, string> }>;
        if (Array.isArray(parsed)) {
          message =
            parsed
              .map((item) =>
                item.constraints
                  ? Object.values(item.constraints).join(", ")
                  : "",
              )
              .filter(Boolean)
              .join("; ") || message;
        } else if (parsed.message) {
          message = Array.isArray(parsed.message)
            ? parsed.message.join(", ")
            : parsed.message;
        }
      } catch {
        // keep raw message
      }
      setError(message);
      setLoading(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-white/50 bg-white/70 px-4 py-3 text-sm text-washoe-text outline-none ring-washoe-primary backdrop-blur focus:ring-2";

  return (
    <form onSubmit={onSubmit} className="w-full space-y-4">
      {mode === "daftar" ? (
        <>
          <div>
            <label className="mb-2 block text-sm text-washoe-text-secondary">
              Nama lengkap
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={fieldClass}
              placeholder="Nama Anda"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm text-washoe-text-secondary">
              Nomor HP / WhatsApp
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={fieldClass}
              placeholder="08xxxxxxxxxx"
              inputMode="tel"
            />
          </div>
        </>
      ) : null}

      <div>
        <label className="mb-2 block text-sm text-washoe-text-secondary">
          Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
          placeholder="nama@email.com"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-washoe-text-secondary">
          Kata sandi
        </label>
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
          placeholder={mode === "daftar" ? "Minimal 8 karakter" : ""}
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
        {loading
          ? "Memproses..."
          : mode === "daftar"
            ? "Daftar"
            : "Masuk"}
      </button>

      <p className="text-center text-sm text-washoe-text-secondary">
        {mode === "daftar" ? (
          <>
            Sudah punya akun?{" "}
            <Link
              href={`/akun/masuk${nextQs}`}
              className="font-semibold text-washoe-primary hover:underline"
            >
              Masuk
            </Link>
          </>
        ) : (
          <>
            Belum punya akun?{" "}
            <Link
              href={`/akun/daftar${nextQs}`}
              className="font-semibold text-washoe-primary hover:underline"
            >
              Daftar
            </Link>
          </>
        )}
      </p>

      <p className="pt-2 text-center text-xs text-washoe-text-muted">
        <Link href="/" className="hover:text-washoe-primary">
          ← Kembali ke beranda
        </Link>
      </p>
    </form>
  );
}
