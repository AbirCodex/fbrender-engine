// card8: turns the writer's card brief (visual_brief_json: template T01/T02/T14/T30/T31/T32/T40..., headline, ...)
// into a poster8 spec. Returns { spec } or { skip: reason }; on skip the server renders the old way (poster7 or the
// plain card), so a post is never lost because of the new look.
const poster8 = require("./poster8");
const assets = require("./assets");

// brands we show as a logo when the title names them (whole words only)
const BRANDS = {
  meta: "meta", facebook: "facebook", instagram: "instagram", whatsapp: "whatsapp", messenger: "messenger", threads: "threads",
  google: "google", "google ads": "googleads", youtube: "youtube", gmail: "gmail", ga4: "ga4", gemini: "gemini",
  chatgpt: "chatgpt", openai: "openai", claude: "claude", anthropic: "anthropic", tiktok: "tiktok", linkedin: "linkedin",
  shopify: "shopify", stripe: "stripe", n8n: "n8n", zapier: "zapier", canva: "canva", notion: "notion", upwork: "upwork",
  github: "github", figma: "figma", perplexity: "perplexity", microsoft: "microsoft", apple: "apple", amazon: "amazon",
};
const plain = (s) => String(s || "").replace(/[\[\]]/g, "");
// the writer sometimes marks line breaks inside a title with "|", " / " or "\\n"; poster8 breaks lines itself, so
// these become spaces (a raw "|" was printed on the BN-4 Dec 17 image and joined two words into one long line)
const cleanText = (t) => typeof t === "string" ? t.replace(/\\n|\n/g, " ").replace(/\s*\|\s*/g, " ").replace(/\s+\/\s+/g, " ").replace(/\s{2,}/g, " ").trim() : t;
function cleanBrief(p) {
  for (const k of ["title", "headline", "subhead", "eyebrow", "kicker"]) if (typeof p[k] === "string") p[k] = cleanText(p[k]);
  return p;
}
const words = (s) => plain(s).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

function findBrand(title) {
  const t = " " + plain(title).toLowerCase().replace(/[^\p{L}\p{N}+ ]/gu, " ") + " ";
  if (t.includes(" google ads ")) return BRANDS["google ads"];
  for (const k of Object.keys(BRANDS)) if (!k.includes(" ") && t.includes(` ${k} `)) return BRANDS[k];
  return null;
}

function toPoster8(p) {
  cleanBrief(p);
  const page = p.page === "BN" ? "BN" : "EN";
  const tpl = String(p.template || "");
  const max = page === "BN" ? 44 : 40;
  const fits = (t) => t && words(t) <= 7 && plain(t).length <= max && (String(t).match(/\[/g) || []).length <= 1;
  const title = [p.title, p.headline].find(fits);
  if (!title) return { skip: "title over 7 words / " + max + " characters" };
  const s = { page, title };
  const brand = findBrand(title);
  if (tpl === "T40" && p.repo) {
    Object.assign(s, { ui: "repo", repo: p.repo, logo: "github" });
  } else if (tpl === "T01" && p.anchor && p.anchor.value != null) {
    const label = words(p.anchor.label) <= 3 ? p.anchor.label : "";
    s.number = { value: p.anchor.text || p.anchor.value, label };
    s.center = true;
    if (brand) s.logo = brand;
  } else if (tpl === "T32" && p.them && p.me && words(p.them.label) <= 2 && words(p.me.label) <= 2) {
    s.vs = { bad: p.them.label, good: p.me.label };
    if (brand) s.logo = brand;
  } else {
    // list, prompt, claim and news cards: one hero picture that names the idea; the steps stay in the caption / comment
    // the picture names the idea in the title; a prompt card with no idea word in its title keeps the robot
    s.icon = (tpl === "T02" || tpl === "T30") && !assets.idea(plain(title), false) ? "robot" : title;
    s.center = true;
    if (brand) s.logo = brand;
    if (tpl === "T31" && p.eyebrow && words(p.eyebrow) <= 2 && !brand) s.tag = p.eyebrow;
  }
  if (s.vs && poster8.imageWords(s) > 10) { delete s.vs; s.icon = title; s.center = true; }
  const errs = poster8.check(s);
  if (errs.length) return { skip: errs.join("; ") };
  return { spec: s };
}

module.exports = { toPoster8, findBrand, cleanText, cleanBrief };
