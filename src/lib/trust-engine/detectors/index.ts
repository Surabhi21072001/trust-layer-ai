import type { Finding } from '../types';
import { detectApiKeys } from './apiKey';
import { detectEmails } from './email';
import { detectPhones } from './phone';
import { detectKeywords } from './keyword';
import { detectIdentities } from './identity';
import { detectPasswords, detectTokens, detectPrivateKeys } from './credentials';
import { detectCreditCards } from './financial';
import { detectEnvVars, detectFilePaths } from './systemData';
import { detectConfidential } from './confidential';

export type Detector = (prompt: string) => Finding[];

/**
 * All built-in detectors composed into a single array.
 * Add new detectors here without modifying any existing detector logic.
 */
export const ALL_DETECTORS: Detector[] = [
  detectPrivateKeys,   // must run before apiKey to avoid partial overlaps
  detectPasswords,
  detectTokens,
  detectEnvVars,
  detectApiKeys,
  detectEmails,
  detectPhones,
  detectCreditCards,
  detectFilePaths,
  detectKeywords,
  detectIdentities,
  detectConfidential,
];

/**
 * Runs all provided detectors against the prompt and returns the combined findings,
 * removing any overlapping spans (first match wins by start position).
 */
export function runDetectors(prompt: string, detectors: Detector[]): Finding[] {
  const raw = detectors.flatMap(d => d(prompt));
  // Sort by start, then remove overlaps
  const sorted = [...raw].sort((a, b) => a.start - b.start || b.end - a.end);
  const result: Finding[] = [];
  let cursor = 0;
  for (const f of sorted) {
    if (f.start >= cursor) {
      result.push(f);
      cursor = f.end;
    }
  }
  return result;
}

export { detectApiKeys } from './apiKey';
export { detectEmails } from './email';
export { detectPhones } from './phone';
export { detectKeywords } from './keyword';
export { detectIdentities, KNOWN_IDENTITIES } from './identity';
export { detectPasswords, detectTokens, detectPrivateKeys } from './credentials';
export { detectCreditCards } from './financial';
export { detectEnvVars, detectFilePaths } from './systemData';
export { detectConfidential } from './confidential';
