import { Suspense } from "react";
import { CustomerAuthForm } from "@/components/auth/customer-auth-form";
import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";

export default function CustomerRegisterPage() {
  return (
    <CustomerAuthShell
      title="Daftar"
      subtitle="Buat akun pelanggan — wajib untuk reservasi & lacak status."
    >
      <Suspense
        fallback={
          <p className="text-sm text-washoe-text-muted">Memuat...</p>
        }
      >
        <CustomerAuthForm mode="daftar" />
      </Suspense>
    </CustomerAuthShell>
  );
}
