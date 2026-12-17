"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cardClassName } from "@/components/ui/form";
import { expenseCategoryLabel, formatRupiah } from "@/lib/format";

export type FinancePoint = {
  date: string;
  omzet: number;
  expense: number;
  profit: number;
};

/** Lolos uji buta warna dan kontras di atas kartu putih. */
const COLOR = { omzet: "#2f63d8", expense: "#eb6834", profit: "#0d9488" };
const AXIS = { fontSize: 12, fill: "var(--color-washoe-text-secondary)" };

const LABEL: Record<string, string> = {
  omzet: "Omzet",
  expense: "Pengeluaran",
  profit: "Keuntungan",
};

const compact = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function pointLabel(date: string, unit: string, long = false) {
  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(
    "id-ID",
    unit === "month"
      ? { month: long ? "long" : "short", year: long ? "numeric" : "2-digit" }
      : { day: "numeric", month: long ? "long" : "short" },
  );
}

type TipProps = {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>;
  unit: string;
};

function ChartTip({ active, label, payload, unit }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-washoe-border bg-washoe-surface px-3 py-2 text-sm shadow-lg">
      <p className="font-medium text-washoe-text">
        {pointLabel(String(label), unit, true)}
      </p>
      {payload.map((item) => {
        const key = String(item.dataKey) as keyof typeof COLOR;
        return (
          <p
            key={key}
            className="mt-1 flex items-center gap-2 text-washoe-text-secondary"
          >
            <span
              aria-hidden
              className="size-2.5 rounded-sm"
              style={{ background: COLOR[key] }}
            />
            {LABEL[key]}
            <span className="ml-auto pl-3 font-medium text-washoe-text tabular-nums">
              {formatRupiah(Number(item.value))}
            </span>
          </p>
        );
      })}
    </div>
  );
}

function Bars({
  rows,
  unit,
  keys,
  name,
}: {
  rows: FinancePoint[];
  unit: string;
  keys: Array<keyof typeof COLOR>;
  name: string;
}) {
  return (
    <div className="mt-4 h-64" role="img" aria-label={name}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          barGap={2}
          margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--color-washoe-border-subtle)"
          />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => pointLabel(d, unit)}
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            minTickGap={16}
          />
          <YAxis
            tickFormatter={(v: number) => compact.format(v)}
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            cursor={{ fill: "var(--color-washoe-neutral-bg)" }}
            content={(props) => <ChartTip {...(props as object)} unit={unit} />}
          />
          <ReferenceLine y={0} stroke="var(--color-washoe-border)" />
          {keys.map((key) => (
            <Bar
              key={key}
              dataKey={key}
              fill={COLOR[key]}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FinanceCharts({
  rows,
  unit,
  categories,
}: {
  rows: FinancePoint[];
  unit: string;
  categories: Array<{ category: string; amount: number }>;
}) {
  const empty = rows.every((r) => !r.omzet && !r.expense && !r.profit);
  const topCategory = Math.max(...categories.map((c) => Number(c.amount)), 1);

  return (
    <>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className={`${cardClassName} min-w-0 break-inside-avoid`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-washoe-text">
              Omzet dan pengeluaran
            </h2>
            <ul className="flex gap-4 text-sm text-washoe-text-secondary">
              {(["omzet", "expense"] as const).map((key) => (
                <li key={key} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-sm"
                    style={{ background: COLOR[key] }}
                  />
                  {LABEL[key]}
                </li>
              ))}
            </ul>
          </div>
          {empty ? (
            <p className="py-16 text-center text-sm text-washoe-text-secondary">
              Belum ada transaksi di periode ini.
            </p>
          ) : (
            <Bars
              rows={rows}
              unit={unit}
              keys={["omzet", "expense"]}
              name="Grafik omzet dan pengeluaran. Angkanya ada di tabel rincian."
            />
          )}
        </article>
        <article className={`${cardClassName} min-w-0 break-inside-avoid`}>
          <h2 className="font-semibold text-washoe-text">Keuntungan</h2>
          {empty ? (
            <p className="py-16 text-center text-sm text-washoe-text-secondary">
              Belum ada transaksi di periode ini.
            </p>
          ) : (
            <Bars
              rows={rows}
              unit={unit}
              keys={["profit"]}
              name="Grafik keuntungan. Angkanya ada di tabel rincian."
            />
          )}
        </article>
      </section>

      <section className="grid items-start gap-4 xl:grid-cols-2">
        <article className={cardClassName}>
          <h2 className="font-semibold text-washoe-text">
            Pengeluaran per kategori
          </h2>
          {categories.length === 0 ? (
            <p className="mt-3 text-sm text-washoe-text-secondary">
              Belum ada pengeluaran yang dicatat di periode ini.
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {categories.map((row) => (
                <li key={row.category}>
                  <div className="flex justify-between gap-3">
                    <span className="text-washoe-text">
                      {expenseCategoryLabel[row.category] ?? "Lainnya"}
                    </span>
                    <span className="text-washoe-text-secondary tabular-nums">
                      {formatRupiah(Number(row.amount))}
                    </span>
                  </div>
                  <div
                    aria-hidden
                    className="mt-1.5 h-2 rounded-r"
                    style={{
                      background: COLOR.expense,
                      width: `${Math.max((Number(row.amount) / topCategory) * 100, 1)}%`,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </article>
        <details className={cardClassName}>
          <summary className="cursor-pointer font-semibold text-washoe-text">
            Tabel rincian per {unit === "month" ? "bulan" : "hari"}
          </summary>
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full min-w-[420px] text-left text-sm tabular-nums">
              <thead className="sticky top-0 bg-washoe-surface text-washoe-text-secondary">
                <tr>
                  <th className="py-2 font-medium">
                    {unit === "month" ? "Bulan" : "Tanggal"}
                  </th>
                  <th className="py-2 text-right font-medium">Omzet</th>
                  <th className="py-2 text-right font-medium">Pengeluaran</th>
                  <th className="py-2 text-right font-medium">Keuntungan</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.date}
                    className="border-t border-washoe-border-subtle"
                  >
                    <td className="py-2">{pointLabel(row.date, unit, true)}</td>
                    <td className="py-2 text-right">
                      {formatRupiah(row.omzet)}
                    </td>
                    <td className="py-2 text-right">
                      {formatRupiah(row.expense)}
                    </td>
                    <td className="py-2 text-right">
                      {formatRupiah(row.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </>
  );
}
