import type { Finding } from '../types';

// Confidential content markers (case-insensitive)
const CONFIDENTIAL_REGEX = /\b(?:confidential|internal use only|do not share)\b/gi;

export function detectConfidential(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const re = new RegExp(CONFIDENTIAL_REGEX.source, 'gi');
    let match: RegExpExecArray | null;
    while ((match = re.exec(prompt)) !== null) {
      findings.push({ category: 'confidential', start: match.index, end: match.index + match[0].length, matchedText: match[0] });
    }
    return findings;
  } catch { return []; }
}
