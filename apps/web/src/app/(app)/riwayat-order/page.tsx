import { Suspense } from "react";
import { CustomerHistoryPage } from "@/components/pos/customer-history-page";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-washoe-text-muted">Memuat...</p>}>
      <CustomerHistoryPage />
    </Suspense>
  );
}
