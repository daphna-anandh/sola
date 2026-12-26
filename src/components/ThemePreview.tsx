import type { CSSProperties } from "react";
import type { Theme } from "@/config/themes";

const art = {
  waves: "M0 30 Q25 10 50 30 T100 30 T150 30 T200 30 T250 30 T300 30 V60 H0Z",
  snow: "M0 60 L50 18 L85 45 L135 6 L190 48 L230 22 L300 60Z",
};

export function themeVars(t: Theme) {
  const vars = {
    "--primary": t.colors.primary,
    "--secondary": t.colors.secondary,
    "--accent": t.colors.accent,
    "--on-primary": t.colors.onPrimary,
    color: t.colors.text,
  } as CSSProperties;

  if (t.backgroundImage) {
    return {
      ...vars,
      backgroundColor: t.colors.background,
      backgroundImage: t.backgroundOverlay
        ? `${t.backgroundOverlay}, url("${t.backgroundImage}")`
        : `url("${t.backgroundImage}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }

  return { ...vars, background: t.colors.background };
}

export function ThemePreview({ theme }: { theme: Theme }) {
  if (theme.backgroundImage) {
    return (
      <article
        style={{ ...themeVars(theme), borderRadius: theme.card.radius, border: theme.card.border, boxShadow: theme.card.shadow }}
        className="relative flex flex-col items-center overflow-hidden text-center"
      >
        {theme.coverImage && (
          <div className="relative h-44 w-full overflow-hidden border-b-2 border-(--secondary)/70">
            {/* Local static asset under public/themes/. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={theme.coverImage} alt="" className="h-full w-full object-cover" />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
              style={{ background: `linear-gradient(to top, ${theme.fade ?? theme.colors.background}d9, ${theme.fade ?? theme.colors.background}40, transparent)` }}
            />
          </div>
        )}
        <div
          style={{ background: theme.panel }}
          className="relative z-10 mx-6 my-5 flex flex-col items-center gap-2.5 rounded-3xl border border-(--secondary)/60 px-6 py-5 shadow-[0_8px_24px_rgba(0,0,0,0.14)] backdrop-blur-[3px]"
        >
          <p aria-hidden className="text-2xl tracking-widest">{theme.motifs.join(" ")}</p>
          <h2 className="text-3xl leading-tight" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>{theme.name}</h2>
          <div className="flex gap-2" aria-hidden>
            {[theme.colors.primary, theme.colors.secondary, theme.colors.accent, theme.colors.text].map((c, i) => (
              <span key={i} className="size-5 rounded-full border border-white/80 shadow-sm" style={{ background: c }} />
            ))}
          </div>
          <p className="text-sm font-medium text-(--accent)">12 days to go · 8/20 packed</p>
          <span
            className="mt-1 bg-(--primary) px-6 py-2 text-sm font-semibold text-(--on-primary) shadow-[0_4px_0_rgba(0,0,0,0.22)]"
            style={{ borderRadius: theme.button.radius }}
          >
            Open trip
          </span>
        </div>
      </article>
    );
  }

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
