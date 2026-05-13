import type { Finding, FindingCategory } from './types';

export const PENALTIES: Record<FindingCategory, number> = {
  'api-key':      40,
  'email':        20,
  'phone':        20,
  'keyword':      20,
  'identity':     20,
  'password':     40,
  'token':        40,
  'private-key':  50,
  'credit-card':  40,
  'env-var':      35,
  'file-path':    15,
  'confidential': 20,
};

/**
 * Computes a risk score starting at 100, subtracting penalties per finding.
 * Floor is 0.
 */
export function computeRiskScore(findings: Finding[]): number {
  const raw = findings.reduce((acc, f) => acc - PENALTIES[f.category], 100);
  return Math.max(0, raw);
}

/**
 * Maps a numeric risk score to a risk band label.
 * 80–100 → 'Low', 50–79 → 'Medium', <50 → 'High'
 */
export function getRiskBand(score: number): 'Low' | 'Medium' | 'High' {
  if (score >= 80) return 'Low';
  if (score >= 50) return 'Medium';
  return 'High';
}
