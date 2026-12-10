import { Suspense } from "react";
import { Itinerary } from "@/components/itinerary/Itinerary";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your itinerary…</p>}>
      <Itinerary />
    </Suspense>
  );
}
