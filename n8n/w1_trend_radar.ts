import { workflow, node, trigger, expr, splitInBatches, nextBatch } from '@n8n/workflow-sdk';

const schedule = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.4,
  config: {
    name: 'Daily 05:30 BDT',
    parameters: {
      rule: { interval: [{ field: 'cronExpression', expression: '0 30 5 * * *' }] }
    }
  }
});

const getRecent = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Get recent topics',
    alwaysOutputData: true,
    executeOnce: true,
    parameters: {
      resource: 'row',
      operation: 'get',
      dataTableId: { __rl: true, mode: 'id', value: 'rsvkStmkEtEkyH3s', cachedResultName: 'fb_topics' },
      returnAll: false,
      limit: 400,
      orderBy: true,
      orderByColumn: 'createdAt',
      orderByDirection: 'DESC'
    }
  }
});

const feedList = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Feed list',
    executeOnce: true,
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: `// One item per feed. market: US | BD. type: official | spike | community
const gn = function (q, lang) {
  const loc = lang === 'bn' ? 'hl=bn&gl=BD&ceid=BD:bn' : (lang === 'bd-en' ? 'hl=en-BD&gl=BD&ceid=BD:en' : 'hl=en-US&gl=US&ceid=US:en');
  return 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&' + loc;
};
const feeds = [
  { market: 'US', type: 'official', name: 'Google Ads & Commerce Blog', url: 'https://blog.google/products/ads-commerce/rss/' },
  { market: 'US', type: 'official', name: 'Google AI Blog', url: 'https://blog.google/technology/ai/rss/' },
  { market: 'US', type: 'official', name: 'OpenAI News', url: 'https://openai.com/news/rss.xml' },
  { market: 'US', type: 'official', name: 'News: Meta Ads updates', url: gn('("Meta Ads" OR "Advantage+" OR "Meta for Business") when:3d', 'en') },
  { market: 'US', type: 'official', name: 'News: AI agents & MCP for business', url: gn('("AI agent" OR "Model Context Protocol" OR "Claude Code" OR n8n) small business when:3d', 'en') },
  { market: 'US', type: 'official', name: 'News: GEO / AEO / AI search', url: gn('("generative engine optimization" OR "answer engine optimization" OR "AI Overviews" OR "AI Mode") when:7d', 'en') },
  { market: 'US', type: 'official', name: 'News: Google Ads updates', url: gn('("Google Ads" OR "Performance Max" OR "Demand Gen") update when:3d', 'en') },
  { market: 'US', type: 'spike', name: 'Google Trends US', url: 'https://trends.google.com/trending/rss?geo=US' },
  { market: 'US', type: 'community', name: 'r/PPC', url: 'https://www.reddit.com/r/PPC/top/.rss?t=day' },
  { market: 'US', type: 'community', name: 'r/FacebookAds', url: 'https://www.reddit.com/r/FacebookAds/top/.rss?t=day' },
  { market: 'US', type: 'community', name: 'r/smallbusiness', url: 'https://www.reddit.com/r/smallbusiness/top/.rss?t=day' },
  { market: 'US', type: 'community', name: 'r/n8n', url: 'https://www.reddit.com/r/n8n/top/.rss?t=day' },
  { market: 'US', type: 'community', name: 'Hacker News 150+', url: 'https://hnrss.org/frontpage?points=150' },
  { market: 'US', type: 'community', name: 'Product Hunt', url: 'https://www.producthunt.com/feed' },
  { market: 'BD', type: 'official', name: 'Prothom Alo', url: 'https://www.prothomalo.com/stories.rss' },
  { market: 'BD', type: 'official', name: 'Future Startup', url: 'https://futurestartup.com/feed/' },
  { market: 'BD', type: 'official', name: 'News: TBS business & tech', url: gn('site:tbsnews.net (e-commerce OR f-commerce OR startup OR digital OR AI OR Facebook) when:3d', 'bd-en') },
  { market: 'BD', type: 'official', name: 'News BD (EN): e-commerce, ads, AI', url: gn('Bangladesh ("e-commerce" OR "f-commerce" OR "digital marketing" OR "Facebook ads" OR AI OR freelancing) when:3d', 'bd-en') },
  { market: 'BD', type: 'official', name: 'News BD (BN): F-commerce, ads', url: gn('(এফ-কমার্স OR ই-কমার্স OR "ফেসবুক বিজ্ঞাপন" OR ফ্রিল্যান্সিং OR "কৃত্রিম বুদ্ধিমত্তা") when:3d', 'bn') },
  { market: 'BD', type: 'spike', name: 'Google Trends BD', url: 'https://trends.google.com/trending/rss?geo=BD' }
];
return feeds.map(function (f) { return { json: f }; });`
    }
  }
});

