// v23 image check (Dec 17 2026): posts each card brief in hf/test/cards23.json to a renderer started in CI
// (POST /render/card, the same call W5 makes, with a throwaway CI secret), and saves the PNG plus which renderer
// drew it and why poster8 skipped it. Test only. Usage: node hf/test/post_cards23.js http://localhost:8080 out
const fs = require("fs");
const path = require("path");
const [base, out] = [process.argv[2] || "http://localhost:8080", process.argv[3] || "out"];
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, "cards23.json"), "utf8"));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const report = [];
  for (const c of cards) {
    try {
      const r = await fetch(base + "/render/card", { method: "POST", headers: { "Content-Type": "application/json", "X-Render-Secret": process.env.CI_SECRET || "" }, body: JSON.stringify({ props: c.props, file_slug: c.name }) });
      const buf = Buffer.from(await r.arrayBuffer());
      const row = { name: c.name, status: r.status, renderer: r.headers.get("x-renderer") || "old card", skip: r.headers.get("x-poster8-skip") || "", style: r.headers.get("x-poster-style") || "" };
      if (r.ok) fs.writeFileSync(path.join(out, `card_${c.name}.png`), buf); else row.error = buf.toString().slice(0, 300);
      report.push(row);
      console.log(JSON.stringify(row));
    } catch (e) { report.push({ name: c.name, error: String(e.message || e) }); console.log(c.name, "failed", e.message); }
  }
  fs.writeFileSync(path.join(out, "cards_report.json"), JSON.stringify(report, null, 1));
})();
