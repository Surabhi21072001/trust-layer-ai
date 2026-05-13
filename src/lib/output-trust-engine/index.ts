export { analyzeOutput } from './engine';
export { initBiasEmbeddings, detectSemanticBias, combinePromptRisk, cosineSimilarity, biasPatterns } from './semanticBias';
export { verifyClaimsLayer3, detectClaimCategory } from './claimVerification';
export type {
  ClaimType,
  Claim,
  RiskLevel,
  TrustLevel,
  PerspectiveType,
  PromptRiskResult,
  NarrativeRiskResult,
  VerifiabilityResult,
  ImpactedGroupResult,
  NarrativeImpactResult,
  TrustScoreResult,
  SemanticBiasResult,
  CombinedPromptRiskResult,
  ClaimCategory,
  VerifiedClaim,
  Layer3VerifiabilityResult,
  OutputTrustResult,
} from './types';
