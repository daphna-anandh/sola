import type { Theme } from "@/config/themes";

export function Cover({ theme, src, className = "h-36" }: { theme: Theme; src: string; className?: string }) {
  if (src) {
    // A local data URL, so next/image has nothing to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`w-full object-cover ${className}`} />;
  }
  if (theme.coverImage) {
    // Local static artwork under public/themes/.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={theme.coverImage} alt="" className={`w-full object-cover ${className}`} />;
  }
  return (
    <div
      aria-hidden
      className={`flex w-full items-center justify-center text-3xl tracking-widest ${className}`}
      style={{ background: `linear-gradient(160deg, ${theme.colors.secondary}, ${theme.colors.background})` }}
    >
      {theme.motifs.join(" ")}
    </div>
  );
}
