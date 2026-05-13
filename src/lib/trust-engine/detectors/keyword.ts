import type { Finding } from '../types';

/**
 * Case-insensitive match for the keywords `password` and `secret`.
 */
const KEYWORD_REGEX = /\b(password|secret)\b/gi;

/**
 * Detects occurrences of sensitive keywords (`password`, `secret`) in the given prompt.
 * Matching is case-insensitive. Returns a Finding for each match with category 'keyword'.
 *
 * Pure function: (prompt: string) => Finding[]
 */
export function detectKeywords(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const regex = new RegExp(KEYWORD_REGEX.source, KEYWORD_REGEX.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(prompt)) !== null) {
      findings.push({
        category: 'keyword',
        start: match.index,
        end: match.index + match[0].length,
        matchedText: match[0],
      });
    }

    return findings;
  } catch {
    return [];
  }
}
