import type { RiskLevel, PerspectiveType, PromptRiskResult } from './types';

/**
 * Generates a grammatically correct, natural-language explanation that
 * references prompt framing, narrative bias, and verifiability together.
 */
export function generateOutputExplanation(
  narrativeRisk: RiskLevel,
  verifiability: RiskLevel,
  perspective: PerspectiveType,
  uncertainty: RiskLevel,
  promptRisk?: PromptRiskResult,
  trustLevel?: string
): string {
  const promptIsLeading = promptRisk && promptRisk.level !== 'low';
  const hasNarrativeIssue = narrativeRisk !== 'low';
  const hasVerifiabilityIssue = verifiability === 'low';
  const isOneSided = perspective === 'one-sided' || perspective === 'partially balanced';

  // Fully clean
  if (!promptIsLeading && !hasNarrativeIssue && !hasVerifiabilityIssue && !isOneSided && uncertainty !== 'high') {
    return 'This response is generally reliable but should still be interpreted with context.';
  }

  const positives: string[] = [];
  const concerns: string[] = [];

  // Positives
  if (verifiability === 'high') positives.push('includes valid, verifiable points');
  else if (verifiability === 'medium') positives.push('includes some valid points');

  // Concerns — ordered by severity
  if (promptIsLeading) {
    const hasLeadingTrigger = promptRisk!.triggers.includes('leading framing') ||
      promptRisk!.triggers.includes('leading_framing');
    const hasNegativeTrigger = promptRisk!.triggers.includes('negative framing') ||
      promptRisk!.triggers.includes('negative_framing');

    if (hasLeadingTrigger && hasNegativeTrigger) {
      concerns.push('influenced by a negatively framed prompt');
    } else if (hasLeadingTrigger) {
      concerns.push('influenced by a leading prompt framing');
    } else {
      concerns.push('influenced by a biased prompt');
    }
  }

  if (narrativeRisk === 'high') {
    concerns.push('contains strong narrative bias');
  } else if (narrativeRisk === 'medium') {
    concerns.push('contains generalized assumptions');
  }

  if (hasVerifiabilityIssue) {
    concerns.push('relies on subjective or unverifiable claims');
  }

  if (perspective === 'one-sided') {
    concerns.push('presents only one perspective');
  } else if (perspective === 'partially balanced') {
    concerns.push('presents a partially balanced view constrained by the prompt framing');
  }

  if (uncertainty === 'high') {
    concerns.push('expresses significant uncertainty');
  }

  // Compose into a single coherent sentence
  if (positives.length > 0 && concerns.length > 0) {
    return `This response ${positives.join(' and ')} but is ${concerns.join(', and ')}, which may affect interpretation.`;
  }

  if (concerns.length > 0) {
    return `This response is ${concerns.join(', and ')}, which may affect how it should be interpreted.`;
  }

  return 'This response is generally reliable but should still be interpreted with context.';
}
