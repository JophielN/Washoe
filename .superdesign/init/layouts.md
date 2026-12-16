# Layouts — Washoe POS (`apps/web`)

## Overview

- **Root layout** (`apps/web/src/app/layout.tsx`): HTML shell, Plus Jakarta Sans font, globals.css. Used by all routes.
- **App shell** (`apps/web/src/app/(app)/layout.tsx`): AuthProvider + Sidebar + Topbar + main content. Used by all authenticated POS routes under `(app)`.
- **Login**: No separate `login/layout.tsx`. `/login` uses root layout only (centered full-page form, no sidebar).
- **Public tracking** (`/lacak`): Also root layout only (no app shell).

Nav structure is defined in `apps/web/src/lib/navigation.ts`.

---

## Root layout

- Path: `apps/web/src/app/layout.tsx`
- Description: Sets `lang="id"`, Plus Jakarta Sans CSS variable, metadata title “Washoe POS”

```tsx
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Washoe POS",
  description: "Sistem POS dan WMS untuk jasa cuci sepatu Washoe",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${plusJakarta.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
```

---

## App shell layout `(app)`

- Path: `apps/web/src/app/(app)/layout.tsx`
- Description: Authenticated shell — sidebar left, topbar + scrollable main

```tsx
import { AuthProvider } from "@/components/auth/auth-provider";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen bg-washoe-bg text-washoe-text">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 overflow-y-auto px-8 py-6">{children}</main>
        </div>
      </div>
    </AuthProvider>
  );
}
```

---

## Sidebar

- Path: `apps/web/src/components/layout/sidebar.tsx`
- Description: Fixed-width dark sidebar with brand “washoe.” and role-filtered nav sections from `navigation`

```tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { navigation } from "@/lib/navigation";
import { canAccess } from "@/lib/roles";

export function Sidebar() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-washoe-border bg-washoe-sidebar">
      <div className="px-5 py-5">
        <Link href="/" className="text-[1.35rem] font-semibold tracking-tight text-white">
          washoe<span className="text-washoe-primary">.</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {navigation.map((section) => {
          const items = section.items.filter((item) => {
            // SSR + first paint: tampilkan semua agar tidak hydration mismatch.
            if (!mounted || loading) return true;
            if (!user) return false;
            return canAccess(user.role, item.href);
          });
          if (items.length === 0) return null;

          return (
            <div key={section.title}>
              <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-washoe-text-muted">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={[
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                          active
                            ? "bg-washoe-primary text-white"
                            : "text-washoe-text-secondary hover:bg-washoe-surface hover:text-white",
                        ].join(" ")}
                      >
                        <Icon className="size-[16px] shrink-0 opacity-90" strokeWidth={1.75} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
```

---

## Topbar

- Path: `apps/web/src/components/layout/topbar.tsx`
- Description: Breadcrumb-style page label, ID date, user avatar initials, role, sign-out

```tsx
"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { findNavLabel } from "@/lib/navigation";

function formatHeaderDate(date = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Topbar() {
  const pathname = usePathname();
  const pageLabel = findNavLabel(pathname);
  const { user, signOut } = useAuth();

  const displayName = user?.fullName ?? "Pengguna";

  return (
    <header className="flex items-center justify-between border-b border-washoe-border-subtle px-8 py-4">
      <p className="text-sm text-washoe-text-secondary">
        Washoe Studio{" "}
        <span className="text-washoe-text-muted">/</span>{" "}
        <span className="text-washoe-text">{pageLabel}</span>
      </p>

      <div className="flex items-center gap-4">
        <p className="text-sm text-washoe-text-secondary" suppressHydrationWarning>
          {formatHeaderDate()}
        </p>
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-full bg-washoe-primary text-xs font-semibold text-white">
            {initials(displayName) || "U"}
          </div>
          <div className="leading-tight">
            <p className="text-sm font-medium text-washoe-text">{displayName}</p>
            <p className="text-xs capitalize text-washoe-text-muted">
              {user?.role ?? "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="ml-2 rounded-lg border border-washoe-border px-2.5 py-1.5 text-xs text-washoe-text-secondary hover:text-white"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
```

---

## Navigation structure

- Path: `apps/web/src/lib/navigation.ts`
- Description: Sidebar sections (Utama, Master Data, Inventori, Manajemen) + `findNavLabel` for topbar

```ts
import {
  LayoutDashboard,
  Monitor,
  ClipboardList,
  FileSearch,
  Waves,
  PackageCheck,
  Wallet,
  Tag,
  Users,
  Shirt,
  Package,
  Folders,
  Truck,
  ArrowDownToLine,
  NotebookTabs,
  SlidersHorizontal,
  ClipboardCheck,
  FlaskConical,
  BarChart3,
  UserCog,
  Settings,
  KeyRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const navigation: NavSection[] = [
  {
    title: "Utama",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Kasir", href: "/kasir", icon: Monitor },
      { label: "Pesanan", href: "/pesanan", icon: ClipboardList },
      { label: "Detail pesanan", href: "/pesanan/detail", icon: FileSearch },
      { label: "Antrean cuci", href: "/antrean", icon: Waves },
      { label: "Pengambilan", href: "/pengambilan", icon: PackageCheck },
      { label: "Pembayaran", href: "/pembayaran", icon: Wallet },
      { label: "Nota & tag", href: "/nota", icon: Tag },
    ],
  },
  {
    title: "Master Data",
    items: [
      { label: "Pelanggan", href: "/pelanggan", icon: Users },
      { label: "Jasa cuci", href: "/jasa", icon: Shirt },
      { label: "Produk", href: "/produk", icon: Package },
      { label: "Kategori", href: "/kategori", icon: Folders },
      { label: "Pemasok", href: "/pemasok", icon: Truck },
    ],
  },
  {
    title: "Inventori",
    items: [
      { label: "Barang masuk", href: "/inventori/barang-masuk", icon: ArrowDownToLine },
      { label: "Kartu stok", href: "/inventori/kartu-stok", icon: NotebookTabs },
      { label: "Penyesuaian", href: "/inventori/penyesuaian", icon: SlidersHorizontal },
      { label: "Stock opname", href: "/inventori/opname", icon: ClipboardCheck },
      { label: "Pemakaian bahan", href: "/inventori/pemakaian", icon: FlaskConical },
    ],
  },
  {
    title: "Manajemen",
    items: [
      { label: "Laporan", href: "/laporan", icon: BarChart3 },
      { label: "Pengguna", href: "/pengguna", icon: UserCog },
      { label: "Pengaturan", href: "/pengaturan", icon: Settings },
      { label: "Kata sandi", href: "/kata-sandi", icon: KeyRound },
    ],
  },
];

export function findNavLabel(pathname: string): string {
  for (const section of navigation) {
    for (const item of section.items) {
      if (item.href === pathname) return item.label;
    }
  }
  return "Dashboard";
}
```

---

## Login layout note

There is **no** `apps/web/src/app/login/layout.tsx`. Login page renders a full-viewport centered brand + form against `bg-washoe-bg` inside the root layout only (no Sidebar/Topbar).
