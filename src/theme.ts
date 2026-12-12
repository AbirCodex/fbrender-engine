// Single source of truth for both brands. Never inline colors or easings in components.
import { Easing } from "remotion";

export type Page = "EN" | "BN";

const base = {
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    bouncy: { damping: 11, stiffness: 170, mass: 0.7 },
  },
  safe: 80, // px margin on every side (spec section 15)
} as const;

export const brands = {
  EN: {
    ...base,
    handle: "Abir AdCode Lab",
    byline: "ABIR HASSAN",
    colors: {
      bg: "#071631",
      surface: "#0E2A52",
      second: "#3B82F6", // cool glow that grades the frame; never used for text
      line: "rgba(245,247,250,0.10)",
      hero: "#C6F432", // max one hero element per frame
      alert: "#FF5A4E",
      good: "#C6F432",
      text: "#F5F7FA",
      dim: "#9FB0C8",
      onHero: "#0B1F3A",
    },
    fonts: { display: "'Archivo Black', 'Inter', sans-serif", body: "'Inter', sans-serif", mono: "'JetBrains Mono', 'Courier New', monospace" },
    displayWeight: 400, // Archivo Black ships one heavy weight
    tracking: "-0.02em",
  },
  BN: {
    ...base,
    handle: "Abir Hassan · Ads, AI & Business Growth",
    byline: "আবির হাসান",
    colors: {
      bg: "#052B2A",
      surface: "#0B4744",
      second: "#14C9A0",
      line: "rgba(247,243,234,0.12)",
      hero: "#FFB020",
      alert: "#FF6B5B",
      good: "#4BE3A6",
      text: "#F7F3EA",
      dim: "#A9C7C2",
      onHero: "#0A3533",
    },
    fonts: { display: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif", body: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif", mono: "'JetBrains Mono', 'Courier New', monospace" },
    displayWeight: 700,
    tracking: "0em", // negative tracking breaks Bangla conjuncts
  },
} as const;

export type Brand = (typeof brands)[Page];
export const brandOf = (page: Page): Brand => brands[page] ?? brands.EN;

// Bangla digits for BN prose numbers (spec: Bengali digits only).
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const localNum = (page: Page, s: string | number) =>
  page === "BN" ? String(s).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]) : String(s);

// Visual "looks" shared by cards and reels: same content, different art direction, rotated for feed variety.
export type Look = "clean" | "cinema" | "paper";
export const lookOf = (page: Page, look?: string): Brand => {
  const b = brandOf(page);
  const bn = page === "BN";
  if (look === "cinema") return { ...b, look, extrude: true, displayWeight: 800,
    fonts: { ...b.fonts, display: bn ? "'Baloo Da 2', 'Hind Siliguri', sans-serif" : "'Anton', 'Archivo Black', sans-serif" },
    colors: { ...b.colors, bg: "#04060C", surface: "#0A1226", second: "#1E6BFF", hero: "#FFB000", onHero: "#1A0E00", text: "#F5F7FB", dim: "#AAB6CC", line: "rgba(255,255,255,0.08)", good: "#3BE38B" } } as unknown as Brand;
  if (look === "paper") return { ...b, look, displayWeight: 700,
    fonts: { ...b.fonts, display: bn ? "'Atma', 'Hind Siliguri', sans-serif" : "'Permanent Marker', 'Caveat Brush', cursive" },
    colors: { ...b.colors, bg: "#F3EFE6", surface: "#E9E2D3", second: "#FFE14D", hero: "#FFE14D", onHero: "#141414", text: "#141414", dim: "#4A4A4A", line: "rgba(20,20,20,0.16)", alert: "#E3262E", good: "#0E9F6E" } } as unknown as Brand;
  return b;
};
export const lookName = (b: Brand) => ((b as unknown as { look?: string }).look ?? "clean");
