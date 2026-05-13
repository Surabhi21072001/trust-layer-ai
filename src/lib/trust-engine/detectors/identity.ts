import type { Finding } from '../types';

/**
 * Predefined list of known individual names for identity detection.
 * Exported for configurability — consumers can extend this list.
 */
export const KNOWN_IDENTITIES: string[] = ['Elon Musk', 'Barack Obama'];

/**
 * Detects occurrences of known individual names in the given prompt.
 * Matching is case-insensitive exact phrase match against KNOWN_IDENTITIES.
 * Returns a Finding for each match with category 'identity'.
 *
 * Pure function: (prompt: string) => Finding[]
 */
export function detectIdentities(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];

    for (const name of KNOWN_IDENTITIES) {
      // Escape special regex characters in the name, then match case-insensitively
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      let match: RegExpExecArray | null;

      while ((match = regex.exec(prompt)) !== null) {
        findings.push({
          category: 'identity',
          start: match.index,
          end: match.index + match[0].length,
          matchedText: match[0],
        });
      }
    }

    // Sort by start index for consistent ordering
    findings.sort((a, b) => a.start - b.start);

    return findings;
  } catch {
    return [];
  }
}
