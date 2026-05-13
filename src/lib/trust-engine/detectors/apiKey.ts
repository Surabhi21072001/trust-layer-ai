import type { Finding } from '../types';

// Matches common API key patterns:
// - sk-... (OpenAI style with dash, 1+ chars)
// - sk... followed by 3+ alphanumeric chars
// - Long random alphanumeric strings of 20+ chars
const API_KEY_REGEX = /sk-[a-zA-Z0-9]{1,}|sk[a-zA-Z0-9]{3,}|[a-zA-Z0-9]{32,}/g;

/**
 * Detects API key patterns matching `sk-[a-zA-Z0-9]+` in the given prompt.
 * Returns a Finding for each match with category 'api-key'.
 *
 * Pure function: (prompt: string) => Finding[]
 */
export function detectApiKeys(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const regex = new RegExp(API_KEY_REGEX.source, 'g');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(prompt)) !== null) {
      findings.push({
        category: 'api-key',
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
