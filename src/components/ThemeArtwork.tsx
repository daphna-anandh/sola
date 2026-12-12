import Image from "next/image";
import type { Theme } from "@/config/themes";

export function ThemeArtwork({ theme, className = "" }: { theme: Theme; className?: string }) {
  return (
    <div aria-hidden className={`theme-artwork ${className}`}>
      <Image
        src={`/themes/${theme.id}.svg`}
        alt=""
        width={480}
        height={360}
        unoptimized
        draggable={false}
        className="theme-artwork-image"
      />
    </div>
  );
}

export function ThemeSticker({ icon, position }: { icon: string; position: "top" | "side" | "bottom" }) {
  return (
    <span aria-hidden className={`theme-sticker theme-sticker--${position}`}>
      {icon}
    </span>
  );
}

export function ThemePageHeading({ theme, title, eyebrow }: { theme: Theme; title: string; eyebrow?: string }) {
  return (
    <header className="theme-page-heading">
      <div className="relative z-10 max-w-[62%]">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--accent)">{eyebrow ?? theme.name}</p>
        <h1 className="mt-1 text-3xl leading-tight sm:text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>
          {title}
        </h1>
      </div>
      <ThemeArtwork theme={theme} className="theme-page-heading-art" />
    </header>
  );
}
