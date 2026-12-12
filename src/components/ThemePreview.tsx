import type { CSSProperties } from "react";
import type { Theme } from "@/config/themes";
import { ThemeArtwork, ThemeSticker } from "@/components/ThemeArtwork";

export function themeVars(t: Theme) {
  return {
    "--primary": t.colors.primary,
    "--secondary": t.colors.secondary,
    "--accent": t.colors.accent,
    "--on-primary": t.colors.onPrimary,
    background: t.colors.background,
    color: t.colors.text,
  } as CSSProperties;
}

export function ThemePreview({ theme }: { theme: Theme }) {
  return (
    <article
      style={{ ...themeVars(theme), borderRadius: theme.card.radius, border: theme.card.border, boxShadow: theme.card.shadow }}
      className="theme-preview overflow-hidden"
    >
      <div className="theme-preview-art" style={{ background: theme.colors.background }}>
        <div className="theme-preview-orbit" style={{ background: theme.colors.secondary }} />
        <ThemeArtwork theme={theme} className="theme-preview-illustration" />
        <ThemeSticker icon={theme.stickers[0]} position="top" />
        <ThemeSticker icon={theme.stickers[1]} position="side" />
        <ThemeSticker icon={theme.stickers[2]} position="bottom" />
        <span className="theme-preview-stamp" style={{ color: theme.colors.primary, borderColor: `${theme.colors.primary}66` }}>
          SOLA · TRIP MOOD
        </span>
      </div>
      <div className="theme-preview-caption">
        <h2 className="text-2xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>{theme.name}</h2>
        <div className="mt-4 flex items-center gap-2" aria-label="Theme color palette">
          {[theme.colors.primary, theme.colors.secondary, theme.colors.accent, theme.colors.text].map((color) => (
            <span key={color} className="size-4 rounded-full border border-black/10" style={{ background: color }} />
          ))}
          <span className="ml-1 text-xs font-semibold uppercase tracking-[0.12em] opacity-60">Color story</span>
        </div>
      </div>
    </article>
  );
}
