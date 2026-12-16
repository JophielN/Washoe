# Page dependency trees — Washoe POS (`apps/web`)

Local imports only (skip `node_modules`). Paths relative to repo root under `apps/web/`.

Shared shell for all `(app)` pages (not repeated under every tree):

```
apps/web/src/app/(app)/layout.tsx
- apps/web/src/components/auth/auth-provider.tsx
  - apps/web/src/lib/api.ts
  - apps/web/src/lib/supabase/client.ts
  - apps/web/src/lib/roles.ts
- apps/web/src/components/layout/sidebar.tsx
  - apps/web/src/components/auth/auth-provider.tsx
  - apps/web/src/lib/navigation.ts
  - apps/web/src/lib/roles.ts
- apps/web/src/components/layout/topbar.tsx
  - apps/web/src/components/auth/auth-provider.tsx
  - apps/web/src/lib/navigation.ts
```

Root layout (all routes): `apps/web/src/app/layout.tsx` → `apps/web/src/app/globals.css`

---

## / (Dashboard)

Entry: `apps/web/src/app/(app)/page.tsx`

Dependencies:
- `apps/web/src/components/auth/auth-provider.tsx` (useAuth)
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/supabase/client.ts`
  - `apps/web/src/lib/roles.ts`
- `apps/web/src/components/dashboard/stat-card.tsx`
  - `apps/web/src/lib/cn.ts`
- `apps/web/src/components/ui/status-badge.tsx`
  - `apps/web/src/lib/cn.ts`
- `apps/web/src/lib/api.ts`
- `apps/web/src/lib/format.ts`

Note: unused sibling dashboard modules exist (`recent-orders-table.tsx`, `work-progress-card.tsx`, `weekly-sales-chart.tsx`) but are not imported by the page (chart/table inlined).

---

## /kasir

Entry: `apps/web/src/app/(app)/kasir/page.tsx`

Dependencies:
- `apps/web/src/components/pos/kasir-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/format.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /pesanan

Entry: `apps/web/src/app/(app)/pesanan/page.tsx`

Dependencies:
- `apps/web/src/components/pos/orders-list-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/status-badge.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /antrean

Entry: `apps/web/src/app/(app)/antrean/page.tsx`

Dependencies:
- `apps/web/src/components/pos/queue-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/format.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/status-badge.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /inventori/barang-masuk

Entry: `apps/web/src/app/(app)/inventori/barang-masuk/page.tsx`

Dependencies:
- `apps/web/src/components/inventory/receive-stock-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/format.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /laporan

Entry: `apps/web/src/app/(app)/laporan/page.tsx`

Dependencies:
- `apps/web/src/components/reports/reports-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/format.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /pengaturan

Entry: `apps/web/src/app/(app)/pengaturan/page.tsx`

Dependencies:
- `apps/web/src/components/settings/settings-page.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /login

Entry: `apps/web/src/app/login/page.tsx`  
Layout: root only (no `(app)` shell)

Dependencies:
- `apps/web/src/components/auth/login-form.tsx`
  - `apps/web/src/lib/supabase/client.ts`

---

## /pelanggan

Entry: `apps/web/src/app/(app)/pelanggan/page.tsx`

Dependencies:
- `apps/web/src/components/master/customers-manager.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`

---

## /produk

Entry: `apps/web/src/app/(app)/produk/page.tsx`

Dependencies:
- `apps/web/src/components/master/products-manager.tsx`
  - `apps/web/src/lib/api.ts`
  - `apps/web/src/lib/format.ts`
  - `apps/web/src/components/ui/page-header.tsx`
    - `apps/web/src/lib/cn.ts`
  - `apps/web/src/components/ui/form.tsx`
    - `apps/web/src/lib/cn.ts`