const readFeeds = node({
  type: 'n8n-nodes-base.rssFeedRead',
  version: 1.2,
  config: {
    name: 'Read feeds',
    onError: 'continueRegularOutput',
    retryOnFail: true,
    maxTries: 2,
    parameters: {
      url: expr('{{ $json.url }}'),
      options: { customFields: 'ht:approx_traffic' }
    }
  }
});

// RSS Read handles one URL per call, so loop the feed list one feed at a time.
const loopFeeds = splitInBatches({ version: 3, config: { name: 'Loop feeds', parameters: { batchSize: 1 } } });

const tagFeed = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Tag with feed',
    parameters: {
      mode: 'manual',
      includeOtherFields: true,
      assignments: {
        assignments: [
          { id: 'f-market', name: '_market', value: expr("{{ $('Loop feeds').first().json.market }}"), type: 'string' },
          { id: 'f-type', name: '_type', value: expr("{{ $('Loop feeds').first().json.type }}"), type: 'string' },
          { id: 'f-source', name: '_source', value: expr("{{ $('Loop feeds').first().json.name }}"), type: 'string' }
        ]
      }
    }
  }
});

const normalize = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Normalize & bucket by market',
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: `// Keep items <= 72h old, max 8 per feed, then one bundle per market for the Trend Scout.
const now = Date.now();
const perFeed = {};
const out = { US: [], BD: [] };
for (const it of $input.all()) {
  const j = it.json;
  if (j.error || !j.title) continue;
  const feed = { market: j._market, type: j._type, name: j._source };
  if (!out[feed.market]) continue;
  const ts = Date.parse(j.isoDate || j.pubDate || '');
  const ageH = isNaN(ts) ? 24 : Math.max(0, (now - ts) / 3600000);
  if (ageH > 72) continue;
  perFeed[feed.name] = (perFeed[feed.name] || 0) + 1;
  if (perFeed[feed.name] > 8) continue;
  const snippet = String(j.contentSnippet || j.content || '').replace(/\\s+/g, ' ').slice(0, 220);
  out[feed.market].push({ source: feed.name, type: feed.type, age_h: Math.round(ageH), title: String(j.title).slice(0, 200), snippet: snippet, link: j.link || '' });
}
// Recent topics (21 days) for novelty
const cutoff = now - 21 * 86400000;
const recent = $('Get recent topics').all().map(function (i) { return i.json; })
  .filter(function (r) { return r.title && Date.parse(r.found_at || r.createdAt || 0) >= cutoff; });
return ['US', 'BD'].filter(function (m) { return out[m].length > 0; }).map(function (m) {
  const items = out[m].map(function (x, idx) { return Object.assign({ id: idx + 1 }, x); });
  const lines = items.map(function (x) { return '[' + x.id + '] (' + x.type + ' | ' + x.source + ' | ' + x.age_h + 'h) ' + x.title + (x.snippet ? ' :: ' + x.snippet : ''); }).join('\\n');
  const recentTitles = recent.filter(function (r) { return r.page === (m === 'US' ? 'EN' : 'BN'); }).slice(0, 80).map(function (r) { return '- ' + r.title; }).join('\\n');
  return { json: { market: m, page: m === 'US' ? 'EN' : 'BN', items: items, items_text: lines, recent_titles: recentTitles || '(none yet)' } };
});`
    }
  }
});

