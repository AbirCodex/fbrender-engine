// Image rulebook v6 samples (Dec 13). Facts come from posts already published on the Pages.
// Owner's rule (Dec 13): the title alone must tell the whole post in one plain line; no source text on the image
// (the source field stays here only as a note for the caption / first comment).
module.exports = {
  en_news: {
    page: "EN", logo: "youtube", source: "Google blog, Dec 2026",
    title: "YouTube ads now have a [Buy button]", tag: "New", ui: "checkout", button: "Buy", product: "running-shoe",
  },
  en_stat: {
    page: "EN", source: "Gupta Media via SugarNova, Dec 2024 to Jan 2025",
    title: "Meta ad costs [drop 24%] in January",
    bars: [{ label: "Dec", value: 10.83, text: "$10.83" }, { label: "Jan", value: 8.27, text: "$8.27", hi: true }],
  },
  en_album: {
    page: "EN", source: "SugarNova, Dec 2026",
    slides: [
      { title: "Fix [3 Meta ad leaks] in January", icon: "money-bag", center: true },
      { step: 1, title: "Exclude [Black Friday buyers] from new ads", icon: "shopping-bags" },
      { step: 2, title: "Merge ad sets that [get few sales]", icon: "bullseye" },
      { step: 3, title: "Turn off [sale ads] after the sale", icon: "stop-sign" },
      { title: "Which leak will you [fix first]?", icon: "light-bulb", center: true },
    ],
  },
  bn_news: {
    page: "BN", logo: "youtube", source: "Google ব্লগ, ডিসেম্বর 2026",
    title: "YouTube অ্যাড থেকেই এখন [প্রোডাক্ট কেনা যাবে]", tag: "নতুন", ui: "checkout", button: "কিনুন", product: "handbag",
  },
  bn_vs: {
    page: "BN", source: "SugarNova, ডিসেম্বর 2026",
    title: "জানুয়ারিতে [Meta অ্যাড বাজেট] কীভাবে কমাবেন",
    vs: { bad: "সব বন্ধ", good: "অপচয় বন্ধ" },
  },
  // GitHub repo posts (owner, Dec 13): live screenshot of the repo page + stars/forks from the GitHub API at render time.
  en_repo: {
    page: "EN", logo: "github", repo: "xtool-org/xtool", source: "github.com/xtool-org/xtool (README)",
    title: "Build iPhone apps [without a Mac]", ui: "repo",
  },
  bn_repo: {
    page: "BN", logo: "github", repo: "arjun988/blender-skills", source: "github.com/arjun988/blender-skills (README)",
    title: "AI এজেন্ট দিয়ে Blender-এ [৩D মডেল বানান]", ui: "repo",
  },
  bn_album: {
    page: "BN", source: "Skaler, ডিসেম্বর 2026",
    slides: [
      { title: "Meta অ্যাড ব্রিফে [৩টা জিনিস] লাগবেই", icon: "light-bulb", center: true },
      { step: 1, title: "কোন অডিয়েন্স [কেন কিনবে]", icon: "speech-balloon" },
      { step: 2, title: "অ্যাডের [প্রথম লাইন] হুবহু লিখুন", icon: "bullseye" },
      { step: 3, title: "কখন [অ্যাড বন্ধ] করবেন", icon: "stop-sign" },
      { title: "আপনি কি [লিখিত ব্রিফ] দেন?", icon: "magnifying-glass-tilted-left", center: true },
    ],
  },
};
