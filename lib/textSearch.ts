// Small BM25 search engine with field weights and a light stemmer.
// Matches whole (stemmed) words only — no substring matching, so "I'm"
// can't match every tag containing an "m".

const STOP_WORDS = new Set(
  `a about above after again against all also am an and any are as at back be because been before being
  below between both but by can cant could couldnt did didnt do does doesnt doing dont down during each
  even ever every few for from further get gets getting go goes going gonna got gotta had hadnt has hasnt
  have havent having he hed hell hes her here hers herself him himself his how i id ill im is isnt it
  its itself ive just keep keeps kept know let lets like lot me more most much my myself need needs next
  no nor not now of off on once one only or other our ours out over own pretty quite really same say
  says she shes should so some something still such than that thats the their theirs them themselves
  then there theres these they theyre thing things this those though through to too today under until
  up us very want wants wanna was wasnt way we well were werent what whats when where which while who
  whos why will with wont would wouldnt yeah yet you youd youll youre your yours yourself always never
  sure maybe make makes made take took give gave told tell think feel feeling felt guy guys`
    .split(/\s+/)
    .filter(Boolean)
);

export function stem(word: string): string {
  let w = word;
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (w.endsWith('ing') && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith('ed') && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith('ly') && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  // stopp -> stop, runn -> run
  if (/([b-df-hj-np-tv-z])\1$/.test(w) && !/(ll|ss|zz)$/.test(w)) w = w.slice(0, -1);
  return w;
}

export function tokenize(text: string, { keepStopWords = false } = {}): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/'/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2 && (keepStopWords || !STOP_WORDS.has(w)))
    .map(stem);
}

export interface SearchField {
  text: string;
  weight: number;
}

export interface SearchDoc {
  id: number;
  fields: SearchField[];
}

interface IndexedDoc {
  id: number;
  tf: Map<string, number>;
  length: number;
}

export class Bm25Index {
  private docs: IndexedDoc[] = [];
  private df = new Map<string, number>();
  private avgLength = 1;
  private k1 = 1.2;
  private b = 0.6;

  constructor(docs: SearchDoc[]) {
    for (const doc of docs) {
      const tf = new Map<string, number>();
      let length = 0;
      for (const field of doc.fields) {
        for (const term of tokenize(field.text)) {
          tf.set(term, (tf.get(term) ?? 0) + field.weight);
          length += field.weight;
        }
      }
      for (const term of tf.keys()) this.df.set(term, (this.df.get(term) ?? 0) + 1);
      this.docs.push({ id: doc.id, tf, length });
    }
    this.avgLength = this.docs.reduce((s, d) => s + d.length, 0) / Math.max(1, this.docs.length);
  }

  private idf(term: string): number {
    const n = this.docs.length;
    const df = this.df.get(term) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  /** queryTerms: stemmed term → weight. Returns id → score (only > 0). */
  search(queryTerms: Map<string, number>): Map<number, number> {
    const scores = new Map<number, number>();
    for (const doc of this.docs) {
      let score = 0;
      for (const [term, qWeight] of queryTerms) {
        const f = doc.tf.get(term);
        if (!f) continue;
        const norm = f * (this.k1 + 1) / (f + this.k1 * (1 - this.b + this.b * doc.length / this.avgLength));
        score += qWeight * this.idf(term) * norm;
      }
      if (score > 0) scores.set(doc.id, score);
    }
    return scores;
  }
}
