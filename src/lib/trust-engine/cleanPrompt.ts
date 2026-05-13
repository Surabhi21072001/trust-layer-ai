import type { Finding, FindingCategory } from './types';

export const REDACTION_TOKENS: Record<FindingCategory, string> = {
  'api-key':      '[REDACTED API KEY]',
  'email':        '[REDACTED EMAIL]',
  'phone':        '[REDACTED PHONE]',
  'keyword':      '[REDACTED]',
  'identity':     '[PERSON]',
  'password':     '[REDACTED PASSWORD]',
  'token':        '[REDACTED TOKEN]',
  'private-key':  '[REDACTED PRIVATE KEY]',
  'credit-card':  '[REDACTED CARD]',
  'env-var':      '[REDACTED ENV]',
  'file-path':    '[REDACTED PATH]',
  'confidential': '[CONFIDENTIAL]',
};

/**
 * Replaces each detected sensitive span with its corresponding redaction token.
 * Processes findings right-to-left (descending start) to avoid index drift.
 */
export function generateCleanPrompt(prompt: string, findings: Finding[]): string {
  const sorted = [...findings].sort((a, b) => b.start - a.start);
  return sorted.reduce(
    (text, f) => text.slice(0, f.start) + REDACTION_TOKENS[f.category] + text.slice(f.end),
    prompt
  );
}
