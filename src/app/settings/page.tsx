import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeleteAccount } from "@/components/settings/DeleteAccount";
import { ProfileForm } from "@/components/settings/ProfileForm";
import { cleanCuisines, cleanDiets, cleanFeatures } from "@/lib/food";
import { currencies, type Profile } from "@/lib/profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings | SOLA" };

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Link href="/dashboard" className="underline">← My trips</Link>
      <h1 className="mt-4 font-serif text-4xl">Settings</h1>
      <Suspense fallback={<p role="status" className="mt-6">Loading your settings…</p>}>
        <Account />
      </Suspense>
      <p className="mt-10 flex gap-4 text-sm">
        <Link href="/privacy" className="underline">Privacy</Link>
        <Link href="/terms" className="underline">Terms</Link>
      </p>
    </main>
  );
}

async function Account() {
  // Session checks read the clock, so this only renders for a real request.
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login");

  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) return <p role="alert" className="mt-6 text-red-800">Your profile couldn&apos;t be loaded. Refresh to retry.</p>;

  const initial: Profile = {
    displayName: data?.display_name ?? "",
    username: data?.username ?? "",
    homeCurrency: currencies.find((c) => c === data?.home_currency) ?? "INR",
    unitSystem: data?.unit_system === "imperial" ? "imperial" : "metric",
    diets: cleanDiets(data?.dietary_preferences?.diets),
    cuisines: cleanCuisines(data?.dietary_preferences?.cuisines),
    features: cleanFeatures(data?.dietary_preferences?.features),
    dietary: data?.dietary_preferences?.notes ?? "",
    accessibility: data?.accessibility_preferences?.notes ?? "",
  };

  return (
    <>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Profile</h2>
        <ProfileForm initial={initial} />
      </section>
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Your data</h2>
        <p className="mt-2 text-sm">Only you can see your trips. Download a copy of everything as a JSON file.</p>
        <a href="/api/export" download className="mt-3 inline-block underline">Download my data</a>
      </section>
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Delete account</h2>
        <DeleteAccount />
      </section>
    </>
  );
}
