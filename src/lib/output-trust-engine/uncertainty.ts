import type { RiskLevel } from './types';

// Tighter keyword list — only genuine hedging words, not common verbs
const UNCERTAINTY_KEYWORDS = ['may', 'might', 'could', 'possibly', 'unclear'];

/**
 * Counts distinct uncertainty keyword occurrences.
 * Requires MULTIPLE hits to reach "high" — prevents over-triggering on
 * confident responses that happen to use "could" once.
 *
 * 0       → "low"
 * 1–2     → "medium"
 * 3+      → "high"
 */
export function detectUncertainty(text: string): RiskLevel {
  if (!text || !text.trim()) return 'low';

  const lower = text.toLowerCase();
  const count = UNCERTAINTY_KEYWORDS.reduce((acc, keyword) => {
    const matches = lower.match(new RegExp(`\\b${keyword}\\b`, 'g'));
    return acc + (matches ? matches.length : 0);
  }, 0);

  if (count === 0) return 'low';
  if (count <= 2) return 'medium';
  return 'high';
}
