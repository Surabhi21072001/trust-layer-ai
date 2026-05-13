import type {
  RiskLevel, PerspectiveType, TrustLevel,
  TrustScoreResult, TrustScoreBreakdown, PromptRiskResult,
} from './types';

/**
 * Calibrated trust score starting at 85.
 *
 * Penalties / bonuses:
 *   Prompt risk:    low 0 | medium -10 | high -20
 *   Narrative risk: low 0 | medium -10 | high -20
 *   Verifiability:  high 0 | medium -5  | low -10   (reduced from -15)
 *   Perspective:    balanced +5 | partially balanced -5 | one-sided -10
 *   Uncertainty:    low 0 | medium -3 | high -7
 *
 * Score caps:
 *   Any risk signal present    → max 95
 *   Prompt risk medium/high    → max 85
 *
 * Levels: ≥80 High | 60–79 Medium | <60 Low
 */
export function computeTrustScore(
  narrativeRisk: RiskLevel,
  verifiability: RiskLevel,
  perspective: PerspectiveType,
  uncertainty: RiskLevel,
  promptRisk?: PromptRiskResult,
  _narrativeTriggers?: string[]
): TrustScoreResult {
  let score = 85;

  // --- Prompt risk ---
  const promptDelta =
    !promptRisk || promptRisk.level === 'low' ? 0 :
    promptRisk.level === 'medium' ? -10 : -20;
  score += promptDelta;

  // --- Narrative risk ---
  const narrativeDelta =
    narrativeRisk === 'low' ? 0 :
    narrativeRisk === 'medium' ? -10 : -20;
  score += narrativeDelta;

  // --- Verifiability (reduced low penalty: -10 instead of -15) ---
  const verifiabilityDelta =
    verifiability === 'high' ? 0 :
    verifiability === 'medium' ? -5 : -10;
  score += verifiabilityDelta;

  // --- Perspective ---
  const perspectiveDelta =
    perspective === 'balanced' ? +5 :
    perspective === 'partially balanced' ? -5 : -10;
  score += perspectiveDelta;

  // --- Uncertainty ---
  const uncertaintyDelta =
    uncertainty === 'low' ? 0 :
    uncertainty === 'medium' ? -3 : -7;
  score += uncertaintyDelta;

  // --- Score caps ---
  const anyRisk =
    (promptRisk && promptRisk.level !== 'low') ||
    narrativeRisk !== 'low' ||
    verifiability === 'low' ||
    perspective !== 'balanced' ||
    uncertainty !== 'low';

  let maxCap = 100;
  if (promptRisk && (promptRisk.level === 'medium' || promptRisk.level === 'high')) {
    maxCap = 85;
  } else if (anyRisk) {
    maxCap = 95;
  }

  score = Math.max(0, Math.min(maxCap, score));

  const level: TrustLevel =
    score >= 80 ? 'High' :
    score >= 60 ? 'Medium' : 'Low';

  const breakdown: TrustScoreBreakdown = {
    prompt_risk: promptDelta,
    narrative_risk: narrativeDelta,
    verifiability: verifiabilityDelta,
    perspective: perspectiveDelta,
    uncertainty: uncertaintyDelta,
  };

  return { trust_score: score, level, breakdown };
}
