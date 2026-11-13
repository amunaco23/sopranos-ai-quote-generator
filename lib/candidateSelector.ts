import { Quote } from './types';
import quotesData from '@/data/quotes.json';
import notesData from '@/data/quote-notes.json';
import { Bm25Index, tokenize } from './textSearch';

// ---------------------------------------------------------------------------
// Quote notes ("use when" + everyday keywords), keyed by normalized quote text
// so they survive the CSV → JSON regeneration renumbering ids.
// ---------------------------------------------------------------------------

export interface QuoteNote {
  use_when: string;
  keywords: string[];
}

export function noteKey(text: string): string {
  return text.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9]+/g, ' ').trim();
}

const NOTES = notesData as Record<string, QuoteNote>;

export function getNote(quote: Quote): QuoteNote | undefined {
  return NOTES[noteKey(quote.text)];
}

// ---------------------------------------------------------------------------
// Character aliases — "something from paulie about money"
// ---------------------------------------------------------------------------

const CHARACTER_ALIASES: Record<string, string> = {
  tony: 'Tony Soprano',
  'tony soprano': 'Tony Soprano',
  'tony b': 'Tony Blundetto',
  blundetto: 'Tony Blundetto',
  paulie: 'Paulie Gualtieri',
  'paulie walnuts': 'Paulie Gualtieri',
  christopher: 'Christopher Moltisanti',
  chris: 'Christopher Moltisanti',
  chrissy: 'Christopher Moltisanti',
  carmela: 'Carmela Soprano',
  junior: 'Uncle Junior',
  'uncle junior': 'Uncle Junior',
  silvio: 'Silvio Dante',
  sil: 'Silvio Dante',
  ralph: 'Ralph Cifaretto',
  ralphie: 'Ralph Cifaretto',
  johnny: 'Johnny Sack',
  'johnny sack': 'Johnny Sack',
  bobby: 'Bobby Bacala',
  bacala: 'Bobby Bacala',
  richie: 'Richie Aprile',
  melfi: 'Dr. Jennifer Melfi',
  adriana: 'Adriana La Cerva',
  ade: 'Adriana La Cerva',
  furio: 'Furio Giunta',
  phil: 'Phil Leotardo',
  pussy: 'Big Pussy Bonpensiero',
  'big pussy': 'Big Pussy Bonpensiero',
  'big pussy bonpensiero': 'Big Pussy Bonpensiero',
  feech: 'Feech La Manna',
  vito: 'Vito Spatafore',
  artie: 'Artie Bucco',
  carmine: 'Carmine Lupertazzi',
  meadow: 'Meadow Soprano',
  aj: "Anthony 'A.J.' Soprano Jr.",
  'a.j.': "Anthony 'A.J.' Soprano Jr.",
  hesh: "Herman 'Hesh' Rabkin",
  patsy: 'Patsy Parisi',
  livia: 'Livia Soprano',
};

