import fs from "node:fs";
import path from "node:path";

const outPath = path.resolve("docs/ERD_Washoe_Actual.drawio");
fs.mkdirSync(path.dirname(outPath), { recursive: true });

// Tabel, kolom, dan relasi dibaca dari schema.prisma supaya ERD selalu sama
// dengan database. Yang diatur manual hanya letak kotaknya.
const schema = fs.readFileSync("apps/api/prisma/schema.prisma", "utf8");
const POSITION = {
  profiles: [40, 60],
  store_settings: [40, 340],
  expenses: [40, 700],
  customers: [440, 60],
  services: [440, 380],
  reservations: [840, 60],
  status_logs: [840, 700],
  orders: [1240, 60],
  payments: [1640, 60],
  order_items: [1240, 560],
  shoe_items: [1640, 400],
};

const TYPE = {
  String: "text",
  Int: "integer",
  Boolean: "boolean",
  Decimal: "numeric(12,2)",
};
const enums = new Set([...schema.matchAll(/^enum (\w+)/gm)].map((m) => m[1]));
const models = [...schema.matchAll(/^model (\w+) \{\n([\s\S]*?)^\}/gm)];
const names = new Set(models.map((m) => m[1]));
const tables = [];
const relations = [];

for (const [, id, body] of models) {
  if (!POSITION[id])
    throw new Error(`Letak tabel ${id} belum diatur di POSITION`);
  const fields = body
    .split("\n")
    .map((line) => line.trim().match(/^(\w+)\s+(\w+)(\?|\[\])?\s*(.*)$/))
    .filter(Boolean)
    .map(([, name, type, mark, attrs]) => ({ name, type, mark, attrs }));
  const targets = new Map();
  for (const field of fields) {
    const key = field.attrs.match(/fields: \[(\w+)\]/)?.[1];
    if (key) targets.set(key, field.type);
  }
  const columns = fields.filter((field) => !names.has(field.type));
  for (const column of columns) {
    const target = targets.get(column.name);
    if (!target) continue;
    relations.push([
      target,
      id,
      column.name,
      column.mark === "?" ? "ERzeroToOne" : "ERone",
      column.attrs.includes("@unique") ? "ERzeroToOne" : "ERzeroToMany",
    ]);
  }
  const [x, y] = POSITION[id];
  tables.push({
    id,
    x,
    y,
    w: 300,
    cols: columns.map(({ name, type, attrs }) => {
      const base = attrs.includes("@db.Uuid")
        ? "uuid"
        : attrs.includes("@db.Date")
          ? "date"
          : type === "DateTime"
            ? "timestamptz"
            : enums.has(type)
              ? `enum ${type}`
              : (TYPE[type] ?? type);
      const target = targets.get(name);
      const kind = attrs.includes("@id") ? "PK" : target ? "FK" : "";
      const unique = attrs.includes("@unique") ? " UNIQUE" : "";
      return [kind, name, base + (target ? ` → ${target}` : "") + unique];
    }),
  });
}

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

cells += `<mxCell id="title" value="Washoe POS, ERD aktual (dari schema.prisma)" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=18;fontStyle=1;fontColor=#F8FAFC;fontFamily=Helvetica;" vertex="1" parent="1">
          <mxGeometry x="40" y="10" width="900" height="30" as="geometry"/>
        </mxCell>
`;

cells += `<mxCell id="note" value="Akun login semua peran ada di profiles. Pelanggan terhubung lewat customers.user_id, washer lewat shoe_items.assigned_to." style="text;html=1;strokeColor=#334155;fillColor=#0F172A;align=left;verticalAlign=middle;fontSize=11;fontColor=#94A3B8;spacingLeft=10;rounded=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="1080" width="760" height="36" as="geometry"/>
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