const scout = node({
  type: '@n8n/n8n-nodes-langchain.googleGemini',
  version: 1.2,
  config: {
    name: 'A1 Trend Scout (Gemini)',
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    credentials: { googlePalmApi: { id: 'nipkynLEyCfBg7UD', name: 'Google Gemini(PaLM) Api account' } },
    parameters: {
      resource: 'text',
      operation: 'message',
      modelId: { __rl: true, mode: 'id', value: 'models/gemini-3.8-flash' },
      messages: {
        values: [
          {
            role: 'user',
            content: expr(`MARKET: {{ $json.market }}
PAGE: {{ $json.page === 'EN' ? 'Abir AdCode Lab (US small-business owners, marketers, solopreneurs)' : 'Abir Hassan - Ads, AI & Business Growth (Bangladeshi F-commerce owners, freelancers, agency staff)' }}
TODAY: {{ $now.setZone('Asia/Dhaka').toISODate() }}

PILLARS:
{{ $json.page === 'EN' ? 'AI workflows & no-code automation (10+ hrs/week saved) | Meta & Google Ads profit math & tracking | AI agents, MCP, prompt engineering, Claude/Claude Code skills & plugins | AI guardrails, observability, GEO/AEO & AI search | Business strategy & no-fluff case studies | Solopreneur & fractional CEO/COO tools | Social commerce & modern digital skills | Business finance for owners (ad budget, cash flow, tool ROI)' : 'Meta & Google Ads profit math | F-commerce, outside-Dhaka e-commerce & vertical businesses | AI agents & no-code automation | AI tools for marketing & sales | Modern digital skills & tech trends | Verified BD trends' }}

TOPICS USED IN LAST 21 DAYS (do not repeat these angles):
{{ $json.recent_titles }}

RAW ITEMS (id, type, source, age, title :: snippet):
{{ $json.items_text }}`)
          }
        ]
      },
      builtInTools: { googleSearch: true },
      options: {
        systemMessage: `# ROLE
You are A1 Trend Scout, a senior market research analyst for a performance-marketing practitioner (Meta Ads + Google Ads + AI automation). You separate real, useful trends from noise.

# TASK
From RAW ITEMS, find at most 8 topic cards worth a Facebook post for this PAGE.
1. Drop anything that fails the money/time test: "Will this help the reader cut ad cost, raise sales, or save hours per week?" Politics, sports, celebrity, crime and gossip always fail.
2. Cluster items about the same event; list every matching item id in source_ids.
3. Use Google Search only to confirm facts or find the official source of a claim. For the BD market also search for real Bangla/Banglish pain (e.g. "Meta ads card Bangladesh", "F-commerce return rate").
4. Score impact (0-100: direct link to ROAS, CPA, sales or hours saved) and visualizability (0-100: can it be shown in 1-2 seconds as one big number, before/after or a simple chart).
5. Write primary_search_query and 2 secondary_queries the way real people type them (BN page: Bangla or Banglish as people actually search).
6. For the US market only: if the trend will hit Bangladeshi F-commerce/advertisers in 1-3 weeks, fill bd_angle (one line, local pain + small-budget fix) and bd_title (Bangla); else leave both empty.

# RULES
- facts: only claims stated in the RAW ITEMS or in a page you actually found with Google Search; each fact has the exact url. Never invent numbers, dates or quotes. Fewer facts is fine.
- Never repeat an angle from TOPICS USED IN LAST 21 DAYS.
- Personal investing or tax advice is out of scope.
- Titles: specific and plain, no clickbait, max 90 chars. BN page titles in Bangla.

# OUTPUT FORMAT
Return ONLY one JSON object, no markdown fences:
{"cards":[{"title":"","pillar":"","why_now":"","primary_search_query":"","secondary_queries":["",""],"source_ids":[1],"facts":[{"text":"","url":""}],"impact":0,"visualizability":0,"money_time_pass":true,"bd_angle":"","bd_title":""}]}

# STOP CONDITION
Stop after the JSON object. If nothing passes, return {"cards":[]}.`,
        temperature: 0.4,
        maxOutputTokens: 6000
      }
    }
  }
});

