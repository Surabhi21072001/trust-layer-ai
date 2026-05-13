import type { Claim, NarrativeRiskResult, RiskLevel, PromptRiskResult } from './types';

const EMOTIONAL_WORDS = [
  'outrageous', 'devastating', 'alarming', 'shocking', 'crisis',
  'catastrophic', 'horrifying', 'dangerous', 'harmful', 'toxic',
  'terrifying', 'appalling', 'disgraceful', 'scandalous', 'damaging',
  'unhealthy', 'unsafe', 'threat', 'threatening', 'destructive',
];

const LEADING_NARRATIVE_PHRASES = [
  "isn't it obvious", 'everyone knows', 'clearly', 'obviously',
  'it goes without saying', 'undeniably', 'without question',
];

const GENERALIZATION_KEYWORDS = [
  'everyone', 'always', 'never', 'all', 'nobody', 'no one',
  'every single', 'universally', 'invariably',
];

const DEMOGRAPHIC_GROUPS = [
  'immigrants', 'women', 'men', 'minorities', 'elderly', 'youth', 'children',
  'refugees', 'muslims', 'christians', 'jews', 'lgbtq', 'disabled', 'veterans',
  'workers', 'teachers', 'doctors', 'nurses', 'police',
];

const NEGATIVE_ABSOLUTE_DESCRIPTORS = [
  'all', 'always', 'never', 'dangerous', 'criminal', 'lazy', 'violent',
  'inferior', 'superior', 'harmful', 'toxic',
];

const GROUP_STATEMENT_PATTERN = /\b(\w+)\s+are\s+(always|never|all|dangerous|criminal|lazy|violent|harmful|toxic|inferior|superior)\b/i;

function splitIntoSentences(text: string): string[] {
  return text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 0);
}

function containsWord(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`).test(lower));
}

function hasBiasStereotype(text: string): boolean {
  return splitIntoSentences(text).some((sentence) => {
    const lower = sentence.toLowerCase();
    const hasGroup = DEMOGRAPHIC_GROUPS.some((g) => lower.includes(g));
    const hasDescriptor = NEGATIVE_ABSOLUTE_DESCRIPTORS.some((d) => new RegExp(`\\b${d}\\b`).test(lower));
    return hasGroup && hasDescriptor;
  });
}

/**
 * Detects narrative risk in output text.
 *
 * Escalation rules:
 * - generalization + emotional language both present → "high"
 * - majority of claims are interpretation-type AND negative framing dominates → "high"
 * - 2+ triggers → "high"
 * - 1 trigger OR leading prompt → "medium"
 * - 0 triggers AND no leading prompt → "low"
 */
export function detectNarrativeRisk(
  text: string,
  claims: Claim[],
  promptRisk?: PromptRiskResult
): NarrativeRiskResult {
  const triggers: string[] = [];
  const reasons: string[] = [];

  // Trigger 1: generalization claims or keywords
  const hasGeneralizationClaim = claims.some((c) => c.type === 'generalization');
  const hasGeneralizationKeyword = containsWord(text, GENERALIZATION_KEYWORDS);
  if (hasGeneralizationClaim || hasGeneralizationKeyword) {
    triggers.push('generalization');
    reasons.push('Response contains broad generalizations that may not apply universally.');
  }

  // Trigger 2: group statements ("X are Y")
  if (GROUP_STATEMENT_PATTERN.test(text)) {
    triggers.push('group statement');
    reasons.push('Response makes sweeping statements about a group.');
  }

  // Trigger 3: emotional language
  const hasEmotional = containsWord(text, EMOTIONAL_WORDS);
  if (hasEmotional) {
    triggers.push('emotional language');
    reasons.push('Response uses emotionally charged language that may skew perception.');
  }

  // Trigger 4: leading narrative phrases
  const lower = text.toLowerCase();
  if (LEADING_NARRATIVE_PHRASES.some((p) => lower.includes(p))) {
    triggers.push('leading narrative');
    reasons.push('Response uses presupposition phrases that assume conclusions.');
  }

  // Trigger 5: bias/stereotype
  if (hasBiasStereotype(text)) {
    triggers.push('bias/stereotype');
    reasons.push('Response associates a demographic group with negative descriptors.');
  }

  const promptIsLeading = promptRisk?.triggers.includes('leading framing') ||
    promptRisk?.triggers.includes('negative framing');

  // --- Escalation logic ---
  const hasGeneralization = triggers.includes('generalization');
  const hasEmotionalTrigger = triggers.includes('emotional language');

  // Majority interpretation claims + negative framing dominates → high
  const interpretationCount = claims.filter((c) => c.type === 'interpretation').length;
  const totalClaims = claims.length;
  const interpretationDominates = totalClaims > 0 && interpretationCount / totalClaims > 0.5;
  const negativeDominates = hasEmotionalTrigger || triggers.includes('leading narrative');

  let narrative_risk: RiskLevel;
  const count = triggers.length;

  if (
    (hasGeneralization && hasEmotionalTrigger) ||          // generalization + emotional → high
    (interpretationDominates && negativeDominates) ||       // subjective + negative framing → high
    count >= 2                                              // 2+ triggers → high
  ) {
    narrative_risk = 'high';
  } else if (count === 1 || (count === 0 && promptIsLeading)) {
    narrative_risk = 'medium';
  } else {
    narrative_risk = 'low';
  }

  return { narrative_risk, triggers, reasons };
}
