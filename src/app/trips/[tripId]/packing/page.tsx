import { Suspense } from "react";
import { Packing } from "@/components/packing/Packing";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your packing list…</p>}>
      <Packing />
    </Suspense>
  );
}
