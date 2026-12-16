import fs from "node:fs";
import path from "node:path";

const outPath = path.resolve("docs/ERD_Washoe_Actual.drawio");
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const tables = [
  {
    id: "profiles",
    x: 40,
    y: 60,
    w: 270,
    cols: [
      ["PK", "id", "uuid → auth.users"],
      ["", "email", "text UNIQUE"],
      ["", "full_name", "text"],
      ["", "role", "enum(owner|admin|kasir|washer)"],
      ["", "is_active", "boolean"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "customers",
    x: 40,
    y: 360,
    w: 250,
    cols: [
      ["PK", "id", "uuid"],
      ["", "phone", "text UNIQUE"],
      ["", "full_name", "text"],
      ["", "notes", "text"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "store_settings",
    x: 40,
    y: 620,
    w: 270,
    cols: [
      ["PK", "id", "int (=1)"],
      ["", "store_name", "text"],
      ["", "address", "text"],
      ["", "phone", "text"],
      ["", "note_footer", "text"],
      ["", "open_time", "text"],
      ["", "close_time", "text"],
      ["", "tracking_enabled", "boolean"],
      ["FK", "updated_by", "uuid → profiles"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "services",
    x: 380,
    y: 60,
    w: 260,
    cols: [
      ["PK", "id", "uuid"],
      ["", "name", "text"],
      ["", "description", "text"],
      ["", "price", "numeric(12,2)"],
      ["", "estimated_minutes", "integer"],
      ["", "is_active", "boolean"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "product_categories",
    x: 380,
    y: 380,
    w: 250,
    cols: [
      ["PK", "id", "uuid"],
      ["", "name", "text UNIQUE"],
      ["", "description", "text"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "suppliers",
    x: 380,
    y: 560,
    w: 250,
    cols: [
      ["PK", "id", "uuid"],
      ["", "name", "text"],
      ["", "contact_name", "text"],
      ["", "phone", "text"],
      ["", "email", "text"],
      ["", "address", "text"],
      ["", "notes", "text"],
      ["", "is_active", "boolean"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "products",
    x: 710,
    y: 60,
    w: 290,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "category_id", "uuid → product_categories"],
      ["", "sku", "text UNIQUE"],
      ["", "barcode", "text UNIQUE"],
      ["", "name", "text"],
      ["", "description", "text"],
      ["", "sell_price", "numeric(12,2)"],
      ["", "cost_price", "numeric(12,2)"],
      ["", "stock_qty", "integer"],
      ["", "min_stock_qty", "integer"],
      ["", "product_kind", "text(sellable|consumable)"],
      ["", "is_active", "boolean"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "orders",
    x: 1080,
    y: 60,
    w: 300,
    cols: [
      ["PK", "id", "uuid"],
      ["", "order_number", "text UNIQUE"],
      ["FK", "customer_id", "uuid → customers"],
      ["FK", "cashier_id", "uuid → profiles"],
      ["", "subtotal", "numeric(12,2)"],
      ["", "discount_amount", "numeric(12,2)"],
      ["", "total_amount", "numeric(12,2)"],
      ["", "paid_amount", "numeric(12,2)"],
      ["", "payment_status", "enum(unpaid|partial|paid|cancelled)"],
      ["", "notes", "text"],
      ["", "cancelled_at", "timestamptz"],
      ["", "cancel_reason", "text"],
      ["", "created_at", "timestamptz"],
      ["", "updated_at", "timestamptz"],
    ],
  },
  {
    id: "order_items",
    x: 1080,
    y: 520,
    w: 300,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "order_id", "uuid → orders"],
      ["", "item_type", "enum(service|product)"],
      ["FK", "service_id", "uuid → services"],
      ["FK", "product_id", "uuid → products"],
      ["", "description", "text"],
      ["", "quantity", "integer"],
      ["", "unit_price", "numeric(12,2)"],
      ["", "line_total", "numeric(12,2)"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "shoe_items",
    x: 1460,
    y: 520,
    w: 300,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "order_item_id", "uuid → order_items"],
      ["", "tag_number", "text UNIQUE"],
      ["", "brand", "text"],
      ["", "color", "text"],
      ["", "condition_notes", "text"],
      ["", "photo_url", "text"],
      [
        "",
        "status",
        "enum(queued|washing|finishing|ready|picked_up|cancelled)",
      ],
      ["", "status_updated_at", "timestamptz"],
      ["FK", "status_updated_by", "uuid → profiles"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "payments",
    x: 1460,
    y: 60,
    w: 280,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "order_id", "uuid → orders"],
      ["", "amount", "numeric(12,2)"],
      ["", "method", "enum(cash|qris|transfer|debit)"],
      ["", "reference_code", "text"],
      ["FK", "received_by", "uuid → profiles"],
      ["", "paid_at", "timestamptz"],
      ["", "notes", "text"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "stock_movements",
    x: 710,
    y: 540,
    w: 300,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "product_id", "uuid → products"],
      ["", "movement_type", "enum(in|out|adjustment|sale|opname)"],
      ["", "quantity", "integer"],
      ["", "balance_after", "integer"],
      ["", "unit_cost", "numeric(12,2)"],
      ["FK", "supplier_id", "uuid → suppliers"],
      ["FK", "order_id", "uuid → orders"],
      ["", "notes", "text"],
      ["FK", "created_by", "uuid → profiles"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "stock_opnames",
    x: 1460,
    y: 940,
    w: 260,
    cols: [
      ["PK", "id", "uuid"],
      ["", "note", "text"],
      ["", "status", "text(draft|posted)"],
      ["FK", "created_by", "uuid → profiles"],
      ["", "posted_at", "timestamptz"],
      ["", "created_at", "timestamptz"],
    ],
  },
  {
    id: "stock_opname_lines",
    x: 1080,
    y: 940,
    w: 290,
    cols: [
      ["PK", "id", "uuid"],
      ["FK", "opname_id", "uuid → stock_opnames"],
      ["FK", "product_id", "uuid → products"],
      ["", "system_qty", "integer"],
      ["", "physical_qty", "integer"],
      ["", "difference", "integer"],
      ["", "created_at", "timestamptz"],
    ],
  },
];

const relations = [
  ["profiles", "orders", "cashier_id", "ERone", "ERzeroToMany"],
  ["customers", "orders", "customer_id", "ERzeroToOne", "ERzeroToMany"],
  ["orders", "order_items", "order_id", "ERone", "ERoneToMany"],
  ["orders", "payments", "order_id", "ERone", "ERzeroToMany"],
  ["services", "order_items", "service_id", "ERzeroToOne", "ERzeroToMany"],
  ["products", "order_items", "product_id", "ERzeroToOne", "ERzeroToMany"],
  ["order_items", "shoe_items", "order_item_id", "ERone", "ERzeroToMany"],
  ["profiles", "shoe_items", "status_updated_by", "ERzeroToOne", "ERzeroToMany"],
  ["profiles", "payments", "received_by", "ERzeroToOne", "ERzeroToMany"],
  [
    "product_categories",
    "products",
    "category_id",
    "ERzeroToOne",
    "ERzeroToMany",
  ],
  ["products", "stock_movements", "product_id", "ERone", "ERzeroToMany"],
  ["suppliers", "stock_movements", "supplier_id", "ERzeroToOne", "ERzeroToMany"],
  ["orders", "stock_movements", "order_id", "ERzeroToOne", "ERzeroToMany"],
  ["profiles", "stock_movements", "created_by", "ERzeroToOne", "ERzeroToMany"],
  ["profiles", "stock_opnames", "created_by", "ERzeroToOne", "ERzeroToMany"],
  [
    "stock_opnames",
    "stock_opname_lines",
    "opname_id",
    "ERone",
    "ERoneToMany",
  ],
  ["products", "stock_opname_lines", "product_id", "ERone", "ERzeroToMany"],
  ["profiles", "store_settings", "updated_by", "ERzeroToOne", "ERzeroToOne"],
];

function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const headerH = 32;
const rowH = 22;
let cells = "";

for (const t of tables) {
  const h = headerH + t.cols.length * rowH + 4;
  cells += `<mxCell id="${t.id}" value="${esc(t.id)}" style="swimlane;fontStyle=1;align=center;verticalAlign=middle;childLayout=stackLayout;horizontal=1;startSize=${headerH};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;fillColor=#1B2838;strokeColor=#3B82F6;fontColor=#FFFFFF;fontSize=13;fontFamily=Helvetica;rounded=1;arcSize=6;" vertex="1" parent="1">
          <mxGeometry x="${t.x}" y="${t.y}" width="${t.w}" height="${h}" as="geometry"/>
        </mxCell>
`;
  t.cols.forEach((c, i) => {
    const [kind, name, typ] = c;
    const badge = kind ? `[${kind}] ` : "";
    const fill =
      kind === "PK" ? "#0F172A" : kind === "FK" ? "#111827" : "#0B1220";
    const font =
      kind === "PK" ? "#93C5FD" : kind === "FK" ? "#86EFAC" : "#E5E7EB";
    cells += `<mxCell id="${t.id}_r${i}" value="${esc(`${badge}${name} : ${typ}`)}" style="text;strokeColor=none;fillColor=${fill};align=left;verticalAlign=middle;spacingLeft=8;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontColor=${font};fontSize=11;fontFamily=Courier New;" vertex="1" parent="${t.id}">
          <mxGeometry y="${headerH + i * rowH}" width="${t.w}" height="${rowH}" as="geometry"/>
        </mxCell>
`;
  });
}

cells += `<mxCell id="title" value="Washoe POS / WMS — ERD Aktual (sesuai migration Supabase)" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=18;fontStyle=1;fontColor=#F8FAFC;fontFamily=Helvetica;" vertex="1" parent="1">
          <mxGeometry x="40" y="10" width="900" height="30" as="geometry"/>
        </mxCell>
`;

cells += `<mxCell id="note" value="Catatan: password user ada di auth.users (Supabase), bukan di profiles. Tidak ada product_suppliers &amp; shoe_assignments." style="text;html=1;strokeColor=#334155;fillColor=#0F172A;align=left;verticalAlign=middle;fontSize=11;fontColor=#94A3B8;spacingLeft=10;rounded=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="1220" width="760" height="36" as="geometry"/>
        </mxCell>
`;

let edgeNum = 0;
for (const [from, to, label, startA, endA] of relations) {
  edgeNum += 1;
  cells += `<mxCell id="e${edgeNum}" value="${esc(label)}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;fontSize=10;fontColor=#86EFAC;strokeColor=#22C55E;strokeWidth=1.5;startArrow=${startA};startFill=0;endArrow=${endA};endFill=0;" edge="1" parent="1" source="${from}" target="${to}">
          <mxGeometry relative="1" as="geometry"/>
        </mxCell>
`;
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="app.diagrams.net" agent="Washoe2.0" version="24.7.0">
  <diagram id="washoe-erd-actual" name="Washoe ERD Aktual">
    <mxGraphModel dx="1600" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="2200" pageHeight="1400" math="0" shadow="0" background="#020617">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
${cells}      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
`;

fs.writeFileSync(outPath, xml, "utf8");
console.log(`Wrote ${outPath} (${xml.length} bytes)`);
