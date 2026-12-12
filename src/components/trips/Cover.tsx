import type { Theme } from "@/config/themes";
import { ThemeArtwork } from "@/components/ThemeArtwork";

export function Cover({ theme, src, className = "h-36" }: { theme: Theme; src: string; className?: string }) {
  if (src) {
    // A local data URL, so next/image has nothing to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`w-full object-cover ${className}`} />;
  }
  return (
    <div
      aria-hidden
      className={`relative w-full overflow-hidden ${className}`}
      style={{ background: `linear-gradient(160deg, ${theme.colors.secondary}, ${theme.colors.background})` }}
    >
      <ThemeArtwork theme={theme} className="absolute inset-[3%] z-10" />
      <span className="absolute bottom-3 left-4 z-20 rounded-full border border-white/60 bg-white/70 px-3 py-1 text-[.6rem] font-bold uppercase tracking-[.18em]">
        {theme.name} · SOLA
      </span>
    </div>
  );
}
