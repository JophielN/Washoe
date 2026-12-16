import { Suspense } from "react";
import { BookingPage } from "@/components/booking/booking-page";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-washoe-text-muted">
          Memuat...
        </div>
      }
    >
      <BookingPage />
    </Suspense>
  );
}
