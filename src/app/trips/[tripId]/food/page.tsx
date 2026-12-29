import { Suspense } from "react";
import { Food } from "@/components/food/Food";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading places to eat…</p>}>
      <Food />
    </Suspense>
  );
}
