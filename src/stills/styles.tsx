import React from "react";
import { AbsoluteFill } from "remotion";
import { localNum, Page, brandOf } from "../theme";
import type { CardProps } from "./templates";

// Three thumbnail-grade looks that win the BD/US feed in 2026 (one focal point, 60-30-10 colour, 0-4 hero words,
// legible at phone size): T30 paper marker board, T31 cinematic 3D title, T32 split "A vs B" thumbnail.

const isBN = (p: Page) => p === "BN";
// Stable per-post variant: same headline -> same look on re-render, different posts -> different looks.
const pick = <T,>(arr: T[], p: CardProps, salt = 0): T => {
  if (typeof p.variant === "number") return arr[Math.abs(p.variant + salt) % arr.length];
  let h = salt;
  for (const c of p.headline) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return arr[h % arr.length];
};

// Payoff badge: what the reader gets (time saved / money saved / growth). Drives "worth reading" before the caption.
const VIcon: React.FC<{ kind: string; color: string; size: number }> = ({ kind, color, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === "time" && (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)}
    {kind === "money" && (<><circle cx="12" cy="12" r="9" /><path d="M15 8.5c-.6-1-1.7-1.5-3-1.5-1.8 0-3 1-3 2.3 0 3 6 1.7 6 4.8 0 1.3-1.3 2.4-3.1 2.4-1.4 0-2.6-.6-3.1-1.7M12 5.5v13" /></>)}
    {kind === "growth" && (<><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>)}
  </svg>
);
export const ValueBadge: React.FC<{ p: CardProps; bg: string; fg: string; accent: string; rot?: number; size?: number }> = ({ p, bg, fg, accent, rot = 0, size = 40 }) =>
  p.value?.text ? (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: `${size * 0.38}px ${size * 0.7}px`, borderRadius: 999, background: bg, color: fg, fontFamily: "'Hind Siliguri', 'Inter', sans-serif", fontSize: size, fontWeight: 800, lineHeight: 1.1, transform: `rotate(${rot}deg)`, boxShadow: "0 12px 30px rgba(0,0,0,0.22)" }}>
      <VIcon kind={p.value.kind} color={accent} size={size * 1.15} />
      {localNum(p.page, p.value.text)}
    </div>
  ) : null;
const digits = /[0-9০-৯]/;

// Tokens keep "[accent phrase]" together; plain words split on spaces. glue = no space before (e.g. "[Meta Ads]-এ").
type Tok = { t: string; accent: boolean; glue?: boolean };
const tokens = (s: string): Tok[] =>
  s.split(/(\[[^\]]+\])/g).filter(Boolean).flatMap((part, pi, all) => {
    if (part.startsWith("[")) return [{ t: part.slice(1, -1), accent: true }];
    const glueFirst = pi > 0 && all[pi - 1].startsWith("[") && !/^\s/.test(part);
    return part.split(/\s+/).filter(Boolean).map((t, i) => ({ t, accent: false, glue: glueFirst && i === 0 }));
  });

// Balanced line break: as many lines as the character budget needs, each about the same width.
// "|" in the headline forces a break.
const lines = (s: string, max: number): Tok[][] =>
  s.split("|").flatMap((chunk) => {
    const tks = tokens(chunk.trim());
    const total = tks.reduce((n, t) => n + t.t.length + 1, 0);
    const target = total / Math.ceil(total / max);
    const out: Tok[][] = [[]];
    let n = 0;
    for (const tk of tks) {
      if (n && !tk.glue && n + tk.t.length / 2 > target) { out.push([]); n = 0; }
      out[out.length - 1].push(tk);
      n += tk.t.length + 1;
    }
    // merge glued tokens into the token before them so they render as one word
    const ls = out.filter((l) => l.length);
    // never leave a tiny orphan word ("IS") alone on its own line
    for (let i = ls.length - 1; i >= 0 && ls.length > 1; i--) if (ls[i].reduce((n, t) => n + t.t.length, 0) <= 3) { if (i > 0) ls.splice(i - 1, 2, ls[i - 1].concat(ls[i])); else ls.splice(0, 2, ls[0].concat(ls[1])); }
    return ls.map((l) => l.reduce<Tok[]>((acc, t) => { if (t.glue && acc.length) acc[acc.length - 1] = { ...acc[acc.length - 1], t: acc[acc.length - 1].t + t.t }; else acc.push(t); return acc; }, []));
  });

