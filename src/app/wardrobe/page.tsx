import type { Metadata } from "next";
import { Suspense } from "react";
import { Wardrobe } from "@/components/wardrobe/Wardrobe";

export const metadata: Metadata = { title: "My wardrobe | SOLA" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-10 text-center">Loading your wardrobe…</p>}>
      <Wardrobe />
    </Suspense>
  );
}
