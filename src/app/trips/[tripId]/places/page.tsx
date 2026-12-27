import { Suspense } from "react";
import { Places } from "@/components/places/Places";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your places…</p>}>
      <Places />
    </Suspense>
  );
}
