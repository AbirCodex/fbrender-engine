import React from "react";
import { AccentText, Counter, Entrance, Footer, Frame, useP } from "../components/kit";
import { Cinematic, PaperMarker, SplitVersus, ValueBadge } from "./styles";
import { Brand, brandOf, localNum, Page } from "../theme";

// Brief from the Gemini sheet (content_json.visual). Every field is optional except page + headline.
export type CardProps = {
  page: Page;
  template: string;
  eyebrow?: string;
  headline: string; // max 9 words, accent in [brackets]
  anchor?: { value: number; prefix?: string; suffix?: string; decimals?: number; label?: string };
  items?: string[]; // steps, mistakes, checklist
  before?: { label: string; points: string[] };
  after?: { label: string; points: string[] };
  them?: { label?: string; points: string[] }; // T21: how most people do it
  me?: { label?: string; points: string[] }; // T21: how Abir does it
  prompt?: string;
  quote?: string;
  owner_photo?: string; // cutout in public/owner (real photo, never AI generated)
  image?: string;
  micro_cue?: string;
  source?: string;
  value?: { kind: "time" | "money" | "growth"; text: string }; // the payoff badge: time saved, money saved, growth (only if true)
  variant?: number; // art-direction variant; default = derived from the headline so posts never look identical
};

// Stills are rendered at the last frame, so every entrance has finished.
export const STILL_FRAMES = 45;

// Feed images show at ~400px wide on a phone: type below ~34px at 1080 becomes unreadable.
const hSize = (page: Page, base: number) => (page === "BN" ? base - 4 : base);

// Value badge (time / money / growth payoff) sits above the headline on every clean card.
const Body: React.FC<{ children: React.ReactNode; gap?: number; p?: CardProps }> = ({ children, gap = 0, p }) => {
  const b = p ? brandOf(p.page) : null;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap, padding: "36px 0 32px" }}>
      {p?.value?.text && b && <div><ValueBadge p={p} bg={`${b.colors.hero}22`} fg={b.colors.text} accent={b.colors.hero} size={34} /></div>}
      {children}
    </div>
  );
};

const Icon: React.FC<{ b: Brand; kind: "x" | "ok" | "n"; n?: string; solid?: boolean; tone: string; size?: number }> = ({ b, kind, n, solid, tone, size = 68 }) => (
  <div style={{ flex: "0 0 auto", width: size, height: size, borderRadius: size * 0.28, display: "flex", alignItems: "center", justifyContent: "center", background: solid ? tone : `${tone}1A`, border: `3px solid ${tone}`, color: solid ? b.colors.onHero : tone, fontFamily: b.fonts.display, fontWeight: b.displayWeight, fontSize: size * 0.5, boxShadow: solid ? `0 8px 30px ${tone}55` : undefined }}>
    {kind === "x" ? "✕" : kind === "ok" ? "✓" : n}
  </div>
);

// T01 Stat hero: one giant number -> what it means -> headline.
export const StatHero: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  const a = p.anchor ?? { value: 0 };
  return (
    <Frame b={b} still>
      <Body gap={40} p={p}>
        <div style={{ position: "relative", alignSelf: "flex-start", padding: "10px 0" }}>
          <div style={{ position: "absolute", inset: "-60px -80px", background: `radial-gradient(ellipse, ${b.colors.hero}30, transparent 65%)` }} />
          <Counter b={b} page={p.page} value={a.value} prefix={a.prefix} suffix={a.suffix} decimals={a.decimals} size={300} delay={3} />
        </div>
        {a.label && <Entrance b={b} delay={8}><div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.3, color: b.colors.text, maxWidth: 900, borderLeft: `8px solid ${b.colors.hero}`, paddingLeft: 28 }}>{localNum(p.page, a.label)}</div></Entrance>}
        <AccentText b={b} text={p.headline} size={hSize(p.page, 72)} delay={10} />
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={18} />
    </Frame>
  );
};

// T02 Prompt card: code-editor window; the full prompt lives in the first comment.
export const PromptCard: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  const lines = (p.prompt ?? "").split("\n").slice(0, 9);
  return (
    <Frame b={b} still>
      <Body gap={46} p={p}>
        <AccentText b={b} text={p.headline} size={hSize(p.page, 74)} delay={2} />
        <Entrance b={b} delay={10}>
          <div style={{ borderRadius: 28, overflow: "hidden", border: `2px solid ${b.colors.hero}55`, background: "#081221", boxShadow: `0 40px 90px -20px rgba(0,0,0,0.7), 0 0 60px ${b.colors.hero}22` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "18px 26px", borderBottom: `2px solid ${b.colors.line}`, background: "rgba(255,255,255,0.03)" }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
              <span style={{ marginLeft: 14, fontSize: 24, color: b.colors.dim, fontFamily: b.fonts.mono }}>prompt.txt</span>
              <span style={{ marginLeft: "auto", fontSize: 22, fontWeight: 800, color: b.colors.onHero, background: b.colors.hero, padding: "6px 16px", borderRadius: 999 }}>COPY</span>
            </div>
            <div style={{ position: "relative", padding: "28px 32px 44px", fontFamily: b.fonts.mono, fontSize: 30, lineHeight: 1.5, color: "#DCE6F2", whiteSpace: "pre-wrap" }}>
              {lines.map((l, i) => <div key={i}><span style={{ color: "#4B5D77", marginRight: 22 }}>{String(i + 1).padStart(2, "0")}</span>{l}</div>)}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 140, background: "linear-gradient(transparent, #081221)" }} />
            </div>
          </div>
        </Entrance>
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={18} />
    </Frame>
  );
};

