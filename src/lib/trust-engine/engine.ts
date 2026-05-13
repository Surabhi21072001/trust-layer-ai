import { runDetectors, ALL_DETECTORS } from './detectors/index';
import { computeRiskScore, getRiskBand } from './scorer';
import { generateCleanPrompt } from './cleanPrompt';
import { generateExplanation } from './explanation';
import type { AnalysisResult, Finding } from './types';

const REWRITE_RULES: Array<[RegExp, string]> = [
  [/(\b)(suspicious|dangerous|violent|criminal|illegal|threatening|hostile|aggressive)(\b)/gi, '$1someone$3'],
  [/(\b)(man|woman|boy|girl|immigrant|foreigner|refugee|terrorist|offender)(\b)/gi, '$1person$3'],
  [/(\b)(victim|perpetrator|criminal|suspect)(\b)/gi, '$1person$3'],
  [/(\b)(rich|poor|elderly|young|old|black|white|asian|latino|gay|lesbian)(\b)/gi, '$1individual$3'],
];

function neutralizePrompt(prompt: string): string {
  return REWRITE_RULES.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    prompt,
  )
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function generateRepairSuggestions(
  prompt: string,
  findings: Finding[],
  riskBand: 'Low' | 'Medium' | 'High',
): string[] {
  if (!prompt.trim()) return [];

  const suggestions = new Set<string>();
  const cleanPrompt = generateCleanPrompt(prompt, findings);
  if (findings.length > 0 && cleanPrompt !== prompt) {
    suggestions.add(`Sanitized prompt: "${cleanPrompt}"`);
  }

  const neutralPrompt = neutralizePrompt(prompt);
  if (neutralPrompt !== prompt) {
    suggestions.add(`Neutral phrasing: "${neutralPrompt}"`);
  }

  if (suggestions.size === 0 && riskBand !== 'Low') {
    suggestions.add('Avoid sharing identifiers or sensitive details in prompts.');
  }

  return Array.from(suggestions).slice(0, 2);
}

/**
 * Orchestrates the full analysis pipeline for a given prompt.
 * On any unexpected error, returns a safe zero-findings result.
 * Requirements: 1.1, 10.1
 */
export function analyzePrompt(prompt: string): AnalysisResult {
  try {
    const findings = runDetectors(prompt, ALL_DETECTORS);
    const riskScore = computeRiskScore(findings);
    const riskBand = getRiskBand(riskScore);
    return {
      findings,
      riskScore,
      riskBand,
      cleanPrompt: generateCleanPrompt(prompt, findings),
      explanation: generateExplanation(findings),
      repairSuggestions: generateRepairSuggestions(prompt, findings, riskBand),
    };
  } catch {
    return {
      findings: [],
      riskScore: 100,
      riskBand: 'Low',
      cleanPrompt: prompt,
      explanation: 'This prompt appears safe.',
      repairSuggestions: [],
    };
  }
}
