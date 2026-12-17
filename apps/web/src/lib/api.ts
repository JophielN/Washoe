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

const OFFLINE_MESSAGE =
  "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.";

/**
 * Ambil pesan untuk pengguna dari balasan API. Balasan yang bukan JSON (halaman
 * error proxy, teks teknis) tidak pernah ditampilkan apa adanya.
 */
export function friendlyApiError(raw: string, status?: number): string {
  const fallback =
    status === 404
      ? "Data tidak ditemukan"
      : status === 401
        ? "Sesi Anda sudah berakhir. Silakan masuk lagi."
        : status === 403
          ? "Anda tidak punya akses ke fitur ini."
          : status && status >= 500
            ? "Server Washoe sedang bermasalah. Coba lagi sebentar lagi."
            : "Terjadi kesalahan. Coba lagi.";
  try {
    const { message } = JSON.parse(raw) as { message?: string | string[] };
    if (Array.isArray(message)) {
      return message.filter(Boolean).join(". ") || fallback;
    }
    return message?.trim() || fallback;
  } catch {
    return fallback;
  }
}

/** fetch() dengan pesan yang jelas kalau server tidak terjangkau. */
export async function request(url: string, init?: RequestInit) {
  try {
    return await fetch(url, { ...init, cache: "no-store" });
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
}

/** Authenticated calls (staf & pelanggan): memakai token dari cookie. */
export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const token = getToken();
  const apiUrl = getApiUrl();

  const response = await request(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  return parseResponse<T>(response);
}

/** Public customer-site calls (no auth wait). */
export async function publicApiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const apiUrl = getApiUrl();
  const response = await request(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  return parseResponse<T>(response);
}
