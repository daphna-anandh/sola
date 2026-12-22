import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy | SOLA" };

const sections = [
  ["What SOLA stores", "Your email address, name and password (kept as a scrambled hash by Supabase, our database and login provider), the profile details you choose to add, and your trips: destinations, dates, budgets, cover images, itineraries, booking references, notes and packing lists. Dietary and accessibility notes are optional."],
  ["Signing in with Google or Apple", "If you choose Google or Apple to log in, that provider confirms your identity and shares your email address and, if available, your name with SOLA. SOLA never sees your Google or Apple password, and the provider does not receive your trips or profile."],
  ["Where it goes", "Data is stored with Supabase in Singapore. The website is hosted by Vercel, which processes requests to it. SOLA does not sell your data or show adverts."],
  ["AI packing suggestions", "Only when you ask for suggestions, SOLA sends OpenAI the trip length, activity categories and the packing preferences you tick. It does not send your name, email, destination, notes or profile. SOLA records that a request was made and how many suggestions you kept."],
  ["Cookies and your browser", "Cookies keep you logged in. Trips saved by an earlier version of SOLA may still be in your browser's storage until you import them or clear it."],
  ["Your choices", "In Settings you can edit your profile, download your data, or delete your account. Deleting removes your account and its trips from the live database; provider backups and logs can persist for a limited time."],
] as const;

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="font-serif text-4xl">Privacy</h1>
      <p className="mt-2 text-sm">SOLA is a student practice project. Last updated 11 December 2026.</p>
      {sections.map(([title, text]) => (
        <section key={title} className="mt-6">
          <h2 className="font-serif text-2xl">{title}</h2>
          <p className="mt-2">{text}</p>
        </section>
      ))}
    </main>
  );
}
