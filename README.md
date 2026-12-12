# FB Engine renderer

Render service for the FB content engine (n8n W5 images, W11 reels). Runs as one Docker container on the VPS.

## Branch v9-explainer (Dec 12, 2026)

- `hf/explainer.js`: explainer reel templates. A reel spec with `"template": "data"` or `"template": "howto"`
  is drawn with them; any other spec still uses `hf/build.js`, so nothing changes until W11 sends a template.
  - **data:** bar charts that build bar by bar, line charts that draw themselves with a moving dot, ring gauges,
    counting numbers, callouts with arrows, before/after cards.
  - **howto:** a process map with numbered nodes, a token that travels step to step with the voice, ticks on
    finished steps and a step counter.
  - Each template has 3 colour variants; `spec.avoid` (variant names) keeps the next reel from repeating one.
  - Layout: title 250-350 px, visual 380-1000 px, spoken key words 1040-1330 px, sides 108 px.
- New scene types: `chart` (values, labels, kind bar|line, highlight, unit, note) and `flow` (items).
- Offline check (no browser): `node hf/test/explainer_test.js`

The live server still runs v6 (`fbrender-v6.tgz`). Don't run `deploy.sh` from this branch on the live
container until a test render has been looked at.
