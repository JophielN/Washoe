import { Suspense } from "react";
import { CustomerAuthForm } from "@/components/auth/customer-auth-form";
import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";

export default function CustomerLoginPage() {
  return (
    <CustomerAuthShell
      title="Masuk"
      subtitle="Masuk untuk reservasi, lacak status, atau lihat riwayat akun."
    >
      <Suspense
        fallback={
          <p className="text-sm text-washoe-text-muted">Memuat...</p>
        }
      >
        <CustomerAuthForm mode="masuk" />
      </Suspense>
    </CustomerAuthShell>
  );
}
