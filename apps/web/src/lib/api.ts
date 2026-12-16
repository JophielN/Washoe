import { clearToken, getToken } from "@/lib/auth";
import { getApiUrl } from "@/lib/public-url";

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    // Token kedaluwarsa / tidak valid → hapus supaya diarahkan ke halaman login
    if (response.status === 401 && getToken()) clearToken();
    const body = await response.text();
    throw new Error(friendlyApiError(body, response.status));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/** Extract Nest/JSON error into a short human message. */
export function friendlyApiError(raw: string, status?: number): string {
  const fallback =
    status === 404
      ? "Data tidak ditemukan"
      : status === 401 || status === 403
        ? "Tidak diizinkan"
        : "Terjadi kesalahan. Coba lagi.";
  if (!raw?.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw) as {
      message?: string | string[];
      error?: string;
    };
    if (Array.isArray(parsed.message)) {
      return parsed.message.filter(Boolean).join(", ") || fallback;
    }
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // not JSON — if it looks like JSON dump still, fall back
    if (raw.trim().startsWith("{")) return fallback;
  }
  return raw.length > 180 ? fallback : raw;
}

/** Authenticated calls (staf & pelanggan) — memakai token dari cookie. */
export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const token = getToken();
  const apiUrl = getApiUrl();

  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
    cache: "no-store",
  });

  return parseResponse<T>(response);
}

/** Public customer-site calls (no auth wait). */
export async function publicApiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const apiUrl = getApiUrl();
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  return parseResponse<T>(response);
}
