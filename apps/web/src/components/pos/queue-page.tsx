"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { shoeStatusLabel } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  buttonGhostClassName,
  buttonPrimaryClassName,
  cardClassName,
} from "@/components/ui/form";

type QueueItem = {
  id: string;
  tag_number: string;
  brand: string | null;
  color: string | null;
  status: string;
  order_items?: {
    description?: string;
    orders?: {
      order_number?: string;
      customers?: { full_name?: string; phone?: string } | null;
    } | null;
  } | null;
};

const columns = ["queued", "washing", "finishing", "ready"] as const;

const nextStatus: Record<string, string> = {
  queued: "washing",
  washing: "finishing",
  finishing: "ready",
};

export function QueuePage() {
  const [rows, setRows] = useState<QueueItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setError(null);
      setRows(await apiFetch<QueueItem[]>("/queue"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat antrean");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const byStatus = useMemo(() => {
    const map: Record<string, QueueItem[]> = {
      queued: [],
      washing: [],
      finishing: [],
      ready: [],
    };
    for (const row of rows) {
      if (map[row.status]) map[row.status].push(row);
      else if (row.status !== "picked_up" && row.status !== "cancelled") {
        map.queued.push(row);
      }
    }
    return map;
  }, [rows]);

  async function advance(id: string, status: string) {
    const next = nextStatus[status];
    if (!next) return;
    try {
      await apiFetch(`/shoes/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal update status");
    }
  }

  return (
    <div>
      <PageHeader
        title="Antrean cuci"
        description="Papan status pengerjaan sepatu (tag angka)."
        action={
          <button
            type="button"
            className={buttonGhostClassName}
            onClick={() => void load()}
          >
            Refresh
          </button>
        }
      />
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 xl:grid-cols-4">
        {columns.map((status) => (
          <section key={status} className={`${cardClassName} min-h-[320px] p-4`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-washoe-text">
                {shoeStatusLabel[status] ?? status}
              </h2>
              <span className="rounded-md bg-washoe-neutral-bg px-2 py-0.5 text-xs font-medium text-washoe-text-secondary">
                {byStatus[status]?.length ?? 0}
              </span>
            </div>
            <div className="space-y-3">
              {(byStatus[status] ?? []).length === 0 ? (
                <p className="text-sm text-washoe-text-muted">Kosong</p>
              ) : (
                (byStatus[status] ?? []).map((row) => (
                  <article
                    key={row.id}
                    className="rounded-xl border border-washoe-border bg-washoe-bg p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-lg font-semibold tracking-wide text-washoe-text">
                        {row.tag_number}
                      </p>
                      <StatusBadge
                        label={shoeStatusLabel[row.status] ?? row.status}
                        tone={row.status === "ready" ? "success" : "info"}
                      />
                    </div>
                    <p className="mt-1 text-xs text-washoe-text-secondary">
                      {row.order_items?.orders?.order_number} ·{" "}
                      {row.order_items?.orders?.customers?.full_name ?? "Walk-in"}
                    </p>
                    <p className="text-xs text-washoe-text-muted">
                      {row.order_items?.description}
                      {row.brand ? ` · ${row.brand}` : ""}
                      {row.color ? ` · ${row.color}` : ""}
                    </p>
                    {nextStatus[row.status] ? (
                      <button
                        type="button"
                        className={`${buttonPrimaryClassName} mt-3 w-full`}
                        onClick={() => void advance(row.id, row.status)}
                      >
                        Lanjut → {shoeStatusLabel[nextStatus[row.status]]}
                      </button>
                    ) : (
                      <p className="mt-3 text-sm text-washoe-success">
                        Siap diambil
                      </p>
                    )}
                  </article>
                ))
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
