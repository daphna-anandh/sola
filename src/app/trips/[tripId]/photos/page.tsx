import { Suspense } from "react";
import { Photos } from "@/components/photos/Photos";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading…</p>}>
      <Photos />
    </Suspense>
  );
}
