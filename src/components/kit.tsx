import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Img, staticFile } from "remotion";
import { Brand, Page, localNum, lookName } from "../theme";

// ---------- layers: background mesh -> content -> grade -> grain -> vignette ----------
// Paper look: warm off-white sheet with fibre noise; the "rough" filter makes highlighter edges hand-made.
const PaperBg: React.FC = () => (
  <AbsoluteFill style={{ background: "#F3EFE6" }}>
    <svg width="100%" height="100%" style={{ position: "absolute" }}>
      <filter id="paperNoise"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" /><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0.16 0" /></filter>
      <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
      <rect width="100%" height="100%" filter="url(#paperNoise)" />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, transparent 55%, rgba(80,60,30,0.16) 100%)" }} />
  </AbsoluteFill>
);

// Cinema look: near-black with blue and orange light, rings and drifting dust.
const CinemaBg: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: "#04060C" }}>
    <div style={{ position: "absolute", width: 1300, height: 1300, left: -640 + Math.sin(f / 60) * 40, top: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(30,110,255,0.55), transparent 62%)", filter: "blur(30px)" }} />
    <div style={{ position: "absolute", width: 1200, height: 1200, right: -560, top: -260 + Math.cos(f / 70) * 40, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,122,26,0.5), transparent 62%)", filter: "blur(30px)" }} />
    {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", right: -300 + i * 44, top: -80 + i * 44, width: 820 - i * 88, height: 820 - i * 88, borderRadius: "50%", border: `2px solid rgba(255,150,60,${0.32 - i * 0.07})`, transform: `rotate(${f * (i + 1) * 0.2}deg)` }} />)}
    <svg width="1080" height="1920" style={{ position: "absolute" }}>
      {Array.from({ length: 80 }, (_, i) => <circle key={i} cx={(i * 197) % 1080} cy={((i * 331) % 1920) - ((f * (0.3 + (i % 5) * 0.15)) % 1920)} r={1 + (i % 4)} fill={i % 3 ? "#7FB2FF" : "#FFB066"} opacity={0.2 + ((i * 7) % 10) / 20} />)}
    </svg>
  </AbsoluteFill>
);

export const BgMesh: React.FC<{ b: Brand; still?: boolean }> = ({ b, still }) => {
  const f = still ? 0 : useCurrentFrame();
  if (lookName(b) === "paper") return <PaperBg />;
  if (lookName(b) === "cinema") return <CinemaBg f={f} />;
  const d1 = Math.sin(f / 55) * 50;
  const d2 = Math.cos(f / 70) * 40;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${b.colors.surface} 0%, ${b.colors.bg} 55%, ${b.colors.bg} 100%)` }}>
      <div style={{ position: "absolute", width: 1300, height: 1300, borderRadius: "50%", top: -600, left: -460 + d1, filter: "blur(70px)", background: `radial-gradient(circle, ${b.colors.hero}2E, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 1200, height: 1200, borderRadius: "50%", bottom: -560, right: -420 - d2, filter: "blur(90px)", background: `radial-gradient(circle, ${b.colors.second}55, transparent 64%)` }} />
      {/* soft diagonal light beam: gives the frame depth and a "studio lit" grade */}
      <div style={{ position: "absolute", width: 520, height: 2600, top: -600, left: 380 + d2, transform: "rotate(28deg)", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.05), transparent)", filter: "blur(20px)" }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${b.colors.line} 1px, transparent 1px), linear-gradient(90deg, ${b.colors.line} 1px, transparent 1px)`, backgroundSize: "72px 72px", opacity: 0.3, maskImage: "radial-gradient(ellipse at 50% 35%, black 25%, transparent 72%)" }} />
    </AbsoluteFill>
  );
};

export const Grade: React.FC<{ b: Brand }> = ({ b }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundColor: b.colors.hero, mixBlendMode: "soft-light", opacity: 0.06 }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.12), transparent 25%, transparent 75%, rgba(0,0,0,0.22))" }} />
  </AbsoluteFill>
);

export const Grain: React.FC<{ still?: boolean }> = ({ still }) => {
  const f = still ? 0 : useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return <AbsoluteFill style={{ pointerEvents: "none", backgroundImage: noise, backgroundSize: "220px", backgroundPosition: `${(f * 7) % 220}px ${(f * 13) % 220}px`, opacity: 0.07, mixBlendMode: "overlay" }} />;
};

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.28) 100%)" }} />
);

// Stills render one frame: every entrance inside a still Frame is drawn in its final state.
export const StillCtx = React.createContext(false);

const extrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${c}`).join(", ") + `, ${n + 6}px ${n + 10}px 30px rgba(0,0,0,0.65)`;

export const Frame: React.FC<{ b: Brand; still?: boolean; children: React.ReactNode }> = ({ b, still, children }) => (
  <StillCtx.Provider value={!!still}>
  <AbsoluteFill style={{ fontFamily: b.fonts.body, color: b.colors.text }}>
    <BgMesh b={b} still={still} />
    <AbsoluteFill style={{ padding: b.safe, display: "flex", flexDirection: "column" }}>{children}</AbsoluteFill>
    {lookName(b) === "clean" && <Grade b={b} />}
    <Grain still={still} />
    {lookName(b) !== "paper" && <Vignette />}
  </AbsoluteFill>
  </StillCtx.Provider>
);

// ---------- motion primitives ----------
export const useP = (delay: number, cfg: "snappy" | "smooth" | "bouncy", b: Brand) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const still = React.useContext(StillCtx);
  return still ? 1 : spring({ frame: frame - delay, fps, config: b.spring[cfg] });
};

export const Entrance: React.FC<{ b: Brand; delay?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ b, delay = 0, children, style }) => {
  const p = useP(delay, "smooth", b);
  return (
    <div style={{ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px) scale(${interpolate(p, [0, 1], [0.95, 1])})`, ...style }}>{children}</div>
  );
};

// "Why [42% of Meta spend] leaks" -> the bracketed phrase gets one solid hero marker (text flips to onHero).
export const AccentText: React.FC<{ b: Brand; text: string; size: number; delay?: number; color?: string; heroWords?: boolean }> = ({ b, text, size, delay = 0, color, heroWords }) => {
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const still = React.useContext(StillCtx);
  const gap = Math.round(size * 0.26);
  const look = lookName(b);
  const shadow = look === "cinema" ? extrude("#4A5670", Math.round(size / 14)) : undefined;
  const sp = (d: number, cfg: "snappy" | "smooth") => (still ? 1 : spring({ frame: frame - d, fps, config: b.spring[cfg] }));
  let wi = 0;
  const word = (w: string, key: string, glueLeft: boolean, inMarker: boolean, bar = 0) => {
    const p = sp(delay + wi++ * 3, "snappy");
    return (
      <span key={key} style={{ position: "relative", zIndex: 1, display: "inline-block", marginLeft: glueLeft ? -gap : 0, opacity: p, transform: `translateY(${interpolate(p, [0, 1], [28, 0])}px)`, color: inMarker ? (bar > 0.5 ? b.colors.onHero : b.colors.text) : undefined, textShadow: inMarker ? undefined : shadow }}>{w}</span>
    );
  };
  return (
    <div style={{ fontFamily: b.fonts.display, fontWeight: b.displayWeight, fontSize: size, lineHeight: b.tracking === "0em" ? 1.32 : 1.1, letterSpacing: b.tracking, color: color ?? b.colors.text, display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: heroWords ? "center" : "flex-start", columnGap: gap, rowGap: Math.round(size * 0.14) }}>
      {parts.flatMap((part, pi) => {
        const accent = part.startsWith("[");
        const words = (accent ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean);
        // "[ফেরত যায়]?" -> the "?" sticks to the previous word instead of floating after a gap.
        const glue = pi > 0 && !accent && !/^\s/.test(part);
        if (!accent) return words.map((w, i) => word(w, `${pi}-${i}`, glue && i === 0, false));
        if (look === "cinema") return words.map((w, i) => (
          <span key={`${pi}-${i}`} style={{ position: "relative", display: "inline-block" }}>
            <span style={{ position: "absolute", inset: 0, color: "#7A2E00", textShadow: extrude("#9A3D00", Math.round(size / 14)) }}>{w}</span>
            <span style={{ position: "relative", background: "linear-gradient(180deg, #FFE84D 0%, #FFB000 55%, #FF7A00 100%)", WebkitBackgroundClip: "text", color: "transparent" }}>{w}</span>
          </span>
        ));
        if (heroWords) return words.map((w, i) => <span key={`${pi}-${i}`} style={{ color: b.colors.hero, textShadow: `0 0 40px ${b.colors.hero}55` }}>{word(w, "w", false, false)}</span>);
        const bar = sp(delay + wi * 3 + 4, "snappy");
        return [
          <span key={pi} style={{ position: "relative", display: "inline-flex", flexWrap: "wrap", columnGap: gap, padding: `0 ${Math.round(size * 0.14)}px` }}>
            <span style={{ position: "absolute", inset: `6% 0 0 0`, background: b.colors.hero, transformOrigin: "0 50%", transform: `scaleX(${bar}) skewX(-6deg)`, borderRadius: size * 0.1, boxShadow: look === "paper" ? undefined : `0 10px 40px ${b.colors.hero}40`, filter: look === "paper" ? "url(#rough)" : undefined }} />
            {words.map((w, i) => word(w, `${pi}-${i}`, false, true, bar))}
          </span>,
        ];
      })}
    </div>
  );
};

