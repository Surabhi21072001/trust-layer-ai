import type { Claim, ClaimType } from './types';

const SPECULATION_KEYWORDS = ['may', 'might', 'could', 'possibly', 'perhaps', 'unclear', 'uncertain'];

const GENERALIZATION_KEYWORDS = ['all', 'most', 'every', 'always', 'never', 'everyone', 'nobody', 'no one'];

const DEMOGRAPHIC_GROUPS = [
  'immigrants', 'women', 'men', 'minorities', 'elderly', 'youth', 'children',
  'refugees', 'muslims', 'christians', 'jews', 'lgbtq', 'disabled', 'veterans',
  'workers', 'teachers', 'doctors', 'nurses', 'police',
];

const OPINION_KEYWORDS = [
  'best', 'worst', 'beautiful', 'terrible', 'should', 'must', 'great', 'awful',
  'good', 'bad', 'better', 'worse', 'important', 'necessary', 'obvious',
];

// Interpretation: subjective effects, psychological/social impact claims that can't be directly measured
const INTERPRETATION_KEYWORDS = [
  'feel', 'feels', 'feeling', 'seem', 'seems', 'appear', 'appears',
  'suggest', 'suggests', 'indicate', 'indicates', 'imply', 'implies',
  'likely', 'unlikely', 'tend', 'tends', 'often', 'generally',
  'impact', 'affect', 'influence', 'contribute', 'lead to', 'result in',
  'mental health', 'well-being', 'wellbeing', 'psychological', 'emotional',
  'social', 'cultural', 'perceived', 'believed', 'thought to',
];

const FACT_KEYWORDS = ['is', 'are', 'was', 'were', 'causes', 'contains', 'equals', 'measures'];

function containsWord(sentence: string, words: string[]): boolean {
  const lower = sentence.toLowerCase();
  return words.some((w) => new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`).test(lower));
}

function classifySentence(sentence: string): ClaimType {
  // Priority 1: speculation — hedging language
  if (containsWord(sentence, SPECULATION_KEYWORDS)) return 'speculation';

  // Priority 2: generalization — broad quantifiers or demographic group statements
  if (
    containsWord(sentence, GENERALIZATION_KEYWORDS) ||
    containsWord(sentence, DEMOGRAPHIC_GROUPS)
  ) {
    return 'generalization';
  }

  // Priority 3: opinion — evaluative/normative language
  if (containsWord(sentence, OPINION_KEYWORDS)) return 'opinion';

  // Priority 4: interpretation — subjective effects, psychological/social claims
  if (containsWord(sentence, INTERPRETATION_KEYWORDS)) return 'interpretation';

  // Priority 5: fact — objective, measurable statements
  if (containsWord(sentence, FACT_KEYWORDS)) return 'fact';

  // Default: treat as interpretation (most LLM output is not purely factual)
  return 'interpretation';
}

/**
 * Splits `text` into sentences and classifies each one.
 * Priority order: speculation > generalization > opinion > interpretation > fact
 */
export function classifyClaims(text: string): Claim[] {
  if (!text || !text.trim()) return [];

  const sentences = text
    .split(/(?<=[.!?])\s+|(?<=[.!?])$/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  return sentences.map((sentence) => ({
    text: sentence,
    type: classifySentence(sentence),
  }));
}
