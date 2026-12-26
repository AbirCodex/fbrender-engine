// v10 asset resolver: a brand name or an idea -> an SVG that the explainer can draw. Everything is bundled
// (npm packages, no network at render time):
//   brand logos  @iconify-json/logos (CC0, full colour)  ->  @iconify-json/simple-icons (CC0, one colour)
//   idea icons   @iconify-json/fluent-emoji (MIT, colourful 3D-style)
//   UI icons     @iconify-json/ph (Phosphor, MIT)
// Logos are shown as they are (never recoloured or altered), only when the post talks about that company.
const load = (set) => { try { return require(`@iconify-json/${set}/icons.json`); } catch { return null; } };
const SETS = { logos: load("logos"), emoji: load("fluent-emoji"), si: load("simple-icons"), ph: load("ph") };

const norm = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");

// common names -> slug in the logos set (checked against the set at lookup time)
const BRAND_ALIAS = {
  meta: ["meta-icon"], facebook: ["facebook"], fb: ["facebook"], metaads: ["meta-icon"], facebookads: ["facebook"],
  instagram: ["instagram-icon"], ig: ["instagram-icon"], whatsapp: ["whatsapp-icon"], messenger: ["messenger"], threads: ["threads-icon", "threads"],
  google: ["google-icon"], googleads: ["google-ads"], youtube: ["youtube-icon"], gmail: ["google-gmail"], ga4: ["google-analytics"],
  googleanalytics: ["google-analytics"], gemini: ["@si:googlegemini", "@emoji:gemini"], googleaistudio: ["google-icon"], makecom: ["@si:make"], chrome: ["chrome"], googledrive: ["google-drive"],
  openai: ["openai-icon"], chatgpt: ["openai-icon"], gpt: ["openai-icon"], claude: ["claude-icon"], anthropic: ["anthropic-icon"],
  tiktok: ["tiktok-icon"], linkedin: ["linkedin-icon"], x: ["x"], twitter: ["x"], telegram: ["telegram"], reddit: ["reddit-icon"],
  shopify: ["shopify"], stripe: ["stripe"], n8n: ["n8n"], zapier: ["zapier-icon"], make: ["@si:make"], hubspot: ["hubspot"],
  notion: ["notion-icon"], canva: ["@si:canva"], perplexity: ["@si:perplexity"], microsoft: ["microsoft-icon"], apple: ["apple"],
  github: ["github-icon"], figma: ["figma"], slack: ["slack-icon"], wordpress: ["wordpress-icon"], amazon: ["amazon"], upwork: ["upwork"],
};

