import { Suspense } from "react";
import { TripWardrobe } from "@/components/wardrobe/TripWardrobe";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your wardrobe…</p>}>
      <TripWardrobe />
    </Suspense>
  );
}
