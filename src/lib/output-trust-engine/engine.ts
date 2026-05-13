import type { OutputTrustResult, PromptRiskResult } from './types';
import { classifyClaims } from './claimClassifier';
import { analyzePromptRisk } from './promptRisk';
import { detectNarrativeRisk } from './narrativeRisk';
import { checkVerifiability } from './verifiability';
import { detectUncertainty } from './uncertainty';
import { analyzePerspective } from './perspective';
import { buildNarrativeImpact } from './narrativeImpact';
import { computeTrustScore } from './trustScorer';
import { generateOutputExplanation } from './explanation';
import { generateSuggestion } from './suggestion';

const FALLBACK_PROMPT_RISK: PromptRiskResult = {
  level: 'low',
  triggers: [],
  structured_triggers: [],
  total_score: 0,
  explanation: 'No prompt provided.',
};

const FALLBACK_RESULT: OutputTrustResult = {
  claims: [],
  prompt_risk: FALLBACK_PROMPT_RISK,
  narrative_risk: 'low',
  triggers: [],
  narrative_reasons: [],
  verifiability: 'medium',
  verifiability_reason: '',
  uncertainty: 'low',
  perspective: 'one-sided',
  narrative_impact: { domain: 'general audience', risk_type: 'none', description: 'Analysis unavailable.' },
  trust_score: 100,
  trust_level: 'High',
  score_breakdown: { prompt_risk: 0, narrative_risk: 0, verifiability: 0, perspective: 0, uncertainty: 0 },
  explanation: 'Trust analysis could not be completed.',
  suggestion: 'No changes needed.',
};

export function analyzeOutput(outputText: string, promptText?: string): OutputTrustResult {
  try {
    const prompt_risk = promptText ? analyzePromptRisk(promptText) : FALLBACK_PROMPT_RISK;

    const claims = classifyClaims(outputText);
    const { narrative_risk, triggers, reasons: narrative_reasons } = detectNarrativeRisk(outputText, claims, prompt_risk);
    const { verifiability, reason: verifiability_reason } = checkVerifiability(claims);
    const uncertainty = detectUncertainty(outputText);
    const perspective = analyzePerspective(outputText, prompt_risk);
    const narrative_impact = buildNarrativeImpact(outputText, claims, triggers);

    const { trust_score, level: trust_level, breakdown: score_breakdown } = computeTrustScore(
      narrative_risk,
      verifiability,
      perspective,
      uncertainty,
      prompt_risk,
      triggers
    );

    const explanation = generateOutputExplanation(
      narrative_risk,
      verifiability,
      perspective,
      uncertainty,
      prompt_risk,
      trust_level
    );

    const suggestion = generateSuggestion(
      narrative_risk,
      perspective,
      triggers,
      prompt_risk,
      promptText,
      verifiability,
      narrative_impact,
      outputText
    );

    return {
      claims,
      prompt_risk,
      narrative_risk,
      triggers,
      narrative_reasons,
      verifiability,
      verifiability_reason,
      uncertainty,
      perspective,
      narrative_impact,
      trust_score,
      trust_level,
      score_breakdown,
      explanation,
      suggestion,
    };
  } catch {
    return FALLBACK_RESULT;
  }
}
