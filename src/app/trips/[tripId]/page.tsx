import { Suspense } from "react";
import { TripView } from "@/components/trips/TripView";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your trip…</p>}>
      <TripView editing={false} />
    </Suspense>
  );
}
