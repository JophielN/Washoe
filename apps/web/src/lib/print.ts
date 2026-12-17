import { WALK_IN, paymentStatusLabel } from "@/lib/format";

export type PrintOrder = {
  order_number: string;
  created_at?: string;
  customers?: { full_name?: string; phone?: string } | null;
  total_amount: number;
  paid_amount: number;
  payment_status: string;
  discount_amount?: number;
  order_items?: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    shoe_items?: Array<{
      tag_number: string;
      brand?: string | null;
      color?: string | null;
      status?: string;
    }>;
  }>;
  payments?: Array<{ amount: number; method: string }>;
};

function money(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function buildNotaHtml(
  order: PrintOrder,
  store?: {
    store_name?: string;
    phone?: string | null;
    note_footer?: string | null;
  },
) {
  const items = order.order_items ?? [];
  const rows = items
    .map(
      (item) => `
      <tr>
        <td>${item.description} x${item.quantity}</td>
        <td style="text-align:right">${money(Number(item.line_total))}</td>
      </tr>
      ${(item.shoe_items ?? [])
        .map(
          (shoe) =>
            `<tr><td colspan="2" style="padding-left:12px;color:#555">Tag ${shoe.tag_number}${shoe.brand ? `, ${shoe.brand}` : ""}${shoe.color ? `, ${shoe.color}` : ""}</td></tr>`,
        )
        .join("")}`,
    )
    .join("");

  const storeName = store?.store_name || "WASHOE";
  const footer =
    store?.note_footer ||
    "Terima kasih sudah cuci di Washoe. IG @washoe.idn, WA +6289503312319";

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Nota ${order.order_number}</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; padding: 16px; color: #111; }
    h1 { font-size: 18px; margin: 0 0 4px; }
    .muted { color: #666; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    td { padding: 4px 0; vertical-align: top; }
    .total { margin-top: 12px; border-top: 1px dashed #999; padding-top: 8px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>${storeName}</h1>
  <div class="muted">Nota transaksi${store?.phone ? `, ${store.phone}` : ""}</div>
  <p>
    <strong>${order.order_number}</strong><br/>
    ${order.customers?.full_name ?? WALK_IN}
    ${order.customers?.phone ? `<br/>${order.customers.phone}` : ""}
  </p>
  <table>${rows}</table>
  <div class="total">
    <div>Diskon: ${money(Number(order.discount_amount || 0))}</div>
    <div><strong>Total: ${money(Number(order.total_amount))}</strong></div>
    <div>Dibayar: ${money(Number(order.paid_amount))}</div>
    <div>Status: ${paymentStatusLabel[order.payment_status] ?? order.payment_status}</div>
  </div>
  <p class="muted">${footer}</p>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
}

export async function printBrowserNota(order: PrintOrder) {
  let store:
    | {
        store_name?: string;
        phone?: string | null;
        note_footer?: string | null;
      }
    | undefined;
  try {
    const { getApiUrl } = await import("@/lib/public-url");
    const res = await fetch(`${getApiUrl()}/settings`, { cache: "no-store" });
    if (res.ok) store = await res.json();
  } catch {
    // fallback default store branding
  }
  const html = buildNotaHtml(order, store);
  const win = window.open("", "_blank", "width=420,height=720");
  if (!win) throw new Error("Popup diblokir. Izinkan popup untuk cetak.");
  win.document.write(html);
  win.document.close();
}

/** Thermal ESC/POS plain text (compatible with many USB/network printers via raw text). */
export function buildThermalEscPos(order: PrintOrder): string {
  const lines: string[] = [];
  lines.push("WASHOE POS");
  lines.push("----------------");
  lines.push(order.order_number);
  lines.push(order.customers?.full_name ?? WALK_IN);
  if (order.customers?.phone) lines.push(order.customers.phone);
  lines.push("----------------");
  for (const item of order.order_items ?? []) {
    lines.push(`${item.description} x${item.quantity}`);
    lines.push(`  ${money(Number(item.line_total))}`);
    for (const shoe of item.shoe_items ?? []) {
      lines.push(`  TAG ${shoe.tag_number}`);
    }
  }
  lines.push("----------------");
  lines.push(`TOTAL ${money(Number(order.total_amount))}`);
  lines.push(`BAYAR ${money(Number(order.paid_amount))}`);
  lines.push(
    `STATUS ${(paymentStatusLabel[order.payment_status] ?? order.payment_status).toUpperCase()}`,
  );
  lines.push("Terima kasih");
  lines.push("\n\n\n");
  return lines.join("\n");
}

export function downloadThermalNota(order: PrintOrder) {
  const content = buildThermalEscPos(order);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nota-${order.order_number}-thermal.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printTags(order: PrintOrder) {
  const shoes =
    order.order_items?.flatMap((item) =>
      (item.shoe_items ?? []).map((shoe) => ({
        ...shoe,
        service: item.description,
      })),
    ) ?? [];

  const cards = shoes
    .map(
      (shoe) => `
      <div class="tag">
        <div class="brand">WASHOE</div>
        <div class="number">${shoe.tag_number}</div>
        <div class="meta">${shoe.service}</div>
        <div class="meta">${order.order_number}</div>
      </div>`,
    )
    .join("");

  const html = `<!doctype html><html><head><title>Tag</title>
  <style>
    body{font-family:Arial,sans-serif;padding:12px}
    .tag{border:1px solid #111;width:220px;padding:12px;margin:0 12px 12px 0;display:inline-block}
    .brand{font-weight:700}
    .number{font-size:28px;font-weight:700;letter-spacing:1px;margin:8px 0}
    .meta{font-size:12px;color:#444}
    @media print{.tag{break-inside:avoid}}
  </style></head><body>${cards}<script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open("", "_blank", "width=800,height=600");
  if (!win) throw new Error("Popup diblokir.");
  win.document.write(html);
  win.document.close();
}
