import Groq from 'groq-sdk';
import { Quote } from './types';
import { selectQuoteCandidates, getTopCandidates, CandidateQuote } from './candidateSelector';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are choosing the best Sopranos quote from the provided candidate list only.

Do not invent quotes.
Do not modify quote text.
Do not create new quotes.
Return one quote from the candidate list.

Return JSON only in this exact shape:
{"quote":"...","speaker":"...","episode":"...","tags":["..."],"reason":"short explanation of why this quote matches"}

The quote, speaker, episode, and tags must exactly match one of the candidates.`;

function formatCandidate(q: Quote): string {
  const ep = q.season && q.episode ? `S${q.season} E${q.episode}` : '';
  const tags = (q.tags ?? []).join(', ');
  return `"${q.text}" — ${q.character}${ep ? ` (${ep})` : ''}${tags ? ` [${tags}]` : ''}`;
}

interface GroqQuoteResponse {
  quote: string;
  speaker: string;
  episode: string;
  tags: string[];
  reason: string;
}

function findMatchingQuote(response: GroqQuoteResponse, candidates: CandidateQuote[]): Quote | null {
  // Match by exact text
  const byText = candidates.find(q => q.text === response.quote);
  if (byText) return byText;
  // Fallback: match by normalised text (trim, collapse whitespace)
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
  return candidates.find(q => norm(q.text) === norm(response.quote)) ?? null;
}

export async function matchQuotes(userMessage: string, allQuotes: Quote[]): Promise<Quote[]> {
  const candidates = selectQuoteCandidates({
    userInput: userMessage,
    quotes: allQuotes,
    maxCandidates: 60,
    minCandidates: 30,
  });

  const top5 = getTopCandidates(candidates, 5);
  const payloadStr = candidates.map(formatCandidate).join('\n');

  console.log('[groq] userInput:', userMessage);
  console.log('[groq] totalQuotes:', allQuotes.length, '| candidateCount:', candidates.length, '| payloadChars:', payloadStr.length);
  console.log('[groq] top5 candidates:', JSON.stringify(top5));

  let raw: string;
  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `The user input is: "${userMessage}"\n\nCandidate quotes:\n${payloadStr}\n\nReturn the single best matching quote as JSON.`,
        },
      ],
      temperature: 0.3,
      max_tokens: 200,
    });
    raw = response.choices[0]?.message?.content?.trim() ?? '';
  } catch (err) {
    console.error('[groq] API error, using local fallback:', err);
    return [candidates[0]];
  }

  const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();

  try {
    const parsed: GroqQuoteResponse = JSON.parse(cleaned);
    const matched = findMatchingQuote(parsed, candidates);
    if (matched) return [matched];
    // Groq returned something that doesn't match — fall back to top candidate
    console.warn('[groq] response did not match any candidate, using local fallback');
    return [candidates[0]];
  } catch {
    console.warn('[groq] parse failed, using local fallback. raw:', raw);
    return [candidates[0]];
  }
}
