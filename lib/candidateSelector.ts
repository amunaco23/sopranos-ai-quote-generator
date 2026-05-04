import { Quote } from './types';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'to', 'of', 'in', 'on', 'for',
  'with', 'is', 'are', 'was', 'were', 'be', 'been', 'this', 'that', 'it', 'i',
  'me', 'my', 'you', 'your', 'he', 'she', 'they', 'we', 'us', 'them', 'his',
  'her', 'their', 'our', 'do', 'does', 'did', 'not', 'so', 'just', 'like', 'about',
]);

const THEME_SYNONYMS: Record<string, string[]> = {
  money: ['money', 'cash', 'rich', 'broke', 'earn', 'earning', 'pay', 'paid', 'wager', 'business', 'deal'],
  anger: ['angry', 'mad', 'pissed', 'furious', 'rage', 'annoyed', 'frustrated'],
  insult: ['insult', 'roast', 'burn', 'make fun', 'disrespect', 'clown', 'idiot', 'stupid'],
  work: ['work', 'job', 'boss', 'career', 'office', 'earning', 'business'],
  family: ['family', 'mother', 'father', 'mom', 'dad', 'son', 'daughter', 'wife', 'husband'],
  food: ['food', 'eat', 'dinner', 'lunch', 'pasta', 'gabagool', 'ziti', 'restaurant'],
  sadness: ['sad', 'depressed', 'lonely', 'hurt', 'grief', 'miserable', 'rough day'],
  confidence: ['confident', 'strong', 'boss', 'power', 'alpha', 'respect'],
  confusion: ['confused', 'lost', 'unclear', 'what happened', 'dont understand'],
  relationship: ['girlfriend', 'boyfriend', 'wife', 'husband', 'dating', 'love', 'breakup', 'marriage'],
  religion: ['god', 'catholic', 'church', 'hell', 'sacred', 'religion'],
  death: ['death', 'die', 'dead', 'killed', 'murder', 'funeral'],
  loyalty: ['loyal', 'loyalty', 'trust', 'betray', 'betrayal', 'rat'],
  fear: ['scared', 'afraid', 'fear', 'worried', 'panic'],
  sex: ['sex', 'horny', 'gay', 'wife', 'girlfriend', 'cheating'],
  depression: ['depression', 'depressed', 'mental health', 'therapy', 'therapist'],
  comedy: ['funny', 'joke', 'lol', 'comedy', 'ridiculous'],
  intimidation: ['threat', 'warning', 'intimidate', 'pressure', 'danger'],
  identity: ['italian', 'identity', 'who am i', 'culture', 'family'],
  health: ['sick', 'health', 'doctor', 'cancer', 'weight'],
};

const CHARACTER_ALIASES: Record<string, string> = {
  tony: 'Tony Soprano',
  paulie: 'Paulie Gualtieri',
  christopher: 'Christopher Moltisanti',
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
  richie: 'Richie Aprile',
  melfi: 'Dr. Jennifer Melfi',
  adriana: 'Adriana La Cerva',
  furio: 'Furio Giunta',
  phil: 'Phil Leotardo',
};

const HIGH_SIGNAL_TAGS = new Set([
  'insult', 'anger', 'money', 'family', 'power', 'respect', 'food',
  'depression', 'intimidation', 'relationship',
]);

const FALLBACK_TAGS = ['comedy', 'dark humor', 'insult', 'power'];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 0 && !STOP_WORDS.has(w));
}

function inferThemes(keywords: string[], rawInput: string): string[] {
  const lower = rawInput.toLowerCase();
  const themes: Set<string> = new Set();
  for (const [theme, synonyms] of Object.entries(THEME_SYNONYMS)) {
    if (synonyms.some(s => keywords.includes(s) || lower.includes(s))) {
      themes.add(theme);
    }
  }
  return [...themes];
}

function detectCharacterAlias(rawInput: string): string | null {
  const lower = rawInput.toLowerCase().trim();
  // Check multi-word aliases first (longer matches win)
  const sorted = Object.entries(CHARACTER_ALIASES).sort((a, b) => b[0].length - a[0].length);
  for (const [alias, fullName] of sorted) {
    if (lower.includes(alias)) return fullName;
  }
  return null;
}

