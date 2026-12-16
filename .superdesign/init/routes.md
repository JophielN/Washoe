# Routes — Washoe POS (`apps/web`)

Framework: Next.js App Router under `apps/web/src/app/`.

| Path | Page file | Layout | Summary |
|------|-----------|--------|---------|
| `/` | `apps/web/src/app/(app)/page.tsx` | root + `(app)` shell | Dashboard: greeting, KPI cards, weekly sales chart, work progress, recent orders |
| `/kasir` | `apps/web/src/app/(app)/kasir/page.tsx` | root + `(app)` | POS cashier — wraps `KasirPage` |
| `/pesanan` | `apps/web/src/app/(app)/pesanan/page.tsx` | root + `(app)` | Orders list — wraps `OrdersListPage` |
| `/pesanan/detail` | `apps/web/src/app/(app)/pesanan/detail/page.tsx` | root + `(app)` | Order detail (Suspense) — wraps `OrderDetailPage` |
| `/antrean` | `apps/web/src/app/(app)/antrean/page.tsx` | root + `(app)` | Wash queue — wraps `QueuePage` |
| `/pengambilan` | `apps/web/src/app/(app)/pengambilan/page.tsx` | root + `(app)` | Pickup — wraps `PickupPage` |
| `/pembayaran` | `apps/web/src/app/(app)/pembayaran/page.tsx` | root + `(app)` | Payments — wraps `PaymentsPage` |
| `/nota` | `apps/web/src/app/(app)/nota/page.tsx` | root + `(app)` | Receipts & tags — wraps `NotaPage` |
| `/pelanggan` | `apps/web/src/app/(app)/pelanggan/page.tsx` | root + `(app)` | Customers CRUD — wraps `CustomersManager` |
| `/jasa` | `apps/web/src/app/(app)/jasa/page.tsx` | root + `(app)` | Wash services — wraps `ServicesManager` |
| `/produk` | `apps/web/src/app/(app)/produk/page.tsx` | root + `(app)` | Products — wraps `ProductsManager` |
| `/kategori` | `apps/web/src/app/(app)/kategori/page.tsx` | root + `(app)` | Categories — wraps `CategoriesManager` |
| `/pemasok` | `apps/web/src/app/(app)/pemasok/page.tsx` | root + `(app)` | Suppliers — wraps `SuppliersManager` |
| `/inventori/barang-masuk` | `apps/web/src/app/(app)/inventori/barang-masuk/page.tsx` | root + `(app)` | Stock receive — wraps `ReceiveStockPage` |
| `/inventori/kartu-stok` | `apps/web/src/app/(app)/inventori/kartu-stok/page.tsx` | root + `(app)` | Stock card — wraps `StockCardPage` |
| `/inventori/penyesuaian` | `apps/web/src/app/(app)/inventori/penyesuaian/page.tsx` | root + `(app)` | Stock adjust — wraps `AdjustStockPage` |
| `/inventori/opname` | `apps/web/src/app/(app)/inventori/opname/page.tsx` | root + `(app)` | Stock opname — wraps `OpnamePage` |
| `/inventori/pemakaian` | `apps/web/src/app/(app)/inventori/pemakaian/page.tsx` | root + `(app)` | Material consume — wraps `ConsumeStockPage` |
| `/laporan` | `apps/web/src/app/(app)/laporan/page.tsx` | root + `(app)` | Reports — wraps `ReportsPage` |
| `/pengguna` | `apps/web/src/app/(app)/pengguna/page.tsx` | root + `(app)` | Users — wraps `UsersManager` |
| `/pengaturan` | `apps/web/src/app/(app)/pengaturan/page.tsx` | root + `(app)` | Store settings — wraps `SettingsPage` |
| `/kata-sandi` | `apps/web/src/app/(app)/kata-sandi/page.tsx` | root + `(app)` | Change password — wraps `ChangePasswordPage` |
| `/login` | `apps/web/src/app/login/page.tsx` | root only | Staff sign-in (brand + `LoginForm`), no sidebar |
| `/lacak` | `apps/web/src/app/lacak/page.tsx` | root only | Public shoe status tracking by tag or phone |

## Layout files

- `apps/web/src/app/layout.tsx` — root (font, metadata, globals)
- `apps/web/src/app/(app)/layout.tsx` — AuthProvider + Sidebar + Topbar shell

## Route groups

- `(app)` — authenticated POS/WMS UI (URL has no `(app)` segment)
- Outside `(app)`: `/login`, `/lacak`
