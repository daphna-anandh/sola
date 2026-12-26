import { Suspense } from "react";
import { Budget } from "@/components/budget/Budget";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your budget…</p>}>
      <Budget />
    </Suspense>
  );
}
