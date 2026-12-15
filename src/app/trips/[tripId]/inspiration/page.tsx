import { Suspense } from "react";
import { Inspiration } from "@/components/inspiration/Inspiration";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your boards…</p>}>
      <Inspiration />
    </Suspense>
  );
}