const fit = (s: string, base: number, per: number) => Math.max(base * 0.62, Math.min(base, base * (per / Math.max(per, s.replace(/[[\]|]/g, "").length))));

// Rough-edge filter so highlighter, tape and paper edges look hand-made instead of vector-perfect.
const Defs: React.FC = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" /><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0.16 0" /></filter>
  </svg>
);

const PaperTexture: React.FC<{ tone: string }> = ({ tone }) => (
  <AbsoluteFill style={{ background: tone }}>
    <svg width="100%" height="100%"><rect width="100%" height="100%" filter="url(#paper)" /></svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, transparent 55%, rgba(80,60,30,0.14) 100%)" }} />
  </AbsoluteFill>
);

const PageName: React.FC<{ p: Page; dark?: boolean }> = ({ p, dark }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontFamily: "'Inter', 'Hind Siliguri', sans-serif", fontSize: 24, fontWeight: 700, letterSpacing: "0.06em", color: dark ? "rgba(255,255,255,0.55)" : "rgba(20,20,20,0.45)" }}>
    {brandOf(p).handle}
  </div>
);

// Hand-drawn strokes: wavy underline, circle around a number, three "spark" ticks.
const Underline: React.FC<{ color: string; w?: number }> = ({ color, w = 100 }) => (
  <svg viewBox="0 0 100 10" preserveAspectRatio="none" style={{ position: "absolute", left: "-2%", width: `${w + 4}%`, bottom: -14, height: 18, overflow: "visible" }}>
    <path d="M1 6 C 20 2, 35 9, 55 5 S 85 3, 99 6" stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 9 }} />
  </svg>
);
const Circle: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 100 60" preserveAspectRatio="none" style={{ position: "absolute", left: "-14%", top: "-12%", width: "128%", height: "124%", overflow: "visible" }}>
    <path d="M52 4 C 20 2, 3 18, 5 32 C 7 50, 40 58, 66 55 C 92 51, 99 30, 92 16 C 84 4, 60 1, 40 6" stroke={color} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 7 }} />
  </svg>
);
const Sparks: React.FC<{ color: string; side: "left" | "right" }> = ({ color, side }) => (
  <svg viewBox="0 0 40 60" style={{ position: "absolute", [side]: -64, top: "8%", width: 46, height: 70, transform: side === "left" ? "scaleX(-1)" : undefined }}>
    {["M6 10 L26 2", "M8 30 L34 30", "M6 50 L26 58"].map((d) => <path key={d} d={d} stroke={color} strokeWidth="6" strokeLinecap="round" />)}
  </svg>
);

// ---------------- T30 Paper marker board ----------------
const INK_SETS = [
  ["#141414", "#E3262E", "#1F4FD8", "#141414", "#0E9F6E"],
  ["#141414", "#1F4FD8", "#E3262E", "#0E9F6E", "#141414"],
  ["#1F4FD8", "#141414", "#E3262E", "#141414", "#7A3FD8"],
];
// cream paper, whiteboard in an aluminium frame, kraft paper
const SURFACES = [{ tone: "#F3EFE6", board: false }, { tone: "#FBFBF8", board: true }, { tone: "#E9D9B8", board: false }];
const HILITE = ["#FFE14D", "#7CF27C", "#FFB3D1"];

