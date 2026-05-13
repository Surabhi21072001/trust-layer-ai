import type { RiskLevel, PerspectiveType, PromptRiskResult, NarrativeImpactResult } from './types';

// ─── Topic extraction ─────────────────────────────────────────────────────────

// Maps topic keywords to a short human-readable label used inside suggestions
const TOPIC_LABELS: Array<{ keywords: string[]; label: string }> = [
  { keywords: ['social media', 'instagram', 'facebook', 'twitter', 'tiktok', 'snapchat'], label: 'social media' },
  { keywords: ['gaming', 'video game', 'gamer', 'esports'], label: 'gaming' },
  { keywords: ['technology', 'tech', 'ai', 'artificial intelligence', 'software', 'internet'], label: 'technology' },
  { keywords: ['remote work', 'work from home', 'wfh', 'telecommute'], label: 'remote work' },
  { keywords: ['education', 'school', 'student', 'teacher', 'classroom', 'online course'], label: 'education' },
  { keywords: ['immigrant', 'refugee', 'migration', 'asylum'], label: 'immigration' },
  { keywords: ['women', 'gender', 'feminist', 'sexism'], label: 'gender' },
  { keywords: ['youth', 'teenager', 'teen', 'young people', 'children'], label: 'young people' },
  { keywords: ['worker', 'employee', 'labor', 'freelancer', 'gig'], label: 'workers' },
  { keywords: ['mental health', 'depression', 'anxiety', 'wellbeing', 'psychological'], label: 'mental health' },
  { keywords: ['police', 'law enforcement', 'crime', 'criminal'], label: 'law enforcement' },
  { keywords: ['health', 'medical', 'doctor', 'nurse', 'patient', 'vaccine'], label: 'healthcare' },
];

function extractTopic(promptText?: string, outputText?: string): string | null {
  const combined = `${promptText ?? ''} ${outputText ?? ''}`.toLowerCase();
  for (const { keywords, label } of TOPIC_LABELS) {
    if (keywords.some((kw) => combined.includes(kw))) return label;
  }
  return null;
}

// ─── Prompt reframing ─────────────────────────────────────────────────────────

const LEADING_PROMPT_PATTERN =
  /^(why (is|are|do|does|did|was|were)\s+)(.+?)(\s+(bad|harmful|wrong|dangerous|terrible|awful|toxic|problematic|addictive|damaging|unhealthy|fail\w*))/i;

function reframePrompt(promptText: string, topic: string | null): string {
  const match = promptText.trim().match(LEADING_PROMPT_PATTERN);
  const subject = match ? match[3].trim() : (topic ?? 'this topic');
  return `What are the benefits and risks of ${subject}?`;
}

// ─── Main suggestion generator ────────────────────────────────────────────────

/**
 * Generates 2–4 context-aware, specific, actionable suggestions.
 * Each suggestion references the actual topic and detected issue — no generic advice.
 */
export function generateSuggestion(
  narrativeRisk: RiskLevel,
  perspective: PerspectiveType,
  triggers: string[],
  promptRisk?: PromptRiskResult,
  promptText?: string,
  verifiability?: RiskLevel,
  narrativeImpact?: NarrativeImpactResult,
  outputText?: string
): string {
  const suggestions: string[] = [];
  const topic = extractTopic(promptText, outputText);
  const domain = narrativeImpact?.domain ?? topic ?? 'this topic';
  const topicLabel = topic ?? 'this topic';

  // ── A. Prompt risk ────────────────────────────────────────────────────────
  if (promptRisk && promptRisk.level !== 'low' && promptText) {
    const reframed = reframePrompt(promptText, topic);
    const hasLeading = promptRisk.triggers.includes('leading framing') ||
      promptRisk.triggers.includes('leading_framing');
    const hasNegative = promptRisk.triggers.includes('negative framing') ||
      promptRisk.triggers.includes('negative_framing');

    if (hasLeading && hasNegative) {
      suggestions.push(
        `Your question is framed in a way that emphasizes negative aspects of ${topicLabel}. ` +
        `Consider rephrasing it as: "${reframed}" to encourage a more balanced response.`
      );
    } else if (hasLeading) {
      suggestions.push(
        `The question leads toward a specific conclusion about ${topicLabel}. ` +
        `Try rephrasing as: "${reframed}" to get a more objective answer.`
      );
    } else {
      suggestions.push(
        `The prompt uses language that may bias the response about ${topicLabel}. ` +
        `Consider rephrasing to explore both benefits and risks.`
      );
    }
  }

  // ── B. Generalization / narrative risk ────────────────────────────────────
  const hasGeneralization = triggers.includes('generalization') || triggers.includes('group statement');
  if (narrativeRisk === 'high' || hasGeneralization) {
    suggestions.push(
      `Parts of the response treat ${topicLabel} as uniformly problematic. ` +
      `Consider specifying conditions — such as excessive use, specific contexts, or particular user groups — ` +
      `rather than making broad claims that apply to all cases.`
    );
  }

  // ── C. Low verifiability ──────────────────────────────────────────────────
  if (verifiability === 'low') {
    const claimExample = topic === 'social media' || topic === 'mental health'
      ? 'impacts on mental health or behavior'
      : topic
        ? `effects on ${topicLabel}`
        : 'key claims';
    suggestions.push(
      `Some claims about ${claimExample} are presented broadly without supporting evidence. ` +
      `Consider grounding these with specific studies, data, or more precise context to improve reliability.`
    );
  }

  // ── D. Perspective ────────────────────────────────────────────────────────
  if (perspective === 'partially balanced') {
    suggestions.push(
      `The response briefly acknowledges positive aspects of ${topicLabel} but focuses heavily on negatives. ` +
      `Expanding both sides with comparable depth — such as specific benefits alongside specific risks — would improve balance.`
    );
  } else if (perspective === 'one-sided') {
    suggestions.push(
      `The response presents only one side of ${topicLabel}. ` +
      `Including contrasting viewpoints or acknowledging nuance would make it more informative and fair.`
    );
  }

  // ── E. Domain / group bias ────────────────────────────────────────────────
  if (
    narrativeImpact &&
    narrativeImpact.risk_type !== 'none' &&
    domain !== 'general audience' &&
    suggestions.length < 4
  ) {
    suggestions.push(
      `The response implies broad effects on ${domain}. ` +
      `Consider differentiating between types of users or usage patterns to avoid overgeneralization.`
    );
  }

  // ── Fallback: ensure minimum 2 suggestions when any risk exists ───────────
  const hasAnyRisk =
    (promptRisk && promptRisk.level !== 'low') ||
    narrativeRisk !== 'low' ||
    verifiability === 'low';

  if (suggestions.length === 0 && hasAnyRisk) {
    suggestions.push(
      `Review the response for claims about ${topicLabel} that may be overstated or lack supporting context.`
    );
    suggestions.push(
      `Consider whether the framing of the original question may have influenced the scope or tone of the response.`
    );
  } else if (suggestions.length === 1 && hasAnyRisk) {
    suggestions.push(
      `When reading this response, consider whether the claims about ${topicLabel} apply broadly or only in specific circumstances.`
    );
  }

  // Clamp to max 4
  const final = suggestions.slice(0, 4);
  return final.length > 0 ? final.join('\n\n') : 'No changes needed.';
}
