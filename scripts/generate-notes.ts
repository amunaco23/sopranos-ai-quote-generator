// Writes "use when" notes + everyday keywords for any quote that doesn't have
// them yet, into data/quote-notes.json. Matching works without notes, but a
// quote with no notes is much harder to find from what people type.
//
//   npm run generate-notes            fill in missing notes
//   npm run generate-notes -- --check exit 1 if any quote is missing notes

import Groq from 'groq-sdk';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const envPath = join(process.cwd(), '.env.local');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

interface Quote { id: number; text: string; character: string; season?: number; episode?: number; tags?: string[] }
interface Note { use_when: string; keywords: string[] }

// Keep in sync with noteKey() in lib/candidateSelector.ts
const noteKey = (t: string) => t.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9]+/g, ' ').trim();

const notesPath = join(process.cwd(), 'data/quote-notes.json');
const quotes: Quote[] = JSON.parse(readFileSync(join(process.cwd(), 'data/quotes.json'), 'utf8')).quotes;
const notes: Record<string, Note> = existsSync(notesPath) ? JSON.parse(readFileSync(notesPath, 'utf8')) : {};

const missing = quotes.filter(q => !notes[noteKey(q.text)]);
const seen = new Set<string>();
const todo = missing.filter(q => !seen.has(noteKey(q.text)) && seen.add(noteKey(q.text)));

if (process.argv.includes('--check')) {
  console.log(`${todo.length} quote(s) missing notes`);
  todo.forEach(q => console.log(`  - ${q.character}: ${q.text.slice(0, 80)}`));
  process.exit(todo.length ? 1 : 0);
}

const PROMPT = `You annotate Sopranos quotes for an app where a user types what's going on in their life and gets a fitting Sopranos quote back.

For each quote, use your knowledge of the show and write:
- "use_when": 1-2 plain sentences describing real-life situations or moods where this quote lands as a reply (how it works as a response, not just its topic).
- "keywords": 10-20 lowercase everyday words/short phrases a user might type that should find this quote — situations, emotions, synonyms, slang. Include words NOT in the quote. No filler like "life" or "people".

Return JSON only: {"notes":[{"id":<id>,"use_when":"...","keywords":["..."]}]} with one entry per input quote.`;

async function main() {
  if (todo.length === 0) {
    console.log('✓ every quote has notes');
    return;
  }
  if (!process.env.GROQ_API_KEY) {
    console.error('GROQ_API_KEY not set — cannot generate notes');
    process.exit(1);
  }
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const model = process.env.GROQ_NOTES_MODEL ?? 'openai/gpt-oss-120b';

  for (let i = 0; i < todo.length; i += 8) {
    const batch = todo.slice(i, i + 8);
    const input = batch
      .map(q => JSON.stringify({ id: q.id, text: q.text, character: q.character, ep: q.season ? `S${q.season}E${q.episode}` : '', tags: q.tags }))
      .join('\n');

    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await groq.chat.completions.create({
          model,
          messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: input }],
          temperature: 0.3,
          max_tokens: 4000,
          response_format: { type: 'json_object' },
        });
        const parsed = JSON.parse(res.choices[0]?.message?.content ?? '{}');
        for (const n of parsed.notes ?? []) {
          const q = batch.find(b => b.id === n.id);
          if (q && typeof n.use_when === 'string' && Array.isArray(n.keywords)) {
            notes[noteKey(q.text)] = { use_when: n.use_when, keywords: n.keywords.map((k: string) => String(k).toLowerCase()) };
            console.log(`  + ${q.character}: ${q.text.slice(0, 60)}`);
          }
        }
        break;
      } catch (err) {
        console.warn(`  batch failed (attempt ${attempt}):`, (err as Error).message.slice(0, 120));
        await new Promise(r => setTimeout(r, 20000 * attempt)); // free tier: 8k tokens/min
      }
    }
  }

  const sorted = Object.fromEntries(Object.entries(notes).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(notesPath, JSON.stringify(sorted, null, 2) + '\n');
  const still = quotes.filter(q => !notes[noteKey(q.text)]).length;
  console.log(`✓ wrote ${notesPath} (${still} still missing)`);
}

main();