export const PaperMarker: React.FC<CardProps> = (p) => {
  const bn = isBN(p.page);
  const font = bn ? "'Atma', 'Hind Siliguri', sans-serif" : "'Permanent Marker', 'Caveat Brush', cursive";
  const ls = lines(p.headline, bn ? 15 : 14);
  const items = (p.items ?? []).slice(0, 5);
  const INKS = pick(INK_SETS, p);
  const surf = pick(SURFACES, p, 1);
  const size = fit(p.headline, items.length ? 104 : 132, items.length ? 34 : 44);
  let hi = 0;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: "#141414" }}>
      <Defs />
      <PaperTexture tone={surf.tone} />
      {surf.board && (
        <AbsoluteFill style={{ margin: 26, borderRadius: 18, border: "16px solid #C9CED6", boxShadow: "inset 0 0 0 3px #9AA1AB, 0 0 0 3px #E7EAEE" }}>
          {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => <div key={`${x}${y}`} style={{ position: "absolute", [x ? "right" : "left"]: -22, [y ? "bottom" : "top"]: -22, width: 44, height: 44, borderRadius: 10, background: "#2A2D33" }} />)}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ padding: surf.board ? "110px 90px 130px" : "90px 70px 110px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: items.length ? 44 : 0 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: size * 0.18 }}>
          {ls.map((line, li) => {
            const ink = INKS[li % INKS.length];
            const plainUnder = li > 0 && li % 2 === 1 && !line.some((t) => t.accent);
            return (
              <div key={li} style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.28, fontSize: size, fontWeight: 700, lineHeight: 1.2, color: ink, transform: `rotate(${li % 2 ? 0.8 : -0.8}deg)` }}>
                {line.map((tk, ti) => {
                  const hasNum = digits.test(tk.t) && !tk.accent;
                  const hl = tk.accent ? HILITE[hi++ % HILITE.length] : null;
                  return (
                    <span key={ti} style={{ position: "relative", display: "inline-block", padding: hl ? `0 ${size * 0.1}px` : 0 }}>
                      {hl && <span style={{ position: "absolute", left: -size * 0.06, right: -size * 0.06, top: "16%", bottom: "4%", background: hl, opacity: 0.92, filter: "url(#rough)", transform: "skewX(-8deg) rotate(-1.5deg)", borderRadius: 8 }} />}
                      {hasNum && <Circle color="#E3262E" />}
                      <span style={{ position: "relative" }}>{localNum(p.page, tk.t)}</span>
                      {hl && ti === line.length - 1 && <Sparks color={ink === "#141414" ? "#E3262E" : ink} side="right" />}
                    </span>
                  );
                })}
                {plainUnder && <Underline color={ink === "#141414" ? "#E3262E" : ink} />}
              </div>
            );
          })}
        </div>
        {p.value?.text && <div style={{ marginTop: items.length ? 0 : 50 }}><ValueBadge p={p} bg="#141414" fg="#FFFFFF" accent="#FFE14D" rot={-2} size={items.length ? 36 : 42} /></div>}
        {items.length > 0 && (
          <div style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: 22, padding: "34px 40px", borderRadius: 18, background: "rgba(255,255,255,0.55)", border: "4px solid #141414", boxShadow: "8px 8px 0 #141414", transform: "rotate(-0.6deg)" }}>
            {items.map((t, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, fontSize: items.length > 4 ? 42 : 48, lineHeight: 1.2, fontWeight: 600 }}>
                <span style={{ flex: "0 0 auto", width: 58, height: 58, borderRadius: 12, border: "5px solid #141414", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, color: p.template === "T14" ? "#E3262E" : "#0E9F6E", fontWeight: 700 }}>{p.template === "T14" ? "✕" : "✓"}</span>
                <span>{localNum(p.page, t)}</span>
              </div>
            ))}
          </div>
        )}
        {p.micro_cue && (
          <div style={{ position: "relative", marginTop: items.length ? 0 : 70, fontSize: 46, fontWeight: 600, color: "#1F4FD8" }}>
            <Sparks color="#1F4FD8" side="left" />{localNum(p.page, p.micro_cue)}<Sparks color="#1F4FD8" side="right" />
            <Underline color="#1F4FD8" />
          </div>
        )}
      </AbsoluteFill>
      <PageName p={p.page} />
    </AbsoluteFill>
  );
};

