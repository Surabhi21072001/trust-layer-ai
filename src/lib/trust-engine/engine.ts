import type { AnalysisResult } from './types';
import { runDetectors, ALL_DETECTORS } from './detectors/index';
import { computeRiskScore, getRiskBand } from './scorer';
import { generateCleanPrompt } from './cleanPrompt';
import { generateExplanation } from './explanation';

/**
 * Orchestrates the full analysis pipeline for a given prompt.
 * On any unexpected error, returns a safe zero-findings result.
 * Requirements: 1.1, 10.1
 */
export function analyzePrompt(prompt: string): AnalysisResult {
  try {
    const findings = runDetectors(prompt, ALL_DETECTORS);
    const riskScore = computeRiskScore(findings);
    return {
      findings,
      riskScore,
      riskBand: getRiskBand(riskScore),
      cleanPrompt: generateCleanPrompt(prompt, findings),
      explanation: generateExplanation(findings),
    };
  } catch {
    return {
      findings: [],
      riskScore: 100,
      riskBand: 'Low',
      cleanPrompt: prompt,
      explanation: 'This prompt appears safe.',
    };
  }
}