// Two-sided list block used by Before/After (T03) and Their way vs My way (T21).
const SideBox: React.FC<{ b: Brand; page: Page; label: string; points: string[]; good: boolean; delay: number; badge?: boolean }> = ({ b, page, label, points, good, delay, badge }) => {
  const tone = good ? b.colors.good : b.colors.alert;
  return (
    <Entrance b={b} delay={delay}>
      <div style={{ position: "relative", borderRadius: 30, padding: "32px 36px", border: `3px solid ${good ? tone : tone + "55"}`, background: good ? `linear-gradient(135deg, ${tone}26, ${tone}0A)` : "rgba(255,255,255,0.035)", boxShadow: good ? `0 24px 70px -20px ${tone}55` : undefined }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: page === "BN" ? "0.02em" : "0.1em", textTransform: "uppercase", color: tone }}>{label}</div>
        </div>
        {points.slice(0, 3).map((t, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: i ? 16 : 0 }}>
            <Icon b={b} kind={good ? "ok" : "x"} tone={tone} solid={good} size={50} />
            <span style={{ fontSize: 36, lineHeight: 1.3, fontWeight: good ? 700 : 500, color: good ? b.colors.text : b.colors.dim }}>{localNum(page, t)}</span>
          </div>
        ))}
      </div>
    </Entrance>
  );
};

// T03 Before / After.
export const BeforeAfter: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  const bf = p.before ?? { label: "Before", points: [] };
  const af = p.after ?? { label: "After", points: [] };
  return (
    <Frame b={b} still>
      <Body gap={36} p={p}>
        <AccentText b={b} text={p.headline} size={hSize(p.page, 70)} delay={2} />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <SideBox b={b} page={p.page} label={bf.label} points={bf.points} good={false} delay={10} />
          <SideBox b={b} page={p.page} label={af.label} points={af.points} good delay={16} />
        </div>
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={22} />
    </Frame>
  );
};

// T21 Their way vs My way: what most people do vs Abir's strategy (his face on his side).
export const TheirWayMyWay: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  const them = p.them ?? p.before ?? { points: [] };
  const me = p.me ?? p.after ?? { points: [] };
  return (
    <Frame b={b} still>
      <Body gap={36} p={p}>
        <AccentText b={b} text={p.headline} size={hSize(p.page, 70)} delay={2} />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <SideBox b={b} page={p.page} label={them.label || (p.page === "BN" ? "বেশিরভাগ যা করে" : "What most people do")} points={them.points} good={false} delay={10} />
          <SideBox b={b} page={p.page} label={me.label || (p.page === "BN" ? "আমি যেভাবে করি" : "What I do instead")} points={me.points} good delay={16} />
        </div>
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={22} />
    </Frame>
  );
};

// T05 Step flow / T14 Mistake list share one numbered-list layout; rows fill the card evenly.
const NumberedList: React.FC<CardProps & { mode: "steps" | "mistakes" }> = (p) => {
  const b = brandOf(p.page);
  const items = (p.items ?? []).slice(0, 5);
  const tone = p.mode === "mistakes" ? b.colors.alert : b.colors.hero;
  const fs = items.length > 4 ? 36 : 40;
  return (
    <Frame b={b} still>
      <Body gap={40} p={p}>
        <AccentText b={b} text={p.headline} size={hSize(p.page, 72)} delay={2} />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {items.map((t, i) => (
            <Entrance key={i} b={b} delay={9 + i * 4}>
              <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "24px 28px", borderRadius: 24, background: i === 0 ? `linear-gradient(90deg, ${tone}22, rgba(255,255,255,0.03))` : "rgba(255,255,255,0.05)", border: `2px solid ${i === 0 ? tone + "88" : b.colors.line}` }}>
                <Icon b={b} kind={p.mode === "mistakes" ? "x" : "n"} n={localNum(p.page, i + 1)} tone={tone} solid={i === 0} />
                <div style={{ fontSize: fs, lineHeight: 1.28, fontWeight: 700 }}>{localNum(p.page, t)}</div>
              </div>
            </Entrance>
          ))}
        </div>
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={9 + items.length * 4 + 4} />
    </Frame>
  );
};
export const StepFlow: React.FC<CardProps> = (p) => <NumberedList {...p} mode="steps" />;
export const MistakeList: React.FC<CardProps> = (p) => <NumberedList {...p} mode="mistakes" />;

// T11 Quote: Abir's take in his own words.
export const QuoteOwner: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  const q = useP(4, "smooth", b);
  return (
    <Frame b={b} still>
      <Body gap={30} p={p}>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 300, lineHeight: 0.75, height: 170, color: b.colors.hero, opacity: q, textShadow: `0 0 60px ${b.colors.hero}66` }}>“</div>
        <AccentText b={b} text={p.quote ?? p.headline} size={hSize(p.page, 84)} delay={8} />
        <div style={{ fontSize: 36, fontWeight: 800, color: b.colors.hero }}>— {p.page === "BN" ? "আবির হাসান" : "Abir Hassan"}</div>
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={20} />
    </Frame>
  );
};

// T20 Poster: one big statement, nothing else competing for the eye.
export const Poster: React.FC<CardProps> = (p) => {
  const b = brandOf(p.page);
  return (
    <Frame b={b} still>
      <Body p={p}>
        <AccentText b={b} text={p.headline} size={hSize(p.page, 112)} delay={2} />
      </Body>
      <Footer b={b} page={p.page} cue={p.micro_cue} delay={18} />
    </Frame>
  );
};

export const TEMPLATES: Record<string, React.FC<CardProps>> = {
  T01: StatHero,
  T02: PromptCard,
  T03: BeforeAfter,
  T05: StepFlow,
  T11: QuoteOwner,
  T14: MistakeList,
  T20: Poster,
  T21: TheirWayMyWay,
  T30: PaperMarker,
  T31: Cinematic,
  T32: SplitVersus,
};
