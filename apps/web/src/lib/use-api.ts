"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

/** Muat data GET dan muat ulang saat `path` berubah. `null` = belum perlu memuat. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{
    path: string | null;
    data: T | null;
    error: string | null;
  }>({ path: null, data: null, error: null });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    try {
      const data = await apiFetch<T>(path);
      if (id === latest.current) setState({ path, data, error: null });
    } catch (err) {
      const error = err instanceof Error ? err.message : "Gagal memuat data";
      // Data dari alamat lain tidak boleh tampil di bawah pesan error ini
      if (id === latest.current) {
        setState((prev) => ({
          path,
          data: prev.path === path ? prev.data : null,
          error,
        }));
      }
    }
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return {
    data: state.data,
    error: state.error,
    loading: path !== null && state.path !== path,
    reload,
  };
}
