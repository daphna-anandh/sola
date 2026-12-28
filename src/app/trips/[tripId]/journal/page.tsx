import { Suspense } from "react";
import { Journal } from "@/components/journal/Journal";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your journal…</p>}>
      <Journal />
    </Suspense>
  );
}
