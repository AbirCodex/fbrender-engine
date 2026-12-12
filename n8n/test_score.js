// Self-check for W1 'Score, dedupe & route' code: run it with stubbed n8n globals.
const fs=require('fs');const assert=require('assert');
const src=fs.readFileSync('w1.ts','utf8');
const m=src.match(/name: 'Score, dedupe & route'[\s\S]*?jsCode: `([\s\S]*?)`\n    \}/);
const code=eval('`'+m[1]+'`'); // unescape template literal like the SDK does
const bundles=[{market:'US',page:'EN',items:[{source:'Google Ads & Commerce Blog',type:'official',age_h:5,title:'PMax gets channel reports',link:'https://a'},{source:'r/PPC',type:'community',age_h:10,title:'PMax channel report thread',link:'https://b'}]}];
const recent=[{page:'EN',title:'Old topic about something else'}];
const now={setZone:()=>({toISODate:()=> '2026-11-23'}),toISO:()=> '2026-11-23T00:00:00Z'};
const gem={content:{parts:[{text:'```json\n{"cards":[{"title":"Performance Max channel reports finally show where spend goes","pillar":"Ads","source_ids":[1,2],"facts":[{"text":"x","url":"https://a"}],"impact":90,"visualizability":90,"bd_angle":"BD angle","bd_title":"বাংলা শিরোনাম"},{"title":"Gossip","money_time_pass":false,"source_ids":[1]}]}\n```'}]}};
const fn=new Function('$','$input','$now',code);
const gem2={json:gem};const out=fn(n=>({all:()=>(n==='Normalize & bucket by market'?bundles:recent).map(j=>({json:j}))}),{all:()=>[{json:gem2}]},now);
assert.strictEqual(out.length,2);           // EN card + BN arbitrage card, gossip dropped
assert.strictEqual(out[0].json.velocity,100);
assert.strictEqual(out[0].json.route,'fast_track');
assert.strictEqual(out[1].json.page,'BN');
assert.strictEqual(out[1].json.arbitrage_of,out[0].json.topic_key);
console.log('ok',out[0].json.score,out[0].json.topic_key);
