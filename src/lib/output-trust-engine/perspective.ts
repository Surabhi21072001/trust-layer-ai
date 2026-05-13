import type { PerspectiveType, PromptRiskResult } from './types';

const CONTRASTING_PHRASES = [
  'however', 'on the other hand', 'alternatively', 'in contrast',
  'that said', 'nevertheless', 'conversely', 'yet', 'but',
  'although', 'even though', 'while', 'whereas', 'despite',
];

// Phrases that signal a positive/balanced acknowledgment
const POSITIVE_SIGNAL_PHRASES = [
  'benefit', 'benefits', 'advantage', 'advantages', 'positive', 'positives',
  'opportunity', 'opportunities', 'strength', 'strengths', 'upside',
  'can help', 'can improve', 'can enhance', 'also offers', 'also provides',
];

// Phrases that signal negative/critical framing
const NEGATIVE_SIGNAL_PHRASES = [
  'harmful', 'dangerous', 'toxic', 'bad', 'negative', 'risk', 'risks',
  'problem', 'problems', 'issue', 'issues', 'concern', 'concerns',
  'damage', 'damages', 'hurt', 'hurts', 'threat', 'threats',
  'downside', 'downsides', 'drawback', 'drawbacks',
];

function countMatches(text: string, phrases: string[]): number {
  const lower = text.toLowerCase();
  return phrases.filter((p) => lower.includes(p)).length;
}

/**
 * Analyzes perspective balance with content-weight awareness.
 *
 * Rules:
 * - Biased prompt → max "partially balanced" (never "balanced")
 * - No contrasting phrases → "one-sided"
 * - Contrasting phrases present but negative signals >> positive signals → "partially balanced"
 * - Comparable depth on both sides AND clean prompt → "balanced"
 */
export function analyzePerspective(text: string, promptRisk?: PromptRiskResult): PerspectiveType {
  const lower = text.toLowerCase();
  const hasContrast = CONTRASTING_PHRASES.some((phrase) => lower.includes(phrase));
  const promptIsLeading = promptRisk && promptRisk.level !== 'low';

  if (!hasContrast) return 'one-sided';

  // Biased prompt hard-caps at partially balanced
  if (promptIsLeading) return 'partially balanced';

  // Check content balance: if negative signals significantly outnumber positive → partially balanced
  const positiveCount = countMatches(text, POSITIVE_SIGNAL_PHRASES);
  const negativeCount = countMatches(text, NEGATIVE_SIGNAL_PHRASES);

  // Majority emphasizes one side (negative > 2× positive) → partially balanced
  if (negativeCount > positiveCount * 2) return 'partially balanced';

  return 'balanced';
}
