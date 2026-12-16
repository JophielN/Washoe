# Extractable components — Washoe POS (`apps/web`)

Reusable candidates for Superdesign `DraftComponent` extraction. Source code lives in `components.md` / `layouts.md` (not duplicated here).

---

## Layout Components

## Sidebar
- Source: `apps/web/src/components/layout/sidebar.tsx`
- Category: layout
- Description: Left nav with brand “washoe.” and sectioned Lucide links
- Extractable props: `activeHref` (string, default: `/`), `visibleHrefs` (string[] | null for all)
- Hardcoded: brand mark text/color, section titles, item labels/icons from `navigation.ts`, width `w-60`, washoe color classes

## Topbar
- Source: `apps/web/src/components/layout/topbar.tsx`
- Category: layout
- Description: Page crumb label, localized date, user chip, sign-out
- Extractable props: `pageLabel` (string), `displayName` (string), `role` (string), `showSignOut` (boolean, default: true)
- Hardcoded: “Washoe Studio /” prefix, avatar size/styles, “Keluar” label, date locale `id-ID`

## AppShell
- Source: `apps/web/src/app/(app)/layout.tsx`
- Category: layout
- Description: Flex shell composing Sidebar + Topbar + main
- Extractable props: `children` (slot)
- Hardcoded: `bg-washoe-bg`, main padding `px-8 py-6`

## LoginShell
- Source: `apps/web/src/app/login/page.tsx` (page-level chrome)
- Category: layout
- Description: Centered full-viewport auth frame with brand + title
- Extractable props: `title` (string, default: “Masuk”), `subtitle` (string)
- Hardcoded: brand “washoe.”, max-width `max-w-md`, dark bg

---

## Basic Components

## PageHeader
- Source: `apps/web/src/components/ui/page-header.tsx`
- Category: basic
- Description: Title + optional description + optional action slot
- Extractable props: `title` (string), `description` (string | undefined), `action` (slot)
- Hardcoded: typography sizes/colors, `mb-6` spacing

## Field
- Source: `apps/web/src/components/ui/form.tsx` (`Field`)
- Category: basic
- Description: Labeled form field wrapper
- Extractable props: `label` (string), `children` (slot)
- Hardcoded: label `text-sm text-washoe-text-secondary`, `space-y-2`

## FormClassTokens (Input / Buttons)
- Source: `apps/web/src/components/ui/form.tsx` (`inputClassName`, `buttonPrimaryClassName`, `buttonGhostClassName`)
- Category: basic
- Description: Shared class strings for inputs and primary/ghost buttons
- Extractable props: none (style tokens); use as Button/Input variants in drafts
- Hardcoded: all Tailwind class strings (`rounded-xl`, washoe borders/primary)

## StatusBadge
- Source: `apps/web/src/components/ui/status-badge.tsx`
- Category: basic
- Description: Tone-colored status pill
- Extractable props: `label` (string), `tone` (`success` | `warning` | `info` | `neutral` | `primary`)
- Hardcoded: tone → color map, padding/radius/text size

## PlaceholderPage
- Source: `apps/web/src/components/ui/placeholder-page.tsx`
- Category: basic
- Description: Coming-soon empty state with CTA link
- Extractable props: `title`, `description`, `ctaHref` (default `/`), `ctaLabel` (default “Kembali ke Dashboard”)
- Hardcoded: “Segera hadir” eyebrow, layout spacing

## StatCard
- Source: `apps/web/src/components/dashboard/stat-card.tsx`
- Category: basic
- Description: Dashboard KPI surface (label / value / hint)
- Extractable props: `label` (string), `value` (string), `hint` (string)
- Hardcoded: card border/surface radii, typography sizes

## LoginForm
- Source: `apps/web/src/components/auth/login-form.tsx`
- Category: basic
- Description: Email/password sign-in form
- Extractable props: `defaultEmail` (string), `defaultPassword` (string), `nextHref` (string, default `/`)
- Hardcoded: field labels, button copy, demo default credentials in source

---

## Frequently co-used page patterns (feature, not primitives)

These are page-level managers/screens reused as route bodies — extract only if designing that feature as a DraftComponent:

| Name | Source | Notes |
|------|--------|-------|
| KasirPage | `apps/web/src/components/pos/kasir-page.tsx` | POS cashier |
| OrdersListPage | `apps/web/src/components/pos/orders-list-page.tsx` | Orders table |
| QueuePage | `apps/web/src/components/pos/queue-page.tsx` | Wash queue |
| CustomersManager | `apps/web/src/components/master/customers-manager.tsx` | Master CRUD |
| ProductsManager | `apps/web/src/components/master/products-manager.tsx` | Master CRUD |
| ReceiveStockPage | `apps/web/src/components/inventory/receive-stock-page.tsx` | Inventory receive |
| ReportsPage | `apps/web/src/components/reports/reports-page.tsx` | Reports |
| SettingsPage | `apps/web/src/components/settings/settings-page.tsx` | Store settings |
