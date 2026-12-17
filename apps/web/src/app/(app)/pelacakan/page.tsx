import { Suspense } from "react";
import { AdminTrackingPage } from "@/components/pos/admin-tracking-page";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-washoe-text-muted">Memuat...</p>}>
      <AdminTrackingPage />
    </Suspense>
  );
}
