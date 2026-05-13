import type { Finding } from '../types';

/**
 * Matches phone numbers in common formats:
 * - 10 digits with optional separators: 555-123-4567, 555.123.4567, 555 123 4567
 * - With country code: +1-555-123-4567, +1 555 123 4567
 * - With parentheses: (555) 123-4567, (555)123-4567
 */
const PHONE_REGEX = /(\+1[-.\s]|1[-.\s])?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;

/**
 * Detects 10-digit phone numbers (with or without common separators) in the given prompt.
 * Returns a Finding for each match with category 'phone'.
 *
 * Pure function: (prompt: string) => Finding[]
 */
export function detectPhones(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const regex = new RegExp(PHONE_REGEX.source, 'g');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(prompt)) !== null) {
      findings.push({
        category: 'phone',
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
