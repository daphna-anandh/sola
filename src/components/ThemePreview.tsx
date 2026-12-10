import type { CSSProperties } from "react";
import type { Theme } from "@/config/themes";

const art = {
  waves: "M0 30 Q25 10 50 30 T100 30 T150 30 T200 30 T250 30 T300 30 V60 H0Z",
  snow: "M0 60 L50 18 L85 45 L135 6 L190 48 L230 22 L300 60Z",
};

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
      className="relative flex flex-col items-center gap-3 overflow-hidden px-6 pt-8 pb-20 text-center"
    >
      <p aria-hidden className="text-2xl tracking-widest">{theme.motifs.join(" ")}</p>
      <h2 className="text-2xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>{theme.name}</h2>
      <div className="flex gap-2" aria-hidden>
        {[theme.colors.primary, theme.colors.secondary, theme.colors.accent, theme.colors.text].map((c, i) => (
          <span key={i} className="size-5 rounded-full border border-black/10" style={{ background: c }} />
        ))}
      </div>
      <p className="text-sm text-(--accent)">12 days to go · 8/20 packed</p>
      <span className="bg-(--primary) px-5 py-2 text-sm font-semibold text-(--on-primary)" style={{ borderRadius: theme.button.radius }}>
        Open trip
      </span>
      <svg aria-hidden viewBox="0 0 300 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-14 w-full">
        <path d={art[theme.art]} fill="var(--secondary)" opacity="0.7" />
      </svg>
    </article>
  );
}
