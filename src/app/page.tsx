import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <p aria-hidden className="text-4xl">🐚</p>
      <h1 className="font-serif text-5xl sm:text-6xl">Every trip deserves its own story.</h1>
      <Link href="/trips/new" className="rounded-full bg-accent px-6 py-3 font-semibold text-white">Plan a trip</Link>
      <p className="flex gap-5 text-sm"><Link href="/features" className="underline">Features</Link><Link href="/themes" className="underline">Themes</Link></p>
    </main>
  );
}