// idea words (English and Bangla) -> Fluent emoji name
const IDEA = [
  [/pixel|tracking|track|events?\b|conversions? api|capi|পিক্সেল|ট্র্যাক|ইভেন্ট/i, "satellite-antenna"],
  [/lock|secure|security|privacy|private|offline|safe|encrypt|protect|লক|নিরাপদ|নিরাপত্তা|প্রাইভেসি|অফলাইন|গোপন|সুরক্ষা/i, "locked"],
  [/password|key(?!word)|login|token|access|পাসওয়ার্ড|লগইন|চাবি|অ্যাক্সেস/i, "key"],
  [/free|open.?source|ফ্রি|বিনামূল্যে|ওপেন সোর্স/i, "free-button"],
  [/code|terminal|command|script|install|developer|github|repo|কোড|কমান্ড|ইনস্টল|রিপো/i, "desktop-computer"],
  [/cloud|server|hosting|ক্লাউড|সার্ভার|হোস্টিং/i, "cloud"],
  [/file|doc|note|pdf|prompt|ফাইল|ডক|নোট|প্রম্পট/i, "page-facing-up"],
  [/course|tutorial|lesson|guide|কোর্স|টিউটোরিয়াল|গাইড/i, "graduation-cap"],
  [/budget|money|cost|spend|price|revenue|profit|cash|টাকা|বাজেট|খরচ|দাম|আয়/i, "money-bag"],
  [/sale|sell|order|cart|shop|বিক্রি|অর্ডার|কেনা/i, "shopping-cart"],
  [/grow|increase|up|scale|boost|rise|বাড়|স্কেল|বৃদ্ধি/i, "chart-increasing"],
  [/drop|fall|down|decline|cut|loss|কম|কমে|পতন/i, "chart-decreasing"],
  [/target|goal|aim|focus|conversion|লক্ষ্য|কনভার্শন/i, "bullseye"],
  [/audience|people|user|customer|viewer|follower|অডিয়েন্স|মানুষ|কাস্টমার|দর্শক/i, "busts-in-silhouette"],
  [/ai|agent|bot|automat|অটোমেশন|এজেন্ট|এআই/i, "robot"],
  [/idea|tip|hack|trick|insight|আইডিয়া|টিপস|কৌশল/i, "light-bulb"],
  [/setting|setup|system|engine|tool|সেটআপ|সিস্টেম|টুল/i, "gear"],
  [/search|research|find|analy|audit|খোঁজ|রিসার্চ|বিশ্লেষণ|অডিট/i, "magnifying-glass-tilted-left"],
  [/test|experiment|try|টেস্ট|পরীক্ষা/i, "test-tube"],
  [/fast|quick|speed|second|time|দ্রুত|সেকেন্ড|সময়/i, "stopwatch"],
  [/rocket|launch|start|লঞ্চ|শুরু/i, "rocket"],
  [/win|best|top|award|জয়|সেরা/i, "trophy"],
  [/brain|learn|think|memory|শেখ|মাথা/i, "brain"],
  [/link|connect|integrat|যুক্ত|কানেক্ট/i, "link"],
  [/warn|mistake|wrong|risk|ভুল|সতর্ক|ঝুঁকি/i, "warning"],
  [/hot|trend|viral|ট্রেন্ড|ভাইরাল/i, "fire"],
  [/phone|mobile|reel|app|ফোন|মোবাইল|রিল|অ্যাপ/i, "mobile-phone"],
  [/computer|laptop|website|web|landing|পেজ|ওয়েবসাইট|ল্যান্ডিং/i, "laptop"],
  [/email|mail|inbox|ইমেইল|মেইল/i, "envelope"],
  [/day|week|month|calendar|schedule|দিন|সপ্তাহ|মাস/i, "calendar"],
  [/ad|campaign|promot|announce|অ্যাড|বিজ্ঞাপন|ক্যাম্পেইন/i, "megaphone"],
  [/data|report|stat|number|chart|ডেটা|রিপোর্ট|সংখ্যা/i, "bar-chart"],
  [/product|package|deliver|প্রোডাক্ট|পণ্য|ডেলিভারি/i, "package"],
  [/partner|deal|client|agency|ক্লায়েন্ট|এজেন্সি|চুক্তি/i, "handshake"],
  [/video|film|edit|ভিডিও|এডিট/i, "film-frames"],
  [/view|watch|see|look|reach|দেখ|রিচ|ভিউ/i, "eye"],
  [/sound|mute|voice|audio|শব্দ|ভয়েস/i, "speaker-high-volume"],
  [/done|check|correct|right|ready|ঠিক|সঠিক|হয়ে গেছে/i, "check-mark-button"],
  [/no|stop|never|bad|না|বন্ধ|খারাপ/i, "cross-mark"],
  [/world|global|country|দেশ|বিশ্ব/i, "globe-showing-americas"],
  [/star|quality|premium|তারকা|প্রিমিয়াম/i, "glowing-star"],
  [/gem|value|rare|মূল্য/i, "gem-stone"],
  [/notif|alert|bell|নোটিফিকেশন/i, "bell"],
  [/share|send|পাঠান|শেয়ার/i, "outbox-tray"],
  [/comment|chat|message|talk|কমেন্ট|মেসেজ|চ্যাট/i, "speech-balloon"],
];

