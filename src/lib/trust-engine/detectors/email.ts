import type { Finding } from '../types';

/**
 * RFC-5322-lite email regex.
 * Matches: local-part@domain.tld
 * - local-part: alphanumeric + . _ % + - characters
 * - domain: alphanumeric + - characters, dot-separated
 * - tld: 2+ alpha characters
 */
const EMAIL_REGEX = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;

/**
 * Detects email addresses in the given prompt using an RFC-5322-lite regex.
 * Returns a Finding for each match with category 'email'.
 *
 * Pure function: (prompt: string) => Finding[]
 */
export function detectEmails(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const regex = new RegExp(EMAIL_REGEX.source, 'g');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(prompt)) !== null) {
      findings.push({
        category: 'email',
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
