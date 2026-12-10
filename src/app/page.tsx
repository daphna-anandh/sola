import Link from "next/link";
import { ThemePreview } from "@/components/ThemePreview";
import { themes } from "@/config/themes";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-center gap-12 px-6 py-12 text-center">
      <section className="flex flex-col items-center gap-5">
        <p aria-hidden className="text-4xl">🐚</p>
        <h1 className="max-w-2xl font-serif text-5xl sm:text-6xl">Every trip deserves its own story.</h1>
        <p className="max-w-md text-lg">Plan it, pack for it and remember it, all in one little place. Start your first trip; more is on the way.</p>
        <Link href="/trips/new" className="rounded-full bg-accent px-6 py-3 font-semibold text-white">Plan a trip</Link>
      </section>
      <section aria-label="Theme examples" className="grid w-full gap-6 sm:grid-cols-2">
        {themes.slice(0, 2).map((t) => <ThemePreview key={t.id} theme={t} />)}
      </section>
    </main>
  );
}
