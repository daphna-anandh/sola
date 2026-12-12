import Link from "next/link";
import { BackgroundStickers } from "@/components/BackgroundStickers";
import { ThemeArtwork, ThemeSticker } from "@/components/ThemeArtwork";
import { ThemePreview } from "@/components/ThemePreview";
import { themes } from "@/config/themes";

const featuredThemes = [
  { theme: themes[0], position: "home-theme-card--tropical" },
  { theme: themes[2], position: "home-theme-card--mediterranean" },
  { theme: themes[3], position: "home-theme-card--romance" },
];

function ThemeStage() {
  return (
    <div className="home-theme-stage" aria-hidden>
      {featuredThemes.map(({ theme, position }) => (
        <article
          key={theme.id}
          className={`home-theme-card ${position}`}
          style={{ backgroundColor: theme.colors.background }}
        >
          <ThemeArtwork theme={theme} className="home-theme-card-art" />
          <ThemeSticker icon={theme.stickers[0]} position="top" />
          <ThemeSticker icon={theme.stickers[1]} position="side" />
          <ThemeSticker icon={theme.stickers[2]} position="bottom" />
          <p className="home-theme-card-label" style={{ color: theme.colors.text }}>{theme.name}</p>
        </article>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
      <BackgroundStickers />
      <div className="relative z-10">
        <section className="home-hero">
          <div className="relative z-10 mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#94655f] sm:text-sm">
              A travel planner with a mood of its own
            </p>
            <h1 className="mt-5 font-serif text-5xl leading-[1.08] text-[#26433e] sm:text-6xl lg:text-7xl">
              Every trip deserves its <span className="text-[#c4553f]">own story.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base leading-7 text-[#53645e] sm:text-lg lg:mx-0">
              Plan your days, gather the little details, and give every getaway a world that feels like yours.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/signup" className="rounded-full bg-[#c4553f] px-6 py-3 font-semibold text-white shadow-[0_6px_0_#9e4032] transition hover:-translate-y-0.5 focus-visible:outline-offset-4">
                Start your story <span aria-hidden>↗</span>
              </Link>
              <Link href="/themes" className="rounded-full border border-[#d9c8b7] bg-white/80 px-6 py-3 font-semibold text-[#38544e] transition hover:bg-white">
                Explore the themes
              </Link>
            </div>
          </div>
          <ThemeStage />
        </section>

        <section aria-labelledby="theme-moods-title" className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ad746e]">Eight little worlds</p>
              <h2 id="theme-moods-title" className="mt-2 font-serif text-3xl text-[#26433e] sm:text-4xl">
                Choose the feeling of your next trip.
              </h2>
              <p className="mt-2 max-w-2xl text-[#53645e]">
                Your theme travels with that trip alone: its own colors, keepsakes, and visual details.
              </p>
            </div>
            <Link href="/themes" className="rounded-full border border-[#d9c8b7] bg-white/80 px-4 py-2 font-semibold text-[#38544e] transition hover:bg-white">
              See the full gallery <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {themes.map((theme) => <ThemePreview key={theme.id} theme={theme} />)}
          </div>
        </section>
      </div>
    </main>
  );
}
