import type { Finding } from './types';

/**
 * Generates a human-readable explanation of the findings in a prompt.
 * Requirements: 9.1, 9.2, 9.3, 9.4
 */
export function generateExplanation(findings: Finding[]): string {
  if (findings.length === 0) return 'This prompt appears safe.';

  const hasSensitive = findings.some(f =>
    ['api-key', 'email', 'phone', 'keyword'].includes(f.category)
  );
  const hasIdentity = findings.some(f => f.category === 'identity');

  const parts: string[] = [];
  if (hasSensitive) parts.push('sensitive credentials or personal data');
  if (hasIdentity) parts.push('identifiable individuals');

  return `This prompt contains ${parts.join(' and ')}.`;
}
