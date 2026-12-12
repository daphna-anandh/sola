import type { Metadata } from "next";

export const metadata: Metadata = { title: "Features | SOLA" };

const cardColors = [
  "bg-[#f8e3e3]",
  "bg-[#f8efcf]",
  "bg-[#e3eddc]",
  "bg-[#e8e4f4]",
  "bg-[#f5e5d7]",
  "bg-[#e1efed]",
];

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
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-serif text-lg italic text-[#ad746e]">little by little, your travel corner grows</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-1 font-serif text-4xl text-[#26433e]">What SOLA will do</h1>
          <p className="mt-2 text-[#53645e]">These are on the way, one milestone at a time.</p>
        </div>
        <span className="rounded-full border border-white bg-white/70 px-4 py-2 text-sm text-[#75627d] shadow-sm">✧ made for daydreamers</span>
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(([icon, name, text], index) => (
          <li key={name} className={`${cardColors[index % cardColors.length]} rounded-[1.8rem] border border-white/80 p-6 shadow-[0_10px_28px_rgba(101,76,71,0.08)] transition hover:-translate-y-1`}>
            <span aria-hidden className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/75 text-3xl shadow-sm">{icon}</span>
            <h2 className="mt-4 font-serif text-xl text-[#344c43]">{name}</h2>
            <p className="mt-1 leading-6 text-[#53645e]">{text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