function detectEpisodeRef(rawInput: string): { season?: number; episode?: number } | null {
  const match = rawInput.match(/S(\d+)(?:\s*E(\d+))?/i);
  if (!match) return null;
  return { season: parseInt(match[1], 10), episode: match[2] ? parseInt(match[2], 10) : undefined };
}

function scoreQuote(
  quote: Quote,
  keywords: string[],
  themes: string[],
  characterAlias: string | null,
  episodeRef: { season?: number; episode?: number } | null
): number {
  let score = 0;
  const tags = (quote.tags ?? []).map(t => t.toLowerCase());
  const quoteLower = quote.text.toLowerCase();
  const speakerLower = quote.character.toLowerCase();

  // Character alias boost
  if (characterAlias && quote.character === characterAlias) score += 20;

  // Episode reference
  if (episodeRef) {
    if (episodeRef.season && quote.season === episodeRef.season) {
      score += 5;
      if (episodeRef.episode && quote.episode === episodeRef.episode) score += 5;
    }
  }

  // Theme matches tag
  for (const theme of themes) {
    if (tags.includes(theme)) score += 10;
  }

  for (const kw of keywords) {
    // Exact tag match
    if (tags.some(t => t === kw)) score += 9;
    // Exact speaker word match
    if (speakerLower.split(/\s+/).includes(kw)) score += 8;
    // Partial tag match
    else if (tags.some(t => t.includes(kw) || kw.includes(t))) score += 3;
    // Exact word in quote text
    const quoteWords = quoteLower.split(/\s+/);
    if (quoteWords.includes(kw)) score += 4;
    // Partial match in quote text
    else if (quoteLower.includes(kw)) score += 2;
  }

  // Vague input fallback: comedy/dark humor gets a small boost
  if (keywords.length === 0) {
    if (tags.includes('comedy') || tags.includes('dark humor')) score += 2;
  }

  // High-signal tags passive boost
  if (tags.some(t => HIGH_SIGNAL_TAGS.has(t))) score += 1;

  return score;
}

export interface CandidateQuote extends Quote {
  _score?: number;
}

export function selectQuoteCandidates({
  userInput,
  quotes,
  maxCandidates = 60,
  minCandidates = 30,
}: {
  userInput: string;
  quotes: Quote[];
  maxCandidates?: number;
  minCandidates?: number;
}): CandidateQuote[] {
  const keywords = tokenize(userInput);
  const themes = inferThemes(keywords, userInput);
  const characterAlias = detectCharacterAlias(userInput);
  const episodeRef = detectEpisodeRef(userInput);

  // Score all quotes
  const scored: CandidateQuote[] = quotes.map(q => ({
    ...q,
    _score: scoreQuote(q, keywords, themes, characterAlias, episodeRef),
  }));

  // Sort by score descending
  scored.sort((a, b) => (b._score ?? 0) - (a._score ?? 0));

  // Take positively scored quotes up to maxCandidates
  let candidates = scored.filter(q => (q._score ?? 0) > 0).slice(0, maxCandidates);

  // Fill up to minCandidates if needed
  if (candidates.length < minCandidates) {
    const candidateIds = new Set(candidates.map(q => q.id));
    const remaining = scored.filter(q => !candidateIds.has(q.id));

    // Fill from fallback tag pools first
    const fallbackPool: CandidateQuote[] = [];
    for (const tag of FALLBACK_TAGS) {
      for (const q of remaining) {
        if ((q.tags ?? []).map(t => t.toLowerCase()).includes(tag) && !new Set(fallbackPool.map(x => x.id)).has(q.id)) {
          fallbackPool.push(q);
        }
      }
    }

    // Then random from the rest
    const fallbackIds = new Set(fallbackPool.map(q => q.id));
    const randomPool = remaining.filter(q => !fallbackIds.has(q.id)).sort(() => Math.random() - 0.5);

    const fill = [...fallbackPool, ...randomPool];
    const needed = minCandidates - candidates.length;
    candidates = [...candidates, ...fill.slice(0, needed)];
  }

  // Deduplicate by text
  const seen = new Set<string>();
  const deduped = candidates.filter(q => {
    if (seen.has(q.text)) return false;
    seen.add(q.text);
    return true;
  });

  return deduped.slice(0, maxCandidates);
}

export function getTopCandidates(candidates: CandidateQuote[], n = 5) {
  return candidates
    .slice(0, n)
    .map(q => ({ score: q._score, quote: q.text.slice(0, 60), speaker: q.character }));
}
