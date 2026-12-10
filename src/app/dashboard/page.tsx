import type { Metadata } from "next";
import { Dashboard } from "@/components/trips/Dashboard";

export const metadata: Metadata = { title: "My trips | SOLA" };

export default function Page() {
  return <Dashboard />;
}
