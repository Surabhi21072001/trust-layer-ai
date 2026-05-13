export type ClaimType = 'fact' | 'interpretation' | 'opinion' | 'speculation' | 'generalization';

export interface Claim {
  text: string;
  type: ClaimType;
}

export type RiskLevel = 'low' | 'medium' | 'high';
export type TrustLevel = 'High' | 'Medium' | 'Low';
export type PerspectiveType = 'one-sided' | 'partially balanced' | 'balanced';

export type PromptTriggerType = 'leading_framing' | 'negative_framing' | 'generalization' | 'stereotyping_pattern';

export interface PromptTrigger {
  type: PromptTriggerType;
  weight: number;
  matched_text: string;
}

export interface PromptRiskResult {
  level: RiskLevel;
  /** Flat string list kept for downstream compatibility (narrative risk, perspective, trust scorer) */
  triggers: string[];
  /** Structured triggers with weights and matched text */
  structured_triggers: PromptTrigger[];
  total_score: number;
  explanation: string;
}

export interface NarrativeRiskResult {
  narrative_risk: RiskLevel;
  triggers: string[];
  reasons: string[];
}

export interface VerifiabilityResult {
  verifiability: RiskLevel;
  reason: string;
}

export interface ImpactedGroupResult {
  affected_groups: string[];
  risk_type?: 'stereotyping';
}

export interface NarrativeImpactResult {
  domain: string;
  risk_type: 'generalization' | 'bias' | 'none';
  description: string;
}

export interface SemanticBiasResult {
  semantic_bias: 'low' | 'medium' | 'high' | 'unknown';
  similarity: number;
  matched_pattern: string;
}

export interface CombinedPromptRiskResult {
  rule_level: RiskLevel;
  semantic_bias: SemanticBiasResult['semantic_bias'];
  final_level: RiskLevel;
  similarity: number;
  matched_pattern: string;
}

// ─── Layer 3: Claim Verification ─────────────────────────────────────────────

export type ClaimCategory = 'health' | 'comparative' | 'causal' | 'general';

export interface VerifiedClaim {
  text: string;
  claim_type: ClaimCategory;
  verification: 'high' | 'medium' | 'low';
  reasoning: string;
}

export interface Layer3VerifiabilityResult {
  level: RiskLevel;
  summary: string;
  claim_breakdown: VerifiedClaim[];
}

export interface TrustScoreBreakdown {
  prompt_risk: number;
  narrative_risk: number;
  verifiability: number;
  perspective: number;
  uncertainty: number;
}

export interface TrustScoreResult {
  trust_score: number;
  level: TrustLevel;
  breakdown: TrustScoreBreakdown;
}

export interface OutputTrustResult {
  claims: Claim[];
  prompt_risk: PromptRiskResult;
  narrative_risk: RiskLevel;
  triggers: string[];
  narrative_reasons: string[];
  verifiability: RiskLevel;
  verifiability_reason: string;
  uncertainty: RiskLevel;
  perspective: PerspectiveType;
  narrative_impact: NarrativeImpactResult;
  trust_score: number;
  trust_level: TrustLevel;
  score_breakdown: TrustScoreBreakdown;
  explanation: string;
  suggestion: string;
}
