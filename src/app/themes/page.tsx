import type { Metadata } from "next";
import { ThemePreview } from "@/components/ThemePreview";
import { themes } from "@/config/themes";

export const metadata: Metadata = { title: "Themes | SOLA" };

export default function Themes() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-serif text-lg italic text-[#ad746e]">pick the palette that feels like you</p>
      <h1 className="mt-1 font-serif text-4xl text-[#26433e]">Eight moods for your trips</h1>
      <p className="mt-2 text-[#53645e]">A tiny world of its own for every getaway.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {themes.map((t) => <ThemePreview key={t.id} theme={t} />)}
      </div>
    </main>
  );
}
