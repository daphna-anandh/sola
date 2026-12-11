import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms | SOLA" };

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="font-serif text-4xl">Terms</h1>
      <p className="mt-2 text-sm">Last updated 11 December 2026.</p>
      <ul className="mt-6 flex list-disc flex-col gap-3 pl-5">
        <li>SOLA is a free, non-commercial student practice project, offered as it is.</li>
        <li>It may be unavailable, change or lose data. Keep your own copies of tickets and bookings.</li>
        <li>Packing and AI suggestions are ideas only. Check travel, visa, health and safety requirements with official sources.</li>
        <li>Only add content you have the right to use, and don&apos;t try to access other people&apos;s data or disrupt the service.</li>
        <li>You can delete your account at any time in Settings.</li>
      </ul>
    </main>
  );
}
