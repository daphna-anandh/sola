import type { Metadata } from "next";
import { ThemePreview } from "@/components/ThemePreview";
import { themes } from "@/config/themes";

export const metadata: Metadata = { title: "Themes | SOLA" };

export default function Themes() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="font-serif text-4xl">Eight moods for your trips</h1>
      <p className="mt-2">Each trip gets its own.</p>
      <div className="mt-8 grid items-start gap-6 sm:grid-cols-2">
        {themes.map((t) => <ThemePreview key={t.id} theme={t} />)}
      </div>
    </main>
  );
}