export const Eyebrow: React.FC<{ b: Brand; text: string; delay?: number }> = ({ b, text, delay = 0 }) => {
  const p = useP(delay, "snappy", b);
  return (
    <div style={{ alignSelf: "flex-start", opacity: p, transform: `translateX(${interpolate(p, [0, 1], [-30, 0])}px)`, display: "flex", alignItems: "center", gap: 14, padding: "12px 22px", borderRadius: 999, border: `2px solid ${b.colors.line}`, background: "rgba(255,255,255,0.04)", fontSize: 26, fontWeight: 700, letterSpacing: b.tracking === "0em" ? "0.02em" : "0.12em", textTransform: "uppercase", color: b.colors.dim }}>
      <span style={{ width: 12, height: 12, borderRadius: 6, background: b.colors.hero }} />
      {text}
    </div>
  );
};

// Animated number; prefix/suffix stay static so the width does not jump.
export const Counter: React.FC<{ b: Brand; page: Page; value: number; decimals?: number; prefix?: string; suffix?: string; size: number; delay?: number; color?: string }> = ({ b, page, value, decimals = 0, prefix = "", suffix = "", size, delay = 0, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const still = React.useContext(StillCtx);
  const p = still ? 1 : spring({ frame: frame - delay, fps, config: { damping: 30, stiffness: 60 } });
  const v = interpolate(p, [0, 1], [0, value]);
  const shown = v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <div style={{ fontFamily: b.fonts.display, fontWeight: b.displayWeight, fontSize: size, lineHeight: 1, letterSpacing: b.tracking, color: color ?? b.colors.hero, fontVariantNumeric: "tabular-nums", textShadow: `0 0 60px ${(color ?? b.colors.hero)}55`, opacity: Math.min(1, p * 3) }}>
      {localNum(page, prefix + shown + suffix)}
    </div>
  );
};

export const Footer: React.FC<{ b: Brand; page: Page; cue?: string; delay?: number }> = ({ b, page, cue, delay = 0 }) => {
  const p = useP(delay, "smooth", b);
  return (
    <div style={{ marginTop: "auto", opacity: p, transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px)`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 24, paddingTop: 24, borderTop: `2px solid ${b.colors.line}` }}>
      {cue ? (
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", borderRadius: 999, background: `${b.colors.hero}1F`, border: `2px solid ${b.colors.hero}66`, fontSize: 28, fontWeight: 800, color: b.colors.text }}>
          <span style={{ color: b.colors.hero }}>↓</span>{localNum(page, cue)}
        </div>
      ) : <span />}
      <span style={{ fontSize: 24, fontWeight: 700, color: b.colors.dim }}>{b.handle}</span>
    </div>
  );
};

export const OwnerCutout: React.FC<{ src: string; height: number; still?: boolean; b?: Brand }> = ({ src, height, still, b }) => {
  const f = still ? 0 : useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const scale = still ? 1 : interpolate(f, [0, durationInFrames], [1, 1.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
      {b && <div style={{ position: "absolute", width: height * 0.9, height: height * 0.9, bottom: height * 0.12, borderRadius: "50%", background: `radial-gradient(circle, ${b.colors.hero}55, ${b.colors.second}22 45%, transparent 70%)`, filter: "blur(10px)" }} />}
      <Img src={src.startsWith("http") ? src : staticFile(src)} style={{ position: "relative", height, objectFit: "contain", transform: `scale(${scale})`, transformOrigin: "50% 100%", filter: `drop-shadow(0 30px 50px rgba(0,0,0,0.5))${b ? ` drop-shadow(0 0 2px ${b.colors.hero}88)` : ""}` }} />
    </div>
  );
};

// Real photos of Abir (cutouts in public/owner). Same headline -> same pose, so re-renders are stable.
export const OWNER_POSES = ["owner/o1.png", "owner/o2.png", "owner/o3.png", "owner/o4.png", "owner/o5.png", "owner/o6.png"];
export const pickOwner = (seed: string, given?: string) => {
  if (given) return given;
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return OWNER_POSES[h % OWNER_POSES.length];
};

// Creator byline: real face + name builds the personal brand on every card.
export const AuthorBar: React.FC<{ b: Brand; page: Page; delay?: number; size?: number }> = ({ b, page, delay = 0, size = 76 }) => {
  const p = useP(delay, "smooth", b);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: p, transform: `translateY(${interpolate(p, [0, 1], [-16, 0])}px)` }}>
      <Img src={staticFile("owner/avatar.png")} style={{ width: size, height: size, borderRadius: size / 2, border: `3px solid ${b.colors.hero}`, boxShadow: `0 0 0 6px ${b.colors.hero}22` }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ fontSize: size * 0.4, fontWeight: 800, color: b.colors.text }}>{page === "BN" ? "আবির হাসান" : "Abir Hassan"}</div>
        <div style={{ fontSize: size * 0.3, fontWeight: 600, color: b.colors.dim }}>{page === "BN" ? "Ads, AI ও বিজনেস গ্রোথ" : "Meta & Google Ads · AI automation"}</div>
      </div>
    </div>
  );
};
