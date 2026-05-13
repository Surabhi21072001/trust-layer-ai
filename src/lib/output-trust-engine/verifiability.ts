import type { Claim, VerifiabilityResult } from './types';

/**
 * Checks verifiability of claims.
 * - "high" → majority are facts (measurable, objective)
 * - "medium" → mix, or generalizations present (caps at medium)
 * - "low" → majority are opinions, interpretations, or generalizations
 */
export function checkVerifiability(claims: Claim[]): VerifiabilityResult {
  if (claims.length === 0) {
    return {
      verifiability: 'medium',
      reason: 'Insufficient content to assess verifiability.',
    };
  }

  const total = claims.length;
  const facts = claims.filter((c) => c.type === 'fact').length;
  const opinions = claims.filter((c) => c.type === 'opinion').length;
  const generalizations = claims.filter((c) => c.type === 'generalization').length;
  const interpretations = claims.filter((c) => c.type === 'interpretation').length;
  const hasGeneralization = generalizations > 0;

  const subjectiveCount = opinions + generalizations + interpretations;

  // Generalizations cap verifiability at medium
  if (hasGeneralization) {
    if (facts / total > 0.5) {
      return {
        verifiability: 'medium',
        reason: 'Contains factual claims but generalizations limit overall verifiability.',
      };
    }
    if (subjectiveCount / total > 0.5) {
      return {
        verifiability: 'low',
        reason: 'Majority of claims are subjective, interpretive, or broad generalizations.',
      };
    }
    return {
      verifiability: 'medium',
      reason: 'Mix of claims with generalizations present — partially verifiable.',
    };
  }

  if (facts / total > 0.5) {
    return {
      verifiability: 'high',
      reason: 'Majority of claims are objective and measurable.',
    };
  }

  if (subjectiveCount / total > 0.5) {
    return {
      verifiability: 'low',
      reason: 'Majority of claims are subjective, interpretive, or vague.',
    };
  }

  return {
    verifiability: 'medium',
    reason: 'Mix of verifiable and subjective claims.',
  };
}
