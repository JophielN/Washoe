/**
 * Sesi login (pengganti Supabase Auth).
 *
 * Token JWT dari API NestJS disimpan di cookie `washoe_token` supaya:
 *  - browser bisa mengirimnya sebagai `Authorization: Bearer ...` ke API, dan
 *  - middleware Next.js bisa membaca role untuk mengarahkan halaman.
 * Keamanan data tetap dijaga API: setiap request diverifikasi ulang di server.
 */
import { getApiUrl } from "@/lib/public-url";

export const AUTH_COOKIE_NAME = "washoe_token";

export type LoginUser = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
};

type LoginResponse = {
  access_token: string;
  expires_in: number;
  user: LoginUser;
};

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  for (const entry of document.cookie.split("; ")) {
    const eq = entry.indexOf("=");
    if (eq > 0 && entry.slice(0, eq) === AUTH_COOKIE_NAME) {
      return decodeURIComponent(entry.slice(eq + 1)) || null;
    }
  }
  return null;
}

export function setToken(token: string, maxAgeSeconds: number) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${Math.max(0, Math.floor(maxAgeSeconds))}; samesite=lax${secure}`;
}

export function clearToken() {
  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
}

function messageFrom(body: string, fallback: string): string {
  try {
    const parsed = JSON.parse(body) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) return parsed.message.join(", ");
    if (parsed.message) return parsed.message;
  } catch {
    // bukan JSON
  }
  return fallback;
}

/** Login staf atau pelanggan. Menyimpan token di cookie, lalu mengembalikan profil. */
export async function signIn(email: string, password: string): Promise<LoginUser> {
  const response = await fetch(`${getApiUrl()}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      messageFrom(await response.text(), "Email atau kata sandi salah"),
    );
  }
  const data = (await response.json()) as LoginResponse;
  setToken(data.access_token, data.expires_in);
  return data.user;
}

export function signOut(redirectTo = "/login") {
  clearToken();
  window.location.href = redirectTo;
}
