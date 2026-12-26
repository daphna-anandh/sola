export const themeIds = [
  "tropical", "winter", "mediterranean", "romance",
  "spring", "desert", "city", "nature",
] as const;

export type ThemeId = (typeof themeIds)[number];

export type Theme = {
  id: ThemeId;
  name: string;
  colors: { primary: string; secondary: string; background: string; accent: string; text: string; onPrimary: string };
  card: { radius: string; border: string; shadow: string };
  button: { radius: string };
  headingFont: string;
  headingStyle: "normal" | "italic";
  /** Decorations and icons for this theme */
  motifs: string[];
  /** Background illustration. Themes without art yet fall back to waves. */
  art: "waves" | "snow";
  /** Optional full-bleed background wallpaper and translucent veil for maximalist themes. */
  backgroundImage?: string;
  backgroundOverlay?: string;
  /** Optional default collage/photo cover banner when a trip has no custom cover photo. */
  coverImage?: string;
  /** Frosted panel colour laid over busy artwork so text stays readable (CSS colour with alpha). */
  panel?: string;
  /** Solid colour the cover image fades into at its bottom edge. */
  fade?: string;
};

const serif = '"DM Serif Display", serif';
const sans = '"DM Sans", sans-serif';

export const themes: Theme[] = [
  { id: "tropical", name: "Tropical Paradise",
    colors: { primary: "#c92a5b", secondary: "#f59f3d", background: "#fde7c8", accent: "#0b6e68", text: "#2f1820", onPrimary: "#fffaf2" },
    card: { radius: "1.75rem", border: "3px solid #e85d4a", shadow: "0 10px 0 #c92a5b33, 0 20px 36px #b5452a30" },
    button: { radius: "999px" }, headingFont: serif, headingStyle: "normal",
    motifs: ["🌺", "🌴", "🐚", "🥭", "🌊", "⭐"], art: "waves",
    backgroundImage: "/themes/tropical-bg.jpg",
    backgroundOverlay: "radial-gradient(ellipse at center, rgba(255, 246, 228, 0.56) 0%, rgba(255, 228, 191, 0.24) 55%, rgba(201, 42, 91, 0.08) 100%)",
    coverImage: "/themes/tropical-cover.jpg",
    panel: "rgba(255, 248, 238, 0.8)", fade: "#fde7c8" },
  { id: "winter", name: "Winter Wonderland",
    colors: { primary: "#1e3a5f", secondary: "#b8c4d0", background: "#eef6fc", accent: "#2f6690", text: "#152a44", onPrimary: "#ffffff" },
    card: { radius: "1.5rem", border: "3px solid #9fc5ff", shadow: "0 10px 0 #1e3a5f22, 0 20px 40px #0b1a3a40" },
    button: { radius: "999px" }, headingFont: serif, headingStyle: "normal",
    motifs: ["❄️", "🏔️", "🌲", "⛄", "✨", "🎄"], art: "snow",
    backgroundImage: "/themes/winter-bg.jpg",
    backgroundOverlay: "radial-gradient(ellipse at center, rgba(245, 250, 255, 0.55) 0%, rgba(234, 243, 253, 0.25) 60%, rgba(7, 17, 42, 0.06) 100%)",
    coverImage: "/themes/winter-cover.jpg",
    panel: "rgba(244, 249, 255, 0.84)", fade: "#eef6fc" },
  { id: "mediterranean", name: "Mediterranean Summer",
    colors: { primary: "#1d4ed8", secondary: "#f6d54a", background: "#fffdf4", accent: "#a94a28", text: "#17275c", onPrimary: "#ffffff" },
    card: { radius: "0.5rem", border: "3px double #1d4ed8", shadow: "none" },
    button: { radius: "0.375rem" }, headingFont: serif, headingStyle: "normal",
    motifs: ["🍋", "🫒", "🌼", "🏺"], art: "waves" },
  { id: "romance", name: "European Romance",
    colors: { primary: "#7a1f36", secondary: "#d9a3a8", background: "#fbf3e9", accent: "#7d5f14", text: "#451722", onPrimary: "#fff8ee" },
    card: { radius: "0.25rem", border: "1px solid #b8912f", shadow: "0 4px 16px #7a1f361a" },
    button: { radius: "0.25rem" }, headingFont: serif, headingStyle: "italic",
    motifs: ["🌹", "🏛️", "💌", "☕"], art: "waves" },
  { id: "spring", name: "Spring Bloom",
    colors: { primary: "#9d3c6c", secondary: "#c9b6e4", background: "#fffaf3", accent: "#4f6b4a", text: "#4a2a42", onPrimary: "#ffffff" },
    card: { radius: "2rem", border: "1px solid #f3b6c9", shadow: "0 10px 28px #c9b6e455" },
    button: { radius: "999px" }, headingFont: serif, headingStyle: "italic",
    motifs: ["🌸", "🦋", "🌷", "🌿"], art: "waves" },
  { id: "desert", name: "Desert Escape",
    colors: { primary: "#9a3f1d", secondary: "#e3c28f", background: "#f8eedc", accent: "#8a4b12", text: "#4a2615", onPrimary: "#fff8ee" },
    card: { radius: "6rem 6rem 1rem 1rem", border: "2px solid #c8754a", shadow: "none" },
    button: { radius: "999px 999px 0.5rem 0.5rem" }, headingFont: serif, headingStyle: "normal",
    motifs: ["☀️", "🏜️", "🌵", "🐪"], art: "waves" },
  { id: "city", name: "City Explorer",
    colors: { primary: "#262a30", secondary: "#f7dc6f", background: "#f4f4f2", accent: "#5c5f66", text: "#1c1f23", onPrimary: "#f7dc6f" },
    card: { radius: "0.25rem", border: "2px solid #262a30", shadow: "6px 6px 0 #f7dc6f" },
    button: { radius: "0" }, headingFont: sans, headingStyle: "normal",
    motifs: ["🏙️", "🚕", "🚇", "🚏"], art: "waves" },
  { id: "nature", name: "Nature Retreat",
    colors: { primary: "#2f4f36", secondary: "#a3b18a", background: "#f6f1e3", accent: "#6f4e37", text: "#223326", onPrimary: "#ffffff" },
    card: { radius: "1.25rem", border: "1px solid #a3b18a", shadow: "0 6px 18px #2f4f3622" },
    button: { radius: "0.75rem" }, headingFont: serif, headingStyle: "normal",
    motifs: ["🍃", "⛰️", "🛖", "🌼"], art: "waves" },
];
