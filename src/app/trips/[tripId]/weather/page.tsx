import { Suspense } from "react";
import { Weather } from "@/components/weather/Weather";

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading the weather…</p>}>
      <Weather />
    </Suspense>
  );
}
