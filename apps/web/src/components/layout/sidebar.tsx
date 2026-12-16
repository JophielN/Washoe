"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { BrandMark } from "@/components/brand/brand-mark";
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
      <div className="px-5 py-7">
        <BrandMark href="/dashboard" size="md" />
        <p className="mt-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-washoe-text-muted">
          Cuci Sepatu Malang
        </p>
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
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-washoe-text-muted">
                {section.title}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={[
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-washoe-primary text-white"
                            : "text-washoe-text-secondary hover:bg-washoe-neutral-bg hover:text-washoe-text",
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
