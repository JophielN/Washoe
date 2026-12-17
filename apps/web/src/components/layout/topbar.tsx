"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { roleLabel } from "@/lib/format";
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
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-washoe-border bg-washoe-bg/90 px-8 py-4 backdrop-blur">
      <p className="text-sm text-washoe-text-muted">
        Washoe{" "}
        <span className="text-washoe-text-secondary">/</span>{" "}
        <span className="font-medium text-washoe-text">{pageLabel}</span>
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
            <p className="text-xs text-washoe-text-muted">
              {user ? roleLabel[user.role] : "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="ml-2 rounded-lg border border-washoe-border px-2.5 py-1.5 text-xs text-washoe-text-secondary hover:text-washoe-text"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
