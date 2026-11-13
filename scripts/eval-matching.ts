// Measures how well text input finds the right quote.
//
//   npm run eval:matching            retrieval only (does a good quote reach the AI?)
//   npm run eval:matching -- --e2e   full pipeline incl. the AI pick (uses Groq)
//   npm run eval:matching -- --no-expand   skip the query-expansion step
//
// Cases live in scripts/eval/cases.json: { input, good: [quote text, ...] }

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const envPath = join(process.cwd(), '.env.local');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const args = new Set(process.argv.slice(2));
const E2E = args.has('--e2e');
const EXPAND = !args.has('--no-expand');
// Groq free tier is 8k tokens/min per model — pace the AI calls
const ONLY = process.argv.find(a => a.startsWith('--only='))?.slice(7).split('|');
const DELAY_MS = E2E ? 15000 : EXPAND ? 4000 : 0;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function main() {
  const { selectQuoteCandidates, noteKey } = await import('../lib/candidateSelector');
  const { expandQuery, pickQuote } = await import('../lib/groq');
  const quotes = JSON.parse(readFileSync(join(process.cwd(), 'data/quotes.json'), 'utf8')).quotes;
  const cases: { input: string; good: string[] }[] = JSON.parse(
    readFileSync(join(process.cwd(), 'scripts/eval/cases.json'), 'utf8')
  ).filter((c: { input: string }) => !ONLY || ONLY.some(o => c.input.includes(o)));

  let hit1 = 0, hit10 = 0, hitAll = 0, rr = 0, picked = 0, fallbacks = 0;
  const models: Record<string, number> = {};
  const misses: string[] = [];

  for (const [i, c] of cases.entries()) {
    if (i > 0 && DELAY_MS) await sleep(DELAY_MS);
    const good = new Set(c.good.map(noteKey));
    const expansion = EXPAND ? await expandQuery(c.input) : null;
    const cands = selectQuoteCandidates({ userInput: c.input, quotes, expansion });
    const ranks = cands.map((q, i) => (good.has(noteKey(q.text)) ? i + 1 : 0)).filter(Boolean);
    const first = ranks[0] ?? 0;
    if (first === 1) hit1++;
    if (first && first <= 10) hit10++;
    if (first) hitAll++;
    if (first) rr += 1 / first;

    let line = `${first ? `#${String(first).padStart(2)}` : ' --'}  ${c.input}`;
    if (E2E) {
      const { quote, usedFallback, model } = await pickQuote(c.input, cands);
      models[model ?? 'search-fallback'] = (models[model ?? 'search-fallback'] ?? 0) + 1;
      const ok = good.has(noteKey(quote.text));
      if (ok) picked++;
      if (usedFallback) fallbacks++;
      line = `${ok ? '✓' : '✗'} ${line}\n        → ${quote.character}: ${quote.text.slice(0, 90)}`;
      if (!ok) misses.push(c.input);
    }
    console.log(line);
  }

  const n = cases.length;
  const pct = (x: number) => `${((100 * x) / n).toFixed(0)}%`;
  console.log('\n──────────────');
  console.log(`cases: ${n}   expansion: ${EXPAND ? 'on' : 'off'}`);
  console.log(`good quote ranked #1:        ${pct(hit1)}`);
  console.log(`good quote in top 10:        ${pct(hit10)}`);
  console.log(`good quote reaches the AI:   ${pct(hitAll)}`);
  console.log(`MRR:                         ${(rr / n).toFixed(3)}`);
  if (E2E) {
    console.log(`AI picked a good quote:      ${pct(picked)}   (fallbacks: ${fallbacks})`);
    console.log('models used:', models);
  }
}

main();
