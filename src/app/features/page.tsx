import type { Metadata } from "next";

export const metadata: Metadata = { title: "Features | SOLA" };

const features = [
  ["🗓️", "Itinerary", "Plan each day, hour by hour."],
  ["🧳", "Packing", "Checklists that know what your trip needs."],
  ["👗", "Wardrobe", "Plan outfits and pack them."],
  ["📌", "Inspiration", "Moodboards for every trip."],
  ["🎫", "Bookings", "Tickets and confirmations together."],
  ["💸", "Budget", "Track spending and split bills."],
  ["🗺️", "Wishlist and map", "Save places and see where they are."],
  ["📔", "Memories", "Journal, photos and a timeline."],
  ["✨", "AI help", "Suggestions you approve, and a trip recap."],
];

export default function Features() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="font-serif text-4xl">What SOLA will do</h1>
      <p className="mt-2">These are on the way, one milestone at a time.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(([icon, name, text]) => (
          <li key={name} className="rounded-3xl bg-white p-6 shadow-sm">
            <span aria-hidden className="text-3xl">{icon}</span>
            <h2 className="mt-3 font-serif text-xl">{name}</h2>
            <p className="mt-1">{text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
