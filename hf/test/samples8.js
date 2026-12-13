// Image rulebook v4 samples (Dec 13). Facts come from posts already published on the Pages, with their sources.
module.exports = {
  en_news: {
    page: "EN", logo: "youtube", source: "Google blog, Dec 2026",
    title: "Shoppers can now buy [inside YouTube ads]", tag: "New", ui: "checkout", button: "Buy",
  },
  en_stat: {
    page: "EN", source: "Gupta Media via SugarNova, Dec 2024 to Jan 2025 Meta CPMs",
    title: "January Meta ads got [cheaper]",
    number: { prefix: "−", value: "24", suffix: "%" },
    bars: [{ label: "Dec", value: 10.83, text: "$10.83" }, { label: "Jan", value: 8.27, text: "$8.27", hi: true }],
  },
  en_album: {
    page: "EN", source: "SugarNova, Dec 2026",
    slides: [
      { title: "Fix [3 leaks] before you cut budget", icon: "budget", center: true },
      { step: 1, title: "Exclude your [Black Friday buyers]", icon: "shopping-bags" },
      { step: 2, title: "Merge ad sets that [starve for data]", icon: "target" },
      { step: 3, title: "Pause [sale ads] when the sale ends", icon: "stop-sign" },
      { title: "Which leak will you [fix first]?", icon: "idea", center: true },
    ],
  },
  bn_news: {
    page: "BN", logo: "youtube", source: "Google ব্লগ, ডিসেম্বর 2026",
    title: "YouTube অ্যাডেই এখন [সরাসরি কেনা]", tag: "নতুন", ui: "checkout", button: "কিনুন",
  },
  bn_vs: {
    page: "BN", source: "SugarNova, ডিসেম্বর 2026",
    title: "জানুয়ারিতে বাজেট [সমান হারে কাটবেন না]",
    vs: { bad: "সব কাটা", good: "লিক বন্ধ" },
  },
  bn_album: {
    page: "BN", source: "Skaler, ডিসেম্বর 2026",
    slides: [
      { title: "অ্যাড ব্রিফে [৩টা জিনিস] লাগবেই", icon: "idea", center: true },
      { step: 1, title: "অডিয়েন্স [কেন সাড়া দেবে]", icon: "speech-balloon" },
      { step: 2, title: "প্রথম লাইনের [হুবহু হুক]", icon: "target" },
      { step: 3, title: "কখন বন্ধ করবেন, [কিল রুল]", icon: "stop-sign" },
      { title: "আপনি কি [লিখিত ব্রিফ] দেন?", icon: "search", center: true },
    ],
  },
};