// English alternatives must start a word ("ad" must not match "head"); Bangla ones match anywhere (suffixes)
for (const row of IDEA) {
  row[0] = new RegExp(row[0].source.split("|").map((a) => (/^[a-z]/i.test(a) ? `\\b${a}` : a)).join("|"), "i");
}

let uid = 0;
// make gradient/filter ids unique so two copies of one icon on a page do not clash
function uniq(body) {
  const p = `a${(uid++).toString(36)}`;
  return body.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
}
function svgOf(set, name, extra = "") {
  const S = SETS[set];
  const ic = S && S.icons[name];
  if (!ic) return null;
  const w = ic.width || S.width || 24, h = ic.height || S.height || 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ic.left || 0} ${ic.top || 0} ${w} ${h}"${extra}>${uniq(ic.body)}</svg>`;
}

// brand -> { svg, name, mono } or null
function brand(name) {
  const k = norm(name);
  if (!k) return null;
  // v29: "কার্ড ছাড়া ৩ ফ্রি AI" lost its Bangla letters here and became the brand "ai", so a stranger's logo opened the reel
  if (k.length < 4 && /[^\x00-\x7F]/.test(String(name))) return null;
  const tries = [...(BRAND_ALIAS[k] || []), `${k}-icon`, k];
  for (const t of tries) {
    if (t.startsWith("@si:")) { const s = svgOf("si", t.slice(4), ' fill="currentColor"'); if (s) return { svg: s, name, mono: true }; continue; }
    if (t.startsWith("@emoji:")) { const s = svgOf("emoji", t.slice(7)); if (s) return { svg: s, name, mono: false }; continue; }
    const s = svgOf("logos", t);
    if (s) return { svg: s, name, mono: false };
  }
  const s = svgOf("si", k, ' fill="currentColor"');
  return s ? { svg: s, name, mono: true } : null;
}

// v29: a list item that is a product's own name (ElevenLabs, ChatGPT, n8n) gets its logo without a "brand" field; plain
// words that happen to be company names (Target, Buffer) do not
function brandText(text) {
  const s = String(text || "").trim();
  return s.length <= 24 && (BRAND_ALIAS[norm(s)] || /[a-z][A-Z]|[a-z]\d/.test(s)) && !/[^\x00-\x7F]/.test(s) ? brand(s) : null;
}

// idea keyword or free text -> emoji svg (always returns something)
function idea(word, fallback = true) {
  const w = String(word || "");
  const slug = w.trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (SETS.emoji && SETS.emoji.icons[slug]) return svgOf("emoji", slug);
  for (const [re, name] of IDEA) if (re.test(w)) { const s = svgOf("emoji", name); if (s) return s; }
  return fallback ? svgOf("emoji", "light-bulb") || "" : null;
}
// UI glyph (Phosphor), drawn in currentColor
function ui(name) { return svgOf("ph", name, ' fill="currentColor"') || svgOf("ph", "circle-fill", ' fill="currentColor"') || ""; }

// element spec { brand } | { icon } | { emoji } | string -> svg
function element(e) {
  if (!e) return { svg: idea(""), kind: "idea" };
  if (typeof e === "string") { const b = brand(e); return b ? { ...b, kind: "brand" } : { svg: idea(e), kind: "idea" }; }
  if (e.brand) { const b = brand(e.brand); if (b) return { ...b, kind: "brand" }; return { svg: idea(e.brand), kind: "idea", name: e.brand }; }
  // audit fix (Dec 15): an icon name the set does not know now falls back to the item's own words, then the bulb
  const svg = idea(e.icon || e.emoji || "", false) || idea(e.text || "", false) || idea("");
  return { svg, kind: "idea", name: e.text || e.icon };
}

module.exports = { brand, brandText, idea, ui, element, available: () => Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, !!v])) };
