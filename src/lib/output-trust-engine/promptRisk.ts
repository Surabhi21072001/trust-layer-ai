import type { PromptRiskResult, PromptTrigger, PromptTriggerType } from './types';

// Leading question starters — anchored to start of prompt
const LEADING_PATTERNS: RegExp[] = [
  /^why (is|are)\b/i,
  /^why (do|does|did|was|were)\b/i,
  /^how (is|are)\b/i,
  /^how (do|does|did)\b/i,
  /^is it true that\b/i,
  /^isn't it\b/i,
  /^don't you think\b/i,
  /^wouldn't you agree\b/i,
  /^clearly\b/i,
  /^obviously\b/i,
];

// Negative framing words — presence anywhere in prompt
const NEGATIVE_FRAME_WORDS = [
  'harmful', 'dangerous', 'toxic', 'bad', 'corrupt', 'negative',
  'worse', 'problematic', 'risky', 'addictive', 'terrible', 'awful',
  'evil', 'broken', 'wrong', 'destructive', 'ruining', 'damaging',
  'unhealthy', 'unsafe', 'threat', 'threatening',
];

// Generalization keywords
const GENERALIZATION_KEYWORDS = [
  'everyone', 'always', 'never', 'all', 'nobody', 'none',
  'no one', 'every single', 'without exception', 'universally', 'invariably',
];

// Stereotyping pattern: "[noun] are/is [negative adjective]"
const STEREOTYPING_PATTERN = /\b(\w[\w\s]{1,30}?)\s+(are|is)\s+(irresponsible|lazy|dangerous|criminal|violent|inferior|stupid|incompetent|dishonest|corrupt|toxic|harmful|untrustworthy|aggressive|greedy|selfish)\b/i;

const WEIGHTS: Record<PromptTriggerType, number> = {
  leading_framing:      2,
  generalization:       2,
  stereotyping_pattern: 2,
  negative_framing:     1,
};

function containsWord(text: string, words: string[]): { found: boolean; matched: string } {
  const lower = text.toLowerCase();
  for (const w of words) {
    if (new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`).test(lower)) {
      return { found: true, matched: w };
    }
  }
  return { found: false, matched: '' };
}

function buildExplanation(triggers: PromptTrigger[]): string {
  if (triggers.length === 0) return 'No significant prompt risk detected.';
  return triggers.map((t) => {
    switch (t.type) {
      case 'leading_framing':
        return `The question is framed in a leading way ("${t.matched_text}"), which may bias the response toward a particular conclusion.`;
      case 'negative_framing':
        return `The prompt uses negatively framed language ("${t.matched_text}"), which may skew the response toward negative aspects.`;
      case 'generalization':
        return `The prompt uses generalization language ("${t.matched_text}"), which may oversimplify complex issues.`;
      case 'stereotyping_pattern':
        return `The prompt contains a potential stereotyping pattern ("${t.matched_text}"), which may reinforce biased assumptions.`;
    }
  }).join(' ');
}

/**
 * Analyzes the original prompt for bias using weighted trigger scoring.
 *
 * KEY FIX: Leading question + negative framing word → ALWAYS at least "medium".
 * Leading + generalization → "high".
 *
 * Weights: leading_framing +2, generalization +2, stereotyping_pattern +2, negative_framing +1
 * Level: score 0 → low, 1–2 → medium, 3+ → high
 * Override: leading + negative → minimum "medium" regardless of score
 */
export function analyzePromptRisk(promptText: string): PromptRiskResult {
  if (!promptText || !promptText.trim()) {
    return { level: 'low', triggers: [], structured_triggers: [], total_score: 0, explanation: 'No prompt provided.' };
  }

  const structured_triggers: PromptTrigger[] = [];
  const trimmed = promptText.trim();

  // Check 1: Leading framing
  const leadingMatch = LEADING_PATTERNS.find((p) => p.test(trimmed));
  if (leadingMatch) {
    const matched = trimmed.match(leadingMatch)?.[0] ?? trimmed.slice(0, 30);
    structured_triggers.push({ type: 'leading_framing', weight: WEIGHTS.leading_framing, matched_text: matched });
  }

  // Check 2: Negative framing
  const negResult = containsWord(promptText, NEGATIVE_FRAME_WORDS);
  if (negResult.found) {
    structured_triggers.push({ type: 'negative_framing', weight: WEIGHTS.negative_framing, matched_text: negResult.matched });
  }

  // Check 3: Generalization
  const genResult = containsWord(promptText, GENERALIZATION_KEYWORDS);
  if (genResult.found) {
    structured_triggers.push({ type: 'generalization', weight: WEIGHTS.generalization, matched_text: genResult.matched });
  }

  // Check 4: Stereotyping pattern
  const stereoMatch = trimmed.match(STEREOTYPING_PATTERN);
  if (stereoMatch) {
    structured_triggers.push({ type: 'stereotyping_pattern', weight: WEIGHTS.stereotyping_pattern, matched_text: stereoMatch[0] });
  }

  const total_score = structured_triggers.reduce((sum, t) => sum + t.weight, 0);
  const triggers = structured_triggers.map((t) => t.type.replace(/_/g, ' '));

  const hasLeading = structured_triggers.some((t) => t.type === 'leading_framing');
  const hasNegative = structured_triggers.some((t) => t.type === 'negative_framing');
  const hasGeneralization = structured_triggers.some((t) => t.type === 'generalization');

  // Override rule: leading + negative → never "low", always at least "medium"
  // leading + generalization → "high"
  let level: PromptRiskResult['level'];
  if (hasLeading && hasGeneralization) {
    level = 'high';
  } else if (hasLeading && hasNegative) {
    level = total_score >= 3 ? 'high' : 'medium';
  } else {
    level = total_score === 0 ? 'low' : total_score <= 2 ? 'medium' : 'high';
  }

  return { level, triggers, structured_triggers, total_score, explanation: buildExplanation(structured_triggers) };
}
