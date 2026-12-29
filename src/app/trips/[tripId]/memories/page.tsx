import { Suspense } from "react";
import { Memories } from "@/components/memories/Memories";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading…</p>}>
      <Memories />
    </Suspense>
  );
}