export function detectCharacter(rawInput: string): string | null {
  const lower = ` ${rawInput.toLowerCase().replace(/[^a-z.' ]/g, ' ')} `;
  const sorted = Object.entries(CHARACTER_ALIASES).sort((a, b) => b[0].length - a[0].length);
  for (const [alias, fullName] of sorted) {
    if (lower.includes(` ${alias} `) || lower.includes(` ${alias}'s `) || lower.includes(` ${alias}s `)) {
      return fullName;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Index (built once per server instance over the full quote list)
// ---------------------------------------------------------------------------

const ALL_QUOTES = quotesData.quotes as Quote[];

const FIELD_WEIGHTS = { text: 1, tags: 1.2, useWhen: 1.3, keywords: 2 };

const index = new Bm25Index(
  ALL_QUOTES.filter(q => q.id !== undefined).map(q => {
    const note = getNote(q);
    return {
      id: q.id as number,
      fields: [
        { text: q.text, weight: FIELD_WEIGHTS.text },
        { text: (q.tags ?? []).join(' '), weight: FIELD_WEIGHTS.tags },
        { text: note?.use_when ?? '', weight: FIELD_WEIGHTS.useWhen },
        { text: (note?.keywords ?? []).join(' '), weight: FIELD_WEIGHTS.keywords },
      ],
    };
  })
);

const LIGHT_TAGS = new Set(['comedy', 'one-liner', 'crude humor', 'dark humor', 'insult']);

// ---------------------------------------------------------------------------
// Candidate selection
// ---------------------------------------------------------------------------

export interface QueryExpansion {
  situation?: string;
  keywords?: string[];
}

export interface CandidateQuote extends Quote {
  _score?: number;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildQueryTerms(userInput: string, expansion?: QueryExpansion | null): Map<string, number> {
  const terms = new Map<string, number>();
  const add = (text: string, weight: number) => {
    for (const t of tokenize(text)) terms.set(t, Math.max(terms.get(t) ?? 0, weight));
  };
  add(userInput, 1);
  if (expansion?.keywords?.length) add(expansion.keywords.join(' '), 0.6);
  if (expansion?.situation) add(expansion.situation, 0.35);
  return terms;
}

export function selectQuoteCandidates({
  userInput,
  quotes,
  expansion,
  maxCandidates = 20,
  minCandidates = 15,
}: {
  userInput: string;
  quotes: Quote[];
  expansion?: QueryExpansion | null;
  maxCandidates?: number;
  minCandidates?: number;
}): CandidateQuote[] {
  const allowed = new Map(quotes.filter(q => q.id !== undefined).map(q => [q.id as number, q]));
  // Blend a plain search of what they typed with the AI-expanded search, each
  // normalized to 0..1, so expansion can add good matches but never bury the
  // ones the literal words already found.
  const normalize = (m: Map<number, number>) => {
    const max = Math.max(0, ...m.values());
    return new Map([...m].map(([id, v]) => [id, max ? v / max : 0]));
  };
  const raw = normalize(index.search(buildQueryTerms(userInput)));
  const scores = new Map(raw);
  if (expansion?.keywords?.length || expansion?.situation) {
    const expanded = normalize(index.search(buildQueryTerms(userInput, expansion)));
    for (const [id, v] of expanded) scores.set(id, (scores.get(id) ?? 0) + v);
  }

  const character = detectCharacter(userInput);
  const scored: CandidateQuote[] = [];
  for (const [id, quote] of allowed) {
    let score = scores.get(id) ?? 0;
    if (character && quote.character === character) score = score * 1.5 + 0.5;
    if (score > 0) scored.push({ ...quote, _score: score });
  }
  scored.sort((a, b) => (b._score ?? 0) - (a._score ?? 0));

  // Dedupe near-identical quotes (the database has a few duplicates)
  const seen = new Set<string>();
  let candidates = scored.filter(q => {
    const k = noteKey(q.text);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  // Make sure a named character gets a fair showing
  if (character) {
    const own = candidates.filter(q => q.character === character);
    const rest = candidates.filter(q => q.character !== character);
    candidates = [...own.slice(0, Math.ceil(maxCandidates * 0.6)), ...rest, ...own.slice(Math.ceil(maxCandidates * 0.6))];
  }

  candidates = candidates.slice(0, maxCandidates);

  // Vague input ("bad day", "make me laugh"): pad with crowd-pleasers
  if (candidates.length < minCandidates) {
    const have = new Set(candidates.map(q => noteKey(q.text)));
    const pool = [...allowed.values()].filter(q => !have.has(noteKey(q.text)));
    const light = shuffle(
      pool.filter(q => (character ? q.character === character : true) && (q.tags ?? []).some(t => LIGHT_TAGS.has(t)))
    );
    const other = shuffle(pool.filter(q => !light.includes(q)));
    for (const q of [...light, ...other]) {
      if (candidates.length >= minCandidates) break;
      candidates.push({ ...q, _score: 0 });
    }
  }

  return candidates;
}

export function getTopCandidates(candidates: CandidateQuote[], n = 5) {
  return candidates
    .slice(0, n)
    .map(q => ({ score: Number((q._score ?? 0).toFixed(2)), quote: q.text.slice(0, 60), speaker: q.character }));
}
