import { Suspense } from "react";
import { KasirPage } from "@/components/pos/kasir-page";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-washoe-text-muted">Memuat...</p>}>
      <KasirPage />
    </Suspense>
  );
}