const scoreRoute = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Score, dedupe & route',
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: `// Trend Score = 0.30 Velocity + 0.30 Impact + 0.20 Visualizability + 0.20 Credibility/Novelty
const bundles = $('Normalize & bucket by market').all().map(function (i) { return i.json; });
const recent = $('Get recent topics').all().map(function (i) { return i.json; }).filter(function (r) { return r.title; });
const today = $now.setZone('Asia/Dhaka').toISODate();
const words = function (s) { return String(s || '').toLowerCase().replace(/[^\\p{L}\\p{N}\\s]/gu, ' ').split(/\\s+/).filter(function (w) { return w.length > 2; }); };
const jaccard = function (a, b) { const A = new Set(words(a)); const B = new Set(words(b)); if (!A.size || !B.size) return 0; let n = 0; A.forEach(function (w) { if (B.has(w)) n++; }); return n / (A.size + B.size - n); };
const slug = function (s) { return words(s).slice(0, 8).join('-').slice(0, 70) || 'topic'; };
const clamp = function (x) { return Math.max(0, Math.min(100, Math.round(Number(x) || 0))); };
const parse = function (raw) {
  const txt = String(raw || '').replace(/^\\s*\\\`\\\`\\\`(json)?/i, '').replace(/\\\`\\\`\\\`\\s*$/, '').trim();
  const s = txt.indexOf('{'); const e = txt.lastIndexOf('}');
  try { return JSON.parse(txt.slice(s, e + 1)); } catch (err) { return { cards: [] }; }
};
const out = [];
$input.all().forEach(function (it, idx) {
  const b = bundles[idx]; if (!b) return;
  const j = it.json;
  // Gemini node output shape varies by version: find the first string that holds the cards JSON.
  const findText = function (o, d) { if (d > 6 || o == null) return ''; if (typeof o === 'string') return o.indexOf('"cards"') >= 0 ? o : ''; if (typeof o === 'object') { for (const k in o) { const t = findText(o[k], d + 1); if (t) return t; } } return ''; };
  const raw = findText(j, 0);
  const cards = (parse(raw).cards || []).slice(0, 8);
  cards.forEach(function (c) {
    if (c.money_time_pass === false || !c.title) return;
    const src = (c.source_ids || []).map(function (id) { return b.items[id - 1]; }).filter(Boolean);
    if (!src.length) return;
    const distinct = new Set(src.map(function (s) { return s.source; })).size;
    const minAge = Math.min.apply(null, src.map(function (s) { return s.age_h; }));
    const velocity = clamp((distinct >= 2 ? 100 : 55) - (minAge <= 24 ? 0 : (minAge <= 48 ? 15 : 30)));
    const facts = (c.facts || []).filter(function (f) { return f && f.text && /^https:\\/\\//.test(f.url || ''); });
    const official = src.some(function (s) { return s.type === 'official'; });
    const dup = recent.some(function (r) { return r.page === b.page && jaccard(r.title, c.title) >= 0.5; });
    const credibility = dup ? 0 : clamp((official ? 40 : 15) + Math.min(30, facts.length * 15) + 30);
    const impact = clamp(c.impact); const vis = clamp(c.visualizability);
    const score = Math.round(0.3 * velocity + 0.3 * impact + 0.2 * vis + 0.2 * credibility);
    const card = {
      topic_key: b.page + '-' + today + '-' + slug(c.title),
      page: b.page, pillar: c.pillar || '', title: c.title, why_now: c.why_now || '',
      primary_search_query: c.primary_search_query || '',
      secondary_queries: JSON.stringify(c.secondary_queries || []),
      sources_json: JSON.stringify(src.map(function (s) { return { source: s.source, type: s.type, title: s.title, link: s.link, age_h: s.age_h }; })),
      facts_json: JSON.stringify(facts),
      velocity: velocity, impact: impact, visualizability: vis, credibility: credibility, score: score,
      route: dup ? 'drop' : (score >= 80 ? 'fast_track' : (score >= 65 ? 'batch' : 'drop')),
      arbitrage_of: '', status: dup ? 'duplicate' : 'new', found_at: $now.toISO()
    };
    out.push(card);
    if (b.market === 'US' && score >= 85 && c.bd_angle && c.bd_title) {
      out.push(Object.assign({}, card, {
        topic_key: 'BN-' + today + '-' + slug(c.title), page: 'BN', pillar: 'arbitrage', title: c.bd_title,
        why_now: c.bd_angle + ' (US trend; BD impact expected in 1-3 weeks)',
        primary_search_query: '', secondary_queries: '[]', facts_json: '[]',
        score: Math.max(65, score - 10), route: 'batch', arbitrage_of: card.topic_key, status: 'needs_bd_research'
      }));
    }
  });
});
// Max 1 fast-track per page per day: keep the best, demote the rest to batch.
['EN', 'BN'].forEach(function (p) {
  const ft = out.filter(function (c) { return c.page === p && c.route === 'fast_track'; }).sort(function (a, b) { return b.score - a.score; });
  ft.slice(1).forEach(function (c) { c.route = 'batch'; });
});
return out.filter(function (c) { return c.route !== 'drop' || c.status === 'duplicate'; }).map(function (c) { return { json: c }; });`
    }
  }
});

const insertTopics = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Save topic cards',
    parameters: {
      resource: 'row',
      operation: 'insert',
      dataTableId: { __rl: true, mode: 'id', value: 'rsvkStmkEtEkyH3s', cachedResultName: 'fb_topics' },
      columns: { mappingMode: 'autoMapInputData', value: null }
    }
  }
});

export default workflow('fb-w1-trend-radar', 'FB Engine · W1 Trend Radar (A1 Trend Scout)')
  .add(schedule)
  .to(getRecent)
  .to(feedList)
  .to(loopFeeds
    .onDone(normalize.to(scout))
    .onEachBatch(readFeeds.to(tagFeed).to(nextBatch(loopFeeds))))
  .add(scout)
  .to(scoreRoute)
  .to(insertTopics)
  .group('Collect sources', [getRecent, feedList, loopFeeds, readFeeds, tagFeed, normalize], {
    description: 'Loops 20 US + BD feeds (official, search spike, community), keeps items under 72h, bundles one list per market'
  })
  .group('A1 Trend Scout', [scout, scoreRoute, insertTopics], {
    description: 'Gemini + Google Search clusters and filters trends; code scores 0-100, dedupes vs 21 days, routes and saves cards'
  });
