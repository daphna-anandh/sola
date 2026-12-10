import type { Metadata } from "next";
import { TripForm } from "@/components/trips/TripForm";

export const metadata: Metadata = { title: "New trip | SOLA" };

export default function Page() {
  return <TripForm />;
}