// ---------------- T31 Cinematic 3D title ----------------
const extrude = (c: string, n: number) => Array.from({ length: n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${c}`).join(", ") + `, ${n + 6}px ${n + 10}px 30px rgba(0,0,0,0.65)`;

const CINEMA = [
  { a: "rgba(30,110,255,0.55)", b: "rgba(255,122,26,0.5)", ring: "255,150,60", grad: "#FFE84D 0%, #FFB000 55%, #FF7A00 100%", deep: "#9A3D00", dot: ["#7FB2FF", "#FFB066"] },
  { a: "rgba(123,63,255,0.55)", b: "rgba(255,61,139,0.45)", ring: "255,90,170", grad: "#FFD6F0 0%, #FF6FB5 50%, #C23BFF 100%", deep: "#5A1070", dot: ["#B99BFF", "#FF8FC4"] },
  { a: "rgba(0,194,168,0.5)", b: "rgba(255,196,0,0.45)", ring: "255,210,80", grad: "#FFF3A8 0%, #FFD23F 50%, #F5A100 100%", deep: "#7A5200", dot: ["#6FF0DA", "#FFE07A"] },
  { a: "rgba(255,59,59,0.45)", b: "rgba(255,170,0,0.45)", ring: "255,120,60", grad: "#FFFFFF 0%, #FFE2A8 45%, #FF9A3D 100%", deep: "#8A2A00", dot: ["#FF8A8A", "#FFC266"] },
];

export const Cinematic: React.FC<CardProps> = (p) => {
  const cs = pick(CINEMA, p);
  const bn = isBN(p.page);
  const font = bn ? "'Baloo Da 2', 'Hind Siliguri', sans-serif" : "'Anton', 'Archivo Black', sans-serif";
  const ls = lines(p.headline, bn ? 11 : 12);
  const longest = Math.max(...ls.map((l) => l.reduce((n, t) => n + t.t.length + 1, -1)));
  // keep every line on one row: Anton runs ~0.48em per glyph, Baloo Da ~0.62em
  const size = Math.min(fit(p.headline, bn ? 150 : 158, bn ? 26 : 30), 960 / (longest * (bn ? 0.62 : 0.48)));
  const dots = Array.from({ length: 70 }, (_, i) => ({ x: (i * 197) % 1080, y: (i * 331) % 1350, r: 1 + (i % 4), o: 0.2 + ((i * 7) % 10) / 20 }));
  return (
    <AbsoluteFill style={{ background: "#04060C", fontFamily: font, color: "#fff" }}>
      <div style={{ position: "absolute", width: 1100, height: 1100, left: -520, top: 60, borderRadius: "50%", background: `radial-gradient(circle, ${cs.a}, transparent 62%)`, filter: "blur(30px)" }} />
      <div style={{ position: "absolute", width: 1000, height: 1000, right: -460, top: -180, borderRadius: "50%", background: `radial-gradient(circle, ${cs.b}, transparent 62%)`, filter: "blur(30px)" }} />
      {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", right: -260 + i * 40, top: -60 + i * 40, width: 700 - i * 80, height: 700 - i * 80, borderRadius: "50%", border: `2px solid rgba(${cs.ring},${0.35 - i * 0.07})` }} />)}
      <svg width="1080" height="1350" style={{ position: "absolute" }}>{dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={i % 3 ? cs.dot[0] : cs.dot[1]} opacity={d.o} />)}</svg>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.25), transparent 30%, transparent 70%, rgba(0,0,0,0.55))" }} />
      <AbsoluteFill style={{ padding: "80px 60px 120px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: size * 0.06, textAlign: "center" }}>
        {p.eyebrow && <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 40, fontWeight: 800, color: "#FFD24A", marginBottom: 20 }}><span style={{ width: 120, height: 4, background: "linear-gradient(90deg, transparent, #4D8DFF)" }} />{localNum(p.page, p.eyebrow)}<span style={{ width: 120, height: 4, background: "linear-gradient(90deg, #FF8A2A, transparent)" }} /></div>}
        {ls.map((line, li) => (
          <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.22, fontSize: size, fontWeight: 800, lineHeight: bn ? 1.12 : 1.04, textTransform: bn ? undefined : "uppercase" }}>
            {line.map((tk, ti) => tk.accent ? (
              <span key={ti} style={{ position: "relative", display: "inline-block" }}>
                <span style={{ position: "absolute", inset: 0, color: "#7A2E00", textShadow: extrude(cs.deep, 9) }}>{localNum(p.page, tk.t)}</span>
                <span style={{ position: "relative", background: `linear-gradient(180deg, ${cs.grad})`, WebkitBackgroundClip: "text", color: "transparent" }}>{localNum(p.page, tk.t)}</span>
              </span>
            ) : (
              <span key={ti} style={{ color: "#F5F7FB", textShadow: extrude("#5B6B86", 9) }}>{localNum(p.page, tk.t)}</span>
            ))}
          </div>
        ))}
        {p.value?.text && <div style={{ marginTop: 44 }}><ValueBadge p={p} bg="rgba(255,255,255,0.1)" fg="#FFFFFF" accent={cs.dot[1]} size={40} /></div>}
        {p.micro_cue && <div style={{ marginTop: p.value?.text ? 22 : 46, padding: "16px 30px", borderRadius: 999, border: "2px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.06)", fontFamily: "'Hind Siliguri', 'Inter', sans-serif", fontSize: 34, fontWeight: 700, color: "#E8EEF8" }}>{localNum(p.page, p.micro_cue)}</div>}
      </AbsoluteFill>
      <PageName p={p.page} dark />
    </AbsoluteFill>
  );
};

// ---------------- T32 Split "A vs B" thumbnail ----------------
const Doodles: React.FC = () => (
  <svg width="1080" height="1350" style={{ position: "absolute", opacity: 0.22 }} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M70 330 v-90 M70 330 h120 M95 310 v-30 M125 310 v-50 M155 310 v-70 M90 270 l30-25 30 10 40-45" />
    <rect x="880" y="250" width="140" height="100" rx="14" /><path d="M915 290 l-15 12 15 12 M985 290 l15 12-15 12 M955 282 l-12 40" />
    <path d="M60 1080 h110 a20 20 0 0 1 20 20 v50 a20 20 0 0 1-20 20 h-60 l-30 25 v-25 a20 20 0 0 1-20-20 v-50 a20 20 0 0 1 20-20z" />
    <circle cx="960" cy="1110" r="46" /><path d="M960 1064 v-18 M960 1156 v18 M914 1110 h-18 M1006 1110 h18 M930 1080 l-12-12 M990 1140 l12 12" />
  </svg>
);

const Torn: React.FC<{ label: string; points: string[]; good: boolean; page: Page; rot: number }> = ({ label, points, good, page, rot }) => {
  const font = isBN(page) ? "'Atma', 'Hind Siliguri', sans-serif" : "'Permanent Marker', cursive";
  return (
    <div style={{ position: "relative", width: 492, padding: "46px 34px 50px", transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 24px 30px rgba(0,0,0,0.45))" }}>
      <div style={{ position: "absolute", inset: 0, background: "#F1E8D6", filter: "url(#rough)" }} />
      <div style={{ position: "relative", fontFamily: font, fontSize: 52, fontWeight: 700, lineHeight: 1.1, color: "#151515", textAlign: "center" }}>{localNum(page, label)}</div>
      <div style={{ position: "relative", height: 6, margin: "14px 40px 24px", background: good ? "#0E9F6E" : "#E3262E", borderRadius: 3, filter: "url(#rough)" }} />
      {points.slice(0, 3).map((t, i) => (
        <div key={i} style={{ position: "relative", display: "flex", gap: 14, alignItems: "flex-start", fontFamily: font, fontSize: 38, fontWeight: 600, lineHeight: 1.2, color: "#222", marginTop: i ? 14 : 0 }}>
          <span style={{ flex: "0 0 auto", color: good ? "#0E9F6E" : "#E3262E", fontWeight: 700 }}>{good ? "✓" : "✕"}</span>
          <span>{localNum(page, t)}</span>
        </div>
      ))}
    </div>
  );
};

export const SplitVersus: React.FC<CardProps> = (p) => {
  const bn = isBN(p.page);
  const font = bn ? "'Baloo Da 2', 'Hind Siliguri', sans-serif" : "'Anton', 'Archivo Black', sans-serif";
  const them = p.them ?? p.before ?? { points: [] };
  const me = p.me ?? p.after ?? { points: [] };
  const ls = lines(p.headline, bn ? 16 : 18);
  const size = fit(p.headline, bn ? 104 : 100, bn ? 30 : 34);
  const SPLITS = [
    { bg: "#FF5A1F 0%, #FF8A2A 47%, #0E8FA0 53%, #0B5E77 100%", acc: ["#FFD400", "#2EE6F0"] },
    { bg: "#6A2BD9 0%, #8B4DFF 47%, #F5B700 53%, #E08E00 100%", acc: ["#FFD400", "#B9F5FF"] },
    { bg: "#E0263B 0%, #FF4D5E 47%, #1D5BFF 53%, #0B2E8A 100%", acc: ["#FFE14D", "#7CF2FF"] },
    { bg: "#0B7A4B 0%, #14A866 47%, #0E1F3D 53%, #07122A 100%", acc: ["#C6F432", "#FFD400"] },
  ];
  const sp = pick(SPLITS, p);
  const ACC = sp.acc;
  let a = 0;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: "#fff", overflow: "hidden" }}>
      <Defs />
      <AbsoluteFill style={{ background: `linear-gradient(115deg, ${sp.bg})` }} />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(115deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 26px)" }} />
      <Doodles />
      <AbsoluteFill style={{ padding: "64px 24px 110px", display: "flex", flexDirection: "column", alignItems: "stretch" }}>
        <div style={{ position: "relative", margin: "0 6px", padding: "34px 40px 40px" }}>
          <div style={{ position: "absolute", inset: 0, background: "#0B0B0B", filter: "url(#rough)", transform: "rotate(-1.2deg)" }} />
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            {ls.map((line, li) => (
              <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.24, fontSize: size, fontWeight: 800, lineHeight: bn ? 1.2 : 1.05, textTransform: bn ? undefined : "uppercase" }}>
                {line.map((tk, ti) => <span key={ti} style={{ color: tk.accent ? ACC[a++ % 2] : "#FFFFFF", textShadow: "0 6px 0 rgba(0,0,0,0.5)" }}>{localNum(p.page, tk.t)}</span>)}
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Torn label={them.label || (bn ? "বেশিরভাগ যা করে" : "Most people")} points={them.points} good={false} page={p.page} rot={-4} />
          <Torn label={me.label || (bn ? "যা করা উচিত" : "What works")} points={me.points} good page={p.page} rot={3.5} />
          <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -62, marginTop: -62, width: 124, height: 124, borderRadius: 62, background: "#0B0B0B", border: "6px solid #FFD400", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Anton', sans-serif", fontSize: 54, color: "#FFD400", boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>VS</div>
        </div>
        {p.value?.text && <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}><ValueBadge p={p} bg="#FFFFFF" fg="#0B0B0B" accent="#0E9F6E" size={38} rot={-1.5} /></div>}
        {p.micro_cue && <div style={{ display: "flex", justifyContent: "center" }}><div style={{ padding: "16px 34px", borderRadius: 999, background: "#0B0B0B", fontFamily: "'Hind Siliguri', 'Inter', sans-serif", fontSize: 36, fontWeight: 700 }}><span style={{ color: "#FFD400" }}>↓ </span>{localNum(p.page, p.micro_cue)}</div></div>}
      </AbsoluteFill>
      <PageName p={p.page} dark />
    </AbsoluteFill>
  );
};
