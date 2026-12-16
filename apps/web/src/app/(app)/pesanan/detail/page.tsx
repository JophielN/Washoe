import { Suspense } from "react";
import { OrderDetailPage } from "@/components/pos/order-detail-page";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-washoe-text-muted">Memuat...</p>}>
      <OrderDetailPage />
    </Suspense>
  );
}
