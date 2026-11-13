import Groq from 'groq-sdk';
import { Quote } from './types';
import {
  selectQuoteCandidates,
  getTopCandidates,
  getNote,
  CandidateQuote,
  QueryExpansion,
} from './candidateSelector';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: 7000, maxRetries: 0 });

// Groq retires models without warning — llama-3.3-70b-versatile disappeared and
// every request silently fell back to the top keyword hit. Override via env.
const EXPAND_MODEL = process.env.GROQ_EXPAND_MODEL ?? 'openai/gpt-oss-20b';
// Free tier = 8k tokens/min per model, so if the big model is rate-limited
// we fall through to the small one (separate budget), then to the top search hit.
const PICK_MODELS = (process.env.GROQ_PICK_MODELS ?? 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',');

// ---------------------------------------------------------------------------
// Step 1: turn "my coworker keeps eating my lunch" into searchable words
// ---------------------------------------------------------------------------

const EXPAND_PROMPT = `You help search a database of Sopranos quotes. The user describes something going on in their life (or asks for a kind of quote). Translate it into search terms.

Return JSON only: {"situation":"one plain sentence: what is happening and how they feel","keywords":["..."]}

keywords: 10-15 lowercase single words or short phrases — the emotions involved, everyday synonyms, and the broader themes (e.g. betrayal, loyalty, respect, money, debt, food, family, marriage, cheating, work, boss, death, grief, therapy, depression, anger, insult, stupidity, aging, health, gambling, sports, technology, religion, fear, confidence, laziness, greed, disrespect, revenge). Include words the user did not literally say, plus the gut-reaction phrases someone would say about it (e.g. "bad luck", "why me", "what a jerk", "screwed over", "celebrate", "proud").`;

export async function expandQuery(userMessage: string): Promise<QueryExpansion | null> {
  try {
    const res = await groq.chat.completions.create({
      model: EXPAND_MODEL,
      messages: [
        { role: 'system', content: EXPAND_PROMPT },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.2,
      max_tokens: 600,
      response_format: { type: 'json_object' },
      // @ts-expect-error — Groq-specific param for gpt-oss models
      reasoning_effort: 'low',
    });
    const parsed = JSON.parse(res.choices[0]?.message?.content ?? '{}');
    return {
      situation: typeof parsed.situation === 'string' ? parsed.situation : undefined,
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.filter((k: unknown) => typeof k === 'string') : [],
    };
  } catch (err) {
    console.error('[groq] expand failed, searching raw input only:', (err as Error).message);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Step 2: let the big model pick the quote that lands best as a reply
// ---------------------------------------------------------------------------

const PICK_PROMPT = `You are a Sopranos superfan picking the perfect quote to text back to a friend.

The user tells you what's going on with them. From the numbered candidates, pick the ONE quote that works best as a reply to exactly what they said.

How to judge:
- It must make sense as a reply to THEIR situation without needing the original scene. A quote about something else entirely (prison, a mob hit, a movie set) is wrong even if it shares a word.
- Match the specific situation first (hangover → drinking, fired → losing a job, promotion → moving up), then the feeling, then the general theme.
- Read each candidate's "use when" note — it says when the quote fits. Prefer quotes whose note describes their situation.
- Funny, blunt or attitude-filled replies beat generic ones, but only if they fit.
- If they ask for a specific character, pick that character's quote.
- The list is roughly sorted by a search engine, best first. Use that as a hint, not a rule.

Only choose from the candidates. Never invent or alter a quote.

Return JSON only: {"pick": <candidate number>, "reason": "<one short sentence>"}`;

function formatCandidate(q: Quote, n: number): string {
  const ep = q.season && q.episode ? ` (S${q.season}E${q.episode})` : '';
  const note = getNote(q);
  const useWhen = note?.use_when ? `\n   use when: ${note.use_when}` : '';
  return `${n}. "${q.text}" — ${q.character}${ep}${useWhen}`;
}

export async function pickQuote(
  userMessage: string,
  candidates: CandidateQuote[]
): Promise<{ quote: CandidateQuote; reason?: string; model?: string; usedFallback: boolean }> {
  const ordered = candidates;
  const payload = ordered.map((q, i) => formatCandidate(q, i + 1)).join('\n');

  for (const model of PICK_MODELS) {
    try {
      const res = await groq.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: PICK_PROMPT },
          { role: 'user', content: `What's going on: "${userMessage}"\n\nCandidates:\n${payload}` },
        ],
        temperature: 0.4,
        max_tokens: 1500,
        response_format: { type: 'json_object' },
        // @ts-expect-error — Groq-specific param for gpt-oss models
        reasoning_effort: 'low',
      });
      const parsed = JSON.parse(res.choices[0]?.message?.content ?? '{}');
      const n = Number(parsed.pick);
      if (Number.isInteger(n) && n >= 1 && n <= ordered.length) {
        return { quote: ordered[n - 1], reason: parsed.reason, model, usedFallback: false };
      }
      console.warn(`[groq] ${model} pick out of range:`, parsed);
    } catch (err) {
      console.error(`[groq] ${model} pick failed:`, (err as Error).message.slice(0, 160));
    }
  }
  return { quote: candidates[0], usedFallback: true };
}

// ---------------------------------------------------------------------------

export async function matchQuotes(userMessage: string, pool: Quote[]): Promise<Quote[]> {
  const t0 = Date.now();
  const expansion = await expandQuery(userMessage);
  const t1 = Date.now();
  const candidates = selectQuoteCandidates({ userInput: userMessage, quotes: pool, expansion });
  if (candidates.length === 0) return [];

  const { quote, reason, model, usedFallback } = await pickQuote(userMessage, candidates);
  const t2 = Date.now();

  console.log('[match]', JSON.stringify({
    input: userMessage,
    expansion,
    candidates: candidates.length,
    top5: getTopCandidates(candidates, 5),
    picked: { id: quote.id, speaker: quote.character, text: quote.text.slice(0, 80) },
    reason,
    model,
    usedFallback,
    ms: { expand: t1 - t0, pick: t2 - t1 },
  }));

  return [quote];
}
